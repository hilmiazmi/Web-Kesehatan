"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Swiper as SwiperInstance } from "swiper";
import { A11y, Autoplay, Navigation, Pagination } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";
import { HERO_SLIDES } from "@/data/home";
import { useGerakDikurangi } from "@/lib/gerak-dikurangi";
import { HERO_PHOTOS, photo } from "@/data/images";

/**
 * Hero slider (section 1).
 *
 * Swiper dengan autoplay dan pagination bulat, mengikuti perilaku slider di
 * situs referensi. Tinggi slide 303px (terverifikasi).
 *
 * Foto banner asli situs referensi tidak disalin karena hak cipta; diganti
 * foto stok Unsplash yang relevan dengan isi tiap slide.
 */
/**
 * Slide non-aktif tidak boleh menjadi tujuan Tab berikutnya dari CTA.
 *
 * Kelas `swiper-slide-active` belum pindah pada saat `slideChange`, jadi slide
 * aktif ditentukan dari `activeIndex`. Penandaan juga dijalankan setelah
 * transisi selesai, karena loopFix dapat menyusun ulang elemen slide.
 */
function kunciSlideNonAktif(swiper: SwiperInstance): void {
  const aktif = swiper.slides[swiper.activeIndex];
  swiper.slides.forEach((slide) => {
    const el = slide as HTMLElement;
    if (el === aktif) el.removeAttribute("inert");
    else el.setAttribute("inert", "");
  });
}

export default function HeroSlider() {
  const kurangiGerak = useGerakDikurangi();
  const swiperRef = useRef<SwiperInstance | null>(null);

  // Mengubah prop `autoplay` tidak menghentikan instance Swiper yang sudah
  // berjalan. Setelah hidrasi, preferensi reduced-motion baru diketahui, jadi
  // kita menghentikan atau menghidupkan autoplay-nya lewat instance-nya.
  useEffect(() => {
    const autoplay = swiperRef.current?.autoplay;
    if (!autoplay) return;
    if (kurangiGerak) autoplay.stop();
    else autoplay.start();
  }, [kurangiGerak]);

  return (
    <section className="section p-0" aria-label="Promosi layanan">
      <Swiper
        modules={[A11y, Autoplay, Navigation, Pagination]}
        slidesPerView={1}
        loop
        speed={600}
        navigation
        autoplay={
          kurangiGerak
            ? false
            : { delay: 5000, disableOnInteraction: false, pauseOnMouseEnter: true }
        }
        // Swiper membuat bullet clickable menjadi tab stop dan menimpanya lagi
        // setiap slide berganti. Klik ditangani sendiri supaya bullet tetap
        // bisa dipakai dengan pointer tanpa menambah sembilan tab stop.
        pagination={{ clickable: false }}
        onSwiper={(swiper) => {
          swiperRef.current = swiper;
          const kunci = () => kunciSlideNonAktif(swiper);
          kunci();
          swiper.on("slideChangeTransitionEnd", kunci);
          swiper.on("transitionEnd", kunci);
          swiper.on("resize", kunci);
          swiper.on("loopFix", kunci);
          const paginasi = swiper.el.querySelector<HTMLElement>(".swiper-pagination");
          paginasi?.addEventListener("click", (acara) => {
            const bullet = (acara.target as HTMLElement).closest<HTMLElement>(
              ".swiper-pagination-bullet",
            );
            if (!bullet) return;
            const indeks = [...paginasi.children].indexOf(bullet);
            if (indeks >= 0) swiper.slideToLoop(indeks);
          });
        }}
        className="swiperslider"
        a11y={{
          enabled: true,
          prevSlideMessage: "Slide sebelumnya",
          nextSlideMessage: "Slide berikutnya",
          paginationBulletMessage: "Ke slide {{index}}",
        }}
      >
        {HERO_SLIDES.map((slide, i) => {
          const id = HERO_PHOTOS[i % HERO_PHOTOS.length];
          return (
            <SwiperSlide key={slide.title}>
              <div className="slide-slider">
                <Image
                  src={photo(id, 1280, 400)}
                  alt={slide.title}
                  fill
                  sizes="100vw"
                  /* Dua slide pertama diprioritaskan, bukan hanya slide
                     pertama. Swiper memakai loop dan autoplay 5 detik, jadi
                     slide kedua sudah tampil di viewport sebelum LCP diukur.
                     Hanya slide pertama yang diprioritaskan membuat slide
                     kedua dilaporkan sebagai LCP oleh next/image.
                     Slide ke-3 dan seterusnya dibiarkan lazy supaya tidak
                     jadi preload yang menumpuk. */
                  preload={i < 2}
                  /* Tanpa `fetchpriority="high"`, link preload gambar ini
                     diunduh dengan prioritas normal dan LCP bergeser ke
                     gambar yang bukan slide pertama. Dua slide pertama tetap
                     diprioritaskan, tiga sisanya dibiarkan lazy. */
                  fetchPriority={i < 2 ? "high" : undefined}
                  className="slide-img"
                />
                <div className="slide-overlay">
                  <h2>{slide.title}</h2>
                  <p>{slide.subtitle}</p>
                  <Link prefetch={false} href="/daftar-online" className="btn btn-primary">
                    Daftar Online
                  </Link>
                </div>
              </div>
            </SwiperSlide>
          );
        })}
      </Swiper>
    </section>
  );
}