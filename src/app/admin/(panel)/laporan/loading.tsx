/**
 * Keadaan memuat untuk kelima halaman laporan.
 *
 * Tombol muat ulang memakai `router.refresh()`, yang menampilkan boundary ini
 * selama kueri server berjalan. Skeleton mengikuti bentuk ringkasan dan tabel,
 * jadi pembaca tidak melihat angka lama yang seolah-olah baru saja dihitung.
 */
export default function Loading() {
  return (
    <div className="laporan-halaman" role="status" aria-busy="true">
      <span className="laporan-sr-only">Memuat laporan…</span>
      <div className="admin-kepala">
        <h1 className="mb-0">Memuat laporan</h1>
      </div>
      <dl className="laporan-ringkas" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <div key={i}>
            <dt><span className="laporan-skeleton laporan-skeleton-teks" /></dt>
            <dd><span className="laporan-skeleton laporan-skeleton-angka" /></dd>
          </div>
        ))}
      </dl>
      <div className="admin-table-wrap" aria-hidden="true">
        <table className="table admin-table">
          <tbody>
            {[0, 1, 2, 3, 4].map((i) => (
              <tr key={i}>
                <td><span className="laporan-skeleton laporan-skeleton-baris" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
