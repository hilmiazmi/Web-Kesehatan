/**
 * Angka ringkas laporan: satu angka dan satu label, tanpa ikon atau panah tren.
 *
 * Angka memakai font tabular supaya kolom sejajar saat beberapa laporan dibuka
 * berdampingan. Panah tren sengaja tidak dipakai: tidak ada pengukuran yang
 * membenarkan arah tersebut untuk data yang masih berupa pendaftaran.
 */
export default function LaporanRingkas({
  item,
}: {
  item: readonly { label: string; nilai: string }[];
}) {
  return (
    <dl className="laporan-ringkas">
      {item.map((s) => (
        <div key={s.label}>
          <dt>{s.label}</dt>
          <dd>{s.nilai}</dd>
        </div>
      ))}
    </dl>
  );
}
