import HeroSlider from "@/components/home/HeroSlider";
import DoctorSearchCard from "@/components/home/DoctorSearchCard";
import PriorityServices from "@/components/home/PriorityServices";
import FacilityTabs from "@/components/home/FacilityTabs";
import McuPackages from "@/components/home/McuPackages";
import NewsSection from "@/components/home/NewsSection";
import {
  AwardsSection,
  GallerySection,
} from "@/components/home/AwardsGallery";
import {
  FaqSection,
  InsuranceSection,
  RegistrationSection,
  SocialMediaSection,
  TestimonialsSection,
} from "@/components/home/HomeSections";
import {
  getPublicArticles,
  getPublicMcuPackages,
} from "@/lib/content-loader";
import { strukturDataBeranda } from "@/lib/struktur-data";
import "@/styles/home.css";
import "@/styles/alur-pasien.css";

/**
 * Halaman Home.
 *
 * Urutan 13 section di sini mengikuti DOM situs referensi yang sudah
 * diverifikasi (docs/design-tokens-terverifikasi.md bagian 4), bukan
 * daftar di PRD bagian 8.3 — hasilnya sama, tapi urutan ini berasal dari
 * pengukuran langsung.
 *
 * Catatan: situs asli memakai `id="services"` dua kali (Akreditasi dan
 * Asuransi). Di sini ID-nya dibedakan menjadi `akreditasi` dan `asuransi`
 * agar anchor link tidak bentrok.
 *
 * Halaman di-regenerate tiap menit supaya kartu berita di section 6 dan
 * paket MCU di section 5 ikut menampilkan isi database.
 */
export const revalidate = 60;

export default async function Home() {
  const [articles, mcuPackages] = await Promise.all([
    getPublicArticles(),
    getPublicMcuPackages("reguler"),
  ]);

  return (
    <>
      {/* JSON-LD untuk mesin pencari: rumah sakit, situs, dan FAQ. Tidak
          terlihat pengunjung, dan isinya diambil dari data yang sama dengan
          yang dirender di bawah, jadi tidak ada fakta kedua yang bisa basi. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: strukturDataBeranda() }}
      />
      {/* Beranda tidak punya judul yang terlihat secara visual, jadi judul
          utama halaman ini disembunyikan saja. Tanpa elemen h1, struktur
          heading beranda mulai dari h2 dan buruk untuk pembaca layar serta
          mesin pencari. Kelas visually-hidden datang dari Bootstrap. */}
      <h1 className="visually-hidden">
        RSUD Contoh Sehat: Instalasi Gawat Darurat 24 Jam dan Layanan
        Terpadu
      </h1>

      <HeroSlider />
      <DoctorSearchCard />
      <PriorityServices />
      <FacilityTabs />
      <McuPackages packages={mcuPackages} />
      <NewsSection articles={articles} />
      <AwardsSection />
      <GallerySection />
      <RegistrationSection />
      <SocialMediaSection />
      <TestimonialsSection />
      <InsuranceSection />
      <FaqSection />
    </>
  );
}
