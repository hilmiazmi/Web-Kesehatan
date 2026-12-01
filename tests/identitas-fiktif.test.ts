import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { IDENTITAS, alamatSatuBaris } from "@/data/identitas";
import { CONTACT, FOOTER_ADDRESS, SITE, SOCIALS } from "@/data/navigation";
import { SETTING_DEFAULTS } from "@/server/db/repo/content";

/**
 * Satu sumber identitas rumah sakit.
 *
 * Nilai di bawah ini masih fiktif dan harus diganti sebelum situs dipakai
 * sebagai situs resmi. Yang dikunci di sini bukan nilainya, melainkan fakta
 * bahwa UI dan database mengambil dari modul yang sama. Dengan begitu satu
 * suntingan di `src/data/identitas.ts` cukup, dan tidak ada versi lama yang
 * diam-diam tetap tampil di footer, metadata, atau panel admin.
 */

const AKAR = path.resolve(import.meta.dirname, "..");

describe("sumber identitas", () => {
  it("navigasi dan metadata memakai nilai identitas yang sama", () => {
    expect(SITE.name).toBe(IDENTITAS.nama);
    expect(SITE.tagline).toBe(IDENTITAS.tagline);
    expect(SITE.description).toBe(IDENTITAS.deskripsi);
    expect(CONTACT.phone).toBe(IDENTITAS.telepon);
    expect(CONTACT.phoneHref).toBe(IDENTITAS.teleponHref);
    expect(CONTACT.whatsapp).toBe(IDENTITAS.whatsapp);
    expect(CONTACT.whatsappHref).toBe(IDENTITAS.whatsappHref);
    expect(CONTACT.email).toBe(IDENTITAS.email);
    expect([...FOOTER_ADDRESS]).toEqual([...IDENTITAS.alamat]);
    expect([...SOCIALS]).toEqual([...IDENTITAS.sosial]);
  });

  it("nilai bawaan pengaturan database tidak punya versi sendiri", () => {
    expect(SETTING_DEFAULTS.hospital_name).toBe(IDENTITAS.nama);
    expect(SETTING_DEFAULTS.tagline).toBe(IDENTITAS.tagline);
    expect(SETTING_DEFAULTS.hospital_type).toBe(IDENTITAS.jenis);
    expect(SETTING_DEFAULTS.address).toBe(alamatSatuBaris());
    expect(SETTING_DEFAULTS.phone).toBe(IDENTITAS.telepon);
    expect(SETTING_DEFAULTS.whatsapp).toBe(IDENTITAS.whatsapp);
    expect(SETTING_DEFAULTS.email).toBe(IDENTITAS.email);
    expect(SETTING_DEFAULTS.outpatient_hours).toBe(IDENTITAS.jamRawatJalan);
    expect(SETTING_DEFAULTS.emergency_note).toBe(IDENTITAS.catatanIgd);
  });

  it("metadata layout tidak menulis nama rumah sakit secara langsung", () => {
    const layout = readFileSync(path.join(AKAR, "src/app/layout.tsx"), "utf8");
    expect(layout).not.toContain(IDENTITAS.nama);
    expect(layout).toContain("SITE.name");
    expect(layout).toContain("SITE.description");
  });

  it("seed menyamakan pengaturan dan halaman kontak dengan identitas", () => {
    const skrip = readFileSync(path.join(AKAR, "scripts/db-seed.ts"), "utf8");
    expect(skrip).toContain('from "../src/data/identitas"');
    expect(skrip).toContain("samakanIdentitas(baris)");
    expect(skrip).toContain("samakanHalaman(baris)");
  });
});

describe("sisa placeholder", () => {
  it("alamat dan telepon fiktif hanya hidup di modul identitas", () => {
    const berkas = [
      "src/data/identitas.ts",
      "src/data/navigation.ts",
      "src/data/halaman/utama.ts",
      "src/app/layout.tsx",
      "src/server/db/repo/content.ts",
      "scripts/db-seed.ts",
    ];

    for (const relatif of berkas) {
      const sumber = readFileSync(path.join(AKAR, relatif), "utf8");
      if (relatif === "src/data/identitas.ts") continue;
      expect(sumber, relatif).not.toContain("Jl. Contoh No. 123");
      expect(sumber, relatif).not.toContain("021 0000 0000");
    }
  });
});
