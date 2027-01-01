// ============================================================================
// account-login — Supabase Edge Function (Deno), baru 2026-12-14
// Jalur masuk Akun Kasol (WA + PIN 6 digit) dengan lockout progresif
// per akun + IP, TANPA OTP WA (keputusan nobi).
//
// Kenapa Edge Function: signInWithPassword langsung ke Supabase Auth
// tidak punya lockout per akun yang bisa kita atur. Fungsi ini memeriksa
// gerbang auth_login_guard (migrasi ide-bisnis-ai-auth-hardening) SEBELUM
// mencoba password, mencatat hasil, lalu meneruskan password grant ke
// Auth dan mengembalikan sesi untuk supabase.auth.setSession() klien.
//
// BATAS JUJUR: selama endpoint Auth publik (/auth/v1/token) masih bisa
// dipanggil langsung dengan anon key, penyerang bisa melewati gerbang
// ini. Penutupnya konfigurasi dashboard (CAPTCHA Auth + rate limit
// sign-in) — langkah + dampaknya di
// control/docs/ide-bisnis-ai-auth-hardening.md. Fungsi ini tetap berguna:
// klien resmi lewat sini, lockout + audit percobaan tercatat.
//
// Kontrak:
//   POST {wa, pin, captchaToken?}
//        captchaToken = token Turnstile sekali pakai dari widget klien.
//        Diteruskan ke Supabase Auth sebagai
//        gotrue_meta_security.captcha_token. Selama CAPTCHA dashboard
//        masih mati token diabaikan Auth, jadi klien lama tanpa token
//        tetap bisa masuk dan rilis bertahap aman. Sesudah dashboard
//        aktif, login tanpa token valid ditolak Auth dan dipetakan ke
//        code 'captcha_failed' (bukan invalid_credentials, dan TIDAK
//        dicatat sebagai kegagalan PIN ke lockout).
//   200 {ok:true, access_token, refresh_token, expires_in, token_type,
//        user, weak_pin}  weak_pin=true -> klien minta ganti PIN
//   401 {ok:false, code:'invalid_credentials'}  // sama untuk WA tak
//        dikenal dan PIN salah (anti-enumerasi)
//   401 {ok:false, code:'captcha_failed', reason}  // verifikasi
//        keamanan gagal/kedaluwarsa; klien reset widget, ambil token
//        BARU, lalu coba lagi. Token lama tidak boleh dipakai ulang.
//   401 {ok:false, code:'pin_reset_required', reason}  // PIN >6 digit:
//        keputusan pemilik 2026-12-19, PIN lama tidak bisa masuk lagi
//   429 {ok:false, code:'locked'|'rate_limited', retry_after_sec}
//   503 {ok:false, code:'login_unavailable'}    // gerbang gagal = tutup
//
// ENV: SUPABASE_URL / SUPABASE_ANON_KEY / SUPABASE_SERVICE_ROLE_KEY
// (otomatis), ACCOUNT_CORS_ORIGIN menambah origin baseline.
// Deploy: migrasi hardening DULU, baru fungsi ini, baru klien dialihkan
// (patch instruction di dokumen pendamping). Klien LIVE lama yang masih
// signInWithPassword langsung tidak putus oleh fungsi ini.
// Urutan CAPTCHA (rencana 1 Jan 2027): fungsi ini dulu, lalu widget
// klien per aplikasi, dashboard CAPTCHA diaktifkan PALING AKHIR oleh
// pemilik. Server TIDAK pernah mengulang password grant dengan token
// yang sama: token Turnstile sekali pakai, retry harus dari klien
// dengan token segar.
// ============================================================================

const SB_URL = (Deno.env.get('SUPABASE_URL') || '').replace(/\/$/, '');
const SB_ANON = Deno.env.get('SUPABASE_ANON_KEY') || '';
const SB_SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';

const BASELINE_ORIGINS = [
  'https://idebisnis.kasirsolo.com',
  'http://localhost:13133',
  'http://127.0.0.1:13133',
  'https://mitra.kasirsolo.com',
  'https://mitrabeta.vercel.app',
  'http://localhost:13132',
  'https://kaki5.kasirsolo.com',
  'https://kq5beta.vercel.app',
  'http://localhost:8086',
  'http://127.0.0.1:8086',
  'https://rosok.kasirsolo.com',
  'https://rosok-beta.vercel.app',
  'http://localhost:8084',
  'http://127.0.0.1:8084',
  'https://localhost',
  'capacitor://localhost',
  'https://masjidbeta.vercel.app',
  'https://masjid-beta-mcfury.vercel.app',
  'https://masjid-beta-git-main-mcfury.vercel.app',
  'https://masjid-beta-weld.vercel.app',
  // Company ikut satu pintu account-login (tahap klien CAPTCHA).
  // Origin aplikasi lain (KamarKos, Masjid Neon domain final, beta
  // baru) ditambah lewat env ACCOUNT_CORS_ORIGIN saat tahap kliennya,
  // jangan menebak domain di kode.
  'https://www.kasirsolo.com',
  'https://kasirsolo.com',
];
const ALLOWED_ORIGINS = Array.from(new Set([
  ...BASELINE_ORIGINS,
  ...(Deno.env.get('ACCOUNT_CORS_ORIGIN') || '')
    .split(',').map((s) => s.trim()).filter(Boolean),
  ...(Deno.env.get('IDE_BISNIS_CORS_ORIGIN') || '')
    .split(',').map((s) => s.trim()).filter(Boolean),
]));

const EMAIL_DOMAIN = 'accounts.kasirsolo.local';

function corsHeaders(origin: string | null): HeadersInit {
  const allow = origin && ALLOWED_ORIGINS.includes(origin) ? origin : '';
  const h: Record<string, string> = {
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
    'Cache-Control': 'no-store',
  };
  if (allow) h['Access-Control-Allow-Origin'] = allow;
  return h;
}

const json = (body: unknown, status = 200, origin: string | null = null) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...corsHeaders(origin) },
  });

function normWa(input: string): string | null {
  let v = String(input || '').replace(/[^0-9]/g, '');
  if (!v) return null;
  if (v.startsWith('0')) v = '62' + v.slice(1);
  else if (v.startsWith('8')) v = '62' + v;
  if (v.length < 9 || v.length > 15) return null;
  return v;
}

async function rpc(fn: string, args: Record<string, unknown>): Promise<Record<string, unknown>> {
  const res = await fetch(`${SB_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: {
      apikey: SB_SERVICE,
      Authorization: `Bearer ${SB_SERVICE}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(args),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`rpc ${fn} gagal: ${res.status} ${text.slice(0, 200)}`);
  return (text ? JSON.parse(text) : {}) as Record<string, unknown>;
}

// Rate limit kasar per IP per instance (lapis di atas lockout DB).
const HITS = new Map<string, number[]>();
function rateLimited(ip: string): boolean {
  const now = Date.now();
  const arr = (HITS.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000);
  arr.push(now);
  HITS.set(ip, arr);
  if (HITS.size > 5000) {
    for (const [k, v] of HITS) if (v.every((t) => now - t >= 10 * 60 * 1000)) HITS.delete(k);
  }
  return arr.length > 30;
}

Deno.serve(async (req) => {
  const origin = req.headers.get('origin');
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders(origin) });
  }
  if (req.method !== 'POST') {
    return json({ ok: false, code: 'method_not_allowed' }, 405, origin);
  }
  if (origin && !ALLOWED_ORIGINS.includes(origin)) {
    return json({ ok: false, code: 'origin_not_allowed' }, 403, origin);
  }
  if (!SB_URL || !SB_ANON || !SB_SERVICE) {
    console.error('account-login: env Supabase kosong');
    return json({ ok: false, code: 'login_unavailable' }, 503, origin);
  }
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  if (rateLimited(ip)) {
    return json({ ok: false, code: 'rate_limited', retry_after_sec: 600 }, 429, origin);
  }

  let body: { wa?: string; pin?: string; captchaToken?: unknown };
  try {
    body = await req.json();
  } catch {
    return json({ ok: false, code: 'invalid_credentials' }, 401, origin);
  }
  const wa = normWa(String(body.wa || ''));
  const pin = String(body.pin || '').trim();
  // Token Turnstile: string buram sekali pakai dari widget. Bentuk
  // salah (bukan string / kepanjangan) diperlakukan sama seperti
  // token gagal, dengan pesan yang mengarahkan ambil token baru.
  // Token kosong = klien lama; diteruskan tanpa captcha_token supaya
  // tetap jalan selama CAPTCHA dashboard mati.
  const rawToken = body.captchaToken;
  if (rawToken !== undefined && rawToken !== null && rawToken !== ''
      && (typeof rawToken !== 'string' || rawToken.length > 8192)) {
    return json({
      ok: false,
      code: 'captcha_failed',
      reason: 'Verifikasi keamanan gagal. Tunggu kotak verifikasi selesai, lalu coba masuk lagi ya.',
    }, 401, origin);
  }
  const captchaToken = typeof rawToken === 'string' ? rawToken.trim() : '';
  // PIN tepat 6 digit (keputusan pemilik 2026-12-19 20:11 WIB):
  // PIN lama >6 digit tidak bisa dipakai masuk lagi, harus reset.
  // Jawaban khusus ini hanya bergantung pada bentuk PIN yang dikirim
  // pemanggil sendiri, bukan keberadaan akun, jadi tidak membocorkan
  // enumerasi. Bentuk salah lain tetap sama seperti kredensial salah.
  if (!wa || !/^[0-9]{6}$/.test(pin)) {
    if (wa) await rpc('auth_login_record', { p_wa: wa, p_ip: ip, p_success: false })
      .catch(() => null);
    if (/^[0-9]{7,}$/.test(pin)) {
      return json({
        ok: false,
        code: 'pin_reset_required',
        reason: 'PIN wajib tepat 6 digit angka. Kalau PIN lamamu lebih dari 6 digit, PIN itu tidak bisa dipakai masuk lagi — reset PIN lewat chat admin KasirSolo ya.',
      }, 401, origin);
    }
    return json({ ok: false, code: 'invalid_credentials' }, 401, origin);
  }

  try {
    const guard = await rpc('auth_login_guard', { p_wa: wa, p_ip: ip });
    if (guard.ok !== true) {
      return json({
        ok: false,
        code: 'locked',
        retry_after_sec: Number(guard.retry_after_sec || 60),
      }, 429, origin);
    }

    // Satu kali grant saja. Token CAPTCHA sekali pakai: kegagalan
    // jaringan sesudah permintaan ini terkirim tidak boleh diulang
    // server dengan token yang sama; klien mengambil token baru.
    const res = await fetch(`${SB_URL}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: { apikey: SB_ANON, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: `${wa}@${EMAIL_DOMAIN}`,
        password: pin,
        ...(captchaToken
          ? { gotrue_meta_security: { captcha_token: captchaToken } }
          : {}),
      }),
    });
    const data = await res.json().catch(() => ({})) as Record<string, unknown>;

    if (!res.ok || typeof data.access_token !== 'string') {
      // Penolakan CAPTCHA bukan PIN salah: jangan catat ke lockout
      // (token basi pengguna asli tidak boleh mengunci akunnya, dan
      // bot tanpa token tidak boleh mengunci akun korban), dan beri
      // pesan spesifik supaya klien reset widget + ambil token baru.
      // Pesan ini tidak membocorkan keberadaan akun: Auth menolak
      // CAPTCHA sebelum memeriksa kredensial.
      if (isCaptchaError(data)) {
        return json({
          ok: false,
          code: 'captcha_failed',
          reason: 'Verifikasi keamanan gagal atau sudah kedaluwarsa. Tunggu kotak verifikasi selesai, lalu coba masuk lagi ya.',
        }, 401, origin);
      }
      await rpc('auth_login_record', { p_wa: wa, p_ip: ip, p_success: false })
        .catch((e) => console.error('account-login: record gagal:', e));
      if (res.status === 429) {
        return json({ ok: false, code: 'rate_limited', retry_after_sec: 300 }, 429, origin);
      }
      // Sama persis untuk WA tak dikenal / PIN salah / akun belum ada.
      return json({ ok: false, code: 'invalid_credentials' }, 401, origin);
    }

    await rpc('auth_login_record', { p_wa: wa, p_ip: ip, p_success: true })
      .catch((e) => console.error('account-login: record sukses gagal:', e));
    return json({
      ok: true,
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_in: data.expires_in,
      token_type: data.token_type,
      user: data.user,
      // PIN 6 digit yang lemah tidak mengunci pemiliknya, tapi klien
      // diminta mengarahkan ganti PIN sesudah masuk.
      weak_pin: isWeakPin(pin, wa),
    }, 200, origin);
  } catch (e) {
    // Fail-closed: gerbang lockout tidak terbaca = login ditutup,
    // bukan dibuka tanpa perlindungan.
    console.error('account-login error:', e);
    return json({ ok: false, code: 'login_unavailable' }, 503, origin);
  }
});

/**
 * Kenali penolakan CAPTCHA dari Supabase Auth. Bentuk error Auth
 * berubah antarversi (msg / message / error_description /
 * error_code), jadi periksa semua bidang teks yang dikenal.
 * Contoh pesan: "captcha verification process failed",
 * "no captcha_token found".
 */
function isCaptchaError(data: Record<string, unknown>): boolean {
  const texts = [data.msg, data.message, data.error_description, data.error_code, data.code]
    .filter((v): v is string => typeof v === 'string')
    .join(' ')
    .toLowerCase();
  return texts.includes('captcha');
}

// Sinkron dengan supabase/functions/ai-gateway/logic.ts isWeakPin
// (disalin: deploy Edge Function per folder).
const COMMON_WEAK_PINS = new Set([
  "123456", "654321", "123123", "112233", "121212", "123321", "111222",
  "000000", "123654", "112211", "123443", "111111", "222222", "333333",
  "444444", "555555", "666666", "777777", "888888", "999999", "102030",
  "11223344", "12345678", "87654321", "11111111", "00000000",
]);

/**
 * PIN lemah yang ditolak saat daftar/ganti PIN: semua digit sama,
 * pola berulang (periode 1-3), deret naik/turun, daftar umum, dan
 * PIN yang sama dengan potongan nomor WA sendiri.
 */
function isWeakPin(pin: string, wa = ""): boolean {
  if (!/^[0-9]{6}$/.test(pin)) return true;
  if (COMMON_WEAK_PINS.has(pin)) return true;
  const digits = pin.split("").map(Number);
  if (digits.every((d) => d === digits[0])) return true;
  for (const period of [1, 2, 3]) {
    if (pin.length % period === 0 && pin.length > period) {
      const unit = pin.slice(0, period);
      if (unit.repeat(pin.length / period) === pin) return true;
    }
  }
  const ascending = digits.every((d, i) => i === 0 || d === digits[i - 1] + 1);
  const descending = digits.every((d, i) => i === 0 || d === digits[i - 1] - 1);
  if (ascending || descending) return true;
  // Deret panjang di dalam PIN, mis. 912345 / 543210.
  let runUp = 1;
  let runDown = 1;
  for (let i = 1; i < digits.length; i += 1) {
    runUp = digits[i] === digits[i - 1] + 1 ? runUp + 1 : 1;
    runDown = digits[i] === digits[i - 1] - 1 ? runDown + 1 : 1;
    if (runUp >= 5 || runDown >= 5) return true;
  }
  const waDigits = wa.replace(/[^0-9]/g, "");
  if (waDigits && (waDigits.endsWith(pin) || waDigits.startsWith(pin))) return true;
  return false;
}
