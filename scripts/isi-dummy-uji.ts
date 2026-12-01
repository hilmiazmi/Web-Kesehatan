/**
 * Isi kiriman contoh ke database supaya alur publik dan panel admin bisa
 * diuji: cek tiket, inbox, dasbor, dan survei.
 *
 * Dipakai untuk database lokal Docker, dan boleh dipakai sekali pada
 * deployment demo supaya setiap tabel punya isi. Skripnya idempoten, jadi
 * menjalankannya dua kali tidak menggandakan baris.
 *
 * TIDAK mengubah seed resmi (`scripts/seed-data.json`). Setiap baris memakai
 * kode tiket tetap dengan `ON CONFLICT DO NOTHING`. Semua nama, nomor, dan isi
 * berlabel contoh/fiktif.
 *
 * ```bash
 * bun run db:dummy
 * ```
 */

import { randomBytes } from "node:crypto";
import { dbOrNull, closeDb } from "@/server/db/client";
import { hashPassword } from "@/server/auth/password";
import {
  admissions,
  appointments,
  doctorSchedules,
  doctorVisitQuotas,
  feedbacks,
  mcuPackages,
  mcuRegistrations,
  polyclinics,
  surveyResponses,
  users,
  wbsReports,
} from "@/server/db/schema";

const KODE_FEEDBACK = ["KS-TEST2345", "KS-RUMAH234", "KS-SARAN234"] as const;
const KODE_SURVEY = ["SKM-CONTO234", "SKM-CONTO235", "SKM-CONTO236"] as const;
const KODE_JANJI = ["EP-TEMU2345", "EP-KUNJUNGA", "EP-KUNJUNGB", "EP-BPJS2345", "EP-BPJS2346"] as const;
const KODE_INAP = ["RI-INAP2345", "RI-INAP2346", "RI-INAP2347"] as const;
const KODE_MCU = ["MCU-PAKET234", "MCU-PAKET235", "MCU-PAKET236"] as const;
const KODE_WBS = ["WBS-CONTO234", "WBS-CONTO235", "WBS-CONTO236"] as const;

/**
 * Kuota dummy memakai tanggal jauh di luar jendela pendaftaran (maksimal
 * beberapa puluh hari). Dengan begitu baris ini tidak pernah memotong kuota
 * pasien sungguhan, dan pembersihnya bisa menargetkan tanggal yang persis
 * tanpa menyentuh kuota hasil seed.
 */
const TANGGAL_KUOTA = ["2099-01-01", "2099-01-02", "2099-01-03"] as const;

/** Akun contoh tidak aktif: cukup mengisi tabel, tidak bisa dipakai masuk. */
const AKUN_CONTOH = [
  { email: "editor.contoh@rsudcontoh.test", name: "Editor Contoh", role: "editor" as const },
  {
    email: "frontoffice.contoh@rsudcontoh.test",
    name: "Front Office Contoh",
    role: "front_office" as const,
  },
] as const;

async function main(): Promise<void> {
  const db = dbOrNull();
  if (db === null) {
    console.error("GAGAL: DATABASE_URL tidak tersedia atau mode bukan live.");
    process.exit(1);
  }

  // Satu janji di masa depan menguji alur daftar online; sisanya di bulan-bulan
  // lampau supaya laporan setahun, BPJS, dan pendapatan punya angka nyata.
  const tanggal = new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10);
  const bulanLampau = (mundur: number): string =>
    new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth() - mundur, 10))
      .toISOString()
      .slice(0, 10);

  const jadwal = await db
    .select({ id: doctorSchedules.id, doctorId: doctorSchedules.doctorId })
    .from(doctorSchedules)
    .limit(5);
  const [poli] = await db.select({ id: polyclinics.id }).from(polyclinics).limit(1);
  const [paket] = await db.select({ id: mcuPackages.id }).from(mcuPackages).limit(1);

  const hasilFeedback = await db
    .insert(feedbacks)
    .values([
      {
        ticketCode: KODE_FEEDBACK[0],
        type: "complaint",
        name: "Pengguna Contoh",
        email: "contoh@rsudcontoh.test",
        phone: "02100000011",
        subject: "Kursi tunggu di poliklinik",
        message:
          "Ini pesan contoh untuk menguji alur kritik-saran dan cek tiket. Bukan pengaduan sungguhan.",
        serviceUnit: "Poliklinik Umum",
        status: "new",
      },
      {
        ticketCode: KODE_FEEDBACK[1],
        type: "suggestion",
        name: "Warga Contoh",
        email: "warga@rsudcontoh.test",
        phone: "02100000012",
        subject: "Petunjuk arah di halaman",
        message:
          "Contoh saran untuk menguji perubahan status di panel admin. Data ini tidak berasal dari pasien nyata.",
        serviceUnit: "Loket Informasi",
        status: "in_progress",
      },
      {
        ticketCode: KODE_FEEDBACK[2],
        type: "praise",
        name: null,
        email: null,
        phone: null,
        subject: "Ucapan terima kasih contoh",
        message:
          "Kiriman contoh yang sudah ditutup, dipakai untuk menguji tampilan tiket selesai di halaman cek status.",
        serviceUnit: null,
        status: "resolved",
      },
    ])
    .onConflictDoNothing({ target: feedbacks.ticketCode })
    .returning({ ticketCode: feedbacks.ticketCode });

  const hasilSurvey = await db
    .insert(surveyResponses)
    .values([
      {
        ticketCode: KODE_SURVEY[0],
        serviceUnit: "Poliklinik Umum",
        respondentName: "Responden Contoh",
        respondentEmail: "survey@rsudcontoh.test",
        answers: { kejelasan: 5, keramahan: 5, waktuTunggu: 4 },
        overallScore: 5,
        comment: "Contoh respons positif untuk menguji laporan ulasan.",
      },
      {
        ticketCode: KODE_SURVEY[1],
        serviceUnit: "Loket Informasi",
        respondentName: "Responden Contoh",
        respondentEmail: null,
        answers: { kejelasan: 2, keramahan: 3, waktuTunggu: 2 },
        overallScore: 2,
        comment: "Contoh respons negatif untuk menguji laporan ulasan.",
      },
      {
        ticketCode: KODE_SURVEY[2],
        serviceUnit: "Instalasi Gawat Darurat",
        respondentName: null,
        respondentEmail: null,
        answers: { kejelasan: 4, keramahan: 4, waktuTunggu: 5 },
        overallScore: 4,
        comment: "Contoh respons tanpa identitas untuk menguji rekap per unit.",
      },
    ])
    .onConflictDoNothing({ target: surveyResponses.ticketCode })
    .returning({ ticketCode: surveyResponses.ticketCode });

  let hasilJanji: { ticketCode: string }[] = [];
  if (jadwal.length > 0 && poli) {
    const contoh = [
      { kode: KODE_JANJI[0], tanggal, telepon: "02100000021", bayar: "general" as const },
      { kode: KODE_JANJI[1], tanggal: bulanLampau(1), telepon: "02100000022", bayar: "general" as const },
      { kode: KODE_JANJI[2], tanggal: bulanLampau(2), telepon: "02100000023", bayar: "general" as const },
      { kode: KODE_JANJI[3], tanggal: bulanLampau(3), telepon: "02100000024", bayar: "bpjs" as const },
      { kode: KODE_JANJI[4], tanggal: bulanLampau(4), telepon: "02100000025", bayar: "bpjs" as const },
    ];
    hasilJanji = await db
      .insert(appointments)
      .values(
        contoh.map((c, i) => ({
          ticketCode: c.kode,
          doctorId: jadwal[i % jadwal.length].doctorId,
          polyclinicId: poli.id,
          patientName: `Pasien Contoh ${i + 1}`,
          nik: "0000000000000000",
          birthDate: "1990-01-01",
          phone: c.telepon,
          email: "pasien@rsudcontoh.test",
          address: "Jl. Contoh No. 123 (data fiktif)",
          complaint: "Pendaftaran contoh untuk menguji laporan dan antrean.",
          visitDate: c.tanggal,
          scheduleId: jadwal[i % jadwal.length].id,
          paymentType: c.bayar,
          queueNumber: i + 1,
          status: "confirmed" as const,
        })),
      )
      .onConflictDoNothing({ target: appointments.ticketCode })
      .returning({ ticketCode: appointments.ticketCode });
  }

  let hasilInap: { ticketCode: string }[] = [];
  if (poli) {
    hasilInap = await db
      .insert(admissions)
      .values([
        {
          ticketCode: KODE_INAP[0],
          patientName: "Pasien Rawat Inap Contoh",
          nik: "0000000000000000",
          phone: "02100000031",
          email: "rawatinap@rsudcontoh.test",
          address: "Jl. Contoh No. 123 (data fiktif)",
          referralSource: "Poliklinik",
          requestedClass: "regular",
          entryDate: bulanLampau(1),
          estimatedNights: 3,
          complaint: "Permintaan rawat inap contoh untuk menguji laporan BPJS dan pendapatan.",
          paymentType: "bpjs",
          status: "confirmed",
        },
        {
          ticketCode: KODE_INAP[1],
          patientName: "Pasien Rawat Inap Contoh Dua",
          nik: "0000000000000000",
          phone: "02100000032",
          email: "rawatinap2@rsudcontoh.test",
          address: "Jl. Contoh No. 124 (data fiktif)",
          referralSource: "Instalasi Gawat Darurat",
          requestedClass: "private",
          entryDate: bulanLampau(2),
          estimatedNights: 2,
          complaint: "Permintaan kamar contoh dengan pembayaran umum, dipakai untuk uji kapasitas bed.",
          paymentType: "general",
          status: "pending",
        },
        {
          ticketCode: KODE_INAP[2],
          patientName: "Pasien Rawat Inap Contoh Tiga",
          nik: "0000000000000000",
          phone: "02100000033",
          email: null,
          address: "Jl. Contoh No. 125 (data fiktif)",
          referralSource: "Rujukan luar",
          requestedClass: "intermediate",
          entryDate: bulanLampau(3),
          estimatedNights: 5,
          complaint: "Permintaan rawat inap contoh lewat asuransi, dipakai untuk uji rekap.",
          paymentType: "insurance",
          status: "cancelled",
        },
      ])
      .onConflictDoNothing({ target: admissions.ticketCode })
      .returning({ ticketCode: admissions.ticketCode });
  }

  let hasilMcu: { ticketCode: string }[] = [];
  if (paket) {
    hasilMcu = await db
      .insert(mcuRegistrations)
      .values([
        {
          ticketCode: KODE_MCU[0],
          packageId: paket.id,
          name: "Peserta MCU Contoh",
          phone: "02100000041",
          email: "mcu@rsudcontoh.test",
          participantCount: 12,
          preferredDate: bulanLampau(2),
          notes: "Pendaftaran paket contoh untuk menguji laporan pendapatan.",
          status: "resolved",
        },
        {
          ticketCode: KODE_MCU[1],
          packageId: paket.id,
          name: "Peserta MCU Contoh Dua",
          phone: "02100000042",
          email: "mcu2@rsudcontoh.test",
          gender: "perempuan",
          birthDate: "1992-04-12",
          participantCount: 1,
          preferredDate: bulanLampau(1),
          notes: "Pendaftaran perorangan contoh untuk menguji inbox MCU.",
          status: "new",
        },
        {
          ticketCode: KODE_MCU[2],
          packageId: paket.id,
          name: "Peserta MCU Contoh Tiga",
          phone: "02100000043",
          email: null,
          companyName: "Perusahaan Contoh",
          participantCount: 25,
          preferredDate: bulanLampau(3),
          notes: "Pendaftaran perusahaan contoh untuk menguji rekap peserta.",
          status: "in_progress",
        },
      ])
      .onConflictDoNothing({ target: mcuRegistrations.ticketCode })
      .returning({ ticketCode: mcuRegistrations.ticketCode });
  }

  const hasilWbs = await db
    .insert(wbsReports)
    .values([
      {
        ticketCode: KODE_WBS[0],
        subject: "Contoh laporan dugaan pungutan tidak resmi",
        description:
          "Ini laporan contoh untuk menguji alur WBS dan cek status tiket. Tidak merujuk ke kejadian atau orang sungguhan.",
        incidentDate: bulanLampau(2),
        location: "Loket Pendaftaran (contoh)",
        involvedUnit: "Pendaftaran",
        severity: "medium",
        status: "new",
        reporterName: "Pelapor Contoh",
        reporterEmail: "wbs@rsudcontoh.test",
        reporterPhone: "02100000051",
      },
      {
        ticketCode: KODE_WBS[1],
        subject: "Contoh laporan pelanggaran prosedur",
        description:
          "Laporan contoh tanpa identitas untuk menguji tampilan laporan anonim di panel admin. Seluruh isinya fiktif.",
        incidentDate: bulanLampau(3),
        location: "Ruang Tunggu (contoh)",
        involvedUnit: "Pelayanan Umum",
        isAnonymous: true,
        severity: "high",
        status: "in_progress",
      },
      {
        ticketCode: KODE_WBS[2],
        subject: "Contoh laporan yang sudah selesai",
        description:
          "Laporan contoh berstatus selesai, dipakai untuk menguji filter status di inbox WBS dan rekap tindak lanjut.",
        incidentDate: bulanLampau(4),
        location: "Apotek (contoh)",
        involvedUnit: "Farmasi",
        severity: "low",
        status: "resolved",
        reporterName: "Pelapor Contoh Dua",
        reporterPhone: "02100000052",
        adminNote: "Contoh catatan tindak lanjut, bukan hasil pemeriksaan sungguhan.",
      },
    ])
    .onConflictDoNothing({ target: wbsReports.ticketCode })
    .returning({ ticketCode: wbsReports.ticketCode });

  // Kuota dipakai dasbor dan pembatas pendaftaran. Dua baris ini memastikan
  // tabelnya tidak kosong di deployment baru, tanpa mengubah kuota tanggal
  // yang benar-benar dipakai pasien.
  let hasilKuota: { visitDate: string }[] = [];
  if (jadwal.length > 0) {
    hasilKuota = await db
      .insert(doctorVisitQuotas)
      .values(
        TANGGAL_KUOTA.map((visitDate, i) => ({
          doctorId: jadwal[0].doctorId,
          visitDate,
          taken: i + 1,
        })),
      )
      .onConflictDoNothing()
      .returning({ visitDate: doctorVisitQuotas.visitDate });
  }

  // Kata sandi diacak dan akunnya nonaktif. Tujuannya hanya mengisi tabel
  // `users` di deployment demo; tidak ada kredensial yang bisa dipakai masuk.
  const hashContoh = await hashPassword(randomBytes(24).toString("hex"));
  const hasilAkun = await db
    .insert(users)
    .values(
      AKUN_CONTOH.map((akun) => ({
        email: akun.email,
        name: akun.name,
        role: akun.role,
        passwordHash: hashContoh,
        isActive: false,
      })),
    )
    .onConflictDoNothing()
    .returning({ email: users.email });

  await closeDb();

  console.log("Data dummy uji siap (baris yang sudah ada tidak ditimpa):");
  console.log(`  feedbacks        ${hasilFeedback.length} baru / ${KODE_FEEDBACK.length} contoh`);
  console.log(`  survey_responses ${hasilSurvey.length} baru / ${KODE_SURVEY.length} contoh`);
  console.log(`  appointments     ${hasilJanji.length} baru / ${KODE_JANJI.length} contoh`);
  console.log(`  admissions       ${hasilInap.length} baru / ${KODE_INAP.length} contoh`);
  console.log(`  mcu_registrations ${hasilMcu.length} baru / ${KODE_MCU.length} contoh`);
  console.log(`  wbs_reports      ${hasilWbs.length} baru / ${KODE_WBS.length} contoh`);
  console.log(`  doctor_visit_quotas ${hasilKuota.length} baru / ${TANGGAL_KUOTA.length} contoh`);
  console.log(`  users            ${hasilAkun.length} baru / ${AKUN_CONTOH.length} contoh (nonaktif)`);
  console.log("Kode untuk cek tiket: " + KODE_FEEDBACK.join(", "));
}

await main();
