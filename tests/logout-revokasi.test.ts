import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { NextRequest } from "next/server";

/**
 * Logout harus mencabut sesi, bukan sekadar menghapus cookie di peramban.
 *
 * Cookie bisa disalin sebelum tombol "Keluar" ditekan. Kalau `session_version`
 * tidak dinaikkan, salinan itu tetap lolos `readSession()` sampai masa
 * berlakunya habis delapan jam kemudian, dan akun yang dinonaktifkan tetap
 * bisa dipakai lewat salinan tersebut. Test ini memastikan tulisan ke database
 * benar-benar terjadi dan tidak terjadi ketika tidak ada sesi.
 */

vi.mock("@/server/db/client", () => ({ dbOrNull: vi.fn() }));
vi.mock("@/server/config", () => ({ config: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: vi.fn() }));

const RAHASIA = "kunci-uji-lokal-minimal-32-karakter-panjang";
const SUB = "a0000000-0000-4000-8000-000000000001";

const client = await import("@/server/db/client");
const serverConfig = await import("@/server/config");
const nextHeaders = await import("next/headers");
const auth = await import("@/server/auth/session");
const route = await import("@/app/api/v1/auth/logout/route");

const ASLI_ENV = { ...process.env };

function pasangSesi(ada: boolean): void {
  if (!ada) {
    vi.mocked(nextHeaders.cookies).mockResolvedValue({ get: () => undefined } as never);
    return;
  }
  const token = auth.signSession(
    auth.newClaims({
      id: SUB,
      email: "petugas@contoh.test",
      name: "Petugas Uji",
      role: "super_admin",
      sessionVersion: 3,
    }),
    RAHASIA,
  );
  vi.mocked(nextHeaders.cookies).mockResolvedValue({
    get: () => ({ name: "rsud_session", value: token }),
  } as never);
}

function dbPalsu(): { db: unknown; kueri: string[] } {
  const kueri: string[] = [];
  return {
    kueri,
    db: {
      execute: async (sql: unknown) => {
        const teks = JSON.stringify(sql, (_k, v) => (v === undefined ? null : v));
        kueri.push(teks);
        if (teks.includes("session_version") && teks.includes("is_active FROM users")) {
          return [{ session_version: 3, is_active: true }];
        }
        return [];
      },
    },
  };
}

beforeEach(() => {
  Object.assign(process.env, {
    API_MODE: "live",
    DATABASE_URL: "postgres://postgres@127.0.0.1:5432/rsud_uji",
    AUTH_SECRET: RAHASIA,
  });
  vi.mocked(serverConfig.config).mockReset();
  vi.mocked(serverConfig.config).mockReturnValue({
    apiMode: "live",
    adminOrigin: "http://localhost:3000",
    authSecret: RAHASIA,
    sessionMaxAgeSeconds: 28800,
    rateLimitWindowSeconds: 60,
    rateLimitMax: 50,
  } as ReturnType<typeof serverConfig.config>);
  vi.mocked(client.dbOrNull).mockReset();
  vi.mocked(nextHeaders.cookies).mockReset();
});

afterEach(() => {
  process.env = { ...ASLI_ENV };
  vi.restoreAllMocks();
});

describe("POST /api/v1/auth/logout", () => {
  it("menaikkan session_version akun yang sedang masuk", async () => {
    pasangSesi(true);
    const { db, kueri } = dbPalsu();
    vi.mocked(client.dbOrNull).mockReturnValue(db as never);

    const respons = await route.POST({ headers: new Headers() } as NextRequest);

    expect(respons.status).toBe(200);
    expect(kueri.some((q) => q.includes("session_version = session_version + 1"))).toBe(true);
    expect(kueri.some((q) => q.includes(SUB))).toBe(true);
  });

  it("tetap berhasil tanpa sesi dan tidak menyentuh database", async () => {
    pasangSesi(false);
    const { db, kueri } = dbPalsu();
    vi.mocked(client.dbOrNull).mockReturnValue(db as never);

    const respons = await route.POST({ headers: new Headers() } as NextRequest);

    expect(respons.status).toBe(200);
    expect(kueri).toEqual([]);
  });

  it("tidak menulis apa pun di mode snapshot", async () => {
    pasangSesi(true);
    vi.mocked(client.dbOrNull).mockReturnValue(null);

    const respons = await route.POST({ headers: new Headers() } as NextRequest);

    expect(respons.status).toBe(200);
  });
});
