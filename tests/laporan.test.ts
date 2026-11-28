import { describe, expect, it } from "vitest";
import {
  dokterTerbanyak,
  estimasiPendapatan,
  rekapKunjunganSetahun,
  riwayatBpjs,
  ringkasanUlasan,
  rupiah,
} from "@/server/admin/laporan";
import type { Db } from "@/server/db/client";

/**
 * Kueri laporan diuji lewat baris palsu, tanpa PostgreSQL.
 *
 * Yang ingin dikunci bukan syntaks SQL-nya, melainkan pemetaan hasilnya:
 * PostgreSQL mengirim `count`/`sum` sebagai string, `null` berarti "belum ada
 * data" dan bukan nol, serta label bulan harus dibaca orang. Kalau salah satu
 * terlewat, panel menampilkan "3+4 = 34" atau bulan yang tidak dikenali.
 */
function dbDengan(...kumpulanBaris: unknown[][]): Db {
  let indeks = 0;
  return {
    execute: async () => kumpulanBaris[indeks++] ?? [],
  } as unknown as Db;
}

describe("rekapKunjunganSetahun", () => {
  it("menjumlah deret bulan dan menerjemahkan label", async () => {
    const hasil = await rekapKunjunganSetahun(
      dbDengan(
        [
          { bulan: "2026-10", jumlah: "5" },
          { bulan: "2026-11", jumlah: 0 },
        ],
        [
          { label: "confirmed", jumlah: "4" },
          { label: "pending", jumlah: "1" },
        ],
        [{ label: "Penyakit Dalam", jumlah: "5" }],
      ),
      "2026-10-01",
      "2026-11-28",
    );

    expect(hasil.total).toBe(5);
    expect(hasil.perBulan).toEqual([
      { bulan: "2026-10", label: "Okt 2026", total: 5 },
      { bulan: "2026-11", label: "Nov 2026", total: 0 },
    ]);
    expect(hasil.perStatus[0]).toEqual({ label: "confirmed", total: 4 });
    expect(hasil.perPoliklinik[0]).toEqual({ label: "Penyakit Dalam", total: 5 });
  });
});

describe("riwayatBpjs", () => {
  it("menggabungkan rawat jalan dan inap, lalu mengurutkan tanggal", async () => {
    const hasil = await riwayatBpjs(
      dbDengan(
        [
          {
            jenis: "Rawat jalan",
            kode: "RJ-1",
            pasien: "Sari",
            tanggal: "2026-10-02",
            unit: "Penyakit Dalam",
            status: "confirmed",
          },
        ],
        [
          {
            jenis: "Rawat inap",
            kode: "RI-1",
            pasien: "Andi",
            tanggal: "2026-11-10",
            unit: "regular",
            status: "pending",
          },
          {
            jenis: "Rawat inap",
            kode: "RI-2",
            pasien: "Sari",
            tanggal: "2026-09-01",
            unit: "private",
            status: "confirmed",
          },
        ],
      ),
      "2026-09-01",
      "2026-11-28",
    );

    expect(hasil.total).toBe(3);
    // Dihitung dari nama, bukan NIK: NIK di database selalu 16 angka nol.
    expect(hasil.namaBerbeda).toBe(2);
    expect(hasil.daftar.map((b) => b.kode)).toEqual(["RI-1", "RJ-1", "RI-2"]);
  });
});

describe("dokterTerbanyak", () => {
  it("mengubah jumlah berbentuk string menjadi angka", async () => {
    const hasil = await dokterTerbanyak(
      dbDengan(
        [
          { dokter: "dr. A", spesialisasi: "Penyakit Dalam", jumlah: "12" },
          { dokter: "dr. B", spesialisasi: "Tanpa spesialisasi", jumlah: "9" },
        ],
        [{ label: "Penyakit Dalam", jumlah: "12" }],
      ),
      "2026-01-01",
      "2026-11-28",
    );

    expect(hasil.daftar[0]).toEqual({
      dokter: "dr. A",
      spesialisasi: "Penyakit Dalam",
      total: 12,
    });
    expect(hasil.perSpesialisasi[0]).toEqual({ label: "Penyakit Dalam", total: 12 });
  });
});

describe("estimasiPendapatan", () => {
  it("menggabungkan dua sumber per bulan dan membedakan null dari nol", async () => {
    const hasil = await estimasiPendapatan(
      dbDengan(
        [
          { bulan: "2026-10", jumlah: "1500000.00" },
          { bulan: "2026-11", jumlah: null },
        ],
        [
          { bulan: "2026-10", jumlah: "2800000.00" },
          { bulan: "2026-11", jumlah: "0" },
        ],
      ),
      "2026-10-01",
      "2026-11-28",
    );

    expect(hasil.perBulan.map((b) => b.bulan)).toEqual(["2026-10", "2026-11"]);
    expect(hasil.perBulan[0]).toMatchObject({ mcu: 1500000, inap: 2800000, total: 4300000 });
    expect(hasil.perBulan[1]).toMatchObject({ mcu: 0, inap: 0, total: 0 });
    expect(hasil.totalMcu).toBe(1500000);
    expect(hasil.totalInap).toBe(2800000);
    expect(hasil.total).toBe(4300000);
  });

  it("menampilkan rupiah dengan pemisah Indonesia", () => {
    expect(rupiah(1500000)).toContain("1.500.000");
  });
});

describe("ringkasanUlasan", () => {
  it("mengelompokkan skor 1-2, 3, dan 4-5 serta menyiapkan daftar komentar", async () => {
    const hasil = await ringkasanUlasan(
      dbDengan([
        { kode: "S-1", tanggal: "2026-11-02", unit: "IGD", skor: "1", komentar: "Lama" },
        { kode: "S-2", tanggal: "2026-11-03", unit: "Poli", skor: "3", komentar: null },
        { kode: "S-3", tanggal: "2026-10-20", unit: "Poli", skor: "4", komentar: "Ramah" },
        { kode: "S-4", tanggal: "2026-10-21", unit: "IGD", skor: "5", komentar: "Cepat" },
      ]),
      "2026-06-01",
      "2026-11-28",
    );

    expect(hasil.total).toBe(4);
    expect(hasil.negatif).toBe(1);
    expect(hasil.netral).toBe(1);
    expect(hasil.positif).toBe(2);
    expect(hasil.daftarNegatif.map((b) => b.kode)).toEqual(["S-1"]);
    expect(hasil.daftarPositif.map((b) => b.kode)).toEqual(["S-4", "S-3"]);
    expect(hasil.daftarPositif[1].komentar).toBe("Ramah");
    // Empat bulan pertama sengaja tetap tampil dengan nol supaya grafik tidak
    // melompati masa ketika tidak ada respons survei.
    expect(hasil.perBulan.map((b) => b.bulan)).toEqual([
      "2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11",
    ]);
    expect(hasil.perBulan[0]).toMatchObject({ negatif: 0, netral: 0, positif: 0 });
    expect(hasil.perBulan[5]).toMatchObject({ negatif: 1, netral: 1, positif: 0 });
  });
});
