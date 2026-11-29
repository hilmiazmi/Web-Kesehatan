import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { ApiError } from "@/server/api/error";
import { handle, ok, metodeTakDidukung } from "@/server/api/respond";
import { uuid } from "@/server/api/params";
import { denganSnapshot } from "@/server/api/snapshot";
import { doctorExists, listSchedules } from "@/server/db/repo/content";
import type { DoctorRow } from "@/server/db/repo/content";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  return handle(async () => {
    const { id } = await context.params;
    const dokter = uuid(id, "doctor");

    // Dokter yang tidak ada harus dibedakan dari dokter yang belum punya
    // jadwal. Tanpa pemeriksaan ini keduanya menjawab 200 dengan array kosong.
    const ada = await denganSnapshot(
      (db) => doctorExists(db, dokter),
      "/doctors",
      (muatan) =>
        Array.isArray(muatan) &&
        muatan.some(
          (d) => (d as DoctorRow).id === dokter,
        ),
    );
    if (!ada) throw ApiError.notFound("dokter");

    return ok(
      await denganSnapshot(
        (db) => listSchedules(db, { doctorId: dokter }),
        `/doctors/${dokter}/schedules`,
      ),
    );
  });
}

// Metode yang tidak dipakai tetap diekspor supaya Next.js tidak menjawab
// 405 dengan body kosong. Lihat `metodeTakDidukung()` di `src/server/api/respond.ts`.
export const POST = metodeTakDidukung;
export const PUT = metodeTakDidukung;
export const PATCH = metodeTakDidukung;
export const DELETE = metodeTakDidukung;
