import type { Metadata } from "next";
import { notFound } from "next/navigation";
import InboxManager from "@/components/admin/InboxManager";
import { inboxLabel } from "@/lib/admin-inbox-label";
import { dbOrNull } from "@/server/db/client";
import { listInbox, parseKind } from "@/server/admin/inbox";

type Konteks = { params: Promise<{ kind: string }> };

export async function generateMetadata({ params }: Konteks): Promise<Metadata> {
  const { kind } = await params;
  const label = inboxLabel(kind);
  return {
    title: `Inbox ${label}`,
    description: `Daftar ${label.toLowerCase()} yang masuk di panel admin.`,
  };
}

/**
 * Satu halaman inbox untuk satu jenis pengajuan.
 *
 * Data diambil di server (Server Component) dan dikirim ke `InboxManager`
 * sebagai nilai awal, sehingga halaman langsung menampilkan isi pada muat
 * pertama tanpa menunggu `useEffect` di client. Ini mencegah tampilan kosong
 * saat muat ulang halaman secara penuh (full page reload).
 *
 * Specnya dibaca dari `parseKind` yang sama dengan yang dipakai Route Handler
 * inbox, lalu dikirim ke `InboxManager`. Kolom yang ditampilkan adalah kolom
 * pencarian jenis itu, yaitu kolom yang menurut backend paling berarti.
 */
export default async function AdminInboxPage({ params }: Konteks) {
  const { kind } = await params;
  const jenis = parseKind(kind);
  if (jenis === undefined) notFound();

  const label = inboxLabel(jenis.slug);

  // Ambil data di server supaya tersedia pada first render. Kalau database
  // tidak tersedia (mode snapshot), InboxManager akan mulai kosong dan fetch
  // sendiri di client saat bisa.
  let items: Record<string, unknown>[] = [];
  let total = 0;
  const db = dbOrNull();
  if (db !== null) {
    try {
      const hasil = (await listInbox(db, jenis, {
        status: null,
        page: 1,
        pageSize: 25,
        search: null,
      })) as { items?: Record<string, unknown>[]; total?: number };
      items = hasil.items ?? [];
      total = hasil.total ?? 0;
    } catch {
      // Gagal ambil data server: biarkan InboxManager menangani sendiri.
    }
  }

  return (
    <div>
      <h1 className="mb-3">Inbox {label}</h1>
      <InboxManager
        slug={jenis.slug}
        label={label}
        kolom={[...jenis.searchColumns]}
        statuses={[...jenis.statuses]}
        hasStatus={jenis.hasStatus}
        initialItems={items}
        initialTotal={total}
      />
    </div>
  );
}
