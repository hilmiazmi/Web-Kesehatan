import type { Metadata } from "next";
import LaporanBagian from "@/components/admin/LaporanBagian";
import LaporanGrafik from "@/components/admin/LaporanGrafik";
import LaporanHalaman from "@/components/admin/LaporanHalaman";
import LaporanRingkas from "@/components/admin/LaporanRingkas";
import { ringkasanUlasan } from "@/server/admin/laporan";

export const metadata: Metadata = {
  title: "Ulasan Positif dan Negatif Enam Bulan",
  description: "Ringkasan dan komentar survei pasien enam bulan terakhir.",
};

const JUDUL = "Ulasan Positif dan Negatif Enam Bulan";
const KETERANGAN =
  "Ulasan diambil dari skor survei pasien: 1–2 negatif, 3 netral, 4–5 positif. Formulir kritik-saran tidak punya skor, jadi tidak ikut dihitung. Komentar ditampilkan apa adanya tanpa diedit.";

const kolomUlasan = [
  { judul: "Tanggal", kunci: "tanggal" },
  { judul: "Unit", kunci: "unit" },
  { judul: "Skor", kunci: "skor", angka: true },
  { judul: "Komentar", kunci: "komentar" },
];

export default function LaporanUlasanPage({
  searchParams,
}: {
  searchParams: Promise<{ dari?: string; sampai?: string }>;
}) {
  return (
    <LaporanHalaman
      judul={JUDUL}
      keterangan={KETERANGAN}
      action="/admin/laporan/ulasan"
      bulanDefault={6}
      pesanTidakAda="Ulasan membutuhkan database. Server sedang berjalan dalam mode baca-saja."
      pesanGagal="Ulasan gagal dimuat. Periksa koneksi database lalu muat ulang halaman."
      searchParams={searchParams}
      muat={ringkasanUlasan}
    >
      {(hasil) => (
        <>
          <LaporanRingkas
            item={[
              { label: "Total respons", nilai: String(hasil.total) },
              { label: "Negatif", nilai: String(hasil.negatif) },
              { label: "Netral", nilai: String(hasil.netral) },
              { label: "Positif", nilai: String(hasil.positif) },
            ]}
          />

          <LaporanGrafik
            data={hasil.perBulan.map((b) => ({
              date: b.bulan,
              total: b.negatif + b.netral + b.positif,
            }))}
            label="jumlah respons survei per bulan"
          />

          <LaporanBagian
            judul="Per bulan"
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

          <LaporanBagian
            judul="Ulasan negatif"
            caption="Daftar ulasan negatif"
            kolom={kolomUlasan}
            baris={hasil.daftarNegatif}
            kosong="Tidak ada ulasan negatif pada jendela ini."
          />

          <LaporanBagian
            judul="Ulasan positif"
            caption="Daftar ulasan positif"
            kolom={kolomUlasan}
            baris={hasil.daftarPositif}
            kosong="Tidak ada ulasan positif pada jendela ini."
          />
        </>
      )}
    </LaporanHalaman>
  );
}
