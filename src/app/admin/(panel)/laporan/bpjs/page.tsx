import type { Metadata } from "next";
import LaporanBagian from "@/components/admin/LaporanBagian";
import LaporanHalaman from "@/components/admin/LaporanHalaman";
import LaporanRingkas from "@/components/admin/LaporanRingkas";
import { riwayatBpjs } from "@/server/admin/laporan";

export const metadata: Metadata = {
  title: "Riwayat Pasien BPJS",
  description: "Pendaftaran rawat jalan dan rawat inap dengan pembayaran BPJS.",
};

const JUDUL = "Riwayat Pasien BPJS";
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

export default function LaporanBpjsPage({
  searchParams,
}: {
  searchParams: Promise<{ dari?: string; sampai?: string }>;
}) {
  return (
    <LaporanHalaman
      judul={JUDUL}
      keterangan={KETERANGAN}
      action="/admin/laporan/bpjs"
      bulanDefault={12}
      pesanTidakAda="Riwayat membutuhkan database. Server sedang berjalan dalam mode baca-saja."
      pesanGagal="Riwayat BPJS gagal dimuat. Periksa koneksi database lalu muat ulang halaman."
      searchParams={searchParams}
      muat={riwayatBpjs}
    >
      {(hasil) => {
        const jalan = hasil.daftar.filter((b) => b.jenis === "Rawat jalan").length;
        const inap = hasil.daftar.length - jalan;

        return (
          <>
            <LaporanRingkas
              item={[
                { label: "Pendaftaran BPJS", nilai: String(hasil.total) },
                { label: "Nama berbeda", nilai: String(hasil.namaBerbeda) },
                { label: "Rawat jalan", nilai: String(jalan) },
                { label: "Rawat inap", nilai: String(inap) },
              ]}
            />

            <LaporanBagian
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
          </>
        );
      }}
    </LaporanHalaman>
  );
}
