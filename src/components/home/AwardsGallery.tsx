import AwardArt from "@/components/home/AwardArt";
import CardCarousel from "@/components/ui/CardCarousel";
import GalleryLightbox from "@/components/ui/GalleryLightbox";
import { AWARDS, GALLERY } from "@/data/home";
import { GALLERY_PHOTOS, photo } from "@/data/images";

/**
 * Section 7 — "Akreditasi & Penghargaan".
 * Section 8 — "Gallery".
 *
 * Digabung dalam satu file karena keduanya satu berkas sederhana tanpa state.
 *
 * Perbedaan penting: akreditasi di situs referensi berupa carousel
 * 4-tampilan, sedangkan gallery berupa grid statis empat kolom tanpa
 * interaksi. Karena itu hanya akreditasi yang memakai CardCarousel.
 *
 * Ilustrasi penghargaan digambar di komponen `AwardArt`, bukan foto acak:
 * foto picsum menghasilkan pemandangan yang tidak ada kaitannya dengan kartu
 * akreditasi, dan sertifikat asli dari situs rujukan tidak boleh disalin.
 */
export function AwardsSection() {
  return (
    <section id="akreditasi" className="penghargaan section">
      <div className="container section-title pb-0">
        <h2>Akreditasi &amp; Penghargaan</h2>
      </div>

      <CardCarousel label="Akreditasi dan penghargaan">
        {AWARDS.map((a, i) => (
          // Kartu pertama diberi penanda supaya deretan tidak terbaca sebagai
          // empat kartu identik. Ilustrasi digambar langsung di dalam
          // `.penghargaan-img`; kotak foto di dalam kartu dihapus karena hanya
          // menambah satu permukaan bersarang.
          <div className="card" key={a}>
            {/* Pembungkus `image-content` sengaja tidak dipakai: aturannya
                mengunci tinggi 190px yang tidak ada di situs acuan. */}
            <div className="penghargaan-img text-center">
              {/* Judul kartu ada di `<h3>` tepat di bawah, jadi ilustrasinya
                  dinyatakan dekoratif supaya tidak dibacakan dua kali. */}
              <div
                className={`penghargaan-seni${i === 0 ? " penghargaan-seni-unggulan" : ""}`}
                role="presentation"
                aria-hidden="true"
              >
                <AwardArt indeks={i} />
              </div>
            </div>
            <div className="card-content">
              {i === 0 ? (
                <span className="penghargaan-unggulan-label">Utama</span>
              ) : null}
              <h3 className="card-title">{a}</h3>
            </div>
          </div>
        ))}
      </CardCarousel>
    </section>
  );
}

export function GallerySection() {
  return (
    <section id="galeri" className="gallery section light-background">
      <div className="container section-title pb-0">
        <h2>Gallery</h2>
      </div>

      <div className="container">
        <GalleryLightbox
          className="gallery-grid"
          height={215}
          sembunyikanCaption
          sizes="(max-width: 992px) 50vw, 25vw"
          foto={GALLERY.map((g, i) => ({
            src: photo(GALLERY_PHOTOS[i % GALLERY_PHOTOS.length], 400, 400),
            // Nama unit ada di caption (tersembunyi secara visual di grid
            // beranda), jadi `alt` dikosongkan agar tidak dibacakan dua kali.
            alt: "",
            caption: g,
          }))}
        />
      </div>
    </section>
  );
}