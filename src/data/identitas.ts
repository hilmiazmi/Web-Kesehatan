/**
 * IDENTITAS RUMAH SAKIT — satu tempat untuk seluruh data pengenal situs.
 *
 * SEMUA NILAI DI BAWAH INI FIKTIF. Sebelum situs dipakai sebagai situs resmi,
 * ganti nilai-nilai di objek ini dengan data rumah sakit yang sebenarnya.
 * Modul UI (`src/data/navigation.ts`) dan nilai bawaan pengaturan database
 * (`src/server/db/repo/content.ts`) keduanya membaca dari sini, sehingga satu
 * suntingan sudah cukup. Teks di dalam artikel dan halaman yang menyebut nama
 * lama tetap perlu diperiksa terpisah; tes `tests/identitas-fiktif.test.ts`
 * memberi tahu kalau placeholder masih tertinggal di luar modul ini.
 */

export const IDENTITAS = {
  nama: "RSUD Contoh Sehat",
  tagline: "Rumah Sehat Untuk Semua",
  deskripsi:
    "RSUD Contoh Sehat merupakan rumah sakit pemerintah daerah tipe B yang menyelenggarakan layanan kesehatan primer dan rujukan bagi warga Jabodetabek.",
  jenis: "Rumah Sakit Umum Daerah Tipe B",
  alamat: [
    "Jl. Contoh No. 123",
    "Ragunan, Pasar Minggu",
    "Jakarta Selatan, DKI Jakarta",
    "Indonesia 12560",
  ],
  telepon: "021 0000 0000",
  teleponHref: "tel:+622100000000",
  whatsapp: "+62 000 0000 0000",
  whatsappHref: "https://wa.me/620000000000",
  email: "info@rsudcontoh.go.id",
  jamRawatJalan: "Senin sampai Jumat, 07.30 sampai 14.00",
  catatanIgd: "Instalasi gawat darurat buka 24 jam",
  sosial: [
    {
      icon: "bi-facebook",
      href: "https://facebook.com",
      label: "Facebook",
      kelas: "social-facebook",
    },
    { icon: "bi-twitter-x", href: "https://x.com", label: "X", kelas: "social-x" },
    {
      icon: "bi-instagram",
      href: "https://instagram.com",
      label: "Instagram",
      kelas: "social-instagram",
    },
    {
      icon: "bi-youtube",
      href: "https://youtube.com",
      label: "YouTube",
      kelas: "social-youtube",
    },
  ],
  catatanFooter:
    "Situs demo untuk keperluan portofolio. Nama, kontak, foto, dan seluruh isi bersifat fiktif.",
} as const;

/** Alamat dalam satu baris, untuk kolom `address` di `site_settings`. */
export function alamatSatuBaris(): string {
  return IDENTITAS.alamat.join(", ");
}
