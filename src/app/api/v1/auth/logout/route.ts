import { sql } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { handle, ok, metodeTakDidukung } from "@/server/api/respond";
import { clearedSessionCookie, readSession } from "@/server/auth/session";
import { dbOrNull } from "@/server/db/client";
import { koneksiTerenskripsi } from "@/lib/koneksi-aman";

/**
 * Akhiri sesi admin.
 *
 * Balasannya selalu berhasil, bahkan kalau tidak ada sesi apa pun. Logout yang
 * gagal karena cookie sudah hilang hanya akan membuat tombol "Keluar" di panel
 * menampilkan pesan galat padahal tidak ada yang perlu dibatalkan.
 *
 * Penghapusan cookie ikut membaca `x-forwarded-proto`, supaya tanda `Secure`
 * sama dengan cookie yang diterbitkan login.
 *
 * `session_version` akun ikut dinaikkan. Tanpa itu, cookie yang tersalin sebelum
 * logout tetap sah sampai masa berlakunya habis, dan tombol "Keluar" hanya
 * menghapus salinan di peramban ini.
 */
export async function POST(_request: NextRequest): Promise<NextResponse> {
  return handle(async () => {
    const claims = await readSession();
    const db = dbOrNull();

    if (claims !== null && db !== null) {
      await db.execute(sql`
        UPDATE users
           SET session_version = session_version + 1,
               updated_at = now()
         WHERE id = ${claims.sub}::uuid
      `);
    }

    const cookie = clearedSessionCookie(await koneksiTerenskripsi());
    const respons = ok({ status: "signed_out" });

    respons.cookies.set(cookie.name, cookie.value, cookie.options);
    return respons;
  });
}

// Metode yang tidak dipakai tetap diekspor supaya Next.js tidak menjawab
// 405 dengan body kosong. Lihat `metodeTakDidukung()` di `src/server/api/respond.ts`.
export const GET = metodeTakDidukung;
export const PUT = metodeTakDidukung;
export const PATCH = metodeTakDidukung;
export const DELETE = metodeTakDidukung;
