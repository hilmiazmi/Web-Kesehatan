import { NAMA_HARI } from "@/lib/jadwal";

/**
 * Bentuk matriks untuk tabel jadwal dokter.
 *
 * Tabel lama memakai satu baris per hari praktik. Matriks yang dipakai sekarang
 * memakai satu baris per dokter dan tujuh kolom hari, supaya pola kerjanya
 * terlihat sekilas. Waktu tetap diambil dari jadwal asli, bukan ditebak.
 */

export const HARI_MATRIX: readonly string[] = NAMA_HARI.slice(1);

/** Nama hari ke jam praktik. Hari tanpa jadwal tidak ada kuncinya. */
export function jamPerHari(jadwal: readonly { day: string; time: string }[]): Map<string, string> {
  const hasil = new Map<string, string>();
  for (const s of jadwal) {
    if (HARI_MATRIX.includes(s.day) && !hasil.has(s.day)) hasil.set(s.day, s.time);
  }
  return hasil;
}

/**
 * Daftar jam unik untuk kolom ringkasan.
 *
 * Sumbernya sama dengan `jamPerHari`, supaya jam yang tidak punya sel di
 * matriks (misalnya "Libur Nasional") tidak muncul di kolom ringkasan. Dua
 * kolom yang tidak sepakat membuat pembaca mengira ada jadwal yang hilang.
 */
export function jamRingkas(jadwal: readonly { day: string; time: string }[]): string {
  return [...new Set(jamPerHari(jadwal).values())].join(", ");
}

type DokterSaring = { specialty: string; name: string; slug: string };

/** Normalisasi kata kunci pencarian dokter, memakai aturan bahasa Indonesia. */
export function kunciCari(nilai: string): string {
  return nilai.trim().toLocaleLowerCase("id-ID");
}

/**
 * Gabungkan filter spesialisasi dan pencarian nama/kode dokter.
 *
 * Fungsi murni ini dipakai tabel agar kombinasi keduanya bisa diuji tanpa
 * merender komponen. Keduanya bersifat AND: dokter harus lolos keduanya.
 */
export function saringDokter<T extends DokterSaring>(
  doctors: readonly T[],
  saring: string,
  cari: string,
): T[] {
  const kata = kunciCari(cari);
  return doctors.filter(
    (d) =>
      (saring === "" || d.specialty === saring) &&
      (kata === "" ||
        `${d.name} ${d.slug}`.toLocaleLowerCase("id-ID").includes(kata)),
  );
}
