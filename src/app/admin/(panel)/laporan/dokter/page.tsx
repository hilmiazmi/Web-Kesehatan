import type { Metadata } from "next";
import { redirect } from "next/navigation";
import LaporanKerangka from "@/components/admin/LaporanKerangka";
import LaporanRentang from "@/components/admin/LaporanRentang";
import LaporanRingkas from "@/components/admin/LaporanRingkas";
import LaporanTabel from "@/components/admin/LaporanTabel";
import { canEditContent, readSession } from "@/server/auth/session";
import { dbOrNull } from "@/server/db/client";
import { dokterTerbanyak } from "@/server/admin/laporan";
import { rentangDariParams } from "@/lib/laporan-tanggal";

export const metadata: Metadata = {
  title: "Dokter Spesialis dengan Pasien Terbanyak",
  description: "Peringkat dokter dan spesialisasi berdasarkan jumlah pendaftaran.",
};

const KETERANGAN =
  "Peringkat dihitung dari jumlah pendaftaran pada jendela ini, bukan dari jumlah pasien unik. Dokter tanpa pendaftaran tidak muncul; yang ditampilkan paling banyak dua puluh dokter teratas.";

export default async function LaporanDokterPage({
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
      <LaporanKerangka judul="Dokter Spesialis dengan Pasien Terbanyak" keterangan={KETERANGAN}>
        <div className="admin-alert admin-alert-info" role="status">
          Peringkat membutuhkan database. Server sedang berjalan dalam mode baca-saja.
        </div>
      </LaporanKerangka>
    );
  }

  let hasil: Awaited<ReturnType<typeof dokterTerbanyak>>;
  try {
    hasil = await dokterTerbanyak(db, rentang.dari, rentang.sampai);
  } catch {
    return (
      <LaporanKerangka judul="Dokter Spesialis dengan Pasien Terbanyak" keterangan={KETERANGAN}>
        <div className="admin-alert admin-alert-gagal" role="alert">
          Peringkat gagal dimuat. Periksa koneksi database lalu muat ulang halaman.
        </div>
      </LaporanKerangka>
    );
  }

  const seluruhPendaftaran = hasil.perSpesialisasi.reduce((jumlah, s) => jumlah + s.total, 0);

  return (
    <LaporanKerangka judul="Dokter Spesialis dengan Pasien Terbanyak" keterangan={KETERANGAN}>
      <LaporanRentang action="/admin/laporan/dokter" dari={rentang.dari} sampai={rentang.sampai} />

      <LaporanRingkas
        item={[
          { label: "Dokter dalam peringkat", nilai: String(hasil.daftar.length) },
          { label: "Spesialisasi tercatat", nilai: String(hasil.perSpesialisasi.length) },
          { label: "Seluruh pendaftaran", nilai: String(seluruhPendaftaran) },
          {
            label: "Terbanyak",
            nilai: hasil.daftar[0]?.dokter ?? "—",
          },
        ]}
      />

      <h2 className="laporan-judul-bagian">Dokter dengan pendaftaran terbanyak</h2>
      <LaporanTabel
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

      <h2 className="laporan-judul-bagian">Spesialisasi dengan pendaftaran terbanyak</h2>
      <LaporanTabel
        caption="Spesialisasi berdasarkan pendaftaran"
        kolom={[
          { judul: "Spesialisasi", kunci: "label" },
          { judul: "Pendaftaran", kunci: "total", angka: true },
        ]}
        baris={hasil.perSpesialisasi}
        kosong="Belum ada pendaftaran pada jendela ini."
      />
    </LaporanKerangka>
  );
}
