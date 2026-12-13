/**
 * Tes audit modul provider API key AI (13 Des 2026).
 * Jalankan: node scripts/test-ai-provider-audit.mjs
 * Tanpa jaringan/produksi: fetch di-mock.
 */
import assert from 'node:assert';
import { validateProviderBaseUrl, scrubSecret, chatOnce, parseUsage, assistantSystemPrompt, askAssistant, providerApiKeys, isProviderKeyFlag } from '../api/_ai-core.js';
import fs from 'node:fs';

// --- validasi baseUrl / SSRF ---
assert.equal(validateProviderBaseUrl('https://openrouter.ai/api/v1/'), 'https://openrouter.ai/api/v1');
assert.equal(validateProviderBaseUrl('https://openrouter.ai/api/v1/chat/completions'), 'https://openrouter.ai/api/v1');
// Gemini: /v1beta native meminta OAuth; Control memakai OpenAI-compatible.
for (const raw of [
  'https://generativelanguage.googleapis.com',
  'https://generativelanguage.googleapis.com/',
  'https://generativelanguage.googleapis.com/v1',
  'https://generativelanguage.googleapis.com/v1beta',
  'https://generativelanguage.googleapis.com/v1beta/',
  'https://generativelanguage.googleapis.com/v1beta/models',
  'https://generativelanguage.googleapis.com/v1beta/openai',
  'https://generativelanguage.googleapis.com/v1beta/openai/',
  'https://generativelanguage.googleapis.com/v1beta/openai/models',
  'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
]) {
  assert.equal(
    validateProviderBaseUrl(raw),
    'https://generativelanguage.googleapis.com/v1beta/openai',
    raw,
  );
}
assert.equal(validateProviderBaseUrl('http://127.0.0.1:11434/v1'), 'http://127.0.0.1:11434/v1'); // provider lokal sah
assert.equal(validateProviderBaseUrl('http://169.254.169.254/latest/meta-data'), null);
assert.equal(validateProviderBaseUrl('http://metadata.google.internal/'), null);
assert.equal(validateProviderBaseUrl('https://user:pass@evil.example/v1'), null);
assert.equal(validateProviderBaseUrl('https://evil.example/v1?x=1'), null);
assert.equal(validateProviderBaseUrl('file:///etc/passwd'), null);
assert.equal(scrubSecret('key sk-rahasia123 ditolak', 'sk-rahasia123'), 'key •••• ditolak');

// --- usage ---
assert.deepEqual(
  parseUsage(JSON.stringify({ usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 } })),
  { promptTokens: 10, completionTokens: 5, totalTokens: 15 },
);

// --- gateway fallback: utama 429 -> cadangan sukses, key tidak bocor di error ---
const providers = [
  { id: 'utama', nama: 'Utama', aktif: true, baseUrl: 'https://utama.example/v1', apiKey: 'sk-utama-123456', models: ['m1'] },
  { id: 'cadangan', nama: 'Cadangan', aktif: true, baseUrl: 'https://cadangan.example/v1', apiKey: 'sk-cadangan-123456', models: ['m2'] },
  { id: 'mati', nama: 'Mati', aktif: false, baseUrl: 'https://mati.example/v1', apiKey: 'sk-mati-123456', models: ['m3'] },
];
const calls = [];
globalThis.fetch = async (url, opts = {}) => {
  calls.push(String(url));
  if (String(url).includes('/rest/v1/settings')) {
    return { ok: true, status: 200, json: async () => [{ value: providers }], text: async () => '' };
  }
  if (String(url).startsWith('https://utama.example')) {
    return { ok: false, status: 429, text: async () => 'rate limit sk-utama-123456' };
  }
  if (String(url).startsWith('https://cadangan.example')) {
    return {
      ok: true, status: 200,
      text: async () => JSON.stringify({
        choices: [{ message: { content: 'halo' } }],
        usage: { prompt_tokens: 3, completion_tokens: 1, total_tokens: 4 },
      }),
    };
  }
  throw new Error('url tak terduga: ' + url);
};
const out = await chatOnce({ supabaseUrl: 'https://db.example', serviceKey: 'svc', prompt: 'hai' });
assert.equal(out.ok, true);
assert.equal(out.provider, 'cadangan');
assert.equal(out.attempts.length, 2);
assert.equal(out.usage.totalTokens, 4);
assert.ok(!calls.some((c) => c.includes('mati.example')), 'provider nonaktif tidak dicoba');


// --- masking + ikatan key tersimpan ada di kedua jalur proxy ---
for (const f of ['api/rest.js', 'server.js']) {
  const src = fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
  assert.ok(src.includes("s.length > 8 ? `••••${s.slice(-4)}` : '••••'"), f + ' masking pendek');
  assert.ok(src.includes('base_url_mismatch'), f + ' key tersimpan terikat baseUrl');
  assert.ok(src.includes("host === 'generativelanguage.googleapis.com'"), f + ' normalisasi Gemini');
  assert.ok(src.includes("u.pathname = '/v1beta/openai'"), f + ' Gemini OpenAI-compatible');
  assert.ok(src.includes('invalid_ai_provider_id'), f + ' id unik');
  assert.ok(src.includes('function storedApiKeys'), f + ' multi api key');
  assert.ok(src.includes('invalid_ai_provider_api_key_id'), f + ' id key unik');
  assert.ok(src.includes('isProviderKeyFlag'), f + ' rotasi saat flag');
  assert.ok(!src.includes('apiKeyConfigured:'), f + ' tidak menyimpan penanda masking');
}
// --- asisten AI: fakta skema berlaku + jawaban lewat gateway fallback ---
const sys = assistantSystemPrompt('Sapa dengan hangat.');
assert.ok(sys.includes('Bronze 1–10 item fee 8%') && sys.includes('Gold 51+ item fee 15%'));
assert.ok(sys.includes('cap Rp300.000 per item') && sys.includes('diskon 5% pembelian pertama'));
assert.ok(sys.includes('Sapa dengan hangat.'));
assert.equal((await askAssistant({ supabaseUrl: 'https://db.example', serviceKey: 'svc', question: '  ' })).ok, false);
const ans = await askAssistant({ supabaseUrl: 'https://db.example', serviceKey: 'svc', question: 'Tier & fee gimana?' });
assert.equal(ans.ok, true);
assert.equal(ans.answer, 'halo');
assert.equal(ans.provider, 'cadangan');
// aiChat ada di kedua jalur proxy (produksi + dev), gate sesi admin sama.
for (const f of ['api/rest.js', 'server.js']) {
  const src = fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
  assert.ok(src.includes('body.aiChat === true'), f + ' aiChat');
  assert.ok(src.includes('askAssistant'), f + ' askAssistant');
}
// --- endpoint publik /api/ai-asisten: CORS mitra, batas, rate limit ---
const { handleAiAsisten, aiAsistenOriginAllowed, resetAiAsistenRateLimit } =
  await import('../api/ai-asisten.js');
const pubEnv = { SUPABASE_URL: 'https://db.example', SUPABASE_SERVICE_ROLE_KEY: 'svc' };
assert.equal(aiAsistenOriginAllowed('https://mitra.kasirsolo.com', pubEnv), true);
assert.equal(aiAsistenOriginAllowed('https://evil.example', pubEnv), false);
assert.equal(aiAsistenOriginAllowed(undefined, pubEnv), false);
resetAiAsistenRateLimit();
const preflight = await handleAiAsisten({ method: 'OPTIONS', origin: 'https://mitra.kasirsolo.com', ip: '1.2.3.4', body: {}, env: pubEnv });
assert.equal(preflight.status, 204);
assert.equal(preflight.headers['Access-Control-Allow-Origin'], 'https://mitra.kasirsolo.com');
const foreign = await handleAiAsisten({ method: 'POST', origin: 'https://evil.example', ip: '1.2.3.4', body: { question: 'hai' }, env: pubEnv });
assert.equal(foreign.status, 403);
const tooLong = await handleAiAsisten({ method: 'POST', origin: 'https://mitra.kasirsolo.com', ip: '1.2.3.4', body: { question: 'x'.repeat(1001) }, env: pubEnv });
assert.equal(tooLong.status, 400);
assert.equal(tooLong.json.error, 'question_too_long');
const pub = await handleAiAsisten({ method: 'POST', origin: 'https://mitra.kasirsolo.com', ip: '1.2.3.4', body: { question: 'Tier & fee gimana?', context: 'Halaman mitra' }, env: pubEnv });
assert.equal(pub.status, 200);
assert.deepEqual(pub.json, { ok: true, answer: 'halo' }); // provider/model/key tidak bocor
resetAiAsistenRateLimit();
let lastRate = null;
for (let i = 0; i < 21; i++) {
  lastRate = await handleAiAsisten({ method: 'POST', origin: 'https://mitra.kasirsolo.com', ip: '5.6.7.8', body: { question: 'hai' }, env: pubEnv });
}
assert.equal(lastRate.status, 429);
assert.ok(Number(lastRate.headers['Retry-After']) > 0);
resetAiAsistenRateLimit();
// server dev lokal memakai logika endpoint yang sama
assert.ok(fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8').includes("urlPath === '/api/ai-asisten'"));
// --- multi API key: flag key pertama -> rotasi key kedua provider sama ---
assert.equal(providerApiKeys({ apiKey: 'sk-legacy-123456' }).length, 1);
assert.equal(providerApiKeys({ apiKey: 'sk-a-123456', apiKeys: [{ id: 'a', key: 'sk-a-123456' }, { id: 'b', key: 'sk-b-123456' }] }).length, 2);
assert.equal(isProviderKeyFlag(429, 'rate limit'), true);
assert.equal(isProviderKeyFlag(400, 'model not found'), false);
const multiProviders = [{
  id: 'multi', nama: 'Multi', aktif: true, baseUrl: 'https://multi.example/v1', models: ['m1'],
  apiKeys: [
    { id: 'key-1', key: 'sk-flag-123456', aktif: true },
    { id: 'key-2', key: 'sk-sehat-123456', aktif: true },
  ],
}];
const multiCalls = [];
const multiPatches = [];
globalThis.fetch = async (url, opts = {}) => {
  const u = String(url);
  if (u.includes('/rest/v1/settings')) {
    if ((opts.method || 'GET') === 'PATCH') {
      multiPatches.push(JSON.parse(opts.body));
      return { ok: true, status: 204, json: async () => [], text: async () => '' };
    }
    return { ok: true, status: 200, json: async () => [{ value: multiProviders, updated_at: '2026-12-13T00:00:00Z' }], text: async () => '' };
  }
  multiCalls.push(opts.headers.Authorization);
  if (String(opts.headers.Authorization).includes('sk-flag')) {
    return { ok: false, status: 429, headers: { get: () => '60' }, text: async () => 'quota sk-flag-123456' };
  }
  return { ok: true, status: 200, headers: { get: () => null }, text: async () => JSON.stringify({ choices: [{ message: { content: 'rotasi oke' } }] }) };
};
const rotated = await chatOnce({ supabaseUrl: 'https://db.example', serviceKey: 'svc', prompt: 'hai' });
assert.equal(rotated.ok, true);
assert.equal(rotated.text, 'rotasi oke');
assert.equal(rotated.keyId, 'key-2');
assert.equal(rotated.attempts.length, 2);
assert.equal(rotated.attempts[0].flagged, true);
assert.ok(!JSON.stringify(rotated).includes('sk-flag-123456'), 'key flag tidak bocor');
assert.ok(multiPatches[0]?.value?.[0]?.apiKeys?.[0]?.flaggedUntil, 'cooldown key dipersist');
assert.equal(multiPatches[0].value[0].apiKeys[0].flagReason, 'rate_limit');
console.log('ai-provider-audit: semua lolos');
