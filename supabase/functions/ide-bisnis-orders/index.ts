// ============================================================================
// ide-bisnis-orders — Supabase Edge Function (Deno)
// Aliran pesanan + bukti bayar web Ide Bisnis ke Control/Akun Kasol.
// ============================================================================
// Kontrak:
//   POST /functions/v1/ide-bisnis-orders
//   headers: Authorization: Bearer <JWT sesi Akun Kasol>, apikey: <anon key>
//   body salah satu:
//     { action: 'validate_promo', blueprint_key, package_key, promo_code }
//     { action: 'validate_referral', blueprint_key, package_key,
//       referral_code, promo_code? }
//     { action: 'reserve_unique_code', blueprint_key, package_key,
//       referral_code?, promo_code?, reservation_id?, claim_token? }
//       (tanpa sesi Akun Kasol = reservasi anon sebelum masuk:
//        claim_token + device_signal wajib, nominal harga katalog;
//        sesudah masuk token yang sama menempelkan kode ke akun)
//     { action: 'set_payment_method', order_id, payment_method }
//     { action: 'create', blueprint_key, package_key,
//       referral_code?, note?, promo_code?, idempotency_key?,
//       device_signal?, reservation_id? }  (metode bayar dipilih
//       sesudah pesanan dibuat lewat set_payment_method)
//     { action: 'claim_free', slug, package_key }
//       (klaim paket gratis terverifikasi Rp0, wajib login;
//        blueprint_key boleh menggantikan slug)
//     { action: 'referral_stats' }
//     { action: 'list' }
//     { action: 'upload_proof', order_id, proof_base64 }
//     { action: 'proof_url', order_id }
//   200/201 { ok: true, order } | { ok: true, orders } |
//           { ok: true, proof_url, expires_in }
//   400 invalid_body/invalid_request | 401 no_session/not_signed_in
//   403 origin_not_allowed | 404 not_found
//   409 not_available/not_uploadable/proof_locked/proof_duplicate/
//       proof_replace_limit/too_many_active_orders/idempotency_conflict/
//       order_expired/promo_quota_exhausted; promo_invalid 400
//   413 proof_too_large | 415 invalid_proof | 429 rate_limited
//   500 server_error
//
// Keamanan pesanan (migrasi ide-bisnis-keamanan-pesanan-referral):
// - create lewat RPC v3: idempotensi, dedup pesanan aktif identik,
//   batas pesanan aktif, rate limit per akun, kedaluwarsa 48 jam
//   (kode unik bebas + kuota promo kembali), skor alt -> fee ditahan.
// - Rate limit per IP + per akun di sini (bucket hash di DB).
// - Bukti: EXIF/GPS/XMP dibuang di server, sha256 dedup lintas
//   pesanan, penggantian dibatasi, terkunci sesudah admin mulai
//   verifikasi/terverifikasi, berkas lama dihapus.
// - device_signal = ID perangkat first-party dari client (patch
//   instruction); hanya hash HMAC ber-salt yang disimpan/dikirim DB.
//   IP juga hanya hash. Tanpa OTP, mitigasi alt tidak tuntas.
//
// Keamanan:
// - gid TIDAK pernah dipercaya dari body. JWT diverifikasi ke Supabase Auth,
//   lalu gid/nama/WA diambil dari RPC account_my_profile memakai JWT sesi itu
//   (current_global_identity_id: app_metadata.gid -> auth_user_id).
// - Kode unik pembayaran 3 digit direservasi server sebelum
//   pesanan dibuat (reserve_unique_code, 15 menit) supaya
//   Ringkasan checkout menampilkan total persis yang sama dengan
//   pesanan; create v4 mengklaim reservasi itu di trigger DB.
//   Client lama tanpa reservasi tetap dipilihkan kode trigger,
//   menghindari pesanan aktif + reservasi aktif. Sesudah admin
//   memverifikasi, nilai kode unik dikreditkan ke saldo akun.
// - amount/slug/bundle dibaca server dari site_content.ide_bisnis_catalog;
//   hanya blueprint tampil/tayang + visible + active eksplisit
//   (kontrak sama dengan learning) + harga paket terisi yang bisa
//   dipesan. Paket +Aplikasi tanpa bundleApp katalog ditolak
//   not_available, tidak diturunkan diam-diam ke paket template.
// - ide_bisnis_orders tetap RLS default deny. Service role hanya di sini.
// - Bukti di bucket privat `bukti`, signed URL 15 menit hanya pemilik.
// - Function ini TIDAK memverifikasi pembayaran dan TIDAK menerbitkan
//   lisensi; keduanya tetap keputusan admin di Control.
//
// ENV otomatis runtime Supabase: SUPABASE_URL, SUPABASE_ANON_KEY,
// SUPABASE_SERVICE_ROLE_KEY. Opsional IDE_BISNIS_CORS_ORIGIN (pisah koma)
// MENAMBAH origin baseline. IDE_BISNIS_SIGNAL_SALT: salt HMAC sinyal
// perangkat/IP (wajib di produksi; fallback service key hanya darurat,
// rotasi salt memutus pencocokan sinyal lama).
// ============================================================================

import {
  IDEMPOTENCY_KEY_RE,
  pickCatalogPackage,
  pickFreeClaimPackage,
  proofKind,
  stripProofMetadata,
  type CatalogPick,
} from './security.ts';
import {
  APP_PACKAGE_KEYS as APP_PACKAGES,
  PACKAGE_KEYS,
} from '../_shared/package-template.ts';

const SB_URL = (Deno.env.get('SUPABASE_URL') || '').replace(/\/$/, '');
const SB_ANON = Deno.env.get('SUPABASE_ANON_KEY') || '';
const SB_SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';

const BASELINE_ORIGINS = [
  'https://idebisnis.kasirsolo.com',
  // Ruang Muse Ide Bisnis Lokal (origin persis https://muse.ai,
  // 2026-12-17): checkout/pesanan dari Ruang selama ini 403
  // origin_not_allowed. JWT sesi + entitlement tetap wajib;
  // jangan lebarkan ke wildcard subdomain.
  'https://muse.ai',
  'http://localhost:8082',
  'http://127.0.0.1:8082',
];
const ALLOWED_ORIGINS = Array.from(new Set([
  ...BASELINE_ORIGINS,
  ...(Deno.env.get('IDE_BISNIS_CORS_ORIGIN') || '')
    .split(',').map((s) => s.trim()).filter(Boolean),
]));

/* Katalog dinamis: key blueprint apa pun berformat IB-... diterima
   di sini; yang menentukan bisa dibeli adalah catalogPick —
   entri katalog Control harus ada, status tampil, visible, dan
   harga paket terisi. Blueprint baru tayang tidak perlu allowlist
   kode baru. */
const BLUEPRINT_KEY_RE = /^IB-[A-Z0-9][A-Z0-9-]{0,79}$/;
/* Kontrak package key kanonis: blueprint_template = template
   tanpa aplikasi (Donat/Nasi Box/Les), tidak ditolak, bundle null. */
/* bundleApp TIDAK lagi allowlist nama di kode: string bebas dari
   katalog Control (security.ts pickCatalogPackage), kosong = tanpa
   aplikasi. Aplikasi bundle baru cukup diisi di katalog. */
const PAYMENT_METHODS = new Set(['qris', 'transfer_bank']);
const MAX_PROOF_BYTES = 5 * 1024 * 1024;
// Base64 membesar ~4/3; beri ruang untuk field JSON lain.
const MAX_BODY_BYTES = 8 * 1024 * 1024;
const SIGNED_URL_SECONDS = 900;

type JsonRecord = Record<string, unknown>;

function corsHeaders(origin: string | null): HeadersInit {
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

const json = (
  body: unknown,
  status = 200,
  origin: string | null = null,
  extraHeaders: Record<string, string> = {},
) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...corsHeaders(origin),
      ...extraHeaders,
    },
  });

const fail = (code: string, status: number, origin: string | null) =>
  json({ ok: false, code }, status, origin,
    status === 429 ? { 'Retry-After': '600' } : {});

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

function serviceHeaders(extra: Record<string, string> = {}): Record<string, string> {
  return {
    apikey: SB_SERVICE,
    Authorization: `Bearer ${SB_SERVICE}`,
    ...extra,
  };
}

/** Verifikasi JWT ke Auth, lalu resolusi gid lewat RPC sesi (bukan body). */
async function sessionIdentity(
  userJwt: string,
): Promise<{ gid: string; nama: string; wa: string } | null> {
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
  if (profile.status !== 200 || !p || p.ok !== true || typeof p.gid !== 'string' || !p.gid) {
    return null;
  }
  return {
    gid: p.gid,
    nama: typeof p.nama === 'string' ? p.nama : '',
    wa: typeof p.wa === 'string' ? p.wa : '',
  };
}

const ORDER_COLUMNS =
  'id,created_at,updated_at,blueprint_key,blueprint_slug,package_key,' +
  'bundle_app,amount,amount_before_discount,unique_code,payable_amount,' +
  'unique_code_credited_at,promo_code,promo_discount,referral_discount,' +
  'payment_method,referral_code,note,status,expires_at,cancelled_at,' +
  'cancel_reason,proof_replace_count,' +
  'proof_path,proof_uploaded_at,verified_at';

// Whitelist, bukan blacklist: RPC create mengembalikan baris penuh
// (hash IP/perangkat, alasan fee ditahan, sidik idempotensi) dan
// semuanya tidak boleh sampai ke browser pembeli.
const PUBLIC_ORDER_FIELDS = [
  'id', 'created_at', 'updated_at', 'blueprint_key', 'blueprint_slug',
  'package_key', 'bundle_app', 'amount', 'amount_before_discount',
  'unique_code', 'payable_amount', 'unique_code_credited_at',
  'promo_code', 'promo_discount', 'referral_discount', 'payment_method',
  'referral_code', 'note', 'status', 'expires_at', 'cancelled_at',
  'cancel_reason', 'proof_replace_count', 'proof_uploaded_at',
  'verified_at',
];

function publicOrder(row: JsonRecord): JsonRecord {
  const out: JsonRecord = {};
  for (const field of PUBLIC_ORDER_FIELDS) {
    if (field in row) out[field] = row[field];
  }
  out.has_proof = typeof row.proof_path === 'string' &&
    row.proof_path.length > 0;
  return out;
}

async function serviceRest(
  path: string,
  init: RequestInit = {},
): Promise<{ status: number; data: unknown }> {
  return fetchJson(path, {
    ...init,
    headers: serviceHeaders({
      'Content-Type': 'application/json',
      ...((init.headers as Record<string, string>) || {}),
    }),
  });
}

const SIGNAL_SALT = Deno.env.get('IDE_BISNIS_SIGNAL_SALT') || SB_SERVICE;

async function hmacHex(value: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(SIGNAL_SALT),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign(
    'HMAC', key, new TextEncoder().encode(value));
  return [...new Uint8Array(sig)]
    .map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest(
    'SHA-256', bytes as BufferSource);
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, '0')).join('');
}

function clientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for') || '';
  return (req.headers.get('cf-connecting-ip') ||
    forwarded.split(',')[0] ||
    req.headers.get('x-real-ip') || '').trim();
}

type RequestSignals = { ipHash: string | null; deviceHash: string | null };

async function requestSignals(
  req: Request,
  body: JsonRecord,
): Promise<RequestSignals> {
  const ip = clientIp(req);
  const device = typeof body.device_signal === 'string'
    ? body.device_signal.trim()
    : '';
  return {
    ipHash: ip ? await hmacHex(`ip:${ip}`) : null,
    deviceHash: device.length >= 8 && device.length <= 256
      ? await hmacHex(`device:${device}`)
      : null,
  };
}

/** Rate limit bucket hash di DB. Gagal RPC = gagal tertutup (false
 *  dibedakan dari limit lewat throw agar tidak mengunci semua orang
 *  saat migrasi belum jalan — deploy wajib migrasi dulu). */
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

async function catalogEntries(): Promise<unknown> {
  const catalog = await serviceRest(
    '/rest/v1/site_content?select=value&key=eq.ide_bisnis_catalog&limit=1',
  );
  if (catalog.status !== 200 || !Array.isArray(catalog.data)) {
    throw new Error('catalog read failed');
  }
  let entries: unknown = (catalog.data[0] as JsonRecord | undefined)?.value;
  if (typeof entries === 'string') {
    try { entries = JSON.parse(entries); } catch { entries = null; }
  }
  return entries;
}

async function catalogPick(
  blueprintKey: string,
  packageKey: string,
): Promise<CatalogPick | null> {
  return pickCatalogPackage(
    await catalogEntries(), blueprintKey, packageKey);
}

const normalizePromoCode = (v: unknown) =>
  String(v || '').trim().toUpperCase().slice(0, 32);

/** Preview promo: hitung server-side, error generik promo_invalid. */
async function validatePromo(
  body: JsonRecord,
  gid: string,
  origin: string | null,
  signals: RequestSignals,
  skipRateLimit = false,
): Promise<Response> {
  if (!skipRateLimit) {
    const akunOk = await rateLimitOk(
      `validate:akun:${await hmacHex(`gid:${gid}`)}`, 30, 600);
    const ipOk = !signals.ipHash || await rateLimitOk(
      `validate:ip:${signals.ipHash}`, 120, 600);
    if (!akunOk || !ipOk) return fail('rate_limited', 429, origin);
  }
  const blueprintKey = String(body.blueprint_key || '');
  let packageKey = String(body.package_key || '');
  const code = normalizePromoCode(body.promo_code);
  if (!BLUEPRINT_KEY_RE.test(blueprintKey) || !PACKAGE_KEYS.has(packageKey) || !code) {
    return fail('invalid_request', 400, origin);
  }
  const pick = await catalogPick(blueprintKey, packageKey);
  if (!pick) return fail('not_available', 409, origin);
  packageKey = pick.packageKey;

  const q = new URLSearchParams({
    select: 'code,discount_type,discount_value,max_discount,min_amount,starts_at,ends_at,quota,per_account_limit,used_count,active,blueprint_keys,package_keys',
    code: `eq.${code}`,
    limit: '1',
  });
  const res = await serviceRest(`/rest/v1/ide_bisnis_promos?${q}`);
  if (res.status !== 200 || !Array.isArray(res.data)) return fail('server_error', 500, origin);
  const promo = res.data[0] as JsonRecord | undefined;
  const now = Date.now();
  const inScope = (list: unknown, key: string) =>
    !Array.isArray(list) || list.length === 0 || list.includes(key);
  const invalid = !promo || promo.active !== true ||
    (typeof promo.starts_at === 'string' && now < Date.parse(promo.starts_at)) ||
    (typeof promo.ends_at === 'string' && now >= Date.parse(promo.ends_at)) ||
    pick.price < Number(promo.min_amount || 0) ||
    !inScope(promo.blueprint_keys, blueprintKey) ||
    !inScope(promo.package_keys, packageKey) ||
    (promo.quota !== null && promo.quota !== undefined &&
      Number(promo.used_count || 0) >= Number(promo.quota));
  if (invalid) return fail('promo_invalid', 400, origin);

  const perAccount = Number(promo.per_account_limit || 1);
  const usesList = await serviceRest(
    `/rest/v1/ide_bisnis_orders?select=id&promo_code=eq.${encodeURIComponent(code)}` +
    `&global_identity_id=eq.${encodeURIComponent(gid)}` +
    `&status=not.in.(ditolak,dibatalkan)&limit=${perAccount}`,
  );
  if (usesList.status !== 200 || !Array.isArray(usesList.data)) {
    return fail('server_error', 500, origin);
  }
  if (usesList.data.length >= perAccount) {
    return fail('promo_invalid', 400, origin);
  }

  let discount = promo.discount_type === 'percent'
    ? Math.floor(pick.price * Number(promo.discount_value) / 100)
    : Number(promo.discount_value);
  if (promo.discount_type === 'percent' && promo.max_discount !== null &&
      promo.max_discount !== undefined) {
    discount = Math.min(discount, Number(promo.max_discount));
  }
  discount = Math.min(discount, pick.price);
  if (!Number.isFinite(discount) || discount <= 0) return fail('promo_invalid', 400, origin);
  return json({
    ok: true,
    promo: {
      code,
      discount_type: promo.discount_type,
      discount_value: Number(promo.discount_value),
      original_amount: pick.price,
      discount_amount: discount,
      final_amount: pick.price - discount,
    },
  }, 200, origin);
}


const REFERRAL_ERRORS = new Set([
  'referral_invalid', 'referral_not_found', 'referral_own_code',
  'referral_not_first_purchase',
]);

/** Preview diskon referral 5%: validator bersama referral_validate_code
 *  (tanpa nama pemilik, rate limit di DB + di sini), pembelian pertama
 *  Ide Bisnis, basis sesudah promo bila promo ikut (ditumpuk). */
async function validateReferral(
  body: JsonRecord,
  gid: string,
  origin: string | null,
  signals: RequestSignals,
): Promise<Response> {
  const blueprintKey = String(body.blueprint_key || '');
  let packageKey = String(body.package_key || '');
  const code = String(body.referral_code || '').trim().toUpperCase().slice(0, 64);
  if (!BLUEPRINT_KEY_RE.test(blueprintKey) || !PACKAGE_KEYS.has(packageKey) || !code) {
    return fail('invalid_request', 400, origin);
  }
  const ipOk = !signals.ipHash || await rateLimitOk(
    `validate:ip:${signals.ipHash}`, 120, 600);
  if (!ipOk) return fail('rate_limited', 429, origin);
  const pick = await catalogPick(blueprintKey, packageKey);
  if (!pick) return fail('not_available', 409, origin);
  packageKey = pick.packageKey;

  let promoDiscount = 0;
  const promoCode = normalizePromoCode(body.promo_code);
  if (promoCode) {
    const promoRes = await validatePromo(
      { blueprint_key: blueprintKey, package_key: packageKey, promo_code: promoCode },
      gid, origin, signals, true);
    if (promoRes.status !== 200) return promoRes;
    const promoBody = await promoRes.json() as JsonRecord;
    promoDiscount = Number((promoBody.promo as JsonRecord)?.discount_amount || 0);
  }

  const rpc = await serviceRest('/rest/v1/rpc/referral_validate_code', {
    method: 'POST',
    body: JSON.stringify({
      p_code: code,
      p_amount: pick.price - promoDiscount,
      p_app_type: 'idebisnis',
      p_buyer_gid: gid,
    }),
  });
  const result = rpc.data as JsonRecord | null;
  if (rpc.status !== 200 || !result) return fail('server_error', 500, origin);
  if (result.code === 'rate_limited' || result.reason === 'rate_limited') {
    return fail('rate_limited', 429, origin);
  }
  /* Pembelian berikutnya BUKAN penolakan (keputusan nobi 2026-12-14):
     diskon 5% hanya pembelian pertama, kode tetap tercatat supaya
     fee pengundang tetap jalan. */
  const notFirst = result.reason === 'not_first_purchase' ||
    result.is_first_purchase === false;
  if (result.ok !== true || result.kind !== 'referral') {
    const err = result.reason === 'own_code' ? 'referral_own_code'
      : result.reason === 'code_inactive' ? 'referral_invalid'
      : 'referral_not_found';
    return fail(err, 400, origin);
  }
  const referralDiscount = notFirst
    ? 0
    : Number(result.referral_discount || 0);
  return json({
    ok: true,
    referral: {
      referral_code: result.referral_code || code,
      discount_pct: notFirst ? 0 : 5,
      is_first_purchase: !notFirst,
      fee_eligible: result.fee_eligible !== false,
      original_amount: pick.price,
      promo_discount: promoDiscount,
      referral_discount: referralDiscount,
      final_amount: pick.price - promoDiscount - referralDiscount,
    },
  }, 200, origin);
}

/** Reservasi kode unik untuk Ringkasan checkout: nominal final
 *  dihitung server (katalog + promo/referral tervalidasi), kode
 *  direservasi DB 15 menit dan diklaim create v4, jadi total
 *  persis yang dilihat pembeli = total pesanan. Pesanan aktif
 *  identik yang sudah ada dikembalikan kodenya (dedup create
 *  akan mengembalikan pesanan yang sama). */
const CLAIM_TOKEN_RE = /^[A-Za-z0-9_-]{32,128}$/;

async function reserveUniqueCode(
  body: JsonRecord,
  gid: string | null,
  origin: string | null,
  signals: RequestSignals,
): Promise<Response> {
  const blueprintKey = String(body.blueprint_key || '');
  let packageKey = String(body.package_key || '');
  const referral = String(body.referral_code || '').trim().toUpperCase().slice(0, 64);
  const promoCode = normalizePromoCode(body.promo_code);
  const claimToken = typeof body.claim_token === 'string'
    ? body.claim_token.trim() : '';
  const claimReservationId = typeof body.reservation_id === 'string'
    ? body.reservation_id.trim() : '';
  if (!BLUEPRINT_KEY_RE.test(blueprintKey) || !PACKAGE_KEYS.has(packageKey) ||
      (claimToken !== '' && !CLAIM_TOKEN_RE.test(claimToken))) {
    return fail('invalid_request', 400, origin);
  }
  if (gid) {
    const akunOk = await rateLimitOk(
      `reserve:akun:${await hmacHex(`gid:${gid}`)}`, 60, 600);
    if (!akunOk) return fail('rate_limited', 429, origin);
  } else {
    /* Anon sebelum masuk: token klaim + sinyal perangkat wajib,
       rate limit lebih ketat per IP/perangkat supaya kode unik
       tidak dikuras tanpa akun. */
    if (!claimToken || !signals.deviceHash) {
      return fail('invalid_request', 400, origin);
    }
    const deviceOk = await rateLimitOk(
      `reserve:anon:device:${signals.deviceHash}`, 30, 600);
    const ipOk = !signals.ipHash || await rateLimitOk(
      `reserve:anon:ip:${signals.ipHash}`, 60, 600);
    if (!deviceOk || !ipOk) return fail('rate_limited', 429, origin);
  }
  const ipOk = !signals.ipHash || await rateLimitOk(
    `reserve:ip:${signals.ipHash}`, 240, 600);
  if (!ipOk) return fail('rate_limited', 429, origin);

  const pick = await catalogPick(blueprintKey, packageKey);
  if (!pick) return fail('not_available', 409, origin);
  packageKey = pick.packageKey;

  if (!gid) {
    /* Nominal anon = harga katalog; diskon promo/referral baru
       dihitung sesudah masuk (nominal berubah = reservasi baru). */
    const fingerprint = await sha256Hex(new TextEncoder().encode([
      'anon', blueprintKey, packageKey, String(pick.price),
    ].join('|')));
    const rpc = await serviceRest(
      '/rest/v1/rpc/ide_bisnis_reserve_unique_code_anon', {
        method: 'POST',
        body: JSON.stringify({
          p_blueprint_key: blueprintKey,
          p_package_key: packageKey,
          p_amount: pick.price,
          p_fingerprint: fingerprint,
          p_claim_token_hash: await sha256Hex(
            new TextEncoder().encode(claimToken)),
          p_anon_owner_hash: signals.deviceHash || signals.ipHash,
        }),
      });
    if (rpc.status !== 200 || !rpc.data || typeof rpc.data !== 'object') {
      const msg = JSON.stringify(rpc.data || '');
      if (msg.includes('unique_code_exhausted')) {
        return fail('unique_code_exhausted', 409, origin);
      }
      console.error(`ide-bisnis-orders reserve anon gagal: HTTP ${rpc.status}`);
      return fail('server_error', 500, origin);
    }
    return json({ ok: true, reservation: rpc.data }, 200, origin);
  }

  let finalAmount = pick.price;
  if (referral) {
    const res = await validateReferral(
      { blueprint_key: blueprintKey, package_key: packageKey,
        referral_code: referral,
        ...(promoCode ? { promo_code: promoCode } : {}) },
      gid, origin, signals);
    if (res.status !== 200) return res;
    const parsed = await res.json() as JsonRecord;
    finalAmount = Number((parsed.referral as JsonRecord)?.final_amount);
  } else if (promoCode) {
    const res = await validatePromo(
      { blueprint_key: blueprintKey, package_key: packageKey,
        promo_code: promoCode },
      gid, origin, signals, true);
    if (res.status !== 200) return res;
    const parsed = await res.json() as JsonRecord;
    finalAmount = Number((parsed.promo as JsonRecord)?.final_amount);
  }
  if (!Number.isInteger(finalAmount) || finalAmount <= 0) {
    return fail('server_error', 500, origin);
  }

  // Pesanan aktif identik: kode pesanan itu yang ditampilkan,
  // karena create akan mengembalikan pesanan yang sama (dedup).
  const q = new URLSearchParams({
    select: 'unique_code,payable_amount,amount,promo_code,referral_code',
    global_identity_id: `eq.${gid}`,
    blueprint_key: `eq.${blueprintKey}`,
    package_key: `eq.${packageKey}`,
    amount_before_discount: `eq.${pick.price}`,
    status: 'in.(menunggu_pembayaran,menunggu_verifikasi)',
    order: 'created_at.desc',
    limit: '20',
  });
  const existing = await serviceRest(`/rest/v1/ide_bisnis_orders?${q}`);
  if (existing.status === 200 && Array.isArray(existing.data)) {
    // Kriteria sama persis dedup v3 (promo+referral ikut), supaya
    // kode yang ditampilkan benar-benar kode pesanan yang kembali.
    const match = (existing.data as JsonRecord[]).find((row) =>
      Number(row.amount) === finalAmount &&
      Number(row.unique_code) > 0 &&
      String(row.promo_code || '').toUpperCase() === promoCode &&
      String(row.referral_code || '').toUpperCase() === referral);
    if (match) {
      return json({ ok: true, reservation: {
        reservation_id: null,
        existing_order: true,
        unique_code: Number(match.unique_code),
        amount: finalAmount,
        payable_amount: Number(match.payable_amount) ||
          finalAmount + Number(match.unique_code),
        expires_at: null,
      } }, 200, origin);
    }
  }

  const fingerprint = await sha256Hex(new TextEncoder().encode([
    blueprintKey, packageKey, referral, promoCode,
    String(finalAmount),
  ].join('|')));
  /* Reservasi anon dari sebelum masuk: tempel ke akun ini dengan
     token klaim yang sama, kode tidak berubah. Gagal tempel
     (kedaluwarsa/nominal berubah karena diskon) = reservasi baru
     di bawah, total baru tampil di ringkasan sebelum create. */
  if (claimToken && claimReservationId &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
        .test(claimReservationId)) {
    const bind = await serviceRest(
      '/rest/v1/rpc/ide_bisnis_bind_unique_reservation', {
        method: 'POST',
        body: JSON.stringify({
          p_global_identity_id: gid,
          p_reservation_id: claimReservationId,
          p_claim_token_hash: await sha256Hex(
            new TextEncoder().encode(claimToken)),
          p_blueprint_key: blueprintKey,
          p_package_key: packageKey,
          p_amount: finalAmount,
          p_fingerprint: fingerprint,
        }),
      });
    if (bind.status === 200 && bind.data &&
        typeof bind.data === 'object') {
      return json({ ok: true, reservation: bind.data }, 200, origin);
    }
  }
  const rpc = await serviceRest(
    '/rest/v1/rpc/ide_bisnis_reserve_unique_code', {
      method: 'POST',
      body: JSON.stringify({
        p_global_identity_id: gid,
        p_blueprint_key: blueprintKey,
        p_package_key: packageKey,
        p_amount: finalAmount,
        p_fingerprint: fingerprint,
      }),
    });
  if (rpc.status !== 200 || !rpc.data || typeof rpc.data !== 'object') {
    const msg = JSON.stringify(rpc.data || '');
    if (msg.includes('unique_code_exhausted')) {
      return fail('unique_code_exhausted', 409, origin);
    }
    console.error(`ide-bisnis-orders reserve gagal: HTTP ${rpc.status}`);
    return fail('server_error', 500, origin);
  }
  return json({ ok: true, reservation: rpc.data }, 200, origin);
}

async function createOrder(
  body: JsonRecord,
  identity: { gid: string; nama: string; wa: string },
  origin: string | null,
  signals: RequestSignals,
): Promise<Response> {
  const blueprintKey = String(body.blueprint_key || '');
  let packageKey = String(body.package_key || '');
  // Metode bayar dipilih sesudah pesanan dibuat (keputusan nobi
  // 2026-12-15): create tanpa payment_method = null di pesanan.
  const paymentMethod = PAYMENT_METHODS.has(String(body.payment_method || ''))
    ? String(body.payment_method)
    : null;
  const referral = String(body.referral_code || '').trim().slice(0, 64) || null;
  const note = String(body.note || '').trim().slice(0, 1000) || null;
  const idempotencyKey = typeof body.idempotency_key === 'string'
    ? body.idempotency_key.trim()
    : '';
  const reservationId = typeof body.reservation_id === 'string'
    ? body.reservation_id.trim()
    : '';
  const reservationClaimToken =
    typeof body.reservation_claim_token === 'string'
      ? body.reservation_claim_token.trim() : '';
  if (reservationClaimToken !== '' &&
      !CLAIM_TOKEN_RE.test(reservationClaimToken)) {
    return fail('invalid_request', 400, origin);
  }
  if (reservationId !== '' &&
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
        .test(reservationId)) {
    return fail('invalid_request', 400, origin);
  }
  if (!BLUEPRINT_KEY_RE.test(blueprintKey) || !PACKAGE_KEYS.has(packageKey) ||
      (idempotencyKey !== '' && !IDEMPOTENCY_KEY_RE.test(idempotencyKey))) {
    return fail('invalid_request', 400, origin);
  }

  // Rate limit per IP (per akun ditegakkan RPC v3 dari pesanan nyata,
  // replay idempoten tidak dihitung di sana).
  if (signals.ipHash) {
    const ipOk = await rateLimitOk(
      `create:ip:${signals.ipHash}`, 60, 3600);
    if (!ipOk) return fail('rate_limited', 429, origin);
  }

  const pick = await catalogPick(blueprintKey, packageKey);
  if (!pick) return fail('not_available', 409, origin);
  packageKey = pick.packageKey;
  const { entry, price, bundleApp } = pick;
  const promoCode = normalizePromoCode(body.promo_code);

  // Sidik isi checkout: kunci idempotensi sama dengan isi beda ditolak
  // DB sebagai idempotency_conflict.
  const fingerprint = await sha256Hex(new TextEncoder().encode([
    blueprintKey, packageKey, paymentMethod || '', referral || '',
    promoCode || '', String(price), note || '',
  ].join('|')));

  // Atomik di DB (v3): idempotensi/dedup, batas aktif, rate per akun,
  // kedaluwarsa, promo + diskon referral tumpuk, skor alt -> fee tahan.
  const rpc = await serviceRest('/rest/v1/rpc/ide_bisnis_create_order_v4', {
    method: 'POST',
    body: JSON.stringify({
      p_global_identity_id: identity.gid,
      p_buyer_name: identity.nama,
      p_buyer_wa: identity.wa,
      p_blueprint_key: blueprintKey,
      p_blueprint_slug: String(entry.slug),
      p_package_key: packageKey,
      p_bundle_app: APP_PACKAGES.has(packageKey) ? bundleApp : null,
      p_amount: price,
      p_payment_method: paymentMethod,
      p_referral_code: referral,
      p_note: note,
      p_promo_code: promoCode || null,
      // Client lama tanpa kunci: server mengarang kunci sekali pakai.
      // Retry client lama tetap aman lewat dedup pesanan aktif identik,
      // tetapi client baru wajib mengirim kunci stabil per checkout.
      p_idempotency_key: idempotencyKey || crypto.randomUUID(),
      p_idempotency_fingerprint: fingerprint,
      p_ip_hash: signals.ipHash,
      p_device_hash: signals.deviceHash,
      p_reservation_id: reservationId || null,
      p_reservation_claim_token_hash: reservationClaimToken
        ? await sha256Hex(new TextEncoder().encode(reservationClaimToken))
        : null,
    }),
  });
  if (rpc.status !== 200 || !rpc.data || typeof rpc.data !== 'object') {
    const msg = JSON.stringify(rpc.data || '');
    if (msg.includes('rate_limited')) {
      return fail('rate_limited', 429, origin);
    }
    for (const err of ['unique_code_exhausted', 'too_many_active_orders',
                       'idempotency_conflict',
                       'unique_reservation_expired']) {
      if (msg.includes(err)) return fail(err, 409, origin);
    }
    if (msg.includes('promo_invalid')) return fail('promo_invalid', 400, origin);
    for (const err of REFERRAL_ERRORS) {
      if (msg.includes(err)) return fail(err, 400, origin);
    }
    console.error(`ide-bisnis-orders create gagal: HTTP ${rpc.status}`);
    return fail('server_error', 500, origin);
  }
  return json({ ok: true, order: publicOrder(rpc.data as JsonRecord) }, 201, origin);
}


/** Klaim paket gratis nyata: pengguna login mengklaim paket baku
 *  free===true + harga kosong/0 (paket 3 wajib bundleApp) menjadi
 *  record ide_bisnis_orders terverifikasi Rp0 — bentuk baris sama
 *  persis pesanan create v3/v4, tanpa kode unik/promo/referral/
 *  metode bayar, verified_by penanda sistem. Idempoten satu per
 *  akun+blueprint+paket: cek pesanan terverifikasi yang sudah
 *  mencakup paket itu dulu, kunci idempotensi deterministik
 *  (indeks unik gid+idempotency_key) menahan balapan paralel.
 *  Harga selalu dari server (Rp0 sesudah katalog membuktikan
 *  gratis); paket berbayar ditolak package_not_free, anon 401
 *  di handler. Lisensi aplikasi bundle tidak diterbitkan di
 *  sini (jalur lisensi Control, sama seperti pesanan berbayar). */
const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,79}$/;
/* Paket terverifikasi yang sudah mencakup paket klaim. */
const CLAIM_COVERED_BY: Record<string, string[]> = {
  blueprint: [
    'blueprint', 'blueprint_app', 'blueprint_template',
    'blueprint_app_template',
  ],
  blueprint_template: ['blueprint_template', 'blueprint_app_template'],
  blueprint_app_template: ['blueprint_app_template'],
};

async function claimFree(
  body: JsonRecord,
  identity: { gid: string; nama: string; wa: string },
  origin: string | null,
  signals: RequestSignals,
): Promise<Response> {
  const slug = typeof body.slug === 'string'
    ? body.slug.trim()
    : typeof body.blueprint_slug === 'string'
      ? body.blueprint_slug.trim()
      : '';
  const blueprintKey = typeof body.blueprint_key === 'string'
    ? body.blueprint_key.trim()
    : '';
  const packageKey = String(body.package_key || '');
  if ((!slug && !blueprintKey) ||
      (slug && !SLUG_RE.test(slug)) ||
      (blueprintKey && !BLUEPRINT_KEY_RE.test(blueprintKey)) ||
      !PACKAGE_KEYS.has(packageKey)) {
    return fail('invalid_request', 400, origin);
  }
  const akunOk = await rateLimitOk(
    `claim:akun:${await hmacHex(`gid:${identity.gid}`)}`, 30, 3600);
  const ipOk = !signals.ipHash || await rateLimitOk(
    `claim:ip:${signals.ipHash}`, 120, 3600);
  if (!akunOk || !ipOk) return fail('rate_limited', 429, origin);

  const pick = pickFreeClaimPackage(
    await catalogEntries(),
    { slug: slug || undefined, blueprintKey: blueprintKey || undefined },
    packageKey,
  );
  if (!pick.ok) return fail(pick.code, pick.status, origin);

  const coveredBy = CLAIM_COVERED_BY[pick.packageKey] ?? [pick.packageKey];
  const existingQuery = () => {
    const q = new URLSearchParams({
      select: ORDER_COLUMNS,
      global_identity_id: `eq.${identity.gid}`,
      blueprint_key: `eq.${pick.blueprintKey}`,
      package_key: `in.(${coveredBy.join(',')})`,
      status: 'eq.terverifikasi',
      order: 'created_at.asc',
      limit: '1',
    });
    return serviceRest(`/rest/v1/ide_bisnis_orders?${q}`);
  };
  const claimResponse = (row: JsonRecord, already: boolean) =>
    json({
      ok: true,
      already,
      order_id: row.id,
      status: row.status,
      blueprint_key: pick.blueprintKey,
      blueprint_slug: pick.blueprintSlug,
      package_key: row.package_key,
      amount: 0,
      order: publicOrder(row),
    }, already ? 200 : 201, origin);

  const existing = await existingQuery();
  if (existing.status !== 200 || !Array.isArray(existing.data)) {
    return fail('server_error', 500, origin);
  }
  if (existing.data.length > 0) {
    return claimResponse(existing.data[0] as JsonRecord, true);
  }

  const idempotencyKey = `claim_free:${await sha256Hex(
    new TextEncoder().encode(
      [identity.gid, pick.blueprintKey, pick.packageKey].join('|')))}`;
  const fingerprint = await sha256Hex(new TextEncoder().encode(
    [pick.blueprintKey, pick.packageKey, '0', 'claim_free'].join('|')));
  const now = new Date().toISOString();
  const inserted = await serviceRest(
    `/rest/v1/ide_bisnis_orders?select=${ORDER_COLUMNS}`, {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({
        global_identity_id: identity.gid,
        buyer_name: identity.nama,
        buyer_wa: identity.wa,
        blueprint_key: pick.blueprintKey,
        blueprint_slug: pick.blueprintSlug,
        package_key: pick.packageKey,
        bundle_app: pick.bundleApp,
        amount: 0,
        amount_before_discount: 0,
        promo_code: null,
        promo_discount: 0,
        referral_discount: 0,
        payment_method: null,
        referral_code: null,
        note: 'Klaim paket gratis (claim_free)',
        status: 'terverifikasi',
        verified_at: now,
        verified_by: 'sistem:claim_free',
        idempotency_key: idempotencyKey,
        idempotency_fingerprint: fingerprint,
        expires_at: null,
        buyer_ip_hash: signals.ipHash,
        device_signal_hash: signals.deviceHash,
      }),
    });
  if (inserted.status === 201 && Array.isArray(inserted.data) &&
      inserted.data.length === 1) {
    return claimResponse(inserted.data[0] as JsonRecord, false);
  }
  /* Balapan klaim paralel: indeks unik idempotensi menolak yang
     kalah (409) — kembalikan baris pemenang sebagai already. */
  if (inserted.status === 409) {
    const winner = await existingQuery();
    if (winner.status === 200 && Array.isArray(winner.data) &&
        winner.data.length > 0) {
      return claimResponse(winner.data[0] as JsonRecord, true);
    }
  }
  console.error(
    `ide-bisnis-orders claim_free gagal: HTTP ${inserted.status}`);
  return fail('server_error', 500, origin);
}

/** Pilih/ganti metode bayar sesudah pesanan dibuat. Hanya pemilik,
 *  hanya pesanan aktif menunggu pembayaran/verifikasi. */
async function setPaymentMethod(
  body: JsonRecord,
  gid: string,
  origin: string | null,
  signals: RequestSignals,
): Promise<Response> {
  const orderId = String(body.order_id || '');
  const paymentMethod = String(body.payment_method || '');
  if (!PAYMENT_METHODS.has(paymentMethod)) {
    return fail('invalid_request', 400, origin);
  }
  const akunOk = await rateLimitOk(
    `paymethod:akun:${await hmacHex(`gid:${gid}`)}`, 60, 3600);
  const ipOk = !signals.ipHash || await rateLimitOk(
    `paymethod:ip:${signals.ipHash}`, 120, 3600);
  if (!akunOk || !ipOk) return fail('rate_limited', 429, origin);
  const order = await ownOrder(orderId, gid);
  if (!order) return fail('not_found', 404, origin);
  if (!['menunggu_pembayaran', 'menunggu_verifikasi']
        .includes(String(order.status))) {
    return fail('not_available', 409, origin);
  }
  const q = new URLSearchParams({
    id: `eq.${orderId}`,
    global_identity_id: `eq.${gid}`,
    status: 'in.(menunggu_pembayaran,menunggu_verifikasi)',
    select: ORDER_COLUMNS,
  });
  const res = await serviceRest(`/rest/v1/ide_bisnis_orders?${q}`, {
    method: 'PATCH',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({ payment_method: paymentMethod }),
  });
  if (res.status !== 200 || !Array.isArray(res.data) ||
      res.data.length !== 1) {
    return fail('not_available', 409, origin);
  }
  return json(
    { ok: true, order: publicOrder(res.data[0] as JsonRecord) },
    200, origin);
}

/** Agregat referral/fee akun yang masuk (dashboard mitra web):
 *  RPC account_my_ide_referral memakai JWT sesi pembeli sendiri
 *  (grant authenticated), gid tidak pernah dari body. Bentuk
 *  respons RPC diteruskan sebagai referral apa adanya supaya
 *  parser web membaca is_mitra/items/fee/history dari server. */
async function referralStats(
  userJwt: string,
  gid: string,
  origin: string | null,
  signals: RequestSignals,
): Promise<Response> {
  const akunOk = await rateLimitOk(
    `refstats:akun:${await hmacHex(`gid:${gid}`)}`, 60, 600);
  const ipOk = !signals.ipHash || await rateLimitOk(
    `refstats:ip:${signals.ipHash}`, 240, 600);
  if (!akunOk || !ipOk) return fail('rate_limited', 429, origin);
  const rpc = await fetchJson('/rest/v1/rpc/account_my_ide_referral', {
    method: 'POST',
    headers: {
      apikey: SB_ANON,
      Authorization: `Bearer ${userJwt}`,
      'Content-Type': 'application/json',
    },
    body: '{}',
  });
  const data = rpc.data as JsonRecord | null;
  if (rpc.status !== 200 || !data || typeof data !== 'object') {
    console.error(`ide-bisnis-orders referral_stats gagal: HTTP ${rpc.status}`);
    return fail('server_error', 500, origin);
  }
  if (data.ok === false) return fail('server_error', 500, origin);
  return json({ ok: true, referral: data }, 200, origin);
}

async function listOrders(gid: string, origin: string | null): Promise<Response> {
  // Kedaluwarsa oportunistik: status yang dilihat pembeli selalu segar
  // walau pg_cron tidak jalan. Gagal di sini tidak menggagalkan list.
  await serviceRest('/rest/v1/rpc/ide_bisnis_expire_stale_orders', {
    method: 'POST',
    body: JSON.stringify({ p_limit: 200 }),
  }).catch(() => undefined);
  const q = new URLSearchParams({
    select: ORDER_COLUMNS,
    global_identity_id: `eq.${gid}`,
    order: 'created_at.desc',
    limit: '100',
  });
  const res = await serviceRest(`/rest/v1/ide_bisnis_orders?${q}`);
  if (res.status !== 200 || !Array.isArray(res.data)) return fail('server_error', 500, origin);
  return json({
    ok: true,
    orders: res.data.map((r) => publicOrder(r as JsonRecord)),
  }, 200, origin);
}

function decodeBase64(input: string): Uint8Array | null {
  const clean = input.replace(/^data:[^;]+;base64,/, '').replace(/\s/g, '');
  if (!clean || clean.length % 4 === 1 || !/^[A-Za-z0-9+/=]+$/.test(clean)) return null;
  try {
    const bin = atob(clean);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

async function ownOrder(orderId: string, gid: string): Promise<JsonRecord | null> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orderId)) {
    return null;
  }
  const q = new URLSearchParams({
    select: ORDER_COLUMNS,
    id: `eq.${orderId}`,
    global_identity_id: `eq.${gid}`,
    limit: '1',
  });
  const res = await serviceRest(`/rest/v1/ide_bisnis_orders?${q}`);
  if (res.status !== 200 || !Array.isArray(res.data)) throw new Error('order read failed');
  return (res.data[0] as JsonRecord | undefined) || null;
}

async function uploadProof(
  body: JsonRecord,
  gid: string,
  origin: string | null,
  signals: RequestSignals,
): Promise<Response> {
  const akunOk = await rateLimitOk(
    `proof:akun:${await hmacHex(`gid:${gid}`)}`, 20, 3600);
  const ipOk = !signals.ipHash || await rateLimitOk(
    `proof:ip:${signals.ipHash}`, 60, 3600);
  if (!akunOk || !ipOk) return fail('rate_limited', 429, origin);

  const orderId = String(body.order_id || '');
  const order = await ownOrder(orderId, gid);
  if (!order) return fail('not_found', 404, origin);
  if (!['menunggu_pembayaran', 'menunggu_verifikasi', 'ditolak']
        .includes(String(order.status))) {
    return fail('not_uploadable', 409, origin);
  }
  if (typeof body.proof_base64 !== 'string') {
    return fail('invalid_proof', 415, origin);
  }
  const rawBytes = decodeBase64(body.proof_base64);
  if (!rawBytes) return fail('invalid_proof', 415, origin);
  if (rawBytes.length > MAX_PROOF_BYTES) {
    return fail('proof_too_large', 413, origin);
  }
  const kind = proofKind(rawBytes);
  if (!kind) return fail('invalid_proof', 415, origin);
  // EXIF/GPS/XMP/teks dibuang di server; struktur tak dikenal ditolak.
  const bytes = stripProofMetadata(rawBytes, kind);
  if (!bytes) return fail('invalid_proof', 415, origin);
  const proofSha256 = await sha256Hex(bytes);

  const random = crypto.randomUUID().replace(/-/g, '').slice(0, 16);
  const path = `ide-bisnis/${gid}/${orderId}/${Date.now()}-${random}.${kind.ext}`;
  const uploaded = await fetch(`${SB_URL}/storage/v1/object/bukti/${path}`, {
    method: 'POST',
    headers: serviceHeaders({ 'Content-Type': kind.type, 'x-upsert': 'false' }),
    body: bytes as BodyInit,
  });
  if (!uploaded.ok) {
    console.error(`ide-bisnis-orders upload gagal: HTTP ${uploaded.status}`);
    return fail('server_error', 500, origin);
  }
  const deleteObject = (objectPath: string) =>
    fetch(`${SB_URL}/storage/v1/object/bukti/${objectPath}`, {
      method: 'DELETE',
      headers: serviceHeaders(),
    }).catch(() => undefined);

  // Keputusan final atomik di DB: kunci admin, batas ganti, dedup
  // hash lintas pesanan, kedaluwarsa. Kalah balapan -> berkas baru
  // dihapus, bukti lama tetap yang berlaku.
  const attach = await serviceRest('/rest/v1/rpc/ide_bisnis_attach_proof', {
    method: 'POST',
    body: JSON.stringify({
      p_order_id: orderId,
      p_gid: gid,
      p_proof_path: path,
      p_proof_sha256: proofSha256,
    }),
  });
  const result = attach.data as JsonRecord | null;
  if (attach.status !== 200 || !result || result.ok !== true) {
    await deleteObject(path);
    const code = String(result?.code || 'server_error');
    if (code === 'not_found') return fail('not_found', 404, origin);
    if (['not_uploadable', 'proof_locked', 'proof_duplicate',
         'proof_replace_limit', 'order_expired',
         'promo_quota_exhausted'].includes(code)) {
      return fail(code, 409, origin);
    }
    if (code === 'invalid_proof') return fail(code, 415, origin);
    console.error(`ide-bisnis-orders attach bukti gagal: HTTP ${attach.status}`);
    return fail('server_error', 500, origin);
  }

  // Berkas lama dihapus sesudah baris menunjuk berkas baru.
  const previous = result.previous_proof_path;
  if (typeof previous === 'string' && previous && previous !== path) {
    await deleteObject(previous);
  }

  const fresh = await ownOrder(orderId, gid);
  if (!fresh) return fail('server_error', 500, origin);
  return json({ ok: true, order: publicOrder(fresh) }, 200, origin);
}

async function proofUrl(
  body: JsonRecord,
  gid: string,
  origin: string | null,
  signals: RequestSignals,
): Promise<Response> {
  const akunOk = await rateLimitOk(
    `proofurl:akun:${await hmacHex(`gid:${gid}`)}`, 120, 3600);
  const ipOk = !signals.ipHash || await rateLimitOk(
    `proofurl:ip:${signals.ipHash}`, 240, 3600);
  if (!akunOk || !ipOk) return fail('rate_limited', 429, origin);
  const orderId = String(body.order_id || '');
  const order = await ownOrder(orderId, gid);
  const path = order?.proof_path;
  if (!order || typeof path !== 'string' ||
      !path.startsWith(`ide-bisnis/${gid}/${orderId}/`)) {
    return fail('not_found', 404, origin);
  }
  const signed = await fetchJson(`/storage/v1/object/sign/bukti/${path}`, {
    method: 'POST',
    headers: serviceHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ expiresIn: SIGNED_URL_SECONDS }),
  });
  const signedPath = (signed.data as JsonRecord | null)?.signedURL;
  if (signed.status !== 200 || typeof signedPath !== 'string') {
    return fail('server_error', 500, origin);
  }
  return json({
    ok: true,
    proof_url: signedPath.startsWith('http') ? signedPath : `${SB_URL}/storage/v1${signedPath}`,
    expires_in: SIGNED_URL_SECONDS,
  }, 200, origin);
}

Deno.serve(async (req) => {
  const origin = req.headers.get('origin');
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders(origin) });
  }
  if (req.method !== 'POST') return fail('method_not_allowed', 405, origin);
  // Origin asing ditolak di server, bukan hanya disembunyikan CORS.
  // Tanpa Origin = server-ke-server website, tetap wajib JWT sesi valid.
  if (origin && !ALLOWED_ORIGINS.includes(origin)) {
    return fail('origin_not_allowed', 403, origin);
  }
  if (!SB_URL || !SB_ANON || !SB_SERVICE) return fail('server_error', 500, origin);

  const auth = req.headers.get('authorization') || '';
  const userJwt = auth.toLowerCase().startsWith('bearer ') ? auth.slice(7).trim() : '';

  const declared = Number(req.headers.get('content-length') || 0);
  if (declared > MAX_BODY_BYTES) return fail('proof_too_large', 413, origin);
  let body: JsonRecord;
  try {
    const text = await req.text();
    if (text.length > MAX_BODY_BYTES) return fail('proof_too_large', 413, origin);
    body = JSON.parse(text) as JsonRecord;
  } catch {
    return fail('invalid_body', 400, origin);
  }

  try {
    /* Reservasi kode unik boleh anon sebelum masuk (token klaim +
       rate limit di reserveUniqueCode); aksi lain wajib sesi. */
    const identity = userJwt && userJwt !== SB_ANON
      ? await sessionIdentity(userJwt)
      : null;
    const signals = await requestSignals(req, body);
    if (!identity && body.action === 'reserve_unique_code') {
      return await reserveUniqueCode(body, null, origin, signals);
    }
    if (!identity) {
      return fail(userJwt ? 'not_signed_in' : 'no_session', 401, origin);
    }
    switch (body.action) {
      case 'validate_promo':
        return await validatePromo(body, identity.gid, origin, signals);
      case 'validate_referral':
        return await validateReferral(body, identity.gid, origin, signals);
      case 'reserve_unique_code':
        return await reserveUniqueCode(body, identity.gid, origin, signals);
      case 'create':
        return await createOrder(body, identity, origin, signals);
      case 'claim_free':
        return await claimFree(body, identity, origin, signals);
      case 'set_payment_method':
        return await setPaymentMethod(body, identity.gid, origin, signals);
      case 'referral_stats':
        return await referralStats(userJwt, identity.gid, origin, signals);
      case 'list': return await listOrders(identity.gid, origin);
      case 'upload_proof':
        return await uploadProof(body, identity.gid, origin, signals);
      case 'proof_url':
        return await proofUrl(body, identity.gid, origin, signals);
      default: return fail('invalid_request', 400, origin);
    }
  } catch (e) {
    console.error(`ide-bisnis-orders: ${e instanceof Error ? e.message : 'error'}`);
    return fail('server_error', 500, origin);
  }
});
