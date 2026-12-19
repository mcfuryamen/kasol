// ============================================================================
// account-set-member-pin — Supabase Edge Function (Deno)
// Atur / ganti PIN login pegawai (owner-only) — pola account-register.
// ============================================================================
// Kontrak:
//   POST /functions/v1/account-set-member-pin
//   headers: Authorization: Bearer <JWT sesi PEMILIK>, apikey: <anon key>
//   body    { member_id: string, pin: string }
//   200   { ok: true, wa, gid, created }   created=true bila akun login baru dibuat
//   400   { ok: false, code: 'invalid_body'|'invalid_pin', reason }
//   401   { ok: false, code: 'no_session'|'not_signed_in', reason }
//   403   { ok: false, code: 'forbidden', reason }
//   404   { ok: false, code: 'not_found', reason }
//   405   { ok: false, code: 'method_not_allowed' }
//   409   { ok: false, code: 'auth_rejected', reason }
//   429   { ok: false, code: 'rate_limited', reason }
//   500   { ok: false, code: 'server_error' }
//
// Kenapa harus Edge Function (bukan dari browser):
//   PIN pegawai = password akun Supabase Auth (email = wa@accounts.kasirsolo.local).
//   Membuat/mengubah password user LAIN wajib service_role (Admin API) — key itu
//   tidak boleh ada di bundle klien.
//
// Verifikasi PEMILIK tidak dipercaya dari body: edge function MENETERUSKAN
// JWT sesi pemilik ke RPC `app_member_pin_target` (bukan service_role) supaya
// `current_global_identity_id()` membaca sesi asli — server yang memutuskan
// apakah pemanggil owner di app + outlet yang sama dengan target.
//
// Origin (pola account-register 2026-11-10): header Origin WAJIB terdaftar
// bila ada — CORS saja tidak cukup. Tanpa header Origin (server-ke-server)
// request tetap boleh.
//
// ENV (otomatis di runtime Supabase):
//   SUPABASE_URL / SUPABASE_ANON_KEY / SUPABASE_SERVICE_ROLE_KEY
//   ACCOUNT_CORS_ORIGIN (opsional — MENAMBAH origin baseline)
// ============================================================================

/* PIN lemah ditolak (salinan isWeakPin ai-gateway/logic.ts, pola
   salin yang sama seperti account-register/account-login). */
const COMMON_WEAK_PINS = new Set([
  "123456", "654321", "123123", "112233", "121212", "123321", "111222",
  "000000", "123654", "112211", "123443", "111111", "222222", "333333",
  "444444", "555555", "666666", "777777", "888888", "999999", "102030",
  "11223344", "12345678", "87654321", "11111111", "00000000",
]);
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

const SB_URL = Deno.env.get('SUPABASE_URL') || '';
const SB_ANON = Deno.env.get('SUPABASE_ANON_KEY') || '';
const SB_SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';

// Origin klien resmi (baseline sama dengan account-register).
const BASELINE_ORIGINS = [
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
  // kaki5-native (Capacitor) — WebView app native memakai scheme lokal
  'https://localhost',
  'capacitor://localhost',
  // masjid (adm-masjid)
  'http://localhost:8092',
  'http://127.0.0.1:8092',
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

/** RPC PostgREST dengan apikey anon + JWT SESI PEMILIK (bukan service_role). */
async function rpcWithSession<T = Record<string, unknown>>(
  fn: string,
  args: Record<string, unknown>,
  userJwt: string,
): Promise<{ status: number; data: T | null; text: string }> {
  const res = await fetch(`${SB_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: {
      apikey: SB_ANON,
      Authorization: `Bearer ${userJwt}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(args),
  });
  const text = await res.text();
  let data: T | null = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = null; }
  return { status: res.status, data, text };
}

/** RPC PostgREST pakai service_role (fungsi account_* hanya untuk service_role). */
async function rpcSvc<T = Record<string, unknown>>(fn: string, args: Record<string, unknown>): Promise<T> {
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

/** Admin API: ganti password auth user yang sudah ada. 404 = user sudah dihapus. */
async function setPassword(authUserId: string, pin: string): Promise<number> {
  const res = await fetch(`${SB_URL}/auth/v1/admin/users/${authUserId}`, {
    method: 'PUT',
    headers: {
      apikey: SB_SERVICE,
      Authorization: `Bearer ${SB_SERVICE}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ password: pin }),
  });
  return res.status;
}

/** Admin API: buat auth user baru (pola account-register). */
async function createAuthUser(email: string, pin: string, gid: string): Promise<{ id?: string; status: number; text: string }> {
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
    }),
  });
  const text = await res.text();
  let id: string | undefined;
  try { id = (JSON.parse(text) as { id?: string }).id; } catch { /* bukan JSON */ }
  return { id, status: res.status, text };
}

/** Cari auth user by email (fallback saat create 422 = email sudah terpakai). */
async function findAuthByEmail(email: string): Promise<string | null> {
  const res = await fetch(`${SB_URL}/auth/v1/admin/users?per_page=200`, {
    headers: { apikey: SB_SERVICE, Authorization: `Bearer ${SB_SERVICE}` },
  });
  if (!res.ok) return null;
  try {
    const data = await res.json() as { users?: Array<{ id?: string; email?: string }> };
    return (data.users || []).find((u) => u.email === email)?.id || null;
  } catch { return null; }
}

async function deleteAuthUser(id: string): Promise<void> {
  try {
    await fetch(`${SB_URL}/auth/v1/admin/users/${id}`, {
      method: 'DELETE',
      headers: { apikey: SB_SERVICE, Authorization: `Bearer ${SB_SERVICE}` },
    });
  } catch { /* best-effort */ }
}

// Rate limit ringan per IP — 10 set PIN / 10 menit (lebih longgar dari
// register: ini aksi admin yang sah beruntun, bukan pendaftaran massal).
const HITS = new Map<string, number[]>();
function rateLimited(ip: string): boolean {
  const now = Date.now();
  const win = 10 * 60 * 1000;
  const arr = (HITS.get(ip) || []).filter((t) => now - t < win);
  arr.push(now);
  HITS.set(ip, arr);
  return arr.length > 10;
}

Deno.serve(async (req) => {
  const origin = req.headers.get('origin');

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders(origin) });
  }
  if (req.method !== 'POST') {
    return json({ ok: false, code: 'method_not_allowed' }, 405, origin);
  }

  // Origin WAJIB dikenal bila header Origin ada (pola account-register).
  if (origin && !ALLOWED_ORIGINS.includes(origin)) {
    console.warn(`account-set-member-pin: origin ditolak: ${origin}`);
    return json({ ok: false, code: 'origin_not_allowed', reason: 'origin tidak diizinkan' }, 403, origin);
  }
  if (!SB_URL || !SB_SERVICE || !SB_ANON) {
    console.error('account-set-member-pin: SUPABASE_URL / ANON / SERVICE ROLE kosong');
    return json({ ok: false, code: 'server_error' }, 500, origin);
  }

  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  if (rateLimited(ip)) {
    return json({ ok: false, code: 'rate_limited', reason: 'terlalu banyak permintaan, coba lagi nanti' }, 429, origin);
  }

  // JWT SESI PEMILIK — sumber otorisasi (bukan body). Klien mengirim anon key
  // sebagai apikey; saat belum login klien mengirim anon key juga sebagai
  // Bearer → itu BUKAN sesi (deteksi: samakan dgn header apikey & env anon).
  const authHeader = req.headers.get('authorization') || '';
  const userJwt = authHeader.replace(/^Bearer\s+/i, '').trim();
  const apikeyHdr = (req.headers.get('apikey') || '').trim();
  if (!userJwt || userJwt === SB_ANON || (apikeyHdr && userJwt === apikeyHdr)) {
    return json({ ok: false, code: 'no_session', reason: 'Sesi pemilik diperlukan. Masuk lagi dulu.' }, 401, origin);
  }

  let body: { member_id?: string; pin?: string };
  try {
    body = await req.json();
  } catch {
    return json({ ok: false, code: 'invalid_body', reason: 'Data tidak terbaca.' }, 400, origin);
  }

  const memberId = String(body.member_id || '').trim();
  const pin = String(body.pin || '').trim();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(memberId)) {
    return json({ ok: false, code: 'invalid_body', reason: 'Data pegawai tidak valid.' }, 400, origin);
  }
  // Seragam se-ekosistem (pemilik 2026-12-19): PIN baru tepat 6 digit.
  if (!/^[0-9]{6}$/.test(pin)) {
    return json({ ok: false, code: 'invalid_pin', reason: 'PIN baru wajib tepat 6 digit angka' }, 400, origin);
  }
  if (isWeakPin(pin)) {
    return json({ ok: false, code: 'weak_pin', reason: 'PIN itu terlalu mudah ditebak. Pilih 6 digit lain yang tidak berurutan atau berulang ya.' }, 400, origin);
  }

  try {
    // 1) Verifikasi PEMILIK lewat sesi yang diteruskan (owner-only, scope outlet).
    const chk = await rpcWithSession<{
      ok?: boolean; code?: string; reason?: string;
      wa?: string | null; gid?: string; auth_user_id?: string | null;
    }>('app_member_pin_target', { p_member_id: memberId }, userJwt);

    if (chk.status === 401 || chk.status === 403) {
      return json({ ok: false, code: 'not_signed_in', reason: 'Sesi tidak berlaku. Masuk lagi dulu.' }, 401, origin);
    }
    const t = chk.data;
    if (!t || t.ok !== true) {
      const code = String(t?.code || 'failed');
      if (code === 'not_signed_in') {
        return json({ ok: false, code, reason: 'Sesi pemilik diperlukan. Masuk lagi dulu.' }, 401, origin);
      }
      if (code === 'forbidden') {
        return json({ ok: false, code, reason: 'Pengaturan PIN khusus pemilik.' }, 403, origin);
      }
      if (code === 'not_found') {
        return json({ ok: false, code, reason: 'Pegawai tidak ditemukan.' }, 404, origin);
      }
      return json({ ok: false, code, reason: t?.reason || 'Gagal memverifikasi pemilik.' }, 400, origin);
    }

    const wa = String(t.wa || '');
    const gid = String(t.gid || '');
    if (isWeakPin(pin, wa)) {
      return json({ ok: false, code: 'weak_pin', reason: 'PIN itu terlalu mudah ditebak. Pilih digit lain yang tidak berurutan atau berulang dan bukan potongan nomor WA pegawai ya.' }, 400, origin);
    }
    if (!wa || !gid) {
      return json({ ok: false, code: 'server_error', reason: 'Data pegawai tidak lengkap.' }, 500, origin);
    }
    const email = `${wa}@${EMAIL_DOMAIN}`;

    // 2) Sudah punya akun login → cukup ganti password.
    let created = false;
    if (t.auth_user_id) {
      const status = await setPassword(String(t.auth_user_id), pin);
      if (status >= 200 && status < 300) {
        return json({ ok: true, wa, gid, created: false }, 200, origin);
      }
      if (status !== 404) {
        console.error(`account-set-member-pin: setPassword HTTP ${status}`);
        return json({ ok: false, code: 'server_error', reason: 'Gagal menyimpan PIN. Coba lagi.' }, 500, origin);
      }
      // 404: auth user sudah dihapus dari Supabase → jatuh ke jalur buat baru.
    }

    // 3) Belum punya akun login → buat (pola account-register) + tautkan.
    const make = await createAuthUser(email, pin, gid);
    let authId = make.id || null;
    if (!authId && make.status === 422) {
      // Email sudah terpakai tapi belum tertaut (data lama / balapan) → pakai
      // yang sudah ada, ganti PIN-nya, lalu tautkan.
      authId = await findAuthByEmail(email);
      if (authId) {
        const st = await setPassword(authId, pin);
        if (!(st >= 200 && st < 300)) authId = null;
      }
    }
    if (!authId) {
      if (make.status === 422 || make.status === 400) {
        return json({ ok: false, code: 'auth_rejected', reason: 'Gagal membuat akun login pegawai. Coba PIN lain.' }, 409, origin);
      }
      console.error(`account-set-member-pin: createUser HTTP ${make.status} ${make.text.slice(0, 200)}`);
      return json({ ok: false, code: 'server_error', reason: 'Gagal menyimpan PIN. Coba lagi.' }, 500, origin);
    }

    const bind = await rpcSvc<{ ok?: boolean; code?: string }>('account_bind_auth_user', {
      p_gid: gid, p_auth_user_id: authId,
    });
    if (!bind?.ok && bind?.code !== 'already_bound') {
      await deleteAuthUser(authId);
      return json({ ok: false, code: 'server_error', reason: 'Gagal mengaitkan akun pegawai. Coba lagi.' }, 500, origin);
    }

    created = !t.auth_user_id;
    return json({ ok: true, wa, gid, created }, 200, origin);
  } catch (e) {
    console.error('account-set-member-pin error:', e);
    return json({ ok: false, code: 'server_error', reason: 'Gagal menghubungi server. Coba lagi.' }, 500, origin);
  }
});
