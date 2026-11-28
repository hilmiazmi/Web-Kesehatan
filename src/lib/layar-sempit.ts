"use client";

import { useSyncExternalStore } from "react";

/** Sama dengan breakpoint panel off-canvas di `src/styles/site.css`. */
const TANYA = "(max-width: 1199.98px)";

function berlangganan(onChange: () => void): () => void {
  const media = window.matchMedia(TANYA);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function nilaiKlien(): boolean {
  return window.matchMedia(TANYA).matches;
}

function nilaiServer(): boolean {
  return false;
}

/**
 * Apakah panel navigasi sedang berupa off-canvas.
 *
 * Dipakai supaya `aria-expanded` hanya dipasang pada accordion mobile. Di
 * desktop submenu dibuka oleh CSS hover/focus dan tidak mengubah state React,
 * jadi mengumumkan "collapsed" di sana adalah informasi palsu.
 */
export function useLayarSempit(): boolean {
  return useSyncExternalStore(berlangganan, nilaiKlien, nilaiServer);
}
