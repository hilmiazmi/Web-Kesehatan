// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import TicketCheckForm from "@/components/forms/ticket-check-form";

/**
 * Form cek tiket dipilih untuk diuji karena dua hal yang tidak bisa dijamin
 * mata: alamat endpoint yang dipanggil dan pemetaan kode status HTTP ke tiga
 * keadaan hasil. Tampilan contoh sengaja diuji terpisah dari hasil fetch supaya
 * kode fiktif tidak bisa menyamar sebagai status sungguhan.
 */

const KODE = "KS-AB3K7M2P";

function respon(status: number, isi: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => isi,
  } as Response;
}

function hasilSungguhan(container: HTMLElement): HTMLElement {
  const daerah = container.querySelector(".ct-hasil");
  if (!daerah) throw new Error("Daerah hasil sungguhan tidak ditemukan");
  return daerah as HTMLElement;
}

describe("TicketCheckForm", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("menolak kode kosong dan menyebut masalah beserta perbaikannya", () => {
    const ambil = vi.fn();
    vi.stubGlobal("fetch", ambil);
    const { container } = render(<TicketCheckForm />);

    fireEvent.click(screen.getByRole("button", { name: "Periksa kode" }));

    const galat = screen.getByRole("alert");
    expect(galat).toHaveTextContent("Kode belum diisi");
    expect(galat).toHaveTextContent("Tulis kode yang kami kirim ke email Anda");
    expect(ambil).not.toHaveBeenCalled();
    expect(hasilSungguhan(container).querySelector(".ct-panel")).toBeNull();
  });

  it("memanggil endpoint sungguhan dan menampilkan hasil yang diterima", async () => {
    const ambil = vi.fn().mockResolvedValue(
      respon(200, {
        data: {
          ticket_code: KODE,
          status: "in_progress",
          created_at: "2026-11-28T02:12:00Z",
          updated_at: "2026-11-28T03:40:00Z",
        },
      }),
    );
    vi.stubGlobal("fetch", ambil);
    const { container } = render(<TicketCheckForm />);

    fireEvent.change(screen.getByLabelText("Kode tiket"), {
      target: { value: " ks-ab3k7m2p " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Periksa kode" }));

    await waitFor(() => {
      expect(hasilSungguhan(container).querySelector(".ct-panel")).not.toBeNull();
    });

    expect(ambil).toHaveBeenCalledWith(
      `/api/v1/tickets/feedbacks/${KODE}`,
      { headers: { accept: "application/json" } },
    );

    const hasil = within(hasilSungguhan(container));
    expect(hasil.getByText("Sedang diproses")).toBeInTheDocument();
    expect(hasil.getByText(KODE)).toBeInTheDocument();
    expect(hasil.getByText("28/11 09.12")).toBeInTheDocument();
    expect(hasil.getByText("28/11 10.40")).toBeInTheDocument();
    expect(hasil.getByText("Balasan akhir — belum kami kirim.")).toBeInTheDocument();
  });

  it("menampilkan tiga saran pemulihan saat tiket tidak ditemukan", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(respon(404, { error: {} })));
    const { container } = render(<TicketCheckForm />);

    fireEvent.change(screen.getByLabelText("Kode tiket"), { target: { value: KODE } });
    fireEvent.click(screen.getByRole("button", { name: "Periksa kode" }));

    await waitFor(() => {
      expect(hasilSungguhan(container)).toHaveTextContent("Kode ini belum kami temukan.");
    });

    const hasil = within(hasilSungguhan(container));
    expect(hasil.getByRole("list")).toBeInTheDocument();
    expect(hasil.getAllByRole("listitem")).toHaveLength(3);
    expect(hasil.getByText(/tanda hubungnya/)).toBeInTheDocument();
    expect(hasil.getByText(/email balasan/)).toBeInTheDocument();
    expect(hasil.getByText(/sepuluh menit/)).toBeInTheDocument();
  });

  it("mengatakan terus terang bila database belum tersedia", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(respon(503, { error: {} })));
    const { container } = render(<TicketCheckForm />);

    fireEvent.change(screen.getByLabelText("Kode tiket"), { target: { value: KODE } });
    fireEvent.click(screen.getByRole("button", { name: "Periksa kode" }));

    await waitFor(() => {
      expect(hasilSungguhan(container)).toHaveTextContent(
        "Keadaan ini memang tidak bisa dicek sekarang.",
      );
    });

    const hasil = within(hasilSungguhan(container));
    expect(hasil.getByText(/tidak akan mengarang status/)).toBeInTheDocument();
    expect(hasil.getByText(/menjawab 503/)).toBeInTheDocument();
  });

  it("menyertakan perbaikan pada galat pembatas laju dan galat umum", async () => {
    const ambil = vi
      .fn()
      .mockResolvedValueOnce(respon(429, { error: { message: "Terlalu banyak permintaan." } }))
      // Bentuk ini sama persis dengan respons API sungguhan: alasan ada di
      // `fields.code`, sedangkan `message` hanya kalimat generik.
      .mockResolvedValueOnce(
        respon(422, {
          error: {
            code: "VALIDATION_FAILED",
            message: "Periksa kembali isian formulir.",
            fields: { code: "Format kode tiket tidak dikenali." },
          },
        }),
      );
    vi.stubGlobal("fetch", ambil);
    render(<TicketCheckForm />);

    const kolom = screen.getByLabelText("Kode tiket");
    fireEvent.change(kolom, { target: { value: KODE } });
    fireEvent.click(screen.getByRole("button", { name: "Periksa kode" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Tunggu sebentar");
    });
    expect(screen.getByRole("alert")).toHaveTextContent("tekan Periksa kode lagi");

    fireEvent.click(screen.getByRole("button", { name: "Periksa kode" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Format kode tiket tidak dikenali");
    });
    expect(screen.getByRole("alert")).toHaveTextContent("Periksa kembali kode lalu coba lagi");
  });

  it("menyebut masalah koneksi saat permintaan gagal", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    const { container } = render(<TicketCheckForm />);

    fireEvent.change(screen.getByLabelText("Kode tiket"), { target: { value: KODE } });
    fireEvent.click(screen.getByRole("button", { name: "Periksa kode" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Tidak bisa menghubungi server");
    });
    expect(screen.getByRole("alert")).toHaveTextContent("tekan Periksa kode lagi");
    expect(hasilSungguhan(container).querySelector(".ct-panel")).toBeNull();
  });

  it.each([
    ["new", "Baru"],
    ["in_progress", "Sedang diproses"],
    ["resolved", "Selesai"],
    ["rejected", "Ditolak"],
  ])("menampilkan label %s sebagai %s", async (status, label) => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        respon(200, {
          data: {
            ticket_code: KODE,
            status,
            created_at: "2026-11-28T02:12:00Z",
            updated_at: "2026-11-28T03:40:00Z",
          },
        }),
      ),
    );
    const { container } = render(<TicketCheckForm />);

    fireEvent.change(screen.getByLabelText("Kode tiket"), { target: { value: KODE } });
    fireEvent.click(screen.getByRole("button", { name: "Periksa kode" }));

    await waitFor(() => {
      const status = within(hasilSungguhan(container))
        .getAllByText(label)
        .map((el) => el.closest(".ct-status"))
        .find((el) => el !== null);
      expect(status).not.toBeUndefined();
    });
  });

  it("mengatakan tiket sudah ditutup untuk status selesai dan ditolak", async () => {
    for (const status of ["resolved", "rejected"]) {
      cleanup();
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(
          respon(200, {
            data: {
              ticket_code: KODE,
              status,
              created_at: "2026-11-28T02:12:00Z",
              updated_at: "2026-11-28T03:40:00Z",
            },
          }),
        ),
      );
      const { container } = render(<TicketCheckForm />);

      fireEvent.change(screen.getByLabelText("Kode tiket"), { target: { value: KODE } });
      fireEvent.click(screen.getByRole("button", { name: "Periksa kode" }));

      await waitFor(() => {
        expect(hasilSungguhan(container)).toHaveTextContent("Tiket sudah ditutup");
      });
    }
  });

  it("memisahkan panel contoh berlabel dari hasil fetch sungguhan", () => {
    const { container } = render(<TicketCheckForm />);

    const contoh = screen.getByRole("region", {
      name: "Contoh tampilan hasil pengecekan, bukan data sungguhan",
    });
    expect(within(contoh).getByText("Contoh tampilan, bukan data sungguhan")).toBeInTheDocument();
    expect(within(contoh).getByText("Contoh")).toBeInTheDocument();
    expect(within(contoh).getByText(/contoh fiktif/)).toBeInTheDocument();

    // Sebelum ada pengecekan, daerah hasil sungguhan harus benar-benar kosong.
    expect(hasilSungguhan(container).querySelector(".ct-panel")).toBeNull();

    fireEvent.click(within(contoh).getByRole("button", { name: "Tidak ditemukan" }));
    expect(within(contoh).getByText("Kode ini belum kami temukan.")).toBeInTheDocument();
    expect(hasilSungguhan(container).querySelector(".ct-panel")).toBeNull();
  });
});
