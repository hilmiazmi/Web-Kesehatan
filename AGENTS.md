<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Web-Kesehatan

Website rumah sakit **fiktif** ("RSUD Contoh Sehat"): Next.js 16 App Router,
React 19, Bootstrap 5.3.9, PostgreSQL lewat Drizzle. Identitas, konten, foto,
dan nama orang dibuat sendiri; jangan menyalin logo, dokter, testimoni, kontak,
atau foto rumah sakit sungguhan (PRD `docs/` bagian 12-13).

## Awal sesi

- Posisi kerja terbaru ada di `README.md`, `docs/roadmap.md`, dan
  `git log --oneline -10`. `docs/HANDOFF.md` sudah usang menurut peringatan di
  berkasnya sendiri; jangan memakai angkanya sebagai kebenaran.
- Aplikasi ada di **root repo**. Jangan membuat ulang subdirektori `rs-frontend/`;
  semuanya sudah dipindahkan ke root.

## Perintah

```bash
bun install --frozen-lockfile   # sama seperti CI
bun run dev                    # http://localhost:3000
bun run build                  # produksi sekaligus typecheck
bun run lint
bun run test                   # Vitest sekali jalan
bun run test:watch
bun run typecheck
bun run test:e2e               # Playwright, server snapshot sendiri di E2E_PORT (bawaan 3401)
bun run verify                 # urutan gerbang CI: lint, audit, test, cek:konten, audit:teks, build, cek:tautan
```

- `packageManager` dikunci `bun@1.5.0` (mesin ini bisa punya bun lebih lama).
- **Jangan `next build` mentah** dan **jangan `playwright test` langsung**.
  `scripts/kunci-build.ts` mengunci `.next` bersama antar sesi: `prebuild`
  menunggu lalu menandai, `postbuild` melepas, `test:e2e` menahan kunci E2E
  bertoken yang dilepas `e2e/global-teardown.mjs`. Tanpa token, teardown tidak
  melepas apa pun. Jangan hapus penanda yang masih segar.
- Dua sesi di mesin yang sama harus memakai `E2E_PORT` berbeda.
- `bun run verify` memang isi Gerbang CI, tetapi di lokal `cek:konten` membaca
  database bila `.env.local` ada; CI mengosongkan `DATABASE_URL` supaya snapshot.

## Database dan backend

```bash
docker compose up -d --wait postgres   # hanya 127.0.0.1:5432
bun run db:docker    # satu perintah: Docker -> migrasi -> seed -> dummy -> status
bun run db:migrate   # drizzle/000*.sql
bun run db:seed
bun run db:dummy     # kiriman contoh untuk menguji alur
bun run db:status
bun run db:snapshot  # tulis ulang snapshot/*.json setelah data berubah
bun run db:backup    # dump + rotasi (SIMPAN_HARI, bawaan 14)
```

- `drizzle-kit` tidak mewarisi `.env.local`; ekspor sendiri
  (`set -a; . ./.env.local; set +a`) atau pakai `db:docker`.
- `DATABASE_URL` di `.env.local` harus sama persis dengan `docker-compose.yml`.
- `cek:tulis` dan `cek:admin` menyentuh database sungguhan, hanya manual.
  `cek:konten` dan `audit:teks` ikut di CI.
- `API_MODE=snapshot` (build/pratinjau): route baca menjawab dari `snapshot/`,
  tulisan ditolak 503. `live`: PostgreSQL. Kegagalan kueri di mode live jatuh ke
  snapshot untuk route baca.
- `bun audit --production` adalah gerbang CI; sisanya hanya rantai pengembangan.
- `Dockerfile` multi-stage (image dibangun CI ke GHCR, bukan di VPS 2 GB).
  Healthcheck menembak `/`. Deploy: `docs/DEPLOY-VPS.md`,
  `docs/DEPLOY-VERCEL.md`, `docs/DEPLOYMENT.md`.

E2E ber-database (`e2e/alur-db.test.ts`) butuh server live dan
`E2E_UJI_EMAIL`/`E2E_UJI_SANDI` dari `bun run uji:siapkan` (bersihkan dengan
`uji:bersihkan`). Resep lengkapnya ada di `.github/workflows/e2e-db.yml`.
`.env.local` bisa memasang batas laju lebih ketat daripada CI, sehingga E2E
berulang kena 429; setel `RATE_LIMIT_MAX_REQUESTS=20` saat mengulang.

## Tes

Vitest 5, `environment: "node"` default. Berkas `.test.tsx` memilih jsdom per
berkas lewat `@vitest-environment jsdom`; `environment` global tidak diubah.
Alias `@/` dideklarasikan ulang di `vitest.config.mts` karena Vite tidak membaca
`tsconfig.json` (dan ekstensi `.mts` dipakai karena paket ini bukan `type: module`).

- Tes hanya untuk yang tidak bisa dijamin mata: logika murni, validasi formulir,
  bentuk data konten, sanitasi Markdown, auth/sesi, API.
- Aturan waktu **wajib** `vi.setSystemTime`. Tes dengan jam sungguhan tidak
  pernah menyentuh jendela 00:00-06:59 WIB dan terlihat benar sampai meledak.
- E2E ada di `e2e/` (`publik`, `a11y`, `offcanvas-mobile`, `dialog-sweetalert`,
  `fitur-baru`, `alur-db`).
- Masih manual di peramban: penilaian visual tata letak di tiap breakpoint,
  kehalusan animasi Swiper, dan kontras/pembaca layar di luar hero.
- Memeriksa satu route setelah build:

  ```bash
  bun run start --port 3300 &
  curl -s -o /dev/null -w '%{http_code}\n' http://localhost:3300/daftar-online
  ```

## Arsitektur

- `src/app/` halaman dan Route Handler di `/api/v1` (+ catcher 404 JSON di
  `[...path]`), `src/server/` backend (config, db, auth, admin, validasi,
  markdown, rate limit), `src/lib/` pembantu lintas, `src/data/` konten lokal,
  `drizzle/` migrasi, `snapshot/` muatan baca tanpa database, `scripts/` seed dan
  gerbang pemeriksaan.
- Endpoint publik bernama `/api/v1/<nama>`. **`/api/registrations` dan
  `/api/schedules` bukan nama yang benar**; yang ada `/api/v1/appointments` dan
  `/api/v1/schedules`.
- Panel admin: halaman `/admin` digerbang `src/app/admin/(panel)/layout.tsx`
  (tanpa sesi -> redirect login), API `src/app/api/v1/admin/*` dijaga
  `requireSession(...)` dengan pemeriksaan peran (`403`, bukan redirect).
  Halaman admin `noindex`.
- Sumber kebenaran rute: `collectNavPaths()` di `src/lib/nav-path.ts`, yang
  menelusuri `NAV_ITEMS`, `HEADER_CTAS`, dan `FOOTER_LINKS` di
  `src/data/navigation.ts`. Tautan di luar tiga array itu **akan 404**; jangan
  menulis daftar path manual di tempat lain.
- Isi `src/data/` masih lokal dan itu disengaja: halaman publik tidak boleh
  kosong saat database mati. Jangan mengganti pembacaan langsung di page
  component; loader ada di `src/lib/content-loader.ts`.

## Jebakan Next.js 16

- **`params` adalah `Promise`**: `const { slug } = await params;`.
- **`generateStaticParams` untuk catch-all mengembalikan `{ slug: string[] }[]`.**
  Bentuk `{ path }` membuat tidak ada halaman ter-prerender dan semua tautan
  navbar 404 (pernah terjadi di `nav-path.ts`).
- **`src/app/[...slug]/page.tsx` memakai `dynamicParams = false`** supaya URL
  tak dikenal benar-benar 404, bukan soft-404.
- Dokumentasi API Next.js ada lokal di `node_modules/next/dist/docs/`; baca
  sebelum memakai API yang tidak biasa.

## Styling

Bootstrap 5.3.9 lewat `src/styles/bootstrap-subset.scss`, **bukan Tailwind**.
Urutan import di `src/app/layout.tsx` penting: `bootstrap-subset.scss` ->
`icons/bootstrap-icons.css` -> `tokens.css` -> `site.css` -> `pages.css` ->
`cetak.css` (gaya cetak, hanya berlaku di media print).
Per-area: `home.css` + `alur-pasien.css` (`page.tsx`), `admin.css` +
`laporan.css` (`admin/layout.tsx`), `artikel.css`, `cek-tiket.css`,
`jadwal-specimen.css`.

Angka warna dan ukuran **diukur** dari situs rujukan lewat `getComputedStyle()`,
bukan tebakan; rinciannya `docs/design-tokens-terverifikasi.md`.

- Aksen `#1977cc`; `#1a77cc` hanya untuk meta `theme-color` (dikunci tes).
- Font Gotham berlisensi, diganti Poppins.
- `.card` radius `25px`, tanpa box-shadow, garis 1px. Tombol CTA header boleh
  pill `50px`, tombol di dalam kartu `5px`.
- Hero `min(303px, 23.67vw)` (92px pada 390px), bukan tinggi tetap.
- Font size, warna, dan radius seksi beranda sudah diverifikasi satu per satu;
  jangan mengarang angka baru tanpa pengukuran ulang.

## Navbar

- Desktop `>=1200px`: **dua baris** (logo + dua CTA, lalu nav penuh terpusat),
  tanpa hamburger. Di bawahnya: hamburger + panel off-canvas.
- Sudah dicoba dan ditolak, jangan diulang: memaksa satu baris dengan
  menyembunyikan CTA, dan mengecilkan nav agar muat di 1200px.
- Panel tertutup memakai `visibility: hidden` **dan** `translateX(100%)`:
  tanpa `visibility`, semua tautan di panel tetap bisa difokus. Tiga cara tutup:
  backdrop, tombol close, Escape. Saat terbuka `body` mendapat
  `navmenu-terbuka` + `overflow: hidden`. Fokus kembali ke hamburger hanya
  setelah panel pernah terbuka. **Jangan menutupnya dengan `inert`** tanpa izin
  pemilik repo.
- Hamburger harus **di luar** `.navmenu` (panel menggeser seluruh isinya).
- Submenu: hover di desktop, accordion di mobile, batas sama dengan media query
  `.navmenu` (`isDesktopNav()`). Radius `4px`. Jembatan `::before` hanya di
  `.navmenu > ul > li > ul`; di tingkat lebih dalam ia menumpang baris saudara
  dan dua submenu menyala bersamaan. Buka lewat `:has(:focus-visible)`, bukan
  `:focus-within`. Tutup paksa saat `pathname` berubah.
- Angka navbar dikunci `tests/header-ctas.test.ts`; tombol kembali ke atas
  `tests/kembali-ke-atas.test.ts`.

## Peran komponen

- **`.photo-box` ada di `site.css`, bukan `home.css`.** `Photo` dipakai di
  banyak halaman sedangkan `home.css` hanya di beranda; saat dipindah, gambar
  keluar kotak di halaman detail.
- **`Photo` sudah punya wrapper sendiri**: `<Photo height={165} radius="top" />`,
  jangan tambah div `img-*` lagi.
- **`AnimeAvatar` menggambar SVG di dalam komponen.** `next/image` menolak SVG
  kecuali `dangerouslyAllowSVG` dinyalakan, dan itu melemahkan keamanan situs.
- **`validate()` di `registration-form.tsx` sengaja di-export** supaya bisa
  diuji tanpa merender komponen.
- **Jangan `setState` di dalam `useEffect`** (`react-hooks/set-state-in-effect`
  aktif). Pola yang dipakai: penyesuaian saat render dengan pasangan `lastX`
  dan `setLastX` (lihat `Navbar`, `DoctorSearchCard`).
- `suppressHydrationWarning` di `<html>`/`<body>` disengaja: ekstensi (Grammarly,
  LanguageTool) menyuntik atribut sebelum React memuat.
- **Jangan menulis `*/` di dalam komentar blok mana pun.** Itu menutup komentar
  lebih awal dan galatnya muncul jauh dari lokasi sebenarnya.

## Rahasia

[`SECURITY.md`](SECURITY.md) wajib dibaca sebelum menyentuh kredensial.

- Tidak boleh masuk commit, issue, PR, screenshot, atau chat: `DATABASE_URL`
  lengkap, `AUTH_SECRET`, token, kunci privat, password, cookie sesi, IP rumah/kantor,
  data pasien.
- **Jangan pernah mencetak nilai `.env*`**; pakai nama variabelnya saja
  (`grep -c` untuk tahu terisi atau tidak).
- Jangan `git add -A` tanpa membaca hasilnya. Kredensial di history harus
  dirotasi, bukan di-revert.
- Baris `!.env.example` di `.gitignore` wajib ada.

## Batasan

- `archive/legacy-v1/` dan `archive/rust-api/`: read-only, dikecualikan dari
  ESLint. Jangan diperbaiki atau dipindahkan.
- `docs/` milik pemilik repo. **Jangan diubah** kecuali diminta.
- Foto dari Unsplash dan picsum; host baru harus didaftarkan di
  `remotePatterns` (`next.config.ts`) atau `next/image` menolaknya.
- Jangan menambah dependensi tanpa diminta (`react-select` sudah dicopot).

## Git

Folder proyek satu-satunya: `/home/neki/Code/Web-Kesehatan`. `origin` dan
`upstream` sama-sama `hilmiazmi/Web-Kesehatan` (SSH). Pemilik repo meminta push
langsung ke `main` untuk repo pribadi; untuk pekerjaan yang butuh iterasi pakai
branch. Visual lama yang sengaja tidak masuk `main` ada di branch
`arsip/workspace-lama`.

## Catatan alat

- **Audit teks:** jalankan `bun run audit:teks` (gerbang CI) setelah menulis
  berkas. Untuk memeriksa satu berkas, bentuk cepatnya:

  ```bash
  python3 -c "import io,re,sys; print([(i+1,l) for i,l in enumerate(io.open(sys.argv[1],encoding='utf-8').read().split(chr(10))) if re.search(r'[\u4e00-\u9fff]',l)] or 'BERSIH')" <berkas>
  ```

  Skrip itu hanya menangkap kelas kerusakan terdaftar; baris yang lolos belum
  tentu benar. Sudah pernah lolos `lastly`, `prioritizing Adriatic`, `assessing`,
  `Penghancuran` (salah makna, bukan karakter).
- **`.playwright-mcp`:** `scale` wajib pada `browser_take_screenshot` walau
  keterangannya menulis default (`"css"` atau `"device"`).
  `browser_run_code_unsafe` tidak mengembalikan nilai; untuk mengukur pakai
  `browser_evaluate` dengan `{ function: "() => ..." }`. Screenshot menolak
  selektor yang cocok lebih dari satu elemen (`>> nth=0`).
- **`github` MCP:** nama tool `list_pull_requests` (bukan `list_pulls`).
  `owner` dan `repo` wajib. Enum `state` huruf kecil (`"open"`, `"closed"`,
  `"all"`). Hasil belum tentu array; cek `Array.isArray` sebelum `.filter`.
  Katalog di dalam `execute` parsial, cari dulu dengan `search({ query })`.
- **Hydration mismatch di `/daftar-online` bukan bug kode.** Ekstensi browser
  (password manager) menyuntik `style` dan `<button>` sebelum React hydrate.
  `suppressHydrationWarning` tidak bisa menutup selisih struktural; jangan
  membenarkannya di kode.
- **Jadwal dokter wajib tuntas tujuh hari.** Kalau `tests/jadwal-penuh.test.ts`
  merah, tambahkan jadwal yang hilang, jangan menghapus selisihnya. Empat tempat
  harus berubah bersama: `DOCTORS`, `scripts/seed-data.json`, `HARI_MAP`
  (`content-loader.ts`, 1-7), dan `DAY_ORDER` (`poliklinik.ts`).
- **Mengukur situs rujukan:** angka CSS berasal dari `getComputedStyle()`. Kalau
  ragu, ukur ulang di peramban, jangan menebak.
