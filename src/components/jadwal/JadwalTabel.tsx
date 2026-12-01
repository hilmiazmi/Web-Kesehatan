"use client";

import { useState } from "react";
import type { JadwalDokter } from "@/components/jadwal/HasilJadwal";
import {
  HARI_MATRIX,
  jamPerHari,
  jamRingkas,
  saringDokter,
} from "@/lib/jadwal-matrix";

/**
 * Matriks seluruh jadwal dokter dalam bentuk tabel semantik.
 *
 * Satu baris adalah satu dokter, tujuh kolom adalah hari Senin sampai Minggu.
 * Jam yang tampil selalu berasal dari data (`jamPerHari`), bukan ditebak dari
 * pola. Sel kosong sengaja memakai tanda "—" dan teks tersembunyi supaya
 * pembaca layar tidak mengira datanya hilang.
 *
 * Filter dan pencarian cukup berada di event handler. Tidak ada setState di
 * dalam `useEffect`, mengikuti aturan repo.
 */
export default function JadwalTabel({ doctors }: { doctors: JadwalDokter[] }) {
  const [saring, setSaring] = useState("");
  const [cari, setCari] = useState("");
  // 31 pill dalam satu grup menggeser matriks sampai dua layar di bawah
  // lipatan. Tampilkan enam dulu, sisanya lewat tombol "Lainnya".
  const [bukaSemua, setBukaSemua] = useState(false);

  const spesialisasi = [...new Set(doctors.map((d) => d.specialty))].sort();
  const BATAS = 6;
  const saringDiLuar = spesialisasi.indexOf(saring) >= BATAS;
  const terlihat =
    bukaSemua || saringDiLuar ? spesialisasi : spesialisasi.slice(0, BATAS);
  const baris = saringDokter(doctors, saring, cari).map((d) => ({
    ...d,
    jam: jamPerHari(d.schedule),
    ringkasan: jamRingkas(d.schedule),
  }));

  // `padStart(2, "0")` membuat keadaan kosong terbaca "00 dari 60 dokter",
  // seolah ada angka yang rusak. Bilangan bulat biasa lebih jujur.
  const tampil = String(baris.length);
  const total = String(doctors.length);

  function bersihkan() {
    setCari("");
    setSaring("");
  }

  return (
    <>
      <div className="jadwal-alat">
        <div
          className="jadwal-filter-grup"
          role="group"
          aria-label="Saring spesialisasi"
        >
          <button
            type="button"
            className="jadwal-filter"
            aria-pressed={saring === ""}
            onClick={() => setSaring("")}
          >
            Semua
          </button>
          {terlihat.map((s) => (
            <button
              type="button"
              className="jadwal-filter"
              key={s}
              aria-pressed={saring === s}
              onClick={() => setSaring(s)}
            >
              {s}
            </button>
          ))}
          {spesialisasi.length > BATAS ? (
            <button
              type="button"
              className="jadwal-filter jadwal-filter-lainnya"
              aria-expanded={bukaSemua}
              onClick={() => setBukaSemua((nilai) => !nilai)}
            >
              {bukaSemua
                ? "Lebih sedikit"
                : `Lainnya (${spesialisasi.length - BATAS})`}
            </button>
          ) : null}
        </div>

        <label className="jadwal-cari" htmlFor="jadwal-cari-nama">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            aria-hidden="true"
          >
            <circle cx={10.5} cy={10.5} r={6.5} />
            <path d="M15.5 15.5 21 21" />
          </svg>
          <span className="visually-hidden">Cari nama atau kode dokter</span>
          <input
            id="jadwal-cari-nama"
            type="search"
            value={cari}
            placeholder="Cari nama atau kode dokter"
            autoComplete="off"
            onChange={(e) => setCari(e.target.value)}
          />
        </label>

        <span className="jadwal-jumlah" aria-live="polite">
          {tampil} dari {total} dokter
        </span>
      </div>

      {baris.length === 0 ? (
        <div className="jadwal-kosong-filter" role="status">
          <p>
            Tidak ada dokter yang cocok dengan pencarian dan filter ini. Coba
            kata kunci lain atau lihat semua spesialisasi.
          </p>
          <button type="button" className="jadwal-reset" onClick={bersihkan}>
            Tampilkan semua dokter
          </button>
        </div>
      ) : (
        <div
          className="jadwal-gulir"
          tabIndex={0}
          role="region"
          aria-label="Matriks jadwal dokter, dapat digulir ke samping"
        >
          <table className="table jadwal-matrix">
            <caption className="visually-hidden">
              Jadwal praktik dokter RSUD Contoh Sehat per hari dalam satu minggu,
              waktu dalam WIB
            </caption>
            <thead>
              <tr>
                <th scope="col" className="jadwal-kolom-nama">
                  Dokter · kode
                </th>
                {HARI_MATRIX.map((h) => {
                  const akhirPekan = h === "Sabtu" || h === "Minggu";
                  return (
                    <th
                      scope="col"
                      key={h}
                      className={akhirPekan ? "jadwal-akhir-pekan" : undefined}
                    >
                      {h}
                      {akhirPekan ? (
                        <span className="visually-hidden">, akhir pekan</span>
                      ) : null}
                    </th>
                  );
                })}
                <th scope="col">Jam</th>
              </tr>
            </thead>
            <tbody>
              {baris.map((d) => (
                <tr key={d.slug}>
                  <th scope="row" className="jadwal-nama">
                    <strong className="jadwal-nama-isi">{d.name}</strong>
                    <span className="jadwal-nama-kode">
                      {d.slug} · {d.specialty}
                    </span>
                  </th>
                  {HARI_MATRIX.map((h) => {
                    const jam = d.jam.get(h);
                    return jam ? (
                      <td
                        key={h}
                        className="jadwal-sel"
                        title={`${h}, ${jam} WIB`}
                      >
                        <span className="jadwal-slot">{jam}</span>
                        <span className="visually-hidden">{`${h}, ${jam} WIB`}</span>
                      </td>
                    ) : (
                      <td
                        key={h}
                        className="jadwal-sel jadwal-sel-kosong"
                        title={`${h}, tidak ada jadwal`}
                      >
                        <span aria-hidden="true">—</span>
                        <span className="visually-hidden">{`${h}, tidak ada jadwal`}</span>
                      </td>
                    );
                  })}
                  <td className="jadwal-ringkasan">{d.ringkasan}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
