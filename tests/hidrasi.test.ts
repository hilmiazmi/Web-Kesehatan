import { describe, expect, it } from "vitest";
import { disabledSaatHidrasi } from "@/lib/hidrasi";

/**
 * Widget pencarian dokter dulu bisa menampilkan `disabled` berbeda di HTML
 * server dan render klien pertama. Penyebabnya bukan efek atau ekstensi,
 * melainkan nilai yang dihitung dari state yang sudah berubah sebelum hidrasi.
 *
 * Fungsi ini memaksa keadaan awal yang sama di kedua sisi, lalu menyerahkan
 * keputusan kepada data sungguhan hanya setelah hidrasi selesai.
 */
describe("disabledSaatHidrasi", () => {
  it("selalu menonaktifkan sebelum hidrasi, apa pun status datanya", () => {
    expect(disabledSaatHidrasi(false, true)).toBe(true);
    expect(disabledSaatHidrasi(false, false)).toBe(true);
  });

  it("memakai status data setelah hidrasi", () => {
    expect(disabledSaatHidrasi(true, true)).toBe(true);
    expect(disabledSaatHidrasi(true, false)).toBe(false);
  });
});
