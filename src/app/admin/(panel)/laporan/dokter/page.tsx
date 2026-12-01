import type { Metadata } from "next";
import LaporanBagian from "@/components/admin/LaporanBagian";
import LaporanHalaman from "@/components/admin/LaporanHalaman";
import LaporanRingkas from "@/components/admin/LaporanRingkas";
import { dokterTerbanyak } from "@/server/admin/laporan";

export const metadata: Metadata = {
  title: "Dokter Spesialis dengan Pasien Terbanyak",
  description: "Peringkat dokter dan spesialisasi berdasarkan jumlah pendaftaran.",
};

const JUDUL = "Dokter Spesialis dengan Pasien Terbanyak";
const KETERANGAN =
  "Peringkat dihitung dari jumlah pendaftaran pada jendela ini, bukan dari jumlah pasien unik. Dokter tanpa pendaftaran tidak muncul; yang ditampilkan paling banyak dua puluh dokter teratas.";

export default function LaporanDokterPage({
  searchParams,
}: {
  searchParams: Promise<{ dari?: string; sampai?: string }>;
}) {
  return (
    <LaporanHalaman
      judul={JUDUL}
      keterangan={KETERANGAN}
      action="/admin/laporan/dokter"
      bulanDefault={12}
      pesanTidakAda="Peringkat membutuhkan database. Server sedang berjalan dalam mode baca-saja."
      pesanGagal="Peringkat gagal dimuat. Periksa koneksi database lalu muat ulang halaman."
      searchParams={searchParams}
      muat={dokterTerbanyak}
    >
      {(hasil) => {
        const seluruhPendaftaran = hasil.perSpesialisasi.reduce(
          (jumlah, s) => jumlah + s.total,
          0,
        );

        return (
          <>
            <LaporanRingkas
              item={[
                { label: "Dokter dalam peringkat", nilai: String(hasil.daftar.length) },
                { label: "Spesialisasi tercatat", nilai: String(hasil.perSpesialisasi.length) },
                { label: "Seluruh pendaftaran", nilai: String(seluruhPendaftaran) },
                { label: "Terbanyak", nilai: hasil.daftar[0]?.dokter ?? "—" },
              ]}
            />

            <LaporanBagian
              judul="Dokter dengan pendaftaran terbanyak"
              caption="Peringkat dokter berdasarkan pendaftaran"
              kolom={[
                { judul: "Peringkat", kunci: "peringkat", angka: true },
                { judul: "Dokter", kunci: "dokter" },
                { judul: "Spesialisasi", kunci: "spesialisasi" },
                { judul: "Pendaftaran", kunci: "total", angka: true },
              ]}
              baris={hasil.daftar.map((d, indeks) => ({ ...d, peringkat: indeks + 1 }))}
              kosong="Belum ada pendaftaran yang bisa diperingkat pada jendela ini."
            />

            <LaporanBagian
              judul="Spesialisasi dengan pendaftaran terbanyak"
              caption="Spesialisasi berdasarkan pendaftaran"
              kolom={[
                { judul: "Spesialisasi", kunci: "label" },
                { judul: "Pendaftaran", kunci: "total", angka: true },
              ]}
              baris={hasil.perSpesialisasi}
              kosong="Belum ada pendaftaran pada jendela ini."
            />
          </>
        );
      }}
    </LaporanHalaman>
  );
}
