/* Island interaktif Ide Bisnis (migrasi Astro) — logika & markup
   dipindah verbatim dari App.tsx beta (commit sumber di
   idebisnis-beta-deploy-20261212) supaya paritas auth/checkout/
   belajar/template tidak ditulis ulang. Navigasi hash lama diganti
   URL bersih lewat go() di shared.tsx. */
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import {
  FIELDS,
  PinField,
  SESSION_KEY,
} from "./shared";
import {
  api,
  type Blueprint,
} from "./deps";
import { TurnstileBox, useTurnstile } from "./turnstile";
import {
  TUJUAN_SESUDAH_MASUK_DEFAULT,
  googleTautPending,
  lanjutTautGoogleSesudahWa,
  masukGoogle,
  prosesCallbackGoogle,
  validasiTujuanSesudahMasuk,
} from "../lib/google-auth";

export function KasolLogin({
  onAuth,
  tujuanSesudahMasuk,
}: {
  onAuth: (token: string) => void;
  /* Tujuan asal eksplisit (gerbang checkout: slug+paket halaman
     ini). Tanpa ini perilaku bawaan pemanggil tetap: /masuk/ ->
     Blueprint Saya, gerbang dashboard/checkout tetap di halaman. */
  tujuanSesudahMasuk?: string;
}) {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<"masuk" | "daftar">("masuk");
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [pin, setPin] = useState("");
  const [pin2, setPin2] = useState("");
  const [error, setError] = useState("");
  /* Verifikasi keamanan Turnstile untuk masuk WA+PIN (dan masuk
     otomatis sesudah daftar). Masuk dengan Google tidak memakai
     widget ini. Widget gagal dimuat tidak mengunci form selama
     CAPTCHA belum aktif di server. */
  const turnstile = useTurnstile();
  const [googleBusy, setGoogleBusy] = useState(false);
  const [googleNote, setGoogleNote] = useState(
    () =>
      typeof window !== "undefined" && googleTautPending()
        ? "Penautan Google-mu belum selesai. Masuk atau daftar WA+PIN dulu ya, sesudah itu Google ditautkan otomatis."
        : "",
  );
  /* Login WA sukses tapi penautan Google belum selesai: kabar
     berkode ditampilkan dulu, lanjut ke tujuan atas klik pengguna
     (bukan dibersihkan diam-diam lalu halaman berpindah). */
  const [lanjutTertunda, setLanjutTertunda] = useState<{
    token: string;
    tujuan?: string;
    peringatan: string;
  } | null>(null);
  const callbackJalan = useRef(false);
  /* Selesai masuk: tujuan asal non-bawaan di halaman lain
     (checkout dari callback /masuk/) dituju langsung; tujuan
     bawaan atau halaman yang sama memakai onAuth pemanggil
     supaya gerbang checkout/dashboard tidak memuat ulang. */
  const selesaiMasuk = (token: string, tujuanMentah?: string) => {
    const tujuan = tujuanMentah
      ? validasiTujuanSesudahMasuk(tujuanMentah)
      : "";
    if (
      tujuan &&
      tujuan !== TUJUAN_SESUDAH_MASUK_DEFAULT &&
      typeof window !== "undefined" &&
      new URL(tujuan, window.location.origin).pathname !==
        window.location.pathname
    ) {
      try {
        window.localStorage.setItem(SESSION_KEY, token);
      } catch {
        /* penanda sesi best-effort; sesi Supabase sumber kebenaran */
      }
      window.location.assign(tujuan);
      return;
    }
    onAuth(token);
    queryClient.invalidateQueries({ queryKey: ["state"] });
  };
  useEffect(() => {
    if (callbackJalan.current || typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("google") === "mulai") {
      callbackJalan.current = true;
      setGoogleBusy(true);
      void masukGoogle(tujuanSesudahMasuk).then((r) => {
        if (!r.ok) {
          setGoogleBusy(false);
          setError(r.reason ?? "Google belum bisa dibuka.");
        }
      });
      return;
    }
    if (params.get("google") !== "callback" && !params.get("code")) return;
    callbackJalan.current = true;
    setGoogleBusy(true);
    void prosesCallbackGoogle().then((hasil) => {
      window.history.replaceState(null, "", window.location.pathname);
      if (hasil.status === "masuk") {
        selesaiMasuk("akun-kasol", hasil.tujuan);
        return;
      }
      setGoogleBusy(false);
      setError(hasil.reason);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const auth = useMutation({
    mutationFn: async () =>
      tab === "daftar"
        ? await api.registerAccount({
            name: name.trim(),
            whatsapp: whatsapp.trim(),
            pin,
            captchaToken: turnstile.token || undefined,
          })
        : await api.loginAccount({
            whatsapp: whatsapp.trim(),
            pin,
            captchaToken: turnstile.token || undefined,
          }),
    /* Token sekali pakai terpakai percobaan ini: ambil yang segar
       untuk percobaan berikutnya. */
    onSettled: () => turnstile.reset(),
    onSuccess: async (res) => {
      setError("");
      /* Google pending: tautkan dulu (JWT tersimpan, atau OAuth
         sekali lagi — halaman berpindah, berhenti di sini).
         Tujuan asal checkout dipulihkan di jalur WA ini juga;
         penautan yang belum selesai dikabari berkode dulu. */
      const lanjut = await lanjutTautGoogleSesudahWa();
      if (lanjut.dialihkan) return;
      const tujuan = lanjut.tujuan ?? tujuanSesudahMasuk;
      if (lanjut.peringatan) {
        setLanjutTertunda({ token: res.token, tujuan, peringatan: lanjut.peringatan });
        return;
      }
      selesaiMasuk(res.token, tujuan);
    },
    onError: (e) => {
      const message = e instanceof Error ? e.message : "Gagal masuk. Coba lagi.";
      setError(message);
      if (message.includes("sudah punya Akun Kasol")) setTab("masuk");
    },
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    /* Enter berulang tidak menjalankan percobaan kedua dengan
       token yang sama selagi percobaan pertama berjalan. */
    if (auth.isPending) return;
    if (tab === "daftar" && name.trim().length < 2) return setError("Isi nama lengkapmu dulu.");
    if (whatsapp.replace(/\D/g, "").length < 9)
      return setError("Nomor WhatsApp minimal 9 digit.");
    if (tab === "daftar" && !/^\d{6}$/.test(pin))
      return setError("PIN baru wajib tepat 6 digit angka.");
    if (tab === "masuk" && !/^\d{6}$/.test(pin))
      return setError(
        "PIN wajib tepat 6 digit angka. Kalau PIN lamamu lebih dari 6 digit, PIN itu tidak bisa dipakai masuk lagi — reset PIN lewat chat admin KasirSolo ya.",
      );
    if (tab === "daftar" && pin !== pin2) return setError("Ulangi PIN-nya belum sama.");
    if (turnstile.status === "memuat")
      return setError(
        "Verifikasi keamanan lagi disiapkan. Tunggu kotak verifikasi selesai, lalu tekan tombolnya lagi ya.",
      );
    setError("");
    auth.mutate();
  };
  const digits = (v: string, max = 6) => v.replace(/\D/g, "").slice(0, max);
  return (
    <form className="panel auth-panel" onSubmit={submit} noValidate>
      <div className="auth-tabs" role="tablist" aria-label="Masuk atau daftar Akun Kasol">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "masuk"}
          className={tab === "masuk" ? "on" : undefined}
          onClick={() => {
            setTab("masuk");
            setError("");
          }}
        >
          Masuk
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "daftar"}
          className={tab === "daftar" ? "on" : undefined}
          onClick={() => {
            setTab("daftar");
            setPin((v) => v.slice(0, 6));
            setError("");
          }}
        >
          Daftar
        </button>
      </div>
      <h2>{tab === "masuk" ? "Masuk dengan Akun Kasol" : "Daftar Akun Kasol"}</h2>
      <p className="sub">
        Masuk dengan nomor WA + PIN Akun Kasolmu. Blueprint dan progress
        belajarmu nempel ke akun ini.
      </p>
      {tab === "daftar" && (
        <>
          <label className="field-label" htmlFor="kasol-nama">
            Nama lengkap
          </label>
          <input
            id="kasol-nama"
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            {...FIELDS.registerAccount.name}
            autoComplete="name"
            autoCorrect="off"
            autoCapitalize="words"
            spellCheck={false}
            placeholder="Nama kamu"
          />
        </>
      )}
      <label className="field-label" htmlFor="kasol-wa">
        Nomor WhatsApp
      </label>
      <input
        id="kasol-wa"
        className="input"
        value={whatsapp}
        onChange={(e) => setWhatsapp(e.target.value)}
        {...FIELDS.loginAccount.whatsapp}
        inputMode="tel"
        autoComplete="tel"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        placeholder="08xxxxxxxxxx"
      />
      <PinField
        id="kasol-pin"
        label={tab === "daftar" ? "PIN baru 6 digit" : "PIN 6 digit"}
        value={pin}
        onChange={(value) => setPin(digits(value))}
        autoComplete={tab === "daftar" ? "new-password" : "current-password"}
        onOverflow={() =>
          setError(
            "PIN wajib tepat 6 digit angka. Kalau PIN lamamu lebih dari 6 digit, PIN itu tidak bisa dipakai masuk lagi — reset PIN lewat chat admin KasirSolo ya.",
          )
        }
      />
      {tab === "daftar" && (
        <PinField
          id="kasol-pin2"
          label="Ulangi PIN"
          value={pin2}
          onChange={(value) => setPin2(digits(value))}
          onOverflow={() => setError("PIN baru wajib tepat 6 digit angka.")}
          autoComplete="new-password"
        />
      )}
      {tab === "daftar" && (
        <p className="legal-consent-text">
            Dengan mendaftar, kamu menyetujui{" "}
            <a href="/syarat/" target="_blank" rel="noopener noreferrer">Syarat &amp; Ketentuan</a>,{" "}
            <a href="/privasi/" target="_blank" rel="noopener noreferrer">Kebijakan Privasi</a>, dan{" "}
            <a href="/refund/" target="_blank" rel="noopener noreferrer">Kebijakan Refund</a>{" "}
            Ide Bisnis by KasirSolo, termasuk pemakaian nama dan nomor WhatsApp kamu untuk
            Akun Kasol serta dihubungi lewat WhatsApp terkait akun atau pesanan kamu.
        </p>
      )}
      <TurnstileBox boxRef={turnstile.boxRef} status={turnstile.status} />
      {error && (
        <p className="alert" role="alert" style={{ marginBottom: 12 }}>
          {error}
        </p>
      )}
      {lanjutTertunda && (
        <div className="alert" role="alert" style={{ marginBottom: 12 }}>
          <p style={{ margin: 0 }}>{lanjutTertunda.peringatan}</p>
          <button
            type="button"
            className="btn btn-lime"
            style={{ width: "100%", marginTop: 10 }}
            onClick={() => selesaiMasuk(lanjutTertunda.token, lanjutTertunda.tujuan)}
          >
            {lanjutTertunda.tujuan?.startsWith("/checkout/")
              ? "Lanjut ke checkout →"
              : "Lanjut masuk →"}
          </button>
        </div>
      )}
      <button type="submit" className="btn btn-lime" style={{ width: "100%" }} disabled={auth.isPending || !!lanjutTertunda}>
        {auth.isPending ? "Memproses…" : tab === "masuk" ? "Masuk →" : "Daftar & Masuk →"}
      </button>
      <div className="auth-divider" aria-hidden="true"><span>atau</span></div>
      {googleNote && (
        <p className="alert" role="status" style={{ marginBottom: 12 }}>
          {googleNote}
        </p>
      )}
      <button
        type="button"
        className="btn btn-google"
        style={{ width: "100%" }}
        disabled={googleBusy || auth.isPending}
        onClick={() => {
          setError("");
          setGoogleBusy(true);
          void masukGoogle(tujuanSesudahMasuk).then((r) => {
            if (!r.ok) {
              setGoogleBusy(false);
              setError(r.reason ?? "Google belum bisa dibuka.");
            }
          });
        }}
      >
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>
        {googleBusy ? "Membuka Google…" : "Masuk dengan Google"}
      </button>
      <p style={{ color: "var(--muted)", fontSize: 12, lineHeight: 1.6, margin: "10px 0 0" }}>
        Belum punya Akun Kasol? Akunmu dibuat otomatis dari Google dan langsung masuk — nomor WhatsApp bisa dilengkapi belakangan. Jangan pakai akun Google bersama orang lain.
      </p>
      <p style={{ color: "var(--muted)", fontSize: 13, lineHeight: 1.65, margin: "12px 0 0" }}>
        {tab === "masuk"
          ? "Belum punya akun? Pindah ke tab Daftar. PIN lama lebih dari 6 digit tidak bisa dipakai masuk lagi — reset PIN lewat chat admin KasirSolo. Lupa PIN? Hubungi admin KasirSolo."
          : "Sudah punya Akun Kasol? Pindah ke tab Masuk."}
      </p>
    </form>
  );
}


