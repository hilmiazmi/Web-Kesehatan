import Link from "next/link";

/**
 * Filter jendela tanggal laporan.
 *
 * Filter dikirim lewat form GET, jadi jendela yang sedang dilihat tercatat di
 * URL. Berguna dua hal: tautan bisa dikirim ke orang lain dan tombol muat ulang
 * tidak mengembalikan ke jendela bawaan. Nilainya sudah divalidasi di server,
 * jadi `<input type="date">` di sini hanya menolak ketikan yang jelas salah.
 */
export default function LaporanRentang({
  action,
  dari,
  sampai,
}: {
  action: string;
  dari: string;
  sampai: string;
}) {
  // Kunci ini wajib: tombol "Jendela bawaan" memakai soft navigation ke rute
  // yang sama, jadi React memakai ulang input lama. Tanpa kunci, tanggal di
  // layar tetap lama walaupun server sudah mengirim jendela bawaan yang baru.
  return (
    <form
      key={`${dari}-${sampai}`}
      className="admin-toolbar laporan-filter"
      action={action}
      method="get"
    >
      <label className="d-flex align-items-center gap-2">
        <span>Dari</span>
        <input className="form-control" type="date" name="dari" defaultValue={dari} />
      </label>
      <label className="d-flex align-items-center gap-2">
        <span>Sampai</span>
        <input className="form-control" type="date" name="sampai" defaultValue={sampai} />
      </label>
      <button type="submit" className="btn btn-outline-primary">Terapkan</button>
      <Link className="btn btn-outline-secondary" href={action}>Jendela bawaan</Link>
    </form>
  );
}
