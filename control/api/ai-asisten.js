/**
 * Vercel Serverless — POST /api/ai-asisten
 * =============================================================================
 * Endpoint PUBLIK Asisten AI untuk widget mitra. Tanpa login admin, jadi
 * pengamannya berlapis:
 *   - CORS hanya origin mitra Kasir Solo (+ localhost untuk dev); origin
 *     asing ditolak, tanpa Origin ditolak (browser widget selalu mengirimnya).
 *   - Rate limit per IP + cap global per instance (best-effort memori
 *     serverless; cukup menahan penyalahgunaan kasar & melindungi kuota).
 *   - Pertanyaan maks 1000 karakter, konteks opsional maks 2000 karakter
 *     dan diperlakukan sebagai data tak tepercaya (bukan instruksi).
 *   - Otak tetap server-side: provider dari settings.ai_providers,
 *     persona+pengetahuan dari settings.mitra_assistant_config, dan
 *     daftar produk katalog Supabase (products tampil) dibaca service
 *     key tiap pertanyaan; hanya produk di daftar itu yang boleh
 *     disebut, jawaban teks polos tanpa markdown. API key, provider,
 *     dan model TIDAK pernah dikembalikan ke publik.
 *
 * Kontrak (khusus Asisten Mitra, konfigurasi sendiri — tidak memakai
 * config Asisten Ide Bisnis/Agent AI):
 *   Tabel/field config: public.settings key `mitra_assistant_config`,
 *     value jsonb {persona (gaya, maks 1000), knowledge (fakta
 *     pendukung, maks 6000), updated_at?} — modul api/_assistant-config.js.
 *   Katalog: public.products visible=true, dimuat server-side tiap
 *     pertanyaan; hanya produk dijual di daftar yang direkomendasikan.
 *   Body: { question: string, context?: string } (alias: pertanyaan/konteks),
 *     question maks 1000 karakter, context maks 2000 karakter tak tepercaya.
 *   Balas: { ok: true, answer } | { ok: false, error, message }.
 *     `answer` wajib TEKS POLOS tanpa markdown (prompt melarang +
 *     plainTextAnswer() melucuti sesudah model menjawab).
 * =============================================================================
 */
import { askAssistant, loadMitraAssistantConfig } from './_ai-core.js';

export const MAX_QUESTION_CHARS = 1000;
export const MAX_CONTEXT_CHARS = 2000;
const MAX_BODY_CHARS = 8192;
const RATE_WINDOW_MS = 60 * 60 * 1000; // 1 jam
const RATE_MAX_PER_IP = 20;
const RATE_MAX_GLOBAL = 300;

const ALLOWED_ORIGINS = new Set([
  'https://mitra.kasirsolo.com',
  'https://mitrabeta.vercel.app',
  'https://mitra-phi-cyan.vercel.app',
  'https://kasirsolo.com',
  'https://www.kasirsolo.com',
]);

/** Origin boleh? Mitra Kasir Solo, localhost dev, atau tambahan via env
 *  AI_ASISTEN_ALLOWED_ORIGINS (pisah koma). */
export function aiAsistenOriginAllowed(origin, env = process.env) {
  if (!origin || typeof origin !== 'string') return false;
  if (ALLOWED_ORIGINS.has(origin)) return true;
  const extra = String(env.AI_ASISTEN_ALLOWED_ORIGINS || '')
    .split(',').map((s) => s.trim()).filter(Boolean);
  if (extra.includes(origin)) return true;
  try {
    const u = new URL(origin);
    return (u.protocol === 'http:' || u.protocol === 'https:')
      && ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname);
  } catch { return false; }
}

// Rate limit best-effort per instance serverless.
const buckets = new Map(); // ip -> { count, resetAt }
let globalBucket = { count: 0, resetAt: 0 };

export function aiAsistenRateLimited(ip, now = Date.now()) {
  if (now > globalBucket.resetAt) globalBucket = { count: 0, resetAt: now + RATE_WINDOW_MS };
  let rec = buckets.get(ip);
  if (!rec || now > rec.resetAt) {
    rec = { count: 0, resetAt: now + RATE_WINDOW_MS };
    buckets.set(ip, rec);
  }
  // Bersihkan bucket kedaluwarsa sesekali agar Map tidak tumbuh tanpa batas.
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (now > v.resetAt) buckets.delete(k);
  }
  if (rec.count >= RATE_MAX_PER_IP || globalBucket.count >= RATE_MAX_GLOBAL) {
    const resetAt = rec.count >= RATE_MAX_PER_IP ? rec.resetAt : globalBucket.resetAt;
    return { limited: true, retryAfterSec: Math.max(1, Math.ceil((resetAt - now) / 1000)) };
  }
  rec.count += 1;
  globalBucket.count += 1;
  return { limited: false, retryAfterSec: 0 };
}

/** Khusus tes: kosongkan penghitung rate limit. */
export function resetAiAsistenRateLimit() {
  buckets.clear();
  globalBucket = { count: 0, resetAt: 0 };
}

function corsHeaders(origin) {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
    'Cache-Control': 'no-store',
  };
}

/**
 * Inti endpoint, terpisah dari req/res agar server dev lokal (server.js)
 * memakai logika yang sama persis.
 * @returns {{status:number, headers:object, json:object|null}}
 */
export async function handleAiAsisten({ method, origin, ip, body, env = process.env }) {
  if (!aiAsistenOriginAllowed(origin, env)) {
    return { status: 403, headers: { 'Cache-Control': 'no-store', Vary: 'Origin' },
      json: { ok: false, error: 'origin_not_allowed', message: 'Origin tidak diizinkan.' } };
  }
  const headers = corsHeaders(origin);
  if (method === 'OPTIONS') return { status: 204, headers, json: null };
  if (method !== 'POST') {
    return { status: 405, headers: { ...headers, Allow: 'POST, OPTIONS' },
      json: { ok: false, error: 'method_not_allowed', message: 'Gunakan POST.' } };
  }

  let data = body;
  if (typeof data === 'string') {
    if (data.length > MAX_BODY_CHARS) {
      return { status: 413, headers, json: { ok: false, error: 'body_too_large', message: 'Isi permintaan terlalu besar.' } };
    }
    try { data = JSON.parse(data || '{}'); } catch {
      return { status: 400, headers, json: { ok: false, error: 'bad_json', message: 'Format permintaan tidak valid.' } };
    }
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { status: 400, headers, json: { ok: false, error: 'bad_json', message: 'Format permintaan tidak valid.' } };
  }

  const question = String(data.question ?? data.pertanyaan ?? '').trim();
  const context = String(data.context ?? data.konteks ?? '').trim();
  if (!question) {
    return { status: 400, headers, json: { ok: false, error: 'empty_question', message: 'Pertanyaannya kosong.' } };
  }
  if (question.length > MAX_QUESTION_CHARS) {
    return { status: 400, headers, json: { ok: false, error: 'question_too_long', message: `Pertanyaan terlalu panjang, maksimal ${MAX_QUESTION_CHARS} karakter.` } };
  }
  if (context.length > MAX_CONTEXT_CHARS) {
    return { status: 400, headers, json: { ok: false, error: 'context_too_long', message: `Konteks terlalu panjang, maksimal ${MAX_CONTEXT_CHARS} karakter.` } };
  }

  const rate = aiAsistenRateLimited(ip || 'unknown');
  if (rate.limited) {
    return { status: 429, headers: { ...headers, 'Retry-After': String(rate.retryAfterSec) },
      json: { ok: false, error: 'rate_limited', message: 'Terlalu banyak pertanyaan. Coba lagi nanti.' } };
  }

  const supabaseUrl = String(env.SUPABASE_URL || '').replace(/\/$/, '');
  const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SERVICE_KEY || '';
  if (!supabaseUrl || !serviceKey) {
    return { status: 503, headers, json: { ok: false, error: 'assistant_unavailable', message: 'Asisten AI sedang tidak tersedia. Coba lagi nanti atau hubungi admin Kasir Solo.' } };
  }

  try {
    const cfg = await loadMitraAssistantConfig(supabaseUrl, serviceKey);
    const out = await askAssistant({ supabaseUrl, serviceKey, question, context, persona: cfg.persona, knowledge: cfg.knowledge, assistant: 'mitra' });
    if (!out.ok) {
      const status = out.error === 'no_provider' ? 503 : 502;
      return { status, headers, json: { ok: false, error: 'assistant_unavailable', message: 'Asisten AI sedang tidak bisa menjawab. Coba lagi nanti atau hubungi admin Kasir Solo.' } };
    }
    // Publik hanya menerima jawaban — provider/model/usage tetap internal.
    return { status: 200, headers, json: { ok: true, answer: out.answer } };
  } catch {
    return { status: 502, headers, json: { ok: false, error: 'assistant_unavailable', message: 'Asisten AI sedang tidak bisa menjawab. Coba lagi nanti atau hubungi admin Kasir Solo.' } };
  }
}

export default async function handler(req, res) {
  const ip = String(req.headers?.['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown')
    .split(',')[0].trim();
  const out = await handleAiAsisten({
    method: req.method,
    origin: req.headers?.origin,
    ip,
    body: req.body,
  });
  for (const [k, v] of Object.entries(out.headers)) res.setHeader(k, v);
  if (out.json === null) return res.status(out.status).end();
  return res.status(out.status).json(out.json);
}
