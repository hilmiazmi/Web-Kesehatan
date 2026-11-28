/**
 * Tabel laporan dengan satu keadaan kosong yang jujur.
 *
 * Tabel dipilih, bukan kartu: laporan dibaca sebagai baris untuk dibandingkan,
 * dan kartu membuat mata melompat dari satu kotak ke kotak lain. Kolom angka
 * memakai kelas `admin-angka` yang sudah ada di stylesheet panel, jadi tidak
 * ada aturan angka baru yang perlu dijaga selaras.
 */
type Kolom = { judul: string; kunci: string; angka?: boolean };

export default function LaporanTabel({
  kolom,
  baris,
  kosong,
  caption,
}: {
  kolom: readonly Kolom[];
  baris: readonly Record<string, string | number>[];
  kosong: string;
  /** Nama tabel untuk pembaca layar saat satu halaman memuat beberapa tabel. */
  caption?: string;
}) {
  return (
    <div className="admin-table-wrap">
      <table className="table admin-table">
        {caption ? <caption className="laporan-sr-only">{caption}</caption> : null}
        <thead>
          <tr>
            {kolom.map((k) => (
              <th
                key={k.kunci}
                scope="col"
                className={k.angka ? "admin-angka text-end" : undefined}
              >
                {k.judul}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {baris.length === 0 ? (
            <tr>
              <td className="admin-empty" colSpan={kolom.length}>
                {kosong}
              </td>
            </tr>
          ) : (
            baris.map((b, indeks) => (
              <tr key={indeks}>
                {kolom.map((k) => (
                  <td
                    key={k.kunci}
                    className={k.angka ? "admin-angka text-end" : undefined}
                  >
                    {b[k.kunci]}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
