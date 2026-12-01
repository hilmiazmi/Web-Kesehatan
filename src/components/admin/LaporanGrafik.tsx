import Sparkline, { type TitikSparkline } from "@/components/admin/Sparkline";

/**
 * Grafik kecil pada halaman laporan, lengkap dengan penjaganya.
 *
 * `Sparkline` mengembalikan `null` kalau titiknya kurang dari dua. Dulu tiga
 * halaman membungkusnya dengan `<div className="laporan-tunggal">` tanpa
 * penjaga, sehingga dua halaman menampilkan kotak kosong bermargin dan satu
 * halaman menampilkan catatan. Di sini keadaannya disatukan.
 */
export default function LaporanGrafik({
  data,
  label,
}: {
  data: readonly TitikSparkline[];
  label: string;
}) {
  if (data.length < 2) {
    return <p className="laporan-catatan">Grafik memerlukan minimal dua bulan data.</p>;
  }

  return (
    <div className="laporan-tunggal">
      <Sparkline data={data} label={label} />
    </div>
  );
}
