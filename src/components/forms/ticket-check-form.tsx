"use client";

import { useState, type FormEvent } from "react";

/**
 * Cek status tiket kritik-saran.
 *
 * Endpoint `GET /api/v1/tickets/feedbacks/{kode}` sudah ada dan sengaja hanya
 * mengembalikan kode, status, serta waktu. Tidak ada nama, telepon, atau isi
 * pesan yang dikirim balik, jadi halaman ini aman dibuka tanpa sesi.
 */
type StatusTiket = {
  ticket_code: string;
  status: string;
  created_at: string;
  updated_at: string;
};

const LABEL_STATUS: Record<string, string> = {
  new: "Baru",
  in_progress: "Sedang diproses",
  resolved: "Selesai",
  rejected: "Ditolak",
};

export default function TicketCheckForm() {
  const [kode, setKode] = useState("");
  const [hasil, setHasil] = useState<StatusTiket | null>(null);
  const [galat, setGalat] = useState("");
  const [memuat, setMuat] = useState(false);

  async function cari(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const bersih = kode.trim().toUpperCase();
    if (bersih === "") {
      setGalat("Masukkan kode tiket terlebih dahulu.");
      setHasil(null);
      return;
    }

    setMuat(true);
    setGalat("");
    setHasil(null);
    try {
      const res = await fetch(
        `/api/v1/tickets/feedbacks/${encodeURIComponent(bersih)}`,
        { headers: { accept: "application/json" } },
      );
      const body = (await res.json()) as {
        data?: StatusTiket;
        error?: { message?: string };
      };
      if (res.ok && body.data) {
        setHasil(body.data);
        return;
      }
      setGalat(
        res.status === 404
          ? "Tiket dengan kode itu tidak ditemukan. Periksa kembali kode yang Anda terima."
          : res.status === 429
            ? "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi."
            : res.status === 503
              ? "Layanan cek tiket sedang tidak tersedia. Coba lagi nanti."
              : (body.error?.message ?? "Kode tiket tidak dapat diperiksa."),
      );
    } catch {
      setGalat("Tidak bisa menghubungi server. Periksa koneksi lalu coba lagi.");
    } finally {
      setMuat(false);
    }
  }

  return (
    <>
      <form onSubmit={cari} noValidate>
        <div className="mb-3">
          <label className="form-label" htmlFor="kode-tiket">
            Kode tiket
          </label>
          <input
            id="kode-tiket"
            name="kode-tiket"
            className="form-control"
            placeholder="Misalnya KS-AB3K7M2P"
            value={kode}
            onChange={(e) => setKode(e.target.value)}
            aria-describedby="kode-tiket-bantuan"
            autoComplete="off"
          />
          <div className="form-text" id="kode-tiket-bantuan">
            Kode muncul di pesan setelah Anda mengirim kritik, saran, atau
            pengaduan. Tidak perlu mendaftar atau login.
          </div>
        </div>
        <button type="submit" className="btn btn-primary" disabled={memuat}>
          {memuat ? "Memeriksa…" : "Cek status"}
        </button>
      </form>

      <p className="form-konteks mt-3" role="status" aria-live="polite">
        {galat || ""}
      </p>

      {hasil ? (
        <div className="card mt-3">
          <div className="card-content">
            <h3 className="card-title">Tiket {hasil.ticket_code}</h3>
            <p className="detail-lead">
              Status: <strong>{LABEL_STATUS[hasil.status] ?? hasil.status}</strong>
            </p>
            <p className="form-konteks mb-1">
              Diterima: {hasil.created_at}
            </p>
            <p className="form-konteks mb-0">
              Terakhir diperbarui: {hasil.updated_at}
            </p>
          </div>
        </div>
      ) : null}
    </>
  );
}
