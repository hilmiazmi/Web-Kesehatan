import type { Metadata } from "next";
import PageBlocks from "@/components/halaman/PageBlocks";
import PageHeader from "@/components/layout/PageHeader";
import TicketCheckForm from "@/components/forms/ticket-check-form";
import { HALAMAN } from "@/data/halaman";
import { resolveTrail } from "@/lib/nav-path";
import "@/styles/cek-tiket.css";

export const metadata: Metadata = {
  title: "Cek Status Tiket",
  description:
    "Periksa status kritik, saran, atau pengaduan yang sudah dikirim ke RSUD Contoh Sehat.",
};

/**
 * Halaman cek status tiket.
 *
 * Judul besarnya dipusatkan di sini, sehingga `PageHeader` sengaja dipanggil
 * dengan judul kosong: remah roti tetap ada, tetapi tidak ada dua h1. Kalimat
 * penjelas tetap satu-satunya salinan di `HALAMAN["cek-tiket"]`, sama seperti
 * halaman `/kontak`. CSS halaman ini diimpor dari sini mengikuti pola
 * `home.css`, bukan dari layout global.
 */
export default function CekTiketPage() {
  const isi = HALAMAN["cek-tiket"];
  const navTrail = resolveTrail("/cek-tiket");
  const label = navTrail?.at(-1)?.label ?? "Cek Status Tiket";
  const trail =
    navTrail?.map((t, i) => ({
      label: t.label,
      ...(i === navTrail.length - 1 ? {} : { href: t.href }),
    })) ?? [{ label }];

  return (
    <>
      <PageHeader title="" trail={trail} />

      <section className="cek-tiket-halaman">
        <div className="ct-wrap">
          <h1 className="ct-judul">Cek tiket Anda, tanpa perlu menelepon.</h1>
          <p className="ct-lede">{isi.ringkas}</p>

          <div className="ct-keterangan">
            <PageBlocks blok={isi.blok} pathname="/cek-tiket" />
          </div>

          <div className="ct-garis" aria-hidden="true" />

          <h2 className="visually-hidden">Periksa kode tiket</h2>
          <TicketCheckForm />
        </div>
      </section>
    </>
  );
}
