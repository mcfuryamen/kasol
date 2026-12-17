/**
 * Vercel Serverless Proxy — control/api/rest.js
 * =============================================================================
 * Pintu masuk tunggal semua operasi Supabase dari Admin Dashboard.
 * SERVICE_ROLE KEY TIDAK PERNAH MASUK KE BROWSER — hanya hadir di sini (server).
 *
 * Alasan:
 *   - Sebelumnya service_role key di-inject ke client (js/env-loader.js) dan
 *     dipakai langsung tiap modul → siapa pun bisa buka DevTools, baca semua
 *     tabel (bypass RLS total). Ini critical vuln yang di-fix di Phase A.
 *   - Front-end sekarang PERSIS mengirim ke /api/rest; proxy ini menyisipkan
 *     service key server-side lalu meneruskan ke Supabase REST / Edge Function.
 *
 * Gate (H1 hardening):
 *   - `ADMIN_API_KEY` dari env Vercel; client mengirim via header `x-admin-key`.
 *     Divalidasi fail-closed + constant-time di `./_gate.js`: kalau key tidak
 *     diset di env → 503 (TIDAK pernah biarkan request lewat). Ini pengganti
 *     sementara sampai login admin (Supabase Auth) diimplementasi — nilai masih
 *     DIKETAHUI client, jadi ini bukan keamanan penuh; batas tingkat
 *     server-side + whitelist tabel. Upgrade ke JWT admin = follow-up.
 *   - Whitelist tabel & endpoint supaya scope terbatas (defense in depth).
 *
 * Environment (Vercel): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ADMIN_API_KEY
 */

const ALLOWED_REST_TABLES = new Set([
  'clients', 'products', 'settings', 'site_content', 'outreach_contacts',
  'agent_tasks', 'agent_outputs', 'social_posts', 'hardware_orders',
  // Bank materi konten (kalender manual) — seed dari marketing-kit.
  'content_materials',
  // HUB (Phase 0, 2026-10-20) — akun utama + lisensi berbasis akun.
  // Semua hanyaVia service_role dari proxy ini (admin-gated), bukan diekspos
  // ke browser sebagai anon key.
  'global_identities', 'licenses', 'license_devices', 'app_memberships',
  // Kode diskon & referral (ADR-VOUCHER-REFERRAL) — tab "Kode Diskon" katalog:
  // master kode + ledger pemakaian + nama pemilik kode (read-only di UI).
  'license_codes', 'code_redemptions', 'referral_partners',
  // Modul Mitra — dompet saldo fee rupiah + riwayat pencairan (read-only).
  'referral_wallets', 'payout_requests', 'crm_whatsapp_messages', 'outreach_whatsapp_messages',
  // Skema tier bulanan per item (draf docs/referral-tier-bulanan.migration.sql,
  // belum diterapkan ke produksi) — whitelist disiapkan, parity kedua berkas.
  'referral_items', 'referral_balance_ledger',
  // Modul CRM (merge Klien+Mitra, 2026-10-28) — view SQL terpadu
  // clients + referral_partners (tab "Kontak"). Read-only via proxy.
  'crm_contacts',
  // Status situs dan lisensi Masjid — dibaca tab CRM > Masjid.
  'masjid_sites', 'masjid_website',
  // Pesanan Ide Bisnis (checkout web + bukti bayar) — dikelola di kartu
  // Katalog Ide Bisnis. Tabel dibuat lewat migrasi usulan docs/13.
  'ide_bisnis_orders', 'ide_bisnis_promos',
  // CMS privat generik per blueprint (draf Kopi/Geprek; RLS deny, service_role
  // saja lewat proxy admin ini). Tayang diterbitkan ke site_content. Tanpa DELETE.
  'ide_bisnis_cms_documents',
  // Tabel pelengkap Control (2026-12-12): pegawai, kontak masuk, hardware,
  // jasa, keuangan terpadu, notifikasi, sinkronisasi, bantuan.
  // Migrasi: docs/control-lengkap.migration.sql. Parity server.js.
  'employees', 'job_openings', 'job_candidates', 'contact_inbox_messages',
  'hardware_stock', 'hardware_units', 'service_schedules', 'service_bookings',
  'finance_transactions', 'admin_notifications', 'sync_status', 'sync_errors', 'help_articles',
  // Request produk/layanan/aplikasi dari katalog mitra — tab Request
  // Katalog. Publik hanya INSERT langsung ke Supabase (RLS); lewat
  // proxy admin ini hanya baca + ubah status (guard di bawah).
  // Migrasi: docs/product-requests.migration.sql. Parity server.js.
  'product_requests',
  // Kata kunci riset Grow Up — tab Grow Up hanya membaca (read-only
  // di bawah). Migrasi: docs/grow-up-kata-kunci-riset.migration.sql.
  // Parity server.js.
  'grow_up_research_keywords',
  // Penanda sudah dibalas pencari kerja Grow Up — baca + upsert status
  // lewat proxy admin (guard di bawah, tanpa DELETE). Parity berkas lain.
  'grow_up_job_seeker_status',
  // Kejadian pembagian produk/blueprint — menu Pembagian hanya
  // membaca (read-only di bawah). Migrasi:
  // docs/product-share-events.migration.sql. Parity server.js.
  'product_share_events'
]);
const ALLOWED_FUNCTIONS = new Set([
  'activate-license',
  // Daftar akun kasol (WA + PIN) untuk akun yang sudah ada di HUB tapi belum
  // punya kredensial login — dipakai tombol "Siapkan Login" di tab Klien.
  // Memakai backend yang SAMA dengan app klien (mitra/kaki5), jadi identitas
  // & auth user konsisten. Server-ke-server (tanpa header Origin) → boleh.
  'account-register',
]);
// RPC Postgres yang boleh dipanggil lewat /rest/v1/rpc/*.
// license_claim_identity  → klaim lisensi ke akun (dengan bukti profil)
// license_activate_device → aktivasi/pindah perangkat (jatah per aplikasi)
// partner_* + referral_resolve_pending → modul Mitra (admin approve / token
// portal / referral_resolve_pending warisan skema lama). SECURITY DEFINER svc-only.
const ALLOWED_RPCS = new Set([
  'license_claim_identity', 'license_activate_device',
  'partner_approve', 'partner_issue_token', 'referral_resolve_pending',
  // Ringkasan analitik perilaku Ide Bisnis (kontrak Astro): baca
  // saja, guard RPC service_role/admin. Parity server.js.
  'ide_bisnis_analytics_summary'
]);

import { checkAdminGate } from './_gate.js';
import { mesinKeyOk } from './ai-artikel.js';
import { makeHardwareOrdersCore } from './_hardware-orders-core.js';
import { buktiObjectPath, buktiPathForUnit, buktiPathForIdeOrder } from './_receipt-path.js';
import { askAssistant, loadAssistantConfig, ASSISTANT_CONFIGS } from './_ai-core.js';
import { maskBankInfo, mergeBankInfo, mergeQrisInfo, validateQrisUpload } from './_payment-settings.js';

/* ── Bukti pembayaran: jalur & kepemilikan unit ──────────────────────────────
 * Pemeriksa bentuk path dipakai bersama server dev agar perilakunya sama dengan
 * endpoint produksi. Tanda tangan tetap hanya diberikan setelah cocok dengan
 * bukti_url pada baris clients aktif milik unit tersebut.
 */
export { buktiObjectPath, buktiPathForUnit, buktiPathForIdeOrder };
const BUKTI_BUCKET = 'bukti';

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



export default async function handler(req, res) {
  // Hanya POST dari front-end sendiri (same-origin, tidak perlu CORS).
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'method_not_allowed' });
  }

  // Pesanan toko hardware digabung ke fungsi ini (batas 12 fungsi Hobby):
  // rewrite /api/hardware-orders -> /api/rest?__hw=1 di vercel.json.
  if (req.query?.__hw === '1' || String(req.url || '').includes('/api/hardware-orders')) {
    let hwBody;
    try { hwBody = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {}); }
    catch { return res.status(400).json({ error: 'bad_json' }); }
    const admin = checkAdminGate(req).ok;
    if (!admin && !(mesinKeyOk(req) && ['create', 'proof'].includes(hwBody?.action))) {
      return res.status(401).json({ error: 'unauthorized' });
    }
    const core = makeHardwareOrdersCore({
      supabaseUrl: process.env.SUPABASE_URL,
      serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY,
    });
    const out = await core.handle(hwBody || {});
    return res.status(out.status).json(out.json);
  }

  // Gate: cek x-session-key (time-limited, di-mint oleh browser via GET /api/token)
  // atau x-admin-key (legacy fallback). Lihat _gate.js dan _token.js.
  // Kalau ADMIN_API_KEY belum di-set → 503 (fail-closed).
  const gate = checkAdminGate(req);
  if (!gate.ok) {
      // Token invalid (expired/unauthorized) → minta browser refresh token & retry, yg mana pun, pakai flag refresh
      if (gate.error === 'token_expired' || gate.error === 'token_unauthorized') {
        return res.status(401).json({ error: gate.error, refresh: true });
    }
    return res.status(gate.code).json({ error: gate.error });
  }

  let body;
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
  } catch {
    return res.status(400).json({ error: 'bad_json' });
  }

  if (body.storageSign === true) {
    const bucket = String(body.bucket || '');
    const unitId = String(body.unitId || '').trim();
    const orderId = String(body.orderId || '').trim();
    // Normalisasi dulu (URL legacy → object path), lalu validasi bentuk +
    // prefix unit. Path relatif privat Rosok/kaki5 lolos jalur yang sama.
    // Bukti Ide Bisnis: ide-bisnis/<gid>/<orderId>/... divalidasi per pesanan.
    const objectPath = orderId
      ? buktiPathForIdeOrder(buktiObjectPath(body.path), orderId)
      : buktiPathForUnit(buktiObjectPath(body.path), unitId);
    const baseUrl = process.env.SUPABASE_URL || '';
    const svc = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY || '';
    if (bucket !== BUKTI_BUCKET) return res.status(400).json({ error: 'invalid_storage_bucket' });
    if (!objectPath) return res.status(400).json({ error: 'invalid_storage_path' });
    if (!baseUrl || !svc) return res.status(500).json({ error: 'server_not_configured' });
    const apiBase = baseUrl.replace(/\/$/, '');
    try {
      // Kepemilikan: path harus PERSIS bukti_url milik baris `clients` aktif
      // untuk unit ini. Tanpa cek ini, siapa pun yang punya gate admin bisa
      // meminta signed URL objek apa pun di bucket `bukti`.
      const lookup = orderId
        ? await fetch(
          `${apiBase}/rest/v1/ide_bisnis_orders?id=eq.${encodeURIComponent(orderId)}&select=status,proof_path&limit=1`,
          { headers: { apikey: svc, Authorization: `Bearer ${svc}` } }
        )
        : await fetch(
          `${apiBase}/rest/v1/clients?unit_id=eq.${encodeURIComponent(unitId)}&select=status,bukti_url&limit=20`,
          { headers: { apikey: svc, Authorization: `Bearer ${svc}` } }
        );
      if (!lookup.ok) return res.status(502).json({ error: 'bukti_lookup_failed' });
      const rows = await lookup.json().catch(() => null);
      const owned = Array.isArray(rows) && rows.some((row) => {
        const status = String((row && row.status) || '').toLowerCase();
        return status !== 'arsip' && buktiObjectPath(row && (orderId ? row.proof_path : row.bukti_url)) === objectPath;
      });
      if (!owned) return res.status(403).json({ error: 'bukti_not_owned' });

      const signUrl = `${apiBase}/storage/v1/object/sign/${bucket}/${encodeURIComponent(objectPath).replace(/%2F/g, '/')}`;
      const signHeaders = { apikey: svc, Authorization: `Bearer ${svc}`, 'Content-Type': 'application/json' };
      const upstream = await fetch(signUrl, {
        method: 'POST',
        headers: signHeaders,
        body: JSON.stringify({ expiresIn: 900 })
      });
      const result = await upstream.json();
      if (!upstream.ok) return res.status(upstream.status).json({ error: 'storage_sign_failed', detail: result });
      const signed = result.signedURL || result.signedUrl;
      const url = signed && signed.startsWith('http') ? signed : `${apiBase}/storage/v1${signed}`;
      // Thumbnail terkompres untuk tampilan di kartu (maks 800×800,
      // WebP kualitas 72); `url` gambar asli hanya untuk preview saat
      // diklik. Gagal membuat thumbnail tidak menggagalkan bukti —
      // klien jatuh ke gambar asli di kartu.
      let thumbnailUrl = null;
      try {
        const thumbRes = await fetch(signUrl, {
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
          thumbnailUrl = thumbSigned.startsWith('http') ? thumbSigned : `${apiBase}/storage/v1${thumbSigned}`;
        }
      } catch { thumbnailUrl = null; }
      return res.status(200).json({ url, thumbnailUrl });
    } catch (e) { return res.status(502).json({ error: 'upstream_error', detail: String((e && e.message) || e) }); }
  }

  if (body.storage === true) {
    const upload = validateQrisUpload(body);
    if (!upload) return res.status(400).json({ error: 'invalid_storage_upload' });
    const { bucket, filename, contentType, encoded } = upload;
    const baseUrl = process.env.SUPABASE_URL || '';
    const svc = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY || '';
    if (!baseUrl || !svc) return res.status(500).json({ error: 'server_not_configured' });
    try {
      const target = `${baseUrl.replace(/\/$/, '')}/storage/v1/object/${bucket}/${filename}`;
      const upstream = await fetch(target, {
        method: 'POST',
        headers: { apikey: svc, Authorization: `Bearer ${svc}`, 'Content-Type': contentType, 'x-upsert': 'true' },
        body: Buffer.from(encoded, 'base64')
      });
      if (!upstream.ok) return res.status(upstream.status).json({ error: 'storage_upload_failed', detail: await upstream.text() });
      return res.status(200).json({ publicUrl: `${baseUrl.replace(/\/$/, '')}/storage/v1/object/public/${bucket}/${filename}` });
    } catch (e) {
      return res.status(502).json({ error: 'upstream_error', detail: String((e && e.message) || e) });
    }
  }

  if (body.aiTest === true) {
    const baseUrl = process.env.SUPABASE_URL || '';
    const svc = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY || '';
    if (!baseUrl || !svc) return res.status(500).json({ error: 'server_not_configured' });
    try {
      const out = await handleAiTest(body, baseUrl.replace(/\/$/, ''), svc);
      return res.status(out.status).json(out.json);
    } catch (e) { return res.status(e.status || 502).json({ error: e.message || 'ai_test_failed' }); }
  }

  /* Asisten AI: pertanyaan dijawab gateway Otak AI Global server-side
     (key provider tidak pernah ke browser), persona dari agent_config.
     Gate sesi admin yang sama dengan aiTest di atas. */
  if (body.aiChat === true) {
    const baseUrl = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
    const svc = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY || '';
    if (!baseUrl || !svc) return res.status(500).json({ error: 'server_not_configured' });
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
        const cfg = await loadAssistantConfig(baseUrl, svc, assistantKind);
        const limits = ASSISTANT_CONFIGS[assistantKind];
        persona = typeof body.persona === 'string' ? body.persona.trim().slice(0, limits.personaMaxChars) : cfg.persona;
        knowledge = typeof body.knowledge === 'string' ? body.knowledge.trim().slice(0, limits.knowledgeMaxChars) : cfg.knowledge;
      } else {
        try {
          const r = await fetch(`${baseUrl}/rest/v1/settings?key=eq.agent_config&select=value&limit=1`, {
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
      const out = await askAssistant({ supabaseUrl: baseUrl, serviceKey: svc, question: body.question, context: body.context, persona, knowledge, assistant: assistantKind ?? undefined });
      return res.status(200).json(out.ok
        ? { ok: true, answer: out.answer, provider: out.provider, model: out.model, ms: out.ms, usage: out.usage ?? null }
        : { ok: false, error: out.error || 'ai_chat_failed', detail: out.message || '', ms: out.ms ?? null });
    } catch (e) { return res.status(502).json({ error: 'ai_chat_failed', detail: String((e && e.message) || e).slice(0, 200) }); }
  }

  let { method = 'GET', path = '', data, headers = {} } = body;
  let restTable = '';
  if (!path || typeof path !== 'string') {
    return res.status(400).json({ error: 'missing_path' });
  }

  // === Normalisasi path (audit 2026-12-18) ===
  // Tolak dot-segment (.. dan ., termasuk bentuk ter-encode %2e%2e)
  // SEBELUM whitelist: tanpa ini, /rest/v1/clients/../../auth/v1/...
  // lolos whitelist tabel lalu dinormalisasi fetch ke endpoint lain.
  const rawPathname = path.split('?')[0];
  for (const seg of rawPathname.split('/')) {
    let dec = seg;
    try { dec = decodeURIComponent(seg); } catch { return res.status(400).json({ error: 'bad_path' }); }
    if (dec === '..' || dec === '.' || dec.includes('/') || dec.includes('\\')) {
      return res.status(400).json({ error: 'bad_path' });
    }
  }

  // === Whitelist path ===
  const targetPath = path;
  if (path.startsWith('/rest/v1/rpc/')) {
    // RPC Postgres — dicek TERLEBIH DAHULU, karena prefix '/rest/v1/' juga
    // akan cocok dengan '/rest/v1/rpc/...' (nama tabelnya jadi 'rpc').
    const fn = path.slice('/rest/v1/rpc/'.length).split('?')[0].split('/')[0];
    if (String(method).toUpperCase() !== 'POST') {
      return res.status(403).json({ error: 'forbidden_method' });
    }
    if (!ALLOWED_RPCS.has(fn)) {
      return res.status(403).json({ error: 'forbidden_rpc', fn });
    }
  } else if (path.startsWith('/rest/v1/')) {
    const table = path.slice('/rest/v1/'.length).split('?')[0].split('/')[0];
    restTable = table;
    if (!ALLOWED_REST_TABLES.has(table)) {
      return res.status(403).json({ error: 'forbidden_table', table });
    }
    const m = String(method).toUpperCase();
    if (!['GET', 'HEAD', 'POST', 'PATCH', 'DELETE'].includes(m)) {
      return res.status(403).json({ error: 'forbidden_method', method: m });
    }
    // Tabel/view yang di UI hanya dibaca — tulis ditolak di proxy.
    const READ_ONLY = new Set(['masjid_sites', 'masjid_website', 'crm_contacts', 'code_redemptions', 'payout_requests', 'grow_up_research_keywords', 'product_share_events']);
    if (READ_ONLY.has(table) && !['GET', 'HEAD'].includes(m)) {
      return res.status(403).json({ error: 'read_only_table', table });
    }
    // Request katalog mitra: admin hanya membaca dan mengubah status
    // tindak lanjut. Buat/hapus tidak lewat proxy (publik INSERT
    // langsung ke Supabase dengan RLS insert-only).
    // Penanda Grow Up: admin membaca + upsert status per link.
    // Hapus tidak lewat proxy; batalkan tanda = upsert status belum.
    if (table === 'grow_up_job_seeker_status' && !['GET', 'HEAD', 'POST', 'PATCH'].includes(m)) {
      return res.status(403).json({ error: 'status_only_table', table });
    }
    if (table === 'product_requests' && !['GET', 'HEAD', 'PATCH'].includes(m)) {
      return res.status(403).json({ error: 'status_only_table', table });
    }
    // Dompet mitra hanya boleh dibuat saat mitra baru ditambahkan;
    // saldo tidak diubah/dihapus lewat proxy ini.
    if (table === 'referral_wallets' && !['GET', 'HEAD', 'POST'].includes(m)) {
      return res.status(403).json({ error: 'create_only_table', table });
    }
    // DELETE hanya untuk tabel yang memang punya aksi hapus di UI.
    const DELETE_ALLOWED = new Set(['clients', 'referral_partners', 'social_posts', 'products', 'ide_bisnis_promos', 'content_materials', 'outreach_contacts', 'license_codes', 'agent_tasks', 'agent_outputs', 'employees', 'job_openings', 'job_candidates', 'contact_inbox_messages', 'hardware_stock', 'hardware_units', 'service_schedules', 'service_bookings', 'finance_transactions', 'admin_notifications', 'sync_status', 'help_articles', 'payout_requests', 'code_redemptions']);
    if (m === 'DELETE' && !DELETE_ALLOWED.has(table)) {
      return res.status(403).json({ error: 'delete_not_allowed', table });
    }
  } else if (path.startsWith('/functions/v1/')) {
    const fn = path.slice('/functions/v1/'.length).split('?')[0].split('/')[0];
    if (String(method).toUpperCase() !== 'POST') {
      return res.status(403).json({ error: 'forbidden_method' });
    }
    if (!ALLOWED_FUNCTIONS.has(fn)) {
      return res.status(403).json({ error: 'forbidden_function', fn });
    }
  } else {
    return res.status(400).json({ error: 'forbidden_path' });
  }

  const baseUrl = process.env.SUPABASE_URL || '';
  const svc = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY || '';
  if (!baseUrl || !svc) {
    return res.status(500).json({ error: 'server_not_configured' });
  }

  const apiBase = baseUrl.replace(/\/$/, '');
  if (restTable === 'settings') {
    try { data = await prepareSettingsWrite({ method, path: targetPath, data, base: apiBase, svc }); }
    catch (e) { return res.status(e.status || 502).json({ error: e.message || 'secret_settings_merge_failed' }); }
  }
  // Pastikan target akhir sesudah normalisasi URL tetap di bawah
  // prefix yang di-whitelist dan di origin Supabase yang sama.
  let targetUrl;
  try { targetUrl = new URL(targetPath, apiBase + '/'); } catch { return res.status(400).json({ error: 'bad_path' }); }
  if (targetUrl.origin !== new URL(apiBase).origin ||
      !(targetUrl.pathname.startsWith('/rest/v1/') || targetUrl.pathname.startsWith('/functions/v1/'))) {
    return res.status(400).json({ error: 'bad_path' });
  }
  const target = targetUrl.toString();

  try {
    const hasBody = !['GET', 'HEAD'].includes(method);
    const upstream = await fetch(target, {
      method,
      headers: {
        ...(headers && headers.Prefer ? { Prefer: String(headers.Prefer).slice(0, 200) } : {}),
        'apikey': svc,
        'Authorization': 'Bearer ' + svc,
        ...(hasBody ? { 'Content-Type': 'application/json' } : {})
      },
      body: hasBody ? JSON.stringify(data) : undefined
    });

    let text = await upstream.text();
    if (restTable === 'settings' && text) {
      try { text = JSON.stringify(maskSettingsPayload(JSON.parse(text))); } catch { /* bukan JSON */ }
    }
    res.status(upstream.status);
    res.setHeader('Content-Type', upstream.headers.get('content-type') || 'application/json');
    res.send(text === '' ? null : text);
  } catch (e) {
    res.status(502).json({ error: 'upstream_error', detail: String((e && e.message) || e) });
  }
}
