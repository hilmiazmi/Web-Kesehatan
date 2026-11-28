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

/** Daftar jam unik untuk kolom ringkasan, urut sesuai jadwal yang diberikan. */
export function jamRingkas(jadwal: readonly { day: string; time: string }[]): string {
  return [...new Set(jadwal.map((s) => s.time))].join(", ");
}
