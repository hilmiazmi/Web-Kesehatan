"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { jejakRemah } from "@/lib/admin-remah";

/**
 * Remah roti untuk panel admin.
 *
 * Panel tidak memakai `PageHeader` publik, jadi halaman admin tidak punya
 * penunjuk posisi selain judul. Remah ini dibangun dari `pathname`, sehingga
 * halaman baru tidak perlu mengirim prop apa pun. Nama tabel dan inbox diambil
 * dari daftar yang sama dengan sidebar, supaya labelnya tidak berbeda.
 *
 * Aturan tautannya ada di `jejakRemah`, termasuk alasan kenapa `/admin/records`
 * tidak boleh dibuat sebagai tautan.
 */
export default function AdminBreadcrumb({
  tables,
  inboxKinds,
}: {
  tables: readonly { table: string; label: string }[];
  inboxKinds: readonly { slug: string; label: string }[];
}) {
  const pathname = usePathname();
  const jejak = jejakRemah(
    pathname,
    new Map(tables.map((t) => [t.table, t.label])),
    new Map(inboxKinds.map((k) => [k.slug, k.label])),
  );

  if (jejak.length === 0) return null;

  return (
    <nav className="admin-crumb" aria-label="Remah roti panel admin">
      <ol className="breadcrumb">
        {jejak.map((item, indeks) => {
          const terakhir = indeks === jejak.length - 1;
          if (item.tautan) {
            return (
              <li key={item.href} className="breadcrumb-item">
                <Link href={item.href}>{item.label}</Link>
              </li>
            );
          }
          return (
            <li
              key={item.href}
              className={`breadcrumb-item${terakhir ? " active" : " text-body-secondary"}`}
              aria-current={terakhir ? "page" : undefined}
              suppressHydrationWarning
            >
              {item.label}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
