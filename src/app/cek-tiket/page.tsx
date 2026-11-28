import type { Metadata } from "next";
import PageBlocks from "@/components/halaman/PageBlocks";
import PageHeader from "@/components/layout/PageHeader";
import TicketCheckForm from "@/components/forms/ticket-check-form";
import { HALAMAN } from "@/data/halaman";
import { resolveTrail } from "@/lib/nav-path";

export const metadata: Metadata = {
  title: "Cek Status Tiket",
  description:
    "Periksa status kritik, saran, atau pengaduan yang sudah dikirim ke RSUD Contoh Sehat.",
};

/**
 * Halaman cek status tiket.
 *
 * Route sendiri diperlukan karena kolom kode tiket adalah input interaktif,
 * sedangkan `PageBlocks` sengaja tetap server component. Teks penjelasnya
 * tetap satu-satunya salinan di `HALAMAN["cek-tiket"]`, mengikuti pola
 * halaman `/kontak`.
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
      <PageHeader title={label} trail={trail} />

      <section className="section">
        <div className="container">
          <div className="row justify-content-center">
            <div className="col-lg-8">
              <p className="detail-lead">{isi.ringkas}</p>
              <PageBlocks blok={isi.blok} pathname="/cek-tiket" />

              <div className="card mt-3">
                <div className="card-content">
                  <TicketCheckForm />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
