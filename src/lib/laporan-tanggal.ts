/**
 * Jendela tanggal untuk laporan panel admin.
 *
 * Fungsi di sini sengaja murni: tidak memakai database, tidak membaca jam
 * sistem secara diam-diam, dan tidak melempar kesalahan untuk masukan yang
 * salah. Laporan dibuka dari URL, jadi parameter yang salah harus jatuh ke
 * jendela bawaan, bukan membuat halaman 500.
 *
 * Semua tanggal memakai WIB. `toISOString().slice(0, 10)` tidak dipakai karena
 * itu tanggal UTC: antara pukul 00.00 dan 07.00 WIB, tanggalnya tertinggal
 * satu hari dari yang dilihat petugas di panel.
 */

export const ZONA_WIB = "Asia/Jakarta";

export type Rentang = { dari: string; sampai: string };

/** Tanggal hari ini menurut WIB, bukan menurut UTC. */
export function hariIniDiJakarta(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: ZONA_WIB,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Hari pertama bulan `mundur` bulan sebelum bulan yang terkandung di `hari`. */
export function awalBulanMundur(hari: string, mundur: number): string {
  const [tahun, bulan] = hari.split("-").map(Number);
  return new Date(Date.UTC(tahun, bulan - 1 - mundur, 1)).toISOString().slice(0, 10);
}

/**
 * Jendela `jumlahBulan` bulan kalender yang berakhir hari ini.
 *
 * Contoh: 12 bulan pada 6 Januari 2026 berarti 1 Februari 2025 sampai
 * 6 Januari 2026 — bukan 6 Januari 2025, karena bulan berjalan penuh.
 */
export function jendelaBulan(now: Date, jumlahBulan: number): Rentang {
  const sampai = hariIniDiJakarta(now);
  return { dari: awalBulanMundur(sampai, jumlahBulan - 1), sampai };
}

/** `YYYY-MM-DD` yang benar-benar ada di kalender. */
export function tanggalValid(nilai: unknown): nilai is string {
  if (typeof nilai !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(nilai)) return false;
  const uji = new Date(`${nilai}T00:00:00Z`);
  return !Number.isNaN(uji.getTime()) && uji.toISOString().slice(0, 10) === nilai;
}

/**
 * Ambil jendela dari parameter URL. Masukan kosong atau terbalik memakai
 * jendela bawaan; satu sisi yang valid tetap dipakai.
 *
 * Dua pembatas sengaja diterapkan di sini, bukan di tiap halaman: tanggal masa
 * depan tidak bisa diminta (tidak ada transaksi yang bisa dihitung), dan
 * rentang dibatasi sepanjang jendela halaman yang bersangkutan (maksimal 24
 * bulan) supaya satu tautan tidak mengubah laporan "enam bulan" menjadi dua
 * tahun dan tidak memaksa database menghasilkan deret tanpa batas.
 */
export function rentangDariParams(
  params: { dari?: string; sampai?: string },
  jumlahBulan: number,
  now: Date = new Date(),
): Rentang {
  const bawaan = jendelaBulan(now, jumlahBulan);
  const hariIni = bawaan.sampai;
  const sampaiMentah = tanggalValid(params.sampai) ? params.sampai : bawaan.sampai;
  const sampai = sampaiMentah > hariIni ? hariIni : sampaiMentah;
  const batasBawah = awalBulanMundur(sampai, jumlahBulan - 1);
  const dariMentah = tanggalValid(params.dari) ? params.dari : bawaan.dari;
  const dari = dariMentah < batasBawah ? batasBawah : dariMentah;
  return dari <= sampai ? { dari, sampai } : bawaan;
}

const NAMA_BULAN = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

/** Label ringkas `2026-11` menjadi `Nov 2026` untuk kepala kolom tabel. */
export function labelBulan(bulan: string): string {
  const [tahun, angkaBulan] = bulan.split("-");
  const indeks = Number(angkaBulan) - 1;
  return indeks >= 0 && indeks < NAMA_BULAN.length
    ? `${NAMA_BULAN[indeks]} ${tahun}`
    : bulan;
}
