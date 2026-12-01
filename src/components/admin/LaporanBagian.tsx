import LaporanTabel from "@/components/admin/LaporanTabel";

type Kolom = { judul: string; kunci: string; angka?: boolean };

/**
 * Satu bagian tabel pada halaman laporan: judul dan tabelnya berpasangan.
 *
 * Menggabungkan keduanya mencegah keadaan di mana sebuah tabel tampil tanpa judul
 * atau judul yang tidak menggambarkan isinya — dua hal yang mudah terjadi
 * ketika pasangan itu ditulis ulang di lima halaman.
 */
export default function LaporanBagian({
  judul,
  caption,
  kolom,
  baris,
  kosong,
}: {
  judul?: string;
  caption: string;
  kolom: readonly Kolom[];
  baris: readonly Record<string, string | number>[];
  kosong: string;
}) {
  return (
    <>
      {judul ? <h2 className="laporan-judul-bagian">{judul}</h2> : null}
      <LaporanTabel caption={caption} kolom={kolom} baris={baris} kosong={kosong} />
    </>
  );
}
