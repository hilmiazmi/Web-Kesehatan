import { expect, test } from "@playwright/test";

/**
 * Pengujian tampilan untuk empat fitur baru yang tidak bisa dibuktikan jsdom:
 * IntersectionObserver sungguhan, autoplay Swiper, dan scroll-driven animation.
 * Semua berjalan dalam mode snapshot, jadi tidak ada tulisan ke database.
 */

test.describe("cek tiket", () => {
  test("galat kosong, batas snapshot, dan panel contoh terpisah", async ({
    page,
  }) => {
    await page.goto("/cek-tiket");

    await page.getByRole("button", { name: "Periksa kode" }).click();
    await expect(page.locator("#kode-tiket")).toHaveAttribute("aria-invalid", "true");
    await expect(page.locator("#ct-galat")).toContainText("Kode belum diisi");

    // E2E berjalan di mode snapshot, jadi endpoint tiket menjawab 503. Halaman
    // harus mengakui batasnya, bukan mengarang status tiket.
    await page.locator("#kode-tiket").fill("KS-QQQWWWEE");
    await page.getByRole("button", { name: "Periksa kode" }).click();
    // Server bisa dipakai bersama reviewer lain, jadi 429 juga diterima.
    await expect
      .poll(
        async () =>
          (await page.locator(".ct-hasil").innerText()) +
          " " +
          (await page.locator("#ct-galat").innerText()),
        { timeout: 10000 },
      )
      .toMatch(/tidak bisa dicek sekarang|Terlalu banyak percobaan/);

    const contoh = page.getByRole("region", {
      name: "Contoh tampilan hasil pengecekan, bukan data sungguhan",
    });
    await contoh.getByRole("button", { name: "Tidak ditemukan" }).click();
    await expect(contoh.locator(".ct-panel")).toHaveAttribute(
      "aria-label",
      "Contoh hasil: tiket tidak ditemukan",
    );
    await contoh.getByRole("button", { name: "Perlu database" }).click();
    await expect(contoh.locator(".ct-panel")).toHaveAttribute(
      "aria-label",
      "Contoh hasil: perlu database",
    );
  });
});

test.describe("jadwal dokter", () => {
  test("filter dan pencarian mengubah baris serta pesan kosong", async ({ page }) => {
    await page.goto("/jadwal-dokter");
    const baris = page.locator(".table.jadwal-matrix tbody tr");
    const awal = await baris.count();
    expect(awal).toBeGreaterThan(1);

    await page.getByRole("button", { name: "Anak" }).click();
    await expect(page.getByRole("button", { name: "Anak" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    const tersaring = await baris.count();
    expect(tersaring).toBeLessThan(awal);

    await page.getByPlaceholder("Cari nama atau kode dokter").fill("zzzzz");
    await expect(page.getByText(/Tidak ada dokter yang cocok/)).toBeVisible();
  });
});

test.describe("artikel", () => {
  test("tautan daftar isi mengubah hash dan penanda aktif", async ({ page }) => {
    // Mode snapshot memakai artikel statis; slug dari database hanya tersedia
    // saat live. Artikel bawaan kini memuat dua heading.
    await page.goto("/berita/rsud-contoh-sehat-terima-akreditasi-utama");
    const tautan = page
      .getByRole("navigation", { name: "Daftar isi artikel" })
      .getByRole("link");
    await expect(tautan).toHaveCount(2);

    await tautan.nth(1).click();
    await expect(page).toHaveURL(/#/);
    await expect(tautan.nth(1)).toHaveAttribute("aria-current", "location");
  });
});

test.describe("beranda", () => {
  test("garis alur tergambar saat halaman digulir", async ({ page }) => {
    await page.goto("/");
    await page.locator("#pendaftaran").scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollBy(0, -420));
    await expect
      .poll(async () =>
        page.evaluate(() => {
          const el = document.querySelector(".alur-pasien-garis");
          return el ? getComputedStyle(el).transform : "";
        }),
      )
      .not.toBe("matrix(1, 0, 0, 0, 0, 0)");

    await page.evaluate(() => window.scrollBy(0, 1400));
    await expect
      .poll(async () =>
        page.evaluate(() => {
          const el = document.querySelector(".alur-pasien-garis");
          return el ? getComputedStyle(el).transform : "";
        }),
      )
      .toBe("matrix(1, 0, 0, 1, 0, 0)");
  });

  test("hero bisa dipindah dengan keyboard saat autoplay dimatikan", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");

    const indeks = () =>
      page.evaluate(
        () =>
          (
            document.querySelector(".swiperslider") as
              | (HTMLElement & { swiper?: { realIndex?: number } })
              | null
          )?.swiper?.realIndex ?? -1,
      );
    const awal = await indeks();

    await page
      .getByRole("button", { name: "Slide berikutnya" })
      .first()
      .press("Enter");
    await expect.poll(indeks).not.toBe(awal);

    // Slide aktif tidak boleh ikut inert, atau CTA utama hero mati setelah
    // pergantian slide. Ini regresi yang pernah terjadi.
    await expect
      .poll(() =>
        page.evaluate(() => {
          const s = (
            document.querySelector(".swiperslider") as
              | (HTMLElement & { swiper?: { slides?: HTMLElement[]; activeIndex?: number } })
              | null
          )?.swiper;
          return s?.slides?.[s.activeIndex ?? 0]?.hasAttribute("inert") ?? true;
        }),
      )
      .toBe(false);

    const tidakAktif = await page.evaluate(
      () => document.querySelectorAll(".swiperslider .swiper-slide[inert]").length,
    );
    expect(tidakAktif).toBeGreaterThan(0);
  });

  test("autoplay berhenti saat pengguna mengurangi gerak", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect
      .poll(async () =>
        page.evaluate(() => {
          const el = document.querySelector(".swiperslider") as
            | (HTMLElement & { swiper?: { autoplay?: { running?: boolean } } })
            | null;
          return el?.swiper?.autoplay?.running ?? null;
        }),
      )
      .toBe(false);

    const awal = await page.evaluate(
      () =>
        (
          document.querySelector(".swiperslider") as
            | (HTMLElement & { swiper?: { activeIndex?: number } })
            | null
        )?.swiper?.activeIndex ?? -1,
    );
    await page.waitForTimeout(1500);
    const akhir = await page.evaluate(
      () =>
        (
          document.querySelector(".swiperslider") as
            | (HTMLElement & { swiper?: { activeIndex?: number } })
            | null
        )?.swiper?.activeIndex ?? -1,
    );
    expect(akhir).toBe(awal);
  });
});

test.describe("bilah aksi cepat", () => {
  test("wadahnya tidak menelan ketukan pada tombol di bawahnya", async ({ page }) => {
    // Di layar ponsel wadah `.quick-action` jauh lebih tinggi daripada tombol
    // plus-nya, karena daftar menu yang tersembunyi tetap memakan ruang.
    // Sebelum `pointer-events: none` dipasang di wadah, area kosong yang tidak
    // terlihat itu yang menerima ketukan, bukan tombol di bawahnya.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/cek-tiket");

    const tombol = page.getByRole("button", { name: "Periksa kode" });
    await tombol.scrollIntoViewIfNeeded();
    const kotak = await tombol.boundingBox();
    expect(kotak).not.toBeNull();

    const elemenTeratas = await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.closest("button, a")?.tagName ?? null,
      { x: kotak!.x + kotak!.width / 2, y: kotak!.y + kotak!.height / 2 },
    );
    expect(elemenTeratas).toBe("BUTTON");
  });
});

test.describe("pemilih tanggal", () => {
  test("kalender tidak terpotong layar saat dibuka di dekat dasar", async ({ page }) => {
    // Kalender setinggi 322px (diukur). Kalau selalu dibuka ke bawah, bagian
    // bawahnya terpotong viewport saat tombolnya ada di dekat dasar layar,
    // dan itu jauh lebih parah lagi saat keyboard ponsel terbuka.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/daftar-online");

    const tombol = page.locator("#tanggal");
    await tombol.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await page.evaluate(() => window.scrollBy(0, 210));
    await tombol.click();

    const kalender = page.locator(".tanggal-kalender");
    await expect(kalender).toBeVisible();

    const kotak = await kalender.boundingBox();
    const tombolKotak = await tombol.boundingBox();
    const layar = page.viewportSize();
    expect(kotak).not.toBeNull();
    expect(tombolKotak).not.toBeNull();
    expect(layar).not.toBeNull();
    expect(kotak!.y).toBeGreaterThanOrEqual(0);
    expect(kotak!.y + kotak!.height).toBeLessThanOrEqual(layar!.height);
    // Dan memang dibuka ke atas: dasar kalender di atas tombol.
    expect(kotak!.y + kotak!.height).toBeLessThanOrEqual(tombolKotak!.y);
  });

  test("satu tab stop, panah memindah fokus, Escape mengembalikan fokus", async ({ page }) => {
    await page.goto("/daftar-online");
    await page.locator("#tanggal").click();

    const aktif = page.locator('.tanggal-kalender [data-fokus="true"]');
    await expect(aktif).toBeFocused();
    const awal = await aktif.getAttribute("aria-label");

    await page.keyboard.press("ArrowRight");
    const berikut = page.locator('.tanggal-kalender [data-fokus="true"]');
    await expect(berikut).toBeFocused();
    expect(await berikut.getAttribute("aria-label")).not.toBe(awal);

    // Seluruh kisi hanya menyisakan satu sel yang masuk urutan Tab.
    const jumlah = await page.evaluate(
      () =>
        [...document.querySelectorAll<HTMLElement>(".tanggal-kalender-sel:not(:disabled)")].filter(
          (el) => el.tabIndex >= 0,
        ).length,
    );
    expect(jumlah).toBe(1);

    await page.keyboard.press("Escape");
    await expect(page.locator(".tanggal-kalender")).toHaveCount(0);
    await expect(page.locator("#tanggal")).toBeFocused();
  });
});
