import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearAll,
  currentCount,
  limitRequest,
  resetLimit,
} from "@/server/api/rate-limit";
import { ApiError } from "@/server/api/error";
import { resetConfigCache } from "@/server/config";

vi.mock("@/server/db/client", () => ({ dbOrNull: vi.fn() }));

const dbClient = await import("@/server/db/client");

/**
 * Penghitung ada di dua jalur: tabel database bersama untuk seluruh instance,
 * dan salinan in-memory untuk jawaban instan serta mode snapshot. Dua hal
 * diuji di sini:
 *
 * 1. Penghitung dipisah per endpoint. Satu IP yang menyalahgunakan satu
 *    endpoint tidak boleh memblokir endpoint lain, karena formulir pendaftaran
 *    yang gagal bukan berarti formulir pengaduan juga tidak boleh dikirim.
 * 2. Batas dihitung per alamat, dan alamat diambil dari header proxy.
 */

const LINGKUNGAN = {
  API_MODE: "live",
  DATABASE_URL: "postgres://postgres@127.0.0.1:5432/rsud_uji",
  AUTH_SECRET: "kunci-uji-lokal-minimal-32-karakter",
  RATE_LIMIT_MAX_REQUESTS: "3",
  RATE_LIMIT_WINDOW_SECONDS: "60",
} as const;

const ASLI = { ...process.env };

function headers(ip: string): Headers {
  return new Headers({ "x-forwarded-for": ip });
}

beforeEach(() => {
  Object.assign(process.env, LINGKUNGAN);
  resetConfigCache();
  clearAll();
  vi.mocked(dbClient.dbOrNull).mockReset();
  vi.mocked(dbClient.dbOrNull).mockReturnValue(null);
});

afterEach(() => {
  process.env = { ...ASLI };
  resetConfigCache();
  clearAll();
  vi.mocked(dbClient.dbOrNull).mockReset();
  vi.mocked(dbClient.dbOrNull).mockReturnValue(null);
});

describe("limitRequest", () => {
  it("melewatkan permintaan sampai batas terlampaui", async () => {
    for (let i = 0; i < 3; i += 1) {
      await expect(limitRequest(headers("10.0.0.1"), "feedbacks")).resolves.toBeUndefined();
    }
    await expect(limitRequest(headers("10.0.0.1"), "feedbacks")).rejects.toBeInstanceOf(ApiError);
  });

  it("memberi kode dan status yang benar saat terlampaui", async () => {
    for (let i = 0; i < 3; i += 1) await limitRequest(headers("10.0.0.1"), "feedbacks");

    await expect(limitRequest(headers("10.0.0.1"), "feedbacks")).rejects.toMatchObject({
      code: "RATE_LIMITED",
      status: 429,
    });
  });

  it("memisahkan penghitung tiap endpoint", async () => {
    for (let i = 0; i < 3; i += 1) await limitRequest(headers("10.0.0.1"), "feedbacks");

    await expect(limitRequest(headers("10.0.0.1"), "appointments")).resolves.toBeUndefined();
    await expect(limitRequest(headers("10.0.0.1"), "wbs-reports")).resolves.toBeUndefined();
  });

  it("memisahkan penghitung tiap alamat", async () => {
    for (let i = 0; i < 3; i += 1) await limitRequest(headers("10.0.0.1"), "feedbacks");

    await expect(limitRequest(headers("10.0.0.2"), "feedbacks")).resolves.toBeUndefined();
  });

  it("memulai penghitung dari awal setelah jendela berlalu", async () => {
    Object.assign(process.env, { RATE_LIMIT_WINDOW_SECONDS: "0" });
    resetConfigCache();

    for (let i = 0; i < 3; i += 1) await limitRequest(headers("10.0.0.1"), "feedbacks");

    await expect(limitRequest(headers("10.0.0.1"), "feedbacks")).resolves.toBeUndefined();
  });
});

describe("resetLimit", () => {
  it("mengosongkan penghitung satu endpoint", () => {
    for (let i = 0; i < 3; i += 1) limitRequest(headers("10.0.0.1"), "feedbacks");
    resetLimit(headers("10.0.0.1"), "feedbacks");

    expect(currentCount(headers("10.0.0.1"), "feedbacks")).toBe(0);
    expect(() => limitRequest(headers("10.0.0.1"), "feedbacks")).not.toThrow();
  });
});

describe("jalur database bersama", () => {
  it("menghitung dari tabel dan menolak setelah batas bersama terlampaui", async () => {
    const hits: string[] = [];
    const db = {
      execute: async (kueri: unknown) => {
        const teks = JSON.stringify(kueri, (_k, v) => (v === undefined ? null : v));
        if (teks.includes("count(*)")) return [{ jumlah: hits.length }];
        if (teks.includes("min(created_at)")) return [{ waktu: new Date().toISOString() }];
        if (teks.includes("INSERT INTO rate_limit_hits")) {
          hits.push("satu");
          return [];
        }
        if (teks.includes("DELETE FROM rate_limit_hits")) {
          hits.length = 0;
          return [];
        }
        return [];
      },
    };
    vi.mocked(dbClient.dbOrNull).mockReturnValue(db as never);

    for (let i = 0; i < 3; i += 1) {
      await expect(limitRequest(headers("10.9.9.9"), "feedbacks")).resolves.toBeUndefined();
    }
    await expect(limitRequest(headers("10.9.9.9"), "feedbacks")).rejects.toBeInstanceOf(ApiError);
    expect(hits).toHaveLength(3);
  });
});
