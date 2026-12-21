import { CONTACT, SITE } from "@/data/navigation";
import { FAQS } from "@/data/home";
import { IDENTITAS } from "@/data/identitas";
import { siteUrl } from "@/lib/site-url";

/**
 * JSON-LD beranda: rumah sakit, situs, dan FAQ.
 *
 * Mesin pencari membacanya untuk panel pengetahuan dan hasil FAQ, dan tidak
 * ada satu pun tag di sini yang terlihat pengunjung. Semua nilainya diambil
 * dari sumber yang sama dengan yang dirender di halaman, jadi tidak ada fakta
 * kedua yang bisa basi saat konten berubah.
 *
 * Serialisasinya meng-escape `<` menjadi `\u003c`. Tanpa itu, teks yang memuat
 * `</script>` menutup tag sebelum waktunya dan sisa JSON-nya dibaca sebagai
 * HTML. Isinya sekarang statis, tetapi fungsinya tidak boleh bergantung pada
 * itu.
 */
export function strukturDataBeranda(): string {
  const dasar = siteUrl();
  const rumahSakit = `${dasar}/#rumah-sakit`;
  const grafik = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Hospital",
        "@id": rumahSakit,
        name: SITE.name,
        description: SITE.description,
        url: dasar,
        telephone: CONTACT.phone,
        email: CONTACT.email,
        address: {
          "@type": "PostalAddress",
          streetAddress: IDENTITAS.alamat.join(", "),
        },
      },
      {
        "@type": "WebSite",
        "@id": `${dasar}/#situs`,
        url: dasar,
        name: SITE.name,
        inLanguage: "id-ID",
        publisher: { "@id": rumahSakit },
      },
      {
        "@type": "FAQPage",
        "@id": `${dasar}/#faq`,
        mainEntity: FAQS.map((f) => ({
          "@type": "Question",
          name: f.question,
          acceptedAnswer: { "@type": "Answer", text: f.answer },
        })),
      },
    ],
  };
  return JSON.stringify(grafik).replace(/</g, "\\u003c");
}

/** Bentuk minimal artikel yang dibutuhkan struktur data. */
export type ArtikelStruktur = {
  slug: string;
  title: string;
  /** Tanggal terbit `YYYY-MM-DD`. */
  date: string;
  excerpt: string;
  author?: string;
  /** URL foto, boleh relatif terhadap situs. */
  imageUrl?: string;
};

/**
 * JSON-LD satu halaman berita: `NewsArticle`.
 *
 * Berbeda dari beranda yang punya banyak node, halaman detail hanya berisi
 * satu artikel, jadi bentuknya datar. Alamat kanonik dan gambar dibuat absolut
 * di sini karena mesin pencari menolak URL relatif, dan halaman ini bisa dibuka
 * dari domain mana pun yang menjalankan aplikasinya.
 *
 * `datePublished` memakai tanggal terbit saja, bukan jam. Data artikel memang
 * tidak menyimpan jam, dan mengarang jam 00:00 akan lebih buruk daripada
 * mengosongkannya.
 */
export function strukturDataArtikel(artikel: ArtikelStruktur): string {
  const dasar = siteUrl();
  const alamat = `${dasar}/berita/${artikel.slug}`;
  const gambar = artikel.imageUrl
    ? artikel.imageUrl.startsWith("http")
      ? artikel.imageUrl
      : `${dasar}${artikel.imageUrl.startsWith("/") ? "" : "/"}${artikel.imageUrl}`
    : `${dasar}/opengraph-image`;

  const grafik = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    mainEntityOfPage: { "@type": "WebPage", "@id": alamat },
    headline: artikel.title,
    description: artikel.excerpt,
    datePublished: artikel.date,
    image: [gambar],
    author: { "@type": "Organization", name: artikel.author ?? SITE.name },
    publisher: { "@type": "Organization", name: SITE.name, url: dasar },
    inLanguage: "id-ID",
  };
  return JSON.stringify(grafik).replace(/</g, "\\u003c");
}
