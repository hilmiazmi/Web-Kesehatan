import type { MetadataRoute } from "next";
import { SITE } from "@/data/navigation";

/**
 * Manifest aplikasi web.
 *
 * Tanpa berkas ini, ponsel yang menyimpan situs ke layar utama memakai judul
 * halaman pertama yang dibuka dan ikon tangkapan layar, bukan nama dan ikon
 * rumah sakit. Yang dibaca di sini: nama pendek di bawah ikon, warna bilah
 * status, dan ikon bertipe maskable yang aman dipotong bentuk apa pun
 * (lingkaran, kapsul, persegi membulat).
 *
 * `theme_color` sengaja sama dengan meta theme-color di `layout.tsx`
 * (`#1a77cc`), dan `tests/theme-color.test.ts` mengunci keduanya supaya tidak
 * berbeda diam-diam. `display: standalone` dipakai supaya saat dibuka dari
 * layar utama tidak ada bilah alamat, karena seluruh navigasi sudah ada di
 * halaman.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE.name} | ${SITE.tagline}`,
    short_name: SITE.name,
    description: SITE.description,
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#1a77cc",
    lang: "id",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
