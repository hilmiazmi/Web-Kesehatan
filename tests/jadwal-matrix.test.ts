import { describe, expect, it } from "vitest";
import {
  HARI_MATRIX,
  jamPerHari,
  jamRingkas,
  kunciCari,
  saringDokter,
} from "@/lib/jadwal-matrix";

/**
 * Matriks jadwal hanya boleh menampilkan jam yang memang ada di data.
 * Mengira jam dari pola hari tertentu akan membuat tabel terlihat rapi tetapi
 * berbohong saat ada dokter yang berakhir lebih awal.
 */
const jadwal = [
  { day: "Senin", time: "08.00–12.00" },
  { day: "Rabu", time: "08.00–12.00" },
  { day: "Jumat", time: "08.00–11.00" },
  { day: "Sabtu", time: "08.00–12.00" },
];

describe("matriks jadwal", () => {
  it("memetakan tujuh hari mulai Senin", () => {
    expect(HARI_MATRIX).toEqual([
      "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu",
    ]);
  });

  it("hanya mengisi hari yang benar-benar punya jadwal", () => {
    const peta = jamPerHari(jadwal);
    expect(peta.get("Senin")).toBe("08.00–12.00");
    expect(peta.get("Jumat")).toBe("08.00–11.00");
    expect(peta.has("Selasa")).toBe(false);
    expect(peta.has("Minggu")).toBe(false);
  });

  it("meringkas jam unik tanpa mengubah isinya", () => {
    expect(jamRingkas(jadwal)).toBe("08.00–12.00, 08.00–11.00");
  });

  it("membuang nama hari yang tidak dikenal matriks", () => {
    const peta = jamPerHari([
      ...jadwal,
      { day: "Libur Nasional", time: "08.00–12.00" },
    ]);
    expect(peta.has("Libur Nasional")).toBe(false);
    expect(peta.size).toBe(4);
  });

  it("memakai entri pertama bila satu hari memiliki dua jam", () => {
    const peta = jamPerHari([
      { day: "Senin", time: "08.00–11.00" },
      { day: "Senin", time: "13.00–16.00" },
    ]);
    expect(peta.get("Senin")).toBe("08.00–11.00");
  });

  it("menjaga format jam apa adanya untuk ditampilkan sebagai teks mono", () => {
    expect(jamRingkas([{ day: "Sabtu", time: "08.00–12.00" }])).toBe(
      "08.00–12.00",
    );
  });

  it("ringkasan jam tidak memuat hari yang tidak ada selnya", () => {
    expect(
      jamRingkas([
        { day: "Senin", time: "08.00–12.00" },
        { day: "Libur Nasional", time: "10.00–14.00" },
      ]),
    ).toBe("08.00–12.00");
  });
});

const dokter = [
  { specialty: "Anak", name: "dr. Maya Prasetyo", slug: "dr-maya-prasetyo" },
  { specialty: "Umum", name: "dr. Arif Wibowo", slug: "dr-arif-wibowo" },
  { specialty: "Anak", name: "dr. Gita Sari", slug: "dr-gita-sari" },
];

describe("saringDokter dan kunciCari", () => {
  it("menyaring spesialisasi, kata kunci, dan kombinasi keduanya", () => {
    expect(saringDokter(dokter, "", "")).toHaveLength(3);
    expect(saringDokter(dokter, "Anak", "")).toHaveLength(2);
    expect(saringDokter(dokter, "", "arif")).toEqual([dokter[1]]);
    expect(saringDokter(dokter, "Anak", "gita")).toEqual([dokter[2]]);
    expect(saringDokter(dokter, "Anak", "arif")).toEqual([]);
  });

  it("mencari nama dan slug tanpa peda huruf, termasuk huruf kapital", () => {
    expect(kunciCari("  MAYA  ")).toBe("maya");
    expect(saringDokter(dokter, "", "DR-GITA")).toEqual([dokter[2]]);
    expect(saringDokter(dokter, "", "Prasetyo")).toEqual([dokter[0]]);
  });
});
