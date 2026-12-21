import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import DaftarIsi from "@/components/berita/DaftarIsi";
import PageHeader from "@/components/layout/PageHeader";
import Photo from "@/components/ui/Photo";
import TextToSpeech from "@/components/ui/TextToSpeech";
import { siapkanDaftarIsi } from "@/lib/artikel-toc";
import { formatDate, stripHtml } from "@/lib/format";
import { strukturDataArtikel } from "@/lib/struktur-data";
import {
  fotoBerita,
  getPublicArticle,
  getPublicArticles,
} from "@/lib/content-loader";
import "@/styles/artikel.css";

/**
 * Halaman detail berita yang membaca langsung dari tabel `articles` saat runtime.
 *
 * Perubahan dari PRD butir 9: sebelumnya hanya slug dari `ARTICLES` yang
 * dilayani, dan isi halaman membaca array statis yang sama. Sekarang:
 *
 * 1. `generateStaticParams()` menyediakan slug semua berita yang ada saat
 *    build, dari `getPublicArticles()` yang membaca database dan mundur ke
 *    data statis kalau koneksi ditolak. Tanpa itu slug yang hanya ada di
 *    database tidak pernah ter-prerender dan `cek:tautan` melaporkan
 *    tautannya mati, padahal halamannya hidup lewat `dynamicParams`.
 * 2. `dynamicParams = true` mengizinkan artikel baru yang ditambah admin
 *    lewat panel dilayani saat diminta, tanpa perlu build ulang.
 * 3. `revalidate = 60` memperbarui halaman setiap menit sehingga perubahan
 *    isi yang diedit admin langsung terlihat oleh pengunjung.
 *
 * Tampilan mengikuti showcase rs-04: judul artikel menjadi satu-satunya h1 di
 * kepala artikel, sedangkan `PageHeader` dipanggil dengan `title=""` agar
 * hanya breadcrumb yang tampil dari komponen itu.
 */
export const dynamicParams = true;
export const revalidate = 60;

/** Estimasi waktu baca, dibulatkan ke atas dan minimal satu menit. */
const KATA_PER_MENIT = 200;

export async function generateStaticParams() {
  const articles = await getPublicArticles();
  return articles.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = await getPublicArticle(slug);

  if (!article) return { title: "Berita Tidak Ditemukan" };

  return {
    title: article.title,
    description: article.metaDescription ?? article.excerpt,
  };
}

export default async function DetailBeritaPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = await getPublicArticle(slug);

  if (!article) notFound();

  // Daftar lengkap untuk navigasi prev/next diambil dari loader yang sama,
  // jadi artikel baru dari database tetap punya navigasi antar-artikel.
  // Lingkaran prev/next hanya dibuat kalau ada minimal dua artikel; satu artikel
  // tidak berguna dan menambah satu klik sia-sia.
  const semua = await getPublicArticles();
  const posisi = semua.findIndex((a) => a.slug === slug);
  const adaNavigasi = semua.length > 1 && posisi >= 0;
  const foto = fotoBerita(article, posisi >= 0 ? posisi : 0, 1000, 560);

  const next = semua[(posisi + 1) % semua.length];
  const prev = semua[(posisi - 1 + semua.length) % semua.length];

  const isiTeks = article.bodyHtml
    ? stripHtml(article.bodyHtml)
    : (article.paragraphs?.join(". ") ?? article.excerpt);

  const jumlahKata = isiTeks.trim() ? isiTeks.trim().split(/\s+/).length : 0;
  const menitBaca = Math.max(1, Math.ceil(jumlahKata / KATA_PER_MENIT));

  // Id heading dan daftar isi dibuat di server dari HTML yang sudah melewati
  // render() di src/server/markdown.ts. Parser hanya menimpa tag h2/h3, jadi
  // isi artikel yang disanitasi tidak diubah selain penambahan atribut id.
  const { html: isiHtml, items: daftarIsi } = siapkanDaftarIsi(
    article.bodyHtml ?? "",
  );

  return (
    <>
      {/* Struktur data untuk mesin pencari. Tidak terlihat pengunjung; isinya
          diambil dari artikel yang sama dengan yang dirender di bawah. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: strukturDataArtikel({ ...article, imageUrl: foto.src }),
        }}
      />
      <PageHeader
        title=""
        trail={[{ label: "Berita" }, { label: "Detail Berita" }]}
      />

      <article className="artikel-halaman">
        <div className="container">
          <header className="artikel-kepala">
            <h1 className="artikel-kepala-judul">{article.title}</h1>
            {article.excerpt ? (
              <p className="artikel-standfirst">{article.excerpt}</p>
            ) : null}

            <div className="artikel-meta">
              <span>
                Oleh <b>{article.author ?? "Redaksi"}</b>
              </span>
              <time dateTime={article.date}>{formatDate(article.date)}</time>
              <span className="artikel-meta-waktu">
                Waktu baca ± {menitBaca} menit
              </span>
              {article.category ? <span>{article.category}</span> : null}
            </div>

            <div className="artikel-tts">
              <TextToSpeech text={isiTeks} title={article.title} />
            </div>
          </header>

          <div className="artikel-sampul">
            <Photo
              src={foto.src}
              alt={article.title}
              sizes="(max-width: 992px) 100vw, 900px"
              preload
              height={420}
              radius="top"
              unoptimized={foto.unoptimized}
            />
          </div>

          <div
            className={`artikel-baca${
              daftarIsi.length === 0 ? " artikel-baca--tanpa-toc" : ""
            }`}
          >
            <DaftarIsi items={daftarIsi} />

            <div className="artikel-tubuh">
              <aside className="artikel-catatan">
                <strong>Catatan redaksi</strong>
                RSUD Contoh Sehat adalah identitas fiktif. Isi artikel ini
                adalah contoh penulisan informasi publik, bukan nasihat medis
                maupun data layanan sungguhan.
              </aside>

              {article.bodyHtml ? (
                // `body_html` comes from `render()` in `src/server/markdown.ts`,
                // which strips dangerous tags and attributes. Sanitation
                // happens once, on write, and is not repeated here.
                <div
                  className="artikel-isi"
                  dangerouslySetInnerHTML={{ __html: isiHtml }}
                />
              ) : (
                <div className="artikel-isi">
                  {article.paragraphs?.map((p, i) => <p key={i}>{p}</p>)}
                </div>
              )}

              {!isiHtml.includes("<blockquote") && article.excerpt ? (
                // Ringkasan artikel sudah berasal dari data yang sama, jadi
                // kutipan ini tidak mengarang pernyataan baru. Dipakai hanya
                // kalau isi artikel memang tidak memuat blockquote.
                <blockquote className="artikel-kutipan">
                  <p>{article.excerpt}</p>
                  <cite>{article.author ?? "Redaksi"} · RSUD Contoh Sehat</cite>
                </blockquote>
              ) : null}

              <p className="artikel-akhir">
                Akhir artikel · RSUD Contoh Sehat, identitas fiktif.
              </p>

              {adaNavigasi && (
                <nav className="article-nav" aria-label="Navigasi artikel">
                  <Link
                    href={`/berita/${prev.slug}`}
                    className="article-nav-link"
                  >
                    <small>Sebelumnya</small>
                    <span>{prev.title}</span>
                  </Link>
                  <Link
                    href={`/berita/${next.slug}`}
                    className="article-nav-link text-end"
                  >
                    <small>Berikutnya</small>
                    <span>{next.title}</span>
                  </Link>
                </nav>
              )}

              <div className="text-center mt-5">
                <Link href="/berita" className="btn btn-primary">
                  Semua Berita
                </Link>
              </div>
            </div>
          </div>
        </div>
      </article>
    </>
  );
}
