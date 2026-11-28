import { sql } from "drizzle-orm";
import type { Db } from "../db/client";
import { BIAYA_KELAS } from "../db/repo/admissions";
import { labelBulan } from "@/lib/laporan-tanggal";

/**
 * Kueri untuk lima laporan panel admin.
 *
 * Sumber datanya sengaja dibatasi pada apa yang benar-benar ada di skema:
 * tidak ada tabel pasien, tagihan, atau tindakan. Identitas pasien tersimpan
 * denormalisasi di `appointments`/`admissions`, NIK selalu 16 angka nol, uang
 * hanya ada di harga paket MCU dan estimasi lama inap. Karena itu laporan ini
 * menghitung pendaftaran dan estimasi, bukan jumlah pasien unik atau pendapatan
 * yang sudah ditagihkan. Labelnya ditulis terus terang di halaman masing-masing
 * supaya pembaca tidak mengira angkanya berasal dari tagihan riil.
 */

export type BulanJumlah = { bulan: string; total: number };
export type PasanganJumlah = { label: string; total: number };

export type RekapKunjungan = {
  dari: string;
  sampai: string;
  total: number;
  perBulan: (BulanJumlah & { label: string })[];
  perStatus: PasanganJumlah[];
  perPoliklinik: PasanganJumlah[];
};

export type BarisBpjs = {
  jenis: string;
  kode: string;
  pasien: string;
  tanggal: string;
  unit: string;
  status: string;
};

export type RiwayatBpjs = {
  dari: string;
  sampai: string;
  total: number;
  namaBerbeda: number;
  daftar: BarisBpjs[];
};

export type PeringkatDokter = {
  dokter: string;
  spesialisasi: string;
  total: number;
};

export type DokterTerbanyak = {
  dari: string;
  sampai: string;
  daftar: PeringkatDokter[];
  perSpesialisasi: PasanganJumlah[];
};

export type BulanPendapatan = {
  bulan: string;
  label: string;
  mcu: number;
  inap: number;
  total: number;
};

export type PendapatanEstimasi = {
  dari: string;
  sampai: string;
  perBulan: BulanPendapatan[];
  totalMcu: number;
  totalInap: number;
  total: number;
};

export type BarisUlasan = {
  kode: string;
  tanggal: string;
  unit: string;
  skor: number;
  komentar: string;
};

export type RingkasanUlasan = {
  dari: string;
  sampai: string;
  total: number;
  negatif: number;
  netral: number;
  positif: number;
  perBulan: { bulan: string; label: string; negatif: number; netral: number; positif: number }[];
  daftarNegatif: BarisUlasan[];
  daftarPositif: BarisUlasan[];
};

type BarisMentah = Record<string, string | number | null>;

/** `count(*)` dan `sum()` datang sebagai string; `null` berarti belum ada data. */
function angka(nilai: unknown): number {
  return nilai === null || nilai === undefined ? 0 : Number(nilai);
}

/** Satu kolom tanggal bulan yang diisi nol untuk bulan tanpa transaksi. */
function deretBulan(rows: unknown[]): BulanJumlah[] {
  return rows.map((r) => {
    const baris = r as BarisMentah;
    return { bulan: String(baris.bulan), total: angka(baris.jumlah) };
  });
}

/**
 * Rekap kunjungan pasien dua belas bulan terakhir.
 *
 * Tiga kueri dipisah karena tiap tabel memakai group by berbeda. Angka total
 * dijumlah dari deret bulan, bukan dari `count(*)` seluruh tabel, supaya
 * totalnya selalu sama dengan rincian yang terlihat di halaman.
 */
export async function rekapKunjunganSetahun(
  db: Db,
  dari: string,
  sampai: string,
): Promise<RekapKunjungan> {
  const perBulanMentah = await db.execute(sql`
    SELECT to_char(d.bulan, 'YYYY-MM') AS bulan,
           coalesce(count(a.id), 0)::int AS jumlah
      FROM generate_series(date_trunc('month', ${dari}::date), ${sampai}::date, interval '1 month') AS d(bulan)
      LEFT JOIN appointments a
        ON a.visit_date >= d.bulan::date
       AND a.visit_date >= ${dari}::date
       AND a.visit_date < (d.bulan + interval '1 month')::date
       AND a.visit_date <= ${sampai}::date
     GROUP BY d.bulan
     ORDER BY d.bulan
  `);
  const perStatusMentah = await db.execute(sql`
    SELECT a.status::text AS label, count(a.id)::int AS jumlah
      FROM appointments a
     WHERE a.visit_date BETWEEN ${dari}::date AND ${sampai}::date
     GROUP BY 1 ORDER BY 2 DESC, 1
  `);
  const perPoliklinikMentah = await db.execute(sql`
    SELECT coalesce(p.name, 'Tidak diisi') AS label, count(a.id)::int AS jumlah
      FROM appointments a
      LEFT JOIN polyclinics p ON p.id = a.polyclinic_id
     WHERE a.visit_date BETWEEN ${dari}::date AND ${sampai}::date
     GROUP BY 1 ORDER BY 2 DESC, 1
  `);

  const perBulan = deretBulan(perBulanMentah).map((b) => ({ ...b, label: labelBulan(b.bulan) }));
  const pasangan = (rows: unknown[]): PasanganJumlah[] =>
    rows.map((r) => {
      const baris = r as BarisMentah;
      return { label: String(baris.label), total: angka(baris.jumlah) };
    });

  return {
    dari,
    sampai,
    total: perBulan.reduce((jumlah, b) => jumlah + b.total, 0),
    perBulan,
    perStatus: pasangan(perStatusMentah),
    perPoliklinik: pasangan(perPoliklinikMentah),
  };
}

/**
 * Riwayat pendaftaran berbayar BPJS, rawat jalan dan rawat inap.
 *
 * NIK tidak bisa dipakai untuk membedakan orang karena semua baris memakai
 * 16 angka nol. Jadi "nama berbeda" dihitung dari `patient_name` dan diberi
 * label demikian, bukan disebut "jumlah pasien unik".
 */
export async function riwayatBpjs(
  db: Db,
  dari: string,
  sampai: string,
): Promise<RiwayatBpjs> {
  const jalan = await db.execute(sql`
    SELECT 'Rawat jalan' AS jenis, a.ticket_code AS kode, a.patient_name AS pasien,
           a.visit_date::text AS tanggal, coalesce(p.name, 'Tidak diisi') AS unit,
           a.status::text AS status
      FROM appointments a
      LEFT JOIN polyclinics p ON p.id = a.polyclinic_id
     WHERE a.payment_type = ${"bpjs"}::payment_type
       AND a.visit_date BETWEEN ${dari}::date AND ${sampai}::date
     ORDER BY a.visit_date DESC, a.ticket_code DESC
  `);
  const inap = await db.execute(sql`
    SELECT 'Rawat inap' AS jenis, a.ticket_code AS kode, a.patient_name AS pasien,
           a.entry_date::text AS tanggal, coalesce(a.requested_class::text, 'Tidak diisi') AS unit,
           a.status::text AS status
      FROM admissions a
     WHERE a.payment_type = ${"bpjs"}::payment_type
       AND a.entry_date BETWEEN ${dari}::date AND ${sampai}::date
     ORDER BY a.entry_date DESC, a.ticket_code DESC
  `);

  const daftar = [...jalan, ...inap]
    .map((r) => {
      const baris = r as BarisMentah;
      return {
        jenis: String(baris.jenis),
        kode: String(baris.kode ?? ""),
        pasien: String(baris.pasien ?? ""),
        tanggal: String(baris.tanggal ?? ""),
        unit: String(baris.unit ?? ""),
        status: String(baris.status ?? ""),
      };
    })
    .sort((a, b) => (a.tanggal < b.tanggal ? 1 : a.tanggal > b.tanggal ? -1 : 0));

  return {
    dari,
    sampai,
    total: daftar.length,
    namaBerbeda: new Set(daftar.map((b) => b.pasien)).size,
    daftar,
  };
}

/**
 * Dokter dengan jumlah pendaftaran terbanyak, serta ringkasan per spesialisasi.
 */
export async function dokterTerbanyak(
  db: Db,
  dari: string,
  sampai: string,
): Promise<DokterTerbanyak> {
  const perDokter = await db.execute(sql`
    SELECT d.full_name AS dokter,
           coalesce(s.name, 'Tanpa spesialisasi') AS spesialisasi,
           count(a.id)::int AS jumlah
      FROM appointments a
      JOIN doctors d ON d.id = a.doctor_id
      LEFT JOIN specialties s ON s.id = d.specialty_id
     WHERE a.visit_date BETWEEN ${dari}::date AND ${sampai}::date
     GROUP BY 1, 2 ORDER BY 3 DESC, 1
     LIMIT 20
  `);
  const perSpesialisasi = await db.execute(sql`
    SELECT coalesce(s.name, 'Tanpa spesialisasi') AS label,
           count(a.id)::int AS jumlah
      FROM appointments a
      JOIN doctors d ON d.id = a.doctor_id
      LEFT JOIN specialties s ON s.id = d.specialty_id
     WHERE a.visit_date BETWEEN ${dari}::date AND ${sampai}::date
     GROUP BY 1 ORDER BY 2 DESC, 1
  `);

  return {
    dari,
    sampai,
    daftar: perDokter.map((r) => {
      const baris = r as BarisMentah;
      return {
        dokter: String(baris.dokter),
        spesialisasi: String(baris.spesialisasi),
        total: angka(baris.jumlah),
      };
    }),
    perSpesialisasi: perSpesialisasi.map((r) => {
      const baris = r as BarisMentah;
      return { label: String(baris.label), total: angka(baris.jumlah) };
    }),
  };
}

/**
 * Estimasi pendapatan dua tahun terakhir.
 *
 * Pendapatan MCU memakai harga paket yang memang tersimpan. Rawat inap memakai
 * `BIAYA_KELAS`, konstanta estimasi yang sudah dipakai repo pendaftaran, kali
 * lama inap yang diminta. Keduanya bukan tagihan: tidak ada tabel invoice, dan
 * status pembayaran tidak tersimpan. Halaman menyebutnya "estimasi".
 */
export async function estimasiPendapatan(
  db: Db,
  dari: string,
  sampai: string,
): Promise<PendapatanEstimasi> {
  const mcu = await db.execute(sql`
    SELECT to_char(d.bulan, 'YYYY-MM') AS bulan,
           coalesce(sum(mr.participant_count * mp.price), 0) AS jumlah
      FROM generate_series(date_trunc('month', ${dari}::date), ${sampai}::date, interval '1 month') AS d(bulan)
      LEFT JOIN mcu_registrations mr
        ON coalesce(mr.preferred_date, (mr.created_at AT TIME ZONE 'Asia/Jakarta')::date)
             >= d.bulan::date
       AND coalesce(mr.preferred_date, (mr.created_at AT TIME ZONE 'Asia/Jakarta')::date)
             >= ${dari}::date
       AND coalesce(mr.preferred_date, (mr.created_at AT TIME ZONE 'Asia/Jakarta')::date)
             < (d.bulan + interval '1 month')::date
       AND coalesce(mr.preferred_date, (mr.created_at AT TIME ZONE 'Asia/Jakarta')::date)
             <= ${sampai}::date
       AND mr.status <> ${"rejected"}::submission_status
      LEFT JOIN mcu_packages mp ON mp.id = mr.package_id
     GROUP BY d.bulan ORDER BY d.bulan
  `);
  const inap = await db.execute(sql`
    SELECT to_char(d.bulan, 'YYYY-MM') AS bulan,
           coalesce(sum(a.estimated_nights * CASE a.requested_class
                     WHEN 'intensive' THEN ${BIAYA_KELAS.intensive}::numeric
                     WHEN 'intermediate' THEN ${BIAYA_KELAS.intermediate}::numeric
                     WHEN 'regular' THEN ${BIAYA_KELAS.regular}::numeric
                     WHEN 'private' THEN ${BIAYA_KELAS.private}::numeric
                     ELSE ${BIAYA_KELAS.regular}::numeric END), 0) AS jumlah
      FROM generate_series(date_trunc('month', ${dari}::date), ${sampai}::date, interval '1 month') AS d(bulan)
      LEFT JOIN admissions a
        ON a.entry_date >= d.bulan::date
       AND a.entry_date >= ${dari}::date
       AND a.entry_date < (d.bulan + interval '1 month')::date
       AND a.entry_date <= ${sampai}::date
       AND a.status <> ${"cancelled"}::admission_status
     GROUP BY d.bulan ORDER BY d.bulan
  `);

  const nilaiMcu = new Map(deretBulan(mcu).map((b) => [b.bulan, b.total]));
  const nilaiInap = new Map(deretBulan(inap).map((b) => [b.bulan, b.total]));
  const bulan = [...new Set([...nilaiMcu.keys(), ...nilaiInap.keys()])].sort();

  const perBulan = bulan.map((b) => {
    const nilaiMcuBulan = nilaiMcu.get(b) ?? 0;
    const nilaiInapBulan = nilaiInap.get(b) ?? 0;
    return {
      bulan: b,
      label: labelBulan(b),
      mcu: nilaiMcuBulan,
      inap: nilaiInapBulan,
      total: nilaiMcuBulan + nilaiInapBulan,
    };
  });
  const totalMcu = perBulan.reduce((jumlah, b) => jumlah + b.mcu, 0);
  const totalInap = perBulan.reduce((jumlah, b) => jumlah + b.inap, 0);

  return { dari, sampai, perBulan, totalMcu, totalInap, total: totalMcu + totalInap };
}

/**
 * Ulasan survei enam bulan terakhir.
 *
 * `feedbacks` tidak punya skor, jadi yang dihitung sebagai ulasan negatif dan
 * positif adalah `survey_responses.overall_score`: 1–2 negatif, 3 netral,
 * 4–5 positif. Semua baris diambil sekali lalu dikelompokkan di sini supaya
 * jumlah ringkasan tidak bisa berbeda dari daftar komentar yang ditampilkan.
 */
export async function ringkasanUlasan(
  db: Db,
  dari: string,
  sampai: string,
): Promise<RingkasanUlasan> {
  const rows = await db.execute(sql`
    SELECT s.ticket_code AS kode,
           to_char((s.created_at AT TIME ZONE 'Asia/Jakarta')::date, 'YYYY-MM-DD') AS tanggal,
           coalesce(s.service_unit, 'Tidak diisi') AS unit,
           s.overall_score::int AS skor,
           coalesce(s.comment, '') AS komentar
      FROM survey_responses s
     WHERE (s.created_at AT TIME ZONE 'Asia/Jakarta')::date
           BETWEEN ${dari}::date AND ${sampai}::date
     ORDER BY s.created_at DESC
  `);

  const daftar: BarisUlasan[] = rows
    .map((r) => {
      const baris = r as BarisMentah;
      return {
        kode: String(baris.kode ?? ""),
        tanggal: String(baris.tanggal ?? ""),
        unit: String(baris.unit ?? ""),
        skor: angka(baris.skor),
        komentar: String(baris.komentar ?? ""),
      };
    })
    // Urutan di SQL sudah DESC, tapi diurutkan lagi di sini supaya daftar tidak
    // berubah kalau suatu hari kuerinya ditulis ulang tanpa ORDER BY.
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal));

  const grup = new Map<string, { negatif: number; netral: number; positif: number }>();
  for (const b of daftar) {
    const bulan = b.tanggal.slice(0, 7);
    const isi = grup.get(bulan) ?? { negatif: 0, netral: 0, positif: 0 };
    if (b.skor <= 2) isi.negatif += 1;
    else if (b.skor === 3) isi.netral += 1;
    else isi.positif += 1;
    grup.set(bulan, isi);
  }
  // Bulan tanpa respons tetap tampil dengan nol, seperti dua laporan bulanan
  // lainnya. Tanpa ini, pembaca tidak bisa membedakan "tidak ada survei" dari
  // "bulan itu memang tidak dicatat".
  const perBulan: RingkasanUlasan["perBulan"] = [];
  const akhir = new Date(`${sampai.slice(0, 7)}-01T00:00:00Z`);
  for (
    const bulan = new Date(`${dari.slice(0, 7)}-01T00:00:00Z`);
    bulan <= akhir;
    bulan.setUTCMonth(bulan.getUTCMonth() + 1)
  ) {
    const kunci = bulan.toISOString().slice(0, 7);
    perBulan.push({
      bulan: kunci,
      label: labelBulan(kunci),
      ...(grup.get(kunci) ?? { negatif: 0, netral: 0, positif: 0 }),
    });
  }

  return {
    dari,
    sampai,
    total: daftar.length,
    negatif: daftar.filter((b) => b.skor <= 2).length,
    netral: daftar.filter((b) => b.skor === 3).length,
    positif: daftar.filter((b) => b.skor >= 4).length,
    perBulan,
    daftarNegatif: daftar.filter((b) => b.skor <= 2),
    daftarPositif: daftar.filter((b) => b.skor >= 4),
  };
}

/** Bentuk rupiah untuk angka estimasi, tanpa simbol mata uang asing. */
export function rupiah(nilai: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(nilai);
}
