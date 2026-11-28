import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Sparkline from "@/components/admin/Sparkline";
import LaporanKerangka from "@/components/admin/LaporanKerangka";
import LaporanRentang from "@/components/admin/LaporanRentang";
import LaporanRingkas from "@/components/admin/LaporanRingkas";
import LaporanTabel from "@/components/admin/LaporanTabel";
import { canEditContent, readSession } from "@/server/auth/session";
import { dbOrNull } from "@/server/db/client";
import { ringkasanUlasan } from "@/server/admin/laporan";
import { rentangDariParams } from "@/lib/laporan-tanggal";

export const metadata: Metadata = {
  title: "Ulasan Positif dan Negatif Enam Bulan",
  description: "Ringkasan dan komentar survei pasien enam bulan terakhir.",
};

const KETERANGAN =
  "Ulasan diambil dari skor survei pasien: 1–2 negatif, 3 netral, 4–5 positif. Formulir kritik-saran tidak punya skor, jadi tidak ikut dihitung. Komentar ditampilkan apa adanya tanpa diedit.";

export default async function LaporanUlasanPage({
  searchParams,
}: {
  searchParams: Promise<{ dari?: string; sampai?: string }>;
}) {
  const claims = await readSession();
  if (claims === null) redirect("/admin/login");
  if (!canEditContent(claims.role)) redirect("/admin");

  const rentang = rentangDariParams(await searchParams, 6);
  const db = dbOrNull();
  if (db === null) {
    return (
      <LaporanKerangka judul="Ulasan Positif dan Negatif Enam Bulan" keterangan={KETERANGAN}>
        <div className="admin-alert admin-alert-info" role="status">
          Ulasan membutuhkan database. Server sedang berjalan dalam mode baca-saja.
        </div>
      </LaporanKerangka>
    );
  }

  let hasil: Awaited<ReturnType<typeof ringkasanUlasan>>;
  try {
    hasil = await ringkasanUlasan(db, rentang.dari, rentang.sampai);
  } catch {
    return (
      <LaporanKerangka judul="Ulasan Positif dan Negatif Enam Bulan" keterangan={KETERANGAN}>
        <div className="admin-alert admin-alert-gagal" role="alert">
          Ulasan gagal dimuat. Periksa koneksi database lalu muat ulang halaman.
        </div>
      </LaporanKerangka>
    );
  }

  const kolomUlasan = [
    { judul: "Tanggal", kunci: "tanggal" },
    { judul: "Unit", kunci: "unit" },
    { judul: "Skor", kunci: "skor", angka: true },
    { judul: "Komentar", kunci: "komentar" },
  ];

  return (
    <LaporanKerangka judul="Ulasan Positif dan Negatif Enam Bulan" keterangan={KETERANGAN}>
      <LaporanRentang action="/admin/laporan/ulasan" dari={rentang.dari} sampai={rentang.sampai} />

      <LaporanRingkas
        item={[
          { label: "Total respons", nilai: String(hasil.total) },
          { label: "Negatif", nilai: String(hasil.negatif) },
          { label: "Netral", nilai: String(hasil.netral) },
          { label: "Positif", nilai: String(hasil.positif) },
        ]}
      />

      <div className="laporan-tunggal">
        <Sparkline
          data={hasil.perBulan.map((b) => ({
            date: b.bulan,
            total: b.negatif + b.netral + b.positif,
          }))}
          label="jumlah respons survei per bulan"
        />
      </div>

      <h2 className="laporan-judul-bagian">Per bulan</h2>
      <LaporanTabel
        caption="Jumlah respons survei per bulan"
        kolom={[
          { judul: "Bulan", kunci: "label" },
          { judul: "Negatif", kunci: "negatif", angka: true },
          { judul: "Netral", kunci: "netral", angka: true },
          { judul: "Positif", kunci: "positif", angka: true },
          { judul: "Total", kunci: "total", angka: true },
        ]}
        baris={hasil.perBulan.map((b) => ({
          ...b,
          total: b.negatif + b.netral + b.positif,
        }))}
        kosong="Belum ada respons survei pada jendela ini."
      />

      <h2 className="laporan-judul-bagian">Ulasan negatif</h2>
      <LaporanTabel
        caption="Daftar ulasan negatif"
        kolom={kolomUlasan}
        baris={hasil.daftarNegatif}
        kosong="Tidak ada ulasan negatif pada jendela ini."
      />

      <h2 className="laporan-judul-bagian">Ulasan positif</h2>
      <LaporanTabel
        caption="Daftar ulasan positif"
        kolom={kolomUlasan}
        baris={hasil.daftarPositif}
        kosong="Tidak ada ulasan positif pada jendela ini."
      />
    </LaporanKerangka>
  );
}
