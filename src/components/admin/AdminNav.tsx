"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import type { TableSummary } from "@/components/admin/types";
import type { Role } from "@/server/auth/session";

/**
 * Sidebar panel admin.
 *
 * Penandaan halaman aktif memakai `usePathname()`, bukan menerima nama
 * halaman sebagai prop. Alasannya, setiap halaman harus mengingat nama
 * segmentnya dan mencocokkannya sendiri; kalau pencocokan dilakukan di sini
 * dari `pathname`, ada satu tempat saja yang harus benar dan tidak ada
 * halaman yang bisa lupa mengirim prop-nya.
 */
export default function AdminNav({
  tables,
  inboxKinds,
  unread,
  peran,
  canEdit,
  canManageUsers,
}: {
  tables: readonly TableSummary[];
  inboxKinds: readonly { slug: string; label: string; icon: string }[];
  unread: number;
  /** Peran pemakai, hanya dipakai untuk menyembunyikan menu khusus super admin. */
  peran: Role;
  canEdit: boolean;
  canManageUsers: boolean;
}) {
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);

  // Di layar sempit daftar nav berada dalam kotak gulir 168px. Tanpa ini,
  // halaman yang dibuka bisa aktif di luar area yang terlihat, sehingga
  // pengguna tidak tahu sedang berada di menu mana.
  useEffect(() => {
    const aktif = navRef.current?.querySelector('[aria-current="page"]');
    if (aktif instanceof HTMLElement) aktif.scrollIntoView({ block: "nearest" });
  }, [pathname]);

  return (
    <nav ref={navRef} className="admin-nav" aria-label="Menu panel admin">
      <Butir href="/admin" pathname={pathname} exactly>
        <i className="bi bi-speedometer2" aria-hidden="true" />
        Dasbor
      </Butir>

      {canEdit ? (
        <>
          <div className="admin-nav-group">Konten</div>
          {tables.map((t) => (
            <Butir key={t.table} href={`/admin/records/${t.table}`} pathname={pathname}>
              <i className={`bi ${t.icon}`} aria-hidden="true" />
              {t.label}
            </Butir>
          ))}
          {/*
            Menu terpisah, bukan tabel di registry. Kapasitas bed bukan isi
            konten: ruangnya sudah ada dan tidak bisa ditambah dari panel,
            karena server mencocokkan baris berdasarkan nama ruang dan kelas.
          */}
          <Butir href="/admin/beds" pathname={pathname}>
            <i className="bi bi-hospital" aria-hidden="true" />
            Kapasitas Bed
          </Butir>
          {/* Pengaturan situs butuh `canEditContent` yang sama dengan
              `PUT /api/v1/admin/settings`, jadi ia satu blok dengan kapasitas
              bed: peran yang salah tidak akan melihat tautan ke halaman
              yang halamannya hanya menampilkan permintaan. */}
          <Butir href="/admin/pengaturan" pathname={pathname}>
            <i className="bi bi-sliders" aria-hidden="true" />
            Pengaturan Situs
          </Butir>
        </>
      ) : null}

      <div className="admin-nav-group">
        Inbox
        {/* Badge angka di label grup, bukan hanya teks total di bawah. Angka
            yang menunggu harus terlihat tanpa menggulir ke ujung daftar. */}
        {unread > 0 ? <span className="admin-badge">{unread}</span> : null}
      </div>
      {inboxKinds.map((k) => (
        <Butir key={k.slug} href={`/admin/inbox/${k.slug}`} pathname={pathname}>
          <i className={`bi ${k.icon}`} aria-hidden="true" />
          {k.label}
        </Butir>
      ))}

      {/* Laporan memakai izin `canEditContent` yang sama dengan halamannya.
          Datanya berisi nama pasien dan estimasi pendapatan, jadi tautan ini
          tidak ditampilkan ke peran yang hanya menangani antrean. */}
      {canEdit ? (
        <>
          <div className="admin-nav-group">Laporan</div>
          <Butir href="/admin/laporan/kunjungan" pathname={pathname}>
            <i className="bi bi-calendar2-check" aria-hidden="true" />
            Rekap Kunjungan
          </Butir>
          <Butir href="/admin/laporan/bpjs" pathname={pathname}>
            <i className="bi bi-people" aria-hidden="true" />
            Riwayat BPJS
          </Butir>
          <Butir href="/admin/laporan/dokter" pathname={pathname}>
            <i className="bi bi-person-badge" aria-hidden="true" />
            Dokter Terbanyak
          </Butir>
          <Butir href="/admin/laporan/pendapatan" pathname={pathname}>
            <i className="bi bi-cash-coin" aria-hidden="true" />
            Estimasi Pendapatan
          </Butir>
          <Butir href="/admin/laporan/ulasan" pathname={pathname}>
            <i className="bi bi-star" aria-hidden="true" />
            Ulasan Pasien
          </Butir>
        </>
      ) : null}

      {/* Akun tidak ikut ke daftar tabel konten. Halamannya butuh
          `canManageUsers`, bukan `canEditContent`, jadi tautan ini hanya
          ditampilkan ke peran yang benar-benar boleh mengelola akun. */}
      {canManageUsers ? (
        <Butir href="/admin/akun" pathname={pathname}>
          <i className="bi bi-shield-lock" aria-hidden="true" />
          Akun Panel
        </Butir>
      ) : null}

      {/* Riwayat hanya untuk super_admin, sama seperti endpoint yang
          membacanya. Peran lain tidak melihat tautan ke halaman yang isinya
          akan dialihkan kembali ke dasbor. */}
      {peran === "super_admin" ? (
        <Butir href="/admin/riwayat" pathname={pathname}>
          <i className="bi bi-clock-history" aria-hidden="true" />
          Riwayat
        </Butir>
      ) : null}

      {unread > 0 ? (
        <div className="admin-nav-group">Total belum ditangani: {unread}</div>
      ) : null}
    </nav>
  );
}

/** Satu tautan sidebar, dengan penandaan kalau sedang dibuka. */
function Butir({
  href,
  pathname,
  exactly,
  children,
}: {
  href: string;
  pathname: string;
  exactly?: boolean;
  children: React.ReactNode;
}) {
  const aktif = exactly ? pathname === href : pathname.startsWith(href);
  return (
    // `prefetch={false}` bukan optimasi kecil. Sidebar punya puluhan tautan
    // dan semuanya halaman Server Component yang membaca database. Tanpa ini
    // satu kali buka dasbor memicu 20+ render RSC sekaligus (terukur di
    // produksi), dan di VPS 2 GB badai itu membuat halaman terasa kosong saat
    // dimuat ulang. Navigasi tetap instan karena Next.js mengambil RSC saat
    // tautan diklik.
    <Link
      className="admin-nav-link"
      href={href}
      prefetch={false}
      aria-current={aktif ? "page" : undefined}
    >
      {children}
    </Link>
  );
}
