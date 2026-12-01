import type { Role, SessionClaims } from "@/server/auth/session";
import { canEditContent, canManageUsers } from "@/server/auth/session";
import AdminNav from "@/components/admin/AdminNav";
import AdminBreadcrumb from "@/components/admin/AdminBreadcrumb";
import AdminMenuButton from "@/components/admin/AdminMenuButton";
import LogoutButton from "@/components/admin/LogoutButton";
import type { TableSummary } from "@/components/admin/types";

/**
 * Kerangka panel admin: sidebar di kiri, isi di kanan.
 *
 * Daftar tabel dan inbox dikirim dari server, bukan diambil lewat
 * `GET /api/v1/admin/tables`. Sumbernya sama dengan yang dipakai Route Handler,
 * jadi label dan daftar kolom di layar tidak bisa berbeda dari yang dibaca
 * server, dan sidebar muncul di HTML hasil render pertama tanpa perlu menunggu
 * permintaan peramban.
 */
export default function AdminShell({
  claims,
  tables,
  inboxKinds,
  unread,
  children,
}: {
  claims: SessionClaims;
  tables: readonly TableSummary[];
  inboxKinds: readonly { slug: string; label: string; icon: string }[];
  unread: number;
  children: React.ReactNode;
}) {
  return (
    <div className="admin-shell">
      <aside className="admin-side" id="admin-sidebar">
        <div className="admin-brand">
          <strong>Panel Admin</strong>
          <span>RSUD Contoh Sehat</span>
        </div>

        <AdminNav
          tables={tables}
          inboxKinds={inboxKinds}
          unread={unread}
          peran={claims.role}
          canEdit={canEditContent(claims.role)}
          canManageUsers={canManageUsers(claims.role)}
        />

        <div className="admin-brand admin-side-foot">
          <span>
            {claims.name} — {ROLE_LABEL[claims.role]}
          </span>
        </div>
      </aside>

      <div className="admin-main">
        {/* Skip-link publik dimatikan di panel, jadi panel perlu penggantinya.
            Tanpa ini, pemakai keyboard menabulasi seluruh sidebar sebelum
            sampai ke isi halaman. */}
        <a className="admin-skip" href="#admin-isi">Lewati menu ke isi</a>
        <div className="admin-top">
          <AdminMenuButton />
          <strong>Panel Admin</strong>
          <div className="admin-user">
            {/* Inisial nama sebagai avatar. Dibuat di server dari huruf
                pertama, jadi tidak butuh JavaScript dan tidak berkedip. */}
            <span className="admin-avatar" aria-hidden="true">
              {claims.name.charAt(0)}
            </span>
            <span className="admin-user-surel">{claims.email}</span>
            <span className="admin-role">{ROLE_LABEL[claims.role]}</span>
            <LogoutButton />
          </div>
        </div>

        <div className="admin-body" id="admin-isi">
          <AdminBreadcrumb tables={tables} inboxKinds={inboxKinds} />
          {children}
        </div>
      </div>
    </div>
  );
}

/** Nama peran yang tampil di layar, bukan nilai enum-nya. */
export const ROLE_LABEL: Record<Role, string> = {
  super_admin: "Super Admin",
  editor: "Editor",
  front_office: "Front Office",
};
