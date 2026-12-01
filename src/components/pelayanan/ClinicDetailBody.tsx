import Link from "next/link";
import { hrefDaftarOnline } from "@/lib/daftar-online";
import Photo from "@/components/ui/Photo";
import TextToSpeech from "@/components/ui/TextToSpeech";
import { DetailLayout, JUDUL_LAYANAN } from "@/components/pelayanan/DetailLayout";
import DoctorCard from "@/components/pelayanan/DoctorCard";
import { CLINIC_DETAILS, type ClinicDetail } from "@/data/clinics";
import { gabungTeks } from "@/data/halaman";
import { type Doctor } from "@/data/doctors";
import { doctorsForClinic } from "@/lib/poliklinik";
import { fotoKlinik, photo } from "@/data/images";

/**
 * Isi halaman detail satu klinik.
 *
 * Berkas ini sengaja terpisah dari `ClinicCardGrid.tsx`. `ClinicDirectory`
 * adalah komponen client karena tabnya butuh `useState`, dan ia mengimpor
 * `ClinicCardGrid`. Kalau `ClinicDetailBody` ikut tinggal di berkas itu, seluruh
 * modul ini — beserta `DetailLayout`, `DetailSidebar`, dan isi penuh 25 detail
 * klinik — ikut masuk client graph dan dikirim ke browser, padahal tidak ada
 * yang merendernya di direktori.
 */
export function ClinicDetailBody({
  detail,
  semuaDokter = [],
}: {
  detail: ClinicDetail & { clinicSlug: string; clinicName: string };
  semuaDokter?: Doctor[];
}) {
  // Foto dipilih dari nama klinik, bukan dari posisinya di daftar: posisi tidak
  // tahu isi klinik dan bisa memberi Klinik Mata foto apotek atau MRI.
  const foto = fotoKlinik(detail.name);

  // Daftar dokter datang dari halaman server yang sudah memakai sumber tunggal
  // `getPublicDoctors()`, bukan dari modul statis. Klinik yang tidak menandai
  // spesialisasinya tetap punya halaman detail tanpa blok ini.
  const doctors = doctorsForClinic(detail, semuaDokter);

  // Teks baca-nyaring hanya isi deskriptif yang statis: deskripsi, judul
  // bagian, daftar layanan, dan jam praktik. Kartu dokter tidak ikut karena
  // jadwalnya berganti tiap pekan; tabel jadwal di kartu sudah dibaca sendiri
  // oleh pembaca layar, dan salinan teks tunggal cepat kedaluwarsa.
  const teks = gabungTeks([
    detail.description,
    JUDUL_LAYANAN,
    ...detail.services,
    detail.hours,
  ]);

  return (
    <DetailLayout
      items={CLINIC_DETAILS.map((d) => ({
        href: `/pelayanan/poliklinik/${d.slug}`,
        label: d.name,
      }))}
      currentHref={`/pelayanan/poliklinik/${detail.slug}`}
    >
      <article>
        <h1 className="detail-title">{detail.name}</h1>

        <div className="detail-body-photo">
          <Photo
            src={photo(foto, 900, 600)}
            // `<h1>` di atas sudah menyebut nama klinik; foto ini ilustrasi,
            // bukan bukti dokumentasi unit tersebut.
            alt=""
            sizes="(max-width: 992px) 100vw, 720px"
            preload
            height={280}
            radius="all"
          />
        </div>

        <p className="detail-lead">{detail.description}</p>

        <TextToSpeech text={teks} title={detail.name} />

        <h2 className="detail-subheading">{JUDUL_LAYANAN}</h2>
        <ul className="detail-list">
          {detail.services.map((s) => (
            <li key={s}>
              <i className="bi bi-check-circle" aria-hidden="true" />
              {s}
            </li>
          ))}
        </ul>

        <p className="klinik-panel-hours">
          <i className="bi bi-clock" aria-hidden="true" />
          {detail.hours}
        </p>

        {doctors.length > 0 && (
          <>
            <h2 className="detail-subheading">Dokter dan Jadwal Praktik</h2>
            <div className="row gy-4 gx-4">
              {doctors.map((d) => (
                <div className="col-md-6 col-lg-4" key={d.slug}>
                  <DoctorCard doctor={d} />
                </div>
              ))}
            </div>
          </>
        )}

        <div className="d-flex gap-2 flex-wrap mt-4">
          <Link
            href={hrefDaftarOnline(`/pelayanan/poliklinik/${detail.clinicSlug}`, {
              spesialitas: detail.specialty,
            })}
            className="btn btn-primary"
          >
            Daftar Online
          </Link>
          <Link href="/pelayanan/poliklinik" className="btn btn-tertiary">
            Semua Poliklinik
          </Link>
        </div>
      </article>
    </DetailLayout>
  );
}