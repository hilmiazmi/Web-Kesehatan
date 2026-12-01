/**
 * Penyusun jejak remah roti panel admin.
 *
 * Dipisah dari komponennya supaya bisa diuji tanpa DOM. Aturan yang paling
 * mudah salah: tidak semua potongan URL punya halaman. `/admin/records` dan
 * `/admin/inbox` hanya nama kelompok, halaman yang benar ada satu tingkat di
 * bawahnya (`/admin/records/doctors`). Kalau potongan itu tetap dibuat sebagai
 * tautan, Next.js akan melakukan prefetch ke rute yang tidak ada dan konsol
 * peramban mencatat 404 di setiap halaman records.
 */

const LABEL: Record<string, string> = {
  admin: "Panel Admin",
  records: "Isi situs",
  laporan: "Laporan",
  inbox: "Inbox",
  pengaturan: "Pengaturan situs",
  beds: "Kapasitas bed",
  users: "Pengguna",
  akun: "Akun saya",
  riwayat: "Riwayat perubahan",
  kunjungan: "Kunjungan",
  bpjs: "BPJS",
  dokter: "Dokter",
  pendapatan: "Pendapatan",
  ulasan: "Ulasan",
};

/**
 * Potongan URL yang hanya berfungsi sebagai nama kelompok. Dicek pada posisi
 * setelah `admin` saja, jadi tabel atau jenis inbox yang kebetulan bernama
 * sama tidak ikut terpengaruh.
 */
const TANPA_HALAMAN = new Set(["records", "inbox", "laporan"]);

export type JejakRemah = {
  slug: string;
  label: string;
  href: string;
  /** `false` untuk kelompok tanpa halaman dan untuk potongan terakhir. */
  tautan: boolean;
};

/** Slug yang tidak dikenal tetap bisa dibaca, misalnya `rawat-inap`. */
function dariSlug(slug: string): string {
  return slug.replace(/-/g, " ").replace(/\b\w/g, (huruf) => huruf.toUpperCase());
}

export function jejakRemah(
  pathname: string,
  labelTabel: ReadonlyMap<string, string> = new Map(),
  labelInbox: ReadonlyMap<string, string> = new Map(),
): JejakRemah[] {
  const bagian = pathname.split("/").filter(Boolean);

  return bagian.map((slug, indeks) => {
    const sebelumnya = bagian[indeks - 1];
    const label =
      sebelumnya === "records"
        ? (labelTabel.get(slug) ?? dariSlug(slug))
        : sebelumnya === "inbox"
          ? (labelInbox.get(slug) ?? dariSlug(slug))
          : (LABEL[slug] ?? dariSlug(slug));

    const kelompok = indeks === 1 && TANPA_HALAMAN.has(slug);
    const terakhir = indeks === bagian.length - 1;

    return {
      slug,
      label,
      href: `/${bagian.slice(0, indeks + 1).join("/")}`,
      tautan: !kelompok && !terakhir,
    };
  });
}
