// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import DoctorSearchCard from "@/components/home/DoctorSearchCard";

/**
 * Regresi hidrasi widget "Cari Jadwal Dokter".
 *
 * Saat database gagal dan snapshot dipakai, `GET /api/v1/doctors` selesai
 * dalam hitungan milidetik - bisa sebelum React selesai meng-hidrasi halaman.
 * Dulu penanda "sudah hidrasi" memakai `useSyncExternalStore`, yang pada
 * hidrasi React 19 mengambil snapshot klien lebih awal. Akibatnya `<select>`
 * di klien memakai status data sungguhan sementara HTML server masih
 * menonaktifkannya, dan React melaporkan `disabled={true}` vs `null`.
 *
 * Tes ini memaksa balapan itu: respons API sudah tiba, tetapi timer penanda
 * hidrasi belum dijalankan. Field harus tetap dinonaktifkan sampai timernya
 * berjalan.
 */
const dokterContoh = [
  {
    id: "dokter-1",
    full_name: "Aditya Pranata",
    title: "dr. Sp.A",
    specialty: "Anak",
  },
];

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("DoctorSearchCard saat hidrasi", () => {
  it("tetap menonaktifkan pilihan walau respons API tiba lebih dulu", async () => {
    vi.useFakeTimers();
    const ambil = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ data: dokterContoh }),
    }));
    vi.stubGlobal("fetch", ambil);

    render(<DoctorSearchCard />);

    // Tunggu microtask fetch selesai, tapi jangan jalankan timer penanda.
    // Ini jendela tempat bug lama muncul.
    await act(async () => {});
    expect(ambil).toHaveBeenCalled();

    const spesialis = screen.getByLabelText("Spesialis");
    expect(spesialis).toBeDisabled();
    expect(spesialis).toHaveTextContent("Anak");

    await act(async () => {
      vi.runAllTimers();
    });
    expect(spesialis).toBeEnabled();
  });

  it("tidak menulis Memuat pada pilihan hari sebelum dokter dipilih", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ data: dokterContoh }),
    })));

    render(<DoctorSearchCard />);
    await act(async () => {});

    // Keadaan awal jadwal memang "memuat", tetapi belum ada dokter dipilih.
    // Sebelum perbaikan, urutan pengecekan membuat pesannya jadi "Memuat...",
    // padahal halaman /jadwal-dokter memakai "Pilih dokter dahulu".
    const hari = screen.getByLabelText("Pilihan Hari");
    expect(hari).toHaveTextContent("Pilih dokter dahulu");
    expect(hari).not.toHaveTextContent("Memuat...");
  });
});
