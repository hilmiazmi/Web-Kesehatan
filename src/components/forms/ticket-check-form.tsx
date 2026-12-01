"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

/**
 * Cek status tiket kritik-saran.
 *
 * Endpoint `GET /api/v1/tickets/feedbacks/{kode}` sudah ada dan sengaja hanya
 * mengembalikan kode, status, serta waktu. Tidak ada nama, telepon, atau isi
 * pesan yang dikirim balik, jadi halaman ini aman dibuka tanpa sesi.
 *
 * Panel contoh sengaja ditempatkan di bagian tersendiri dan diberi label.
 * Hasil pengecekan sungguhan hanya muncul setelah fetch selesai, supaya kode
 * fiktif tidak pernah menyamar sebagai status tiket yang sebenarnya.
 */
type StatusTiket = {
  ticket_code: string;
  status: string;
  created_at: string;
  updated_at: string;
};

type Keadaan = "kosong" | "ditemukan" | "tidak-ditemukan" | "perlu-db" | "galat";
type Contoh = "ketemu" | "tidak" | "db";

const LABEL_STATUS: Record<string, string> = {
  new: "Baru",
  in_progress: "Sedang diproses",
  resolved: "Selesai",
  rejected: "Ditolak",
};

const CONTOH_HASIL: StatusTiket = {
  ticket_code: "KS-AB3K7M2P",
  status: "in_progress",
  created_at: "2026-11-28T02:12:00Z",
  updated_at: "2026-11-28T03:40:00Z",
};

/**
 * Waktu ditampilkan dalam WIB, bukan UTC mentah. `formatToParts` dipakai supaya
 * tulisannya tetap `dd/mm hh.mm`walau lokal peramban berbeda; detik sengaja
 * dibuang karena tidak ada di contoh dan tidak dibutuhkan untuk jejak tiket.
 */
const PEMBENTUK_WAKTU = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Jakarta",
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function teksWaktu(iso: string): string {
  const tanggal = new Date(iso);
  if (Number.isNaN(tanggal.getTime())) return "—";
  const bagian = Object.fromEntries(
    PEMBENTUK_WAKTU.formatToParts(tanggal).map((p) => [p.type, p.value]),
  );
  if (!bagian.day || !bagian.month || !bagian.hour || !bagian.minute) return "—";
  return `${bagian.day}/${bagian.month} ${bagian.hour}.${bagian.minute}`;
}

function Waktu({ iso }: { iso: string }) {
  return (
    <time className="ct-waktu" dateTime={iso}>
      {teksWaktu(iso)}
    </time>
  );
}

function PanelDitemukan({
  data,
  contoh = false,
}: {
  data: StatusTiket;
  contoh?: boolean;
}) {
  const label = LABEL_STATUS[data.status] ?? data.status;
  const ditutup = data.status === "resolved" || data.status === "rejected";

  return (
    <section
      className="ct-panel"
      aria-label={contoh ? "Contoh hasil: tiket ditemukan" : "Hasil: tiket ditemukan"}
    >
      {contoh ? <span className="ct-badge">Contoh</span> : null}

      <p className="ct-status">
        <span className="ct-titik" aria-hidden="true" />
        {label}
      </p>

      <p className="ct-kode">
        <b>{data.ticket_code}</b>
        <small>{contoh ? "kode contoh" : "kode Anda"}</small>
      </p>

      <ol className="ct-jejak">
        <li className="ct-selesai">
          <Waktu iso={data.created_at} />
          <span>
            <span className="ct-tanda">Selesai</span> — pesan diterima dan diberi kode
            tiket.
          </span>
        </li>
        <li className="ct-selesai">
          <Waktu iso={data.updated_at} />
          <span>
            <span className="ct-tanda">Tercatat</span> — status terakhir: {label}.
          </span>
        </li>
        <li>
          <span>—</span>
          <span>
            {ditutup ? "Tiket sudah ditutup." : "Balasan akhir — belum kami kirim."}
          </span>
        </li>
      </ol>

      <p className="ct-catatan-kaki">
        {contoh
          ? "Kode dan tanggal di atas adalah contoh fiktif. "
          : "Status di atas dibaca langsung dari layanan tiket. "}
        <Link href="/kontak">Tanya lewat kanal kontak →</Link>
      </p>
    </section>
  );
}

function PanelTidakDitemukan({ contoh = false }: { contoh?: boolean }) {
  return (
    <section
      className="ct-panel"
      aria-label={contoh ? "Contoh hasil: tiket tidak ditemukan" : "Hasil: tiket tidak ditemukan"}
    >
      {contoh ? <span className="ct-badge">Contoh</span> : null}

      <h2 className="ct-hasil-judul">Kode ini belum kami temukan.</h2>
      <p className="ct-status">
        <span className="ct-titik ct-titik--hilang" aria-hidden="true" />
        Belum cocok
      </p>
      <p className="ct-isi">
        Belum tentu berarti pesan Anda hilang. Coba tiga hal ini dulu sebelum
        menghubungi kami.
      </p>

      <ul className="ct-pulih">
        <li>
          Periksa tanda hubungnya. Kode ditulis <code>KS-AB3K7M2P</code>, bukan{" "}
          <code>KSAB3K7M2P</code>.
        </li>
        <li>Pakai kode dari email balasan, bukan nomor antrean yang Anda terima di loket.</li>
        <li>Kalau tiket baru dibuat, tunggu sekitar sepuluh menit sebelum mengecek lagi.</li>
      </ul>

      <p className="ct-catatan-kaki">
        Setelah itu, <Link href="/kontak">hubungi meja layanan →</Link> dengan nama
        panggilan dan perkiraan jam pengiriman.
      </p>
    </section>
  );
}

function PanelPerluDb({ contoh = false }: { contoh?: boolean }) {
  return (
    <section
      className="ct-panel"
      aria-label={contoh ? "Contoh hasil: perlu database" : "Hasil: perlu database"}
    >
      {contoh ? <span className="ct-badge">Contoh</span> : null}

      <h2 className="ct-hasil-judul">Keadaan ini memang tidak bisa dicek sekarang.</h2>
      <p className="ct-status">
        <span className="ct-titik ct-titik--db" aria-hidden="true" />
        Menunggu sambungan data
      </p>
      <p className="ct-isi">
        Layanan tiket belum bisa dihubungi saat ini. Kami tidak akan mengarang status
        hanya supaya halaman terlihat lengkap. Coba lagi beberapa saat, atau hubungi
        meja layanan bila keadaan ini terus berlanjut.
      </p>

      <div className="ct-catatan-db">
        Saat layanan tersedia, kode yang Anda ketik dicocokkan dengan data tiket di{" "}
        <code>/api/v1/tickets/feedbacks/&lt;kode&gt;</code>. Bila database belum
        terhubung, endpoint menjawab 503 dan halaman ini jujur menunjukkan batasnya.
      </div>

      <p className="ct-catatan-kaki">
        Ingin mengirim pesan baru? <Link href="/kontak">Buka formulir kritik →</Link>
      </p>
    </section>
  );
}

export default function TicketCheckForm() {
  const [kode, setKode] = useState("");
  const [hasil, setHasil] = useState<StatusTiket | null>(null);
  const [keadaan, setKeadaan] = useState<Keadaan>("kosong");
  const [pesanGalat, setPesanGalat] = useState("");
  const [memuat, setMuat] = useState(false);
  // Naik setiap kali hasil berubah supaya animasi masuk diputar ulang tanpa
  // menyentuh DOM lewat useEffect.
  const [putaran, setPutaran] = useState(0);
  const [contoh, setContoh] = useState<Contoh>("ketemu");
  // Panel contoh tidak boleh mulai dari keadaan transparan saat halaman
  // pertama kali dirender; animasi hanya dipakai setelah pengguna memilih.
  const [contohBerubah, setContohBerubah] = useState(false);

  async function cari(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const bersih = kode.trim().toUpperCase();

    if (bersih === "") {
      setKeadaan("galat");
      setPesanGalat(
        "Kode belum diisi. Tulis kode yang kami kirim ke email Anda, lalu tekan Periksa kode.",
      );
      setHasil(null);
      setPutaran((n) => n + 1);
      document.getElementById("kode-tiket")?.focus();
      return;
    }

    setMuat(true);
    setKeadaan("kosong");
    setPesanGalat("");
    setHasil(null);

    try {
      const res = await fetch(
        `/api/v1/tickets/feedbacks/${encodeURIComponent(bersih)}`,
        { headers: { accept: "application/json" } },
      );
      const body = (await res.json()) as {
        data?: StatusTiket;
        error?: { message?: string; fields?: Record<string, string> };
      };

      if (res.ok && body.data) {
        setHasil(body.data);
        setKeadaan("ditemukan");
      } else if (res.status === 404) {
        setKeadaan("tidak-ditemukan");
      } else if (res.status === 429) {
        setKeadaan("galat");
        setPesanGalat(
          "Terlalu banyak percobaan dalam satu menit. Tunggu sebentar lalu tekan Periksa kode lagi.",
        );
      } else if (res.status === 503) {
        setKeadaan("perlu-db");
      } else {
        setKeadaan("galat");
        // Respons 422 dari API menyimpan alasan sebenarnya di `fields.code`,
        // bukan di `message` generik. Tampilkan rincian itu supaya pengunjung
        // tahu perbaikan yang harus dilakukan, bukan hanya "periksa kembali".
        const rinciField = Object.values(body.error?.fields ?? {})[0];
        const rinci = (rinciField ?? body.error?.message ?? "Kode tiket tidak dapat diperiksa").replace(
          /\.$/,
          "",
        );
        setPesanGalat(
          `${rinci}. Periksa kembali kode lalu coba lagi, atau hubungi meja layanan bila masih gagal.`,
        );
      }
    } catch {
      setKeadaan("galat");
      setPesanGalat(
        "Tidak bisa menghubungi server. Periksa koneksi internet lalu tekan Periksa kode lagi.",
      );
    } finally {
      setMuat(false);
      setPutaran((n) => n + 1);
    }
  }

  const galatTerlihat = keadaan === "galat" && pesanGalat !== "";

  return (
    <>
      <form className="ct-form" onSubmit={cari} noValidate>
        <div className="ct-lookup">
          <div className={`ct-field${galatTerlihat ? " ct-field--galat" : ""}`}>
            <label className="ct-label" htmlFor="kode-tiket">
              Kode tiket
            </label>
            <input
              id="kode-tiket"
              name="kode-tiket"
              className="ct-input"
              placeholder="Misalnya KS-AB3K7M2P"
              value={kode}
              onChange={(e) => setKode(e.target.value)}
              aria-describedby={galatTerlihat ? "ct-petunjuk ct-galat" : "ct-petunjuk"}
              aria-invalid={galatTerlihat}
              autoComplete="off"
              spellCheck={false}
            />
            <p className="ct-galat" id="ct-galat" role="alert">
              {galatTerlihat ? pesanGalat : ""}
            </p>
          </div>
          <button type="submit" className="btn btn-primary ct-kirim" disabled={memuat}>
            {memuat ? "Memeriksa…" : "Periksa kode"}
          </button>
        </div>
        <p className="ct-hint" id="ct-petunjuk">
          Kode muncul di pesan setelah Anda mengirim kritik, saran, atau pengaduan. Tidak
          perlu mendaftar atau login.
        </p>
      </form>

      <div className="ct-hasil" aria-live="polite">
        {memuat ? <p className="ct-memuat">Memeriksa kode…</p> : null}

        {!memuat && keadaan === "ditemukan" && hasil ? (
          <div className="ct-masuk" key={putaran}>
            <PanelDitemukan data={hasil} />
          </div>
        ) : null}

        {!memuat && keadaan === "tidak-ditemukan" ? (
          <div className="ct-masuk" key={putaran}>
            <PanelTidakDitemukan />
          </div>
        ) : null}

        {!memuat && keadaan === "perlu-db" ? (
          <div className="ct-masuk" key={putaran}>
            <PanelPerluDb />
          </div>
        ) : null}
      </div>

      <section
        className="ct-contoh"
        aria-label="Contoh tampilan hasil pengecekan, bukan data sungguhan"
      >
        <div className="ct-contoh-kepala">
          <p className="ct-contoh-label">Contoh tampilan, bukan data sungguhan</p>
          <div className="ct-pilih" role="group" aria-label="Pilih contoh keadaan">
            <button
              type="button"
              className="ct-chip"
              aria-pressed={contoh === "ketemu"}
              onClick={() => {
                setContoh("ketemu");
                setContohBerubah(true);
              }}
            >
              Ditemukan
            </button>
            <button
              type="button"
              className="ct-chip"
              aria-pressed={contoh === "tidak"}
              onClick={() => {
                setContoh("tidak");
                setContohBerubah(true);
              }}
            >
              Tidak ditemukan
            </button>
            <button
              type="button"
              className="ct-chip"
              aria-pressed={contoh === "db"}
              onClick={() => {
                setContoh("db");
                setContohBerubah(true);
              }}
            >
              Perlu database
            </button>
          </div>
        </div>

        <div
          className={contohBerubah ? "ct-masuk" : undefined}
          key={`contoh-${contoh}`}
        >
          {contoh === "ketemu" ? <PanelDitemukan data={CONTOH_HASIL} contoh /> : null}
          {contoh === "tidak" ? <PanelTidakDitemukan contoh /> : null}
          {contoh === "db" ? <PanelPerluDb contoh /> : null}
        </div>
      </section>
    </>
  );
}
