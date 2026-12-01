import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Pengisi dan pembersih dummy memakai kode tiket yang sama. Kalau salah satu
 * berubah sendiri, pembersihnya diam-diam tidak menghapus apa pun. Tes ini
 * mengunci keduanya dari sumber, tanpa menyentuh database.
 */

const AKAR = path.resolve(import.meta.dirname, "..");
const isi = (nama: string): string =>
  readFileSync(path.join(AKAR, "scripts", nama), "utf8");

const KODE = [
  "KS-TEST2345",
  "KS-RUMAH234",
  "KS-SARAN234",
  "SKM-CONTO234",
  "SKM-CONTO235",
  "EP-TEMU2345",
  "EP-KUNJUNGA",
  "EP-KUNJUNGB",
  "EP-BPJS2345",
  "EP-BPJS2346",
  "RI-INAP2345",
  "MCU-PAKET234",
];

describe("data dummy uji", () => {
  it("pengisi memakai semua kode yang dijaga", () => {
    const sumber = isi("isi-dummy-uji.ts");
    for (const kode of KODE) expect(sumber, kode).toContain(kode);
  });

  it("pembersih menghapus tepat kode yang sama", () => {
    const sumber = isi("bersihkan-dummy-uji.ts");
    for (const kode of KODE) expect(sumber, kode).toContain(kode);
  });

  it("pembersih menolak database bukan lokal", () => {
    const sumber = isi("bersihkan-dummy-uji.ts");
    expect(sumber).toContain('host === "localhost"');
    expect(sumber).toContain('host === "127.0.0.1"');
    expect(sumber).not.toMatch(/DELETE\s+FROM/);
  });
});
