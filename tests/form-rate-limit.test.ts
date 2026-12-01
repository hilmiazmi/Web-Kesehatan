import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/server/api/error";
import { jalankanForm } from "@/server/api/form";
import { clearAll, currentCount } from "@/server/api/rate-limit";
import { resetConfigCache } from "@/server/config";

vi.mock("@/server/db/client", () => ({ dbOrNull: vi.fn() }));

const dbClient = await import("@/server/db/client");

/**
 * Rate limit pada endpoint formulir tidak boleh dikosongkan oleh kiriman yang
 * berhasil. Sebelumnya `resetLimit` dipanggil setelah setiap tulis sukses,
 * dengan alasan jaringan bersama. Itu membuka bypass: pengirim spam cukup
 * mengirim data valid agar haknya dikembalikan, lalu mengirim lagi tanpa batas.
 *
 * Yang diuji di sini adalah batas tetap berlaku untuk semua jalur — sukses,
 * gagal validasi, maupun honeypot. Batas bawaan sudah dinaikkan supaya jaringan
 * kantor/kampus tetap terlayani tanpa perlu pengecualian.
 */

const LINGKUNGAN = {
  API_MODE: "live",
  DATABASE_URL: "postgres://postgres@127.0.0.1:5432/rsud_uji",
  AUTH_SECRET: "kunci-uji-lokal-minimal-32-karakter",
  RATE_LIMIT_MAX_REQUESTS: "3",
  RATE_LIMIT_WINDOW_SECONDS: "60",
} as const;

const ASLI = { ...process.env };

/** Satu permintaan POST dengan body JSON, dari satu alamat tertentu. */
function permintaan(ip: string, body: Record<string, unknown>): Request {
  return new Request("http://localhost/api/v1/uji", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify(body),
  });
}

function penghitung(ip: string, endpoint: string): number {
  return currentCount(new Headers({ "x-forwarded-for": ip }), endpoint);
}

const ENDPOINT = "uji";

beforeEach(() => {
  Object.assign(process.env, LINGKUNGAN);
  resetConfigCache();
  clearAll();
  vi.mocked(dbClient.dbOrNull).mockReset();
  vi.mocked(dbClient.dbOrNull).mockReturnValue({ execute: async () => [] } as never);
});

afterEach(() => {
  process.env = { ...ASLI };
  resetConfigCache();
  clearAll();
  vi.mocked(dbClient.dbOrNull).mockReset();
  vi.mocked(dbClient.dbOrNull).mockReturnValue({ execute: async () => [] } as never);
});

describe("jalankanForm dan rate limit", () => {
  it("tidak mengosongkan penghitung setelah pendaftaran berhasil", async () => {
    const alamat = "10.1.1.1";

    for (let i = 0; i < 3; i += 1) {
      await jalankanForm(
        permintaan(alamat, { nama: "Sah" }),
        ENDPOINT,
        "appointment",
        async () => ({ ok: true }),
      );
    }

    // Kalau kiriman sukses mengosongkan penghitung, permintaan keempat ini
    // masih lolos. Itu bypass yang harus ditutup.
    await expect(
      jalankanForm(
        permintaan(alamat, { nama: "Sah" }),
        ENDPOINT,
        "appointment",
        async () => ({ ok: true }),
      ),
    ).rejects.toBeInstanceOf(ApiError);

    expect(penghitung(alamat, ENDPOINT)).toBe(3);
  });

  it("permintaan yang gagal validasi tetap memakai haknya", async () => {
    const alamat = "10.2.2.2";

    await jalankanForm(
      permintaan(alamat, { nama: "Awal" }),
      ENDPOINT,
      "appointment",
      async () => ({ ok: true }),
    );

    for (let i = 0; i < 2; i += 1) {
      await expect(
        jalankanForm(permintaan(alamat, { nama: "Salah" }), ENDPOINT, "appointment", async () => {
          throw ApiError.badRequest("NIK harus 16 digit angka.");
        }),
      ).rejects.toBeInstanceOf(ApiError);
    }

    // Tiga permintaan sudah memakai hak, berhasil maupun gagal.
    expect(penghitung(alamat, ENDPOINT)).toBe(3);
    await expect(
      jalankanForm(permintaan(alamat, { nama: "Sah" }), ENDPOINT, "appointment", async () => ({
        ok: true,
      })),
    ).rejects.toBeInstanceOf(ApiError);
  });

  it("permintaan honeypot tetap memakai haknya", async () => {
    const alamat = "10.3.3.3";
    let dipanggil = 0;

    await jalankanForm(
      permintaan(alamat, { website: "https://bot.example" }),
      ENDPOINT,
      "appointment",
      async () => {
        dipanggil += 1;
        return { ok: true };
      },
    );

    // Honeypot dijawab tanpa menyentuh database, tetapi tetap satu permintaan.
    expect(dipanggil).toBe(0);
    expect(penghitung(alamat, ENDPOINT)).toBe(1);
  });

  it("aleran kiriman valid tidak bisa melewati batas", async () => {
    const alamat = "10.4.4.4";
    let berhasil = 0;

    for (let i = 0; i < 10; i += 1) {
      await jalankanForm(
        permintaan(alamat, { nama: "Sah" }),
        ENDPOINT,
        "appointment",
        async () => {
          berhasil += 1;
          return { ok: true };
        },
      ).catch(() => null);
    }

    // Tiga pertama tersimpan, tujuh berikutnya ditolak. Tidak ada reset yang
    // membuat kiriman keempat sampai kesepuluh tetap berhasil.
    expect(penghitung(alamat, ENDPOINT)).toBe(3);
    expect(berhasil).toBe(3);
  });
});
