// Visual Hubungkan Google: tombol gerbang + baris status Pengaturan.
// Data/logic di googleKasol.ts; file ini hanya tampilan + handler UI.
import { useState } from "react";
import { AlertTriangle, Link2, Link2Off } from "lucide-react";
import {
  PERINGATAN_GOOGLE_BERSAMA, catatanGoogleTertaut, emailTersamar,
  hubungkanGoogle, putusGoogle,
} from "./googleKasol";

/** Logo "G" Google sederhana (4 warna resmi). */
export function LogoGoogle({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/>
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
      <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/>
    </svg>
  );
}

export function PemisahAtau() {
  return (
    <div className="pemisah-atau" aria-hidden="true"><span>atau</span></div>
  );
}

export function TombolGoogle({
  label = "Masuk dengan Google",
  onClick,
  disabled = false,
}: {
  label?: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className="btn google-btn block"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
    >
      <LogoGoogle size={20} />
      {label}
    </button>
  );
}

/**
 * Baris Google di Pengaturan, tepat di bawah kartu Akun aktif
 * konsep A. Status sekali tampil: tertaut (email tersamar, dari
 * catatan perangkat ini) / belum tertaut terbaca. Mode contoh
 * berlabel [CONTOH] dan tombol nonaktif jujur — tidak pura-pura.
 */
export function BarisGooglePengaturan({
  contoh,
  gid,
  toast,
  confirm,
  onSesiBerakhir,
}: {
  contoh: boolean;
  gid: string | null;
  toast: (msg: string) => void;
  confirm: (title: string, body: string, label: string, fn: () => void) => void;
  onSesiBerakhir: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [versi, setVersi] = useState(0);
  void versi;
  const catatan = contoh ? null : catatanGoogleTertaut(gid);
  const tertaut = Boolean(catatan);

  const hubungkan = async () => {
    setError("");
    setBusy(true);
    try {
      await hubungkanGoogle();
      // Sesi Google yang sudah tertaut: status segar tanpa redirect.
      setVersi((v) => v + 1);
      toast("Akun Google sudah tertaut ke Akun Kasol ini.");
      setBusy(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Hubungkan Google belum berhasil. Coba lagi sebentar.");
      setBusy(false);
    }
  };

  const putus = () => {
    confirm(
      "Putus tautan Google?",
      "Sesudah diputus, kamu tidak bisa masuk dengan Google lagi sampai ditautkan ulang. Masuk WhatsApp + PIN tetap bisa, data kos tidak berubah. Kamu akan diminta memilih akun Google untuk membuktikan kepemilikan, lalu kembali ke layar masuk.",
      "Putus tautan",
      () => {
        setError("");
        setBusy(true);
        void putusGoogle()
          .then((hasil) => {
            if (hasil === "selesai") {
              setVersi((v) => v + 1);
              toast("Tautan Google sudah diputus. Masuk lagi dengan WhatsApp + PIN.");
              onSesiBerakhir();
            }
            // "redirect": browser pindah ke Google, callback menyelesaikan.
          })
          .catch((err: unknown) => {
            setError(err instanceof Error ? err.message : "Putus tautan belum berhasil. Coba lagi sebentar.");
            setBusy(false);
          });
      },
    );
  };

  return (
    <div className="card google-card" style={{ padding: "16px" }}>
      <div className="google-row">
        <span className="google-ava"><LogoGoogle size={22} /></span>
        <span className="google-tx">
          <b>Google</b>
          <span>
            {contoh
              ? "[CONTOH] Belum tertaut — tersedia sesudah masuk Akun Kasol."
              : tertaut && catatan
                ? `Tertaut · ${emailTersamar(catatan.email)}`
                : "Belum ada tautan Google terbaca di perangkat ini. Hubungkan supaya bisa masuk tanpa PIN."}
          </span>
        </span>
        <span className={`pill ${tertaut ? "lunas" : "belum"}`}>
          {contoh ? "[CONTOH]" : tertaut ? "Tertaut" : "Belum tertaut"}
        </span>
      </div>
      <p className="google-warn">
        <AlertTriangle size={15} /> {PERINGATAN_GOOGLE_BERSAMA}
      </p>
      {error ? (
        <div className="warnbox" role="alert"><AlertTriangle size={19} /><span>{error}</span></div>
      ) : null}
      {tertaut ? (
        <button type="button" className="btn danger-outline block" aria-label="Putus tautan Google"
          onClick={putus} disabled={busy || contoh}>
          <Link2Off size={18} /> {busy ? "Memproses…" : "Putus tautan"}
        </button>
      ) : (
        <button type="button" className="btn google-btn block" aria-label="Hubungkan Google"
          onClick={() => void hubungkan()} disabled={busy || contoh}>
          <LogoGoogle size={20} /> {busy ? "Mengalihkan ke Google…" : "Hubungkan Google"}
        </button>
      )}
      {!contoh && !tertaut ? (
        <p className="google-note">
          <Link2 size={14} /> Kamu akan memilih akun Google, lalu kembali ke sini. Akun Kasol, peran, dan saldomu tetap sama.
        </p>
      ) : null}
    </div>
  );
}
