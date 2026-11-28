import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Sparkline from "@/components/admin/Sparkline";
import LaporanKerangka from "@/components/admin/LaporanKerangka";
import LaporanRentang from "@/components/admin/LaporanRentang";
import LaporanRingkas from "@/components/admin/LaporanRingkas";
import LaporanTabel from "@/components/admin/LaporanTabel";
import { canEditContent, readSession } from "@/server/auth/session";
import { dbOrNull } from "@/server/db/client";
import { estimasiPendapatan, rupiah } from "@/server/admin/laporan";
import { rentangDariParams } from "@/lib/laporan-tanggal";

export const metadata: Metadata = {
  title: "Estimasi Pendapatan Dua Tahun",
  description: "Estimasi pendapatan dari paket MCU dan rawat inap.",
};

const KETERANGAN =
  "Ini estimasi, bukan tagihan. Tidak ada tabel tagihan atau status pembayaran di sistem: angkanya dihitung dari harga paket MCU dikali jumlah peserta, plus perkiraan lama inap dikali tarif kelas. Pengajuan MCU yang ditolak dan permintaan inap yang dibatalkan tidak dihitung. Pendaftaran MCU tanpa tanggal pilihan memakai tanggal pengiriman formulir.";

export default async function LaporanPendapatanPage({
  searchParams,
}: {
  searchParams: Promise<{ dari?: string; sampai?: string }>;
}) {
  const claims = await readSession();
  if (claims === null) redirect("/admin/login");
  if (!canEditContent(claims.role)) redirect("/admin");

  const rentang = rentangDariParams(await searchParams, 24);
  const db = dbOrNull();
  if (db === null) {
    return (
      <LaporanKerangka judul="Estimasi Pendapatan Dua Tahun" keterangan={KETERANGAN}>
        <div className="admin-alert admin-alert-info" role="status">
          Laporan membutuhkan database. Server sedang berjalan dalam mode baca-saja.
        </div>
      </LaporanKerangka>
    );
  }

  let hasil: Awaited<ReturnType<typeof estimasiPendapatan>>;
  try {
    hasil = await estimasiPendapatan(db, rentang.dari, rentang.sampai);
  } catch {
    return (
      <LaporanKerangka judul="Estimasi Pendapatan Dua Tahun" keterangan={KETERANGAN}>
        <div className="admin-alert admin-alert-gagal" role="alert">
          Estimasi gagal dimuat. Periksa koneksi database lalu muat ulang halaman.
        </div>
      </LaporanKerangka>
    );
  }

  return (
    <LaporanKerangka judul="Estimasi Pendapatan Dua Tahun" keterangan={KETERANGAN}>
      <LaporanRentang action="/admin/laporan/pendapatan" dari={rentang.dari} sampai={rentang.sampai} />

      <LaporanRingkas
        item={[
          { label: "Total estimasi", nilai: rupiah(hasil.total) },
          { label: "Paket MCU", nilai: rupiah(hasil.totalMcu) },
          { label: "Rawat inap", nilai: rupiah(hasil.totalInap) },
          { label: "Bulan tercatat", nilai: String(hasil.perBulan.length) },
        ]}
      />

      {hasil.perBulan.length >= 2 ? (
        <div className="laporan-tunggal">
          <Sparkline
            data={hasil.perBulan.map((b) => ({ date: b.bulan, total: b.total }))}
            label="estimasi pendapatan per bulan"
          />
        </div>
      ) : (
        <p className="laporan-catatan">Grafik memerlukan minimal dua bulan data.</p>
      )}

      <h2 className="laporan-judul-bagian">Estimasi per bulan</h2>
      <LaporanTabel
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
    </LaporanKerangka>
  );
}
