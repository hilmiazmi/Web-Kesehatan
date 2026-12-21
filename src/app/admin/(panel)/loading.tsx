/**
 * Kerangka muat halaman panel admin.
 *
 * Halaman di panel ini dirender di server dan menunggu database, jadi di
 * koneksi lambat area isi kosong sampai jawabannya datang. Berkas ini membuat
 * Next.js mengirim kerangka lebih dulu lewat Suspense, lalu menggantinya
 * begitu halaman siap. Shell panel (sidebar dan topbar) tetap dari layout.
 *
 * Bentuknya sengaja tidak meniru satu halaman tertentu: panel ini berisi
 * dasbor, tabel, dan laporan. Yang ditiru hanya iramanya, satu kepala,
 * empat kotak ringkasan, dan beberapa baris tabel.
 *
 * Isi abu-abu murni hiasan, jadi `aria-hidden`. Pembaca layar mendengar
 * "Memuat halaman" dari `role="status"` yang tersembunyi secara visual.
 */
export default function Loading() {
  return (
    <div className="admin-skeleton" aria-busy="true">
      <p className="visually-hidden" role="status">
        Memuat halaman
      </p>
      <div className="admin-skeleton-kepala" aria-hidden="true">
        <span className="admin-skeleton-batang" />
        <span className="admin-skeleton-batang admin-skeleton-batang--kecil" />
      </div>
      <div className="admin-skeleton-kartu" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="admin-skeleton-blok" />
        ))}
      </div>
      <div className="admin-skeleton-panel" aria-hidden="true">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <span key={i} className="admin-skeleton-baris" />
        ))}
      </div>
    </div>
  );
}
