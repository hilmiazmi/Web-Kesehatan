import type { Metadata } from "next";
import LaporanBagian from "@/components/admin/LaporanBagian";
import LaporanGrafik from "@/components/admin/LaporanGrafik";
import LaporanHalaman from "@/components/admin/LaporanHalaman";
import LaporanRingkas from "@/components/admin/LaporanRingkas";
import { rekapKunjunganSetahun } from "@/server/admin/laporan";

export const metadata: Metadata = {
  title: "Rekap Kunjungan Pasien Setahun",
  description: "Ringkasan pendaftaran pasien dua belas bulan terakhir.",
};

const JUDUL = "Rekap Kunjungan Pasien Setahun";
const KETERANGAN =
  "Dihitung dari pendaftaran rawat jalan, bukan jumlah pasien unik. NIK di database sengaja disimulasikan sebagai 16 angka nol, jadi satu orang yang mendaftar dua kali terbaca sebagai dua kunjungan.";

/** Halaman rekap dua belas bulan, dibaca langsung di server seperti dasbor. */
export default function LaporanKunjunganPage({
  searchParams,
}: {
  searchParams: Promise<{ dari?: string; sampai?: string }>;
}) {
  return (
    <LaporanHalaman
      judul={JUDUL}
      keterangan={KETERANGAN}
      action="/admin/laporan/kunjungan"
      bulanDefault={12}
      pesanTidakAda="Laporan membutuhkan database. Server sedang berjalan dalam mode baca-saja."
      pesanGagal="Rekap gagal dimuat. Periksa koneksi database lalu muat ulang halaman."
      searchParams={searchParams}
      muat={rekapKunjunganSetahun}
    >
      {(hasil) => {
        const tertinggi = hasil.perBulan.reduce(
          (terbaik, b) => (b.total > terbaik.total ? b : terbaik),
          { bulan: "", label: "—", total: -1 },
        );
        const rataRata =
          hasil.perBulan.length > 0 ? Math.round(hasil.total / hasil.perBulan.length) : 0;

        return (
          <>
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

            <LaporanGrafik
              data={hasil.perBulan.map((b) => ({ date: b.bulan, total: b.total }))}
              label="kunjungan pasien per bulan"
            />

            <LaporanBagian
              judul="Kunjungan per bulan"
              caption="Kunjungan per bulan"
              kolom={[
                { judul: "Bulan", kunci: "label" },
                { judul: "Kunjungan", kunci: "total", angka: true },
              ]}
              baris={hasil.perBulan}
              kosong="Tidak ada pendaftaran pada jendela ini."
            />

            <LaporanBagian
              judul="Berdasarkan status pendaftaran"
              caption="Kunjungan berdasarkan status pendaftaran"
              kolom={[
                { judul: "Status", kunci: "label" },
                { judul: "Jumlah", kunci: "total", angka: true },
              ]}
              baris={hasil.perStatus}
              kosong="Belum ada pendaftaran pada jendela ini."
            />

            <LaporanBagian
              judul="Berdasarkan poliklinik"
              caption="Kunjungan berdasarkan poliklinik"
              kolom={[
                { judul: "Poliklinik", kunci: "label" },
                { judul: "Jumlah", kunci: "total", angka: true },
              ]}
              baris={hasil.perPoliklinik}
              kosong="Belum ada pendaftaran pada jendela ini."
            />
          </>
        );
      }}
    </LaporanHalaman>
  );
}
