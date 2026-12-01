import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Penyatuan template lima laporan panel admin.
 *
 * Sebelum perubahan, kelima halaman mengulang pemeriksaan sesi, cabang
 * database kosong, cabang galat, dan `rentangDariParams`. Salinan itu tidak
 * punya guard: satu halaman bisa berubah sendiri tanpa ada yang melaporkan.
 * Tes sumber ini mengunci bahwa kelima halaman memakai kerangka yang sama dan
 * tidak lagi menulis ulang alur tersebut.
 */

const AKAR = path.resolve(import.meta.dirname, "..");
const HALAMAN = [
  "kunjungan",
  "bpjs",
  "dokter",
  "pendapatan",
  "ulasan",
] as const;

function baca(nama: string): string {
  return readFileSync(
    path.join(AKAR, "src/app/admin/(panel)/laporan", nama, "page.tsx"),
    "utf8",
  );
}

describe("template laporan", () => {
  it("kelima halaman memakai LaporanHalaman", () => {
    for (const nama of HALAMAN) {
      expect(baca(nama), nama).toContain('from "@/components/admin/LaporanHalaman"');
    }
  });

  it("tidak ada halaman yang mengulang pemeriksaan sesi dan cabang database", () => {
    for (const nama of HALAMAN) {
      const sumber = baca(nama);
      expect(sumber, `${nama} masih memanggil readSession`).not.toContain("readSession()");
      expect(sumber, `${nama} masih memanggil dbOrNull`).not.toContain("dbOrNull()");
      expect(sumber, `${nama} masih memanggil redirect`).not.toContain("redirect(");
      expect(sumber, `${nama} masih memanggil rentangDariParams`).not.toContain(
        "rentangDariParams(",
      );
    }
  });

  it("setiap halaman memberi jendela dan pesan sendiri", () => {
    for (const nama of HALAMAN) {
      const sumber = baca(nama);
      expect(sumber, `${nama} tidak punya bulanDefault`).toContain("bulanDefault=");
      expect(sumber, `${nama} tidak punya pesanTidakAda`).toContain("pesanTidakAda=");
      expect(sumber, `${nama} tidak punya pesanGagal`).toContain("pesanGagal=");
    }
  });
});

describe("panel admin layar sempit", () => {
  it("sidebar memakai panel geser dengan visibility, bukan hanya transform", () => {
    const css = readFileSync(path.join(AKAR, "src/styles/admin.css"), "utf8");
    const blok = /@media \(max-width: 991\.98px\) \{[\s\S]*?\n\}/.exec(css)?.[0] ?? "";

    expect(blok).toContain("translateX(-100%)");
    expect(blok).toContain("visibility: hidden");
    expect(blok).toContain("body.admin-menu-terbuka .admin-side");
    expect(blok).toContain("body.admin-menu-terbuka {");
    expect(blok).toContain("overflow: hidden");
  });

  it("tombol menu berada di luar sidebar", () => {
    const sumber = readFileSync(
      path.join(AKAR, "src/components/admin/AdminShell.tsx"),
      "utf8",
    );
    const sisi = /<aside[\s\S]*?<\/aside>/.exec(sumber)?.[0] ?? "";
    expect(sisi).not.toContain("AdminMenuButton");
    expect(sumber).toContain("<AdminMenuButton />");
  });
});
