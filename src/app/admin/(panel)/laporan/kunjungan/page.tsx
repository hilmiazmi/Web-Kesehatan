import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Sparkline from "@/components/admin/Sparkline";
import LaporanKerangka from "@/components/admin/LaporanKerangka";
import LaporanRentang from "@/components/admin/LaporanRentang";
import LaporanRingkas from "@/components/admin/LaporanRingkas";
import LaporanTabel from "@/components/admin/LaporanTabel";
import { canEditContent, readSession } from "@/server/auth/session";
import { dbOrNull } from "@/server/db/client";
import { rekapKunjunganSetahun } from "@/server/admin/laporan";
import { rentangDariParams } from "@/lib/laporan-tanggal";

export const metadata: Metadata = {
  title: "Rekap Kunjungan Pasien Setahun",
  description: "Ringkasan pendaftaran pasien dua belas bulan terakhir.",
};

const KETERANGAN =
  "Dihitung dari pendaftaran rawat jalan, bukan jumlah pasien unik. NIK di database sengaja disimulasikan sebagai 16 angka nol, jadi satu orang yang mendaftar dua kali terbaca sebagai dua kunjungan.";

/** Halaman rekap dua belas bulan, dibaca langsung di server seperti dasbor. */
export default async function LaporanKunjunganPage({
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
      <LaporanKerangka judul="Rekap Kunjungan Pasien Setahun" keterangan={KETERANGAN}>
        <div className="admin-alert admin-alert-info" role="status">
          Laporan membutuhkan database. Server sedang berjalan dalam mode baca-saja.
        </div>
      </LaporanKerangka>
    );
  }

  let hasil: Awaited<ReturnType<typeof rekapKunjunganSetahun>>;
  try {
    hasil = await rekapKunjunganSetahun(db, rentang.dari, rentang.sampai);
  } catch {
    return (
      <LaporanKerangka judul="Rekap Kunjungan Pasien Setahun" keterangan={KETERANGAN}>
        <div className="admin-alert admin-alert-gagal" role="alert">
          Rekap gagal dimuat. Periksa koneksi database lalu muat ulang halaman.
        </div>
      </LaporanKerangka>
    );
  }

  const tertinggi = hasil.perBulan.reduce(
    (terbaik, b) => (b.total > terbaik.total ? b : terbaik),
    { bulan: "", label: "—", total: -1 },
  );
  const rataRata = hasil.perBulan.length > 0 ? Math.round(hasil.total / hasil.perBulan.length) : 0;

  return (
    <LaporanKerangka judul="Rekap Kunjungan Pasien Setahun" keterangan={KETERANGAN}>
      <LaporanRentang action="/admin/laporan/kunjungan" dari={rentang.dari} sampai={rentang.sampai} />

      <LaporanRingkas
        item={[
          { label: "Total kunjungan", nilai: String(hasil.total) },
          { label: "Rata-rata per bulan", nilai: String(rataRata) },
          { label: "Bulan terbanyak", nilai: tertinggi.total < 0 ? "—" : tertinggi.label },
          {
            label: "Kunjungan pada bulan itu",
            nilai: tertinggi.total < 0 ? "—" : String(tertinggi.total),
          },
        ]}
      />

      {hasil.perBulan.length >= 2 ? (
        <div className="laporan-tunggal">
          <Sparkline
            data={hasil.perBulan.map((b) => ({ date: b.bulan, total: b.total }))}
            label="kunjungan pasien per bulan"
          />
        </div>
      ) : (
        <p className="laporan-catatan">Grafik memerlukan minimal dua bulan data.</p>
      )}

      <h2 className="laporan-judul-bagian">Kunjungan per bulan</h2>
      <LaporanTabel
        caption="Kunjungan per bulan"
        kolom={[
          { judul: "Bulan", kunci: "label" },
          { judul: "Kunjungan", kunci: "total", angka: true },
        ]}
        baris={hasil.perBulan}
        kosong="Tidak ada pendaftaran pada jendela ini."
      />

      <h2 className="laporan-judul-bagian">Berdasarkan status pendaftaran</h2>
      <LaporanTabel
        caption="Kunjungan berdasarkan status pendaftaran"
        kolom={[
          { judul: "Status", kunci: "label" },
          { judul: "Jumlah", kunci: "total", angka: true },
        ]}
        baris={hasil.perStatus}
        kosong="Belum ada pendaftaran pada jendela ini."
      />

      <h2 className="laporan-judul-bagian">Berdasarkan poliklinik</h2>
      <LaporanTabel
        caption="Kunjungan berdasarkan poliklinik"
        kolom={[
          { judul: "Poliklinik", kunci: "label" },
          { judul: "Jumlah", kunci: "total", angka: true },
        ]}
        baris={hasil.perPoliklinik}
        kosong="Belum ada pendaftaran pada jendela ini."
      />
    </LaporanKerangka>
  );
}
