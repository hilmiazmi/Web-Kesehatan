import {
  FOOTER_LINKS,
  HEADER_CTAS,
  NAV_ITEMS,
  type NavChild,
  type NavItem,
} from "@/data/navigation";
import { NAV_PPID_CHILDREN } from "@/data/ppid-nav";

/**
 * Pencarian jejak remah roti di dalam data navigasi.
 *
 * Dipakai halaman "[...slug]" supaya breadcrumb untuk link navbar yang belum
 * punya halaman khusus tetap terbentuk otomatis dari hierarki menu, tanpa
 * harus menulis daftar path secara manual.
 */

/** Pecah "/a/b/c" menjadi ["a", "b", "c"]. */
function segments(pathname: string): string[] {
  return pathname.split("/").filter(Boolean);
}

/** Gabung href relatif terhadap induknya, sama seperti `collectNavPaths`. */
function hrefPenuh(href: string, induk: string): string {
  const segs = segments(href);
  const penuh = segs.length > 1 ? href : `${induk}/${segs[0] ?? ""}`;
  return penuh.replace(/\/+$/, "") || "/";
}

/**
 * Cari jalur breadcrumb berdasarkan href persis di seluruh sumber navigasi.
 *
 * `NAV_ITEMS` saja tidak cukup: `/dokumen/*` href-nya tidak diawali segmen
 * induk menunya, dan `/administrasi`, `/kontak`, `/sitemap` hanya ada di
 * `HEADER_CTAS` atau `FOOTER_LINKS`. Tanpa ini semuanya jatuh ke fallback
 * satu butir `humanize()` di halaman generik.
 */
function cariJalurTepat(pathname: string): { label: string; href: string }[] | null {
  const target = pathname.replace(/\/+$/, "") || "/";

  const telusur = (
    nodes: (NavItem | NavChild)[],
    induk: string,
    jejak: { label: string; href: string }[],
  ): { label: string; href: string }[] | null => {
    for (const node of nodes) {
      const penuh = hrefPenuh(node.href, induk);
      const berikutnya = [...jejak, { label: node.label, href: penuh }];
      if (penuh === target) return berikutnya;
      if (node.children) {
        const dalam = telusur(node.children, penuh, berikutnya);
        if (dalam) return dalam;
      }
    }
    return null;
  };

  return (
    telusur(NAV_ITEMS, "", []) ??
    telusur(HEADER_CTAS as NavChild[], "", []) ??
    telusur(FOOTER_LINKS as NavChild[], "", [])
  );
}

/**
 * Telusuri pohon navigasi dari level-1 sampai bawah, lalu kembalikan
 * [{"label","href"}] untuk setiap segmen yang ditemukan.
 *
 * Mengembalikan `null` kalau path tidak ada di menu — pemanggil lalu
 * memakai fallback berupa breadcrumb sederhana.
 */
export function resolveTrail(pathname: string): { label: string; href: string }[] | null {
  // Cari dulu berdasarkan href persis di seluruh sumber navigasi. Ini menangani
  // tautan yang href-nya tidak diawali segmen induknya di menu, mis.
  // `/dokumen/standar-pelayanan` yang merupakan anak "Informasi Publik", serta
  // tautan CTA header (`/administrasi`) dan footer (`/kontak`, `/sitemap`).
  const tepat = cariJalurTepat(pathname);
  if (tepat) return tepat;

  const segs = segments(pathname);
  if (segs.length === 0) return null;

  const trail: { label: string; href: string }[] = [];

  // Level-1: cocokkan berdasarkan label yang sama dengan segment (slug-ified).
  const level1 = NAV_ITEMS.find((item) => matches(item, segs[0]));
  if (!level1) return null;

  let hrefSoFar = "";
  pushAncestor(trail, level1, hrefSoFar);

  // Level berikutnya: cari anak yang cocok dengan segment berikutnya.
  let current: NavChild[] | undefined = (level1 as NavItem).children;
  for (let i = 1; i < segs.length; i++) {
    const found = (current ?? []).find((c) => matches(c, segs[i]));
    if (!found) break;
    hrefSoFar = found.href;
    trail.push({ label: found.label, href: found.href });
    current = found.children;
  }

  return trail.length > 0 ? trail : null;
}

/** Gabung anak ke trail dengan href induk yang sudah diketahui. */
function pushAncestor(
  trail: { label: string; href: string }[],
  node: NavItem | NavChild,
  parentHref: string
) {
  const segs = segments(node.href);
  const href = segs.length > 1 ? node.href : `${parentHref}/${segs[0] ?? ""}`;
  trail.push({ label: node.label, href });
}

/**
 * Cocokkan label menu dengan satu segmen URL.
 *
 * "/pelayanan/prioritas/jantung-terpadu" -> "jantung-terpadu".
 * Label "Layanan Prioritas" -> "layanan-prioritas".
 * Bandingkan bentuk slug dari keduanya supaya "jantung-terpadu" tetap cocok
 * walau labelnya "Jantung Terpadu".
 */
function matches(node: NavItem | NavChild, segment: string): boolean {
  if (slugify(node.label) === segment) return true;

  const lastSegment = segments(node.href).pop();
  if (lastSegment === segment) return true;

  // Cocokkan juga dengan slug terakhir dari label, mis. "MCU" -> "mcu".
  const words = node.label.toLowerCase().split(/\s+/);
  return words.some((w) => slugify(w) === segment);
}

/** "Layanan Prioritas" -> "layanan-prioritas". */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Ambil label manusia dari segmen URL, untuk fallback breadcrumb.
 * "pengumuman-terbaru" -> "Pengumuman Terbaru" (huruf awal kapital).
 */
export function humanize(segment: string): string {
  return segment
    .split("-")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

/**
 * Path yang punya `page.tsx` sendiri di `src/app`.
 *
 * Setiap entri adalah *prefix*: bukan hanya path itu sendiri, tetapi seluruh
 * subtree di bawahnya juga dilayani route khusus. `/ppid`, misalnya, punya
 * `page.tsx` sendiri sekaligus `src/app/ppid/[slug]` untuk artikelnnya.
 *
 * Kalau ada yang kelewat, path-nya terdaftar dua kali: `[...slug]` ikut
 * meng-prerender halaman generik untuk URL yang sebenarnya sudah punya route
 * sendiri. Dampaknya tidak langsung terlihat — route yang lebih spesifik tetap
 * menang — tapi begitu route spesifiknya dihapus, URL itu diam-diam membalas
 * 200 dengan halaman kosong, bukan 404.
 *
 * `tests/nav-path.test.ts` membaca daftar folder di `src/app` untuk menjaga
 * arah "path catch-all tidak menabrak route statis". Arah sebaliknya — route
 * statis yang lupa dikecualikan — belum diuji, jadi daftar ini perlu dijaga
 * manual setiap kali halaman eksplisit ditambahkan.
 */
const OWN_ROUTE_SUBTREES = new Set([
  "/berita",
  "/daftar-online",
  "/informasi-publik/brosur",
  "/informasi-publik/skm",
  "/kapasitas-bed",
  "/jadwal-dokter",
  "/kontak",
  "/cek-tiket",
  "/pelayanan/poliklinik",
  "/ppid",
  "/rawat-jalan",
  "/rawat-inap",
  "/tentang-kami/manajemen",
  "/tentang-kami/profile",
]);

/**
 * Path yang **tidak** punya halaman sendiri, tetapi anak-anaknya dilayani
 * folder `[slug]` di `src/app`.
 *
 * Bedanya penting. `/pelayanan/medis` tidak punya `page.tsx`, hanya
 * `src/app/pelayanan/medis/[slug]/page.tsx`. Kalau path itu ikut masuk
 * `OWN_ROUTE_SUBTREES`, `/pelayanan/medis` dihapus dari catch-all dan tidak ada
 * route lain yang melayani, sehingga jawabannya 404. Induknya karena itu wajib
 * tetap terdaftar; hanya daunnya yang dilewati.
 *
 * Daun yang dilewati masih terdaftar dua kali. Itu sisa pekerjaan yang belum
 * dirapikan, bukan keputusan yang diambil di sini.
 */
const DETAIL_ROUTE_PARENTS = new Set([
  "/pelayanan/diagnostik",
  "/pelayanan/mcu/holiday",
  "/pelayanan/mcu/reguler",
  "/pelayanan/medis",
  "/pelayanan/prioritas",
]);

/**
 * Apakah path ini dilayani route khusus di `src/app`, bukan catch-all?
 *
 * Untuk `OWN_ROUTE_SUBTREES`, path itu sendiri dan seluruh subtree-nya ikut
 * benar. Untuk `DETAIL_ROUTE_PARENTS`, hanya path yang benar-benar lebih dalam
 * dari induknya, karena induknya sendiri masih butuh catch-all.
 *
 * Dipakai tes navigasi supaya daftar yang dikecualikan di sini dan yang dipakai
 * `collectNavPaths()` tidak bisa berbeda sumber.
 */
export function hasOwnRoute(path: string): boolean {
  const clean = path.replace(/\/+$/, "") || "/";
  for (const prefix of OWN_ROUTE_SUBTREES) {
    if (clean === prefix || clean.startsWith(`${prefix}/`)) return true;
  }
  for (const parent of DETAIL_ROUTE_PARENTS) {
    if (clean.startsWith(`${parent}/`)) return true;
  }
  return false;
}

/**
 * Anak langsung dari sebuah path di pohon navigasi.
 *
 * Dipakai blok `tautan-anak` di `src/data/halaman/` supaya halaman induk
 * menautkan ke subhalamannya tanpa menyalin daftar path secara manual. Kalau
 * subhalaman ditambah atau dipindah di `src/data/navigation.ts`, tautannya
 * ikut benar.
 *
 * Mengembalikan array kosong kalau path itu tidak ada di menu, atau tidak
 * punya anak.
 */
export function childrenOf(pathname: string): { label: string; href: string }[] {
  const target = pathname.replace(/\/+$/, "") || "/";
  if (target === "/") return [];

  // Cari node yang jalurnya sama dengan target, lalu kembalikan children-nya.
  const walk = (
    nodes: (NavItem | NavChild)[],
    parent: string,
  ): { label: string; href: string }[] => {
    for (const node of nodes) {
      const segs = segments(node.href);
      const full = segs.length > 1 ? node.href : `${parent}/${segs[0] ?? ""}`;
      const clean = full.replace(/\/+$/, "") || "/";
      if (clean === target) {
        return (node.children ?? []).map((c) => {
          const csegs = segments(c.href);
          return {
            label: c.label,
            href: csegs.length > 1 ? c.href : `${clean}/${csegs[0] ?? ""}`,
          };
        });
      }
      // Turun lebih jauh kalau target berada di bawah node ini, misalnya
      // target "/pelayanan/mcu" dan node ini "/pelayanan".
      if (node.children && target.startsWith(`${clean}/`)) {
        const found = walk(node.children, clean);
        if (found.length > 0) return found;
      }
    }
    return [];
  };

  const dariMenu = walk(NAV_ITEMS, "");
  if (dariMenu.length > 0) return dariMenu;
  return walk(HEADER_CTAS, "");
}

/**
 * Kumpulkan seluruh path dari data navigasi (kecuali root) dalam bentuk
 * parameter catch-all.
 *
 * Dipakai `generateStaticParams` pada halaman `[...slug]`. Rute catch-all
 * memerlukan `{ slug: string[] }`, bukan `{ path: string }`; kalau salah
 * bentuk, tidak ada satu pun halaman yang ter-prerender dan setiap tautan
 * navbar berakhir jadi 404.
 *
 * Lihat `generate-static-params` pada dokumentasi Next.js.
 */
export function collectNavPaths(): { slug: string[] }[] {
  const out: string[] = [];

  const walk = (nodes: (NavItem | NavChild)[], parent: string) => {
    for (const node of nodes) {
      const segs = segments(node.href);
      const full = segs.length > 1 ? node.href : `${parent}/${segs[0] ?? ""}`;
      const clean = full.replace(/\/+$/, "") || "/";
      // Path yang sudah punya folder sendiri di src/app tidak didaftarkan
      // di sini, supaya tidak bentrok dengan route eksplisit.
      if (clean !== "/" && !out.includes(clean) && !hasOwnRoute(clean)) {
        out.push(clean);
      }
      if (node.children && !hasOwnRoute(clean)) walk(node.children, clean);
    }
  };

  // Menu utama, tombol CTA header, dan tautan footer semuanya menghasilkan
  // halaman, jadi ketiganya ikut terdaftar.
  walk(NAV_ITEMS, "");
  walk(HEADER_CTAS, "");
  walk(FOOTER_LINKS, "");

  // PPID punya route sendiri di src/app/ppid. Import di sini dipakai sebagai
  // penjaga: kalau submenu PPID pernah dikosongkan, halaman induknya yang
  // biasanya menampilkan tautannya ikut kehilangan isi.
  if (NAV_PPID_CHILDREN.length === 0) throw new Error("NAV_PPID_CHILDREN kosong");

  return out.map((path) => ({ slug: segments(path) }));
}

/**
 * Satu rute dinamis dari `.next/prerender-manifest.json`.
 *
 * `regex` adalah `routeRegex` apa adanya, misalnya
 * `^/berita/([^/]+?)(?:/)?$`. `blocking` berarti slug yang tidak ikut
 * di-prerender tetap dirender saat diminta, bukan dijawab 404. Di manifest
 * Next itu `fallback: null` atau `fallback: "blocking"`. `fallback: false`
 * berarti sebaliknya: hanya slug hasil `generateStaticParams` yang hidup.
 */
export type EntriRuteDinamis = {
  route: string;
  regex: string;
  blocking: boolean;
};

/**
 * Baca daftar rute dinamis dari isi `prerender-manifest.json`.
 *
 * Mengembalikan array kosong untuk manifest yang rusak atau tidak punya
 * `dynamicRoutes`. Itu disengaja: tanpa daftar yang bisa dipercaya,
 * `cek:tautan` memperlakukan semua tautan tanpa HTML sebagai mati, jadi
 * kegagalan muncul sebagai daftar tautan yang terlihat, bukan sebagai lolos
 * diam-diam.
 */
export function entriDinamisDariManifest(manifest: unknown): EntriRuteDinamis[] {
  if (typeof manifest !== "object" || manifest === null) return [];
  const dinamis = (manifest as { dynamicRoutes?: unknown }).dynamicRoutes;
  if (typeof dinamis !== "object" || dinamis === null) return [];

  const hasil: EntriRuteDinamis[] = [];
  for (const [route, nilai] of Object.entries(dinamis)) {
    if (typeof nilai !== "object" || nilai === null) continue;
    const { routeRegex, fallback } = nilai as {
      routeRegex?: unknown;
      fallback?: unknown;
    };
    if (typeof routeRegex !== "string" || routeRegex === "") continue;
    hasil.push({
      route,
      regex: routeRegex,
      blocking: fallback === null || fallback === "blocking" || fallback === true,
    });
  }
  return hasil;
}

/**
 * Cari pola rute dinamis yang cocok dengan satu pathname.
 *
 * Hanya entri `blocking` yang dicoba. Cocok di sini belum membuktikan slug itu
 * hidup: polanya membuktikan rutenya dirender saat diminta, sedangkan slugnya
 * ditentukan database saat request. `/berita/tidak-ada` cocok polanya tapi
 * dijawab 404. Karena itu pemanggil wajib memverifikasi slugnya ke server
 * hidup, dan `cek:tautan` melakukannya lewat flag `--live`.
 *
 * Entri dengan regex rusak dilewati, bukan membuat seluruh pemeriksaan gagal.
 * Tautan yang seharusnya cocok lalu jatuh ke golongan mati, sehingga kegagalan
 * tetap muncul sebagai daftar yang terlihat.
 */
export function ruteDinamisUntuk(
  pathname: string,
  entri: EntriRuteDinamis[],
): string | null {
  for (const e of entri) {
    if (!e.blocking) continue;
    let cocok = false;
    try {
      cocok = new RegExp(e.regex).test(pathname);
    } catch {
      continue;
    }
    if (cocok) return e.route;
  }
  return null;
}

/**
 * Pilah halaman yatim menjadi bayangan fallback dan yatim betulan.
 *
 * Halaman bayangan adalah halaman statis yang tidak ditautkan dari mana pun
 * *karena* daftar isi sudah digantikan konten database. Contohnya 16 artikel
 * statis di `/berita/*` saat mode live: `/` dan `/berita` hanya menautkan 10
 * slug dari tabel `articles`, jadi ke-16 halaman statis yatim sekaligus.
 *
 * Tiga syaratnya harus terpenuhi bersama, dan ketiganya bisa dibuktikan dari
 * berkas build tanpa database:
 *
 * 1. Ada bukti daftar isi digantikan: `adaKontenDinamis` berarti halaman-halaman
 *    daftar menautkan slug yang tidak ikut di-prerender. Tanpa bukti ini,
 *    setiap halaman yatim tetap yatim betulan, jadi mode snapshot yang tidak
 *    punya tautan dinamis sama sekali tidak berubah perilakunya.
 * 2. Halaman tetap sah sebagai URL: cocok dengan rute dinamis yang dirender
 *    saat diminta. Tanpa ini, halaman yang rutenya mati ikut dimaafkan.
 * 3. Halaman tetap terindeks: ada di sitemap. Tanpa ini, halaman yang hilang
 *    dari sitemap ikut dimaafkan.
 *
 * Yang dikembalikan hanya bayangannya. Sisanya tetap yatim betulan dan wajib
 * dilaporkan sebagai kegagalan oleh pemanggil.
 */
export function halamanBayangan(
  yatim: string[],
  diSitemap: ReadonlySet<string>,
  dinamis: EntriRuteDinamis[],
  adaKontenDinamis: boolean,
): string[] {
  if (!adaKontenDinamis) return [];
  return yatim.filter(
    (p) => diSitemap.has(p) && ruteDinamisUntuk(p, dinamis) !== null,
  );
}
