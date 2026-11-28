import Link from "next/link";
import Photo from "@/components/ui/Photo";
import CardCarousel from "@/components/ui/CardCarousel";
import { MCU_PACKAGES } from "@/data/home";
import { PHOTO, PRIORITY_PHOTOS, photo } from "@/data/images";
import { formatIDR } from "@/lib/format";
import type { PublicMcuPackage } from "@/lib/content-loader";

/**
 * Section 5 — "Paket MCU & Promosi".
 *
 * 8 paket reguler, sesuai jumlah di situs referensi. Harga di sini angka
 * karangan sendiri (PRD bagian 9: harga referensi tidak ditampilkan publik).
 *
 * Di situs referensi kedelapan paket berada di carousel 4-tampilan, jadi tinggi
 * section tetap sewajarnya berapa pun jumlah paket.
 *
 * Mendukung data dinamis dari tabel `mcu_packages` lewat prop `packages`.
 */
export default function McuPackages({
  packages = MCU_PACKAGES,
}: {
  packages?: PublicMcuPackage[];
}) {
  return (
    <section id="mcu" className="section pb-3">
      <div className="container section-title pb-4">
        <h2>Paket MCU &amp; Promosi</h2>
        <p>&quot;Berbagai penawaran istimewa untuk Anda&quot;</p>
      </div>

      <CardCarousel label="Paket medical check up dan promosi">
        {packages.map((p, i) => (
          <div className="card" key={p.slug}>
            {/* `Photo` sudah membawa wrapper `.photo-box` sendiri; membungkus
                lagi membuat aturan `.image-content img` (tinggi 190px tetap)
                mengalahkan prop `height` di bawah. */}
            <Photo
              src={photo(PRIORITY_PHOTOS[i % PRIORITY_PHOTOS.length] ?? PHOTO.mcu, 600, 400)}
              // Nama paket ada di kartu di bawah foto.
              alt=""
              sizes="(max-width: 576px) 100vw, (max-width: 992px) 50vw, 300px"
              height={150}
              radius="top"
            />

            <div className="card-content">
              <h3 className="card-title">{p.title}</h3>
              <p className="mcu-price">{formatIDR(p.price)}</p>
              <ul className="mcu-items">
                {p.items.slice(0, 3).map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              {/* Di bawah lipatan: tanpa prefetch (hemat RSC, lihat Footer). */}
              <Link
                href={`/pelayanan/mcu/reguler/${p.slug}`}
                className="btn btn-primary"
                prefetch={false}
              >
                Detail
              </Link>
            </div>
          </div>
        ))}
      </CardCarousel>
    </section>
  );
}
