import { describe, expect, it } from "vitest";
import { FAQS } from "@/data/home";
import { strukturDataArtikel, strukturDataBeranda } from "@/lib/struktur-data";

/**
 * Penjaga JSON-LD beranda.
 *
 * Dua hal di sini tidak bisa dijamin mata: JSON-nya harus tetap bisa diurai
 * mesin pencari setelah di-escape, dan FAQ di dalamnya harus sama persis
 * dengan yang terlihat di halaman. Sisanya urusan mesin pencari, bukan tes.
 */
function graf(): Array<Record<string, unknown>> {
  return (JSON.parse(strukturDataBeranda()) as { "@graph": Array<Record<string, unknown>> })["@graph"];
}

describe("struktur data beranda", () => {
  it("JSON-nya valid dan memuat rumah sakit, situs, lalu FAQ", () => {
    const data = JSON.parse(strukturDataBeranda()) as Record<string, unknown>;
    expect(data["@context"]).toBe("https://schema.org");
    expect(graf().map((n) => n["@type"])).toEqual(["Hospital", "WebSite", "FAQPage"]);
  });

  it("FAQ-nya sama persis dengan yang dirender di halaman", () => {
    const faq = graf().find((n) => n["@type"] === "FAQPage") as {
      mainEntity: Array<{ name: string; acceptedAnswer: { text: string } }>;
    };
    expect(faq.mainEntity).toHaveLength(FAQS.length);
    expect(faq.mainEntity[0]?.name).toBe(FAQS[0]?.question);
    expect(faq.mainEntity[0]?.acceptedAnswer.text).toBe(FAQS[0]?.answer);
  });

  it("tidak pernah memuat '<' mentah", () => {
    // `</script>` di dalam blok JSON-LD menutup tag lebih awal, dan sisanya
    // dibaca sebagai HTML. Escaping-nya harus tetap ada walau isinya statis.
    expect(strukturDataBeranda()).not.toContain("<");
  });

  it("alamat web-nya mengikuti URL situs, bukan localhost yang ditulis tangan", () => {
    const lama = process.env["NEXT_PUBLIC_SITE_URL"];
    process.env["NEXT_PUBLIC_SITE_URL"] = "https://rsud.example.go.id/";
    try {
      const rumahSakit = graf()[0] as { url: string; "@id": string };
      expect(rumahSakit.url).toBe("https://rsud.example.go.id");
      expect(rumahSakit["@id"]).toBe("https://rsud.example.go.id/#rumah-sakit");
    } finally {
      if (lama === undefined) delete process.env["NEXT_PUBLIC_SITE_URL"];
      else process.env["NEXT_PUBLIC_SITE_URL"] = lama;
    }
  });
});

describe("struktur data artikel", () => {
  const artikel = {
    slug: "edukasi-gizi-bagi-keluarga",
    title: "Edukasi Gizi Bagi Keluarga",
    date: "2026-07-08",
    excerpt: "Pola makan seimbang.",
    author: "Redaksi",
  };

  it("adalah NewsArticle dengan alamat absolut halaman detail", () => {
    const data = JSON.parse(strukturDataArtikel(artikel)) as {
      "@type": string;
      headline: string;
      mainEntityOfPage: { "@id": string };
    };
    expect(data["@type"]).toBe("NewsArticle");
    expect(data.headline).toBe(artikel.title);
    expect(data.mainEntityOfPage["@id"]).toMatch(/\/berita\/edukasi-gizi-bagi-keluarga$/);
  });

  it("gambar relatif dijadikan absolut, gambar http dibiarkan", () => {
    const lokal = JSON.parse(strukturDataArtikel({ ...artikel, imageUrl: "/foto/artikel.jpg" })) as { image: string[] };
    expect(lokal.image[0]).toMatch(/^https?:\/\/.+\/foto\/artikel\.jpg$/);

    const luar = JSON.parse(
      strukturDataArtikel({ ...artikel, imageUrl: "https://images.unsplash.com/x.jpg" }),
    ) as { image: string[] };
    expect(luar.image[0]).toBe("https://images.unsplash.com/x.jpg");
  });

  it("tanpa gambar memakai opengraph-image situs", () => {
    const data = JSON.parse(strukturDataArtikel(artikel)) as { image: string[] };
    expect(data.image[0]).toMatch(/\/opengraph-image$/);
  });

  it("tidak memuat '<' mentah", () => {
    expect(strukturDataArtikel({ ...artikel, title: "A < B </script>" })).not.toContain("<");
  });
});
