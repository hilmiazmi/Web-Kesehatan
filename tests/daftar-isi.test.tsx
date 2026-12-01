// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import DaftarIsi from "@/components/berita/DaftarIsi";
import type { ItemDaftarIsi } from "@/lib/artikel-toc";

const butir: ItemDaftarIsi[] = [
  { id: "pertama", label: "Bagian pertama", level: 2 },
  { id: "kedua", label: "Bagian kedua", level: 2 },
  { id: "anak", label: "Bagian anak", level: 3 },
];

describe("DaftarIsi", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("tidak merender apa pun tanpa butir", () => {
    const { container } = render(<DaftarIsi items={[]} />);

    expect(container.firstChild).toBeNull();
  });

  it("merender navigasi bertautan dengan butir pertama sebagai aktif", () => {
    pasangObserver();
    render(<DaftarIsi items={butir} />);

    expect(
      screen.getByRole("navigation", { name: "Daftar isi artikel" }),
    ).toBeInTheDocument();

    const tautan = screen.getAllByRole("link");
    expect(tautan).toHaveLength(3);
    expect(tautan[0]).toHaveAttribute("href", "#pertama");
    expect(tautan[0]).toHaveAttribute("aria-current", "location");
    expect(tautan[1]).not.toHaveAttribute("aria-current");
    expect(screen.getByText("Bagian anak").closest("li")).toHaveClass(
      "artikel-toc-butir--tingkat-3",
    );
  });

  it("memindahkan penanda aktif saat observer melaporkan heading bersilang", () => {
    const observer = pasangObserver();
    render(<DaftarIsi items={butir} />);

    const target = document.createElement("h2");
    target.id = "kedua";
    document.body.appendChild(target);

    expect(observer.callback).not.toBeNull();

    act(() => {
      observer.callback?.(
        [
          {
            isIntersecting: true,
            target,
          } as unknown as IntersectionObserverEntry,
        ],
        {} as IntersectionObserver,
      );
    });

    const tautan = screen.getAllByRole("link");
    expect(tautan[1]).toHaveAttribute("aria-current", "location");
    expect(tautan[0]).not.toHaveAttribute("aria-current");
    target.remove();
  });

  it("memindahkan penanda aktif saat tautan diklik", () => {
    pasangObserver();
    render(<DaftarIsi items={butir} />);

    fireEvent.click(screen.getByRole("link", { name: "Bagian kedua" }));

    expect(screen.getByRole("link", { name: "Bagian kedua" })).toHaveAttribute(
      "aria-current",
      "location",
    );
  });

  it("melepaskan observer ketika komponen dibongkar", () => {
    const observer = pasangObserver();
    const { unmount } = render(<DaftarIsi items={butir} />);

    unmount();
    expect(observer.disconnect).toHaveBeenCalled();
  });

  it("memilih entri terakhir saat beberapa heading bersilang", () => {
    const observer = pasangObserver();
    render(<DaftarIsi items={butir} />);

    const pertama = document.createElement("h2");
    pertama.id = "pertama";
    const kedua = document.createElement("h2");
    kedua.id = "kedua";
    document.body.append(pertama, kedua);

    act(() => {
      observer.callback?.(
        [
          { isIntersecting: true, target: pertama },
          { isIntersecting: true, target: kedua },
        ] as unknown as IntersectionObserverEntry[],
        {} as IntersectionObserver,
      );
    });

    expect(screen.getByRole("link", { name: "Bagian kedua" })).toHaveAttribute(
      "aria-current",
      "location",
    );
    pertama.remove();
    kedua.remove();
  });
});

/** Pemalsu IntersectionObserver supaya callback bisa dipicu dari tes. */
function pasangObserver() {
  let callback: IntersectionObserverCallback | null = null;
  let disconnect = vi.fn();

  // Kelas nyata, bukan arrow function: komponen memakai `new`, dan Vitest 5
  // menolak mock dengan implementasi arrow sebagai konstruktor.
  class Observer {
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();

    constructor(cb: IntersectionObserverCallback) {
      callback = cb;
      disconnect = this.disconnect;
    }
  }
  vi.stubGlobal("IntersectionObserver", Observer);

  return {
    get callback(): IntersectionObserverCallback | null {
      return callback;
    },
    get disconnect() {
      return disconnect;
    },
  };
}
