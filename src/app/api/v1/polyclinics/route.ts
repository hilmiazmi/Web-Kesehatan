import { NextResponse } from "next/server";
import { handle, ok, metodeTakDidukung } from "@/server/api/respond";
import { denganSnapshot } from "@/server/api/snapshot";
import { listPolyclinics } from "@/server/db/repo/content";

export const dynamic = "force-dynamic";

export function GET(): Promise<NextResponse> {
  return handle(async () => ok(await denganSnapshot((db) => listPolyclinics(db), "/polyclinics")));
}

// Metode yang tidak dipakai tetap diekspor supaya Next.js tidak menjawab
// 405 dengan body kosong. Lihat `metodeTakDidukung()` di `src/server/api/respond.ts`.
export const POST = metodeTakDidukung;
export const PUT = metodeTakDidukung;
export const PATCH = metodeTakDidukung;
export const DELETE = metodeTakDidukung;
