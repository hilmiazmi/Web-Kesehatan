import { describe, expect, it } from "vitest";
import {
  kumpulkanTeksPengaturan,
  validasiPengaturan,
  validasiSemuaPengaturan,
  validasiSosial,
} from "@/lib/validasi-pengaturan";

/**
 * Aturan yang dipakai `PUT /admin/settings`. Route Handler menolak sebelum
 * `saveSettings`, jadi tes ini mengunci bentuk respons tanpa database.
 */

describe("validasiPengaturan", () => {
  it("menolak teks wajib yang kosong", () => {
    expect(validasiPengaturan("hospital_name", "  ")).toMatch(/wajib diisi/i);
  });

  it("membatasi panjang sesuai field", () => {
    expect(validasiPengaturan("hospital_name", "a".repeat(121))).toMatch(
      /maksimal 120/i,
    );
    expect(validasiPengaturan("hospital_name", "a".repeat(120))).toBe("");
  });

  it("memeriksa surel dan URL peta", () => {
    expect(validasiPengaturan("email", "bukan-surel")).toMatch(/surel/i);
    expect(validasiPengaturan("email", "info@contoh.test")).toBe("");
    expect(validasiPengaturan("map_embed_url", "contoh.test/peta")).toMatch(
      /http/i,
    );
    expect(validasiPengaturan("map_embed_url", "https://contoh.test/peta")).toBe(
      "",
    );
  });

  it("mengumpulkan galat tiap field", () => {
    const benar = Object.fromEntries(
      [
        "hospital_name", "tagline", "hospital_type", "address", "phone",
        "whatsapp", "email", "outpatient_hours", "emergency_note", "footer_note",
      ].map((k) => [k, "Contoh"]),
    );
    const hasil = validasiSemuaPengaturan({
      ...benar,
      hospital_name: "",
      email: "rusak",
    });
    expect(Object.keys(hasil).sort()).toEqual(["email", "hospital_name"]);
  });

  it("hanya memeriksa field yang dikirim (update parsial)", () => {
    // Seperti E2E yang hanya mengirim `{ tagline }`: field lain tidak ada,
    // jadi tidak boleh ditolak karena kosong.
    expect(validasiSemuaPengaturan({ tagline: "Baru" })).toEqual({});
    expect(validasiSemuaPengaturan({ email: "info@contoh.test" })).toEqual({});
    expect(validasiSemuaPengaturan({})).toEqual({});
  });
});

describe("kumpulkanTeksPengaturan", () => {
  it("menerima null pada map_embed_url saat petugas mengosongkan peta", () => {
    const hasil = kumpulkanTeksPengaturan({
      hospital_name: "RSUD Contoh",
      map_embed_url: null,
      social_links: [],
    });
    expect(hasil.galat).toEqual({});
    expect(hasil.teks.map_embed_url).toBe("");
  });

  it("tetap menolak nilai non-teks pada field lain", () => {
    const hasil = kumpulkanTeksPengaturan({ hospital_name: 7 });
    expect(hasil.galat.hospital_name).toMatch(/teks/i);
  });
});

describe("validasiSosial", () => {
  it("menerima daftar kosong dan entri yang valid", () => {
    expect(validasiSosial([])).toEqual({});
    expect(
      validasiSosial([{ network: "web", url: "https://contoh.test", label: "Web" }]),
    ).toEqual({});
  });

  it("menolak bentuk salah dan URL bukan http", () => {
    expect(validasiSosial("bukan daftar")).toHaveProperty("social_links");
    expect(validasiSosial([{ url: "javascript:alert(1)" }])).toHaveProperty(
      "social_links.0",
    );
    expect(validasiSosial([{ url: "https://contoh.test", label: 7 }])).toHaveProperty(
      "social_links.0.label",
    );
  });
});
