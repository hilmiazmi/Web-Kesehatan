import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Sparkline from "@/components/admin/Sparkline";

/**
 * Sparkline dirender di server sebagai SVG. Yang dikunci di sini tiga cacat
 * yang tidak terlihat di tampilan tetapi merusak pembacaan: id gradien yang
 * tabrakan antargrafik, arah turun yang tetap memakai warna aksen, dan
 * `aria-label` yang memuat seluruh deret sehingga pembaca layar membacakan
 * dua belas tanggal berturut-turut.
 */

function render(
  data: { date: string; total: number }[],
  label = "kunjungan",
): string {
  return renderToStaticMarkup(<Sparkline data={data} label={label} />);
}

describe("Sparkline", () => {
  it("tidak merender apa pun kalau titiknya kurang dari dua", () => {
    expect(render([{ date: "2026-11-01", total: 3 }])).toBe("");
  });

  it("memberi id gradien berbeda untuk deret yang berbeda", () => {
    const a = render([
      { date: "2026-11-01", total: 3 },
      { date: "2026-11-02", total: 5 },
    ]);
    const b = render([
      { date: "2026-11-01", total: 30 },
      { date: "2026-11-02", total: 50 },
    ]);

    const idA = /id="(spark-[^"]+)"/.exec(a)?.[1];
    const idB = /id="(spark-[^"]+)"/.exec(b)?.[1];
    expect(idA).toBeTruthy();
    expect(idB).toBeTruthy();
    expect(idA).not.toBe(idB);
  });

  it("memakai warna berbeda untuk arah turun", () => {
    const naik = render([
      { date: "2026-11-01", total: 3 },
      { date: "2026-11-02", total: 5 },
    ]);
    const turun = render([
      { date: "2026-11-01", total: 5 },
      { date: "2026-11-02", total: 3 },
    ]);

    expect(naik).toContain('stroke="var(--rs-accent)"');
    expect(turun).not.toContain('stroke="var(--rs-accent)"');
    expect(turun).toContain('stroke="#b4521a"');
  });

  it("aria-label ringkas dan menyebut arah serta titik terakhir", () => {
    const html = render(
      [
        { date: "2026-11-01", total: 3 },
        { date: "2026-11-02", total: 5 },
        { date: "2026-11-03", total: 9 },
      ],
      "pendaftaran",
    );
    const label = /aria-label="([^"]+)"/.exec(html)?.[1] ?? "";

    expect(label).toContain("pendaftaran");
    expect(label).toContain("cenderung naik");
    expect(label).toContain("2026-11-03");
    expect(label).toContain("9");
    expect(label).not.toContain("2026-11-01");
  });
});
