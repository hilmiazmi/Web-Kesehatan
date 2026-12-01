"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * Remah roti untuk panel admin.
 *
 * Panel tidak memakai `PageHeader` publik, jadi halaman admin tidak punya
 * penunjuk posisi selain judul. Remah ini dibangun dari `pathname`, sehingga
 * halaman baru tidak perlu mengirim prop apa pun. Nama tabel dan inbox diambil
 * dari daftar yang sama dengan sidebar, supaya labelnya tidak berbeda.
 */

const LABEL: Record<string, string> = {
  admin: "Panel Admin",
  records: "Isi situs",
  laporan: "Laporan",
  inbox: "Inbox",
  pengaturan: "Pengaturan situs",
  beds: "Kapasitas bed",
  users: "Pengguna",
  akun: "Akun saya",
  riwayat: "Riwayat perubahan",
  kunjungan: "Kunjungan",
  bpjs: "BPJS",
  dokter: "Dokter",
  pendapatan: "Pendapatan",
  ulasan: "Ulasan",
};

/** Slug yang tidak dikenal tetap bisa dibaca, misalnya `rawat-inap`. */
function dariSlug(slug: string): string {
  return slug
    .replace(/-/g, " ")
    .replace(/\b\w/g, (huruf) => huruf.toUpperCase());
}

export default function AdminBreadcrumb({
  tables,
  inboxKinds,
}: {
  tables: readonly { table: string; label: string }[];
  inboxKinds: readonly { slug: string; label: string }[];
}) {
  const pathname = usePathname();
  const bagian = pathname.split("/").filter(Boolean);

  const labelTabel = new Map(tables.map((t) => [t.table, t.label]));
  const labelInbox = new Map(inboxKinds.map((k) => [k.slug, k.label]));

  const jejak = bagian.map((slug, indeks) => {
    const label =
      bagian[indeks - 1] === "records"
        ? (labelTabel.get(slug) ?? dariSlug(slug))
        : bagian[indeks - 1] === "inbox"
          ? (labelInbox.get(slug) ?? dariSlug(slug))
          : (LABEL[slug] ?? dariSlug(slug));
    return { slug, label, href: `/${bagian.slice(0, indeks + 1).join("/")}` };
  });

  if (jejak.length === 0) return null;

  return (
    <nav className="admin-crumb" aria-label="Remah roti panel admin">
      <ol className="breadcrumb">
        {jejak.map((item, indeks) =>
          indeks === jejak.length - 1 ? (
            <li key={item.href} className="breadcrumb-item active" aria-current="page">
              {item.label}
            </li>
          ) : (
            <li key={item.href} className="breadcrumb-item">
              <Link href={item.href}>{item.label}</Link>
            </li>
          ),
        )}
      </ol>
    </nav>
  );
}
