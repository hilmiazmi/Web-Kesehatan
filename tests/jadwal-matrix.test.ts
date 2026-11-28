import { describe, expect, it } from "vitest";
import { HARI_MATRIX, jamPerHari, jamRingkas } from "@/lib/jadwal-matrix";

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
});
