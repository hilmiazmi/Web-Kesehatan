"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

/**
 * Tombol menu sidebar pada layar sempit.
 *
 * Tombol ini sengaja berada di luar `.admin-side`: di bawah 992px sidebar
 * menjadi panel geser, jadi apa pun di dalamnya tidak bisa diklik saat panel
 * tertutup. Penutupannya memakai tiga jalur — latar, tombol silang di dalam
 * panel, dan Escape — karena tidak ada satu pun yang cukup sendiri.
 */
export default function AdminMenuButton() {
  const [terbuka, setTerbuka] = useState(false);
  const pathname = usePathname();
  const [pathSebelumnya, setPathSebelumnya] = useState(pathname);
  const tombolRef = useRef<HTMLButtonElement>(null);
  const pernahTerbuka = useRef(false);

  // Navigasi antarhalaman tidak boleh meninggalkan panel terbuka menutupi isi
  // halaman baru. Penyesuaian dilakukan saat render, bukan di useEffect, supaya
  // tidak memicu aturan react-hooks/set-state-in-effect.
  if (pathname !== pathSebelumnya) {
    setPathSebelumnya(pathname);
    if (terbuka) setTerbuka(false);
  }

  useEffect(() => {
    document.body.classList.toggle("admin-menu-terbuka", terbuka);
    return () => document.body.classList.remove("admin-menu-terbuka");
  }, [terbuka]);

  useEffect(() => {
    if (!terbuka) return;
    const padaTombol = (acara: KeyboardEvent) => {
      if (acara.key === "Escape") setTerbuka(false);
    };
    document.addEventListener("keydown", padaTombol);
    return () => document.removeEventListener("keydown", padaTombol);
  }, [terbuka]);

  useEffect(() => {
    if (terbuka) {
      pernahTerbuka.current = true;
      return;
    }
    if (pernahTerbuka.current) tombolRef.current?.focus();
  }, [terbuka]);

  return (
    <>
      <button
        ref={tombolRef}
        type="button"
        className="admin-menu-button"
        aria-label="Buka menu panel admin"
        aria-controls="admin-sidebar"
        aria-expanded={terbuka}
        onClick={() => setTerbuka((nilai) => !nilai)}
      >
        <i className="bi bi-list" aria-hidden="true" />
      </button>
      <div
        className="admin-menu-backdrop"
        hidden={!terbuka}
        aria-hidden="true"
        onClick={() => setTerbuka(false)}
      />
      <button
        type="button"
        className="admin-menu-close"
        hidden={!terbuka}
        aria-label="Tutup menu panel admin"
        onClick={() => setTerbuka(false)}
      >
        <i className="bi bi-x-lg" aria-hidden="true" />
      </button>
    </>
  );
}
