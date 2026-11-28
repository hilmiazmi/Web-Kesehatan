"use client";

import { useState } from "react";
import type { JadwalDokter } from "@/components/jadwal/HasilJadwal";
import { HARI_MATRIX, jamPerHari, jamRingkas } from "@/lib/jadwal-matrix";

/**
 * Tabel seluruh jadwal dokter dalam bentuk matriks.
 *
 * Satu baris adalah satu dokter, tujuh kolom adalah hari Senin sampai Minggu.
 * Kotak menandakan hari praktik; jamnya tetap dibaca dari data asli lewat
 * `title` dan teks tersembunyi, jadi tidak ada jam yang ditebak dari pola.
 *
 * Tabel dirender di server sebagai HTML pertama, filter spesialisasi dilakukan
 * di klien setelah hidrasi. `useState` hanya dipakai di event handler, bukan di
 * `useEffect`, sesuai aturan repo.
 */
export default function JadwalTabel({ doctors }: { doctors: JadwalDokter[] }) {
  const [saring, setSaring] = useState("");

  const spesialisasi = [...new Set(doctors.map((d) => d.specialty))].sort();
  const baris = doctors
    .filter((d) => saring === "" || d.specialty === saring)
    .map((d) => ({ ...d, jam: jamPerHari(d.schedule), ringkasan: jamRingkas(d.schedule) }));

  return (
    <>
      <div className="jadwal-matrix-filter" role="group" aria-label="Saring spesialisasi">
        <button
          type="button"
          aria-pressed={saring === ""}
          onClick={() => setSaring("")}
        >
          Semua
        </button>
        {spesialisasi.map((s) => (
          <button
            type="button"
            key={s}
            aria-pressed={saring === s}
            onClick={() => setSaring(s)}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="jadwal-matrix-wrap">
        <table className="table jadwal-matrix">
          <caption className="visually-hidden">
            Jadwal praktik dokter RSUD Contoh Sehat per hari dalam satu minggu
          </caption>
          <thead>
            <tr>
              <th scope="col">Dokter</th>
              <th scope="col">Spesialisasi</th>
              {HARI_MATRIX.map((h) => (
                <th scope="col" key={h}>{h}</th>
              ))}
              <th scope="col">Jam</th>
            </tr>
          </thead>
          <tbody>
            {baris.length === 0 ? (
              <tr>
                <td className="visually-hidden" colSpan={HARI_MATRIX.length + 3}>
                  Tidak ada dokter pada spesialisasi ini.
                </td>
              </tr>
            ) : (
              baris.map((d) => (
                <tr key={d.slug}>
                  <th scope="row" className="jadwal-matrix-nama">{d.name}</th>
                  <td className="jadwal-matrix-spesialisasi">{d.specialty}</td>
                  {HARI_MATRIX.map((h) => {
                    const jam = d.jam.get(h);
                    return (
                      <td key={h} className="jadwal-matrix-hari" title={jam ? `${h}, ${jam} WIB` : `${h}, tidak ada jadwal`}>
                        {jam ? (
                          <>
                            <span className="jadwal-matrix-tanda" aria-hidden="true" />
                            <span className="visually-hidden">{`${h}, ${jam} WIB`}</span>
                          </>
                        ) : (
                          <span className="visually-hidden">{`${h}, tidak ada jadwal`}</span>
                        )}
                      </td>
                    );
                  })}
                  <td className="jadwal-matrix-jam">{d.ringkasan}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <p className="jadwal-matrix-catatan">
        Kotak menandakan hari praktik. Arahkan kursor ke kotak untuk melihat jamnya;
        seluruh jam adalah data fiktif proyek. Periksa kembali saat mendaftar.
      </p>
    </>
  );
}
