/**
 * Isi artikel untuk halaman detail berita.
 *
 * Data berita di `src/data/home.ts` hanya berisi judul, tanggal, dan ringkasan
 * karena itulah yang tampil di kartu. Untuk halaman detail, paragrafnya disusun
 * dari ringkasan tersebut plus konteks yang sesuai dengan jenis beritanya.
 * Empat jenis paragraph dipakai bergiliran supaya 16 artikel tidak semua
 * memakai kalimat yang sama persis.
 *
 * Semua teks di sini karangan sendiri. Tidak ada kutipan dari sumber mana pun.
 */

const CLOSING: string[] = [
  "Informasi ini dapat berubah sewaktu-waktu. Untuk keterangan terbaru, silakan menghubungi loket informasi rumah sakit atau datang langsung ke instalasi terkait.",
  "Bagi warga yang ingin melakukan pendaftaran, dapat memakai kanal resmi rumah sakit atau datang ke loket pendaftaran pada jam kerja. Bawa dokumen identitas dan surat rujukan bila diperlukan.",
];

/** Pilih sudut penulisan dari kata kunci judul, bukan dari indeks acak. */
function jenis(title: string): "penghargaan" | "klinik" | "edukasi" | "layanan" {
  const t = title.toLowerCase();
  if (/akreditasi|penghargaan|sertifikat|zona integritas/.test(t)) return "penghargaan";
  if (/stroke|jantung|kanker|mcu|lab|trauma|respirasi/.test(t)) return "klinik";
  if (/workshop|edukasi|gizi|pelatihan|sosialisasi/.test(t)) return "edukasi";
  return "layanan";
}

const TUBUH: Record<ReturnType<typeof jenis>, (title: string) => string[]> = {
  penghargaan: (title) => [
    `${title} menjadi catatan yang dapat diperiksa kembali oleh publik. Piagam dan sertifikat disimpan oleh unit terkait, sedangkan ringkasannya dibagikan agar warga tahu apa yang sudah dicapai rumah sakit.`,
    "Penilaiannya mencakup mutu pelayanan, keselamatan pasien, dan kerapian administrasi. Tim menindaklanjuti setiap catatan perbaikan yang diberikan penilai.",
  ],
  klinik: (title) => [
    `${title} disiapkan dengan alur yang jelas sejak pasien datang: pendaftaran, pemeriksaan awal, tindakan, lalu kontrol. Setiap tahap dikerjakan oleh tim yang sama supaya riwayatnya tidak terputus.`,
    "Pemeriksaan penunjang yang dibutuhkan dijadwalkan dalam satu hari bila memungkinkan. Pasien diminta membawa hasil pemeriksaan sebelumnya agar dokter tidak mengulang tindakan yang tidak perlu.",
  ],
  edukasi: (title) => [
    `${title} membuka ruang bertanya bagi warga. Materinya disusun oleh petugas yang sehari-harinya menangani langsung layanan yang dibahas, jadi contoh yang dipakai berasal dari kegiatan sehari-hari.`,
    "Peserta mendapatkan ringkasan tertulis yang bisa dibawa pulang. Untuk kegiatan berikutnya, pengumuman dipasang di halaman berita dan papan informasi rumah sakit.",
  ],
  layanan: (title) => [
    `${title} melibatkan beberapa unit yang bekerja bersama. Petugas pendaftaran, perawat, dan dokter menyepakati jadwal yang sama supaya pasien tidak perlu mengulang cerita di setiap meja.`,
    "Warga dapat mengecek kesediaan slot sebelum berangkat. Bila jadwal berubah, petugas menghubungi nomor yang tercantum pada pendaftaran.",
  ],
};

export function articleBody(title: string, excerpt: string): string[] {
  return [excerpt, ...TUBUH[jenis(title)](title), ...CLOSING];
}
