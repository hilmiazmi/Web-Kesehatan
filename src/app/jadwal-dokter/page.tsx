import type { Metadata } from "next";
import {
  Atkinson_Hyperlegible,
  Bricolage_Grotesque,
  Chivo_Mono,
} from "next/font/google";
import Link from "next/link";
import "@/styles/jadwal-specimen.css";
import { hrefDaftarOnline } from "@/lib/daftar-online";
import PageHeader from "@/components/layout/PageHeader";
import CariDokter from "@/components/jadwal/CariDokter";
import JadwalTabel from "@/components/jadwal/JadwalTabel";
import { getPublicDoctors } from "@/lib/content-loader";

export const metadata: Metadata = {
  title: "Jadwal Dokter",
  description:
    "Cari jadwal praktik dokter RSUD Contoh Sehat berdasarkan spesialisasi, nama dokter, dan hari.",
};

export const revalidate = 60;

// Tiga face yang dipakai matriks jadwal, dimuat lewat next/font agar tidak
// meminta font ke host luar saat halaman dibuka (CSP tetap ketat).
const displaySpecimen = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-specimen-display",
  display: "swap",
});
const tubuhSpecimen = Atkinson_Hyperlegible({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-specimen-body",
  display: "swap",
});
const angkaSpecimen = Chivo_Mono({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-specimen-mono",
  display: "swap",
});

const duaAngka = (nilai: number) => String(nilai).padStart(2, "0");

/**
 * Halaman jadwal dokter.
 *
 * Kepala halaman memakai judul besar dan statistik, lalu matriks tujuh hari
 * yang langsung dirender di server. Data dokter tetap dibaca lewat
 * `getPublicDoctors()`, sehingga sumbernya identik dengan halaman lain dan
 * fallback statisnya tidak berubah.
 *
 * Kartu "Cari Dokter" lama tetap dipertahankan di bawah catatan sebagai jalan
 * pintas melihat satu dokter dan satu hari, tanpa mengganggu alur matriks.
 */
export default async function JadwalDokterPage() {
  const allDoctors = await getPublicDoctors();
  const doctors = allDoctors.map(({ slug, name, specialty, schedule }) => ({
    slug,
    name,
    specialty,
    schedule,
  }));
  const jumlahSpesialisasi = new Set(doctors.map((d) => d.specialty)).size;

  return (
    <>
      {/* Judul halaman dipindahkan ke kepala specimen, jadi PageHeader hanya
          menyisakan remah roti dan informasi kontak. */}
      <PageHeader trail={[{ label: "Jadwal Dokter" }]} />

      <section className="section section--kepala">
        <div className="container">
          <div
            className={`jadwal-specimen ${displaySpecimen.variable} ${tubuhSpecimen.variable} ${angkaSpecimen.variable}`}
          >
            <header className="jadwal-kepala">
              <div className="jadwal-kepala-utama">
                <h1>Tujuh hari, satu pandangan.</h1>
                <p className="jadwal-lede">
                  Cari dokter, lalu baca matriksnya dari kiri ke kanan. Jam yang
                  tidak tersedia dibiarkan kosong dan diberi tanda, bukan diisi
                  dengan teks menyesatkan.
                </p>
                <p className="jadwal-ringkas">
                  {duaAngka(doctors.length)} dokter · 7 hari ·{" "}
                  {duaAngka(jumlahSpesialisasi)} spesialisasi
                </p>
              </div>
            </header>

            <JadwalTabel doctors={doctors} />

            <ul className="jadwal-legenda" aria-label="Legenda jadwal">
              <li>
                <span
                  className="jadwal-contoh jadwal-contoh-sedia"
                  aria-hidden="true"
                />
                Praktik tersedia
              </li>
              <li>
                <span
                  className="jadwal-contoh jadwal-contoh-kosong"
                  aria-hidden="true"
                />
                Tidak ada jadwal, sengaja dikosongkan
              </li>
              <li>
                <span
                  className="jadwal-contoh jadwal-contoh-akhir-pekan"
                  aria-hidden="true"
                />
                Sabtu dan Minggu
              </li>
              <li>
                <span className="jadwal-legenda-jam">08.00–12.00</span> contoh
                jam praktik dalam WIB
              </li>
            </ul>

            <section
              className="jadwal-catatan"
              aria-labelledby="jadwal-catatan-judul"
            >
              <h2 id="jadwal-catatan-judul">Cara membaca matriks</h2>
              <p>
                Baris adalah dokter, kolom adalah hari. Tanda &quot;—&quot; berarti tidak
                ada jadwal pada hari itu, bukan data yang terlupa. Sabtu dan
                Minggu memakai jadwal lebih pendek. Seluruh jam dan nama di sini
                adalah contoh, bukan jadwal layanan sungguhan; setiap jam sudah
                diberi keterangan WIB.
              </p>
            </section>

            <div className="jadwal-aksi">
              <Link href={hrefDaftarOnline("/jadwal-dokter")} className="btn btn-primary">
                Daftar Online
              </Link>
              <Link href="/pelayanan/poliklinik" className="btn btn-tertiary">
                Lihat Poliklinik
              </Link>
            </div>

            <section
              className="jadwal-cari-lanjutan"
              aria-labelledby="jadwal-cari-lanjutan-judul"
            >
              <h2 id="jadwal-cari-lanjutan-judul">Cari jadwal per dokter</h2>
              <p>
                Ingin melihat jam praktik satu dokter pada satu hari saja? Pilih
                dari tiga kolom di bawah; hasilnya langsung tampil tanpa menunggu
                permintaan jaringan.
              </p>
              <CariDokter doctors={doctors} />
            </section>
          </div>
        </div>
      </section>
    </>
  );
}
