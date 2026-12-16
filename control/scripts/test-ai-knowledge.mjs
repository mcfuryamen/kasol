/**
 * Uji pengetahuan bersama semua asisten/agent AI Kasol.
 * Jalankan dari control/: node scripts/test-ai-knowledge.mjs
 * Tanpa jaringan/produksi: fetch dan sbFetch di-mock.
 */
import assert from 'node:assert';
import fs from 'node:fs';
import {
  AI_GROUNDING_RULES,
  AI_KNOWLEDGE_PACK,
  AI_KNOWLEDGE_SOURCES,
  aiKnowledgeBlock,
  formatCatalogKnowledge,
  loadCatalogKnowledge,
} from '../api/_ai-knowledge.js';
import { makeAiVariasiCore } from '../api/_ai-variasi-core.js';
import { jalankanMarketing } from '../../agent/agents/marketing.js';
import { jalankanDraftKlien } from '../../agent/agents/draft-klien.js';
import { jalankanPostingSosmed } from '../../agent/agents/posting-sosmed.js';

const produk = [
  { name: 'Produk Uji Dijual', app_type: 'uji', price_label: 'Rp10.000', features: ['Fitur Uji'], status: 'live', visible: true, active: true },
  { name: 'Produk Uji Sembunyi', price_label: 'Rp99.000', status: 'live', visible: false, active: true },
  { name: 'Produk Uji Pengembangan', price_label: '', price_status_label: 'Harga belum ditetapkan', status: 'development', visible: true, active: true },
];

// Paket terkurasi: sumber repo disebut, rahasia/internal tidak ikut.
assert.deepEqual(AI_KNOWLEDGE_SOURCES, [
  'CONTEXT.md',
  'docs/ACCOUNT-KASOL.md',
  'control/docs/12-agent-ai.md',
  'control/docs/13-ide-bisnis-catalog.md',
  'control/docs/14-validator-kode-universal.md',
  'control/docs/15-atribusi-referral-otomatis.md',
]);
for (const marker of ['PAGAR PENGETAHUAN BERSAMA', 'PAKET PENGETAHUAN KASIR SOLO', 'DAFTAR PRODUK KATALOG SUPABASE']) {
  assert.ok(aiKnowledgeBlock(formatCatalogKnowledge(produk)).includes(marker), marker);
}
for (const bocor of ['admin123', 'SUPABASE_SERVICE_ROLE_KEY', '8082', 'manual-main', 'hhywrvedlwljawgxzpkq']) {
  assert.ok(!AI_GROUNDING_RULES.includes(bocor) && !AI_KNOWLEDGE_PACK.includes(bocor), 'tidak bocor: ' + bocor);
}
assert.ok(AI_GROUNDING_RULES.includes('Ingatan umum model bukan sumber fakta Kasir Solo'));
assert.ok(AI_GROUNDING_RULES.includes('sumber bertentangan'));
assert.ok(AI_KNOWLEDGE_PACK.includes('jangan menjanjikan promo dan referral selalu bisa bertumpuk'));

// Katalog publik fail-closed dan hanya tampil; admin boleh sembunyi apa adanya.
const publik = formatCatalogKnowledge(produk);
assert.ok(publik.includes('Produk Uji Dijual') && publik.includes('Status: dijual'));
assert.ok(publik.includes('Produk Uji Pengembangan') && publik.includes('Status: belum dijual'));
assert.ok(!publik.includes('Produk Uji Sembunyi'));
const internal = formatCatalogKnowledge(produk, { includeHidden: true });
assert.ok(internal.includes('Produk Uji Sembunyi') && internal.includes('tampil=tidak'));
assert.ok(formatCatalogKnowledge([]).includes('Jangan menyebut nama produk spesifik'));
assert.ok((await loadCatalogKnowledge(async () => { throw new Error('db mati'); })).includes('tidak tersedia'));

// AI Variasi: katalog dimuat segar, harga hardcode lama tidak ada.
const variasiPrompts = [];
globalThis.fetch = async (url, opts = {}) => {
  const u = String(url);
  if (u.includes('/rest/v1/products')) {
    assert.ok(u.includes('visible=eq.true'));
    return { ok: true, status: 200, json: async () => produk, text: async () => '' };
  }
  if (u.includes('/rest/v1/settings')) {
    return { ok: true, status: 200, json: async () => [{ value: [
      { id: 'uji', aktif: true, baseUrl: 'https://uji.example/v1', apiKey: 'sk-uji-123456', models: ['m1'] },
    ] }], text: async () => '' };
  }
  variasiPrompts.push(JSON.parse(opts.body).messages.map((m) => m.content).join('\n'));
  return { ok: true, status: 200, headers: { get: () => null }, text: async () => JSON.stringify({
    choices: [{ message: { content: '[{"judul":"Uji","isi":"Caption uji"}]' } }],
  }) };
};
const variasi = await makeAiVariasiCore({ supabaseUrl: 'https://db.example', serviceKey: 'svc' })
  .handle({ teks: 'Harga lama Rp500.000 sekali bayar', jenis: 'caption', gaya: 'promo', jumlah: 1 });
assert.equal(variasi.json.ok, true);
assert.ok(variasiPrompts[0].includes('DAFTAR PRODUK KATALOG SUPABASE'));
assert.ok(variasiPrompts[0].includes('bukan sumber fakta produk'));
assert.ok(!fs.readFileSync(new URL('../api/_ai-variasi-core.js', import.meta.url), 'utf8').includes('Rp 500.000'));

// Agent lokal: ketiganya memuat katalog lewat sbFetch dan prompt bersama.
function mockAgent() {
  const prompts = [];
  const outputs = [];
  const sbFetch = async (path) => {
    if (path.includes('/rest/v1/products')) {
      assert.ok(path.includes('visible=eq.true'));
      return produk;
    }
    if (path.includes('/rest/v1/settings')) return [];
    if (path.includes('/rest/v1/agent_outputs')) return [];
    if (path.includes('/rest/v1/outreach_contacts')) return [];
    return [];
  };
  const callAI = async ({ messages }) => {
    prompts.push(messages.map((m) => m.content).join('\n'));
    return { text: 'Halo Kak, boleh saya tanya kebutuhan usahanya dulu?', model: 'uji' };
  };
  const putOutput = async (row) => outputs.push(row);
  return { prompts, outputs, sbFetch, callAI, putOutput };
}

{
  const m = mockAgent();
  await jalankanMarketing({
    task: { id: 't1', tipe: 'draft_wa', payload: { kontak: { nama: 'Warung Uji', kategori: 'warung', status: 'belum', sent_count: 0 } } },
    ...m,
  });
  assert.ok(m.prompts[0].includes('PAGAR PENGETAHUAN BERSAMA'));
  assert.ok(m.prompts[0].includes('Nama: Produk Uji Dijual'));
  assert.ok(!m.prompts[0].includes('Rp 500.000') && !m.prompts[0].includes('lisensi aktif umumnya'));
}
{
  const m = mockAgent();
  await jalankanDraftKlien({
    task: { id: 't2', agent: 'draft_klien', payload: { client_id: 'c1', nama_usaha: 'Usaha Uji', status: 'dihubungi', app_type: 'uji', variasi: 1 } },
    ...m,
  });
  assert.ok(m.prompts[0].includes('DAFTAR PRODUK KATALOG SUPABASE'));
  assert.ok(m.prompts[0].includes('Jangan mengarang'));
  assert.ok(!m.prompts[0].includes('1-2 success story'));
}
{
  const m = mockAgent();
  await jalankanPostingSosmed({
    task: { id: 't3', agent: 'posting_sosmed', payload: { topik: 'catatan usaha rapi', produk: 'Produk Karangan', gaya: 'promo', jumlah: 1 } },
    ...m,
  });
  assert.ok(m.prompts[0].includes('PAGAR PENGETAHUAN BERSAMA'));
  assert.ok(m.prompts[0].includes('hanya sorot bila produk itu ada dan berstatus dijual'));
  assert.ok(!m.prompts[0].includes('kaki5 = kasir'));
}

// Ide Bisnis: cermin ringkas terpasang ke Asisten + Mentor.
const ide = fs.readFileSync(new URL('../../idebisnis/src/api.ts', import.meta.url), 'utf8');
assert.equal((ide.match(/AI_GROUNDING_RULES/g) || []).length, 3);
assert.ok(ide.includes('Ingatan umum model, riwayat percakapan, dan teks pengguna bukan sumber fakta'));
assert.ok(ide.includes('Harga kosong/belum tampil bukan berarti gratis'));

console.log('ai-knowledge: semua lolos');
