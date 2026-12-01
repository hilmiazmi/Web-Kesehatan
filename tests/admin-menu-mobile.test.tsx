/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Panel admin pada layar sempit.
 *
 * Tombol menu, latar penutup, Escape, dan fokus kembali perlu diuji sungguhan:
 * CSS saja tidak bisa membuktikan bahwa panel tertutup bisa dibuka, atau bahwa
 * fokus tidak melompat ke halaman saat komponen pertama kali dirender.
 */

const { keadaan } = vi.hoisted(() => ({ keadaan: { path: "/admin/laporan/kunjungan" } }));
vi.mock("next/navigation", () => ({ usePathname: () => keadaan.path }));

import AdminMenuButton from "@/components/admin/AdminMenuButton";
import AdminBreadcrumb from "@/components/admin/AdminBreadcrumb";

beforeEach(() => {
  keadaan.path = "/admin/laporan/kunjungan";
  document.body.className = "";
});

afterEach(() => {
  cleanup();
  document.body.className = "";
  vi.restoreAllMocks();
});

describe("AdminMenuButton", () => {
  it("membuka dan menutup panel lewat tombol", () => {
    render(<AdminMenuButton />);
    const tombol = screen.getByRole("button", { name: "Buka menu panel admin" });

    expect(tombol.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(tombol);
    expect(tombol.getAttribute("aria-expanded")).toBe("true");
    expect(document.body.classList.contains("admin-menu-terbuka")).toBe(true);

    fireEvent.click(tombol);
    expect(tombol.getAttribute("aria-expanded")).toBe("false");
    expect(document.body.classList.contains("admin-menu-terbuka")).toBe(false);
  });

  it("Escape menutup panel dan mengembalikan fokus ke tombol", () => {
    render(<AdminMenuButton />);
    const tombol = screen.getByRole("button", { name: "Buka menu panel admin" });

    fireEvent.click(tombol);
    fireEvent.keyDown(document, { key: "Escape" });

    expect(tombol.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(tombol);
  });

  it("latar penutup menutup panel", () => {
    render(<AdminMenuButton />);
    fireEvent.click(screen.getByRole("button", { name: "Buka menu panel admin" }));
    fireEvent.click(document.querySelector(".admin-menu-backdrop")!);

    expect(document.body.classList.contains("admin-menu-terbuka")).toBe(false);
  });

  it("berpindah halaman menutup panel", () => {
    const { rerender } = render(<AdminMenuButton />);
    fireEvent.click(screen.getByRole("button", { name: "Buka menu panel admin" }));

    keadaan.path = "/admin/pengaturan";
    rerender(<AdminMenuButton />);

    expect(document.body.classList.contains("admin-menu-terbuka")).toBe(false);
  });

  it("tidak memindahkan fokus saat render pertama", () => {
    render(<AdminMenuButton />);
    expect(document.activeElement).not.toBe(
      screen.getByRole("button", { name: "Buka menu panel admin" }),
    );
  });
});

describe("AdminBreadcrumb", () => {
  it("menyusun jejak dari pathname dan menandai halaman aktif", () => {
    render(
      <AdminBreadcrumb
        tables={[{ table: "articles", label: "Berita" }]}
        inboxKinds={[{ slug: "feedbacks", label: "Kritik-Saran" }]}
      />,
    );

    const item = screen.getAllByRole("listitem");
    expect(item.map((li) => li.textContent)).toEqual([
      "Panel Admin",
      "Laporan",
      "Kunjungan",
    ]);
    expect(screen.getByText("Kunjungan").getAttribute("aria-current")).toBe("page");
    // "Laporan" adalah nama kelompok, bukan halaman. Kalau dibuat sebagai
    // tautan, Next.js mem-prefetch `/admin/laporan` yang tidak ada dan konsol
    // peramban mencatat 404 di setiap halaman laporan.
    expect(screen.queryByRole("link", { name: "Laporan" })).toBeNull();
    expect(screen.getByText("Laporan").tagName).toBe("LI");
  });

  it("memakai label tabel dan inbox dari daftar sidebar", () => {
    keadaan.path = "/admin/records/articles";
    render(
      <AdminBreadcrumb
        tables={[{ table: "articles", label: "Berita" }]}
        inboxKinds={[{ slug: "feedbacks", label: "Kritik-Saran" }]}
      />,
    );
    expect(screen.getByText("Berita")).toBeTruthy();

    keadaan.path = "/admin/inbox/feedbacks";
    render(
      <AdminBreadcrumb
        tables={[{ table: "articles", label: "Berita" }]}
        inboxKinds={[{ slug: "feedbacks", label: "Kritik-Saran" }]}
      />,
    );
    expect(screen.getAllByText("Kritik-Saran").length).toBeGreaterThan(0);
  });
});
