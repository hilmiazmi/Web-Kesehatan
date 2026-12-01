import type { Metadata } from "next";
import LaporanBagian from "@/components/admin/LaporanBagian";
import LaporanGrafik from "@/components/admin/LaporanGrafik";
import LaporanHalaman from "@/components/admin/LaporanHalaman";
import LaporanRingkas from "@/components/admin/LaporanRingkas";
import { estimasiPendapatan, rupiah } from "@/server/admin/laporan";

export const metadata: Metadata = {
  title: "Estimasi Pendapatan Dua Tahun",
  description: "Estimasi pendapatan dari paket MCU dan rawat inap.",
};

const JUDUL = "Estimasi Pendapatan Dua Tahun";
const KETERANGAN =
  "Ini estimasi, bukan tagihan. Tidak ada tabel tagihan atau status pembayaran di sistem: angkanya dihitung dari harga paket MCU dikali jumlah peserta, plus perkiraan lama inap dikali tarif kelas. Pengajuan MCU yang ditolak dan permintaan inap yang dibatalkan tidak dihitung. Pendaftaran MCU tanpa tanggal pilihan memakai tanggal pengiriman formulir.";

export default function LaporanPendapatanPage({
  searchParams,
}: {
  searchParams: Promise<{ dari?: string; sampai?: string }>;
}) {
  return (
    <LaporanHalaman
      judul={JUDUL}
      keterangan={KETERANGAN}
      action="/admin/laporan/pendapatan"
      bulanDefault={24}
      pesanTidakAda="Laporan membutuhkan database. Server sedang berjalan dalam mode baca-saja."
      pesanGagal="Estimasi gagal dimuat. Periksa koneksi database lalu muat ulang halaman."
      searchParams={searchParams}
      muat={estimasiPendapatan}
    >
      {(hasil) => (
        <>
          <LaporanRingkas
            item={[
              { label: "Total estimasi", nilai: rupiah(hasil.total) },
              { label: "Paket MCU", nilai: rupiah(hasil.totalMcu) },
              { label: "Rawat inap", nilai: rupiah(hasil.totalInap) },
              { label: "Bulan tercatat", nilai: String(hasil.perBulan.length) },
            ]}
          />

          <LaporanGrafik
            data={hasil.perBulan.map((b) => ({ date: b.bulan, total: b.total }))}
            label="estimasi pendapatan per bulan"
          />

          <LaporanBagian
            judul="Estimasi per bulan"
            caption="Estimasi pendapatan per bulan"
            kolom={[
              { judul: "Bulan", kunci: "label" },
              { judul: "Paket MCU", kunci: "mcu", angka: true },
              { judul: "Rawat inap", kunci: "inap", angka: true },
              { judul: "Estimasi", kunci: "total", angka: true },
            ]}
            baris={hasil.perBulan.map((b) => ({
              ...b,
              mcu: rupiah(b.mcu),
              inap: rupiah(b.inap),
              total: rupiah(b.total),
            }))}
            kosong="Tidak ada pendaftaran yang bisa diestimasi pada jendela ini."
          />
        </>
      )}
    </LaporanHalaman>
  );
}
