"use client";

import { useEffect, useState } from "react";

/** Sama dengan breakpoint panel off-canvas di `src/styles/site.css`. */
const TANYA = "(max-width: 1199.98px)";

/**
 * Apakah panel navigasi sedang berupa off-canvas.
 *
 * Dipakai supaya `aria-expanded` hanya dipasang pada accordion mobile. Di
 * desktop submenu dibuka oleh CSS hover/focus dan tidak mengubah state React,
 * jadi mengumumkan "collapsed" di sana adalah informasi palsu.
 *
 * `useSyncExternalStore` tidak dipakai di sini: pada hidrasi React 19 memakai
 * `getServerSnapshot`, sehingga nilainya tetap `false` di layar sempit sampai
 * ada render lain. Akibatnya `aria-expanded` tidak pernah muncul. Nilai dibaca
 * setelah render pertama lewat timer, mengikuti pola penanda hidrasi di
 * `DoctorSearchCard`.
 */
export function useLayarSempit(): boolean {
  const [sempit, setSempit] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(TANYA);
    const perbarui = () => setSempit(media.matches);
    media.addEventListener("change", perbarui);
    const penanda = setTimeout(perbarui, 0);
    return () => {
      clearTimeout(penanda);
      media.removeEventListener("change", perbarui);
    };
  }, []);

  return sempit;
}
