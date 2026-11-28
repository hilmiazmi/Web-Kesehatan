"use client";

import { useSyncExternalStore } from "react";

/**
 * Preferensi pengguna untuk mengurangi gerakan.
 *
 * `useSyncExternalStore` memastikan server dan render klien pertama sama-sama
 * melihat `false`, lalu nilai asli dipakai setelah hidrasi. Memakai
 * `window.matchMedia()` langsung saat render akan menimbulkan hydration
 * mismatch pada halaman statis.
 */
const TANYA = "(prefers-reduced-motion: reduce)";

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

export function useGerakDikurangi(): boolean {
  return useSyncExternalStore(berlangganan, nilaiKlien, nilaiServer);
}
