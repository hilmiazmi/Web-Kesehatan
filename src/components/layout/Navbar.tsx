"use client";

import Link from "next/link";
import PencarianSitus from "@/components/layout/PencarianSitus";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { HEADER_CTAS, NAV_ITEMS, SITE, type NavChild, type NavItem } from "@/data/navigation";
import { useLayarSempit } from "@/lib/layar-sempit";

/**
 * Navbar multi-level.
 *
 * Di desktop dropdown terbuka dengan hover, di mobile berubah jadi accordion
 * yang dikendalikan state `open`. Struktur menu (8 item level-1 + 2 CTA mobile,
 * dropdown sampai 3 tingkat) mengikuti DOM situs referensi.
 *
 * Panel off-canvas di mobile punya tiga cara menutup, dan ketiganya dipakai
 * karena tidak ada satu pun yang cukup sendiri. Panelnya 340px dari kanan,
 * sementara tombol hamburger juga berada di kanan. Saat panel terbuka, keduanya
 * menempati area yang sama, sehingga mengetuk hamburger justru mengetuk tautan di
 * dalam panel. Ditambah panel itu menutupi isi halaman, jadi mengetuk area di
 * luarnya tidak menutup apa pun.
 *
 * - Mengetuk area di luar panel, lewat `.navmenu-backdrop`.
 * - Tombol tutup di dalam panel.
 * - Tombol Escape.
 *
 * Tata letak desktop tampil penuh tanpa hamburger: delapan butir nav selalu
 * terlihat dan dua CTA tetap ada. Karena lebar yang dibutuhkan satu baris
 * 1703px, header memakai dua baris untuk semua lebar `>= 1200px`. Semua aturan
 * panel hanya ada di dalam `@media (max-width: 1199.98px)`.
 *
 * Komponen ini client karena butuh interaksi; sisanya tetap Server Component.
 */
export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  // Dipakai untuk mengembalikan fokus ke tombol hamburger setelah panel
  // ditutup. Tanpa ini, fokus tinggal di dalam panel yang sudah `hidden`, dan
  // pengguna keyboard kehilangan tempat fokusnya.
  const tombolRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);

  // Tutup menu mobile setiap kali pindah halaman, kalau tidak menu tetap
  // terbuka di atas konten baru. Penyesuaian dilakukan saat render, bukan di
  // useEffect, supaya tidak memicu render berantai.
  //
  // Pada saat yang sama dropdown desktop ikut ditutup paksa lewat kelas
  // `navigasi-baru`. Tanpa ini, `:hover` tidak hilang selama kursor diam di
  // tempat: pengguna mengklik isi submenu, halaman di belakang berganti, tapi
  // menunya tetap terbuka menutupi konten baru. Kelas itu menekan semua aturan
  // buka (`:hover` dan `:has(:focus-visible)`) sampai kursor keluar dari nav
  // atau fokus masuk kembali ke nav, lalu perilaku hover normal berlanjut.
  //
  // Kelas dipasang dari DUA tempat. Yang utama handler `onClick` setiap tautan
  // (prop `onNavigasiMulai`): event handler selalu jalan saat tautan diklik,
  // apa pun inputnya. Blok `pathname` di bawah cadangannya untuk navigasi yang
  // tidak lewat klik — tombol back, address bar, atau navigasi programatik.
  const [lastPath, setLastPath] = useState(pathname);
  const [navigasiBaru, setNavigasiBaru] = useState(false);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setMobileOpen(false);
    setNavigasiBaru(true);
  }

  // Escape menutup panel, dan halaman berhenti bisa digulir selama panel
  // terbuka. Keduanya lewat effect, bukan saat render: keduanya menyentuh
  // `document`, yang tidak ada saat server merender, dan aturan eslint
  // `react-hooks/set-state-in-effect` melarang setState di dalam effect.
  //
  // Penahanan gulir penting karena panelnya `position: fixed` selebar 340px
  // di kanan. Di layar 390px hanya 50px konten yang tersisa, jadi tanpa
  // penahanan halaman di bawahnya masih bisa bergulir di belakang panel dan
  // membuat orang mengira panelnya yang bergerak.
  useEffect(() => {
    if (!mobileOpen) return;

    const body = document.body;
    body.classList.add("navmenu-terbuka");
    const gulirAsli = body.style.overflow;
    body.style.overflow = "hidden";

    const tutup = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileOpen(false);
        return;
      }
      if (e.key !== "Tab") return;

      // Panel tertutup tidak boleh difokus, tetapi saat terbuka Tab juga tidak
      // boleh keluar ke halaman di belakangnya. Elemen di luar panel (backdrop,
      // halaman) sengaja tidak masuk daftar.
      const panel = panelRef.current;
      if (panel === null) return;
      const bisaFokus = Array.from(
        panel.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => el.getClientRects().length > 0);
      if (bisaFokus.length === 0) return;

      const pertama = bisaFokus[0];
      const terakhir = bisaFokus[bisaFokus.length - 1];
      const aktif = document.activeElement;
      if (!panel.contains(aktif)) {
        e.preventDefault();
        pertama.focus();
      } else if (e.shiftKey && aktif === pertama) {
        e.preventDefault();
        terakhir.focus();
      } else if (!e.shiftKey && aktif === terakhir) {
        e.preventDefault();
        pertama.focus();
      }
    };
    document.addEventListener("keydown", tutup);

    return () => {
      document.removeEventListener("keydown", tutup);
      body.classList.remove("navmenu-terbuka");
      body.style.overflow = gulirAsli;
    };
  }, [mobileOpen]);

  // Fokus dikembalikan ke tombol hamburger setelah panel ditutup.
  //
  // `pernahTerbuka` gunanya supaya fokus tidak ikut pindah ke hamburger saat
  // halaman baru dimuat. Tanpa penjaga itu, `useEffect` di bawah berjalan
  // sekali pada render pertama dengan `mobileOpen` masih `false`, dan fokus
  // langsung melompat ke tombol menu. Di mobile itu berarti pembaca layar
  // tidak membacakan isi halaman, hanya mengumumkan "Buka menu".
  const pernahTerbuka = useRef(false);
  useEffect(() => {
    if (pernahTerbuka.current && !mobileOpen) tombolRef.current?.focus();
    pernahTerbuka.current = mobileOpen;
  }, [mobileOpen]);

  return (
    <div className="branding d-flex align-items-center">
      {/* Latar penutup. Ada di luar `.navmenu` karena panelnya menutupi
          hamburger, jadi satu-satunya area yang bisa diketuk untuk menutup
          adalah bagian layar yang tidak tertutup panel. */}
      {mobileOpen && (
        <button
          type="button"
          className="navmenu-backdrop"
          aria-label="Tutup menu navigasi"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <div className="container-fluid position-relative d-flex align-items-center justify-content-between header-nav-menu">
        {/* Tombol absolut: tidak ikut flex flow, jadi lebar nav terukur tidak berubah. */}
        <PencarianSitus />

        <Link href="/" className="logo d-flex align-items-center me-auto">
          {/* Nama aksesibilitas diturunkan dari isi: teks terlihat di innerText
              memiliki pemisah baris antara nama dan tagline, sehingga
              aria-label yang dirangkai dengan spasi dinilai tidak cocok oleh
              audit label-content-name-mismatch. Dengan name-from-content, teks
              satu komputasi yang sama dipakai keduanya. */}
          <span className="logo-mark" aria-hidden="true">
            <i className="bi bi-plus-lg" />
          </span>
          <span className="logo-text">
            <strong>{SITE.name}</strong>
            <small>{SITE.tagline}</small>
          </span>
        </Link>

        <nav
          ref={panelRef}
          id="navmenu"
          className={`navmenu ${mobileOpen ? "navmenu-open" : ""} ${navigasiBaru ? "navigasi-baru" : ""}`}
          aria-label="Navigasi utama"
          // Penekanan buka paksa di atas berakhir begitu kursor keluar dari
          // nav (pengguna selesai dengan menu yang baru diklik), masuk kembali
          // ke nav (kursornya sudah di luar sejak menu menghilang di bawahnya,
          // jadi tidak ada leave yang akan datang), atau fokus masuk kembali
          // (pengguna keyboard mulai memakai menu lagi).
          onPointerLeave={() => setNavigasiBaru(false)}
          onPointerEnter={() => setNavigasiBaru(false)}
          onFocus={() => setNavigasiBaru(false)}
        >
          {/* Tombol tutup.

              Namanya sengaja tidak memakai kelas tombol hamburger. Kalau
              hamburger ikut masuk ke sini ia ikut tergeser bersama panel dan
              tidak bisa diklik.
              Sekalian, kelas hamburger disembunyikan di desktop dengan
              `d-xl-none`; tombol ini juga perlu disembunyikan, dan itu
              ditangani aturan `.navmenu-close` di media query 1200px. */}
          <button
            type="button"
            className="navmenu-close bi bi-x-lg"
            aria-label="Tutup menu"
            onClick={() => setMobileOpen(false)}
          />

          <ul>
            {NAV_ITEMS.map((item) => (
              <NavListItem
                key={item.label}
                item={item}
                depth={0}
                // Dua kelas sekaligus: tanda dropdown desktop ikut ditutup,
                // dan panel mobile tertutup walau tautan itu menunjuk halaman
                // yang sama (contoh "Home" saat sedang di beranda), di mana
                // pathname tidak berakhir berubah sehingga blok di atas tidak
                // ikut jalan.
                onNavigasiMulai={() => {
                  setNavigasiBaru(true);
                  setMobileOpen(false);
                }}
              />
            ))}

            {/* Dua tombol CTA ini disembunyikan di desktop karena sudah tampil
                sebagai tombol di kanan header. */}
            {HEADER_CTAS.map((cta) => (
              <li key={cta.label} className="nav-mobile">
                <Link href={cta.href}>{cta.label}</Link>
              </li>
            ))}
          </ul>

          </nav>

        {/* Tombol hamburger harus DI LUAR .navmenu: di mobile .navmenu
            menjadi panel off-canvas yang digeser ke kanan, sehingga apa pun
            isinya otomatis tidak bisa diklik. */}
        <button
          ref={tombolRef}
          type="button"
          className="mobile-nav-toggle d-xl-none bi bi-list"
          aria-label={mobileOpen ? "Tutup menu" : "Buka menu"}
          aria-expanded={mobileOpen}
          aria-controls="navmenu"
          onClick={() => setMobileOpen((v) => !v)}
        />

        <div className="header-ctas d-none d-sm-flex">
          {HEADER_CTAS.map((cta) => (
            <Link
              key={cta.label}
              href={cta.href}
              className={`cta-btn btn ${cta.className}`}
            >
              {cta.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * True kalau navigasi sedang dalam mode desktop.
 *
 * Batasnya harus sama dengan media query `.navmenu` di `site.css`
 * (max-width: 1199.98px). Di desktop submenu memakai hover sehingga tautan
 * induk harus bisa diklik; di mobile tidak ada hover, jadi klik diubah jadi
 * pembuka accordion.
 */
function isDesktopNav(): boolean {
  return window.matchMedia("(min-width: 1200px)").matches;
}

/**
 * True kalau klik ini benar-benar berpindah halaman di tab yang sama.
 *
 * Klik tengah, Ctrl/Cmd-klik, dan Shift-klik membuka tab/jendela baru:
 * halaman sekarang tidak berganti, jadi tidak ada alasan menutup menunya.
 * Enter keyboard (detail 0, tanpa modifier) ikut ditandai karena memang
 * berpindah halaman.
 */
function klikPindahHalaman(e: {
  button: number;
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
}): boolean {
  return (
    e.button !== 1 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey
  );
}

/** Satu item menu beserta turunannya, rekursif sampai kedalaman berapa pun. */
function NavListItem({
  item,
  depth,
  onNavigasiMulai,
}: {
  item: NavItem | NavChild;
  depth: number;
  /** Dipanggil setiap tautan diklik untuk berpindah halaman. */
  onNavigasiMulai: () => void;
}) {
  const pathname = usePathname();
  const layarSempit = useLayarSempit();
  const hasChildren = Boolean(item.children?.length);
  const [expanded, setExpanded] = useState(false);
  const isActive = pathname === item.href;

  if (!hasChildren) {
    return (
      <li>
        <Link
          href={item.href}
          className={isActive ? "active" : ""}
          aria-current={isActive ? "page" : undefined}
          onClick={(e) => {
            if (klikPindahHalaman(e)) onNavigasiMulai();
          }}
        >
          {item.label}
        </Link>
      </li>
    );
  }

  return (
    <li className={`dropdown dropdown-depth-${depth}`}>
      {/* Di desktop submenu terbuka dengan hover, jadi tautan ini tetap
          dinavigasi ke halaman induk. Di mobile tidak ada hover, sehingga klik
          akan mengubah state accordion. */}
      <Link
        href={item.href}
        className={isActive ? "active" : ""}
        aria-current={isActive ? "page" : undefined}
        aria-expanded={layarSempit ? expanded : undefined}
        aria-controls={
          layarSempit
            ? `submenu-${String(item.label).replace(/[^a-zA-Z0-9]+/g, "-").toLowerCase()}-${depth}`
            : undefined
        }
        onClick={(e) => {
          // Desktop: biarkan tautan dinavigasi (submenu sudah terbuka via hover).
          if (isDesktopNav()) {
            if (klikPindahHalaman(e)) onNavigasiMulai();
            return;
          }
          e.preventDefault();
          setExpanded((v) => !v);
        }}
      >
        <span>{item.label}</span>
        <i
          className={`bi ${
            depth === 0 ? "bi-chevron-down" : "bi-chevron-right"
          } toggle-dropdown`}
          aria-hidden="true"
        />
      </Link>

      <ul
        id={`submenu-${String(item.label).replace(/[^a-zA-Z0-9]+/g, "-").toLowerCase()}-${depth}`}
        className={expanded ? "show" : undefined}
      >
        {item.children!.map((child) => (
          <NavListItem
            key={child.label}
            item={child}
            depth={depth + 1}
            onNavigasiMulai={onNavigasiMulai}
          />
        ))}
      </ul>
    </li>
  );
}