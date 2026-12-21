"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  INISIAL_HARI,
  dariIso,
  isoHariIni,
  judulBulan,
  kisiKalender,
  nomorHari,
  tanggalPanjang,
  tanggalPendek,
  tambahHari,
} from "@/lib/jadwal";

/**
 * Pemilih tanggal untuk pendaftaran.
 *
 * Input `type="date"` bawaan peramban sengaja tidak dipakai. Dua alasan:
 *
 * Formatnya mengikuti bahasa peramban, sehingga di mesin berbahasa Inggris
 * tampil `mm/dd/yyyy` dan tanggal 7 Oktober terbaca sebagai 10 Juli.
 * Kalender ini selalu `dd/MM/yyyy` dengan nama bulan Indonesia.
 *
 * Yang lebih penting, input itu tidak bisa membatasi tanggal yang boleh
 * dipilih. Padahal di sini batasnya nyata: dokter hanya praktik pada hari
 * tertentu, dan memilih tanggal lain berakhir dengan "dokter ini tidak
 * praktik pada tanggal tersebut" setelah pengguna sudah mengisi sebagian
 * formulir. Kalender ini menonaktifkan hari itu sejak awal.
 *
 * Tanggal disimpan sebagai `YYYY-MM-DD` supaya langsung cocok dengan
 * parameter `date` di `GET /api/v1/schedules`.
 */
export default function DatePicker({
  nilai,
  onUbah,
  /** Nomor hari yang boleh dipilih, 1 Senin sampai 7 Minggu. Kosong = semua. */
  hariBoleh,
  /** Kalau diisi, hanya tanggal sampai nilai ini yang boleh dipilih. */
  batas,
  /**
   * Id tombol pemicu.
   *
   * Ada supaya `<label htmlFor={id}>` di formulir benar-benar tertaut ke
   * tombolnya. Tanpa itu labelnya menunjuk ke elemen yang tidak ada, dan
   * pembaca layar membacakan "Tanggal Rencana" tanpa tahu kontrol mana yang
   * dimaksud.
   */
  id = "tanggal",
  /** Id pesan galat di formulir, supaya pembaca layar mendengarnya saat fokus. */
  deskripsiAria,
  invalid = false,
}: {
  nilai: string;
  onUbah: (iso: string) => void;
  hariBoleh?: number[];
  batas?: string;
  id?: string;
  deskripsiAria?: string;
  invalid?: boolean;
}) {
  const hariIni = isoHariIni();
  const dasar = dariIso(nilai) ?? dariIso(hariIni) ?? new Date();

  const [buka, setBuka] = useState(false);
  /**
   * Kalender dibuka ke atas ketika ruang di bawah tombol tidak cukup.
   *
   * Dihitung saat tombol diketuk, bukan lewat effect: posisi tombol baru
   * diketahui setelah pengguna menggulir, dan menyimpan hasil ukur lewat
   * `setState` di dalam effect dilarang aturan `react-hooks/set-state-in-effect`
   * di repo ini. `visualViewport` dipakai kalau ada karena keyboard ponsel
   * mempersempit area yang benar-benar terlihat jauh lebih banyak daripada
   * `innerHeight`.
   */
  const [bukaKeAtas, setBukaKeAtas] = useState(false);
  /**
   * Tanggal yang memegang satu-satunya tab stop di kisi kalender.
   *
   * Tanpa ini, ke-42 tombol tanggal ikut urutan Tab, jadi pengguna keyboard
   * harus menekan Tab puluhan kali hanya untuk melewati kalender. Dengan satu
   * tab stop dan tombol panah, seluruh kisi tetap terjangkau.
   */
  const [fokus, setFokus] = useState<string | null>(null);
  const [kursor, setKursor] = useState({ tahun: dasar.getUTCFullYear(), bulan: dasar.getUTCMonth() + 1 });
  const akarRef = useRef<HTMLDivElement>(null);
  const tombolRef = useRef<HTMLButtonElement>(null);

  /** Buka kalender pada bulan tanggal yang sedang dipilih. */
  const bukaKe = (iso: string) => {
    const d = dariIso(iso);
    if (d !== null) setKursor({ tahun: d.getUTCFullYear(), bulan: d.getUTCMonth() + 1 });
  };

  // Ketuk di luar atau tekan Escape menutup kalender. Tanpa dua ini kalender
  // tidak punya jalan keluar selain memilih tanggal, dan kalender yang
  // menempel selamanya menutupi isi di bawahnya.
  useEffect(() => {
    if (!buka) return;

    const tutup = (e: MouseEvent) => {
      if (!akarRef.current?.contains(e.target as Node)) setBuka(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setBuka(false);
        // Fokus dikembalikan ke pemicu: setelah fokus masuk ke kisi, tanpa
        // ini Escape menutup kalender dan meninggalkan fokus di elemen yang
        // sudah tidak ada, sehingga lanjutannya kembali ke awal dokumen.
        tombolRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", tutup);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", tutup);
      document.removeEventListener("keydown", escape);
    };
  }, [buka]);

  // Fokus masuk ke kisi saat kalender dibuka, dan ikut berpindah saat panah
  // ditekan. Efeknya hanya memindahkan fokus DOM, tidak menyimpan state lewat
  // setState, jadi tidak melanggar aturan react-hooks/set-state-in-effect.
  useEffect(() => {
    if (!buka) return;
    akarRef.current?.querySelector<HTMLElement>('[data-fokus="true"]')?.focus();
  }, [buka, fokus]);

  const bolehPakaiHari = (iso: string): boolean => {
    if (iso < hariIni) return false;
    if (batas !== undefined && iso > batas) return false;
    if (hariBoleh !== undefined && hariBoleh.length > 0) {
      const nomor = nomorHari(iso);
      if (nomor === null || !hariBoleh.includes(nomor)) return false;
    }
    return true;
  };

  const kisi = useMemo(() => kisiKalender(kursor.tahun, kursor.bulan), [kursor]);

  const geser = (delta: number) => {
    const d = new Date(Date.UTC(kursor.tahun, kursor.bulan - 1 + delta, 1));
    setKursor({ tahun: d.getUTCFullYear(), bulan: d.getUTCMonth() + 1 });
  };

  /**
   * Pindahkan tab stop kisi sejumlah hari.
   *
   * `satuan` tetap dipertahankan (1 hari untuk kiri/kanan, 7 untuk atas/bawah).
   * Kalau tanggal tujuan tidak bisa dipilih, langkah yang sama diulang ke
   * arah yang sama sampai ketemu yang bisa, maksimal dua belas kali. Berhenti
   * tepat di tanggal yang disabled akan membuat fokus DOM tidak bisa pindah,
   * dan panah berikutnya terasa macet.
   */
  const pindah = (iso: string, satuan: number) => {
    let baru = iso;
    for (let i = 0; i < 12; i += 1) {
      baru = tambahHari(baru, satuan);
      const d = dariIso(baru);
      if (d === null) return;
      if (bolehPakaiHari(baru)) {
        setKursor({ tahun: d.getUTCFullYear(), bulan: d.getUTCMonth() + 1 });
        setFokus(baru);
        return;
      }
    }
  };

  // Bulan sebelumnya tidak ditampilkan kalau seluruh isinya sudah lewat.
  const bisaSebelumnya = useMemo(() => {
    const d = new Date(Date.UTC(kursor.tahun, kursor.bulan - 2, 1));
    const akhir = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0));
    const iso = `${akhir.getUTCFullYear()}-${String(akhir.getUTCMonth() + 1).padStart(2, "0")}-${String(akhir.getUTCDate()).padStart(2, "0")}`;
    return iso >= hariIni;
  }, [kursor, hariIni]);

  const bisaSesudahnya = batas === undefined
    || `${kursor.tahun}-${String(kursor.bulan).padStart(2, "0")}-01` <= batas;

  // Kalau tanggal yang dipegang tidak ada di bulan yang tampil (misalnya
  // setelah bulan digeser lewat tombol nav), sel pertama yang bisa dipilih
  // yang memegang tab stop, supaya Tab tetap masuk ke kisi.
  const fokusEfektif =
    fokus !== null && kisi.some((sel) => sel.dalamBulan && sel.iso === fokus)
      ? fokus
      : (kisi.find((sel) => sel.dalamBulan && bolehPakaiHari(sel.iso))?.iso ?? null);

  return (
    <div className="tanggal-pilih" ref={akarRef}>
      <button
        ref={tombolRef}
        type="button"
        id={id}
        className="tanggal-pilih-kotak"
        onClick={() => {
          bukaKe(nilai || hariIni);
          const akanBuka = !buka;
          if (akanBuka) {
            // Tab stop awal: tanggal yang dipilih, atau hari ini kalau tanggal
            // itu sudah tidak bisa dipilih (misalnya sudah lewat).
            setFokus(nilai !== "" && bolehPakaiHari(nilai) ? nilai : hariIni);
            const r = tombolRef.current?.getBoundingClientRect();
            if (r) {
              // Perkiraan tinggi kalender: kepala, nama hari, enam baris
              // tanggal, dan keterangan. Lebih tinggi sedikit dari aslinya
              // lebih aman daripada kurang.
              const perkiraan = 340;
              const tinggiLayar = window.visualViewport?.height ?? window.innerHeight;
              setBukaKeAtas(r.bottom + perkiraan > tinggiLayar && r.top > perkiraan);
            }
          }
          setBuka(akanBuka);
        }}
        aria-expanded={buka}
        aria-controls={buka ? `${id}-kalender` : undefined}
        aria-describedby={deskripsiAria}
        data-invalid={invalid || undefined}
      >
        <span className="tanggal-pilih-label">{nilai ? tanggalPendek(nilai) : "Pilih tanggal"}</span>
        <i className="bi bi-calendar3" aria-hidden="true" />
      </button>

      {buka ? (
        <div
          className={`tanggal-kalender${hariBoleh !== undefined && hariBoleh.length > 0 ? " ada-praktik" : ""}${bukaKeAtas ? " buka-ke-atas" : ""}`}
          id={`${id}-kalender`}
        >
          <div className="tanggal-kalender-kepala">
            <button
              type="button"
              className="tanggal-kalender-nav"
              onClick={() => geser(-1)}
              disabled={!bisaSebelumnya}
              aria-label="Bulan sebelumnya"
            >
              <i className="bi bi-chevron-left" aria-hidden="true" />
            </button>
            <span className="tanggal-kalender-judul">{judulBulan(kursor.tahun, kursor.bulan)}</span>
            <button
              type="button"
              className="tanggal-kalender-nav"
              onClick={() => geser(1)}
              disabled={!bisaSesudahnya}
              aria-label="Bulan berikutnya"
            >
              <i className="bi bi-chevron-right" aria-hidden="true" />
            </button>
          </div>

          <div className="tanggal-kalender-hari">
            {INISIAL_HARI.map((h) => (
              <span key={h} className="tanggal-kalender-kepala-hari">{h}</span>
            ))}
          </div>

          <div className="tanggal-kalender-kisi">
            {kisi.map((sel) => {
              const dipilih = nilai === sel.iso;
              const bisa = sel.dalamBulan && bolehPakaiHari(sel.iso);
              return (
                <button
                  key={sel.iso}
                  type="button"
                  className={[
                    "tanggal-kalender-sel",
                    sel.dalamBulan ? "" : "di-luar-bulan",
                    dipilih ? "dipilih" : "",
                    bisa ? "" : "tidak-bisa",
                  ].filter(Boolean).join(" ")}
                  disabled={!bisa}
                  aria-current={dipilih ? "date" : undefined}
                  aria-label={tanggalPanjang(sel.iso)}
                  // Satu tab stop untuk seluruh kisi; sisanya dijangkau panah.
                  tabIndex={sel.iso === fokusEfektif ? 0 : -1}
                  data-fokus={sel.iso === fokusEfektif ? "true" : undefined}
                  onKeyDown={(e) => {
                    const arah: Record<string, number> = {
                      ArrowLeft: -1,
                      ArrowRight: 1,
                      ArrowUp: -7,
                      ArrowDown: 7,
                    };
                    const satuan = arah[e.key];
                    if (satuan === undefined) return;
                    e.preventDefault();
                    pindah(sel.iso, satuan);
                  }}
                  onClick={() => {
                    onUbah(sel.iso);
                    setBuka(false);
                    tombolRef.current?.focus();
                  }}
                >
                  {sel.tanggal}
                </button>
              );
            })}
          </div>

          <p className="tanggal-kalender-keterangan">
            {hariBoleh !== undefined && hariBoleh.length > 0
              ? "Tanggal bergaris biru adalah hari dokter praktik."
              : "Tanggal lampau dinonaktifkan."}
          </p>
        </div>
      ) : null}
    </div>
  );
}
