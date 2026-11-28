/**
 * Ilustrasi piagam untuk kartu akreditasi dan penghargaan.
 *
 * Situs rujukan memakai logo dan foto piagam asli yang tidak boleh disalin
 * (PRD bagian 12), dan foto acak dari picsum menghasilkan roda Ferris, jembatan,
 * atau menara yang tidak ada hubungannya dengan penghargaan rumah sakit. Karena
 * itu kartu ini memakai gambar piagam generik yang digambar di sini: jelas
 * berkaitan dengan judul, tidak mengaku sebagai sertifikat nyata, dan tidak
 * bergantung pada host gambar luar.
 *
 * SVG digambar inline, bukan lewat `next/image`, karena next/image menolak SVG
 * kecuali `dangerouslyAllowSVG` diaktifkan — dan mengaktifkannya melemahkan
 * keamanan seluruh situs.
 */
export default function AwardArt({ indeks }: { indeks: number }) {
  // Dua warna berselang-seling memberi sedikit irama pada carousel tanpa
  // menambah simbol status yang bisa disalahartikan sebagai penilaian.
  const aksen = indeks % 2 === 0 ? "var(--rs-accent)" : "var(--rs-text-nav)";

  return (
    <svg
      className="penghargaan-seni-gambar"
      viewBox="0 0 500 400"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="500" height="400" fill="var(--rs-section-light)" />
      <rect
        x="82"
        y="54"
        width="336"
        height="272"
        rx="8"
        fill="var(--rs-white)"
        stroke="var(--rs-gray-300)"
        strokeWidth="2"
      />
      <rect x="118" y="100" width="200" height="10" rx="5" fill="var(--rs-gray-300)" />
      <rect x="118" y="128" width="156" height="7" rx="3.5" fill="var(--rs-gray-100)" />
      <rect x="118" y="148" width="180" height="7" rx="3.5" fill="var(--rs-gray-100)" />
      <rect x="118" y="246" width="132" height="7" rx="3.5" fill="var(--rs-gray-100)" />
      <circle cx="336" cy="244" r="46" fill="none" stroke={aksen} strokeWidth="5" />
      <circle cx="336" cy="244" r="35" fill={aksen} opacity="0.12" />
      <path
        d="M318 245 l12 12 l24 -27"
        fill="none"
        stroke={aksen}
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
