/**
 * Uji mesin artikel bertahap (run-tahap) dengan mock Supabase +
 * mock provider AI lokal: rantai riset→editorial→qa→cover→tayang dalam
 * 5 invocation terpisah, state nyambung lewat settings.mesin_artikel.jobs,
 * dedupe slot, dan gate cron 401 tanpa secret.
 * Jalankan: node scripts/test-mesin-artikel-tahap.mjs
 */
import http from 'node:http';
import assert from 'node:assert/strict';
import { classifyArtikelAuthor, makeAiArtikelCore, mesinSlotDue, mesinUpdateDue, normalizeMesinArtikelConfig, pilihTargetUpdate, recommendRoleModel } from '../api/_ai-artikel-core.js';
import { imageModelsOf } from '../api/_ai-core.js';

// Registry model gambar terbukti + rekomendasi teks tidak mengambilnya
assert.deepEqual(imageModelsOf({ nama: 'agnes', baseUrl: 'https://apihub.agnes-ai.com/v1', models: ['agnes-3.0-flash'] }), ['agnes-image-2.5-flash']);
assert.deepEqual(imageModelsOf({ nama: 'google', baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai', models: ['models/gemini-2.5-flash-image'] }), ['gemini-2.5-flash-image']);
const rek = recommendRoleModel('editorial', [{ id: 'agnes', nama: 'agnes', aktif: true, punyaKey: true, models: ['agnes-image-2.5-flash', 'agnes-3.0-flash'] }]);
assert.equal(rek.model, 'agnes-3.0-flash', 'model gambar tidak direkomendasikan untuk editorial');

// Jadwal update mingguan Selasa 08.00 WIB: due/dedupe/kuota
const cfgUpdate = normalizeMesinArtikelConfig({
  enabled: true, updateSchedule: { enabled: true, frequency: 'mingguan', dayOfWeek: 2, timeWib: '08:00' },
  jobs: [], runs: [],
});
const selasa0800 = new Date('2026-12-22T01:00:00Z'); // Selasa 08.00 WIB
assert.equal(mesinUpdateDue(cfgUpdate, selasa0800).due, true, 'Selasa 08.00 WIB due');
assert.equal(mesinUpdateDue(cfgUpdate, new Date('2026-12-22T00:59:00Z')).due, false, 'Selasa 07.59 WIB belum');
assert.equal(mesinUpdateDue(cfgUpdate, new Date('2026-12-21T01:00:00Z')).due, false, 'Senin bukan hari update');
const cfgDedupe = normalizeMesinArtikelConfig({
  enabled: true, updateSchedule: { enabled: true, frequency: 'mingguan', dayOfWeek: 2, timeWib: '08:00' },
  jobs: [{ id: 'job-x', jenis: 'update', peran: 'update', slotDate: '2026-12-22', tahap: 'audit', status: 'aktif' }],
  runs: [],
});
assert.equal(mesinUpdateDue(cfgDedupe, selasa0800).due, false, 'dedupe job update hari ini');
const cfgKuota = normalizeMesinArtikelConfig({
  enabled: true, updateSchedule: { enabled: true, frequency: 'mingguan', dayOfWeek: 2, timeWib: '08:00' },
  jobs: [], runs: [{ at: '2026-12-22T02:00:00Z', status: 'ok', role: 'update' }],
});
assert.equal(mesinUpdateDue(cfgKuota, new Date('2026-12-22T03:00:00Z')).due, false, 'kuota 1 update/minggu');
// Target: yang baru disentuh <28 hari dilewati, skor SEO terendah dulu
const target = pilihTargetUpdate([
  { slug: 'baru', title: 'Baru', status: 'published', date: '2026-12-20' },
  { slug: 'lama-a', title: 'Lama A', status: 'published', date: '2025-01-01' },
  { slug: 'lama-b', title: 'Lama B', status: 'published', date: '2024-01-01' },
], { seoAudits: { 'lama-a': { score: 40 }, 'lama-b': { score: 80 } }, jobs: [] }, selasa0800);
assert.equal(target.slug, 'lama-a', 'target skor SEO terendah');

// Aturan penulis: lapangan -> Amin, generik -> tim (deterministik)
assert.equal(classifyArtikelAuthor({ keyword: 'pengalaman pasang kasir di warung klien', sudut: 'lapangan' }).author, 'Amin Maghfuri');
assert.equal(classifyArtikelAuthor({ keyword: 'cerita lapangan instalasi di toko pelanggan' }).sudut, 'lapangan');
const generikQris = classifyArtikelAuthor({ keyword: 'cara daftar qris merchant gratis', brief: 'Panduan pendaftaran QRIS untuk warung.' });
assert.equal(generikQris.sudut, 'generik');
assert.ok(['Editorial Mesin Kasir Solo', 'Tim MKS'].includes(generikQris.author));
assert.equal(classifyArtikelAuthor({ keyword: 'cara daftar qris merchant gratis' }).author,
  classifyArtikelAuthor({ keyword: 'cara daftar qris merchant gratis' }).author, 'penulis tim deterministik');

const blocksId = [
  { type: 'paragraph', text: 'Pembuka masalah kasir warung yang sering selisih.' },
  { type: 'paragraph', text: 'Artikel ini membahas cara membereskannya langkah demi langkah.' },
  { type: 'heading', level: 2, text: 'Kenapa Selisih Sering Tidak Ketahuan' },
  { type: 'paragraph', text: 'Karena catatan manual dan uang tunai tidak pernah dicocokkan.' },
  { type: 'heading', level: 2, text: 'Aturan Dasar yang Wajib Jalan' },
  { type: 'numbered', items: ['Catat semua transaksi', 'Cocokkan uang tiap tutup'] },
  { type: 'heading', level: 2, text: 'SOP Langkah demi Langkah' },
  { type: 'checklist', items: [{ text: 'Buka kasir pagi', checked: false }, { text: 'Tutup dan cocokkan', checked: false }] },
  { type: 'heading', level: 2, text: 'Kesimpulan' },
  { type: 'paragraph', text: 'Mulai minggu ini, cocokkan kas tiap hari. Lihat induknya di [pilar](/artikel/aplikasi-kasir-umkm).' },
];
const blocksEn = blocksId.map((b) => (b.items
  ? { ...b, items: b.items.map((x) => (typeof x === 'object' ? { ...x, text: `EN ${x.text}` } : `EN ${x}`)) }
  : { ...b, text: `EN ${b.text}` }));
// Pilar tayang memakai isi sendiri yang berbeda dari draf cluster:
// kalau sama persis, cek duplikasi QA (frasa 8 kata) memberi skor 0
// dan draf tidak pernah lolos ke tahap cover.
const blocksPilar = [
  { type: 'paragraph', text: 'Aplikasi kasir membantu pemilik usaha kecil mencatat penjualan, stok, dan pembayaran dalam satu tempat.' },
  { type: 'paragraph', text: 'Panduan induk ini merangkum pilihan fitur, biaya, dan cara memulai tanpa mengganggu operasional toko.' },
  { type: 'heading', level: 2, text: 'Fitur Inti untuk Usaha Kecil' },
  { type: 'paragraph', text: 'Pencatatan transaksi cepat, laporan harian otomatis, dan pengelolaan stok menjadi fondasi yang paling terasa manfaatnya.' },
  { type: 'heading', level: 2, text: 'Memilih Paket yang Sesuai Kebutuhan' },
  { type: 'numbered', items: ['Hitung jumlah kasir aktif', 'Periksa dukungan pembayaran digital', 'Uji laporan akhir hari'] },
  { type: 'heading', level: 2, text: 'Mulai Bertahap dari Satu Outlet' },
  { type: 'checklist', items: [{ text: 'Siapkan daftar produk awal', checked: false }, { text: 'Latih kasir memakai mode transaksi', checked: false }] },
  { type: 'heading', level: 2, text: 'Ringkasan Pilihan' },
  { type: 'paragraph', text: 'Pilih sistem yang sederhana dipakai karyawan, transparan biayanya, dan mudah dikembangkan saat cabang bertambah.' },
];

// Tulis ulang update artikel-lama: isi berbeda dari blocksId
// (artikel cluster yang sudah tayang di uji ini). excludeSlug
// hanya mengecualikan artikel-lama sendiri, jadi mock editorial
// update yang mengembalikan blocksId persis akan kena cek
// duplikasi internal vs cluster dan QA tidak pernah lolos ke
// cover — persis perilaku produksi terhadap jiplakan.
const blocksUpdate = [
  { type: 'paragraph', text: 'Selisih di laci sering baru terasa saat pemilik menghitung ulang hasil penjualan menjelang toko tutup.' },
  { type: 'paragraph', text: 'Panduan ringkas ini menunjukkan urutan pemeriksaan harian agar selisih kecil cepat ditemukan sumbernya.' },
  { type: 'heading', level: 2, text: 'Mengapa Selisih Kecil Sering Lolos' },
  { type: 'paragraph', text: 'Catatan penjualan yang tercecer membuat pemilik sulit menelusuri transaksi mana yang belum tercatat rapi.' },
  { type: 'heading', level: 2, text: 'Kebiasaan Dasar di Meja Kasir' },
  { type: 'numbered', items: ['Tulis setiap penjualan segera', 'Hitung uang fisik sebelum pulang'] },
  { type: 'heading', level: 2, text: 'Urutan Pemeriksaan Setiap Malam' },
  { type: 'checklist', items: [{ text: 'Periksa saldo awal laci', checked: false }, { text: 'Bandingkan struk dengan uang masuk', checked: false }] },
  { type: 'heading', level: 2, text: 'Penutup' },
  { type: 'paragraph', text: 'Mulai malam ini, sisihkan sepuluh menit untuk memeriksa laci sebelum lampu toko dimatikan. Lihat induknya di [pilar](/artikel/aplikasi-kasir-umkm).' },
];
const blocksUpdateEn = blocksUpdate.map((b) => (b.items
  ? { ...b, items: b.items.map((x) => (typeof x === 'object' ? { ...x, text: `EN ${x.text}` } : `EN ${x}`)) }
  : { ...b, text: `EN ${b.text}` }));

let risetCount = 0;
const aiReply = (system, prompt = '') => {
  if (system.includes('Riset Kata Kunci')) {
    return JSON.stringify({ keywords: [{
      keyword: `cara mengatasi kasir selisih di warung ${++risetCount}`, role: 'cluster',
      parentSlug: 'aplikasi-kasir-umkm', brief: 'Sudut selisih kas harian.', sudut: 'generik', sudutReason: 'Panduan umum.',
      score: { volume: 70, persaingan: 60, tren: 50, jembatanProduk: 80, alasan: 'estimasi' },
    }] });
  }
  if (system.includes('Agent Audit SEO')) {
    const komponen = { skor: 60, catatan: 'perlu improvisasi' };
    return JSON.stringify({
      components: { keyword: komponen, kedalaman: komponen, internalLink: komponen, meta: komponen, keterbacaan: komponen, kebaruan: komponen },
      findings: ['Perdalam contoh lapangan', 'Rapikan internal link'],
    });
  }
  if (system.includes('Agent QA')) {
    const aspek = { skor: 95, catatan: 'ok' };
    return JSON.stringify({
      aspects: { visual: aspek, tipografi: aspek, narasi: aspek, fakta: { skor: 100, catatan: 'ok' }, seo: aspek, teknis: aspek },
      catatan: [],
    });
  }
  // Editorial update artikel-lama (prompt menyebut slug-nya)
  // mengembalikan tulis ulang blocksUpdate, bukan blocksId.
  const isUpdate = prompt.includes('/artikel/artikel-lama');
  return JSON.stringify({
    title: 'Cara Mengatasi Kasir Selisih di Warung: Cocokkan Tiap Hari',
    excerpt: 'Selisih kas warung beres dengan pencocokan harian.',
    category: 'Operasional', tags: ['kasir', 'warung'],
    role: 'cluster', parentSlug: 'aplikasi-kasir-umkm',
    tone: 'to-the-point', toneReason: 'Cluster spesifik.', sudut: 'generik', sudutReason: 'Panduan umum.',
    blocks: isUpdate ? blocksUpdate : blocksId,
    en: {
      title: 'How to Fix Cash Register Shortages', excerpt: 'Daily reconciliation fixes shortages.',
      category: 'Operations', tags: ['cashier'], blocks: isUpdate ? blocksUpdateEn : blocksEn,
    },
  });
};

// --- Mock server: Supabase REST + provider AI dalam satu port ---
const store = {
  settings: {
    mesin_artikel: {
      enabled: true, frequency: 'harian', jumlahPerHari: 3, pilarPerMinggu: 1,
      categories: [], topics: [], keywords: [], runs: [], history: [], jobs: [],
    },
    ai_providers: [], // diisi sesudah port diketahui
  },
  site_content: {
    artikel: { items: [{
      slug: 'aplikasi-kasir-umkm', title: 'Aplikasi Kasir UMKM', role: 'pilar',
      status: 'published', published: true, blocks: blocksPilar,
      image: 'https://res.cloudinary.com/khljyz4o/image/upload/company/artikel/aplikasi-kasir-umkm.webp',
      image_alt: 'Kasir warung memakai aplikasi kasir',
    }] },
    ide_bisnis_catalog: [],
  },
};

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString()) : null;
  const json = (code, data) => {
    res.writeHead(code, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(data));
  };
  if (url.pathname.endsWith('/chat/completions')) {
    const system = body.messages.find((m) => m.role === 'system')?.content || '';
    const prompt = body.messages.find((m) => m.role === 'user')?.content || '';
    return json(200, { choices: [{ message: { content: aiReply(system, prompt) } }], usage: {} });
  }
  const m = url.pathname.match(/^\/rest\/v1\/(settings|site_content|products)$/);
  if (!m) return json(404, { message: 'not found' });
  const table = m[1];
  if (table === 'products') return json(200, []);
  const key = (url.searchParams.get('key') || '').replace('eq.', '');
  if (req.method === 'GET') {
    const value = store[table][key];
    return json(200, value === undefined ? [] : [{ key, value, updated_at: '2026-12-20T00:00:00Z' }]);
  }
  if (req.method === 'POST') { // upsert settings/site_content
    for (const row of Array.isArray(body) ? body : [body]) store[table][row.key] = row.value;
    return json(201, []);
  }
  if (req.method === 'PATCH') {
    if (key) store[table][key] = body.value;
    return json(200, []);
  }
  return json(405, {});
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;
store.settings.ai_providers = [{
  id: 'mock', nama: 'Mock', aktif: true, baseUrl: `${base}/v1`,
  models: ['mock-model'], apiKeys: [{ id: 'k1', key: 'mock-key-123456' }],
}];

const core = makeAiArtikelCore({ supabaseUrl: base, serviceKey: 'mock-service' });
const tahap = async (extra = {}) => {
  const t0 = Date.now();
  const out = await core.handle({ action: 'run-tahap', force: true, peran: 'cluster', slot: 1, source: 'uji-mock', ...extra });
  return { ...out, durasiMs: Date.now() - t0 };
};

// 4 invocation terpisah, satu tahap tiap invocation
const r1 = await tahap();
assert.equal(r1.json.tahap, 'riset', JSON.stringify(r1.json));
assert.equal(r1.json.tahapBerikut, 'editorial');
const r2 = await tahap();
assert.equal(r2.json.tahap, 'editorial', JSON.stringify(r2.json));
assert.equal(r2.json.tahapBerikut, 'qa');
const r3 = await tahap();
assert.equal(r3.json.tahap, 'qa', JSON.stringify(r3.json));
assert.equal(r3.json.tahapBerikut, 'cover');
// Gerbang cover: artikel belum tayang sebelum tahap cover jalan
assert.equal(store.site_content.artikel.items.length, 1, 'belum tayang sebelum cover');
const rCover = await tahap();
assert.equal(rCover.json.tahap, 'cover', JSON.stringify(rCover.json));
assert.equal(rCover.json.tahapBerikut, 'tayang');
assert.equal(store.site_content.artikel.items.length, 1, 'cover selesai, belum tayang');
const r4 = await tahap();
assert.equal(r4.json.tahap, 'tayang', JSON.stringify(r4.json));
assert.equal(r4.json.selesai, true);
assert.ok(r4.json.slug, 'slug artikel tayang ada');
for (const r of [r1, r2, r3, rCover, r4]) assert.ok(r.durasiMs < 240_000, `tahap ${r.json.tahap} <240 dtk`);
// Cover terisi (mock tanpa provider gambar -> cadangan induk pilar)
const tayang = store.site_content.artikel.items.find((x) => x.slug === r4.json.slug);
assert.ok(tayang.image, 'cover artikel tayang tidak kosong');
assert.equal(tayang.coverSource, 'cadangan');
assert.ok(tayang.image_alt, 'alt cover terisi');
// Penulis generik = tim, EN sejajar, tercatat di job state
assert.equal(tayang.sudut, 'generik');
assert.ok(['Editorial Mesin Kasir Solo', 'Tim MKS'].includes(tayang.author), `author tim: ${tayang.author}`);
assert.equal(tayang.en.author, tayang.author, 'author EN sejajar');

// State nyambung + artikel tayang di mock site_content
const job = store.settings.mesin_artikel.jobs[0];
assert.equal(job.status, 'selesai');
assert.equal(job.sudut, 'generik');
assert.equal(job.author, tayang.author, 'author konsisten di job state');
assert.equal(job.tahapLog.length, 5);
assert.deepEqual(job.tahapLog.map((l) => l.tahap), ['riset', 'editorial', 'qa', 'cover', 'tayang']);
assert.ok(store.site_content.artikel.items.some((x) => x.slug === r4.json.slug));
assert.equal(store.settings.mesin_artikel.runs[0].status, 'ok');
assert.equal(store.settings.mesin_artikel.runs[0].slot, 1);

// Dedupe slot: slot 1 hari ini sudah sukses -> slot due berikutnya bukan 1
const cfg = normalizeMesinArtikelConfig(store.settings.mesin_artikel);
const due = mesinSlotDue(cfg, new Date());
assert.ok(!due || due.slot !== 1 || due.slotDate !== job.slotDate, 'slot 1 tidak diulang hari yang sama');

// --- Update artikel lama bertahap: audit→editorial→qa→cover→tayang→audit-akhir ---
store.site_content.artikel.items.push({
  id: 'artikel-lama-1', slug: 'artikel-lama', title: 'Artikel Lama Warung',
  excerpt: 'Versi lama.', category: 'Operasional', tags: ['warung'],
  role: 'pilar', status: 'published', published: true,
  author: 'Amin Maghfuri', sudut: 'lapangan', date: '2024-10-12',
  image: 'https://res.cloudinary.com/khljyz4o/image/upload/company/artikel/foto-manual.webp',
  image_alt: 'Foto manual Amin', coverSource: 'manual',
  blocks: blocksId, content: 'isi lama',
  en: { title: 'Old Article', excerpt: 'Old.', category: 'Operations', tags: ['shop'], blocks: blocksEn, image_alt: 'Manual photo' },
  updateLog: Array.from({ length: 20 }, (_, i) => ({ at: `2025-01-${String(i + 1).padStart(2, '0')}T00:00:00Z`, summary: `log ${i}` })),
});
store.settings.mesin_artikel.updateSchedule = { enabled: true, frequency: 'mingguan', dayOfWeek: 2, timeWib: '08:00', lastRunAt: '' };
const jumlahItemSebelum = store.site_content.artikel.items.length;
const tahapUpdate = async () => {
  const t0 = Date.now();
  const out = await core.handle({ action: 'run-tahap', jenis: 'update', slug: 'artikel-lama', force: true, source: 'uji-mock-update' });
  return { ...out, durasiMs: Date.now() - t0 };
};
const urutanUpdate = [];
for (let i = 0; i < 6; i += 1) {
  const r = await tahapUpdate();
  assert.equal(r.json.ok, true, JSON.stringify(r.json));
  assert.ok(r.durasiMs < 240_000, `tahap update ${r.json.tahap} <240 dtk`);
  urutanUpdate.push(r.json.tahap);
  if (r.json.tahap === 'cover') assert.equal(r.json.job.coverSumber, 'sudah-ada', 'cover manual dipertahankan, tidak digenerate ulang');
  if (i === 5) {
    assert.equal(r.json.selesai, true);
    assert.equal(r.json.seoBefore, 60);
    assert.equal(r.json.seoAfter, 60);
    assert.ok(r.json.changelog.includes('audit SEO 60'));
  }
}
assert.deepEqual(urutanUpdate, ['audit', 'editorial', 'qa', 'cover', 'tayang', 'audit-akhir']);
assert.equal(store.site_content.artikel.items.length, jumlahItemSebelum, 'update item sama, bukan artikel baru');
const itemUpdate = store.site_content.artikel.items.find((x) => x.slug === 'artikel-lama');
assert.equal(itemUpdate.id, 'artikel-lama-1', 'id dipertahankan');
assert.equal(itemUpdate.date, '2024-10-12', 'tanggal terbit dipertahankan');
assert.ok(itemUpdate.dateModified > '2024-10-12', 'dateModified naik');
assert.equal(itemUpdate.image, 'https://res.cloudinary.com/khljyz4o/image/upload/company/artikel/foto-manual.webp', 'cover manual dipertahankan');
assert.equal(itemUpdate.coverSource, 'manual');
assert.equal(itemUpdate.author, 'Amin Maghfuri', 'penulis lama dipertahankan');
assert.equal(itemUpdate.updateLog.length, 20, 'updateLog maks 20');
assert.ok(itemUpdate.updateLog[19].summary.includes('Update'), 'entri updateLog terbaru');
assert.equal(itemUpdate.updateLog[19].seoBefore, 60);
assert.equal(itemUpdate.updateLog[19].seoAfter, 60);
const jobUpdate = store.settings.mesin_artikel.jobs.find((j) => j.jenis === 'update');
assert.equal(jobUpdate.status, 'selesai');
assert.deepEqual(jobUpdate.tahapLog.map((l) => l.tahap), urutanUpdate);
assert.equal(store.settings.mesin_artikel.runs[0].role, 'update', 'run update tercatat untuk kuota/dedupe');

// Gate cron: GET tanpa secret 401, dengan CRON_SECRET jalan (skipped/due)
process.env.SUPABASE_URL = base;
process.env.SUPABASE_SERVICE_ROLE_KEY = 'mock-service';
process.env.CRON_SECRET = 'uji-cron-secret';
process.env.MESIN_ARTIKEL_KEY = 'uji-mesin-key';
const { default: handler } = await import('../api/ai-artikel.js');
const callHandler = async (headers) => {
  let status = 0; let payload = null;
  await handler(
    { method: 'GET', url: '/api/ai-artikel', headers },
    { status: (c) => ({ json: (j) => { status = c; payload = j; } }) },
  );
  return { status, payload };
};
assert.equal((await callHandler({})).status, 401);
assert.equal((await callHandler({ authorization: 'Bearer salah' })).status, 401);
const okGate = await callHandler({ authorization: 'Bearer uji-cron-secret' });
assert.equal(okGate.status, 200, JSON.stringify(okGate.payload));
// Cron ?aksi=update dengan secret: 200 (skipped bila bukan Selasa/dedupe)
let statusUpdate = 0; let payloadUpdate = null;
await handler(
  { method: 'GET', url: '/api/ai-artikel?aksi=update', headers: { authorization: 'Bearer uji-cron-secret' } },
  { status: (c) => ({ json: (j) => { statusUpdate = c; payloadUpdate = j; } }) },
);
assert.equal(statusUpdate, 200, JSON.stringify(payloadUpdate));

server.close();
console.log('OK mesin artikel bertahap: riset→editorial→qa→cover→tayang + update audit→editorial→qa→cover→tayang→audit-akhir, gerbang cover, dedupe slot/update, kuota Selasa, gate 401');
console.log('durasi per tahap (mock):', [r1, r2, r3, rCover, r4].map((r) => `${r.json.tahap}=${r.durasiMs}ms`).join(' '));
console.log('slug tayang (mock):', r4.json.slug);
