"use client";

import { useEffect, useState } from "react";
import type { ItemDaftarIsi } from "@/lib/artikel-toc";

/**
 * Daftar isi artikel yang menyorot bagian yang sedang dibaca.
 *
 * Penanda aktif dijaga oleh IntersectionObserver dengan root margin yang
 * menyisihkan sepertiga bawah layar: bagian dianggap aktif ketika heading-nya
 * memasuki pita sempit di dekat atas layar, bukan ketika baru saja muncul di
 * bawah. Status awal diambil dari butir pertama lewat useState, bukan diatur
 * di dalam useEffect, supaya aturan react-hooks/set-state-in-effect tetap
 * terpenuhi. Pemanggilan setAktif hanya terjadi di callback observer dan di
 * peristiwa klik, keduanya event handler.
 */
export default function DaftarIsi({ items }: { items: ItemDaftarIsi[] }) {
  const [aktif, setAktif] = useState(items[0]?.id ?? "");

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;

    const pengamat = new IntersectionObserver(
      (entri) => {
        for (const e of entri) {
          if (e.isIntersecting) setAktif(e.target.id);
        }
      },
      { rootMargin: "-18% 0px -70% 0px" },
    );

    for (const item of items) {
      const target = document.getElementById(item.id);
      if (target) pengamat.observe(target);
    }

    return () => pengamat.disconnect();
  }, [items]);

  if (items.length === 0) return null;

  return (
    <nav className="artikel-toc" aria-label="Daftar isi artikel">
      <p className="artikel-toc-judul">Dalam artikel ini</p>
      <ol className="artikel-toc-daftar">
        {items.map((item) => (
          <li
            key={item.id}
            className={`artikel-toc-butir${
              item.level === 3 ? " artikel-toc-butir--tingkat-3" : ""
            }`}
          >
            <a
              href={`#${item.id}`}
              className={`artikel-toc-tautan${aktif === item.id ? " aktif" : ""}`}
              aria-current={aktif === item.id ? "location" : undefined}
              onClick={() => setAktif(item.id)}
            >
              {item.label}
            </a>
          </li>
        ))}
      </ol>
      <p className="artikel-toc-petunjuk">
        Tautan di atas mengarah ke bagian dalam halaman yang sama.
      </p>
    </nav>
  );
}
