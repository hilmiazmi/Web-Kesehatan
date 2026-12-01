/**
 * Hapus kiriman dummy yang dibuat `scripts/isi-dummy-uji.ts`.
 *
 * Pengaman: skrip ini menolak berjalan bila `DATABASE_URL` tidak menunjuk ke
 * localhost/127.0.0.1. Data produksi tidak pernah boleh tersentuh oleh alat uji.
 * Penghapusan memakai kode tiket yang persis, bukan `DELETE` tanpa syarat.
 *
 * ```bash
 * bun run db:dummy-bersihkan
 * ```
 */

import { inArray } from "drizzle-orm";
import { dbOrNull, closeDb } from "@/server/db/client";
import { admissions, appointments, feedbacks, mcuRegistrations, surveyResponses } from "@/server/db/schema";

const KODE_FEEDBACK = ["KS-TEST2345", "KS-RUMAH234", "KS-SARAN234"];
const KODE_SURVEY = ["SKM-CONTO234", "SKM-CONTO235"];
const KODE_JANJI = ["EP-TEMU2345", "EP-KUNJUNGA", "EP-KUNJUNGB", "EP-BPJS2345", "EP-BPJS2346"];
const KODE_INAP = ["RI-INAP2345"];
const KODE_MCU = ["MCU-PAKET234"];

function amanLokal(): boolean {
  const mentah = process.env.DATABASE_URL ?? "";
  try {
    const host = new URL(mentah).hostname;
    return host === "localhost" || host === "127.0.0.1" || host === "[::1]";
  } catch {
    return false;
  }
}

async function main(): Promise<void> {
  if (!amanLokal()) {
    console.error("GAGAL: pembersih dummy hanya boleh dipakai pada database lokal.");
    process.exit(1);
  }

  const db = dbOrNull();
  if (db === null) {
    console.error("GAGAL: DATABASE_URL tidak tersedia atau mode bukan live.");
    process.exit(1);
  }

  const janji = await db
    .delete(appointments)
    .where(inArray(appointments.ticketCode, KODE_JANJI))
    .returning({ ticketCode: appointments.ticketCode });
  const survei = await db
    .delete(surveyResponses)
    .where(inArray(surveyResponses.ticketCode, KODE_SURVEY))
    .returning({ ticketCode: surveyResponses.ticketCode });
  const kritik = await db
    .delete(feedbacks)
    .where(inArray(feedbacks.ticketCode, KODE_FEEDBACK))
    .returning({ ticketCode: feedbacks.ticketCode });
  const inap = await db
    .delete(admissions)
    .where(inArray(admissions.ticketCode, KODE_INAP))
    .returning({ ticketCode: admissions.ticketCode });
  const mcu = await db
    .delete(mcuRegistrations)
    .where(inArray(mcuRegistrations.ticketCode, KODE_MCU))
    .returning({ ticketCode: mcuRegistrations.ticketCode });

  await closeDb();

  console.log("Dummy uji dihapus:");
  console.log(`  feedbacks        ${kritik.length}`);
  console.log(`  survey_responses ${survei.length}`);
  console.log(`  appointments     ${janji.length}`);
  console.log(`  admissions       ${inap.length}`);
  console.log(`  mcu_registrations ${mcu.length}`);
}

await main();
