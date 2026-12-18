// Harness uji hardening ai-gateway + PIN + kuota.
// Jalankan: node --experimental-strip-types supabase/functions/ai-gateway/logic.test.mjs
// Kuota diuji sebagai model aturan RPC ai_quota_reserve (Postgres tidak
// tersedia di VM ini); aturan yang sama persis ada di
// control/docs/ide-bisnis-ai-auth-hardening.migration.sql dan dicek
// statik di bawah. Uji RPC sungguhan wajib di staging sebelum deploy.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import {
  CATALOG_UNAVAILABLE_ANSWER, FEATURE_POLICIES, MONTHLY_POOL,
  buildCatalogSummary, catalogEntryIsPublic, findCatalogEntry,
  isFreeCatalogPackage, isWeakPin,
  maxOutputTokensFor, mentorEntitlement, resolveFeature,
} from './logic.ts';

let n = 0;
const eq = (a, b, msg) => { assert.deepStrictEqual(a, b, msg); n += 1; };
const ok = (v, msg) => { assert.ok(v, msg); n += 1; };

// --- Allowlist app/feature/mode ---
eq(resolveFeature({ app: 'ide-bisnis', feature: 'mentor', blueprint_slug: 'snack-box-rumahan', mode: 'sop' }),
  { ok: true, feature: 'mentor', mode: 'sop' });
// Klien LIVE lama: Asisten mengirim feature mentor tanpa slug -> asisten.
eq(resolveFeature({ app: 'ide-bisnis', feature: 'mentor', mode: 'tanya' }),
  { ok: true, feature: 'asisten', mode: 'tanya' });
eq(resolveFeature({ app: 'ide-bisnis', feature: 'asisten' }).feature, 'asisten');
// Rotasi feature bebas ditolak, bukan kuota baru.
for (const f of ['mentor2', 'chat', 'asisten-x', '', 'MENTOR', 42, null]) {
  eq(resolveFeature({ app: 'ide-bisnis', feature: f }).ok, false, `feature ${f}`);
}
for (const a of ['mitra', 'control', '', null]) {
  eq(resolveFeature({ app: a, feature: 'mentor', blueprint_slug: 'x' }).ok, false, `app ${a}`);
}
eq(resolveFeature({ app: 'ide-bisnis', feature: 'mentor', blueprint_slug: 'x', mode: 'bebas' }).ok, false);

// --- Batas server ---
eq(MONTHLY_POOL, 100);
ok(FEATURE_POLICIES.asisten.featureCap < FEATURE_POLICIES.mentor.featureCap,
  'sub-kuota asisten lebih ketat');
eq(maxOutputTokensFor('mentor', 'sop'), 2200);
eq(maxOutputTokensFor('mentor', 'tanya'), 1200);
eq(maxOutputTokensFor('asisten', 'sop'), 900);
ok(FEATURE_POLICIES.mentor.systemPrompt.includes('Mentor Kasol'));
ok(FEATURE_POLICIES.asisten.systemPrompt.includes('Asisten Ide Bisnis'));
ok(FEATURE_POLICIES.asisten.systemPrompt.includes('worksheetSuggestions selalu kosong'));

// --- Entitlement Mentor ---
const paid = { key: 'IB-SNACK-BOX', slug: 'snack-box-rumahan', status: 'tampil', visible: true, active: true,
  packages: { blueprint: { price: 79000, free: false } } };
const free = { key: 'IB-X', slug: 'x', status: 'tampil', visible: true, active: true,
  packages: { blueprint: { price: null, free: true } } };
const draft = { ...paid, status: 'draft' };
eq(mentorEntitlement({ chapterIndex: 0, entry: paid, hasVerifiedOrder: false }),
  { ok: true, basis: 'preview' });
eq(mentorEntitlement({ chapterIndex: 1, entry: paid, hasVerifiedOrder: false }).ok, true);
eq(mentorEntitlement({ chapterIndex: 2, entry: paid, hasVerifiedOrder: false }),
  { ok: false, code: 'not_entitled' });
eq(mentorEntitlement({ chapterIndex: 9, entry: paid, hasVerifiedOrder: true }),
  { ok: true, basis: 'terverifikasi' });
eq(mentorEntitlement({ chapterIndex: 5, entry: free, hasVerifiedOrder: false }),
  { ok: true, basis: 'gratis' });
// Pemilik terverifikasi tetap jalan walau katalog dimatikan/dicabut
// (samakan entitlement materi); gratis/belum beli tetap tertutup.
eq(mentorEntitlement({ chapterIndex: 0, entry: draft, hasVerifiedOrder: true }),
  { ok: true, basis: 'terverifikasi' });
eq(mentorEntitlement({ chapterIndex: 5, entry: draft, hasVerifiedOrder: true }).ok, true);
eq(mentorEntitlement({ chapterIndex: 5, entry: null, hasVerifiedOrder: true }).ok, true);
eq(mentorEntitlement({ chapterIndex: 3, entry: { ...paid, visible: false }, hasVerifiedOrder: true }).ok, true);
eq(mentorEntitlement({ chapterIndex: 5, entry: draft, hasVerifiedOrder: false }),
  { ok: false, code: 'blueprint_not_found' });
eq(mentorEntitlement({ chapterIndex: 0, entry: draft, hasVerifiedOrder: false }).ok, false);
eq(mentorEntitlement({ chapterIndex: 5, entry: { ...free, status: 'draft' }, hasVerifiedOrder: false }).ok, false);
// Fallback dicabut: harga kosong tanpa free=true bukan gratis; active kosong menggugurkan.
eq(mentorEntitlement({ chapterIndex: 5, entry: { ...free, packages: { blueprint: { price: null } } }, hasVerifiedOrder: false }),
  { ok: false, code: 'not_entitled' });
eq(mentorEntitlement({ chapterIndex: 0, entry: { ...paid, active: undefined }, hasVerifiedOrder: false }).ok, false);
eq(mentorEntitlement({ chapterIndex: 0, entry: { ...paid, active: undefined }, hasVerifiedOrder: true }).ok, true);
// Alias slug website -> key katalog.
eq(findCatalogEntry([paid], 'snack-box-rumahan'), paid);
eq(findCatalogEntry([{ ...paid, slug: 'kopi-gerobakan', key: 'IB-KOPI-GEROBAKAN' }], 'kopi-gerobak').key,
  'IB-KOPI-GEROBAKAN');
eq(findCatalogEntry([paid], 'tidak-ada'), null);
eq(findCatalogEntry('bukan-array', 'snack-box-rumahan'), null);

// --- PIN lemah ---
for (const pin of ['123456', '654321', '111111', '000000', '121212', '123123',
  '112233', '123321', '012345', '543210', '912345', '123450', '777777']) {
  ok(isWeakPin(pin), `lemah ${pin}`);
}
ok(isWeakPin('778899', '62812345778899'), 'PIN = ekor nomor WA');
for (const pin of ['482916', '739201', '582047', '901384']) {
  eq(isWeakPin(pin, '6281234567890'), false, `kuat ${pin}`);
}
ok(isWeakPin('12345'), 'terlalu pendek');
ok(isWeakPin('abcdef'), 'bukan angka');

// --- Model kuota atomik (cermin aturan RPC) ---
class QuotaModel {
  constructor() { this.rows = []; this.now = 0; }
  reserve(feature) {
    const total = MONTHLY_POOL;
    const cap = FEATURE_POLICIES[feature].featureCap;
    for (const r of this.rows) {
      if (r.state === 'reserved' && r.expires < this.now) r.state = 'refunded';
    }
    const used = this.rows.filter((r) => r.state !== 'refunded').length;
    const fUsed = this.rows.filter((r) => r.state !== 'refunded' && r.feature === feature).length;
    const recent = this.rows.filter((r) => this.now - r.at < 60_000).length;
    const active = this.rows.filter((r) => r.state === 'reserved').length;
    if (recent >= 6) return { ok: false, code: 'rate_limited' };
    if (active >= 2) return { ok: false, code: 'busy' };
    if (used >= total) return { ok: false, code: 'quota_exceeded' };
    if (fUsed >= cap) return { ok: false, code: 'feature_quota_exceeded' };
    const row = { feature, state: 'reserved', at: this.now, expires: this.now + 180_000 };
    this.rows.push(row);
    return { ok: true, row, used: used + 1 };
  }
  settle(row, state) { if (row.state === 'reserved') row.state = state; }
}
{
  const q = new QuotaModel();
  // Konkurensi: reservasi ke-3 bersamaan ditolak.
  const a = q.reserve('mentor'); const b = q.reserve('mentor');
  eq(q.reserve('mentor').code, 'busy');
  q.settle(a.row, 'committed'); q.settle(b.row, 'refunded'); // provider gagal -> refund
  eq(q.reserve('mentor').ok, true, 'sesudah refund bisa reservasi lagi');
  // Rate limit 6/menit.
  const q2 = new QuotaModel();
  for (let i = 0; i < 6; i += 1) { const r = q2.reserve('mentor'); q2.settle(r.row, 'committed'); }
  eq(q2.reserve('mentor').code, 'rate_limited');
  q2.now += 61_000;
  eq(q2.reserve('mentor').ok, true);
  // Pool bersama: asisten mentok sub-cap 30 walau pool belum habis,
  // dan mentor+asisten bersama mentok 100 (rotasi tidak menambah).
  const q3 = new QuotaModel();
  let asistenOk = 0;
  for (let i = 0; i < 40; i += 1) {
    q3.now += 61_000;
    const r = q3.reserve('asisten');
    if (r.ok) { asistenOk += 1; q3.settle(r.row, 'committed'); }
    else eq(r.code, 'feature_quota_exceeded');
  }
  eq(asistenOk, 30);
  let mentorOk = 0;
  for (let i = 0; i < 90; i += 1) {
    q3.now += 61_000;
    const r = q3.reserve('mentor');
    if (r.ok) { mentorOk += 1; q3.settle(r.row, 'committed'); }
    else eq(r.code, 'quota_exceeded');
  }
  eq(asistenOk + mentorOk, 100, 'pool bersama tepat 100');
  // Reservasi basi (function mati) otomatis kembali.
  const q4 = new QuotaModel();
  q4.reserve('mentor'); q4.reserve('mentor');
  q4.now += 181_000;
  eq(q4.reserve('mentor').ok, true);
}

// --- Cek statik: urutan fail-closed di handler + SQL ---
const gateway = readFileSync(new URL('./index.ts', import.meta.url), 'utf8');
ok(gateway.indexOf("quotaRpc('ai_quota_reserve'") < gateway.indexOf('callProvider(provider'),
  'reservasi sebelum provider');
ok(gateway.includes("settle('refunded')"), 'refund bila provider gagal');
ok(!gateway.includes('body.system') && !gateway.includes('body.temperature') &&
   !gateway.includes('body.max_output_tokens') && !gateway.includes('body.response_schema'),
  'field klien system/token/temperature/schema diabaikan');
ok(gateway.includes('policy.systemPrompt'), 'system prompt dari server');
const sql = readFileSync(new URL('../../../control/docs/ide-bisnis-ai-auth-hardening.migration.sql', import.meta.url), 'utf8');
for (const needle of ['pg_advisory_xact_lock', 'ai_quota_reserve', 'ai_quota_settle',
  'auth_login_guard', 'auth_login_record', 'enable row level security',
  'revoke all on function public.ai_quota_reserve', 'to service_role']) {
  ok(sql.includes(needle), `SQL: ${needle}`);
}
const login = readFileSync(new URL('../account-login/index.ts', import.meta.url), 'utf8');
ok(login.indexOf('auth_login_guard') < login.indexOf('/auth/v1/token'),
  'guard lockout sebelum password grant');
ok(login.includes("'invalid_credentials'"), 'pesan login seragam');
const register = readFileSync(new URL('../account-register/index.ts', import.meta.url), 'utf8');
ok(register.includes('isWeakPin(pin, wa)'), 'daftar menolak PIN lemah');
ok(register.includes("'registration_conflict'"), 'konflik pendaftaran seragam');
ok(!register.includes("code: 'already_registered'"), 'kode enumerasi lama hilang');

// --- Ringkasan katalog live asisten + fail-closed ---
const catalog = [
  { key:'IB-A', slug:'a', name:'Blueprint A', category:'Kuliner', modalLabel:'Rp1-2 jt',
    status:'tampil', visible:true, active:true,
    packages:{ blueprint:{label:'Blueprint Saja', price:79000, free:false},
               blueprint_template:{label:'Blueprint + Template SOP', price:null, free:true} } },
  { key:'IB-B', slug:'b', name:'Blueprint B', kategori:'Jasa', estimates:{modalMin:5000000, modalMax:10000000},
    status:'tayang', visible:true, active:true,
    packages:{ blueprint:{price:null, free:false}, blueprint_app:{price:199000} } },
  { key:'IB-DRAFT', slug:'draft', name:'Draft Rahasia', status:'draft', visible:false, active:false,
    packages:{ blueprint:{price:1000} } },
  { key:'IB-SEMBUNYI', slug:'sembunyi', name:'Tidak Tampil', status:'tampil', visible:false, active:true,
    packages:{ blueprint:{price:1000} } },
];
const summary = buildCatalogSummary(catalog);
ok(summary.includes('Blueprint A') && summary.includes('kategori Kuliner'));
ok(summary.includes('estimasi modal Rp1-2 jt'));
ok(summary.includes('Blueprint Saja: Rp79.000'));
ok(summary.includes('Blueprint + SOP: Gratis'), 'free=true+harga kosong = Gratis');
ok(summary.includes('Blueprint B') && summary.includes('Rp5.000.000-Rp10.000.000'), 'tayang ikut tampil, modal dari estimates');
ok(!summary.includes('Draft Rahasia') && !summary.includes('Tidak Tampil'), 'hanya entri tampil');
ok(!/Blueprint B[^\n]*Gratis/.test(summary), 'harga kosong tanpa free=true bukan gratis');
eq(buildCatalogSummary(null), null);
eq(buildCatalogSummary('rusak'), null);
eq(buildCatalogSummary([]), null);
eq(buildCatalogSummary([catalog[2]]), null, 'tanpa entri tampil = fail-closed');
eq(isFreeCatalogPackage(catalog[0], 'blueprint_template'), true);
eq(isFreeCatalogPackage(catalog[1], 'blueprint'), false);
eq(catalogEntryIsPublic({ ...paid, status:'tayang' }), true);
eq(mentorEntitlement({ chapterIndex:0, entry:{ ...paid, status:'tayang' }, hasVerifiedOrder:false }).ok, true);
// Alias dari field katalog (masa depan Control) ikut terbaca.
eq(findCatalogEntry([{ ...paid, slug:'slug-baru', aliases:['slug-lama'] }], 'slug-lama').slug, 'slug-baru');
ok(CATALOG_UNAVAILABLE_ANSWER.answer.includes('tidak bisa memastikan harga'));
ok(gateway.includes('loadCatalogSummary') && gateway.includes('CATALOG_UNAVAILABLE_ANSWER'),
  'asisten fail-closed di handler');
ok(gateway.indexOf('loadCatalogSummary') < gateway.indexOf('callProvider(provider'),
  'katalog dibaca sebelum provider dipanggil');

// --- Paket 3 gratis wajib bundleApp; warisan tidak membuka ---
const freePaket3NoBundle = { ...paid, packages: {
  blueprint: { price: 79000 },
  blueprint_app_template: { price: null, free: true } } };
eq(isFreeCatalogPackage(freePaket3NoBundle, 'blueprint_app_template'), false);
eq(mentorEntitlement({ chapterIndex: 5, entry: freePaket3NoBundle, hasVerifiedOrder: false }),
  { ok: false, code: 'not_entitled' }, 'paket3 gratis tanpa bundle tidak membuka Mentor');
const freePaket3 = { ...freePaket3NoBundle, bundleApp: 'kaki5' };
eq(isFreeCatalogPackage(freePaket3, 'blueprint_app_template'), true);
eq(mentorEntitlement({ chapterIndex: 5, entry: freePaket3, hasVerifiedOrder: false }),
  { ok: true, basis: 'gratis' });
const freeLegacy = { ...paid, bundleApp: 'kaki5', packages: {
  blueprint: { price: 79000 }, blueprint_app: { price: null, free: true } } };
eq(isFreeCatalogPackage(freeLegacy, 'blueprint_app'), false);
eq(mentorEntitlement({ chapterIndex: 5, entry: freeLegacy, hasVerifiedOrder: false }).ok, false);
// Ringkasan asisten: paket3 tanpa bundle tidak ditawarkan,
// warisan blueprint_app tidak disebut, paket3+bundle disebut.
const summaryPaket3 = buildCatalogSummary([
  { ...freePaket3NoBundle, name: 'Tanpa Bundle' },
  { ...freePaket3, key: 'IB-Y', slug: 'y', name: 'Dengan Bundle' },
  { ...freeLegacy, key: 'IB-Z', slug: 'z', name: 'Warisan Saja',
    packages: { blueprint_app: { price: 199000 } } },
]);
ok(!/Tanpa Bundle[^\n]*Aplikasi/.test(summaryPaket3), 'paket3 tanpa bundle tidak ditawarkan');
ok(summaryPaket3.includes('Blueprint + Aplikasi kaki5 + SOP: Gratis'));
ok(!/Warisan Saja[^\n]*Rp199/.test(summaryPaket3), 'warisan tidak ditawarkan');
ok(gateway.includes('WEBSITE_SLUG_TO_KEY'), 'pemilik katalog dicabut dicari via alias');
console.log(`OK ${n} assertion`);
