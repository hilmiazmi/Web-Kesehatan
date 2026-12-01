/**
 * Daftar isi untuk badan artikel yang sudah disanitasi saat ditulis.
 *
 * `src/server/markdown.ts` hanya menghasilkan `h2` sampai `h6` dari tanda
 * pagar di Markdown, tanpa atribut apa pun. Karena itu parser di sini sengaja
 * hanya menyentuh `h2` dan `h3`: keduanya cukup untuk daftar isi, dan `h4`
 * ke bawah dibiarkan supaya tidak membanjiri panel.
 *
 * Fungsi ini murni. Ia tidak menyentuh DOM dan tidak mengambil keputusan
 * tampilan, supaya bisa diuji langsung dan dipakai dari Server Component.
 */

export type LevelHeading = 2 | 3;

/** Satu butir daftar isi yang dipakai komponen sisi klien. */
export interface ItemDaftarIsi {
  id: string;
  label: string;
  level: LevelHeading;
}

/** HTML badan artikel yang sudah diberi id serta daftar isinya. */
export interface HasilDaftarIsi {
  html: string;
  items: ItemDaftarIsi[];
}

const RE_HEADING = /<h([23])\b[^>]*>([\s\S]*?)<\/h\1>/gi;

/** Awalan saat heading tidak punya teks yang bisa dijadikan id. */
const ID_JATUHAN = "bagian";

/**
 * Kembalikan teks yang terlihat pada pembaca dari isi sebuah heading.
 *
 * Label dipakai dua kali: sebagai teks tautan dan sebagai bahan id. Tag
 * sebaris dari renderer (`strong`, `em`, `code`) dibuang, entitasnya
 * diterjemahkan, dan spasi beruntun dirapikan.
 */
function teksHeading(html: string): string {
  const polos = html.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
  return lepasEntitas(polos);
}

/** Lepaskan entitas yang memang bisa dihasilkan renderer markdown. */
function lepasEntitas(teks: string): string {
  return teks
    .replace(/&#x([0-9a-f]+);/gi, (_, heksa: string) => titikKode(parseInt(heksa, 16)))
    .replace(/&#(\d+);/g, (_, desimal: string) => titikKode(Number(desimal)))
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'");
}

/** Bentuk aman dari titik kode, supaya entitas rusak tidak melempar galat. */
function titikKode(nilai: number): string {
  if (!Number.isFinite(nilai) || nilai < 0 || nilai > 0x10ffff) return "";
  return String.fromCodePoint(nilai);
}

/** Ubah label menjadi id yang hanya memuat huruf, angka, dan tanda hubung. */
function slugkan(teks: string): string {
  const dasar = teks
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return dasar || ID_JATUHAN;
}

/**
 * Beri id pada setiap `h2`/`h3` dan kumpulkan daftar isinya.
 *
 * Id yang sudah ada sengaja ditimpa. Semua `h2`/`h3` di sini berasal dari
 * renderer yang tidak menulis atribut, jadi tidak ada atribut pengguna yang
 * perlu dipertahankan. Menimpa juga menjamin slug unik: dua heading yang sama
 * berturut-turut menjadi `judul` dan `judul-2`, dan seterusnya.
 */
export function siapkanDaftarIsi(html: string): HasilDaftarIsi {
  const dipakai = new Set<string>();
  const items: ItemDaftarIsi[] = [];

  const hasil = html.replace(RE_HEADING, (_, level: string, isi: string) => {
    const label = teksHeading(isi);
    const dasar = slugkan(label);
    let id = dasar;
    let urutan = 2;

    while (dipakai.has(id)) {
      id = `${dasar}-${urutan}`;
      urutan += 1;
    }
    dipakai.add(id);

    items.push({ id, label, level: Number(level) as LevelHeading });
    return `<h${level} id="${id}">${isi}</h${level}>`;
  });

  return { html: hasil, items };
}
