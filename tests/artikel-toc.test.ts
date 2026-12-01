import { describe, expect, it } from "vitest";
import { siapkanDaftarIsi } from "@/lib/artikel-toc";

describe("siapkanDaftarIsi", () => {
  it("memberi id pada h2 dan h3 serta mengumpulkan daftar isi", () => {
    const html =
      "<h2>Dari klik menjadi rencana</h2>\n<p>Isi.</p>\n<h3>Jam praktik</h3>\n";

    const hasil = siapkanDaftarIsi(html);

    expect(hasil.items).toEqual([
      {
        id: "dari-klik-menjadi-rencana",
        label: "Dari klik menjadi rencana",
        level: 2,
      },
      { id: "jam-praktik", label: "Jam praktik", level: 3 },
    ]);
    expect(hasil.html).toContain(
      '<h2 id="dari-klik-menjadi-rencana">Dari klik menjadi rencana</h2>',
    );
    expect(hasil.html).toContain('<h3 id="jam-praktik">Jam praktik</h3>');
    expect(hasil.html).toContain("<p>Isi.</p>");
  });

  it("memberi akhiran angka pada heading yang duplikat", () => {
    const hasil = siapkanDaftarIsi(
      "<h2>Poli</h2><h2>Poli</h2><h2>Poli</h2>",
    );

    expect(hasil.items.map((item) => item.id)).toEqual([
      "poli",
      "poli-2",
      "poli-3",
    ]);
  });

  it("tidak memakai ulang id yang sudah muncul secara alami", () => {
    const hasil = siapkanDaftarIsi(
      "<h2>Poli 2</h2><h2>Poli</h2><h2>Poli</h2>",
    );

    expect(hasil.items.map((item) => item.id)).toEqual([
      "poli-2",
      "poli",
      "poli-3",
    ]);
  });

  it("mengembalikan HTML apa adanya dan daftar kosong tanpa heading", () => {
    const html = "<p>Tanpa judul.</p>\n<ul><li>Satu</li></ul>\n";

    const hasil = siapkanDaftarIsi(html);

    expect(hasil.html).toBe(html);
    expect(hasil.items).toEqual([]);
  });

  it("membaca label dari teks tampak dan membersihkan entitas", () => {
    const hasil = siapkanDaftarIsi(
      '<h2>Pilih <strong>poli</strong> &amp; dokter</h2>',
    );

    expect(hasil.items[0]).toEqual({
      id: "pilih-poli-dokter",
      label: "Pilih poli & dokter",
      level: 2,
    });
    expect(hasil.html).toContain(
      '<h2 id="pilih-poli-dokter">Pilih <strong>poli</strong> &amp; dokter</h2>',
    );
  });

  it("tidak menyentuh h1 dan h4", () => {
    const html = "<h1>Judul halaman</h1><h4>Bagian kecil</h4>";
    const hasil = siapkanDaftarIsi(html);

    expect(hasil.html).toBe(html);
    expect(hasil.items).toEqual([]);
  });

  it("menimpa id lama supaya slug tetap unik", () => {
    const hasil = siapkanDaftarIsi('<h2 id="lama">Baru</h2>');

    expect(hasil.html).toBe('<h2 id="baru">Baru</h2>');
    expect(hasil.items[0].id).toBe("baru");
  });

  it("tidak melempar galat pada entitas numerik yang rusak", () => {
    const hasil = siapkanDaftarIsi(
      "<h2>Kode &#x1F600; &#65; &#x110000;</h2>",
    );

    expect(hasil.items).toHaveLength(1);
    expect(hasil.items[0].label).toContain("😀");
    expect(hasil.items[0].label).toContain("A");
    expect(hasil.items[0].label).not.toContain("110000");
    expect(hasil.items[0].id).toMatch(/^kode/);
  });

  it("memakai id jatuhan untuk heading tanpa teks", () => {
    const hasil = siapkanDaftarIsi("<h2></h2><h2></h2>");

    expect(hasil.items.map((item) => item.id)).toEqual([
      "bagian",
      "bagian-2",
    ]);
  });
});
