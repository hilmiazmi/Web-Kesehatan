/**
 * Aturan pengaturan situs yang dipakai klien dan server.
 *
 * Sebelumnya aturan ini hanya ada di `SettingsManager.tsx`, sehingga
 * `PUT /api/v1/admin/settings` menerima nilai apa pun lewat curl. Modul ini
 * murni: tidak membaca env, database, atau jam, jadi bisa diimpor komponen
 * klien maupun Route Handler dengan aman.
 */

/** Field teks wajib beserta batas panjangnya. */
export const PENGATURAN_TEKS = [
  { key: "hospital_name", panjang: 120 },
  { key: "tagline", panjang: 160 },
  { key: "hospital_type", panjang: 120 },
  { key: "address", panjang: 240 },
  { key: "phone", panjang: 30 },
  { key: "whatsapp", panjang: 30 },
  { key: "email", panjang: 255 },
  { key: "outpatient_hours", panjang: 160 },
  { key: "emergency_note", panjang: 160 },
  { key: "footer_note", panjang: 240 },
] as const;

/** Periksa satu nilai. Mengembalikan pesan galat atau string kosong. */
export function validasiPengaturan(key: string, nilai: string): string {
  const trim = nilai.trim();

  if (trim === "") {
    return "Wajib diisi. Nilai kosong akan kembali ke bawaan di server.";
  }

  if (key === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trim)) {
    return "Bentuknya bukan surel. Contoh: info@contoh-sehat.test";
  }

  if (key === "map_embed_url" && !/^https?:\/\/\S+$/.test(trim)) {
    return "Harus diawali http:// atau https://, tanpa spasi.";
  }

  const batas = PENGATURAN_TEKS.find((f) => f.key === key);
  if (batas && trim.length > batas.panjang) {
    return `Terlalu panjang. Maksimal ${batas.panjang} karakter.`;
  }

  return "";
}

/** Validasi seluruh isian teks yang ada dalam input. Field yang tidak
 * dikirim (tidak ada kunci-nya) tidak diperiksa, supaya update parsial
 * (`{ tagline: "..." }` saja) tidak ditolak karena field lain masih kosong.
 * Nilai kosong string (`""`) tetap diperiksa karena itu berarti petugas
 * sengaja mengosongkan field wajib. */
export function validasiSemuaPengaturan(nilai: Record<string, string>): Record<string, string> {
  const galat: Record<string, string> = {};
  for (const field of PENGATURAN_TEKS) {
    if (!(field.key in nilai)) continue;
    const pesan = validasiPengaturan(field.key, nilai[field.key]);
    if (pesan !== "") galat[field.key] = pesan;
  }
  return galat;
}

/**
 * Kumpulkan field teks dari body JSON. `null` pada `map_embed_url` berarti
 * petugas mengosongkan peta, jadi diterjemahkan ke string kosong sebelum
 * validasi — bukan ditolak sebagai nilai bukan-teks.
 */
export function kumpulkanTeksPengaturan(body: Record<string, unknown>): {
  teks: Record<string, string>;
  galat: Record<string, string>;
} {
  const teks: Record<string, string> = {};
  const galat: Record<string, string> = {};
  for (const [kunci, nilai] of Object.entries(body)) {
    if (kunci === "social_links") continue;
    if (kunci === "map_embed_url" && nilai === null) {
      teks[kunci] = "";
      continue;
    }
    if (typeof nilai !== "string") {
      galat[kunci] = "Harus berupa teks.";
      continue;
    }
    teks[kunci] = nilai;
  }
  return { teks, galat };
}

/**
 * Validasi tautan sosial dari body JSON. Kosong dibolehkan, tetapi tiap entri
 * yang dikirim harus memuat URL http(s) dan label bertipe teks.
 */
export function validasiSosial(nilai: unknown): Record<string, string> {
  if (nilai === undefined) return {};
  if (!Array.isArray(nilai)) {
    return { social_links: "Harus berupa daftar tautan." };
  }
  if (nilai.length > 20) {
    return { social_links: "Maksimal 20 tautan." };
  }

  const galat: Record<string, string> = {};
  nilai.forEach((item, indeks) => {
    if (typeof item !== "object" || item === null) {
      galat[`social_links.${indeks}`] = "Entri tidak valid.";
      return;
    }
    const url = (item as Record<string, unknown>).url;
    if (typeof url !== "string" || !/^https?:\/\/\S+$/.test(url.trim())) {
      galat[`social_links.${indeks}`] = "URL harus diawali http:// atau https://.";
    }
    for (const kunci of ["network", "label"] as const) {
      const isi = (item as Record<string, unknown>)[kunci];
      if (isi !== undefined && typeof isi !== "string") {
        galat[`social_links.${indeks}.${kunci}`] = "Harus berupa teks.";
      }
    }
  });
  return galat;
}
