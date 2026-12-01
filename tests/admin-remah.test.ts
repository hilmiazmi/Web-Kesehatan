import { describe, expect, it } from "vitest";
import { jejakRemah } from "@/lib/admin-remah";

/**
 * Remah roti admin.
 *
 * Yang dijaga bukan tampilannya, melainkan tautan yang dihasilkan. Potongan
 * kelompok seperti `/admin/records` tidak punya halaman; kalau dibuat sebagai
 * tautan, Next.js mem-prefetch rute itu dan konsol peramban mencatat 404 di
 * setiap halaman records. Tes ini mengunci aturan itu tanpa merender komponen.
 */

const TABEL = new Map([["doctors", "Dokter"]]);
const INBOX = new Map([["mcu-registrations", "Registrasi MCU"]]);

describe("jejakRemah", () => {
  it("tidak menautkan kelompok records, tetapi menautkan admin", () => {
    const jejak = jejakRemah("/admin/records/doctors", TABEL);

    expect(jejak.map((j) => [j.href, j.tautan])).toEqual([
      ["/admin", true],
      ["/admin/records", false],
      ["/admin/records/doctors", false],
    ]);
  });

  it("memakai label tabel, bukan slug mentah", () => {
    const jejak = jejakRemah("/admin/records/doctors", TABEL);
    expect(jejak.at(-1)?.label).toBe("Dokter");
  });

  it("memakai label inbox dan tidak menautkan /admin/inbox", () => {
    const jejak = jejakRemah("/admin/inbox/mcu-registrations", undefined, INBOX);

    expect(jejak.map((j) => [j.href, j.label, j.tautan])).toEqual([
      ["/admin", "Panel Admin", true],
      ["/admin/inbox", "Inbox", false],
      ["/admin/inbox/mcu-registrations", "Registrasi MCU", false],
    ]);
  });

  it("tidak menautkan kelompok laporan", () => {
    const jejak = jejakRemah("/admin/laporan/kunjungan");

    expect(jejak.map((j) => [j.href, j.label, j.tautan])).toEqual([
      ["/admin", "Panel Admin", true],
      ["/admin/laporan", "Laporan", false],
      ["/admin/laporan/kunjungan", "Kunjungan", false],
    ]);
  });

  it("halaman satu tingkat tetap punya induk yang bisa diklik", () => {
    const jejak = jejakRemah("/admin/akun");

    expect(jejak).toEqual([
      { slug: "admin", label: "Panel Admin", href: "/admin", tautan: true },
      { slug: "akun", label: "Akun saya", href: "/admin/akun", tautan: false },
    ]);
  });

  it("slug tak dikenal tetap terbaca sebagai judul", () => {
    const jejak = jejakRemah("/admin/records/kategori-baru");
    expect(jejak.at(-1)?.label).toBe("Kategori Baru");
  });
});
