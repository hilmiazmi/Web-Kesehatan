import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  awalBulanMundur,
  hariIniDiJakarta,
  jendelaBulan,
  labelBulan,
  rentangDariParams,
  tanggalValid,
} from "@/lib/laporan-tanggal";

/**
 * Jendela laporan dihitung dari "hari ini" menurut WIB, bukan UTC.
 *
 * Tanggal 28 November pukul 17.30 UTC sudah 29 November di Jakarta. Kalau
 * memakai `toISOString()`, laporan yang dibuka petugas pagi-pagi sekali akan
 * menampilkan satu hari yang salah, dan test yang dijalankan siang hari tidak
 * akan pernah melihatnya. Karena itu semua test di berkas ini memakai jam
 * palsu lewat `vi.setSystemTime`, termasuk kasus tujuh jam pertama itu.
 */
describe("jendela tanggal laporan", () => {
  it("memakai tanggal WIB, bukan tanggal UTC", () => {
    vi.setSystemTime(new Date("2026-11-28T17:30:00Z"));
    expect(hariIniDiJakarta()).toBe("2026-11-29");
    vi.useRealTimers();
  });

  it("jendela 12 bulan berawal dari bulan kalender, bukan dari hari yang sama", () => {
    vi.setSystemTime(new Date("2026-01-05T17:30:00Z")); // 6 Januari di Jakarta
    expect(jendelaBulan(new Date(), 12)).toEqual({
      dari: "2025-02-01",
      sampai: "2026-01-06",
    });
    vi.useRealTimers();
  });

  it("jendela 6 dan 24 bulan memberi awal bulan yang benar", () => {
    vi.setSystemTime(new Date("2026-11-28T04:00:00Z")); // 28 November 11.00 WIB
    expect(jendelaBulan(new Date(), 6)).toEqual({ dari: "2026-06-01", sampai: "2026-11-28" });
    expect(jendelaBulan(new Date(), 24)).toEqual({ dari: "2024-12-01", sampai: "2026-11-28" });
    vi.useRealTimers();
  });

  it("mundur bulan menyeberang tahun dengan aman", () => {
    expect(awalBulanMundur("2026-02-14", 2)).toBe("2025-12-01");
  });
});

describe("parameter URL", () => {
  beforeEach(() => {
    vi.setSystemTime(new Date("2026-11-28T04:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("menolak tanggal yang tidak ada atau bukan YYYY-MM-DD", () => {
    expect(tanggalValid("2026-02-30")).toBe(false);
    expect(tanggalValid("2026-2-03")).toBe(false);
    expect(tanggalValid("kemarin")).toBe(false);
    expect(tanggalValid(42)).toBe(false);
    expect(tanggalValid("2024-02-29")).toBe(true);
  });

  it("memakai jendela bawaan kalau parameter kosong atau rusak", () => {
    expect(rentangDariParams({}, 6)).toEqual({ dari: "2026-06-01", sampai: "2026-11-28" });
    expect(rentangDariParams({ dari: "2026-02-30" }, 6)).toEqual({
      dari: "2026-06-01",
      sampai: "2026-11-28",
    });
  });

  it("menerima satu sisi yang valid", () => {
    expect(rentangDariParams({ dari: "2026-08-01" }, 6)).toEqual({
      dari: "2026-08-01",
      sampai: "2026-11-28",
    });
  });

  it("tanggal masa depan dikembalikan ke hari ini", () => {
    expect(rentangDariParams({ sampai: "2027-01-01" }, 6)).toEqual({
      dari: "2026-06-01",
      sampai: "2026-11-28",
    });
  });

  it("rentang lebih dari 24 bulan dipangkas dari sisi awal", () => {
    expect(rentangDariParams({ dari: "2020-01-01", sampai: "2026-11-28" }, 24)).toEqual({
      dari: "2024-12-01",
      sampai: "2026-11-28",
    });
  });

  it("laporan enam bulan tidak bisa diperpanjang lewat URL", () => {
    // Judul halamannya "Enam Bulan", jadi menerima ?dari=2020 tidak boleh
    // mengubahnya jadi laporan bertahun-tahun.
    expect(rentangDariParams({ dari: "2020-01-01", sampai: "2026-11-28" }, 6)).toEqual({
      dari: "2026-06-01",
      sampai: "2026-11-28",
    });
  });

  it("jendela terbalik dibuang seluruhnya, bukan dibisukan", () => {
    // Membiarkan dari > sampai akan menghasilkan tabel kosong yang terlihat
    // seperti "tidak ada data", padahal masalahnya ada di tautan yang diketik.
    expect(rentangDariParams({ dari: "2026-10-01", sampai: "2026-09-01" }, 6)).toEqual({
      dari: "2026-06-01",
      sampai: "2026-11-28",
    });
  });
});

describe("label bulan", () => {
  it("memakai nama bulan Indonesia dan tahun lengkap", () => {
    expect(labelBulan("2026-11")).toBe("Nov 2026");
    expect(labelBulan("2025-01")).toBe("Jan 2025");
    expect(labelBulan("rusak")).toBe("rusak");
  });
});
