import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Kontrak API yang sebelumnya tidak konsisten:
 *
 * - metode yang tidak diekspor sebuah route dijawab Next.js dengan 405 tanpa
 *   body, sehingga klien yang memanggil `response.json()` gagal;
 * - `/api/v1` jatuh ke halaman 404 HTML karena catch-all butuh satu segmen;
 * - jadwal dokter yang tidak ada menjawab 200 dengan array kosong, sehingga
 *   tidak bisa dibedakan dari dokter yang belum punya jadwal.
 */
vi.mock("@/server/db/client", () => ({ dbOrNull: vi.fn() }));
vi.mock("@/server/config", () => ({ config: vi.fn() }));

const serverConfig = await import("@/server/config");
const client = await import("@/server/db/client");
const { GET: root } = await import("@/app/api/v1/route");
const { GET: doctors, POST: doctorsPost } = await import("@/app/api/v1/doctors/route");
const { GET: schedules } = await import("@/app/api/v1/doctors/[id]/schedules/route");

const ASLI = { ...process.env };

beforeEach(() => {
  process.env.API_MODE = "snapshot";
  process.env.DATABASE_URL = "";
  vi.mocked(client.dbOrNull).mockReset();
  vi.mocked(client.dbOrNull).mockReturnValue(null);
  vi.mocked(serverConfig.config).mockReset();
  vi.mocked(serverConfig.config).mockReturnValue({
    apiMode: "snapshot",
  } as ReturnType<typeof serverConfig.config>);
});

afterEach(() => {
  process.env = { ...ASLI };
  vi.restoreAllMocks();
});

describe("bentuk galat API", () => {
  it("metode yang tidak didukung menjawab 405 dengan amplop error", async () => {
    const respons = await doctorsPost();
    const isi = (await respons.json()) as { error?: { code?: string; message?: string } };
    expect(respons.status).toBe(405);
    expect(isi.error?.code).toBe("METHOD_NOT_ALLOWED");
  });

  it("route GET tetap berfungsi setelah metode lain ditambahkan", async () => {
    const respons = await doctors(new NextRequest("http://localhost/api/v1/doctors"));
    expect(respons.status).toBe(200);
  });

  it("root /api/v1 menjawab 404 JSON, bukan halaman HTML", async () => {
    const respons = await root();
    const isi = (await respons.json()) as { error?: { code?: string } };
    expect(respons.status).toBe(404);
    expect(isi.error?.code).toBe("NOT_FOUND");
  });
});

describe("GET /api/v1/doctors/{id}/schedules", () => {
  const dokterDikenal = "f1900852-4bc4-5b09-adcb-6254467b3a8f";
  const dokterAsing = "00000000-0000-4000-8000-000000000000";

  const panggil = (id: string) =>
    schedules(new Request(`http://localhost/api/v1/doctors/${id}/schedules`) as never, {
      params: Promise.resolve({ id }),
    });

  it("dokter yang ada tetap menjawab jadwalnya", async () => {
    const respons = await panggil(dokterDikenal);
    expect(respons.status).toBe(200);
    const isi = (await respons.json()) as { data: unknown[] };
    expect(Array.isArray(isi.data)).toBe(true);
  });

  it("dokter yang tidak ada menjawab 404", async () => {
    const respons = await panggil(dokterAsing);
    const isi = (await respons.json()) as { error?: { code?: string } };
    expect(respons.status).toBe(404);
    expect(isi.error?.code).toBe("NOT_FOUND");
  });
});
