import Link from "next/link";
import AnimeAvatar from "@/components/ui/AnimeAvatar";
import CardCarousel from "@/components/ui/CardCarousel";
import { SOCIALS } from "@/data/navigation";
import InsuranceMark from "@/components/home/InsuranceMark";
import {
  FAQS,
  INSURANCES,
  REGISTRATION_OPTIONS,
  TESTIMONIALS,
} from "@/data/home";

/**
 * Section 9 — "Pendaftaran".
 *
 * Dulu seksi ini memuat tiga kartu ikon berukuran sama. Sekarang alur pasien
 * ditulis sebagai satu garis yang digambar oleh posisi gulir (lihat
 * `src/styles/alur-pasien.css`). Tiga kanal pendaftaran tetap tersedia sebagai
 * pintasan ringkas di bawah garis, sehingga tidak ada tautan yang hilang.
 * Seluruh waktu di bawah adalah contoh fiktif, bukan janji layanan.
 */
const LANGKAH_PASIEN = [
  { waktu: "07.02", judul: "Datang", isi: "Pintu utama terbuka. Petugas menyebut nama sebelum menanyakan keluhan." },
  { waktu: "07.06", judul: "Daftar", isi: "Satu loket untuk janji, rujukan, dan surat. Tidak perlu memilih tiga meja dulu." },
  { waktu: "07.24", judul: "Diperiksa", isi: "Ruang pemeriksaan, dokter membaca catatan yang sudah diisi sebelumnya." },
  { waktu: "08.10", judul: "Menunggu hasil", isi: "Layar di ruang tunggu menampilkan nama, bukan deretan angka." },
  { waktu: "08.41", judul: "Pulang", isi: "Resep dan surat keterangan dikirim ke pesan sebelum sampai di rumah." },
];

export function RegistrationSection() {
  return (
    <section id="pendaftaran" className="pendaftaran section">
      <div className="container section-title pb-0">
        <h2>Pendaftaran</h2>
      </div>

      <div className="container">
        <div className="alur-pasien">
          <div className="alur-pasien-pita" aria-hidden="true" />
          <div className="alur-pasien-rel">
            <div className="alur-pasien-garis" aria-hidden="true" />
            {LANGKAH_PASIEN.map((langkah) => (
              <div className="alur-langkah" key={langkah.judul}>
                <span className="alur-langkah-waktu">{langkah.waktu}</span>
                <h3>{langkah.judul}</h3>
                <p>{langkah.isi}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="alur-catatan">
          Waktu dan tahapan di atas adalah contoh alur, bukan jadwal layanan sungguhan.
        </p>

        <nav className="alur-pintasan" aria-label="Kanal pendaftaran">
          <span>Mulai dari sini:</span>
          {REGISTRATION_OPTIONS.map((o) => (
            <Link key={o.title} href={o.href} prefetch={false}>
              <span>{o.title}</span>
              <small>{o.description}</small>
            </Link>
          ))}
        </nav>
        <p className="alur-catatan">
          Di situs contoh ini ketiga kanal mengarah ke satu formulir pendaftaran.
        </p>
      </div>
    </section>
  );
}

/**
 * Section 10 — "Sosial Media".
 *
 * Catatan penting: pada situs referensi bagian ini RENDER KOSONG karena embed
 * Instagram tidak termuat (iframe diblokir atau sudah mati). Placeholder
 * dipakai, dan PRD bagian 12 melarang script pihak ketiga aktif secara default.
 */
export function SocialMediaSection() {
  return (
    <section id="sosial-media" className="about section light-background">
      <div className="container section-title pb-0">
        <h2>Sosial Media</h2>
      </div>

      <div className="container">
        <div className="row gy-3 gx-3">
          {SOCIALS.map((s) => (
            <div className="col-6 col-lg-3" key={s.icon}>
              <a
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                className={`social-card ${s.kelas}`}
              >
                <i className={`bi ${s.icon}`} aria-hidden="true" />
                <span>{s.label}</span>
                <small>Kanal resmi</small>
              </a>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/**
 * Section 11 — "Patient Experience" (testimoni). Teks karangan sendiri.
 *
 * Di situs referensi ini slider penuh yang berganti sendiri, satu testimoni
 * pada satu waktu, tanpa tombol navigasi dan hanya bullet pagination.
 */
export function TestimonialsSection() {
  return (
    <section id="testimoni" className="testimonials section">
      <div className="container">
        <div className="row align-items-center gy-4">
          {/* Pembagian kolom 5/7 mengikuti situs referensi (col-lg-5 info,
              col-lg-7 slider). Judulnya tetap h2, bukan h3 seperti di situs
              asal, supaya outline heading halaman tetap berurutan untuk
              pembaca layar. */}
          <div className="col-lg-5">
            <h2 className="testimonials-title">Patient Experience</h2>
            <p className="testimonials-sub">
              Cerita penuh inspirasi dari mereka yang telah mempercayai kami
            </p>
            <p className="testimonials-disclaimer">
              Contoh testimoni — data fiktif, bukan pengalaman pasien nyata.
            </p>
          </div>

          <div className="col-lg-7">
            <CardCarousel
              label="Testimoni pasien"
              className="testimonial-carousel"
              slidesPerView={1}
              autoplay
              speed={600}
              showNavigation={false}
            >
              {TESTIMONIALS.map((t, i) => (
                <figure className="testimonial" key={t.name}>
                  <div className="testimonial-body">
                    <i className="bi bi-quote" aria-hidden="true" />
                    <blockquote>{t.quote}</blockquote>
                  </div>
                  <figcaption className="testimonial-person">
                    <span className="testimonial-avatar" aria-hidden="true">
                      <AnimeAvatar variant={i} />
                    </span>
                    <div>
                      <span className="testimonial-bintang" role="img" aria-label="Contoh penilaian lima dari lima bintang">
                        {[0, 1, 2, 3, 4].map((n) => (
                          <i key={n} className="bi bi-star-fill" aria-hidden="true" />
                        ))}
                      </span>
                      <strong>{t.name}</strong>
                      <span>{t.role}</span>
                    </div>
                  </figcaption>
                </figure>
              ))}
            </CardCarousel>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Section 12 — "Asuransi". Nama mitra generik, bukan logo asli. */
export function InsuranceSection() {
  return (
    <section id="asuransi" className="asuransi section light-background">
      <div className="container section-title pb-0">
        <h2>Asuransi</h2>
      </div>

      <CardCarousel label="Mitra asuransi yang dilayani">
        {INSURANCES.map((name, i) => (
          <div
            className="insurance-item"
            role="img"
            aria-label={`Mitra ${name}`}
            key={name}
          >
            <InsuranceMark indeks={i} />
            <span>{name}</span>
          </div>
        ))}
      </CardCarousel>
    </section>
  );
}

/**
 * Section 13 — FAQ accordion. 9 pertanyaan, sesuai PRD bagian 9.
 *
 * Sifatnya detail native `<details>`, jadi tetap berfungsi tanpa JavaScript.
 */
export function FaqSection() {
  return (
    <section id="faq" className="faq section light-background">
      <div className="container section-title">
        <h2>Frequently Asked Questions</h2>
      </div>

      <div className="container">
        <div className="faq-list">
          {FAQS.map((f) => (
            <details className="faq-item" key={f.question}>
              <summary>
                <span>{f.question}</span>
                <i className="bi bi-plus-lg" aria-hidden="true" />
              </summary>
              <div className="faq-answer">
                <p>{f.answer}</p>
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}