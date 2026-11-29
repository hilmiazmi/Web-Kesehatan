import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { handle, ok, metodeTakDidukung } from "@/server/api/respond";
import { denganSnapshot } from "@/server/api/snapshot";
import { teks } from "@/server/api/params";
import { saring } from "@/server/api/snapshot-query";
import type { DoctorRow } from "@/server/db/repo/content";
import { listDoctors } from "@/server/db/repo/content";

export const dynamic = "force-dynamic";

export function GET(request: NextRequest): Promise<NextResponse> {
  return handle(async () => {
    const spesialis = teks(request.nextUrl.searchParams, "specialty");

    return ok(
      await denganSnapshot(
        (db) => listDoctors(db, { specialty: spesialis }),
        "/doctors",
        // SQL mencocokkan `specialties.slug`, dan snapshot menyimpan slug itu
        // sebagai `specialty_slug` pada tiap dokter.
        (muatan) => saring<DoctorRow>(muatan, { specialty_slug: spesialis }),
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
