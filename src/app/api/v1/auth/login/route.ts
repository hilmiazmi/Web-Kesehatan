import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { handle, ok, metodeTakDidukung } from "@/server/api/respond";
import { ApiError } from "@/server/api/error";
import { limitRequest } from "@/server/api/rate-limit";
import { dbOrNull } from "@/server/db/client";
import { newClaims, sessionCookie, signSession } from "@/server/auth/session";
import { koneksiTerenskripsi } from "@/lib/koneksi-aman";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import { credentialsByEmail, touchLogin } from "@/server/admin/accounts";
import { catatAudit } from "@/server/admin/audit";
import { config } from "@/server/config";
import { Errors, email as validateEmail, isHoneypotTrap, readJsonBody } from "@/server/validation";

/**
 * Login admin.
 *
 * Balasannya tetap berhasil saat honeypot terisi, tapi tanpa token sesi.
 * Membalas 400 di sini akan memberi tahu bot persis field mana yang salah,
 * sehingga ia bisa mengabaikan field itu saja.
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  return handle(async () => {
    // Rate limit sebelum body dibaca, sama seperti `jalankanForm`. Kalau
    // dibalik, bot bisa mengirim body besar berulang kali tanpa kena batas
    // sebelum pembatasan ukuran pernah dijalankan.
    await limitRequest(request.headers, "login");

    // Honeypot tetap diperiksa setelah rate limit, supaya bot yang mengisi
    // field `website` tidak mendapat respons `ok` tanpa batas.
    const body = await readJsonBody(request);

    if (isHoneypotTrap(String(body.website ?? ""))) {
      return ok({ status: "received" });
    }

    const errors = new Errors();
    const surel = validateEmail(errors, "email", String(body.email ?? ""), true);

    const panjang = String(body.password ?? "").length;
    if (panjang < 8 || panjang > 200) {
      errors.add("password", "Panjang kata sandi tidak wajar.");
    }
    if (!errors.isEmpty) throw errors.toApiError();

    // Verifikasi kata sandi selalu butuh database. Di mode snapshot tidak ada
    // yang bisa diverifikasi, jadi menolak dengan 503 lebih jujur daripada 500
    // yang terlihat seperti server rusak.
    const db = dbOrNull();
    if (db === null) throw ApiError.readOnly();

    const kredensial = await credentialsByEmail(db, surel!);
    if (kredensial === null) {
      // Samarkan waktu respons. Surel yang tidak terdaftar harus menempuh
      // scrypt yang sama beratnya dengan verifikasi sungguhan; kalau langsung
      // ditolak, beda waktunya membocorkan surel mana saja yang punya akun di
      // sini. Hasil hash-nya dibuang, yang dipakai hanya waktunya. Parameter
      // biayanya ikut `hashPassword`, jadi kalau biaya scrypt dinaikkan di
      // kemudian hari, pemalsuan ini ikut naik tanpa perubahan di sini.
      await hashPassword(String(body.password ?? ""));
      throw ApiError.unauthorized();
    }

    if (!(await verifyPassword(String(body.password ?? ""), kredensial.password_hash))) {
      // Pesan yang sama untuk surel yang tidak ada dan kata sandi yang salah.
      // Kalau bedanya dibedakan, endpoint ini bisa dipakai untuk mencari surel
      // mana saja yang punya akun di sini.
      throw ApiError.unauthorized();
    }

    await touchLogin(db, kredensial.id);

    const claims = newClaims({
      id: kredensial.id,
      email: kredensial.email,
      name: kredensial.name,
      role: kredensial.role,
      sessionVersion: kredensial.session_version,
    });

// Login yang berhasil dicatat, kegagalan tidak. Tujuannya menjawab "siapa
    // yang terakhir masuk dan kapan", bukan menghitung percobaan: percobaan
    // yang gagal sudah terlihat di log server, dan mencatatnya di sini akan
    // membuat tabel riwayat bisa dipakai menghitung surel mana yang benar.
    await catatAudit(db, {
      actorId: claims.sub,
      actorEmail: claims.email,
      action: "login",
      tableName: "",
      summary: "masuk ke panel",
    });
    const cookie = sessionCookie(
      signSession(claims, config().authSecret),
      await koneksiTerenskripsi(),
    );

    const respons = ok({
      user: {
        id: claims.sub,
        email: claims.email,
        name: claims.name,
        role: claims.role,
      },
      expires_at: claims.exp,
    });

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
