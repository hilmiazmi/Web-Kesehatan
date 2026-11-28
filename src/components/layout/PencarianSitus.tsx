"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { EntriCari } from "@/lib/cari-situs";

/**
 * Tombol dan modal pencarian situs.
 *
 * Data yang dicari diimpor secara malas saat modal pertama dibuka, supaya
 * seluruh indeks tidak masuk bundel awal. Tombol dipasang di luar `<nav>`
 * supaya tidak ikut terkena `translateX` panel off-canvas, dan tidak mengubah
 * lebar `ul`nav yang sudah diukur.
 */
type ModulCari = typeof import("@/lib/cari-situs");

let modul: ModulCari | null = null;
let indeks: EntriCari[] | null = null;

export default function PencarianSitus() {
  const [terbuka, setTerbuka] = useState(false);
  const [query, setQuery] = useState("");
  const [siap, setSiap] = useState(false);
  const tombolRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  const buka = async () => {
    setTerbuka(true);
    if (indeks !== null) {
      setSiap(true);
      return;
    }
    modul ??= await import("@/lib/cari-situs");
    indeks ??= modul.bangunIndeksCari();
    setSiap(true);
  };

  const tutup = useCallback(() => {
    setTerbuka(false);
    setQuery("");
    tombolRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!terbuka) return;

    const fokus = setTimeout(() => inputRef.current?.focus(), 0);
    const kunci = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        tutup();
        return;
      }
      if (e.key !== "Tab" || dialogRef.current === null) return;
      const bisaFokus = [
        ...dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), a[href]',
        ),
      ];
      if (bisaFokus.length === 0) return;
      const pertama = bisaFokus[0];
      const terakhir = bisaFokus[bisaFokus.length - 1];
      if (e.shiftKey && document.activeElement === pertama) {
        e.preventDefault();
        terakhir.focus();
      } else if (!e.shiftKey && document.activeElement === terakhir) {
        e.preventDefault();
        pertama.focus();
      }
    };
    document.addEventListener("keydown", kunci);
    return () => {
      clearTimeout(fokus);
      document.removeEventListener("keydown", kunci);
    };
  }, [terbuka, tutup]);

  const hasil =
    siap && modul !== null && indeks !== null && query.trim() !== ""
      ? modul.cariSitus(indeks, query)
      : [];

  return (
    <>
      <button
        ref={tombolRef}
        type="button"
        className="pencarian-tombol"
        onClick={buka}
        aria-haspopup="dialog"
        aria-expanded={terbuka}
      >
        Cari
      </button>

      {terbuka ? (
        <div
          className="pencarian-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) tutup();
          }}
        >
          <div
            ref={dialogRef}
            className="pencarian-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pencarian-judul"
          >
            <div className="pencarian-kepala">
              <h2 id="pencarian-judul">Cari di situs</h2>
              <button
                type="button"
                className="pencarian-tutup"
                onClick={tutup}
                aria-label="Tutup pencarian"
              >
                &times;
              </button>
            </div>

            <label className="form-label" htmlFor="pencarian-input">
              Kata kunci
            </label>
            <input
              ref={inputRef}
              id="pencarian-input"
              className="form-control"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Misalnya jadwal dokter, MCU, atau PPID"
            />

            <p className="pencarian-status" role="status" aria-live="polite">
              {!siap
                ? "Menyiapkan indeks…"
                : query.trim() === ""
                  ? "Ketik kata kunci untuk mencari halaman, berita, klinik, atau dokter."
                  : hasil.length === 0
                    ? "Tidak ada hasil untuk kata kunci ini."
                    : `${hasil.length} hasil untuk “${query.trim()}”.`}
            </p>

            {hasil.length > 0 ? (
              <ul className="pencarian-hasil">
                {hasil.map((h) => (
                  <li key={`${h.kategori}-${h.href}-${h.label}`}>
                    <Link href={h.href} onClick={tutup} prefetch={false}>
                      <span className="pencarian-kategori">{h.kategori}</span>
                      <span className="pencarian-label">{h.label}</span>
                      {h.cuplikan ? (
                        <span className="pencarian-cuplikan">{h.cuplikan}</span>
                      ) : null}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
