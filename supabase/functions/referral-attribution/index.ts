// ============================================================================
// referral-attribution — Supabase Edge Function (Deno)
// Validator kode referral untuk atribusi otomatis (?ref=...) semua
// produk Kasir Solo, versi pengerasan workstream C 14 Des 2026.
//
// CATATAN: folder ini BELUM ada di repo sebelum workstream C
// (atribusi yang berjalan memakai client + ide-bisnis-orders).
// Berkas ini siap deploy, tetapi kontraknya harus dicocokkan dulu
// dengan client yang akan memanggilnya; jangan deploy membabi buta
// bila produksi ternyata punya fungsi senama dari jalur lain.
//
// Kontrak:
//   POST /functions/v1/referral-attribution
//   headers: Authorization: Bearer <JWT sesi Akun Kasol>, apikey: <anon>
//   body: { action: 'validate'|'checkout_preview', referral_code,
//           amount, app_type?, promo_code?, item_key?, package_key? }
//           -> preview tumpuk promo+referral, kontrak sama dengan
//              validator DB dan pembuatan pesanan.
//         { action: 'capture', referral_code, device_signal,
//           app_type? }  // TANPA login: simpan atribusi server
//           terikat hash perangkat, klik terakhir menang, 30 hari.
//           Selalu 200 {ok:true} (tidak membocorkan kode ada/tidak).
//         { action: 'resolve', device_signal }  // wajib login:
//           ikat atribusi perangkat ke akun, kembalikan kode aktif.
//         { action: 'record_signal', device_signal }
//           -> catat hash perangkat/IP akun login sebagai baseline
//              deteksi self-referral (portal mitra memanggil ini
//              saat pemilik kode membuka dashboard).
//   200 { ok: true, referral: { referral_code, valid, kind, reason,
//           is_first_purchase, fee_eligible, referral_discount,
//           referral_discount_pct, promo_discount, discount_amount,
//           final_amount } }
//   400 invalid_request/referral_* | 401 no_session/not_signed_in
//   403 origin_not_allowed | 429 rate_limited | 500 server_error
//
// Keamanan:
// - validate/checkout_preview/resolve/record_signal wajib login.
//   capture boleh anon (klik link sebelum daftar) tetapi selalu
//   menjawab ok generik, rate limit IP+perangkat, dan hanya
//   menyimpan kode yang benar-benar aktif di server.
// - Nama/gid pemilik kode TIDAK pernah dikembalikan (validator DB
//   juga sudah tidak mengembalikannya; di sini whitelist ulang).
// - Rate limit per akun + per IP (bucket hash di DB) melawan
//   enumerasi kode. gid pembeli dari JWT, tidak pernah dari body.
// - Ini hanya preview. Checkout tiap aplikasi wajib menghitung ulang
//   server-side dari harga katalognya sendiri (Ide Bisnis: RPC
//   ide_bisnis_create_order_v3).
//
// ENV: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY,
// opsional REFERRAL_CORS_ORIGIN (pisah koma) menambah baseline,
// IDE_BISNIS_SIGNAL_SALT untuk hash bucket IP.
// ============================================================================

const SB_URL = (Deno.env.get('SUPABASE_URL') || '').replace(/\/$/, '');
const SB_ANON = Deno.env.get('SUPABASE_ANON_KEY') || '';
const SB_SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
const SIGNAL_SALT = Deno.env.get('IDE_BISNIS_SIGNAL_SALT') || SB_SERVICE;

const BASELINE_ORIGINS = [
  'https://idebisnis.kasirsolo.com',
  'https://mitra.kasirsolo.com',
  'http://localhost:8082',
  'http://127.0.0.1:8082',
];
const ALLOWED_ORIGINS = Array.from(new Set([
  ...BASELINE_ORIGINS,
  ...(Deno.env.get('REFERRAL_CORS_ORIGIN') || '')
    .split(',').map((s: string) => s.trim()).filter(Boolean),
]));

type JsonRecord = Record<string, unknown>;

function corsHeaders(origin: string | null): HeadersInit {
  const allow = origin && ALLOWED_ORIGINS.includes(origin) ? origin : '';
  const h: Record<string, string> = {
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers':
      'authorization, x-client-info, apikey, content-type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
  };
  if (allow) h['Access-Control-Allow-Origin'] = allow;
  return h;
}

const json = (body: unknown, status = 200, origin: string | null = null) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...corsHeaders(origin),
      ...(status === 429 ? { 'Retry-After': '600' } : {}),
    },
  });

const fail = (code: string, status: number, origin: string | null) =>
  json({ ok: false, code }, status, origin);

async function fetchJson(
  path: string,
  init: RequestInit,
): Promise<{ status: number; data: unknown }> {
  const res = await fetch(`${SB_URL}${path}`, init);
  const text = await res.text();
  let data: unknown = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = null; }
  return { status: res.status, data };
}

function serviceRest(
  path: string,
  init: RequestInit = {},
): Promise<{ status: number; data: unknown }> {
  return fetchJson(path, {
    ...init,
    headers: {
      apikey: SB_SERVICE,
      Authorization: `Bearer ${SB_SERVICE}`,
      'Content-Type': 'application/json',
      ...((init.headers as Record<string, string>) || {}),
    },
  });
}

async function hmacHex(value: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(SIGNAL_SALT),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign(
    'HMAC', key, new TextEncoder().encode(value));
  return [...new Uint8Array(sig)]
    .map((b) => b.toString(16).padStart(2, '0')).join('');
}

function clientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for') || '';
  return (req.headers.get('cf-connecting-ip') ||
    forwarded.split(',')[0] ||
    req.headers.get('x-real-ip') || '').trim();
}

async function sessionGid(userJwt: string): Promise<string | null> {
  const user = await fetchJson('/auth/v1/user', {
    headers: { apikey: SB_ANON, Authorization: `Bearer ${userJwt}` },
  });
  if (user.status !== 200) return null;
  const profile = await fetchJson('/rest/v1/rpc/account_my_profile', {
    method: 'POST',
    headers: {
      apikey: SB_ANON,
      Authorization: `Bearer ${userJwt}`,
      'Content-Type': 'application/json',
    },
    body: '{}',
  });
  const p = profile.data as JsonRecord | null;
  if (profile.status !== 200 || !p || p.ok !== true ||
      typeof p.gid !== 'string' || !p.gid) {
    return null;
  }
  return p.gid;
}

async function rateLimitOk(
  bucket: string,
  limit: number,
  windowSeconds: number,
): Promise<boolean> {
  const res = await serviceRest('/rest/v1/rpc/ide_bisnis_rate_limit_hit', {
    method: 'POST',
    body: JSON.stringify({
      p_bucket: bucket, p_limit: limit, p_window_seconds: windowSeconds,
    }),
  });
  if (res.status !== 200 || typeof res.data !== 'boolean') {
    throw new Error('rate limit rpc failed');
  }
  return res.data;
}

// Whitelist bidang validator yang boleh keluar. owner_name/owner_gid
// tidak ada di daftar ini dan tidak akan pernah ditambahkan.
const PUBLIC_FIELDS = [
  'valid', 'kind', 'reason', 'referral_code', 'promo_code',
  'is_first_purchase', 'fee_eligible', 'referral_discount',
  'referral_discount_pct', 'promo_discount', 'promo_valid',
  'discount_amount', 'discount_source', 'stacking', 'final_amount', 'amount',
];

async function validate(
  req: Request,
  body: JsonRecord,
  gid: string,
  origin: string | null,
): Promise<Response> {
  const code = String(body.referral_code || '').trim().toUpperCase()
    .slice(0, 64);
  const amount = Number(body.amount);
  if (!code || !Number.isInteger(amount) || amount <= 0 ||
      amount > 1_000_000_000) {
    return fail('invalid_request', 400, origin);
  }
  const ip = clientIp(req);
  const akunOk = await rateLimitOk(
    `validate:akun:${await hmacHex(`gid:${gid}`)}`, 30, 600);
  const ipOk = !ip || await rateLimitOk(
    `validate:ip:${await hmacHex(`ip:${ip}`)}`, 120, 600);
  if (!akunOk || !ipOk) return fail('rate_limited', 429, origin);

  const rpc = await serviceRest('/rest/v1/rpc/referral_validate_code', {
    method: 'POST',
    body: JSON.stringify({
      p_code: code,
      p_amount: amount,
      p_app_type: typeof body.app_type === 'string'
        ? body.app_type.slice(0, 32)
        : null,
      p_buyer_gid: gid,
      p_promo_code: typeof body.promo_code === 'string'
        ? body.promo_code.trim().toUpperCase().slice(0, 32) || null
        : null,
      p_item_key: typeof body.item_key === 'string'
        ? body.item_key.slice(0, 80)
        : null,
      p_package_key: typeof body.package_key === 'string'
        ? body.package_key.slice(0, 32)
        : null,
    }),
  });
  const result = rpc.data as JsonRecord | null;
  if (rpc.status !== 200 || !result) return fail('server_error', 500, origin);
  if (result.code === 'rate_limited' || result.reason === 'rate_limited') {
    return fail('rate_limited', 429, origin);
  }
  if (result.ok !== true) {
    const err = result.reason === 'own_code' ? 'referral_own_code'
      : result.reason === 'code_inactive' ? 'referral_invalid'
      : 'referral_not_found';
    return fail(err, 400, origin);
  }
  const referral: JsonRecord = {};
  for (const field of PUBLIC_FIELDS) {
    if (field in result) referral[field] = result[field];
  }
  return json({ ok: true, referral }, 200, origin);
}

async function recordSignal(
  req: Request,
  body: JsonRecord,
  gid: string,
  origin: string | null,
): Promise<Response> {
  const device = typeof body.device_signal === 'string'
    ? body.device_signal.trim()
    : '';
  if (device.length < 8 || device.length > 256) {
    return fail('invalid_request', 400, origin);
  }
  const akunOk = await rateLimitOk(
    `signal:akun:${await hmacHex(`gid:${gid}`)}`, 30, 3600);
  if (!akunOk) return fail('rate_limited', 429, origin);
  const rows = [{
    global_identity_id: gid,
    signal_type: 'device',
    signal_hash: await hmacHex(`device:${device}`),
    last_seen_at: new Date().toISOString(),
  }];
  const ip = clientIp(req);
  if (ip) {
    rows.push({
      global_identity_id: gid,
      signal_type: 'ip',
      signal_hash: await hmacHex(`ip:${ip}`),
      last_seen_at: new Date().toISOString(),
    });
  }
  const res = await serviceRest(
    '/rest/v1/ide_bisnis_account_signals' +
    '?on_conflict=global_identity_id,signal_type,signal_hash',
    {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates' },
      body: JSON.stringify(rows),
    });
  if (res.status !== 200 && res.status !== 201) {
    return fail('server_error', 500, origin);
  }
  return json({ ok: true }, 200, origin);
}

async function capture(
  req: Request,
  body: JsonRecord,
  origin: string | null,
): Promise<Response> {
  const code = String(body.referral_code || '').trim().toUpperCase().slice(0, 64);
  const device = typeof body.device_signal === 'string'
    ? body.device_signal.trim() : '';
  if (!code || device.length < 8 || device.length > 256) {
    return json({ ok: true }, 200, origin);
  }
  const ip = clientIp(req);
  const deviceHash = await hmacHex(`device:${device}`);
  const ok = (!ip || await rateLimitOk(
      `capture:ip:${await hmacHex(`ip:${ip}`)}`, 60, 3600)) &&
    await rateLimitOk(`capture:dev:${deviceHash}`, 30, 3600);
  if (!ok) return json({ ok: true }, 200, origin);
  // Hanya kode aktif yang disimpan; jawaban tetap generik.
  const q = new URLSearchParams({
    select: 'code', status: 'eq.aktif', limit: '1',
  });
  const found = await serviceRest(
    `/rest/v1/referral_partners?${q}&code=ilike.${encodeURIComponent(code)}`);
  const rows = Array.isArray(found.data) ? found.data : [];
  if (found.status === 200 && rows.length > 0) {
    const now = new Date();
    await serviceRest(
      '/rest/v1/referral_device_attributions?on_conflict=device_hash', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates' },
        body: JSON.stringify([{
          device_hash: deviceHash,
          referral_code: code,
          app_type: typeof body.app_type === 'string'
            ? body.app_type.slice(0, 32) : 'idebisnis',
          captured_at: now.toISOString(),
          expires_at: new Date(now.getTime() + 30 * 86400_000).toISOString(),
          resolved_at: null,
        }]),
      });
  }
  return json({ ok: true }, 200, origin);
}

async function resolveAttribution(
  body: JsonRecord,
  gid: string,
  origin: string | null,
): Promise<Response> {
  const device = typeof body.device_signal === 'string'
    ? body.device_signal.trim() : '';
  if (device.length < 8 || device.length > 256) {
    return fail('invalid_request', 400, origin);
  }
  const deviceHash = await hmacHex(`device:${device}`);
  const q = new URLSearchParams({
    select: 'referral_code,captured_at,expires_at,global_identity_id',
    device_hash: `eq.${deviceHash}`,
    limit: '1',
  });
  const res = await serviceRest(`/rest/v1/referral_device_attributions?${q}`);
  const row = Array.isArray(res.data)
    ? res.data[0] as JsonRecord | undefined : undefined;
  if (!row || String(row.expires_at) <= new Date().toISOString()) {
    return json({ ok: true, attribution: null }, 200, origin);
  }
  // Ikat ke akun yang login (lintas perangkat berikutnya membaca
  // baris akun ini); kode milik sendiri tidak dikembalikan.
  await serviceRest(
    `/rest/v1/referral_device_attributions?device_hash=eq.${deviceHash}`, {
      method: 'PATCH',
      body: JSON.stringify({
        global_identity_id: gid,
        resolved_at: new Date().toISOString(),
      }),
    });
  const own = await serviceRest(
    '/rest/v1/referral_partners?select=code' +
    `&global_identity_id=eq.${encodeURIComponent(gid)}&limit=5`);
  const ownCodes = Array.isArray(own.data)
    ? (own.data as JsonRecord[]).map((r) => String(r.code).toUpperCase())
    : [];
  if (ownCodes.includes(String(row.referral_code).toUpperCase())) {
    return json({ ok: true, attribution: null }, 200, origin);
  }
  return json({
    ok: true,
    attribution: {
      referral_code: row.referral_code,
      captured_at: row.captured_at,
      expires_at: row.expires_at,
    },
  }, 200, origin);
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin');
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders(origin) });
  }
  if (req.method !== 'POST') return fail('method_not_allowed', 405, origin);
  if (origin && !ALLOWED_ORIGINS.includes(origin)) {
    return fail('origin_not_allowed', 403, origin);
  }
  if (!SB_URL || !SB_ANON || !SB_SERVICE) {
    return fail('server_error', 500, origin);
  }
  // capture dibaca lebih dulu karena boleh tanpa login; body
  // dibaca di bawah, jadi penanganannya sesudah parse body.
  const auth = req.headers.get('authorization') || '';
  const userJwt = auth.toLowerCase().startsWith('bearer ')
    ? auth.slice(7).trim()
    : '';
  if (!userJwt) return fail('no_session', 401, origin);

  let body: JsonRecord;
  try {
    const text = await req.text();
    if (text.length > 64 * 1024) return fail('invalid_body', 400, origin);
    body = JSON.parse(text) as JsonRecord;
  } catch {
    return fail('invalid_body', 400, origin);
  }

  try {
    if (body.action !== 'capture' && !userJwt) {
      return fail('no_session', 401, origin);
    }
    if (body.action === 'capture') {
      return await capture(req, body, origin);
    }
    const gid = await sessionGid(userJwt);
    if (!gid) return fail('not_signed_in', 401, origin);
    if (body.action === 'validate' || body.action === 'checkout_preview') {
      return await validate(req, body, gid, origin);
    }
    if (body.action === 'resolve') {
      return await resolveAttribution(body, gid, origin);
    }
    if (body.action === 'record_signal') {
      return await recordSignal(req, body, gid, origin);
    }
    return fail('invalid_request', 400, origin);
  } catch (e) {
    console.error(
      `referral-attribution: ${e instanceof Error ? e.message : 'error'}`);
    return fail('server_error', 500, origin);
  }
});
