import type { Metadata } from "next";
import { redirect } from "next/navigation";
import LaporanKerangka from "@/components/admin/LaporanKerangka";
import LaporanRentang from "@/components/admin/LaporanRentang";
import LaporanRingkas from "@/components/admin/LaporanRingkas";
import LaporanTabel from "@/components/admin/LaporanTabel";
import { canEditContent, readSession } from "@/server/auth/session";
import { dbOrNull } from "@/server/db/client";
import { riwayatBpjs } from "@/server/admin/laporan";
import { rentangDariParams } from "@/lib/laporan-tanggal";

export const metadata: Metadata = {
  title: "Riwayat Pasien BPJS",
  description: "Pendaftaran rawat jalan dan rawat inap dengan pembayaran BPJS.",
};

const KETERANGAN =
  "Riwayat pendaftaran berbayar BPJS. NIK tidak dipakai untuk membedakan orang karena nilainya selalu 16 angka nol; jumlah nama dihitung dari nama yang tertulis, bukan dari identitas terverifikasi.";

const LABEL_STATUS: Record<string, string> = {
  pending: "Menunggu",
  confirmed: "Diterima",
  cancelled: "Dibatalkan",
  no_show: "Tidak hadir",
};

/** Kelas rawat inap menyimpan enum Inggris; Status sudah diterjemahkan. */
const LABEL_KELAS: Record<string, string> = {
  intensive: "Intensif",
  intermediate: "Menengah",
  regular: "Reguler",
  private: "Pribadi",
};

export default async function LaporanBpjsPage({
  searchParams,
}: {
  searchParams: Promise<{ dari?: string; sampai?: string }>;
}) {
  const claims = await readSession();
  if (claims === null) redirect("/admin/login");
  if (!canEditContent(claims.role)) redirect("/admin");

  const rentang = rentangDariParams(await searchParams, 12);
  const db = dbOrNull();
  if (db === null) {
    return (
      <LaporanKerangka judul="Riwayat Pasien BPJS" keterangan={KETERANGAN}>
        <div className="admin-alert admin-alert-info" role="status">
          Riwayat membutuhkan database. Server sedang berjalan dalam mode baca-saja.
        </div>
      </LaporanKerangka>
    );
  }

  let hasil: Awaited<ReturnType<typeof riwayatBpjs>>;
  try {
    hasil = await riwayatBpjs(db, rentang.dari, rentang.sampai);
  } catch {
    return (
      <LaporanKerangka judul="Riwayat Pasien BPJS" keterangan={KETERANGAN}>
        <div className="admin-alert admin-alert-gagal" role="alert">
          Riwayat BPJS gagal dimuat. Periksa koneksi database lalu muat ulang halaman.
        </div>
      </LaporanKerangka>
    );
  }

  const jalan = hasil.daftar.filter((b) => b.jenis === "Rawat jalan").length;
  const inap = hasil.daftar.length - jalan;

  return (
    <LaporanKerangka judul="Riwayat Pasien BPJS" keterangan={KETERANGAN}>
      <LaporanRentang action="/admin/laporan/bpjs" dari={rentang.dari} sampai={rentang.sampai} />

      <LaporanRingkas
        item={[
          { label: "Pendaftaran BPJS", nilai: String(hasil.total) },
          { label: "Nama berbeda", nilai: String(hasil.namaBerbeda) },
          { label: "Rawat jalan", nilai: String(jalan) },
          { label: "Rawat inap", nilai: String(inap) },
        ]}
      />

      <LaporanTabel
        caption="Riwayat pendaftaran BPJS"
        kolom={[
          { judul: "Jenis", kunci: "jenis" },
          { judul: "Kode tiket", kunci: "kode" },
          { judul: "Pasien", kunci: "pasien" },
          { judul: "Tanggal", kunci: "tanggal" },
          { judul: "Unit", kunci: "unit" },
          { judul: "Status", kunci: "status" },
        ]}
        baris={hasil.daftar.map((b) => ({
          ...b,
          unit: LABEL_KELAS[b.unit] ?? b.unit,
          status: LABEL_STATUS[b.status] ?? b.status,
        }))}
        kosong="Tidak ada pendaftaran BPJS pada jendela ini."
      />
    </LaporanKerangka>
  );
}
