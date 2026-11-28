import MuatUlang from "@/components/admin/MuatUlang";

/**
 * Kepala bersama untuk lima halaman laporan.
 *
 * Keterangan ditaruh di sini, bukan disembunyikan di komponen tabel, karena
 * pembaca perlu tahu batas datanya sebelum melihat angka. Laporan ini tidak
 * menghitung pasien unik atau tagihan riil, jadi keterangannya bagian dari
 * laporan, bukan catatan kaki yang mudah dilewati.
 */
export default function LaporanKerangka({
  judul,
  keterangan,
  children,
}: {
  judul: string;
  keterangan: string;
  children: React.ReactNode;
}) {
  return (
    <div className="laporan-halaman">
      <div className="admin-kepala">
        <h1 className="mb-0">{judul}</h1>
        <MuatUlang />
      </div>
      <p className="laporan-catatan">{keterangan}</p>
      {children}
    </div>
  );
}
