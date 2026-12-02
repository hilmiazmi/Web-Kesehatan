# Deploy ke Vercel

Rujukan untuk mempasang Web-Kesehatan di Vercel. Angka dan nama variabel di
sini diambil dari `src/server/config.ts`, bukan diketik ulang dari README;
kalau ada yang berbeda, `config.ts` yang benar.

## Aturan utama

**Pratinjau (Preview Deployment) wajib `API_MODE=snapshot`.**

Mode snapshot menolak setiap permintaan yang mengubah data
(`src/server/api/form.ts` memeriksanya), jadi pratinjau tidak bisa mengubah
database produksi walau ada yang menekan tombol simpan. Tanpa itu, satu
pratinjau dari pull request bisa menulis baris sungguhan ke database.

Produksi tetap `API_MODE=live` karena butuh database.

## Langkah

1. Di dashboard Vercel, **Add New → Project**, impor repo ini. Vercel mengenali
   Next.js; biarkan install `bun install --frozen-lockfile` dan build
   `bun run build` (bun.lock sudah ada).
2. Isi environment **Preview** lebih dulu dengan `API_MODE=snapshot`, lalu
   deploy. Pratinjau tidak butuh database dan tidak bisa menulis apa pun.
3. Untuk **Production**, siapkan PostgreSQL yang bisa dijangkau dari Vercel
   (Neon, Supabase, atau Railway). Isi environment Production: `API_MODE=live`,
   `DATABASE_URL`, `AUTH_SECRET`, `NEXT_PUBLIC_SITE_URL`, `SITE_URL`, dan
   `ADMIN_ORIGIN`.
4. Jalankan migrasi ke database itu dari mesin lokal **sebelum** deploy pertama,
   dengan `DATABASE_URL` dan `AUTH_SECRET` sebagai environment sementara:
   `bun run db:migrate`, lalu `bun run db:seed` bila database masih kosong
   (seed pertama juga butuh `SEED_ADMIN_EMAIL` dan `SEED_ADMIN_PASSWORD`).
   Jangan menyimpan nilai itu di repo atau mencetaknya ke log bersama.
5. Deploy Production, pasang domain, lalu redeploy bila `NEXT_PUBLIC_SITE_URL`
   berubah karena nilainya dibekukan saat build.

## Variabel lingkungan

Isi di **Vercel dashboard → Project → Settings → Environment Variables**.
Jangan taruh nilai asli di `vercel.json` atau di berkas yang dikomit.

| Variabel | Pratinjau | Produksi | Keterangan |
|---|---|---|---|
| `API_MODE` | `snapshot` | `live` | Wajib beda antara dua lingkungan |
| `DATABASE_URL` | kosongkan | isi | Pratinjau tidak menyentuh database |
| `AUTH_SECRET` | boleh kosong* | isi | *mode snapshot menolak login 503 sebelum token terbit, jadi kosong tidak berbahaya |
| `NEXT_PUBLIC_SITE_URL` | URL pratinjau | URL produksi | `metadataBase` dan URL absolut Open Graph; **dibekukan saat build**, jadi redeploy setelah mengubahnya |
| `SITE_URL` | kosongkan | URL produksi bila domain sudah tetap | Dibaca **saat server jalan** oleh sitemap dan robots; kalau kosong, host diambil dari `x-forwarded-host` |
| `ADMIN_ORIGIN` | URL pratinjau | URL produksi | Wajib `https://` di host publik. Atribut `Secure` pada cookie diambil dari `x-forwarded-proto` (`src/lib/koneksi-aman.ts`), jadi tetap aman di belakang proksi TLS |

Variabel lain boleh dibiarkan bawaan: `DB_MAX_CONNECTIONS` (10),
`DB_ACQUIRE_TIMEOUT_SECONDS` (8), `SESSION_MAX_AGE_SECONDS` (28800),
`BODY_LIMIT_BYTES` (262144), `MIN_LEAD_DAYS` (0), `MAX_LEAD_DAYS` (90),
`RATE_LIMIT_WINDOW_SECONDS` (60), `RATE_LIMIT_MAX_REQUESTS` (20).

`SEED_ADMIN_EMAIL`, `SEED_ADMIN_NAME`, `SEED_ADMIN_PASSWORD` hanya dipakai
`bun run db:seed` yang dijalankan lokal, jadi **tidak** perlu di Vercel.

Daftar lengkap beserta penjelasan ada di `.env.example`. Semua nama yang
dipakai aplikasi harus cocok dengan berkas itu; nama yang salah dibaca sebagai
kosong dan server diam-diam memakai nilai bawaan.

## Cara membuat nilai

```bash
# AUTH_SECRET untuk produksi. Wajib 32 karakter atau lebih.
openssl rand -base64 48
```

`openssl rand -base64 48` menghasilkan 48 byte acak lalu menuliskannya dalam
base64. Angka 48 itu jumlah byte, bukan panjang teks keluaran; teks hasilnya
sekitar 64 karakter, di atas batas minimum 32.

## Kenapa `.env` tidak ikut

`.env*` sudah masuk `.gitignore`, dan `!.env.example` memastikan template-nya
tetap ada di repo. Nilai produksi hanya hidup di dashboard Vercel, jadi tidak
pernah masuk riwayat git maupun bundle klien.

## Pratinjau yang tidak menjangkau database

Dengan `API_MODE=snapshot`:

- Endpoint baca menjawab dari berkas JSON di `snapshot/`
- Endpoint tulis (`POST`, `PATCH`, `DELETE`) ditolak, tidak menjawab 200 palsu
- Login admin ditolak 503

Ini yang membuat pratinjau aman untuk dibagikan ke reviewer yang belum
dipercaya: tidak ada satu pun permintaan dari pratinjau bisa mengubah data.

## Yang belum diverifikasi

- **Build di Vercel belum pernah dijalankan dari repo ini.** Semua langkah di
  atas disusun dari pembacaan kode konfigurasi, bukan dari deploy sungguhan.
- Perilaku bawaan Vercel terhadap `bun.lock` perlu dicek saat deploy pertama:
  kalau build gagal mencari lockfile, jalankan `bun install` dan komit hasilnya
  dulu.
