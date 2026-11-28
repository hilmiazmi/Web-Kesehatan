/**
 * Indeks pencarian situs berasal dari data yang sudah ada, bukan data baru.
 *
 * Modul ini sengaja murni: tidak memakai React, DOM, atau database. Bagian
 * klien memuatnya hanya saat modal pencarian dibuka, supaya data tidak
 * ikut masuk bundel awal.
 */
import { CLINIC_DETAILS, CLINICS } from "@/data/clinics";
import { DOCTORS } from "@/data/doctors";
import { ADMINISTRASI } from "@/data/halaman/administrasi";
import { AULA } from "@/data/halaman/aula";
import { BUDAYA_KESELAMATAN } from "@/data/halaman/budaya-keselamatan";
import { DIKLAT_DETAIL } from "@/data/halaman/diklat-detail";
import { DIKLAT_INDUK } from "@/data/halaman/diklat-induk";
import { DOKUMEN } from "@/data/halaman/dokumen";
import { INFORMASI_INDUK } from "@/data/halaman/informasi-induk";
import { KARIR } from "@/data/halaman/karir";
import { MCU } from "@/data/halaman/mcu";
import { PELAYANAN_MEDIS } from "@/data/halaman/pelayanan-medis";
import { PELAYANAN_UTAMA } from "@/data/halaman/pelayanan-utama";
import { PENGADUAN } from "@/data/halaman/pengaduan";
import { SKM } from "@/data/halaman/skm";
import { TENTANG } from "@/data/halaman/tentang";
import { ZONA_MEDIA } from "@/data/halaman/zona-media";
import { ZONA } from "@/data/halaman/zona";
import { ARTICLES } from "@/data/home";
import {
  FOOTER_LINKS,
  FOOTER_RELATED,
  HEADER_CTAS,
  NAV_ITEMS,
  type NavChild,
  type NavItem,
} from "@/data/navigation";
import { humanize } from "@/lib/nav-path";


/** Kumpulkan teks dari blok halaman tanpa bergantung pada helper versi repo. */
function teksDariBlok(blok: unknown): string {
  if (blok === null || blok === undefined) return "";
  if (typeof blok === "string" || typeof blok === "number") return String(blok);
  if (Array.isArray(blok)) return blok.map(teksDariBlok).join(" ");
  if (typeof blok === "object") {
    return Object.entries(blok as Record<string, unknown>)
      .filter(([kunci]) => kunci !== "jenis")
      .map(([, nilai]) => teksDariBlok(nilai))
      .join(" ");
  }
  return "";
}


/**
 * `utama.ts` sengaja tidak diimpor: ia menarik `@/lib/sitemap` yang memakai
 * `node:fs`, dan itu membuat Turbopack panic saat modul ini masuk graf klien.
 * Halaman di sana sudah tercakup dari data navigasi.
 */
const HALAMAN_CARI = {
  ...TENTANG,
  ...PELAYANAN_UTAMA,
  ...PELAYANAN_MEDIS,
  ...MCU,
  ...ADMINISTRASI,
  ...DIKLAT_INDUK,
  ...DIKLAT_DETAIL,
  ...INFORMASI_INDUK,
  ...AULA,
  ...KARIR,
  ...PENGADUAN,
  ...SKM,
  ...BUDAYA_KESELAMATAN,
  ...DOKUMEN,
  ...ZONA,
  ...ZONA_MEDIA,
};

export type KategoriCari = "Halaman" | "Berita" | "Klinik" | "Dokter";

export type EntriCari = {
  label: string;
  href: string;
  kategori: KategoriCari;
  cuplikan: string;
  teks: string;
};

/** Sama seperti `cari-klinik.ts`: spasi berlebih tidak boleh mengubah hasil. */
function normalisasi(teks: string): string {
  return teks.trim().toLowerCase().replace(/\s+/g, " ");
}

/** Kumpulkan label dan href dari nav bertingkat, including footer. */
function kumpulkanNavigasi(): EntriCari[] {
  const hasil: EntriCari[] = [];
  const lihat = (item: NavItem | NavChild) => {
    if (item.href.startsWith("/")) {
      hasil.push({
        label: item.label,
        href: item.href,
        kategori: "Halaman",
        cuplikan: "",
        teks: normalisasi(item.label),
      });
    }
    for (const anak of item.children ?? []) lihat(anak);
  };
  for (const item of NAV_ITEMS) lihat(item);
  for (const item of HEADER_CTAS) lihat(item);
  for (const item of FOOTER_LINKS) lihat(item);
  for (const item of FOOTER_RELATED) lihat(item);
  return hasil;
}

/**
 * Bangun indeks sekali per sesi. Pemanggil menyimpannya, karena tidak ada
 * gunanya membangun ulang daftar yang isinya statis.
 */
export function bangunIndeksCari(): EntriCari[] {
  const indeks: EntriCari[] = [];
  const terlihat = new Set<string>();

  const tambah = (entri: EntriCari) => {
    if (!entri.href.startsWith("/")) return;
    const kunci = `${entri.kategori}|${entri.href}|${entri.label.toLowerCase()}`;
    if (terlihat.has(kunci)) return;
    terlihat.add(kunci);
    indeks.push({ ...entri, teks: normalisasi(entri.teks) });
  };

  const labelNav = new Map<string, string>();
  for (const entri of kumpulkanNavigasi()) {
    tambah(entri);
    if (!labelNav.has(entri.href)) labelNav.set(entri.href, entri.label);
  }

  for (const [path, isi] of Object.entries(HALAMAN_CARI)) {
    const href = `/${path}`;
    const label = labelNav.get(href) ?? humanize(path.split("/").at(-1) ?? path);
    const isiTeks = `${isi.ringkas} ${teksDariBlok(isi.blok)}`;
    tambah({
      label,
      href,
      kategori: "Halaman",
      cuplikan: isi.ringkas,
      teks: `${label} ${isiTeks}`,
    });
  }

  for (const a of ARTICLES) {
    tambah({
      label: a.title,
      href: `/berita/${a.slug}`,
      kategori: "Berita",
      cuplikan: a.excerpt,
      teks: `${a.title} ${a.excerpt}`,
    });
  }

  for (const k of CLINICS) {
    tambah({
      label: k.name,
      href: "/pelayanan/poliklinik",
      kategori: "Klinik",
      cuplikan: k.description,
      teks: `${k.name} ${k.description} ${k.services.join(" ")}`,
    });
  }
  for (const d of CLINIC_DETAILS) {
    tambah({
      label: d.name,
      href: `/pelayanan/poliklinik/${d.slug}`,
      kategori: "Klinik",
      cuplikan: d.description,
      teks: `${d.name} ${d.description} ${d.services.join(" ")} ${d.specialty ?? ""}`,
    });
  }

  for (const d of DOCTORS) {
    tambah({
      label: d.name,
      href: "/jadwal-dokter",
      kategori: "Dokter",
      cuplikan: d.specialty,
      // Kata "jadwal" sengaja ikut: pengguna mencari dokter lewat halaman
      // jadwal, jadi keduanya harus cocok walaupun nama dokternya tidak
      // memuat kata itu.
      teks: `jadwal dokter ${d.name} ${d.specialty}`,
    });
  }

  return indeks;
}

/**
 * Cari beberapa kata lintas kolom, mengikuti aturan `cariKlinik()`: setiap
 * kata harus ada di dalam potongan teks entri, tetapi boleh di kolom berbeda.
 * Query kosong mengembalikan kosong — modal tidak menampilkan seluruh isi
 * situs tanpa ada yang dicari.
 */
export function cariSitus(indeks: EntriCari[], query: string, batas = 12): EntriCari[] {
  const q = normalisasi(query);
  if (q === "") return [];
  const kata = q.split(" ");
  const hasil: EntriCari[] = [];
  for (const entri of indeks) {
    if (kata.every((w) => entri.teks.includes(w))) hasil.push(entri);
    if (hasil.length >= batas) break;
  }
  return hasil;
}
