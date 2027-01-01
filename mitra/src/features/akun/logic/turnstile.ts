/**
 * Widget Cloudflare Turnstile untuk form Masuk/Daftar WA+PIN Mitra
 * (CAPTCHA satu pintu, rencana keamanan 1 Jan 2027). Token dari widget
 * dikirim form ke lib/account (masuk/daftar), lalu diteruskan Edge
 * Function account-login ke Supabase Auth.
 *
 * Site key itu publik (bukan secret): nilai bawaan widget
 * "Kasol Login" milik Amin, bisa ditimpa env build
 * PUBLIC_TURNSTILE_SITE_KEY. Secret key tidak pernah ada di klien;
 * Amin menempelnya sendiri di dashboard Supabase saat CAPTCHA
 * diaktifkan paling akhir.
 *
 * Token sekali pakai dan berumur pendek: sesudah tiap percobaan
 * masuk/daftar form wajib reset() supaya percobaan berikutnya memakai
 * token segar, termasuk masuk otomatis sesudah daftar. Selama CAPTCHA
 * dashboard masih mati, login tanpa token tetap jalan seperti lama;
 * karena itu widget yang gagal dimuat (hostname preview/webview tidak
 * diizinkan) tidak mengunci form: status "gagal" membiarkan pengguna
 * tetap mencoba masuk, dan sesudah CAPTCHA aktif server menjawab pesan
 * verifikasi yang spesifik. Login Google tidak memakai widget ini.
 *
 * Gagal muat tidak permanen sampai reload: reset() sesudah status
 * "gagal" (dipanggil form di finally tiap percobaan) mencoba memuat
 * ulang script + render widget lagi, berjeda supaya tidak loop.
 * Status kembali "memuat" selama pemulihan, lalu "siap"/"gagal";
 * selama "gagal" form tetap tidak terkunci.
 */

const env: Record<string, string | undefined> =
  (import.meta as { env?: Record<string, string | undefined> }).env ?? {};

export const TURNSTILE_SITE_KEY =
  (env.PUBLIC_TURNSTILE_SITE_KEY ?? '').trim() ||
  '0x4AAAAAAHMLEx1Nnl00UQEo';

interface TurnstileApi {
  render(el: HTMLElement, options: Record<string, unknown>): string;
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
      /* Script yang menggantung (bukan error) tidak boleh mengunci
         kirim selamanya: 12 detik tanpa hasil dianggap gagal muat,
         form tetap boleh mencoba masuk. */
      const script = document.createElement('script');
      const timer = window.setTimeout(() => {
        /* Timeout tidak di-cache dan tag-nya dibuang: pemulihan
           berikutnya memuat script segar, bukan menunggu yang ini. */
        scriptPromise = null;
        script.remove();
        reject(new Error('turnstile timeout'));
      }, 12000);
      script.src =
        'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.defer = true;
      script.onload = () => {
        window.clearTimeout(timer);
        if (window.turnstile) resolve(window.turnstile);
        else {
          /* Script termuat tanpa API juga tidak di-cache, supaya
             pemulihan berikutnya benar-benar memuat ulang. */
          scriptPromise = null;
          script.remove();
          reject(new Error('turnstile tidak tersedia'));
        }
      };
      script.onerror = () => {
        window.clearTimeout(timer);
        /* Gagal muat tidak di-cache: percobaan berikutnya boleh
           memuat ulang, mis. sesudah jaringan pulih. */
        scriptPromise = null;
        script.remove();
        reject(new Error('turnstile gagal dimuat'));
      };
      document.head.appendChild(script);
    });
  }
  return scriptPromise;
}

export type TurnstileStatus = 'memuat' | 'siap' | 'gagal';

export interface TurnstileHandle {
  token: () => string;
  status: () => TurnstileStatus;
  reset: () => void;
}

/**
 * Pasang satu widget di kotak form. Dua form (Masuk/Daftar) memakai
 * widget masing-masing supaya tokennya tidak saling berebut; tag
 * script-nya berbagi satu muatan lewat loadTurnstile().
 */
export function pasangTurnstile(
  box: HTMLElement | null,
  note: HTMLElement | null,
): TurnstileHandle {
  let token = '';
  let status: TurnstileStatus = 'memuat';
  let widgetId: string | null = null;
  let errorRetried = false;

  const gambarStatus = () => {
    if (!note) return;
    note.textContent =
      status === 'memuat'
        ? 'Menyiapkan verifikasi keamanan…'
        : status === 'gagal'
          ? 'Kotak verifikasi belum bisa dimuat. Kamu tetap bisa mencoba masuk atau daftar; sesudah percobaan, verifikasi dicoba dimuat lagi. Kalau tetap gagal, tunggu beberapa detik lalu coba lagi, atau muat ulang halaman ini ya.'
          : 'Verifikasi keamanan siap.';
  };
  const setStatus = (s: TurnstileStatus) => {
    status = s;
    gambarStatus();
  };
  gambarStatus();

  /* Pemulihan sesudah gagal berjeda minimal segini sejak percobaan
     pemulihan terakhir, supaya submit beruntun tidak memuat ulang
     script terus-menerus (loop). Di luar jeda itu, tiap reset()
     sesudah percobaan boleh mencoba lagi tanpa batas total, jadi
     gangguan jaringan sesaat pulih tanpa reload halaman. */
  const JEDA_PEMULIHAN_MS = 5000;
  let sedangMemuat = false;
  let pemulihanTerakhir = 0;
  const muatDanRender = () => {
    if (!box || sedangMemuat || widgetId) return;
    sedangMemuat = true;
    errorRetried = false;
    setStatus('memuat');
    loadTurnstile()
      .then((api) => {
        if (widgetId || !box) return;
        /* flexible butuh lebar min 300px; kontainer HP kecil
           (320/360) memakai compact supaya tidak terpotong. Form
           Daftar awalnya tersembunyi (lebar 0), jadi lebarnya
           diperkirakan dari kartu induknya dikurangi padding. */
        const kartu = box.closest<HTMLElement>('.card');
        const lebar =
          box.clientWidth ||
          (kartu ? Math.max(0, kartu.clientWidth - 40) : 0);
        /* Render ulang sesudah gagal: bersihkan sisa iframe render
           sebelumnya supaya tidak dobel di kotak yang sama. */
        box.innerHTML = '';
        widgetId = api.render(box, {
          sitekey: TURNSTILE_SITE_KEY,
          language: 'id',
          size: lebar > 0 && lebar < 300 ? 'compact' : 'flexible',
          callback: (value: string) => {
            errorRetried = false;
            token = value;
            setStatus('siap');
          },
          /* Token kedaluwarsa di form yang lama terbuka: buang token
             lama, widget menyegarkan sendiri dan callback memberi
             token baru. */
          'expired-callback': () => {
            token = '';
            setStatus('memuat');
          },
          'error-callback': () => {
            token = '';
            /* Coba lagi sekali otomatis (gangguan sesaat); error
               kedua baru dinyatakan gagal. */
            if (!errorRetried && widgetId) {
              errorRetried = true;
              setStatus('memuat');
              window.setTimeout(() => {
                try {
                  window.turnstile?.reset(widgetId ?? undefined);
                } catch {
                  setStatus('gagal');
                }
              }, 1500);
            } else {
              setStatus('gagal');
            }
            return true;
          },
        });
      })
      .catch(() => setStatus('gagal'))
      .finally(() => { sedangMemuat = false; });
  };
  if (box) muatDanRender();
  else setStatus('gagal');

  return {
    token: () => token,
    status: () => status,
    /* Ambil token segar untuk percobaan berikutnya. Token lama
       dibuang duluan supaya tidak pernah terkirim dua kali.
       Widget yang belum ter-render (script/render gagal) tidak lagi
       no-op: reset ini memuat ulang script + render widget lagi
       (berjeda, lihat JEDA_PEMULIHAN_MS), status kembali "memuat"
       lalu "siap"/"gagal" dari callback. Selama "gagal" form tidak
       terkunci, jadi pemulihan berjalan sesudah percobaan pengguna
       berikutnya, bukan menghalanginya. */
    reset: () => {
      token = '';
      if (widgetId && window.turnstile) {
        errorRetried = false;
        setStatus('memuat');
        try {
          window.turnstile.reset(widgetId);
          return;
        } catch {
          /* Widget rusak: buang, lalu render ulang di bawah. */
          try { window.turnstile.remove(widgetId); } catch { /* abaikan */ }
          widgetId = null;
        }
      } else if (widgetId) {
        /* API hilang padahal widget pernah ter-render: anggap mati,
           muat ulang dari awal di bawah. */
        widgetId = null;
      }
      if (!box) {
        setStatus('gagal');
        return;
      }
      if (sedangMemuat) {
        setStatus('memuat');
        return;
      }
      const kini = Date.now();
      if (kini - pemulihanTerakhir < JEDA_PEMULIHAN_MS) {
        setStatus('gagal');
        return;
      }
      pemulihanTerakhir = kini;
      muatDanRender();
    },
  };
}
