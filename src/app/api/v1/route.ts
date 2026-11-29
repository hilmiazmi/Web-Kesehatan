import { NextResponse } from "next/server";

/**
 * Balasan untuk `/api/v1` tanpa path lanjutan.
 *
 * Catch-all `[...path]` hanya cocok kalau ada minimal satu segmen, jadi root
 * API sebelumnya jatuh ke halaman 404 Next.js berbentuk HTML. Klien yang
 * membaca `response.json()` lalu gagal. Semua metode sengaja dikembalikan
 * sebagai JSON yang sama dengan catcher.
 */
function balas(): NextResponse {
  return NextResponse.json(
    { error: { code: "NOT_FOUND", message: "Endpoint tidak ditemukan." } },
    { status: 404 },
  );
}

export const GET = balas;
export const POST = balas;
export const PUT = balas;
export const PATCH = balas;
export const DELETE = balas;
export const OPTIONS = balas;
