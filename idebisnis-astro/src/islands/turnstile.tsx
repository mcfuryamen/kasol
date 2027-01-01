import { useCallback, useEffect, useRef, useState } from "react";

/* Widget Cloudflare Turnstile untuk form masuk/daftar Akun Kasol
   (CAPTCHA satu pintu, rencana keamanan 1 Jan 2027). Token dari
   widget dikirim form ke api.loginAccount/registerAccount, lalu
   diteruskan Edge Function account-login ke Supabase Auth.

   Site key itu publik (bukan secret): nilai bawaan widget
   "Kasol Login" milik Amin, bisa ditimpa env build
   PUBLIC_TURNSTILE_SITE_KEY. Secret key tidak pernah ada di klien;
   Amin menempelnya sendiri di dashboard Supabase saat CAPTCHA
   diaktifkan paling akhir.

   Token sekali pakai dan berumur pendek: sesudah tiap percobaan
   masuk/daftar form wajib reset() supaya percobaan berikutnya
   memakai token segar, termasuk masuk otomatis sesudah daftar.
   Selama CAPTCHA dashboard masih mati, login tanpa token tetap
   jalan seperti lama; karena itu widget yang gagal dimuat
   (hostname preview/webview tidak diizinkan) tidak mengunci form:
   status "gagal" membiarkan pengguna tetap mencoba masuk, dan
   sesudah CAPTCHA aktif server menjawab pesan verifikasi yang
   spesifik. Login Google tidak memakai widget ini. */

const env: Record<string, string | undefined> =
  (import.meta as { env?: Record<string, string | undefined> }).env ?? {};

export const TURNSTILE_SITE_KEY =
  (env.PUBLIC_TURNSTILE_SITE_KEY ?? "").trim() ||
  "0x4AAAAAAHMLEx1Nnl00UQEo";

interface TurnstileApi {
  render(
    el: HTMLElement,
    options: Record<string, unknown>,
  ): string;
  reset(widgetId?: string): void;
  remove(widgetId?: string): void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let scriptPromise: Promise<TurnstileApi> | null = null;

function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (!scriptPromise) {
    scriptPromise = new Promise<TurnstileApi>((resolve, reject) => {
      /* Script yang menggantung (bukan error) tidak boleh
         mengunci kirim selamanya: 12 detik tanpa hasil dianggap
         gagal muat, form tetap boleh mencoba masuk. */
      const timer = window.setTimeout(() => {
        scriptPromise = null;
        reject(new Error("turnstile timeout"));
      }, 12000);
      const script = document.createElement("script");
      script.src =
        "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.defer = true;
      script.onload = () => {
        window.clearTimeout(timer);
        if (window.turnstile) resolve(window.turnstile);
        else reject(new Error("turnstile tidak tersedia"));
      };
      script.onerror = () => {
        window.clearTimeout(timer);
        /* Gagal muat tidak di-cache: percobaan berikutnya boleh
           memuat ulang, mis. sesudah jaringan pulih. */
        scriptPromise = null;
        script.remove();
        reject(new Error("turnstile gagal dimuat"));
      };
      document.head.appendChild(script);
    });
  }
  return scriptPromise;
}

export type TurnstileStatus = "memuat" | "siap" | "gagal";

export function useTurnstile() {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);
  const errorRetriedRef = useRef(false);
  const [token, setToken] = useState("");
  const [status, setStatus] = useState<TurnstileStatus>("memuat");

  useEffect(() => {
    let alive = true;
    loadTurnstile()
      .then((api) => {
        if (!alive || !boxRef.current || widgetIdRef.current) return;
        widgetIdRef.current = api.render(boxRef.current, {
          sitekey: TURNSTILE_SITE_KEY,
          language: "id",
          /* flexible butuh lebar min 300px; kontainer HP kecil
             (320/360) memakai compact supaya tidak terpotong. */
          size:
            boxRef.current.clientWidth > 0 &&
            boxRef.current.clientWidth < 300
              ? "compact"
              : "flexible",
          callback: (value: string) => {
            errorRetriedRef.current = false;
            setToken(value);
            setStatus("siap");
          },
          /* Token kedaluwarsa di form yang lama terbuka: buang
             token lama, widget menyegarkan sendiri dan callback
             memberi token baru. */
          "expired-callback": () => {
            setToken("");
            setStatus("memuat");
          },
          "error-callback": () => {
            setToken("");
            /* Coba lagi sekali otomatis (gangguan sesaat);
               error kedua baru dinyatakan gagal. */
            if (!errorRetriedRef.current && widgetIdRef.current) {
              errorRetriedRef.current = true;
              setStatus("memuat");
              window.setTimeout(() => {
                try {
                  window.turnstile?.reset(widgetIdRef.current ?? undefined);
                } catch {
                  setStatus("gagal");
                }
              }, 1500);
            } else {
              setStatus("gagal");
            }
            return true;
          },
        });
      })
      .catch(() => {
        if (alive) setStatus("gagal");
      });
    return () => {
      alive = false;
      if (widgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          /* widget sudah lepas bersama DOM-nya */
        }
      }
      widgetIdRef.current = null;
    };
  }, []);

  /* Ambil token segar untuk percobaan berikutnya. Token lama
     dibuang duluan supaya tidak pernah terkirim dua kali. */
  const reset = useCallback(() => {
    setToken("");
    if (widgetIdRef.current && window.turnstile) {
      setStatus("memuat");
      try {
        window.turnstile.reset(widgetIdRef.current);
      } catch {
        setStatus("gagal");
      }
    }
  }, []);

  return { boxRef, token, status, reset };
}

export function TurnstileBox({
  boxRef,
  status,
}: {
  boxRef: React.RefObject<HTMLDivElement | null>;
  status: TurnstileStatus;
}) {
  return (
    <div className="turnstile-wrap">
      <div
        ref={boxRef}
        className="turnstile-box"
        aria-label="Verifikasi keamanan"
      />
      <p className="turnstile-note" role="status">
        {status === "memuat"
          ? "Menyiapkan verifikasi keamanan…"
          : status === "gagal"
            ? "Kotak verifikasi tidak bisa dimuat di alamat ini. Kamu tetap bisa mencoba masuk; kalau ditolak, buka halaman ini di browser biasa ya."
            : "Verifikasi keamanan siap."}
      </p>
    </div>
  );
}
