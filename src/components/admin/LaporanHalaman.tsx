import { redirect } from "next/navigation";
import type { Db } from "@/server/db/client";
import { dbOrNull } from "@/server/db/client";
import { canEditContent, readSession } from "@/server/auth/session";
import { rentangDariParams } from "@/lib/laporan-tanggal";
import LaporanKerangka from "@/components/admin/LaporanKerangka";
import LaporanRentang from "@/components/admin/LaporanRentang";

type ParamsLaporan = { dari?: string; sampai?: string };

/**
 * Kerangka bersama untuk kelima halaman laporan.
 *
 * Sebelumnya tiap halaman mengulang enam impor, pemeriksaan sesi, cabang
 * database kosong, cabang galat, dan pemanggilan `rentangDariParams`. Salinan
 * itu mudah melenceng: satu halaman bisa lupa membatasi peran atau memberi
 * pesan yang berbeda untuk keadaan yang sama.
 *
 * Komponen ini mengambil alur itu sekali. Halaman hanya menyediakan judul,
 * jendela bawaan, fungsi baca data, dan isi yang spesifik untuk laporannya.
 */
export default async function LaporanHalaman<T>({
  judul,
  keterangan,
  action,
  bulanDefault,
  pesanTidakAda,
  pesanGagal,
  searchParams,
  muat,
  children,
}: {
  judul: string;
  keterangan: string;
  action: string;
  bulanDefault: number;
  pesanTidakAda: string;
  pesanGagal: string;
  searchParams: Promise<ParamsLaporan>;
  muat: (db: Db, dari: string, sampai: string) => Promise<T>;
  children: (hasil: T, rentang: { dari: string; sampai: string }) => React.ReactNode;
}) {
  const claims = await readSession();
  if (claims === null) redirect("/admin/login");
  if (!canEditContent(claims.role)) redirect("/admin");

  const rentang = rentangDariParams(await searchParams, bulanDefault);
  const db = dbOrNull();

  if (db === null) {
    return (
      <LaporanKerangka judul={judul} keterangan={keterangan}>
        <div className="admin-alert admin-alert-info" role="status">
          {pesanTidakAda}
        </div>
      </LaporanKerangka>
    );
  }

  let hasil: T;
  try {
    hasil = await muat(db, rentang.dari, rentang.sampai);
  } catch {
    return (
      <LaporanKerangka judul={judul} keterangan={keterangan}>
        <div className="admin-alert admin-alert-gagal" role="alert">
          {pesanGagal}
        </div>
      </LaporanKerangka>
    );
  }

  return (
    <LaporanKerangka judul={judul} keterangan={keterangan}>
      <LaporanRentang action={action} dari={rentang.dari} sampai={rentang.sampai} />
      {children(hasil, rentang)}
    </LaporanKerangka>
  );
}
