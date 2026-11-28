import { describe, expect, it } from "vitest";
import { bangunIndeksCari, cariSitus } from "@/lib/cari-situs";

/**
 * Pencarian situs memakai data yang sudah ada. Yang dikunci di sini bukan
 * jumlah hasil yang kebetulan, melainkan aturan yang dipakai pengguna:
 * kata kunci kosong tidak menampilkan seluruh isi, beberapa kata boleh
 * tersebar di kolom berbeda, dan setiap hasil harus punya tujuan di situs.
 */
describe("cariSitus", () => {
  const indeks = bangunIndeksCari();

  it("mengembalikan kosong untuk kategori kosong", () => {
    expect(cariSitus(indeks, "")).toEqual([]);
    expect(cariSitus(indeks, "   ")).toEqual([]);
  });

  it("menemukan halaman dari kata kunci judulnya", () => {
    const hasil = cariSitus(indeks, "ppid");
    expect(hasil.length).toBeGreaterThan(0);
    expect(hasil.some((h) => h.kategori === "Halaman" && h.href.includes("ppid"))).toBe(true);
  });

  it("mencari beberapa kata lintas kolom", () => {
    const hasil = cariSitus(indeks, "jadwal dokter");
    expect(hasil.length).toBeGreaterThan(0);
    expect(hasil.some((h) => h.kategori === "Dokter")).toBe(true);
  });

  it("setiap hasil memakai href internal yang valid", () => {
    for (const h of cariSitus(indeks, "kesehatan", 12)) {
      expect(h.href.startsWith("/")).toBe(true);
      expect(h.label.length).toBeGreaterThan(0);
    }
  });

  it("tidak mengembalikan duplikat label pada indeks", () => {
    const kunci = indeks.map((h) => `${h.kategori}|${h.href}|${h.label}`);
    expect(new Set(kunci).size).toBe(kunci.length);
  });
});
