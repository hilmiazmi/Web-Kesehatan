import type { Metadata } from "next";
import { Bodoni_Moda, Geist, Geist_Mono } from "next/font/google";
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
const displaySpecimen = Bodoni_Moda({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-specimen-display",
  display: "swap",
});
const tubuhSpecimen = Geist({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-specimen-body",
  display: "swap",
});
const angkaSpecimen = Geist_Mono({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-specimen-mono",
  display: "swap",
});

/**
 * Halaman jadwal dokter.
 *
 * Halaman acuan `/jadwal-dokter` di situs referensi memuat kartu "Cari Dokter"
 * dengan tiga pilihan berurutan, lalu tabel yang dimuat lewat permintaan
 * jaringan setelah dokter dipilih. Bagian kartunya ditiru di sini; bagian
 * tabelnya sengaja dibuat berbeda, yaitu seluruh jadwal langsung dirender di
 * server. Alasannya ada di `src/components/jadwal/JadwalTabel.tsx`.
 *
 * Data dokter dibaca melalui loader `getPublicDoctors()`, yang menghubungkan
 * ke tabel database dokter & jadwal secara dinamis saat mode live, dan tetap
 * aman fallback ke data statis bawaan.
 */
export default async function JadwalDokterPage() {
  const allDoctors = await getPublicDoctors();
  const doctors = allDoctors.map(({ slug, name, specialty, schedule }) => ({
    slug,
    name,
    specialty,
    schedule,
  }));

  return (
    <>
      <PageHeader
        title="Jadwal Dokter"
        subtitle="Pilih spesialisasi, nama dokter, dan hari untuk melihat jam praktiknya."
        trail={[{ label: "Jadwal Dokter" }]}
      />

      <section className="section">
        <div className="container">
          <CariDokter doctors={doctors} />

          <div
            className={`jadwal-specimen ${displaySpecimen.variable} ${tubuhSpecimen.variable} ${angkaSpecimen.variable}`}
          >
            <div className="jadwal-specimen-head">
              <h2>
                {doctors.length} dokter, {new Set(doctors.map((d) => d.specialty)).size}{" "}
                spesialisasi
              </h2>
              <p>Waktu dalam WIB. Jadwal dibaca dari data publik proyek.</p>
            </div>
            <JadwalTabel doctors={doctors} />
          </div>

          <div className="d-flex gap-2 flex-wrap mt-4">
            <Link href={hrefDaftarOnline("/jadwal-dokter")} className="btn btn-primary">
              Daftar Online
            </Link>
            <Link href="/pelayanan/poliklinik" className="btn btn-tertiary">
              Lihat Poliklinik
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
