import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { handle, ok, metodeTakDidukung } from "@/server/api/respond";
import { ApiError } from "@/server/api/error";
import { uuid } from "@/server/api/params";
import { canManageUsers, requireSession } from "@/server/auth/session";
import { dbOrNull } from "@/server/db/client";
import { resetPassword } from "@/server/admin/accounts";
import { catatAudit } from "@/server/admin/audit";
import { periksaKataSandi } from "@/server/auth/password";
import { Errors, readJsonBody } from "@/server/validation";

export const dynamic = "force-dynamic";

type Konteks = { params: Promise<{ id: string }> };

/**
 * Setel ulang sandi akun lain tanpa meminta sandi lama.
 *
 * Hanya super_admin, dan itu disengaja: tanpa penjaga peran, endpoint ini
 * jadi jalan mengambil alih akun siapa pun. Dipakai untuk akun bawahan atau
 * pemulihan saat pemilik akun lupa sandinya (ganti sandi sendiri yang masih
 * ingat sandi lama lewat endpoint `password`). `session_version` ikut naik,
 * jadi target perlu login ulang di semua perangkatnya.
 */
export async function POST(request: NextRequest, context: Konteks): Promise<NextResponse> {
  return handle(async () => {
    const sesi = await requireSession(canManageUsers);

    const { id } = await context.params;
    const db = dbOrNull();
    if (db === null) throw ApiError.readOnly();

    const body = await readJsonBody(request);
    const errors = new Errors();

    const baru = String(body.new_password ?? "");
    periksaKataSandi(errors, baru, "new_password");

    if (!errors.isEmpty) throw errors.toApiError();

    await resetPassword(db, uuid(id, "id"), baru);

    await catatAudit(db, {
      actorId: sesi.sub,
      actorEmail: sesi.email,
      action: "password",
      tableName: "users",
      rowId: uuid(id, "id"),
      // Sandi tidak pernah masuk riwayat; yang dicatat hanya faktanya.
      summary: "kata sandi disetel ulang oleh super admin",
    });

    return ok({ password_reset: true });
  });
}

// Metode yang tidak dipakai tetap diekspor supaya Next.js tidak menjawab
// 405 dengan body kosong. Lihat `metodeTakDidukung()` di `src/server/api/respond.ts`.
export const GET = metodeTakDidukung;
export const PUT = metodeTakDidukung;
export const PATCH = metodeTakDidukung;
export const DELETE = metodeTakDidukung;
