import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Sumber tunggal dokter pada halaman publik.
 *
 * `getPublicDoctors()` dulu menggabungkan dokter database dengan `DOCTORS`
 * statis. Karena slug DB dibuat dari `full_name` sedangkan slug statis memuat
 * gelar dan spesialis, tidak ada satu pun yang cocok dan semua 60 dokter statis
 * ikut: 54 + 60 = 114. Tes ini mengunci bahwa mode live memakai database saja,
 * dan data statis hanya dipakai sebagai fallback.
 */

vi.mock("@/server/db/client", () => ({ dbOrNull: vi.fn() }));
vi.mock("@/server/db/repo/content", () => ({
  listDoctors: vi.fn(),
  listSchedules: vi.fn(),
}));

const dbClient = await import("@/server/db/client");
const repo = await import("@/server/db/repo/content");
const { getPublicDoctors } = await import("@/lib/content-loader");
const { DOCTORS } = await import("@/data/doctors");

const BARIS = [
  { id: "d1", full_name: "Ayu Lestari", title: "dr. Sp.JK", specialty: "Jantung" },
  { id: "d2", full_name: "Joko Santoso", title: "drg. Sp.BM", specialty: "Bedah" },
];

beforeEach(() => {
  vi.mocked(dbClient.dbOrNull).mockReset();
  vi.mocked(repo.listDoctors).mockReset();
  vi.mocked(repo.listSchedules).mockReset();
  vi.mocked(dbClient.dbOrNull).mockReturnValue({} as never);
  vi.mocked(repo.listDoctors).mockResolvedValue(BARIS as never);
  vi.mocked(repo.listSchedules).mockResolvedValue([] as never);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("getPublicDoctors", () => {
  it("mode live mengembalikan dokter database saja", async () => {
    const hasil = await getPublicDoctors();

    expect(hasil).toHaveLength(BARIS.length);
    expect(hasil.map((d) => d.name)).toEqual([
      "dr. Ayu Lestari, Sp.JK",
      "drg. Joko Santoso, Sp.BM",
    ]);
  });

  it("tidak menambahkan dokter statis walau slugnya berbeda", async () => {
    const hasil = await getPublicDoctors();
    const namaDb = new Set(hasil.map((d) => d.name));

    // Kalau loop penggabungan masih ada, salah satu dokter statis pasti masuk
    // karena slug statis tidak pernah sama dengan slug yang dibuat dari nama.
    expect(DOCTORS.some((d) => !namaDb.has(d.name))).toBe(true);
    expect(hasil.some((d) => DOCTORS.some((s) => s.slug === d.slug))).toBe(false);
  });

  it("tetap memakai data statis saat database tidak tersedia", async () => {
    vi.mocked(dbClient.dbOrNull).mockReturnValue(null);

    const hasil = await getPublicDoctors();
    expect(hasil).toEqual(DOCTORS);
  });

  it("memetakan day_of_week ke nama hari dan memotong jam menjadi HH.MM", async () => {
    vi.mocked(repo.listSchedules).mockResolvedValue([
      {
        doctor_id: "d1",
        day_of_week: 6,
        start_time: "08:00:00",
        end_time: "12:00:00",
      },
      {
        doctor_id: "d1",
        day_of_week: 7,
        start_time: "08:00:00",
        end_time: "11:30:00",
      },
    ] as never);

    const hasil = await getPublicDoctors();
    expect(hasil[0].schedule).toEqual([
      { day: "Sabtu", time: "08:00–12:00" },
      { day: "Minggu", time: "08:00–11:30" },
    ]);
  });

  it("memakai data statis lagi bila tabel dokter kosong", async () => {
    vi.mocked(repo.listDoctors).mockResolvedValue([]);

    const hasil = await getPublicDoctors();
    expect(hasil).toEqual(DOCTORS);
    expect(repo.listSchedules).toHaveBeenCalled();
  });

  it("melaporkan hari di luar 1-7, bukan didiamkan", async () => {
    const peringatan = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    vi.mocked(repo.listSchedules).mockResolvedValue([
      {
        doctor_id: "d2",
        day_of_week: 9,
        start_time: "08:00:00",
        end_time: "12:00:00",
      },
    ] as never);

    const hasil = await getPublicDoctors();
    expect(hasil[1].schedule).toEqual([]);
    expect(peringatan).toHaveBeenCalledWith(
      expect.stringContaining("day_of_week di luar 1-7"),
    );
  });
});
