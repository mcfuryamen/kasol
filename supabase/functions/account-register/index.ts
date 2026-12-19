// ============================================================================
// account-register — Supabase Edge Function (Deno)
// Daftar AKUN KASOL (akun universal lintas app) dengan WhatsApp + PIN 6 digit.
// ============================================================================
// Kontrak (lihat docs/ACCOUNT-KASOL.md):
//   POST /functions/v1/account-register
//   body  { wa: string, pin: string, nama: string }
//   201   { ok: true, gid, wa, nama, licenses_attached }
//   400   { ok: false, code: 'invalid_wa'|'invalid_pin'|'weak_pin'|'invalid_nama', reason }
//   409   { ok: false, code: 'registration_conflict', reason }  // generik
//        anti-enumerasi (2026-12-14): nomor sudah terdaftar / auth menolak
//        dijawab sama persis; klien lama yang membaca 'already_registered'
//        jatuh ke pesan gagal generik sampai patch klien diterapkan.
//   429   { ok: false, code: 'rate_limited', reason }
//   500   { ok: false, code: 'server_error' }
//
// Kenapa harus Edge Function (bukan dari browser):
//   membuat auth user WAJIB service_role. Key itu tidak boleh ada di bundle
//   mitra. Klien (mitra) memanggil endpoint ini dengan anon key, lalu sesi
//   login dibuat sendiri lewat Supabase Auth (signInWithPassword).
//
// Tanpa OTP, kepemilikan nomor BELUM terbukti → akun dicatat `pending`
// (phone_verified_at NULL). Verifikasi WA menyusul fase berikutnya.
//
// Origin (2026-11-10): header Origin WAJIB terdaftar bila ada — CORS saja
// tidak cukup (POST dari origin asing tetap membuat akun). Tanpa header Origin
// (server-ke-server, mis. proxy Control) request tetap boleh.
//
// ENV WAJIB:
//   SUPABASE_URL                (otomatis di Supabase)
//   SUPABASE_SERVICE_ROLE_KEY   (otomatis / set manual)
//   ACCOUNT_CORS_ORIGIN         (mis. "https://mitra.kasirsolo.com,https://mitrabeta.vercel.app,http://localhost:13132")
// ============================================================================

const SB_URL = Deno.env.get('SUPABASE_URL') || '';
const SB_SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
// Origin klien resmi yang SELALU diizinkan. Env `ACCOUNT_CORS_ORIGIN` MENAMBAH,
// bukan menggantikan — supaya origin yang sudah berjalan tidak hilang hanya
// karena secret di-rotate/tertimpa (fix 2026-11-09: Daftar dari rosok diblokir
// CORS sebab origin-nya belum ada di secret, padahal fungsi gagal-closed).
const BASELINE_ORIGINS = [
  // ide bisnis
  'https://idebisnis.kasirsolo.com',
  // Ruang Muse Ide Bisnis Lokal (origin persis https://muse.ai,
  // terbukti dari diagnostik login pemilik 2026-12-17). Tanpa ini
  // Daftar dari Ruang kena 403 origin_not_allowed + preflight tanpa
  // ACAO. Origin bersama: validasi WA/PIN/rate-limit tetap pagarnya;
  // jangan lebarkan ke wildcard subdomain.
  'https://muse.ai',
  'http://localhost:13133',
  'http://127.0.0.1:13133',
  // mitra (Akun Kasol)
  'https://mitra.kasirsolo.com',
  'https://mitrabeta.vercel.app',
  'http://localhost:13132',
  // kaki5
  'https://kaki5.kasirsolo.com',
  'https://kq5beta.vercel.app',
  'http://localhost:8086',
  'http://127.0.0.1:8086',
  // rosok
  'https://rosok.kasirsolo.com',
  'https://rosok-beta.vercel.app',
  'http://localhost:8084',
  'http://127.0.0.1:8084',
  // kaki5-native (Capacitor) — WebView app native memakai scheme lokal:
  // Android `androidScheme: "https"` → https://localhost, iOS → capacitor://localhost.
  // Tanpa dua origin ini, Daftar Akun Kasol dari APK GAGAL CORS (fix 2026-11-10).
  'https://localhost',
  'capacitor://localhost',
  // masjid (adm-masjid, v1.3.0 gerbang login) — origin produksi menyusul
  // setelah domain hosting admin diketahui; sementara pratinjau lokal dulu.
  'http://localhost:8092',
  'http://127.0.0.1:8092',
  // masjid BETA — project Vercel `masjid-beta` (root `masjid`, mirror kasol-beta).
  // Tanpa origin ini, tombol "Daftar" dari browser beta kena 403 origin_not_allowed.
  // Alias deployment URL (masjid-beta-<hash>-mcfury) berubah tiap deploy, jadi
  // yang didaftarkan hanya alias tetap yang diikat Vercel.
  // CATATAN: `masjid-beta.vercel.app` BUKAN milik kita — domain itu dipakai akun
  // lain (menampilkan app "Masjid" pihak ketiga). Jangan dipakai sebagai URL beta.
  'https://masjidbeta.vercel.app',
  'https://masjid-beta-mcfury.vercel.app',
  'https://masjid-beta-git-main-mcfury.vercel.app',
  'https://masjid-beta-weld.vercel.app',
];
const ALLOWED_ORIGINS = Array.from(new Set([
  ...BASELINE_ORIGINS,
  ...(Deno.env.get('ACCOUNT_CORS_ORIGIN') || '')
    .split(',').map((s) => s.trim()).filter(Boolean),
]));

const EMAIL_DOMAIN = 'accounts.kasirsolo.local';
const MIN_PIN = 6;

function corsHeaders(origin: string | null): HeadersInit {
  // Fail-closed: origin tak terdaftar tidak mendapat izin CORS.
  const allow = origin && ALLOWED_ORIGINS.includes(origin) ? origin : '';
  const h: Record<string, string> = {
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
  };
  if (allow) h['Access-Control-Allow-Origin'] = allow;
  return h;
}

const json = (body: unknown, status = 200, origin: string | null = null) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...corsHeaders(origin) },
  });

/** Normalisasi WA: 08xx / 8xx / +62xx → 62xx (sama dengan partner_norm_wa). */
function normWa(input: string): string | null {
  let v = String(input || '').replace(/[^0-9]/g, '');
  if (!v) return null;
  if (v.startsWith('0')) v = '62' + v.slice(1);
  else if (v.startsWith('8')) v = '62' + v;
  if (v.length < 9 || v.length > 15) return null;
  return v;
}

function emailFor(wa: string): string {
  return `${wa}@${EMAIL_DOMAIN}`;
}

/** RPC PostgREST pakai service_role (fungsi account_* hanya untuk service_role). */
async function rpc<T = Record<string, unknown>>(fn: string, args: Record<string, unknown>): Promise<T> {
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
  return (text ? JSON.parse(text) : {}) as T;
}

/** Admin API: buat auth user + app_metadata.gid (server-only, tidak bisa dipalsukan). */
async function createAuthUser(email: string, pin: string, nama: string, gid: string): Promise<string> {
  const res = await fetch(`${SB_URL}/auth/v1/admin/users`, {
    method: 'POST',
    headers: {
      apikey: SB_SERVICE,
      Authorization: `Bearer ${SB_SERVICE}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email,
      password: pin,
      email_confirm: true,
      app_metadata: { gid, app_key: null, provider: 'email' },
      user_metadata: { nama },
    }),
  });
  const text = await res.text();
  if (!res.ok) {
    const err = new Error(`createUser gagal: ${res.status} ${text.slice(0, 200)}`);
    (err as Error & { status?: number }).status = res.status;
    throw err;
  }
  const data = JSON.parse(text) as { id?: string };
  if (!data.id) throw new Error('createUser tidak mengembalikan id');
  return data.id;
}

async function deleteAuthUser(id: string): Promise<void> {
  try {
    await fetch(`${SB_URL}/auth/v1/admin/users/${id}`, {
      method: 'DELETE',
      headers: { apikey: SB_SERVICE, Authorization: `Bearer ${SB_SERVICE}` },
    });
  } catch { /* best-effort rollback */ }
}

// Rate limit ringan per IP (best-effort per instance; Supabase Auth yang jadi
// kontrol utama). 5 percobaan / 10 menit.
const HITS = new Map<string, number[]>();
function rateLimited(ip: string): boolean {
  const now = Date.now();
  const win = 10 * 60 * 1000;
  const arr = (HITS.get(ip) || []).filter((t) => now - t < win);
  arr.push(now);
  HITS.set(ip, arr);
  return arr.length > 5;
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
  // Deret panjang di dalam PIN lebih panjang, mis. 912345 / 543210.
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

// Jawaban konflik pendaftaran yang seragam (anti-enumerasi): status, kode,
// dan pesan sama untuk semua sebab konflik, plus jeda kecil supaya waktu
// respons tidak membedakan jalur cepat (prepare) dari jalur lambat (Auth).
async function conflict(origin: string | null): Promise<Response> {
  await new Promise((r) => setTimeout(r, 300 + Math.floor(Math.random() * 300)));
  return json({
    ok: false,
    code: 'registration_conflict',
    reason: 'pendaftaran dengan nomor ini tidak bisa dilanjutkan. Kalau kamu sudah punya Akun Kasol, coba masuk ya.',
  }, 409, origin);
}

Deno.serve(async (req) => {
  const origin = req.headers.get('origin');

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders(origin) });
  }
  if (req.method !== 'POST') {
    return json({ ok: false, code: 'method_not_allowed' }, 405, origin);
  }

  // Origin WAJIB dikenal bila header Origin ada (2026-11-10).
  // CORS itu HANYA header: tanpa pemeriksaan di sisi server, POST dari origin
  // tak terdaftar tetap MEMBUAT akun (browser cuma menyembunyikan responsnya).
  // Bukti: audit 2026-11-10 — POST dari origin tak terdaftar → HTTP 201 dan
  // akun benar-benar tercipta, hanya responsnya tak terbaca browser.
  // Panggilan server-ke-server (proxy Control) tidak mengirim Origin → tetap
  // boleh, jadi alur "Siapkan Login" dari Control tidak ikut terblokir.
  if (origin && !ALLOWED_ORIGINS.includes(origin)) {
    console.warn(`account-register: origin ditolak: ${origin}`);
    return json({ ok: false, code: 'origin_not_allowed', reason: 'origin tidak diizinkan' }, 403, origin);
  }
  if (!SB_URL || !SB_SERVICE) {
    console.error('account-register: SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY kosong');
    return json({ ok: false, code: 'server_error' }, 500, origin);
  }

  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  if (rateLimited(ip)) {
    return json({ ok: false, code: 'rate_limited', reason: 'terlalu banyak percobaan, coba lagi nanti' }, 429, origin);
  }

  let body: { wa?: string; pin?: string; nama?: string };
  try {
    body = await req.json();
  } catch {
    return json({ ok: false, code: 'invalid_body' }, 400, origin);
  }

  const nama = String(body.nama || '').trim();
  const pin = String(body.pin || '').trim();
  const wa = normWa(String(body.wa || ''));

  if (!wa) return json({ ok: false, code: 'invalid_wa', reason: 'nomor WhatsApp nggak valid' }, 400, origin);
  if (nama.length < 2) return json({ ok: false, code: 'invalid_nama', reason: 'nama minimal 2 huruf' }, 400, origin);
  // Seragam se-ekosistem (pemilik 2026-12-19 20:11 WIB): PIN
  // tepat 6 digit untuk daftar, masuk, dan ganti PIN. PIN lama
  // >6 digit tidak bisa dipakai masuk lagi, harus reset PIN.
  if (!/^[0-9]{6}$/.test(pin)) {
    return json({ ok: false, code: 'invalid_pin', reason: 'PIN baru wajib tepat 6 digit angka' }, 400, origin);
  }
  if (isWeakPin(pin, wa)) {
    return json({ ok: false, code: 'weak_pin', reason: 'PIN itu terlalu mudah ditebak. Pilih 6 digit lain yang tidak berurutan atau berulang ya.' }, 400, origin);
  }

  let createdAuthId: string | null = null;
  try {
    const prep = await rpc<{ ok?: boolean; code?: string; reason?: string; gid?: string }>(
      'account_prepare_identity',
      { p_wa: wa, p_nama: nama },
    );
    if (!prep?.ok) {
      if (prep?.code === 'already_registered') return conflict(origin);
      return json({ ok: false, code: prep?.code || 'prepare_failed', reason: prep?.reason || '' }, 400, origin);
    }

    const gid = String(prep.gid);
    createdAuthId = await createAuthUser(emailFor(wa), pin, nama, gid);

    const bind = await rpc<{ ok?: boolean; code?: string; reason?: string }>(
      'account_bind_auth_user',
      { p_gid: gid, p_auth_user_id: createdAuthId },
    );
    if (!bind?.ok) {
      await deleteAuthUser(createdAuthId);
      createdAuthId = null;
      // Balapan: nomor terdaftar di antara prepare & bind.
      if (bind?.code === 'already_bound' || bind?.code === 'auth_user_taken') {
        return conflict(origin);
      }
      return json({ ok: false, code: bind?.code || 'bind_failed' }, 500, origin);
    }

    const attach = await rpc<{ ok?: boolean; clients_linked?: number; licenses_attached?: number }>(
      'account_attach_existing_licenses',
      { p_gid: gid },
    );

    // Kode referal OTOMATIS untuk setiap akun (keputusan pemilik 2026-11-03).
    // Gagal di sini TIDAK boleh menggagalkan pendaftaran — akun sudah jadi;
    // dashboard akan mencoba lagi lewat account_ensure_referral().
    let referralCode: string | null = null;
    try {
      const ref = await rpc<{ ok?: boolean; code?: string }>('account_ensure_referral_for_gid', { p_gid: gid });
      if (ref?.ok && ref.code) referralCode = String(ref.code);
    } catch (e) {
      console.error('account-register: pembuatan kode referal gagal (non-fatal):', e);
    }

    return json({
      ok: true,
      gid,
      wa,
      nama,
      referral_code: referralCode,
      licenses_attached: attach?.licenses_attached ?? 0,
      clients_linked: attach?.clients_linked ?? 0,
    }, 201, origin);
  } catch (e) {
    console.error('account-register error:', e);
    if (createdAuthId) await deleteAuthUser(createdAuthId);
    const status = (e as Error & { status?: number }).status;
    if (status === 422 || status === 400) {
      // Supabase Auth menolak (mis. email sudah dipakai): jawaban sama
      // persis dengan konflik lain, tidak membocorkan keberadaan akun.
      return conflict(origin);
    }
    return json({ ok: false, code: 'server_error' }, 500, origin);
  }
});