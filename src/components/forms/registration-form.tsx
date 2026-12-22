"use client";

import { surelValid, teleponFormValid } from "@/lib/validasi-umum";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import type { SweetAlertOptions } from "sweetalert2";
import DatePicker from "@/components/ui/DatePicker";
import { MCU_HOLIDAY_PACKAGES, MCU_PACKAGES } from "@/data/home";
import { hariPraktik, isoHariIni } from "@/lib/jadwal";

/**
 * Tampilkan dialog SweetAlert2.
 *
 * `sweetalert2` TIDAK diimpor statis di berkas ini supaya tidak ikut ke
 * bundle halaman. Pustaka ~40 KB itu hanya dibutuhkan saat pengguna menekan
 * tombol kirim, jadi dimuat malas di dalam handler yang memang async. `import
 * type` di atas terhapus saat kompilasi dan tidak menambah satu byte pun.
 */
async function beriTahu(pilihan: SweetAlertOptions): Promise<void> {
  const { default: Swal } = await import("sweetalert2");
  await Swal.fire(pilihan);
}

/**
 * Formulir pendaftaran online (E-Pasien).
 *
 * Alurnya: pilih poliklinik, pilih dokter, pilih tanggal kunjungan, pilih slot
 * jam, isi data diri, pilih cara pembayaran, lalu mendapat nomor antrean.
 *
 * Urutannya mulai dari poliklinik, bukan dokter seperti di PRD bagian 5.2.
 * Poliklinik menentukan dokter mana yang bisa dipilih, jadi sebaliknya orang
 * harus menggulir 54 nama dokter untuk mencari satu yang praktik di tempat
 * yang ia tuju. Nama poliklinik yang dikirim ke server tetap tidak ada: yang
 * terkirim hanya `schedule_id`, dan poliklinik pada pendaftaran diturunkan dari
 * jadwal itu. Jadi kolom poliklinik di sini murni penyaring untuk layar.
 *
 * Endpoint-nya `POST /api/v1/appointments`. Bentuk kirimannya bukan sama
 * dengan nama field di formulir ini, jadi penerjemahannya dilakukan di
 * `buildPayload` dan diuji terpisah: nama field API berbahasa Inggris, nama
 * field formulir berbahasa Indonesia.
 *
 * Slot jam diambil dari `GET /api/v1/schedules`, yang sudah memfilter jadwal
 * menurut hari praktik. Karena itu tanggal yang dipilih selalu cocok dengan
 * slot yang ditawarkan, dan formulir tidak perlu menghitung sendiri hari
 * praktik dokter.
 */

/** Bentuk nilai formulir. */
export type Fields = {
  nama: string;
  nik: string;
  telepon: string;
  email: string;
  /**
   * Nama poliklinik, bukan id-nya.
   *
   * Yang dikirim ke server tetap hanya `schedule_id`: poliklinik pada
   * pendaftaran diturunkan dari jadwal yang dipilih, jadi kolom ini murni untuk
   * menyaring daftar dokter di layar.
   */
  poliklinik: string;
  /** UUID dokter, bukan namanya. */
  dokter: string;
  tanggal: string;
  /** UUID jadwal, bukan label jamnya. */
  slot: string;
  keluhan: string;
  metode: string;
  setuju: boolean;
  /**
   * Kolom perangkap bot, tidak pernah diisi manusia.
   *
   * Ada di `Fields` supaya nilainya ikut terkirim ke server, bukan supaya divalidasi.
   */
  website: string;
};

/** Cara pembayaran yang bisa dipilih di formulir. */
export type MetodePembayaran = "jkn" | "asuransi" | "mandiri";

/** Nilai enum `payment_type` di database. */
export type PaymentType = "general" | "bpjs" | "insurance";

/** Satu dokter dari `GET /api/v1/doctors`. */
export type Dokter = {
  id: string;
  full_name: string;
  title: string | null;
  specialty?: string;
  /** Nama poliklinik tempat dokter ini praktik. */
  polyclinics?: string[];
};

/** Satu poliklinik dari `GET /api/v1/polyclinics`. */
export type Poliklinik = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  location: string | null;
};

/** Satu jadwal dari `GET /api/v1/schedules`. */
export type Slot = {
  id: string;
  start_time: string;
  end_time: string;
  room: string | null;
  polyclinic: string;
  quota: number;
  note: string | null;
  /** Hanya terisi kalau jadwalnya diminta untuk satu tanggal tertentu. */
  remaining?: number;
};

/**
 * Saring dokter menurut poliklinik yang dipilih pengunjung.
 *
 * Poliklinik kosong berarti semua dokter, bukan daftar kosong: kolom dokter
 * yang kosong sebelum ada yang menyentuh apa pun terlihat seperti halaman rusak,
 * dan orang yang datang dengan `?dokter=` dari widget beranda perlu tetap
 * melihat dokter yang sudah dipilih untuknya.
 *
 * Dokter tanpa `polyclinics` disembunyikan begitu poliklinik dipilih. Ia tidak
 * punya jadwal, jadi tidak akan punya slot untuk dipilih di langkah berikutnya.
 */
export function dokterUntukPoliklinik(
  daftar: readonly Dokter[],
  namaPoliklinik: string,
): Dokter[] {
  if (namaPoliklinik === "") return [...daftar];
  return daftar.filter((d) => d.polyclinics?.includes(namaPoliklinik));
}

/** Hasil `POST /api/v1/appointments` kalau diminta. */
export type Konfirmasi = {
  ticket_code: string;
  queue_number: number;
  patient_name: string;
  doctor_name: string;
  specialty: string | null;
  polyclinic: string;
  visit_date: string;
  start_time: string | null;
  end_time: string | null;
  room: string | null;
  status: string;
  remaining_quota: number | null;
};

/** Bentuk galat yang dikembalikan endpoint `handle`. */
type GalatApi = {
  error?: {
    code?: string;
    message?: string;
    fields?: Record<string, string>;
  };
};

const INITIAL: Fields = {
  nama: "",
  nik: "",
  telepon: "",
  email: "",
  poliklinik: "",
  dokter: "",
  tanggal: "",
  slot: "",
  keluhan: "",
  metode: "jkn",
  setuju: false,
  website: "",
};

/**
 * Selisih WIB dari UTC dalam jam.
 *
 * WIB tidak punya daylight saving, jadi angka ini tetap sepanjang tahun.
 */
const WIB_OFFSET_JAM = 7;

/**
 * Tanggal hari ini dalam waktu WIB, bentuk `YYYY-MM-DD`.
 *
 * Dihitung dari UTC ditambah offset eksplisit, bukan dari waktu setempat
 * mesin. Server CI berjalan dalam UTC dan VPS bisa begitu juga; memakai
 * `getMonth`/`getDate` membuat "hari ini" ikut zona waktu mesin dan booking
 * kemarin lolos antara 00:00 dan 06:59 WIB. Dengan offset eksplisit, hasilnya
 * sama di zona waktu mana pun, dan `vi.setSystemTime` di tes tetap berfungsi
 * karena yang dibaca adalah `Date.now()`.
 */
function tanggalHariIni(): string {
  const kini = new Date(Date.now() + WIB_OFFSET_JAM * 3_600_000);
  const bulan = String(kini.getUTCMonth() + 1).padStart(2, "0");
  const hari = String(kini.getUTCDate()).padStart(2, "0");
  return `${kini.getUTCFullYear()}-${bulan}-${hari}`;
}

/**
 * Periksa satu set field dan kembalikan pesan error per field.
 *
 * Bentuknya sengaja imperative biasa, bukan objek aturan generik: TypeScript
 * bisa menebak tipe tiap field tanpa cast, dan kodenya lebih pendek.
 *
 * Di-export supaya bisa diuji tanpa merender komponen. Fungsi ini murni,
 * tidak menyentuh state React.
 */
export function validate(v: Fields): Partial<Record<keyof Fields, string>> {
  const e: Partial<Record<keyof Fields, string>> = {};
  const today = tanggalHariIni();

  if (v.nama.trim().length < 3) e.nama = "Nama lengkap minimal 3 karakter.";
  if (v.nama.trim().length > 160) e.nama = "Nama lengkap maksimal 160 karakter.";
  if (!/^\d{16}$/.test(v.nik)) e.nik = "NIK harus 16 digit angka.";
  if (!teleponFormValid(v.telepon)) {
    e.telepon = "Nomor telepon tidak valid.";
  }
  if (!surelValid(v.email)) {
    e.email = "Format email tidak valid.";
  }
  if (!v.poliklinik) e.poliklinik = "Pilih poliklinik.";
  if (!v.dokter) e.dokter = "Pilih dokter.";
  if (!v.tanggal || v.tanggal < today) {
    e.tanggal = "Pilih tanggal yang tidak sudah lewat.";
  }
  if (!v.slot) e.slot = "Pilih jam kunjungan.";
  if (v.keluhan.length > 1000) e.keluhan = "Keluhan maksimal 1000 karakter.";
  if (!v.setuju) e.setuju = "Centang persetujuan terlebih dahulu.";

  return e;
}

/**
 * Terjemahkan cara pembayaran di formulir ke nilai enum di database.
 *
 * Nilai yang tidak dikenal menjadi `general`, bukan gagal: kalau ada opsi
 * baru yang belum diterjemahkan, pendaftaran tetap bisa jalan dan tercatat
 * sebagai biaya mandiri, yang paling sering benar.
 */
export function paymentTypeFor(metode: string): PaymentType {
  if (metode === "jkn") return "bpjs";
  if (metode === "asuransi") return "insurance";
  return "general";
}

/**
 * Bentuk request yang dikirim ke `POST /api/v1/appointments`.
 *
 * Field yang tidak ada di formulir sengaja tidak dikirim, bukan dikirim sebagai
 * string kosong: server membaca `""` sebagai "tidak diisi" untuk field opsional,
 * jadi kosongkan sama saja. `website` justru ikut kirim supaya kolom perangkap
 * bot bekerja.
 */
export function buildPayload(v: Fields): Record<string, string> {
  const body: Record<string, string> = {
    patient_name: v.nama.trim(),
    nik: v.nik,
    phone: v.telepon.trim(),
    email: v.email.trim(),
    payment_type: paymentTypeFor(v.metode),
    visit_date: v.tanggal,
    schedule_id: v.slot,
    website: v.website,
  };

  const keluhan = v.keluhan.trim();
  if (keluhan !== "") body.complaint = keluhan;

  return body;
}

/**
 * Terjemahkan nama field di galat server ke nama field di formulir.
 *
 * Server memakai nama kolom database, formulir memakai bahasa Indonesia.
 * Pemetaan ditulis sebagai tabel satu arah supaya ada nama yang lupa dipetakan
 * akan terlihat oleh tes, bukan lolos diam-diam.
 */
const KOLOM_KE_FIELD: Record<string, keyof Fields> = {
  patient_name: "nama",
  nik: "nik",
  phone: "telepon",
  email: "email",
  visit_date: "tanggal",
  schedule_id: "slot",
  complaint: "keluhan",
  payment_type: "metode",
};

export function petakanKolomServer(
  fields: Record<string, string>,
): Partial<Record<keyof Fields, string>> {
  const out: Partial<Record<keyof Fields, string>> = {};
  for (const [kolom, pesan] of Object.entries(fields)) {
    const field = KOLOM_KE_FIELD[kolom];
    if (field !== undefined) out[field] = pesan;
  }
  return out;
}

/**
 * Jam dari `"08:00:00"` jadi `"08.00"`.
 *
 * Format titik sudah dipakai seluruh halaman lain, dan kolom database
 * menyimpan detik yang tidak pernah ditampilkan ke pengunjung.
 */
export function waktuPendek(waktu: string | null): string {
  if (!waktu) return "";
  return waktu.slice(0, 5).replace(":", ".");
}

/** Label satu opsi dokter di dropdown. */
export function labelDokter(d: Dokter): string {
  const depan = [d.title, d.full_name].filter(Boolean).join(" ");
  return d.specialty ? `${depan} — ${d.specialty}` : depan;
}

/**
 * Label satu opsi slot di dropdown.
 *
 * Slot yang kuotanya habis tetap ditampilkan, dengan penanda "penuh", karena
 * menyembunyikannya membuat pengunjung mengira dokter itu tidak praktik pada
 * tanggal tersebut.
 */
export function labelSlot(s: Slot): string {
  const jam = `${waktuPendek(s.start_time)}-${waktuPendek(s.end_time)}`;
  const bagian = [jam, s.polyclinic];
  if (s.room) bagian.push(`Ruang ${s.room}`);
  if (s.note) bagian.push(s.note);
  return `${bagian.join(" · ")}${slotPenuh(s) ? " (penuh)" : ""}`;
}

/** Sisa kuota saat ini, atau `null` kalau angka sisa kuota tidak diketahui. */
export function sisaSlot(s: Slot): number | null {
  return typeof s.remaining === "number" ? s.remaining : null;
}

/** Slot yang kuotanya sudah habis tidak boleh dipilih. */
export function slotPenuh(s: Slot): boolean {
  const sisa = sisaSlot(s);
  return sisa !== null && sisa <= 0;
}

/** Bentuk hasil satu pembacaan API. */
type Muat<T> = {
  /** Kunci permintaan, supaya hasil lama tidak dipakai untuk permintaan baru. */
  kunci: string;
  status: "memuat" | "siap" | "gagal";
  data: T;
};

const KUNCI_DOKTER = "dokter";
const KUNCI_POLIKLINIK = "poliklinik";

/**
 * Ambil satu amplop `{ data }` dari API.
 *
 * Dilempar kalau statusnya bukan 2xx supaya pemanggil bisa membedakan "kosong"
 * dari "gagal". Tanpa itu, halaman yang gagal memuat akan tampil sebagai
 * daftar kosong, dan pengunjung mengira tidak ada dokter yang bisa dipilih.
 */
async function ambilJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: { accept: "application/json" } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const body = (await res.json()) as { data: T };
  return body.data;
}

export default function RegistrationForm() {
  /**
   * Konteks yang dibawa dari halaman asal lewat query string.
   *
   * Halaman unit rawat jalan dan paket MCU mengirim `?spesialis=` atau
   * `?paket=`, widget beranda mengirim `?dokter=` dan `?tanggal=`. Tanpa
   * pembacaan di sini semua parameter itu masuk ke halaman lalu diabaikan,
   * dan orang yang sudah memilih harus mengulang pilihannya.
   *
   * Dibaca sekali pada render pertama lewat `useState` dengan fungsi
   * inisialisasi, bukan di dalam `useEffect`, supaya tidak ada render kedua
   * yang memantulkan form kosong sebelum query terbaca.
   */
  const query = useSearchParams();
  const [awal] = useState(() => {
    const hariIni = isoHariIni();
    const tanggal = query.get("tanggal");
    return {
      dokter: query.get("dokter") ?? "",
      tanggal: tanggal !== null && tanggal >= hariIni ? tanggal : "",
      spesialitas: query.get("spesialis") ?? "",
      paket: query.get("paket") ?? "",
    };
  });

  const paketDipilih = useMemo(
    () =>
      [...MCU_PACKAGES, ...MCU_HOLIDAY_PACKAGES].find((p) => p.slug === awal.paket) ??
      null,
    [awal.paket],
  );

  const [values, setValues] = useState<Fields>({
    ...INITIAL,
    dokter: awal.dokter,
    tanggal: awal.tanggal,
  });
  const [errors, setErrors] = useState<Partial<Record<keyof Fields, string>>>({});
  const [poliklinik, setPoliklinik] = useState<Muat<Poliklinik[]>>({
    kunci: "",
    status: "memuat",
    data: [],
  });
  const [dokter, setDokter] = useState<Muat<Dokter[]>>({
    kunci: "",
    status: "memuat",
    data: [],
  });
  const [slot, setSlot] = useState<Muat<Slot[]>>({ kunci: "", status: "memuat", data: [] });
  /** Jadwal mingguan dokter terpilih, dipakai untuk mengaktifkan kalender. */
  const [praktik, setPraktik] = useState<{ dokter: string; hari: number[] }>({
    dokter: "",
    hari: [],
  });
  const [kirim, setKirim] = useState(false);

  // Daftar dokter dan daftar poliklinik tidak bergantung pada pilihan lain, jadi
// keduanya dibaca sekali.
useEffect(() => {
    let hidup = true;

    ambilJson<Poliklinik[]>("/api/v1/polyclinics")
      .then((data) => {
        if (hidup) setPoliklinik({ kunci: KUNCI_POLIKLINIK, status: "siap", data });
      })
      .catch(() => {
        if (hidup) setPoliklinik({ kunci: KUNCI_POLIKLINIK, status: "gagal", data: [] });
      });

    return () => {
      hidup = false;
    };
  }, []);

  useEffect(() => {
    let hidup = true;

    ambilJson<Dokter[]>("/api/v1/doctors")
      .then((data) => {
        if (hidup) setDokter({ kunci: KUNCI_DOKTER, status: "siap", data });
      })
      .catch(() => {
        if (hidup) setDokter({ kunci: KUNCI_DOKTER, status: "gagal", data: [] });
      });

    return () => {
      hidup = false;
    };
  }, []);

  // Slot bergantung pada dokter dan tanggal, jadi dibaca ulang setiap kali
  // salah satu berubah. Keduanya diturunkan jadi nilai biasa lebih dulu supaya
  //-effect tidak ikut depend ke objek `values` seluruhnya.
  const idDokter = values.dokter;
  const hariKunjungan = values.tanggal;
  const kunciSlot = `${idDokter}|${hariKunjungan}`;

  useEffect(() => {
    if (idDokter === "" || hariKunjungan === "") return;

    let hidup = true;
    const qs = new URLSearchParams({ doctor: idDokter, date: hariKunjungan });

    ambilJson<{ items: Slot[] }>(`/api/v1/schedules?${qs.toString()}`)
      .then((body) => {
        if (hidup) setSlot({ kunci: kunciSlot, status: "siap", data: body.items ?? [] });
      })
      .catch(() => {
        if (hidup) setSlot({ kunci: kunciSlot, status: "gagal", data: [] });
      });

    return () => {
      hidup = false;
    };
  }, [idDokter, hariKunjungan, kunciSlot]);

  /**
   * Jadwal mingguan dokter terpilih.
   *
   * Endpoint `/doctors/<id>/schedules` mengembalikan seluruh jadwal
   * mingguan, bukan hanya satu tanggal, dan itulah yang dibutuhkan kalender:
   * hanya hari yang ada di daftar itu yang boleh diklik. Tanpa ini pengguna
   * bisa memilih tanggal yang memang tidak ada praktiknya dan baru tahu
   * setelah mengisi separuh formulir.
   */
  useEffect(() => {
    if (idDokter === "") return;

    let hidup = true;
    ambilJson<{ day_of_week: number }[]>(`/api/v1/doctors/${idDokter}/schedules`)
      .then((data) => {
        if (hidup) setPraktik({ dokter: idDokter, hari: hariPraktik(data.map((s) => s.day_of_week)) });
      })
      .catch(() => {
        // Kalender tetap boleh semua hari kalau jadwalnya gagal dibaca; yang
        // salahnya penanda di bawah slot, bukan tidak bisa memilih tanggal.
        if (hidup) setPraktik({ dokter: idDokter, hari: [] });
      });

    return () => {
      hidup = false;
    };
  }, [idDokter]);

  /**
   * Hari yang boleh diklik di kalender.
   *
   * Diturunkan, bukan disimpan: `praktik` dibaca Effect yang berjalan
   * sesudah render pertama, jadi dokter yang baru dipilih masih punya
   * jadwal dokter sebelumnya. Membandingkan kunci dokter membuat kalender
   * kembali kosong daripada memakai jadwal yang salah.
   */
  const hariBoleh =
    values.dokter !== "" && praktik.dokter === values.dokter ? praktik.hari : [];

  const set = <K extends keyof Fields>(key: K, value: Fields[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    // Hapus pesan error begitu field disentuh lagi.
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  /**
   * Slot yang sedang dibaca.
   *
   * Kalau kunci hasil baca berbeda dengan kunci yang sedang dibutuhkan,
   * pembacaan lama dianggap "sedang memuat" tanpa menulis state di mana pun:
   * menulis state saat render dilarang aturan `set-state-in-render`.
   */
  const sudahLengkap = values.dokter !== "" && values.tanggal !== "";
  const slotView: Muat<Slot[]> =
    slot.kunci === kunciSlot
      ? slot
      : { kunci: kunciSlot, status: sudahLengkap ? "memuat" : "siap", data: [] };

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const next = validate(values);
    setErrors(next);

    // Jangan lolos ke pengiriman kalau masih ada field bermasalah.
    if (Object.keys(next).length > 0) {
      await beriTahu({
        icon: "warning",
        title: "Formulir belum lengkap",
        text: "Periksa kembali bagian yang ditandai merah.",
        confirmButtonColor: "#1977cc",
      });
      return;
    }

    setKirim(true);

    try {
      const res = await fetch("/api/v1/appointments", {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify(buildPayload(values)),
      });

      const body = (await res.json()) as GalatApi & { data?: Konfirmasi };

      if (res.status === 201 && body.data) {
        await beriTahu({
          icon: "success",
          title: "Pendaftaran berhasil",
          html:
            `Nomor antrean Anda <b>${body.data.queue_number}</b>.<br>` +
            `Kode tiket: <b>${body.data.ticket_code}</b><br>` +
            `${body.data.doctor_name} — ${body.data.polyclinic}, mulai ${waktuPendek(body.data.start_time)}.`,
          confirmButtonColor: "#1977cc",
        });
        setValues(INITIAL);
        return;
      }

      // Galat validasi server menyebut nama fieldnya, jadi pesan bisa
      // muncul di samping field yang salah, bukan cuma di modal.
      if (body.error?.fields) setErrors(petakanKolomServer(body.error.fields));

      await beriTahu({
        icon: "warning",
        title: "Pendaftaran ditolak",
        text: body.error?.message ?? "Server menolak permintaan ini.",
        confirmButtonColor: "#1977cc",
      });
    } catch {
      await beriTahu({
        icon: "error",
        title: "Tidak bisa menghubungi server",
        text: "Permintaan gagal dikirim. Periksa koneksi lalu coba lagi.",
        confirmButtonColor: "#1977cc",
      });
    } finally {
      setKirim(false);
    }
  }

  /**
   * Daftar dokter dikelompok per spesialitas, setelah disaring oleh poliklinik
   * yang dipilih.
   *
   * Dulu semua dokter ditumpuk dalam satu `<select>`. Dengan 54 dokter
   * itu daftar jadi panjang tanpa judul, dan membaca "dr. Sp.N Bagus Prakoso
   * — Saraf dan Otak" di antara dua dozen nama lain butuh waktu lama.
   * `<optgroup>` memunculkan judul spesialitas sebagai baris sendiri.
   *
   * Dokter tanpa spesialitas dikumpulkan di satu kelompok terakhir supaya
   * tidak ada yang tersesat ke grup pertama.
   */
  const kelompokDokter = useMemo(() => {
    const terkunci = dokterUntukPoliklinik(dokter.data, values.poliklinik);

    const peta = new Map<string, Dokter[]>();
    for (const d of terkunci) {
      const kunci = d.specialty && d.specialty.trim() !== "" ? d.specialty : "Lainnya";
      const isi = peta.get(kunci);
      if (isi) isi.push(d);
      else peta.set(kunci, [d]);
    }
    return [...peta.entries()].sort(([a], [b]) => a.localeCompare(b, "id"));
  }, [dokter.data, values.poliklinik]);

  /**
   * Ganti poliklinik, lalu kosongkan pilihan yang jadi tidak berlaku.
   *
   * Dokter, tanggal, dan jam milik dokter sebelumnya, jadi ketiganya ikut
   * dikosongkan. Kalau hanya slot yang dikosongkan, tanggal yang sudah dipilih
   * bisa jatuh di hari dokter berikutnya tidak praktik, dan pilihannya lolos
   * ke server sampai ditolak di akhir.
   */
  function gantiPoliklinik(nama: string) {
    setValues((prev) => ({
      ...prev,
      poliklinik: nama,
      dokter: "",
      tanggal: "",
      slot: "",
    }));
    setErrors((prev) => ({
      ...prev,
      poliklinik: undefined,
      dokter: undefined,
      tanggal: undefined,
      slot: undefined,
    }));
  }

  const err = (k: keyof Fields) =>
    errors[k] ? (
      <div className="invalid-feedback d-block" id={`err-${k}`}>
        {errors[k]}
      </div>
    ) : null;

  return (
    <form onSubmit={handleSubmit} noValidate>
      {paketDipilih ? (
        <div className="form-alert" role="status">
          <strong>{paketDipilih.title}</strong>
          <span>
            Paket ini dipilih di halaman MCU. Formulir di bawah untuk kunjungan
            rawat jalan per dokter. Pendaftaran pemeriksaan paket memakai
            formulirnya sendiri di halaman paket itu, karena tidak ada slot
            dokter maupun jam yang dipilih.
          </span>
        </div>
      ) : null}

      {awal.spesialitas ? (
        <p className="form-konteks" role="status">
          Anda datang dari halaman layanan <strong>{awal.spesialitas}</strong>.
          Daftar di bawah sudah dipisah menurut spesialitas, jadi dokter yang
          dicari bisa ditemukan lebih cepat.
        </p>
      ) : null}

      <div className="row g-3">
        <div className="col-12">
          <label className="form-label" htmlFor="poliklinik">
            Poliklinik
          </label>
          <select
            id="poliklinik"
            name="poliklinik"
            className={`form-select${errors.poliklinik ? " is-invalid" : ""}`}
            aria-invalid={errors.poliklinik ? true : undefined}
            value={values.poliklinik}
            onChange={(e) => gantiPoliklinik(e.target.value)}
            aria-describedby={errors.poliklinik ? "err-poliklinik" : undefined}
            disabled={poliklinik.status !== "siap"}
            required
          >
            <option value="">
              {poliklinik.status === "memuat"
                ? "Memuat daftar poliklinik..."
                : poliklinik.status === "gagal"
                  ? "Daftar poliklinik gagal dimuat"
                  : "Pilih Poliklinik"}
            </option>
            {poliklinik.data.map((p) => (
              <option key={p.id} value={p.name}>
                {p.name}
              </option>
            ))}
          </select>
          {/*
            Satu baris penjelasan, bukan label kedua. Poliklinik menentukan
            dokter mana yang bisa dipilih, jadi tanpa penjelasan orang bisa
            mengira kolom squeeze ini tidak berpengaruh apa pun.
          */}
          <div className="form-text">
            Poliklinik menentukan dokter mana yang bisa dipilih.
          </div>
          {err("poliklinik")}
        </div>

        <div className="col-md-6">
          <label className="form-label" htmlFor="dokter">
            Dokter
          </label>
          <select
            id="dokter"
            name="dokter"
            className={`form-select${errors.dokter ? " is-invalid" : ""}`}
            aria-invalid={errors.dokter ? true : undefined}
            value={values.dokter}
            onChange={(e) => set("dokter", e.target.value)}
            aria-describedby={errors.dokter ? "err-dokter" : undefined}
            disabled={dokter.status !== "siap"}
            required
          >
            <option value="">
              {dokter.status === "memuat"
                ? "Memuat daftar dokter..."
                : dokter.status === "gagal"
                  ? "Daftar dokter gagal dimuat"
                  : "Pilih Dokter"}
            </option>
            {/* Daftar dokter dikelompok per spesialitas lewat `optgroup`. */}
            {kelompokDokter.map(([spesialitas, isi]) => (
              <optgroup key={spesialitas} label={spesialitas}>
                {isi.map((d) => (
                  <option key={d.id} value={d.id}>
                    {labelDokter(d)}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          {err("dokter")}
        </div>

        <div className="col-md-6">
          <label className="form-label" htmlFor="tanggal">
            Tanggal Rencana
          </label>
          <DatePicker
            id="tanggal"
            nilai={values.tanggal}
            hariBoleh={hariBoleh}
            invalid={Boolean(errors.tanggal)}
            deskripsiAria={errors.tanggal ? "err-tanggal" : undefined}
            onUbah={(iso) => {
              // Slot milik tanggal lama tidak berlaku lagi, jadi ikut
              // dikosongkan supaya tidak pernah terkirim ke server.
              setValues((prev) => ({ ...prev, tanggal: iso, slot: "" }));
              setErrors((prev) => ({ ...prev, tanggal: undefined, slot: undefined }));
            }}
          />
          {err("tanggal")}
        </div>

        <div className="col-12">
          <label className="form-label" htmlFor="slot">
            Jam Kunjungan
          </label>
          <select
            id="slot"
            name="slot"
            className={`form-select${errors.slot ? " is-invalid" : ""}`}
            aria-invalid={errors.slot ? true : undefined}
            value={values.slot}
            onChange={(e) => set("slot", e.target.value)}
            aria-describedby={errors.slot ? "err-slot" : undefined}
            disabled={!values.dokter || !values.tanggal || slotView.status !== "siap"}
            required
          >
            <option value="">
              {!values.dokter
                ? "Pilih dokter dan tanggal terlebih dahulu"
                : !values.tanggal
                  ? "Pilih tanggal terlebih dahulu"
                  : slotView.status === "memuat"
                    ? "Memuat jam yang tersedia..."
                    : slotView.status === "gagal"
                      ? "Jam yang tersedia gagal dimuat"
                      : slotView.data.length === 0
                        ? "Dokter ini tidak praktik pada tanggal tersebut"
                        : "Pilih Jam"}
            </option>
            {slotView.data.map((s) => (
              <option key={s.id} value={s.id} disabled={slotPenuh(s)}>
                {labelSlot(s)}
              </option>
            ))}
          </select>
          {err("slot")}
        </div>

        <div className="col-md-6">
          <label className="form-label" htmlFor="nama">
            Nama Lengkap
          </label>
          <input
            id="nama"
            name="nama"
            type="text"
            autoComplete="name"
            className={`form-control${errors.nama ? " is-invalid" : ""}`}
            aria-invalid={errors.nama ? true : undefined}
            value={values.nama}
            onChange={(e) => set("nama", e.target.value)}
            aria-describedby={errors.nama ? "err-nama" : undefined}
            required
          />
          {err("nama")}
        </div>

        <div className="col-md-6">
          <label className="form-label" htmlFor="nik">
            NIK
          </label>
          <input
            id="nik"
            name="nik"
            type="text"
            inputMode="numeric"
            maxLength={16}
            placeholder="16 digit angka"
            className={`form-control${errors.nik ? " is-invalid" : ""}`}
            aria-invalid={errors.nik ? true : undefined}
            value={values.nik}
            onChange={(e) => set("nik", e.target.value.replace(/\D/g, ""))}
            aria-describedby={errors.nik ? "err-nik" : undefined}
            required
          />
          {err("nik")}
        </div>

        <div className="col-md-6">
          <label className="form-label" htmlFor="telepon">
            Nomor Telepon
          </label>
          <input
            id="telepon"
            name="telepon"
            type="tel"
            autoComplete="tel"
            className={`form-control${errors.telepon ? " is-invalid" : ""}`}
            aria-invalid={errors.telepon ? true : undefined}
            value={values.telepon}
            onChange={(e) => set("telepon", e.target.value.replace(/[^\d+]/g, ""))}
            pattern="[0-9+]*"
            maxLength={15}
            placeholder="08123456789"
            aria-describedby={errors.telepon ? "err-telepon" : undefined}
            required
          />
          {err("telepon")}
        </div>

        <div className="col-md-6">
          <label className="form-label" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            className={`form-control${errors.email ? " is-invalid" : ""}`}
            aria-invalid={errors.email ? true : undefined}
            value={values.email}
            onChange={(e) => set("email", e.target.value)}
            aria-describedby={errors.email ? "err-email" : undefined}
            required
          />
          {err("email")}
        </div>

        <div className="col-12">
          <label className="form-label" htmlFor="keluhan">
            Keluhan <span className="text-body-secondary">(opsional)</span>
          </label>
          <textarea
            id="keluhan"
            name="keluhan"
            rows={3}
            maxLength={1000}
            className={`form-control${errors.keluhan ? " is-invalid" : ""}`}
            aria-invalid={errors.keluhan ? true : undefined}
            value={values.keluhan}
            onChange={(e) => set("keluhan", e.target.value)}
            aria-describedby={errors.keluhan ? "err-keluhan" : undefined}
          />
          {err("keluhan")}
        </div>

        <div className="col-12">
          <span className="form-label d-block">Metode Pembayaran</span>
          <div className="d-flex gap-4 flex-wrap">
            {[
              { v: "jkn", l: "JKN (BPJS)" },
              { v: "asuransi", l: "Asuransi Swasta" },
              { v: "mandiri", l: "Biaya Mandiri" },
            ].map((m) => (
              <div className="form-check" key={m.v}>
                <input
                  className="form-check-input"
                  type="radio"
                  name="metode"
                  id={`metode-${m.v}`}
                  value={m.v}
                  checked={values.metode === m.v}
                  onChange={(e) => set("metode", e.target.value)}
                />
                <label className="form-check-label" htmlFor={`metode-${m.v}`}>
                  {m.l}
                </label>
              </div>
            ))}
          </div>
        </div>

        <div className="col-12">
          <div className="form-check">
            <input
              className={`form-check-input${errors.setuju ? " is-invalid" : ""}`}
              aria-invalid={errors.setuju ? true : undefined}
              type="checkbox"
              id="setuju"
              checked={values.setuju}
              onChange={(e) => set("setuju", e.target.checked)}
              aria-describedby={errors.setuju ? "err-setuju" : undefined}
            />
            <label className="form-check-label" htmlFor="setuju">
              Saya menyatakan data di atas benar dan bersedia mengikuti
              ketentuan pendaftaran rumah sakit.
            </label>
            {err("setuju")}
          </div>
        </div>

        {/*
          Kolom perangkap bot. `visually-hidden` menyembunyikannya dari
          mata dan dari urutan tab, tapi tidak menghapus dari DOM, sehingga
          pembaca layar yang membacakan isi formulir tetap membacanya kosong
          dan robot yang mengisi setiap isian akan tersingkir.
        */}
        <div className="visually-hidden" aria-hidden="true">
          <label htmlFor="website">Website</label>
          <input
            id="website"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={values.website}
            onChange={(e) => set("website", e.target.value)}
          />
        </div>

        <div className="col-12">
          <button type="submit" className="btn btn-primary" disabled={kirim}>
            {kirim ? "Mengirim..." : "Kirim Pendaftaran"}
          </button>
        </div>
      </div>
    </form>
  );
}