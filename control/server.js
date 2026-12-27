import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHmac, randomUUID } from 'node:crypto';
import { makeSocialFbCore } from './api/_social-fb-core.js';
import { makeSocialOauthCore, oauthCallbackHtml } from './api/_social-oauth-core.js';
import { makeAiVariasiCore } from './api/_ai-variasi-core.js';
import { makeAiArtikelCore } from './api/_ai-artikel-core.js';
import { makeHardwareOrdersCore } from './api/_hardware-orders-core.js';
import { makeJobApplicationsCore } from './api/_job-applications-core.js';
import { makeEmployeeModuleCore } from './api/_employee-module-core.js';
import { makeLicenseOrdersCore } from './api/_license-orders-core.js';
import { mesinKeyOk, cronKeyOk } from './api/ai-artikel.js';
import { askAssistant, loadAssistantConfig, ASSISTANT_CONFIGS } from './api/_ai-core.js';
import { maskBankInfo, mergeBankInfo, mergeQrisInfo, validateQrisUpload } from './api/_payment-settings.js';
import { handleAiAsisten } from './api/ai-asisten.js';
import { buktiObjectPath, buktiPathForUnit, buktiPathForIdeOrder } from './api/_receipt-path.js';
import { mintSessionToken, validateSessionToken } from './api/_token.js';
import { checkAdminPassword, adminPasswordConfigured, mintAdminSession, sessionCookieHeader, clearCookieHeader, checkSessionCookie, originAllowed, loginRateLimited, loginSucceeded } from './api/_auth.js';
import { cloudinaryStatus, mintCloudinarySignature } from './api/_cloudinary-core.js';

const root = path.dirname(fileURLToPath(import.meta.url));

// Load .env.local (fallback untuk dev lokal)
// Dukungan format 'export KEY=value' (dipakai kasol/.secure.env) supaya
// FB_APP_ID / FB_APP_SECRET cukup diisi di SATU tempat (kasol/.secure.env),
// bukan duplik di control/.env.local.
function loadEnv(file) {
  try {
    for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
      const match = line.match(/^\s*(?:export\s+)?([A-Za-z_][\w]*)\s*=\s*(.*)\s*$/);
      if (!match || process.env[match[1]]) continue;
      process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
    }
  } catch { /* local env optional */ }
}
loadEnv(path.join(root, '.env.local'));
loadEnv(path.join(root, '..', '.secure.env'));

const adminKey = process.env.ADMIN_API_KEY || '';

const allowedTables = new Set([
  'clients', 'products', 'settings', 'site_content', 'outreach_contacts',
  'agent_tasks', 'agent_outputs', 'social_posts', 'hardware_orders', 'job_applications',
  // Bank materi konten (kalender manual) — seed dari marketing-kit.
  'content_materials',
  // HUB (Phase 0, 2026-10-20) — akun utama + lisensi berbasis akun.
  // Harus PARITY dengan api/rest.js (dipakai di Vercel) — kalau salah satu
  // lupa, dev lokal lolos tapi production 403 (atau sebaliknya).
  'global_identities', 'profiles', 'licenses',  'license_devices', 'app_memberships', 'app_outlets',
  // Kode diskon & referral (tab "Kode Diskon" katalog) — parity api/rest.js.
  'license_codes', 'code_redemptions', 'referral_partners',
  // Modul Mitra (Fase A3) — parity api/rest.js.
  'referral_wallets', 'payout_requests', 'crm_whatsapp_messages', 'outreach_whatsapp_messages',
  // Skema tier bulanan per item (draf docs/referral-tier-bulanan.migration.sql,
  // belum diterapkan ke produksi) — whitelist disiapkan, parity kedua berkas.
  'referral_items', 'referral_balance_ledger',
  // Modul CRM (merge Klien+Mitra, 2026-10-28) — view crm_contacts. Parity api/rest.js.
  'crm_contacts',
  // Status situs dan lisensi Masjid — dibaca tab CRM > Masjid.
  'masjid_sites', 'masjid_website',
  // Pesanan Ide Bisnis — parity api/rest.js.
  'ide_bisnis_orders', 'ide_bisnis_promos',
  // CMS privat generik per blueprint — parity api/rest.js. Tanpa DELETE.
  'ide_bisnis_cms_documents',
  // Tabel pelengkap Control (2026-12-12) — parity api/rest.js.
  'employees', 'job_openings', 'job_candidates', 'contact_inbox_messages',
  'hardware_stock', 'hardware_units', 'service_schedules', 'service_bookings',
  'finance_transactions', 'admin_notifications', 'sync_status', 'sync_errors', 'help_articles',
  // Request produk/layanan/aplikasi dari katalog mitra — parity api/rest.js.
  // Lewat proxy admin hanya baca + ubah status (guard di bawah).
  'product_requests',
  // Kata kunci riset Grow Up — hanya dibaca tab Grow Up. Parity api/rest.js.
  'grow_up_research_keywords',
  // Penanda sudah dibalas pencari kerja Grow Up — baca + upsert status
  // lewat proxy admin (guard di bawah, tanpa DELETE). Parity berkas lain.
  'grow_up_job_seeker_status',
  // Kejadian pembagian produk/blueprint — hanya dibaca menu
  // Pembagian. Parity api/rest.js.
  'product_share_events',
  // Proyek demo galeri Demo Kasol — tab Demo di Katalog, satu sumber
  // tabel demo_projects project_id='kasol'. Migrasi + seed:
  // docs/demo-projects.migration.sql. Parity berkas lain.
  'demo_projects'
]);
const allowedFunctions = new Set([
  'activate-license',
  // Daftar akun kasol (WA + PIN) — tombol "Siapkan Login" di tab Klien.
  // Parity dengan ALLOWED_FUNCTIONS di api/rest.js.
  'account-register',
  'account-login',
]);
// RPC Postgres (parity dengan ALLOWED_RPCS di api/rest.js)
const allowedRpcs = new Set([
  'license_claim_identity', 'license_activate_device',
  'partner_approve', 'partner_issue_token', 'referral_resolve_pending',
  // Ringkasan analitik perilaku Ide Bisnis (kontrak Astro): baca
  // saja, guard RPC service_role/admin. Parity api/rest.js.
  'ide_bisnis_analytics_summary'
]);
const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};
const json = (res, status, body) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)); };
const readBody = (req) => new Promise((resolve, reject) => { let raw = ''; req.on('data', (chunk) => { raw += chunk; }); req.on('end', () => { try { resolve(JSON.parse(raw || '{}')); } catch (e) { reject(e); } }); req.on('error', reject); });

/* ── Secret settings write-only (ai_providers & bank_info) ───────────────────
 * GET/respons settings TIDAK PERNAH membawa secret utuh ke browser: API key
 * provider dan nomor rekening hanya tampil sebagai last4/masked. Simpan tanpa
 * secret baru (kosong/masked) mempertahankan nilai lama SERVER-SIDE; secret
 * baru yang diketik menggantikannya. Penghapusan eksplisit memakai flag
 * clearApiKey / clear_account_number (flag tidak ikut tersimpan).
 * Blok ini identik di api/rest.js (produksi) dan server.js (dev).
 */
const SECRET_SETTINGS_KEYS = new Set(['ai_providers', 'bank_info']);
const secretClean = (v) => String(v ?? '').replace(/\s+/g, '');
// Key pendek tidak ditampilkan ujungnya: last4 dari key <=8 karakter
// membocorkan sebagian besar/utuh secret-nya.
const secretLast4 = (v) => { const s = secretClean(v); return s.length > 8 ? s.slice(-4) : ''; };
const secretMasked = (v) => { const s = secretClean(v); return s ? (s.length > 8 ? `••••${s.slice(-4)}` : '••••') : ''; };
const isMaskedSecret = (v) => typeof v === 'string' && /[•*]/.test(v);
/* Validasi alamat provider sebelum server mengirim API key ke sana:
   tolak kredensial di URL, query/fragment, metadata cloud/link-local
   (SSRF). Provider lokal/LAN tetap boleh (jalur dev). Identik dengan
   validateProviderBaseUrl di api/_ai-core.js. */
function validateProviderBaseUrl(raw) {
  let u;
  try { u = new URL(String(raw || '').trim()); } catch { return null; }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  if (u.username || u.password || u.search || u.hash) return null;
  const host = u.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return null;
  if (host === 'metadata.google.internal' || host === 'metadata' || host === '0.0.0.0' || host === '::') return null;
  if (/^169\.254\./.test(host) || host === '100.100.100.200' || host === 'fd00:ec2::254') return null;
  if (/^fe[89ab][0-9a-f]:/i.test(host)) return null;
  u.pathname = u.pathname.replace(/\/(?:models|chat\/completions)\/?$/i, '').replace(/\/$/, '');
  // Gemini native (/v1beta) menolak API key Bearer dan meminta OAuth;
  // jalur OpenAI-compatible yang dipakai Control adalah /v1beta/openai.
  // Lengkapi alamat Gemini yang belum ada /openai-nya agar Ambil/Test
  // model dan chat tidak jatuh 401, termasuk data lama yang tersimpan.
  if (host === 'generativelanguage.googleapis.com'
      && /^\/?(?:v1beta(?:\/openai)?|v1)?$/i.test(u.pathname)) {
    u.pathname = '/v1beta/openai';
  }
  return u.toString().replace(/\/$/, '');
}
function scrubSecret(text, apiKey) {
  let out = String(text ?? '');
  for (const raw of Array.isArray(apiKey) ? apiKey : [apiKey]) {
    const key = String(raw || '');
    if (key.length >= 6) out = out.split(key).join('••••');
  }
  return out;
}
function parseMaybeJson(v) {
  if (typeof v !== 'string') return v;
  try { return JSON.parse(v); } catch { return v; }
}

/* Multi API key per provider: apiKeys[{id,key,aktif,flaggedUntil,...}].
   apiKey tunggal lama tetap dibaca dan dicerminkan dari key aktif pertama
   untuk pembaca lama. Browser hanya menerima deskriptor tersamar. */
function storedApiKeys(provider) {
  const raw = Array.isArray(provider?.apiKeys) ? provider.apiKeys : [];
  const keys = raw.map((entry, i) => {
    if (typeof entry === 'string') return { id: `key-${i + 1}`, key: entry.trim(), aktif: true };
    if (!entry || typeof entry !== 'object') return null;
    return {
      id: String(entry.id || `key-${i + 1}`),
      label: String(entry.label || '').trim().slice(0, 60),
      key: String(entry.key || entry.apiKey || '').trim(),
      aktif: entry.aktif !== false,
      flaggedUntil: String(entry.flaggedUntil || ''),
      flagReason: String(entry.flagReason || ''),
      flaggedAt: String(entry.flaggedAt || ''),
    };
  }).filter((entry) => entry?.key);
  const legacy = String(provider?.apiKey || '').trim();
  if (legacy && !keys.some((entry) => entry.key === legacy)) {
    keys.unshift({ id: 'utama', label: '', key: legacy, aktif: true, flaggedUntil: '', flagReason: '', flaggedAt: '' });
  }
  const seen = new Set();
  return keys.filter((entry) => !seen.has(entry.key) && seen.add(entry.key)).slice(0, 20);
}
function isProviderKeyFlag(status, message) {
  if ([401, 403, 429].includes(Number(status))) return true;
  return /api[_ -]?key|invalid[_ -]?key|unauthori[sz]ed|permission denied|quota|rate[_ -]?limit|too many requests|resource[_ -]?exhausted|suspend|flagged|billing/i
    .test(String(message || ''));
}
function usableApiKeys(provider) {
  const now = Date.now();
  return storedApiKeys(provider).filter((entry) => entry.aktif !== false
    && !(Date.parse(entry.flaggedUntil) > now));
}
function maskAiProviders(value) {
  const list = parseMaybeJson(value);
  if (!Array.isArray(list)) return value;
  return list.map((p) => {
    if (!p || typeof p !== 'object') return p;
    const { apiKey, apiKeys: _rawKeys, ...rest } = p;
    const keys = storedApiKeys(p);
    const first = keys.find((entry) => entry.aktif !== false) || keys[0] || null;
    return {
      ...rest,
      apiKey: '',
      apiKeySet: Boolean(first),
      apiKeyLast4: first ? secretLast4(first.key) : '',
      apiKeyMasked: first ? secretMasked(first.key) : '',
      apiKeys: keys.map((entry) => ({
        id: entry.id,
        label: entry.label,
        aktif: entry.aktif !== false,
        apiKeySet: true,
        apiKeyLast4: secretLast4(entry.key),
        apiKeyMasked: secretMasked(entry.key),
        flaggedUntil: entry.flaggedUntil || '',
        flagReason: entry.flagReason || '',
        flaggedAt: entry.flaggedAt || '',
      })),
    };
  });
}
function maskSettingsRow(row) {
  if (!row || typeof row !== 'object' || !('value' in row)) return row;
  const value = parseMaybeJson(row.value);
  const looksAi = Array.isArray(value) && value.some((p) => p && typeof p === 'object' && ('apiKey' in p || 'apiKeys' in p));
  const looksBank = value && typeof value === 'object' && !Array.isArray(value) && ('account_number' in value || 'accountNumber' in value || Array.isArray(value.accounts));
  if (row.key === 'ai_providers' || (!row.key && looksAi)) return { ...row, value: maskAiProviders(value) };
  if (row.key === 'bank_info' || (!row.key && looksBank)) return { ...row, value: maskBankInfo(value) };
  return row;
}
function maskSettingsPayload(payload) {
  if (Array.isArray(payload)) return payload.map(maskSettingsRow);
  return maskSettingsRow(payload);
}
function mergeAiProviders(incoming, existing) {
  const list = parseMaybeJson(incoming);
  if (!Array.isArray(list)) throw Object.assign(new Error('invalid_ai_providers'), { status: 400 });
  const old = new Map((Array.isArray(parseMaybeJson(existing)) ? parseMaybeJson(existing) : [])
    .filter((p) => p && typeof p === 'object').map((p) => [String(p.id || ''), p]));
  const seen = new Set();
  return list.map((p) => {
    if (!p || typeof p !== 'object' || Array.isArray(p)) throw Object.assign(new Error('invalid_ai_providers'), { status: 400 });
    const id = String(p.id || '').trim();
    if (!id || seen.has(id)) throw Object.assign(new Error('invalid_ai_provider_id'), { status: 400 });
    seen.add(id);
    const baseUrl = p.baseUrl ? validateProviderBaseUrl(p.baseUrl) : '';
    if (p.baseUrl && !baseUrl) throw Object.assign(new Error('invalid_ai_provider_base_url'), { status: 400 });
    const models = [...new Set((Array.isArray(p.models) ? p.models : []).map((m) => String(m).trim()).filter(Boolean))].slice(0, 200);
    const oldProvider = old.get(id) || null;
    const oldKeys = storedApiKeys(oldProvider);
    const oldById = new Map(oldKeys.map((entry) => [entry.id, entry]));
    let apiKeys;
    if (Array.isArray(p.apiKeys)) {
      // Daftar dari UI adalah daftar akhir: key yang tidak dikirim terhapus.
      // Deskriptor tanpa key baru mempertahankan secret lama server-side.
      const usedIds = new Set();
      apiKeys = p.apiKeys.map((entry, i) => {
        if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
          throw Object.assign(new Error('invalid_ai_provider_api_keys'), { status: 400 });
        }
        const keyId = String(entry.id || `key-${i + 1}`).trim();
        if (!keyId || usedIds.has(keyId)) throw Object.assign(new Error('invalid_ai_provider_api_key_id'), { status: 400 });
        usedIds.add(keyId);
        const typed = typeof entry.key === 'string' ? entry.key.trim()
          : typeof entry.apiKey === 'string' ? entry.apiKey.trim() : '';
        const previous = oldById.get(keyId) || null;
        const key = entry.clearApiKey ? '' : (!typed || isMaskedSecret(typed) ? (previous?.key || '') : typed);
        if (!key) return null;
        const keepFlag = previous && entry.clearFlag !== true && key === previous.key;
        return {
          id: keyId,
          label: String(entry.label ?? previous?.label ?? '').trim().slice(0, 60),
          key,
          aktif: entry.aktif !== false,
          flaggedUntil: keepFlag ? previous.flaggedUntil : '',
          flagReason: keepFlag ? previous.flagReason : '',
          flaggedAt: keepFlag ? previous.flaggedAt : '',
        };
      }).filter(Boolean);
    } else if (p.clearApiKey) {
      apiKeys = [];
    } else {
      // Klien lama: apiKey kosong/masked mempertahankan semua key lama;
      // apiKey baru mengganti key pertama, key cadangan lain tetap.
      const typed = typeof p.apiKey === 'string' ? p.apiKey.trim() : '';
      apiKeys = oldKeys.map((entry) => ({ ...entry }));
      if (typed && !isMaskedSecret(typed)) {
        if (apiKeys.length) apiKeys[0] = { ...apiKeys[0], key: typed, flaggedUntil: '', flagReason: '', flaggedAt: '' };
        else apiKeys = [{ id: 'utama', label: '', key: typed, aktif: true, flaggedUntil: '', flagReason: '', flaggedAt: '' }];
      }
    }
    const deduped = [];
    const seenKeys = new Set();
    for (const entry of apiKeys) {
      if (seenKeys.has(entry.key)) continue;
      seenKeys.add(entry.key);
      deduped.push(entry);
      if (deduped.length >= 20) break;
    }
    const firstActive = deduped.find((entry) => entry.aktif !== false) || deduped[0] || null;
    return {
      id,
      nama: String(p.nama || '').trim().slice(0, 120),
      baseUrl: baseUrl || '',
      models,
      fallbackModel: models.includes(String(p.fallbackModel || '')) ? String(p.fallbackModel) : '',
      aktif: p.aktif !== false,
      apiKeys: deduped,
      apiKey: firstActive?.key || '',
    };
  });
}
async function fetchExistingSecretSettings(base, svc) {
  const r = await fetch(`${base}/rest/v1/settings?key=in.(ai_providers,bank_info)&select=key,value`, {
    headers: { apikey: svc, Authorization: `Bearer ${svc}` },
  });
  if (!r.ok) throw Object.assign(new Error('secret_settings_lookup_failed'), { status: 502 });
  const rows = await r.json().catch(() => []);
  return new Map((Array.isArray(rows) ? rows : []).map((row) => [row.key, row.value]));
}
/** Gabungkan secret lama ke data tulis settings; gagal = jangan teruskan (fail-closed). */
async function prepareSettingsWrite({ method, path: reqPath, data, base, svc }) {
  const m = String(method || 'GET').toUpperCase();
  if (!['POST', 'PATCH', 'PUT'].includes(m) || data == null) return data;
  const queryKey = (() => {
    try {
      const q = new URLSearchParams(String(reqPath).split('?')[1] || '');
      const raw = q.get('key') || '';
      const eq = raw.match(/^eq\.(.+)$/);
      return eq ? eq[1] : '';
    } catch { return ''; }
  })();
  const rows = Array.isArray(data) ? data : [data];
  const touches = rows.some((row) => row && typeof row === 'object' && 'value' in row
    && (SECRET_SETTINGS_KEYS.has(row.key || queryKey) || (row.key || queryKey) === 'qris_url'));
  if (!touches) return data;
  const existing = await fetchExistingSecretSettings(base, svc);
  const merged = rows.map((row) => {
    if (!row || typeof row !== 'object' || !('value' in row)) return row;
    const key = row.key || queryKey;
    if (key === 'ai_providers') return { ...row, value: mergeAiProviders(row.value, existing.get(key)) };
    if (key === 'bank_info') return { ...row, value: mergeBankInfo(row.value, existing.get(key)) };
    if (key === 'qris_url') return { ...row, value: mergeQrisInfo(row.value) };
    return row;
  });
  return Array.isArray(data) ? merged : merged[0];
}
/** Uji provider: key tersimpan dipakai server-side, tidak pernah dikirim ke browser. */
async function handleAiTest(body, base, svc) {
  const model = String(body?.model || '');
  const typedKeys = [
    ...(Array.isArray(body?.apiKeys) ? body.apiKeys : []),
    ...(body?.apiKey ? [body.apiKey] : []),
  ].map((entry) => String(typeof entry === 'object' ? (entry?.key || entry?.apiKey || '') : entry).trim())
    .filter((key) => key && !isMaskedSecret(key));
  let entries = [...new Set(typedKeys)].map((key, i) => ({ id: `baru-${i + 1}`, key }));
  let baseUrl = validateProviderBaseUrl(body?.baseUrl);
  if (!entries.length && body?.providerId) {
    const existing = await fetchExistingSecretSettings(base, svc);
    const list = parseMaybeJson(existing.get('ai_providers'));
    const provider = Array.isArray(list) ? list.find((p) => String(p?.id || '') === String(body.providerId)) : null;
    if (provider) {
      // Key tersimpan HANYA dikirim ke alamat tersimpan provider itu.
      const storedBase = validateProviderBaseUrl(provider.baseUrl);
      if (!storedBase) return { status: 400, json: { error: 'bad_base_url' } };
      if (baseUrl && baseUrl !== storedBase) return { status: 400, json: { error: 'base_url_mismatch' } };
      baseUrl = storedBase;
      entries = usableApiKeys(provider);
      if (!entries.length && storedApiKeys(provider).length) {
        return { status: 200, json: { ok: false, step: 'models', ms: 0, detail: 'Semua API key sedang cooldown karena flag provider.', models: [], attempts: [] } };
      }
    }
  }
  if (!baseUrl) return { status: 400, json: { error: 'bad_base_url' } };
  if (!entries.length) entries = [{ id: 'tanpa-key', key: '' }];
  const allSecrets = entries.map((entry) => entry.key);
  const attempts = [];
  let last = null;
  for (const entry of entries) {
    const hdrs = { 'Content-Type': 'application/json', ...(entry.key ? { Authorization: `Bearer ${entry.key}` } : {}) };
    const t0 = Date.now();
    try {
      const rModels = await fetch(`${baseUrl}/models`, { headers: hdrs, signal: AbortSignal.timeout(20000) });
      const ms = Date.now() - t0;
      if (!rModels.ok) {
        const detail = scrubSecret((await rModels.text().catch(() => '')).slice(0, 200), allSecrets);
        const flagged = isProviderKeyFlag(rModels.status, detail);
        attempts.push({ keyId: entry.id, ok: false, step: 'models', status: rModels.status, flagged, ms });
        last = { ok: false, step: 'models', status: rModels.status, ms, detail, models: [], attempts, keyId: entry.id, keyMasked: secretMasked(entry.key) };
        if (flagged && entry !== entries[entries.length - 1]) continue;
        return { status: 200, json: last };
      }
      let models = [];
      try {
        const j = await rModels.json();
        const rawModels = Array.isArray(j) ? j : (j?.data || j?.models || []);
        models = [...new Set(rawModels.map((x) => typeof x === 'string' ? x : (x?.id || x?.name || '')).filter(Boolean))].slice(0, 200);
      } catch { /* parse gagal */ }
      if (model) {
        const t1 = Date.now();
        const rChat = await fetch(`${baseUrl}/chat/completions`, {
          method: 'POST', headers: hdrs,
          body: JSON.stringify({ model, messages: [{ role: 'user', content: 'Balas satu kata: OKE' }], max_tokens: 8, stream: false }),
          signal: AbortSignal.timeout(30000),
        });
        const chatMs = Date.now() - t1;
        if (!rChat.ok) {
          const detail = scrubSecret((await rChat.text().catch(() => '')).slice(0, 200), allSecrets);
          const flagged = isProviderKeyFlag(rChat.status, detail);
          attempts.push({ keyId: entry.id, ok: false, step: 'chat', status: rChat.status, flagged, ms: chatMs });
          last = { ok: false, step: 'chat', status: rChat.status, ms: chatMs, detail, models, attempts, keyId: entry.id, keyMasked: secretMasked(entry.key) };
          if (flagged && entry !== entries[entries.length - 1]) continue;
          return { status: 200, json: last };
        }
        const raw = await rChat.text();
        let reply = '';
        try { reply = JSON.parse(raw)?.choices?.[0]?.message?.content || ''; } catch { /* SSE */ }
        attempts.push({ keyId: entry.id, ok: true, step: 'chat', status: rChat.status, ms: chatMs });
        return { status: 200, json: { ok: true, step: 'chat', ms: chatMs, models, reply: reply.slice(0, 60), attempts, keyId: entry.id, keyMasked: secretMasked(entry.key) } };
      }
      attempts.push({ keyId: entry.id, ok: true, step: 'models', status: rModels.status, ms });
      return { status: 200, json: { ok: true, step: 'models', ms, models, attempts, keyId: entry.id, keyMasked: secretMasked(entry.key) } };
    } catch (e) {
      const msg = String(e?.message || e);
      attempts.push({ keyId: entry.id, ok: false, step: 'models', status: null, ms: Date.now() - t0 });
      return { status: 200, json: { ok: false, step: 'models', ms: Date.now() - t0, detail: /timeout|abort/i.test(msg) ? 'timeout — provider tidak menjawab' : scrubSecret(msg.slice(0, 200), allSecrets), attempts, keyId: entry.id, keyMasked: secretMasked(entry.key) } };
    }
  }
  return { status: 200, json: last || { ok: false, step: 'models', ms: 0, detail: 'Belum ada API key.', models: [], attempts } };
}

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) result |= a[i] ^ b[i];
  return result === 0;
}

async function proxy(req, res) {
  // Gate: cookie sesi login admin atau x-session-key turunannya.
  // x-admin-key tidak lagi diterima dari klien.
  if (!adminKey) return json(res, 503, { error: 'server_not_configured' });
  let authed = checkSessionCookie(req).ok;
  if (!authed) {
    const sessionKey = req.headers['x-session-key'];
    if (typeof sessionKey === 'string' && sessionKey.length > 0) {
      const v = validateSessionToken(adminKey, sessionKey);
      if (v.ok) authed = true;
      else if (v.error === 'token_expired') return json(res, 401, { error: 'token_expired', refresh: true });
    }
  }
  if (!authed) return json(res, 401, { error: 'unauthorized' });

  if (req.method !== 'POST') return json(res, 405, { error: 'method_not_allowed' });
  const body = await readBody(req);
  const base = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
  const svc = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!base || !svc) return json(res, 500, { error: 'server_not_configured' });

  if (body.aiTest === true) {
    try {
      const out = await handleAiTest(body, base, svc);
      return json(res, out.status, out.json);
    } catch (e) { return json(res, e.status || 502, { error: e.message || 'ai_test_failed' }); }
  }

  /* Asisten AI: sama persis api/rest.js (gateway server-side, persona
     agent_config, gate sesi admin di atas). */
  if (body.aiChat === true) {
    try {
      /* assistant:'mitra' / 'ide_bisnis' = uji chat Asisten Mitra /
         Asisten Ide Bisnis dari menu Agent AI, config persona+
         pengetahuan TERPISAH per asisten (settings.mitra_assistant_config
         / settings.ide_bisnis_assistant_config). Persona/pengetahuan
         draf editor boleh dikirim untuk diuji sebelum disimpan,
         selain itu dibaca dari Supabase config asisten itu sendiri. */
      const assistantKind = body.assistant === 'mitra' ? 'mitra'
        : body.assistant === 'ide_bisnis' ? 'ide_bisnis' : null;
      let persona = '';
      let knowledge = '';
      if (assistantKind) {
        const cfg = await loadAssistantConfig(base, svc, assistantKind);
        const limits = ASSISTANT_CONFIGS[assistantKind];
        persona = typeof body.persona === 'string' ? body.persona.trim().slice(0, limits.personaMaxChars) : cfg.persona;
        knowledge = typeof body.knowledge === 'string' ? body.knowledge.trim().slice(0, limits.knowledgeMaxChars) : cfg.knowledge;
      } else {
        try {
          const r = await fetch(`${base}/rest/v1/settings?key=eq.agent_config&select=value&limit=1`, {
            headers: { apikey: svc, Authorization: `Bearer ${svc}` },
            signal: AbortSignal.timeout(10000),
          });
          if (r.ok) {
            const rows = await r.json().catch(() => []);
            let v = rows?.[0]?.value;
            if (typeof v === 'string') { try { v = JSON.parse(v); } catch { v = null; } }
            persona = String(v?.persona || '');
          }
        } catch { /* persona opsional */ }
      }
      const out = await askAssistant({ supabaseUrl: base, serviceKey: svc, question: body.question, context: body.context, persona, knowledge, assistant: assistantKind ?? undefined });
      return json(res, 200, out.ok
        ? { ok: true, answer: out.answer, provider: out.provider, model: out.model, ms: out.ms, usage: out.usage ?? null }
        : { ok: false, error: out.error || 'ai_chat_failed', detail: out.message || '', ms: out.ms ?? null });
    } catch (e) { return json(res, 502, { error: 'ai_chat_failed', detail: String((e && e.message) || e).slice(0, 200) }); }
  }

  let target;
  let options;
  let restTable = '';
  if (body.storageSign === true) {
    const bucket = String(body.bucket || '');
    const unitId = String(body.unitId || '').trim();
    const orderId = String(body.orderId || '').trim();
    const objectPath = orderId
      ? buktiPathForIdeOrder(buktiObjectPath(body.path), orderId)
      : buktiPathForUnit(buktiObjectPath(body.path), unitId);
    if (bucket !== 'bukti' || !objectPath) return json(res, 400, { error: 'invalid_storage_path' });

    // Selaraskan dengan API produksi: hanya sign path yang tercatat sebagai
    // bukti_url pada baris clients aktif milik unit tersebut, atau proof_path
    // pada pesanan Ide Bisnis tersebut.
    const lookup = orderId
      ? await fetch(
        `${base}/rest/v1/ide_bisnis_orders?id=eq.${encodeURIComponent(orderId)}&select=status,proof_path&limit=1`,
        { headers: { apikey: svc, Authorization: `Bearer ${svc}` } }
      )
      : await fetch(
        `${base}/rest/v1/clients?unit_id=eq.${encodeURIComponent(unitId)}&select=status,bukti_url&limit=20`,
        { headers: { apikey: svc, Authorization: `Bearer ${svc}` } }
      );
    if (!lookup.ok) return json(res, 502, { error: 'bukti_lookup_failed' });
    const rows = await lookup.json().catch(() => null);
    const owned = Array.isArray(rows) && rows.some((row) => {
      const status = String((row && row.status) || '').toLowerCase();
      return status !== 'arsip' && buktiObjectPath(row && (orderId ? row.proof_path : row.bukti_url)) === objectPath;
    });
    if (!owned) return json(res, 403, { error: 'bukti_not_owned' });

    target = `${base}/storage/v1/object/sign/${bucket}/${encodeURIComponent(objectPath).replace(/%2F/g, '/')}`;
    const signHeaders = { apikey: svc, Authorization: `Bearer ${svc}`, 'Content-Type': 'application/json' };
    options = { method: 'POST', headers: signHeaders, body: JSON.stringify({ expiresIn: 900 }) };
    const upstream = await fetch(target, options);
    const result = await upstream.json();
    if (!upstream.ok) return json(res, upstream.status, { error: 'storage_sign_failed', detail: result });
    const signed = result.signedURL || result.signedUrl;
    const url = signed && signed.startsWith('http') ? signed : `${base}/storage/v1${signed}`;
    // Thumbnail terkompres untuk tampilan di kartu (maks 800×800, WebP
    // kualitas 72); `url` gambar asli hanya untuk preview saat diklik.
    // Gagal membuat thumbnail tidak menggagalkan bukti — klien jatuh
    // ke gambar asli di kartu. Sama dengan api/rest.js.
    let thumbnailUrl = null;
    try {
      const thumbRes = await fetch(target, {
        method: 'POST',
        headers: signHeaders,
        body: JSON.stringify({
          expiresIn: 900,
          transform: { width: 800, height: 800, resize: 'contain', quality: 72, format: 'webp' }
        })
      });
      const thumb = await thumbRes.json().catch(() => null);
      const thumbSigned = thumb && (thumb.signedURL || thumb.signedUrl);
      if (thumbRes.ok && thumbSigned) {
        thumbnailUrl = thumbSigned.startsWith('http') ? thumbSigned : `${base}/storage/v1${thumbSigned}`;
      }
    } catch { thumbnailUrl = null; }
    return json(res, 200, { url, thumbnailUrl });
  }

  if (body.storage === true) {
    const upload = validateQrisUpload(body);
    if (!upload) return json(res, 400, { error: 'invalid_storage_upload' });
    target = `${base}/storage/v1/object/${upload.bucket}/${upload.filename}`;
    options = { method: 'POST', headers: { apikey: svc, Authorization: `Bearer ${svc}`, 'Content-Type': upload.contentType, 'x-upsert': 'true' }, body: Buffer.from(upload.encoded, 'base64') };
  } else {
    const targetPath = String(body.path || '');
    if (targetPath.startsWith('/rest/v1/rpc/')) {
      // RPC Postgres — dicek lebih dulu, karena '/rest/v1/' juga cocok dengan
      // '/rest/v1/rpc/...' (nama tabelnya jadi 'rpc').
      const fn = targetPath.slice('/rest/v1/rpc/'.length).split('?')[0].split('/')[0];
      if (!allowedRpcs.has(fn)) return json(res, 403, { error: 'forbidden_rpc' });
    } else if (targetPath.startsWith('/rest/v1/')) {
      const table = targetPath.slice(9).split('?')[0].split('/')[0];
      restTable = table;
      if (!allowedTables.has(table)) return json(res, 403, { error: 'forbidden_table' });
      const requestedMethod = String(body.method || 'GET').toUpperCase();
      if (!['GET', 'HEAD', 'POST', 'PATCH', 'DELETE'].includes(requestedMethod)) return json(res, 403, { error: 'forbidden_method' });
      const READ_ONLY = new Set(['masjid_sites', 'masjid_website', 'crm_contacts', 'code_redemptions', 'payout_requests', 'grow_up_research_keywords', 'product_share_events']);
      if (READ_ONLY.has(table) && !['GET', 'HEAD'].includes(requestedMethod)) return json(res, 403, { error: 'read_only_table' });
      // Request katalog mitra: admin hanya baca + ubah status. Parity api/rest.js.
      if (table === 'grow_up_job_seeker_status' && !['GET', 'HEAD', 'POST', 'PATCH'].includes(requestedMethod)) return json(res, 403, { error: 'status_only_table' });
      if (table === 'product_requests' && !['GET', 'HEAD', 'PATCH'].includes(requestedMethod)) return json(res, 403, { error: 'status_only_table' });
      // Dompet mitra hanya boleh dibuat; saldo tidak diubah/dihapus. Parity api/rest.js.
      if (table === 'referral_wallets' && !['GET', 'HEAD', 'POST'].includes(requestedMethod)) return json(res, 403, { error: 'create_only_table' });
      const DELETE_ALLOWED = new Set(['clients', 'referral_partners', 'social_posts', 'products', 'ide_bisnis_promos', 'content_materials', 'outreach_contacts', 'license_codes', 'agent_tasks', 'agent_outputs', 'employees', 'job_openings', 'job_candidates', 'contact_inbox_messages', 'hardware_stock', 'hardware_units', 'service_schedules', 'service_bookings', 'finance_transactions', 'admin_notifications', 'sync_status', 'help_articles', 'payout_requests', 'code_redemptions', 'demo_projects']);
      if (requestedMethod === 'DELETE' && !DELETE_ALLOWED.has(table)) return json(res, 403, { error: 'delete_not_allowed' });
    } else if (targetPath.startsWith('/functions/v1/')) {
      const fn = targetPath.slice(14).split('?')[0].split('/')[0];
      if (!allowedFunctions.has(fn)) return json(res, 403, { error: 'forbidden_function' });
      if (fn === 'account-register' || fn === 'account-login') {
        const pin = String((body.data && (body.data.pin ?? body.data.password ?? body.data.new_pin)) ?? '');
        if (!/^\d{6}$/.test(pin)) return json(res, 400, { error: 'pin_reset_required', code: 'pin_reset_required', message: 'PIN wajib tepat 6 digit angka. Kalau PIN lamamu lebih dari 6 digit, PIN itu tidak bisa dipakai masuk lagi — reset PIN lewat chat admin KasirSolo ya.' });
      }
    } else return json(res, 400, { error: 'forbidden_path' });
    const method = body.method || 'GET';
    if (restTable === 'settings') {
      try { body.data = await prepareSettingsWrite({ method, path: targetPath, data: body.data, base, svc }); }
      catch (e) { return json(res, e.status || 502, { error: e.message || 'secret_settings_merge_failed' }); }
    }
    target = base + targetPath;
    options = { method, headers: { ...(body.headers && body.headers.Prefer ? { Prefer: String(body.headers.Prefer).slice(0, 200) } : {}), apikey: svc, Authorization: `Bearer ${svc}`, ...(method === 'GET' ? {} : { 'Content-Type': 'application/json' }) }, body: method === 'GET' ? undefined : JSON.stringify(body.data) };
  }
  const upstream = await fetch(target, options);
  let text = await upstream.text();
  if (restTable === 'settings' && text) {
    try { text = JSON.stringify(maskSettingsPayload(JSON.parse(text))); } catch { /* bukan JSON */ }
  }
  if (!upstream.ok) return json(res, upstream.status, { error: 'upstream_error', detail: text });
  if (body.storage === true) return json(res, 200, { publicUrl: `${base}/storage/v1/object/public/qris/${body.filename}` });
  res.writeHead(upstream.status, { 'Content-Type': upstream.headers.get('content-type') || 'application/json' });
  res.end(text);
}

// Salt produk (sama dengan api/license.js dan app klien)
const DEFAULT_SALTS = {
  KK5: process.env.LICENSE_SALT_KAKI5 || 'KASIRSOLO-KAKI5-HMAC-V2',
  KSR: process.env.LICENSE_SALT_ROSOK || 'KASIRSOLO-ROSOK-HMAC-V2',
  RTL: process.env.LICENSE_SALT_RETAIL || 'KASIRSOLO-RETAIL-HMAC-V2',
  KSL: process.env.LICENSE_SALT_LAUNDRY || 'KASIRSOLO-LAUNDRY-HMAC-V2'
};
function getSaltMap() {
  try {
    const override = JSON.parse(process.env.LICENSE_SALTS || '{}');
    return { ...DEFAULT_SALTS, ...override };
  } catch { return { ...DEFAULT_SALTS }; }
}

function checkAdminGate(req) {
  if (!adminKey) return { ok: false, code: 503, error: 'server_not_configured' };
  if (checkSessionCookie(req).ok) return { ok: true };
  const sessionKey = req.headers['x-session-key'];
  if (typeof sessionKey === 'string' && sessionKey.length > 0) {
    const v = validateSessionToken(adminKey, sessionKey);
    if (v.ok) return { ok: true };
    if (v.error === 'token_expired') return { ok: false, code: 401, error: 'token_expired', refresh: true };
    return { ok: false, code: 401, error: 'token_unauthorized', refresh: true };
  }
  return { ok: false, code: 401, error: 'unauthorized' };
}

const server = http.createServer(async (req, res) => {
  try {
    const urlPath = decodeURIComponent(req.url.split('?')[0]);

    // POST /api/login — login admin (dev local; mirror api/login.js)
    if (req.method === 'POST' && urlPath === '/api/login') {
      if (!originAllowed(req)) return json(res, 403, { error: 'origin_not_allowed' });
      if (!adminKey || !adminPasswordConfigured()) return json(res, 503, { error: 'server_not_configured' });
      if (loginRateLimited(req)) return json(res, 429, { error: 'too_many_attempts' });
      let body;
      try { body = await readBody(req); } catch { return json(res, 400, { error: 'bad_json' }); }
      if (!checkAdminPassword(body.password)) return json(res, 401, { error: 'invalid_credentials' });
      loginSucceeded(req);
      const { token, expiresAt } = mintAdminSession();
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Set-Cookie': sessionCookieHeader(req, token) });
      return res.end(JSON.stringify({ ok: true, expiresAt }));
    }
    if (req.method === 'POST' && urlPath === '/api/logout') {
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Set-Cookie': clearCookieHeader(req) });
      return res.end(JSON.stringify({ ok: true }));
    }

    // GET /api/token — mint session token HANYA untuk admin yang sudah login
    if (req.method === 'GET' && urlPath === '/api/token') {
      const origin = req.headers.origin;
      if (origin) {
        try {
          const originUrl = new URL(origin);
          const requestUrl = new URL(`http://${req.headers.host}`);
          const loopback = new Set(['localhost', '127.0.0.1', '[::1]']);
          const sameLoopback = loopback.has(originUrl.hostname) && loopback.has(requestUrl.hostname)
            && originUrl.port === requestUrl.port;
          if (originUrl.host !== requestUrl.host && !sameLoopback) {
            return json(res, 403, { error: 'origin_not_allowed' });
          }
        } catch {
          return json(res, 403, { error: 'origin_not_allowed' });
        }
      }
      if (!adminKey) return json(res, 503, { error: 'server_not_configured' });
      if (!checkSessionCookie(req).ok) return json(res, 401, { error: 'unauthorized' });
      const { token, expiresAt } = mintSessionToken(adminKey);
      // Geser sesi maju sampai Keluar/logout (parity api/token.js).
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Set-Cookie': sessionCookieHeader(req, token) });
      res.end(JSON.stringify({ token, expiresIn: Math.round((expiresAt - Date.now()) / 1000), expiresAt }));
      return;
    }

    // GET/POST /api/cloudinary-sign — status + tanda tangan upload
    // Cloudinary (dev local; SATU SUMBER logika dgn api/cloudinary-sign.js
    // via api/_cloudinary-core.js, ter-gate sesi admin, secret server saja)
    if (urlPath === '/api/cloudinary-sign') {
      if (req.method !== 'GET' && req.method !== 'POST') return json(res, 405, { error: 'method_not_allowed' });
      if (!originAllowed(req)) return json(res, 403, { error: 'origin_not_allowed' });
      const gate = checkAdminGate(req);
      if (!gate.ok) return json(res, gate.code, { error: gate.error });
      if (req.method === 'GET') return json(res, 200, cloudinaryStatus());
      let body;
      try { body = await readBody(req); } catch { return json(res, 400, { error: 'bad_json' }); }
      const minted = mintCloudinarySignature({
        folder: body?.folder, purpose: body?.purpose,
        public_id: body?.public_id, context: body?.context,
        overwrite: body?.overwrite, invalidate: body?.invalidate,
      });
      if (!minted.ok) return json(res, minted.code, { error: minted.error });
      return json(res, 200, {
        cloudName: minted.cloudName, apiKey: minted.apiKey,
        uploadPreset: minted.uploadPreset, timestamp: minted.timestamp,
        folder: minted.folder,
        ...(minted.public_id ? { public_id: minted.public_id } : {}),
        ...(minted.context ? { context: minted.context } : {}),
        ...(minted.overwrite ? { overwrite: true } : {}),
        ...(minted.invalidate ? { invalidate: true } : {}),
        signature: minted.signature,
      });
    }

    if (urlPath === '/api/rest') return await proxy(req, res);

    // POST /api/ai-asisten — endpoint publik widget mitra (dev local;
    // SATU SUMBER logika dgn api/ai-asisten.js: CORS mitra, rate limit,
    // pertanyaan maks 1000 karakter, otak settings server-side).
    if (urlPath === '/api/ai-asisten') {
      let body = {};
      if (req.method === 'POST') {
        try { body = await readBody(req); } catch { body = '__bad_json__'; }
      }
      const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
      const out = await handleAiAsisten({ method: req.method, origin: req.headers.origin, ip, body });
      res.writeHead(out.status, { 'Content-Type': 'application/json', ...out.headers });
      return res.end(out.json === null ? '' : JSON.stringify(out.json));
    }

    // POST /api/ai-test — uji koneksi provider AI (dev local; logika sama
    // handleAiTest: multi key, rotasi saat flag, key tersimpan terikat alamat)
    if (req.method === 'POST' && urlPath === '/api/ai-test') {
      const gate = checkAdminGate(req);
      if (!gate.ok) return json(res, gate.code, { error: gate.error });
      let body;
      try { body = await readBody(req); } catch { return json(res, 400, { error: 'bad_json' }); }
      const base = String(process.env.SUPABASE_URL || '').replace(/\/$/, '');
      const out = await handleAiTest(body || {}, base, process.env.SUPABASE_SERVICE_ROLE_KEY || '');
      return json(res, out.status, out.json);
    }

    // POST /api/social-fb — executor posting Facebook (dev local; SATU SUMBER
    // logika dgn api/social-fb.js via api/_social-fb-core.js)
    if (req.method === 'POST' && urlPath === '/api/social-fb') {
      const gate = checkAdminGate(req);
      if (!gate.ok) return json(res, gate.code, { error: gate.error });
      let body;
      try { body = await readBody(req); } catch { return json(res, 400, { error: 'bad_json' }); }
      const core = makeSocialFbCore({
        supabaseUrl: process.env.SUPABASE_URL,
        serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
      });
      const out = await core.handle(body || {});
      return json(res, out.status, out.json);
    }

    // GET/POST /api/social-oauth — OAuth Meta (Facebook Login for Business →
    // Page + Instagram Business, dan Threads API) (dev local; SATU SUMBER
    // logika dgn api/social-oauth.js via api/_social-oauth-core.js)
    if (urlPath === '/api/social-oauth') {
      const devPort = Number(process.argv[2]) || 8082;
      const core = makeSocialOauthCore({
        supabaseUrl: process.env.SUPABASE_URL,
        serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
        appId: process.env.FB_APP_ID,
        appSecret: process.env.FB_APP_SECRET,
        publicUrl: process.env.CONTROL_PUBLIC_URL || `http://localhost:${devPort}`,
      });

      // GET = callback dari Meta (popup). Tidak digate: request-nya datang dari
      // redirect Meta tanpa header kita. Keamanannya dari `state` yang sekali
      // pakai. POST = aksi admin → WAJIB gate.
      if (req.method === 'GET') {
        const q = Object.fromEntries(new URL(req.url, 'http://localhost').searchParams.entries());
        const result = await core.handleCallback({
          code: q.code, state: q.state, error: q.error,
          error_description: q.error_description, errorCode: q.error_code, errorReason: q.error_reason,
        });
        const html = oauthCallbackHtml(result);
        res.writeHead(result.ok ? 200 : 400, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
        return res.end(html);
      }
      if (req.method !== 'POST') return json(res, 405, { error: 'method_not_allowed' });
      const gate = checkAdminGate(req);
      if (!gate.ok) {
        if (gate.error === 'token_expired' || gate.error === 'token_unauthorized') {
          return json(res, 401, { error: gate.error, refresh: true });
        }
        return json(res, gate.code, { error: gate.error });
      }
      let body;
      try { body = await readBody(req); } catch { return json(res, 400, { error: 'bad_json' }); }
      try {
        switch (body?.action) {
          case 'status': return json(res, 200, await core.status());
          case 'start': {
            const platform = body.platform === 'threads' ? 'threads' : 'facebook';
            const out = await core.start(platform);
            return json(res, out.ok ? 200 : 400, out);
          }
          case 'disconnect': {
            const platform = body.platform === 'threads' ? 'threads' : 'facebook';
            return json(res, 200, await core.disconnect(platform));
          }
          case 'refresh-threads': return json(res, 200, await core.refreshThreads());
          default: return json(res, 400, { error: 'invalid_action' });
        }
      } catch (e) {
        return json(res, 500, { error: String(e?.message || e).slice(0, 300) });
      }
    }

    // POST /api/ai-variasi — variasi materi pakai AI (dev local; SATU SUMBER
    // logika dgn api/ai-variasi.js via api/_ai-variasi-core.js)
    if (req.method === 'POST' && urlPath === '/api/ai-variasi') {
      const gate = checkAdminGate(req);
      if (!gate.ok) {
        if (gate.error === 'token_expired' || gate.error === 'token_unauthorized') {
          return json(res, 401, { error: gate.error, refresh: true });
        }
        return json(res, gate.code, { error: gate.error });
      }
      let body;
      try { body = await readBody(req); } catch { return json(res, 400, { error: 'bad_json' }); }
      const core = makeAiVariasiCore({
        supabaseUrl: process.env.SUPABASE_URL,
        serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
      });
      const out = await core.handle(body || {});
      return json(res, out.status, out.json);
    }

    // POST /api/ai-artikel — mesin otak AI artikel (dev local; SATU
    // SUMBER logika dgn api/ai-artikel.js via _ai-artikel-core.js).
    // Gate sesi admin atau x-mesin-key (env MESIN_ARTIKEL_KEY).
    // GET /api/ai-artikel — jalur Vercel Cron run-tahap (parity
    // lokal): wajib secret mesin/cron, tanpa sesi.
    if (req.method === 'GET' && urlPath === '/api/ai-artikel') {
      if (!mesinKeyOk(req) && !cronKeyOk(req)) {
        return json(res, 401, { error: 'unauthorized' });
      }
      const q = new URL(req.url, 'http://localhost').searchParams;
      const core = makeAiArtikelCore({
        supabaseUrl: process.env.SUPABASE_URL,
        serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
      });
      const aksiUpdate = q.get('aksi') === 'update';
      const out = await core.handle({
        action: 'run-tahap',
        jenis: aksiUpdate ? 'update' : '',
        slot: Math.min(4, Math.max(0, Number(q.get('slot')) || 0)),
        peran: aksiUpdate ? 'update'
          : ['pilar', 'cluster'].includes(q.get('peran')) ? q.get('peran') : '',
        source: aksiUpdate ? 'vercel-cron-update' : 'vercel-cron',
      });
      return json(res, out.status, out.json);
    }
    if (req.method === 'POST' && urlPath === '/api/ai-artikel') {
      if (!mesinKeyOk(req)) {
        const gate = checkAdminGate(req);
        if (!gate.ok) {
          if (gate.error === 'token_expired' || gate.error === 'token_unauthorized') {
            return json(res, 401, { error: gate.error, refresh: true });
          }
          return json(res, gate.code, { error: gate.error });
        }
      }
      let body;
      try { body = await readBody(req); } catch { return json(res, 400, { error: 'bad_json' }); }
      if ((mesinKeyOk(req) || cronKeyOk(req)) && body?.action === 'save-config' && !checkAdminGate(req).ok) {
        return json(res, 403, { error: 'admin_only' });
      }
      const core = makeAiArtikelCore({
        supabaseUrl: process.env.SUPABASE_URL,
        serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
      });
      const out = await core.handle(body || {});
      return json(res, out.status, out.json);
    }

    // POST /api/hardware-orders — pesanan toko hardware (parity).
    if (req.method === 'POST' && urlPath === '/api/hardware-orders') {
      let body;
      try { body = await readBody(req); } catch { return json(res, 400, { error: 'bad_json' }); }
      const admin = checkAdminGate(req).ok;
      if (!admin && !(mesinKeyOk(req) && ['create', 'proof'].includes(body?.action))) {
        return json(res, 401, { error: 'unauthorized' });
      }
      const core = makeHardwareOrdersCore({
        supabaseUrl: process.env.SUPABASE_URL,
        serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
      });
      const out = await core.handle(body || {});
      return json(res, out.status, out.json);
    }

    // POST /api/job-applications — penerimaan CV pelamar, admin saja (parity).
    if (req.method === 'POST' && urlPath === '/api/job-applications') {
      const gate = checkAdminGate(req);
      if (!gate.ok) return json(res, gate.code || 401, { error: gate.error || 'unauthorized' });
      let body;
      try { body = await readBody(req); } catch { return json(res, 400, { error: 'bad_json' }); }
      const core = makeJobApplicationsCore({
        supabaseUrl: process.env.SUPABASE_URL,
        serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
      });
      const out = await core.handle(body || {});
      return json(res, out.status, out.json);
    }

    // POST /api/employee-module — modul Pegawai, admin saja (parity).
    if (req.method === 'POST' && urlPath === '/api/employee-module') {
      const gate = checkAdminGate(req);
      if (!gate.ok) return json(res, gate.code || 401, { error: gate.error || 'unauthorized' });
      let body;
      try { body = await readBody(req); } catch { return json(res, 400, { error: 'bad_json' }); }
      const core = makeEmployeeModuleCore({
        supabaseUrl: process.env.SUPABASE_URL,
        serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
      });
      const out = await core.handle(body || {});
      return json(res, out.status, out.json);
    }

    // POST /api/license-orders — verifikasi pesanan lisensi, admin saja (parity).
    if (req.method === 'POST' && urlPath === '/api/license-orders') {
      const gate = checkAdminGate(req);
      if (!gate.ok) return json(res, gate.code || 401, { error: gate.error || 'unauthorized' });
      let body;
      try { body = await readBody(req); } catch { return json(res, 400, { error: 'bad_json' }); }
      const core = makeLicenseOrdersCore({
        supabaseUrl: process.env.SUPABASE_URL,
        serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
      });
      const out = await core.handle(body || {});
      return json(res, out.status, out.json);
    }

    // POST /api/license — generate/verify lisensi (dev local)
    if (req.method === 'POST' && urlPath === '/api/license') {
      const gate = checkAdminGate(req);
      if (!gate.ok) return json(res, gate.code, { error: gate.error });

      let body;
      try { body = await readBody(req); } catch { return json(res, 400, { error: 'bad_json' }); }

      const { action, prefix, deviceCode, expCode, serial, salt } = body || {};
      if (!action) return json(res, 400, { error: 'missing_action' });
      const upPrefix = String(prefix || '').toUpperCase();
      const saltMap = getSaltMap();
      const serverSalt = saltMap[upPrefix] || '';
      const effectiveSalt = serverSalt || (typeof salt === 'string' ? salt : '');

      if (action === 'generate') {
        if (!upPrefix || !deviceCode) return json(res, 400, { error: 'missing_input' });
        if (!effectiveSalt) return json(res, 400, { error: 'no_salt_for_prefix' });
        try {
          const mod = await import('./js/license-core.js');
          const serialOut = await mod.generateSerial(upPrefix, effectiveSalt, deviceCode, expCode ?? '99');
          return res.end(JSON.stringify({ serial: serialOut }));
        } catch (e) {
          return json(res, 500, { error: 'generate_failed', detail: String(e?.message || e) });
        }
      }

      if (action === 'verify') {
        if (!upPrefix || !serial || !deviceCode) return json(res, 400, { error: 'missing_input' });
        if (!effectiveSalt) return json(res, 400, { error: 'no_salt_for_prefix' });
        try {
          const mod = await import('./js/license-core.js');
          const result = await mod.verifySerial(upPrefix, effectiveSalt, serial, deviceCode);
          result.expiryText = mod.formatExpiry(result.expCode, result.valid && !result.expired ? new Date() : null);
          return res.end(JSON.stringify(result));
        } catch (e) {
          return json(res, 500, { error: 'verify_failed', detail: String(e?.message || e) });
        }
      }
      return json(res, 400, { error: 'invalid_action' });
    }

    const filePath = path.resolve(root, '.' + (urlPath === '/' ? '/index.html' : urlPath));
    if (!filePath.startsWith(root + path.sep)) return res.writeHead(403).end('Forbidden');
    fs.readFile(filePath, (err, content) => {
      if (err) return res.writeHead(404).end('Not found');
      const contentType = mimeTypes[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
      res.writeHead(200, { 'Cache-Control': 'no-store', 'Content-Type': contentType });
      res.end(content);
    });
  } catch (error) { json(res, 500, { error: 'local_server_error', detail: error.message }); }
});

const port = Number(process.argv[2]) || 8082;
// Control Center lokal hanya boleh terekspos ke mesin ini.
const host = process.env.CONTROL_HOST || '127.0.0.1';
server.listen(port, host, () => console.log(`Admin local server: http://${host}:${port} (env: ${process.env.SUPABASE_URL ? 'loaded' : 'missing'})`));