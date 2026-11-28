/**
 * Mark generik untuk mitra asuransi fiktif.
 *
 * Situs rujukan memakai logo asuransi asli yang tidak boleh disalin (PRD 12).
 * Di sini tiap mitra mendapatkan gabungan bentuk, motif, dan warna yang
 * berbeda — cukup untuk dibedakan sekilas, tetapi jelas bukan logo perusahaan
 * nyata. Semua warna berasal dari token proyek.
 */
const BENTUK = [
  <rect key="b" x="10" y="10" width="44" height="44" rx="10" />,
  <circle key="b" cx="32" cy="32" r="22" />,
  <path key="b" d="M32 8 54 20v24L32 56 10 44V20z" />,
  <path key="b" d="M32 8 54 16v18c0 14-9 21-22 26C19 55 10 48 10 34V16z" />,
  <path key="b" d="M32 8 56 32 32 56 8 32z" />,
  <path key="b" d="M12 56V30a20 20 0 0 1 40 0v26z" />,
];

const MOTIF = [
  <path key="m" d="M29 19h6v10h10v6H35v10h-6V35H19v-6h10z" fill="var(--rs-white)" stroke="none" />,
  <path key="m" d="m22 32 7 7 13-14" fill="none" stroke="var(--rs-white)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />,
  <g key="m" fill="var(--rs-white)">
    <circle cx="25" cy="25" r="3.5" /><circle cx="39" cy="25" r="3.5" />
    <circle cx="25" cy="39" r="3.5" /><circle cx="39" cy="39" r="3.5" />
  </g>,
  <path key="m" d="M24 41 40 23" fill="none" stroke="var(--rs-white)" strokeWidth="5" strokeLinecap="round" />,
  <circle key="m" cx="32" cy="32" r="9" fill="none" stroke="var(--rs-white)" strokeWidth="5" />,
];

const WARNA = ["var(--rs-accent)", "var(--rs-text-nav)", "var(--rs-text-lembut)"];

export default function InsuranceMark({ indeks }: { indeks: number }) {
  const bentuk = BENTUK[indeks % BENTUK.length];
  const motif = MOTIF[Math.floor(indeks / BENTUK.length) % MOTIF.length];
  const warna = WARNA[indeks % WARNA.length];

  return (
    <svg
      className="insurance-mark-gambar"
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
    >
      <g fill={warna}>{bentuk}</g>
      {motif}
    </svg>
  );
}
