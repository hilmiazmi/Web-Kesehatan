/**
 * Siapkan seluruh data dummy lokal dalam satu perintah:
 * Docker PostgreSQL → migrasi → seed resmi → kiriman contoh → pemeriksaan.
 *
 * `drizzle-kit` adalah biner luar dan tidak mewarisi `.env.local` yang dibaca
 * Bun otomatis. Karena itu skrip ini membaca berkas itu sendiri dan meneruskan
 * nilainya ke setiap anak proses. Nilai tidak pernah dicetak.
 *
 * ```bash
 * bun run db:docker
 * ```
 */

import { readFileSync } from "node:fs";

/** Baca `.env.local` tanpa mencetak isinya. Env proses yang sudah ada menang. */
function envLokal(): Record<string, string> {
  const hasil: Record<string, string> = {};
  let teks = "";
  try {
    teks = readFileSync(".env.local", "utf8");
  } catch {
    return hasil;
  }

  for (const baris of teks.split("\n")) {
    const cocok = /^\s*([A-Z][A-Z0-9_]*)\s*=\s*(.*?)\s*$/.exec(baris);
    if (!cocok) continue;
    const [, kunci, mentah] = cocok;
    if (process.env[kunci] !== undefined) continue;
    if (mentah.startsWith("#")) continue;
    hasil[kunci] = mentah.replace(/^(['"])(.*)\1$/, "$2");
  }
  return hasil;
}

const ENV = { ...process.env, ...envLokal() };

async function jalankan(perintah: string[], keterangan: string): Promise<void> {
  console.log(`\n> ${keterangan}`);
  const anak = Bun.spawn(perintah, {
    env: ENV,
    stdout: "inherit",
    stderr: "inherit",
  });
  const kode = await anak.exited;
  if (kode !== 0) {
    console.error(`GAGAL: ${keterangan} (exit ${kode})`);
    process.exit(kode);
  }
}

await jalankan(
  ["docker", "compose", "up", "-d", "--wait", "postgres"],
  "menyalakan PostgreSQL Docker dan menunggu sehat",
);
await jalankan(["bunx", "drizzle-kit", "migrate"], "migrasi skema");
await jalankan(["bun", "run", "scripts/db-seed.ts"], "seed data resmi");
await jalankan(["bun", "run", "scripts/isi-dummy-uji.ts"], "kiriman dummy uji");
await jalankan(["bun", "run", "scripts/db-status.ts"], "pemeriksaan akhir");

console.log("\nSelesai. Jalankan `bun run dev`, lalu buka http://localhost:3000.");
