// ============================================================================
// ai-gateway — Supabase Edge Function (Deno), hardening 2026-12-14
// Gateway AI bersama Ide Bisnis (Mentor bab + Asisten katalog).
// Sumber fungsi ini sebelumnya hanya ada di deployment; file ini sekarang
// sumber kanonisnya di repo. Deploy: migrasi
// control/docs/ide-bisnis-ai-auth-hardening.migration.sql DULU, baru fungsi.
//
// Perbaikan dari temuan audit:
// - Allowlist server app/feature/mode. Klien LIVE lama mengirim feature
//   "mentor" untuk Mentor DAN Asisten; pembedanya blueprint_slug.
//   Feature bebas/rotasi ditolak, bukan dibuatkan kuota baru.
// - System prompt, skema jawaban, batas token, dan temperature ditentukan
//   SERVER per fitur (logic.ts). Field system/response_schema/
//   max_output_tokens/temperature dari klien DIABAIKAN.
// - Asisten: ringkasan katalog live (entri tampil saja: nama/
//   kategori/modal/harga paket/status gratis) dibaca server-side
//   dari site_content.ide_bisnis_catalog segar tiap chat dan
//   disuntik ke system prompt. Katalog gagal dibaca = fail-closed:
//   jawaban jujur tidak bisa memastikan harga/rekomendasi, provider
//   tidak dipanggil dan kuota tidak terpotong.
// - Entitlement Mentor dicek server: bab 1-2 preview gratis blueprint
//   tampil; bab berikutnya hanya blueprint gratis katalog atau pesanan
//   ide_bisnis_orders 'terverifikasi' milik akun untuk blueprint itu.
//   Asisten katalog tanpa entitlement, sub-kuota lebih ketat (30/bln).
// - Kuota atomik fail-closed: satu pool 100/bln per akun (mentor+asisten),
//   reservasi RPC sebelum provider dipanggil, commit sesudah jawaban sah,
//   refund bila semua provider gagal / jawaban tak terbaca. RPC kuota
//   gagal = 503, provider TIDAK dipanggil. Rate limit 6/menit dan maks
//   2 request bersamaan per akun ditegakkan di RPC yang sama.
// - Provider dari settings.ai_providers (OpenAI-compatible, sama seperti
//   Control _ai-core): API key tidak pernah keluar ke klien.
//
// Kontrak klien (tidak berubah untuk klien LIVE):
//   POST {action:'status', app:'ide-bisnis', feature:'mentor'}
//     -> {ok, configured, provider, model, trial, quota:{total,used,remaining}}
//   POST {action:'chat', app, feature, mode?, blueprint_slug?, chapter_index?,
//         prompt, ...field lama diabaikan}
//     -> {ok, provider, model, trial, answer:{...}, quota}
//   400 app/feature/mode_not_allowed, invalid_request, prompt_too_long
//   401 no_session | 403 origin_not_allowed, not_entitled, blueprint_not_found
//   429 quota_exceeded, feature_quota_exceeded, rate_limited, busy
//   503 ai_not_configured, ai_unavailable (kuota tidak terpotong)
// ============================================================================

import {
  CATALOG_UNAVAILABLE_ANSWER,
  FEATURE_POLICIES,
  MAX_CONCURRENT,
  MONTHLY_POOL,
  RATE_PER_MINUTE,
  buildCatalogSummary,
  findCatalogEntry,
  maxOutputTokensFor,
  mentorEntitlement,
  resolveFeature,
  WEBSITE_SLUG_TO_KEY,
} from './logic.ts';

const SB_URL = (Deno.env.get('SUPABASE_URL') || '').replace(/\/$/, '');
const SB_ANON = Deno.env.get('SUPABASE_ANON_KEY') || '';
const SB_SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';

const BASELINE_ORIGINS = [
  'https://idebisnis.kasirsolo.com',
  // Ruang Muse Ide Bisnis Lokal (origin persis https://muse.ai,
  // 2026-12-17): Asisten/Mentor dari Ruang ditolak allowlist.
  // JWT sesi + kuota/entitlement tetap wajib; jangan wildcard.
  'https://muse.ai',
  'http://localhost:8082',
  'http://127.0.0.1:8082',
  'http://localhost:13133',
  'http://127.0.0.1:13133',
];
const ALLOWED_ORIGINS = Array.from(new Set([
  ...BASELINE_ORIGINS,
  ...(Deno.env.get('IDE_BISNIS_CORS_ORIGIN') || '')
    .split(',').map((s) => s.trim()).filter(Boolean),
]));

const MAX_BODY_BYTES = 64 * 1024;
const PROVIDER_TIMEOUT_MS = 45_000;

type JsonRecord = Record<string, unknown>;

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

const fail = (code: string, status: number, origin: string | null,
              extra: JsonRecord = {}) =>
  json({ ok: false, code, ...extra }, status, origin);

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

function serviceRest(path: string, init: RequestInit = {}) {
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

/** gid dari JWT sesi lewat RPC profil, tidak pernah dari body. */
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
      typeof p.gid !== 'string' || !p.gid) return null;
  return p.gid;
}

// --- Provider (pola control/api/_ai-core.js) --------------------------------

interface Provider {
  id?: string;
  nama?: string;
  aktif?: boolean;
  apiKey?: string;
  models?: string[];
  baseUrl?: string;
  fallbackModel?: string;
  trial?: boolean;
}

function validateProviderBaseUrl(raw: unknown): string | null {
  let u: URL;
  try { u = new URL(String(raw || '').trim()); } catch { return null; }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  if (u.username || u.password || u.search || u.hash) return null;
  const host = u.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!host || host === 'metadata.google.internal' || host === 'metadata' ||
      host === '0.0.0.0' || host === '::') return null;
  if (/^169\.254\./.test(host) || host === '100.100.100.200' ||
      host === 'fd00:ec2::254' || /^fe[89ab][0-9a-f]:/i.test(host)) return null;
  // Provider lokal/LAN tidak bisa dijangkau Edge Function dan berisiko
  // SSRF ke jaringan internal: hanya host publik https.
  if (u.protocol !== 'https:' || host === 'localhost' ||
      /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host)) return null;
  u.pathname = u.pathname.replace(/\/(?:models|chat\/completions)\/?$/i, '').replace(/\/$/, '');
  if (host === 'generativelanguage.googleapis.com' &&
      /^\/?(?:v1beta(?:\/openai)?|v1)?$/i.test(u.pathname)) {
    u.pathname = '/v1beta/openai';
  }
  return u.toString().replace(/\/$/, '');
}

async function loadProviders(): Promise<Provider[]> {
  const res = await serviceRest(
    '/rest/v1/settings?key=eq.ai_providers&select=value&limit=1',
  );
  if (res.status !== 200 || !Array.isArray(res.data)) {
    throw new Error(`gagal baca ai_providers (HTTP ${res.status})`);
  }
  let v = (res.data[0] as JsonRecord | undefined)?.value;
  if (typeof v === 'string') {
    try { v = JSON.parse(v); } catch { return []; }
  }
  const list = (Array.isArray(v) ? v : v ? [v] : []) as Provider[];
  return list.filter((p) => p && p.aktif !== false && p.apiKey &&
    validateProviderBaseUrl(p.baseUrl) &&
    ((Array.isArray(p.models) && p.models.filter(Boolean).length > 0) ||
      p.fallbackModel));
}

function pickModel(p: Provider): string {
  const models = Array.isArray(p.models) ? p.models.filter(Boolean).map(String) : [];
  if (p.fallbackModel && models.includes(p.fallbackModel)) return p.fallbackModel;
  return models[0] || p.fallbackModel || '';
}

function parseChatBody(raw: string): string {
  const text = String(raw || '');
  if (!text.trim()) return '';
  try {
    const j = JSON.parse(text);
    const c = j?.choices?.[0]?.message?.content;
    if (typeof c === 'string') return c;
  } catch { /* bukan JSON -> coba SSE */ }
  return text.split(/\r?\n/)
    .filter((l) => l.startsWith('data:'))
    .map((l) => l.slice(5).trim())
    .filter((l) => l && l !== '[DONE]')
    .map((l) => {
      try { return JSON.parse(l)?.choices?.[0]?.delta?.content || ''; }
      catch { return ''; }
    })
    .join('');
}

async function callProvider(
  p: Provider,
  args: { system: string; prompt: string; temperature: number; maxTokens: number },
): Promise<string | null> {
  const baseUrl = validateProviderBaseUrl(p.baseUrl);
  const model = pickModel(p);
  if (!baseUrl || !model || !p.apiKey) return null;
  const attempt = (jsonMode: boolean) => fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${p.apiKey}`,
        'HTTP-Referer': 'https://idebisnis.kasirsolo.com',
        'X-Title': 'Ide Bisnis Kasir Solo',
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: args.system },
          { role: 'user', content: args.prompt },
        ],
        temperature: args.temperature,
        max_tokens: args.maxTokens,
        stream: false,
        ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
      }),
      signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
    });
  try {
    let res = await attempt(true);
    // Sebagian provider OpenAI-compatible menolak response_format;
    // ulangi sekali tanpa JSON mode (skema tetap di system prompt).
    if (res.status === 400 || res.status === 422) res = await attempt(false);
    const text = await res.text();
    if (!res.ok) {
      console.error(`ai-gateway: provider ${p.id || p.nama} HTTP ${res.status}`);
      return null;
    }
    const content = parseChatBody(text).trim();
    return content || null;
  } catch (e) {
    console.error(`ai-gateway: provider ${p.id || p.nama} gagal:`, e);
    return null;
  }
}

/** Jawaban provider wajib JSON sesuai skema server; teks polos yang
 *  masuk akal tetap diterima sebagai answer (klien mem-parse lagi). */
function parseAnswer(content: string): JsonRecord | null {
  let raw = content.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  try {
    const parsed = JSON.parse(raw) as JsonRecord;
    if (parsed && typeof parsed.answer === 'string' && parsed.answer.trim()) {
      return parsed;
    }
    return null;
  } catch {
    return raw.length >= 20 ? { answer: raw } : null;
  }
}

// --- Kuota -------------------------------------------------------------------

async function quotaRpc(fn: string, args: JsonRecord): Promise<JsonRecord> {
  const res = await serviceRest(`/rest/v1/rpc/${fn}`, {
    method: 'POST',
    body: JSON.stringify(args),
  });
  if (res.status !== 200 || !res.data || typeof res.data !== 'object') {
    throw new Error(`rpc ${fn} gagal: HTTP ${res.status}`);
  }
  return res.data as JsonRecord;
}

const quotaOf = (r: JsonRecord) => ({
  total: Number(r.total ?? MONTHLY_POOL),
  used: Number(r.used ?? 0),
  remaining: Number(r.remaining ?? 0),
});

// --- Entitlement Mentor -------------------------------------------------------

async function checkMentorEntitlement(
  gid: string,
  slug: string,
  chapterIndex: number,
): Promise<{ ok: true } | { ok: false; code: string; status: number }> {
  const catalog = await serviceRest(
    '/rest/v1/site_content?select=value&key=eq.ide_bisnis_catalog&limit=1',
  );
  if (catalog.status !== 200 || !Array.isArray(catalog.data)) {
    throw new Error('catalog read failed');
  }
  const entries = (catalog.data[0] as JsonRecord | undefined)?.value;
  const entry = findCatalogEntry(entries, slug);
  /* Pemilik terverifikasi tetap jalan walau katalog dimatikan
     atau entri dicabut: pesanan dicari dari key entri, alias
     slug website lama, atau slug katalog — di bab mana pun,
     bukan hanya bab 3+ katalog publik (samakan materi). */
  let hasVerifiedOrder = false;
  const blueprintKey = (typeof entry?.key === 'string' && entry.key)
    ? entry.key
    : WEBSITE_SLUG_TO_KEY[slug];
  const blueprintSlug = (typeof entry?.slug === 'string' && entry.slug)
    ? entry.slug
    : slug;
  if (blueprintKey || blueprintSlug) {
    const q = new URLSearchParams({
      select: 'id',
      global_identity_id: `eq.${gid}`,
      status: 'eq.terverifikasi',
      limit: '1',
    });
    if (blueprintKey) {
      q.set('blueprint_key', `eq.${blueprintKey}`);
    } else {
      q.set('blueprint_slug', `eq.${blueprintSlug}`);
    }
    const orders = await serviceRest(`/rest/v1/ide_bisnis_orders?${q}`);
    if (orders.status !== 200 || !Array.isArray(orders.data)) {
      throw new Error('orders read failed');
    }
    hasVerifiedOrder = orders.data.length > 0;
  }
  const result = mentorEntitlement({ chapterIndex, entry, hasVerifiedOrder });
  if (result.ok) return { ok: true };
  return { ok: false, code: result.code, status: 403 };
}

/** Ringkasan katalog live untuk Asisten, dibaca server-side segar
 *  tiap chat (bukan konteks klien, bukan ingatan model). Null =
 *  katalog gagal dibaca / tidak ada entri tampil -> fail-closed. */
async function loadCatalogSummary(): Promise<string | null> {
  const catalog = await serviceRest(
    '/rest/v1/site_content?select=value&key=eq.ide_bisnis_catalog&limit=1',
  );
  if (catalog.status !== 200 || !Array.isArray(catalog.data)) return null;
  let entries: unknown = (catalog.data[0] as JsonRecord | undefined)?.value;
  if (typeof entries === 'string') {
    try { entries = JSON.parse(entries); } catch { return null; }
  }
  return buildCatalogSummary(entries);
}

// --- Handler ------------------------------------------------------------------

Deno.serve(async (req) => {
  const origin = req.headers.get('origin');
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders(origin) });
  }
  if (req.method !== 'POST') return fail('method_not_allowed', 405, origin);
  if (origin && !ALLOWED_ORIGINS.includes(origin)) {
    return fail('origin_not_allowed', 403, origin);
  }
  if (!SB_URL || !SB_ANON || !SB_SERVICE) {
    console.error('ai-gateway: env Supabase kosong');
    return fail('server_error', 500, origin);
  }
  const auth = req.headers.get('authorization') || '';
  const jwt = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!jwt) return fail('no_session', 401, origin);

  const rawBody = await req.text();
  if (rawBody.length > MAX_BODY_BYTES) return fail('body_too_large', 413, origin);
  let body: JsonRecord;
  try {
    body = JSON.parse(rawBody) as JsonRecord;
  } catch {
    return fail('invalid_body', 400, origin);
  }

  const resolved = resolveFeature(body);
  if (!resolved.ok) return fail(resolved.code, 400, origin);
  const { feature, mode } = resolved;
  const policy = FEATURE_POLICIES[feature];

  try {
    const gid = await sessionGid(jwt);
    if (!gid) return fail('no_session', 401, origin);

    if (body.action === 'status') {
      const providers = await loadProviders().catch(() => [] as Provider[]);
      const quota = quotaOf(await quotaRpc('ai_quota_status', {
        p_gid: gid, p_total: MONTHLY_POOL,
      }));
      const first = providers[0];
      return json({
        ok: true,
        configured: providers.length > 0,
        provider: first ? String(first.nama || first.id || '') || null : null,
        model: first ? pickModel(first) || null : null,
        trial: first?.trial === true,
        quota,
      }, 200, origin);
    }
    if (body.action !== 'chat') return fail('invalid_action', 400, origin);

    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
    if (!prompt) return fail('invalid_request', 400, origin);
    if (prompt.length > policy.maxPromptChars) {
      return fail('prompt_too_long', 400, origin);
    }

    if (feature === 'mentor') {
      const slug = String(body.blueprint_slug || '').trim();
      const chapterIndex = body.chapter_index;
      if (!/^[a-z0-9][a-z0-9-]{0,79}$/.test(slug) ||
          typeof chapterIndex !== 'number' || !Number.isInteger(chapterIndex) ||
          chapterIndex < 0 || chapterIndex > 30) {
        return fail('invalid_request', 400, origin);
      }
      const entitled = await checkMentorEntitlement(gid, slug, chapterIndex);
      if (!entitled.ok) return fail(entitled.code, entitled.status, origin);
    }

    let systemPrompt = policy.systemPrompt;
    if (feature === 'asisten') {
      const summary = await loadCatalogSummary().catch(() => null);
      if (!summary) {
        // Fail-closed: tanpa katalog live asisten tidak boleh
        // mengarang harga/rekomendasi. Provider tidak dipanggil,
        // kuota tidak terpotong.
        console.error('ai-gateway: katalog gagal dibaca, asisten fail-closed');
        let quota: JsonRecord | undefined;
        try {
          quota = quotaOf(await quotaRpc('ai_quota_status', {
            p_gid: gid, p_total: MONTHLY_POOL,
          }));
        } catch { quota = undefined; }
        return json({
          ok: true,
          provider: null,
          model: null,
          trial: false,
          answer: CATALOG_UNAVAILABLE_ANSWER,
          ...(quota ? { quota } : {}),
        }, 200, origin);
      }
      systemPrompt = `${policy.systemPrompt}\n\n${summary}`;
    }

    const providers = await loadProviders();
    if (providers.length === 0) return fail('ai_not_configured', 503, origin);

    // Reservasi dulu (fail-closed): RPC gagal -> provider tidak dipanggil.
    const reserve = await quotaRpc('ai_quota_reserve', {
      p_gid: gid,
      p_feature: feature,
      p_total: MONTHLY_POOL,
      p_feature_cap: policy.featureCap,
      p_rate_per_minute: RATE_PER_MINUTE,
      p_max_concurrent: MAX_CONCURRENT,
    });
    if (reserve.ok !== true) {
      const code = String(reserve.code || 'quota_exceeded');
      return fail(code, 429, origin, {
        quota: quotaOf(reserve),
        retry_after_sec: Number(reserve.retry_after_sec || 0) || undefined,
      });
    }
    const reservationId = String(reserve.reservation_id);
    const settle = async (state: 'committed' | 'refunded') => {
      try {
        await quotaRpc('ai_quota_settle', {
          p_reservation_id: reservationId, p_state: state,
        });
      } catch (e) {
        // Reservasi basi otomatis di-refund RPC berikutnya (3 menit).
        console.error(`ai-gateway: settle ${state} gagal:`, e);
      }
    };

    for (const provider of providers) {
      const content = await callProvider(provider, {
        system: systemPrompt,
        prompt,
        temperature: policy.temperature,
        maxTokens: maxOutputTokensFor(feature, mode),
      });
      if (!content) continue;
      const answer = parseAnswer(content);
      if (!answer) continue;
      await settle('committed');
      return json({
        ok: true,
        provider: String(provider.nama || provider.id || '') || null,
        model: pickModel(provider) || null,
        trial: provider.trial === true,
        answer,
        quota: quotaOf(reserve),
      }, 200, origin);
    }

    await settle('refunded');
    return fail('ai_unavailable', 503, origin, {
      quota: {
        total: MONTHLY_POOL,
        used: Math.max(0, Number(reserve.used ?? 1) - 1),
        remaining: Number(reserve.remaining ?? 0) + 1,
      },
    });
  } catch (e) {
    console.error('ai-gateway error:', e);
    // Fail-closed: kegagalan cek entitlement/kuota tidak membuka jalur AI.
    return fail('ai_unavailable', 503, origin);
  }
});
