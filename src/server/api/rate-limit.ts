import { sql } from "drizzle-orm";
import { config } from "../config";
import { dbOrNull } from "../db/client";
import { ApiError } from "./error";

/**
 * Rate limit untuk endpoint tulis publik.
 *
 * Penghitung utama ada di tabel `rate_limit_hits`, jadi batasnya berlaku untuk
 * seluruh instance yang memakai database yang sama. Mode snapshot tidak punya
 * database dan tidak menerima tulisan, jadi di situ jalur in-memory dipakai
 * sebagai pengganti — tidak ada yang perlu dilindungi lintas instance.
 *
 * Alamat IP-effective masih dibaca dari header proxy, bukan dari sisi klien
 * yang bebas dipalsukan. Lihat `clientAddress()` di bawah.
 */

type Bucket = { count: number; resetAt: number };

/**
 * Pengganti untuk mode snapshot dan untuk test unit. Disimpan di `globalThis`
 * supaya tidak ikut ter-reset ketika `next dev` memuat ulang modul.
 */
const globalKey = "__rsudRateLimit__";
type WithStore = { [globalKey]?: Map<string, Bucket> };
const store: Map<string, Bucket> = ((globalThis as WithStore)[globalKey] ??= new Map());

/** Berapa kali `limitRequest` dipanggil, untuk membersihkan tabel berkala. */
let jumlahPermintaan = 0;

/** Buang bucket yang sudah lewat, supaya Map tidak tumbuh tanpa batas. */
function sweep(now: number): void {
  if (store.size < 512) return;
  for (const [key, bucket] of store) {
    if (bucket.resetAt <= now) store.delete(key);
  }
}

/**
 * Alamat IP-effective dari header proxy.
 *
 * `X-Forwarded-For` adalah rantai: nilai paling kiri ditulis pihak yang
 * paling dekat dengan penyerang, yaitu penyerang itu sendiri kalau tidak ada
 * proxy yang menyaringnya lebih dulu.
 *
 * Traefik sebagai reverse proxy di depan aplikasi ini memakai konfigurasi
 * bawaan: `forwardedHeaders.insecure` tidak diaktifkan dan `trustedIPs` kosong,
 * sehingga Traefik **menghapus** header yang masuk lalu menuliskan alamat klien
 * yang dia lihat sendiri. Karena itu nilai paling kanan dipakai: benar pada
 * mode `overwrite` sekarang maupun mode `append` kelak.
 *
 * Batas yang tidak bisa dihilangkan dari dalam aplikasi: kalau aplikasi
 * dibuka langsung tanpa proxy, alamat di header sepenuhnya dikontrol klien.
 * Yang dibutuhkan bukan pembacaan header lebih pintar, melainkan memastikan
 * aplikasi tidak pernah terbuka tanpa proxy.
 */
export function clientAddress(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const rantai = forwarded.split(",");
    for (let i = rantai.length - 1; i >= 0; i -= 1) {
      const alamat = rantai[i]?.trim();
      if (alamat) return alamat;
    }
  }
  return headers.get("x-real-ip")?.trim() || "tidak-diketahui";
}

/** Kunci gabungan alamat dan endpoint, dipakai bersama dua jalur penyimpanan. */
function kunciLimit(headers: Headers, endpoint: string): string {
  return `${endpoint}:${clientAddress(headers)}`;
}

/** Sisa detik sampai penghitung tertua kedaluwarsa. */
function sisaDetik(waktu: unknown, jendela: number): number {
  const milidetik = new Date(String(waktu ?? "")).getTime();
  if (Number.isNaN(milidetik)) return jendela;
  return Math.max(1, Math.ceil((milidetik + jendela * 1000 - Date.now()) / 1000));
}

/**
 * Catat satu permintaan dan lempar 429 kalau sudah melewati batas.
 *
 * Satu IP yang menyalahgunakan satu endpoint tidak boleh otomatis memblokir
 * endpoint lain, karena formulir pendaftaran yang gagal bukan berarti
 * formulir pencarian juga.
 */
export async function limitRequest(headers: Headers, endpoint: string): Promise<void> {
  const { rateLimitWindowSeconds, rateLimitMax } = config();
  const kunci = kunciLimit(headers, endpoint);
  const db = dbOrNull();

  // Penghitung lokal tetap dijaga walau database tersedia. Selain memberi
  // jawaban instan, ini membuat batas berlaku juga untuk instance yang belum
  // sempat melihat baris dari instance lain.
  const now = Date.now();
  sweep(now);
  const bucket = store.get(kunci);
  if (!bucket || bucket.resetAt <= now) {
    store.set(kunci, { count: 1, resetAt: now + rateLimitWindowSeconds * 1000 });
  } else if (bucket.count >= rateLimitMax) {
    throw ApiError.rateLimited(Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)));
  } else {
    bucket.count += 1;
  }

  if (db === null) return;

  const baris = await db.execute(sql`
    SELECT count(*)::int AS jumlah
      FROM rate_limit_hits
     WHERE kunci = ${kunci}
       AND created_at > now() - make_interval(secs => ${rateLimitWindowSeconds})
  `);
  const jumlah = Number((baris[0] as { jumlah?: string | number } | undefined)?.jumlah ?? 0);

  if (jumlah >= rateLimitMax) {
    const tertua = await db.execute(sql`
      SELECT min(created_at) AS waktu
        FROM rate_limit_hits
       WHERE kunci = ${kunci}
         AND created_at > now() - make_interval(secs => ${rateLimitWindowSeconds})
    `);
    throw ApiError.rateLimited(
      sisaDetik((tertua[0] as { waktu?: unknown } | undefined)?.waktu, rateLimitWindowSeconds),
    );
  }

  await db.execute(sql`INSERT INTO rate_limit_hits (kunci) VALUES (${kunci})`);

  // Bersihkan baris kedaluwarsa setiap 128 permintaan, bukan tiap permintaan.
  // Deterministik supaya test unit tidak pernah kena pembersihan di tengah
  // jalan, dan kueri tulisnya tidak dua kali lipat.
  jumlahPermintaan += 1;
  if (jumlahPermintaan % 128 === 0) {
    await db.execute(sql`
      DELETE FROM rate_limit_hits
       WHERE created_at <= now() - make_interval(secs => ${rateLimitWindowSeconds})
    `);
  }
}

/**
 * Setel ulang penghitung setelah permintaan berhasil.
 *
 * Dipanggil setelah proses berhasil, supaya orang yang mengirim lima form
 * pertama dengan benar tidak terkunci pada percobaan berikutnya.
 */
export async function resetLimit(headers: Headers, endpoint: string): Promise<void> {
  const kunci = kunciLimit(headers, endpoint);
  const db = dbOrNull();
  // Keduanya dibersihkan: penghitung lokal dipakai untuk jawaban instan, tabel
  // dipakai untuk instance lain. Membersihkan salah satu saja menyisakan hak
  // yang sudah terpakai di jalur yang lain.
  store.delete(kunci);
  if (db === null) return;
  await db.execute(sql`DELETE FROM rate_limit_hits WHERE kunci = ${kunci}`);
}

/** Jumlah permintaan yang tercatat di jalur in-memory, untuk test. */
export function currentCount(headers: Headers, endpoint: string): number {
  const bucket = store.get(kunciLimit(headers, endpoint));
  if (!bucket) return 0;
  return bucket.resetAt <= Date.now() ? 0 : bucket.count;
}

/** Kosongkan jalur in-memory, untuk test. */
export function clearAll(): void {
  store.clear();
}
