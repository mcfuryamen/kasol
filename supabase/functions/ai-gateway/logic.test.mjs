// Harness uji hardening ai-gateway + PIN + kuota.
// Jalankan: node --experimental-strip-types supabase/functions/ai-gateway/logic.test.mjs
// Kuota diuji sebagai model aturan RPC ai_quota_reserve (Postgres tidak
// tersedia di VM ini); aturan yang sama persis ada di
// control/docs/ide-bisnis-ai-auth-hardening.migration.sql dan dicek
// statik di bawah. Uji RPC sungguhan wajib di staging sebelum deploy.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import {
  ANON_DAILY_LIMIT, ANON_MAX_CONCURRENT, ANON_MAX_OUTPUT_TOKENS,
  ANON_MAX_PROMPT_CHARS, ANON_RATE_PER_MINUTE,
  CATALOG_UNAVAILABLE_ANSWER, FEATURE_POLICIES, MONTHLY_POOL,
  RATE_PER_MINUTE, anonQuotaGid, resolveAccess,
  buildCatalogSummary, catalogAllowedSlugs, catalogEntryIsPublic,
  catalogRecommendationOptions,
  chapterCountOf, findCatalogEntry,
  isFreeCatalogPackage, isWeakPin,
  maxOutputTokensFor, mentorEntitlement, resolveFeature,
  sanitizeAnswer, sopEntitled,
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
// Asisten publik tidak pernah mode SOP (dipaksa tanya).
eq(resolveFeature({ app: 'ide-bisnis', feature: 'asisten', mode: 'sop' }),
  { ok: true, feature: 'asisten', mode: 'tanya' });
eq(resolveFeature({ app: 'ide-bisnis', feature: 'mentor', mode: 'sop' }),
  { ok: true, feature: 'asisten', mode: 'tanya' });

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
// Koreksi Amin: user terdaftar = user aktif (dua tingkat saja).
// Mentor preview Bab 1-2 lolos untuk user terdaftar; Bab 3+
// berbayar tetap hak paket pesanan/klaim terverifikasi.
eq(mentorEntitlement({ chapterIndex: 0, entry: paid, hasVerifiedOrder: false }),
  { ok: true, basis: 'terdaftar' }, 'terdaftar preview bab 1 lolos');
eq(mentorEntitlement({ chapterIndex: 1, entry: paid, hasVerifiedOrder: false }),
  { ok: true, basis: 'terdaftar' }, 'terdaftar preview bab 2 lolos');
eq(mentorEntitlement({ chapterIndex: 2, entry: paid, hasVerifiedOrder: false }),
  { ok: false, code: 'not_entitled' });
eq(mentorEntitlement({ chapterIndex: 9, entry: paid, hasVerifiedOrder: true }),
  { ok: true, basis: 'terverifikasi' }, 'terverifikasi lolos');
// Gratis katalog belum klaim TIDAK membuka Mentor; sesudah klaim
// tercatat sebagai pesanan terverifikasi baru lolos.
eq(mentorEntitlement({ chapterIndex: 5, entry: free, hasVerifiedOrder: false }),
  { ok: false, code: 'not_entitled' }, 'gratis belum klaim ditolak');
eq(mentorEntitlement({ chapterIndex: 0, entry: free, hasVerifiedOrder: false }).ok, true,
  'terdaftar gratis belum klaim: preview lolos, Bab 3+ tetap hak klaim');
eq(mentorEntitlement({ chapterIndex: 5, entry: free, hasVerifiedOrder: true }),
  { ok: true, basis: 'terverifikasi' }, 'klaim gratis tercatat lolos');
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
eq(mentorEntitlement({ chapterIndex: 0, entry: { ...paid, active: undefined }, hasVerifiedOrder: false }),
  { ok: false, code: 'blueprint_not_found' }, 'katalog mati non-pemilik');
eq(mentorEntitlement({ chapterIndex: 0, entry: { ...paid, active: undefined }, hasVerifiedOrder: true }).ok, true);
// Alias slug website -> key katalog.
eq(findCatalogEntry([paid], 'snack-box-rumahan'), paid);
eq(findCatalogEntry([{ ...paid, slug: 'kopi-gerobakan', key: 'IB-KOPI-GEROBAKAN' }], 'kopi-gerobak').key,
  'IB-KOPI-GEROBAKAN');
eq(findCatalogEntry([paid], 'tidak-ada'), null);
eq(findCatalogEntry('bukan-array', 'snack-box-rumahan'), null);
// Bab divalidasi dari data entri bila jumlah bab diketahui.
const tigaBab = { ...paid, chapterCount: 3 };
eq(chapterCountOf(tigaBab), 3);
eq(chapterCountOf({ ...paid, chapters: [{}, {}, {}, {}] }), 4);
eq(chapterCountOf(paid), null);
eq(mentorEntitlement({ chapterIndex: 2, entry: tigaBab, hasVerifiedOrder: true }).ok, true);
eq(mentorEntitlement({ chapterIndex: 3, entry: tigaBab, hasVerifiedOrder: true }),
  { ok: false, code: 'invalid_request' }, 'bab di luar jumlah bab');
eq(mentorEntitlement({ chapterIndex: 4, entry: { ...paid, chapters: [{}, {}] }, hasVerifiedOrder: true }),
  { ok: false, code: 'invalid_request' });
// Pemilik katalog dicabut (jumlah bab tak diketahui): cap wajar.
eq(mentorEntitlement({ chapterIndex: 30, entry: null, hasVerifiedOrder: true }).ok, true);
eq(mentorEntitlement({ chapterIndex: 31, entry: null, hasVerifiedOrder: true }),
  { ok: false, code: 'invalid_request' }, 'cap wajar pemilik dicabut');
// Hak mode SOP hanya paket ber-Template SOP.
eq(sopEntitled(['blueprint']), false, 'sop tanpa hak ditolak');
eq(sopEntitled([]), false);
eq(sopEntitled(['blueprint_app']), false, 'warisan aplikasi saja tanpa SOP');
eq(sopEntitled(['blueprint', 'blueprint_template']), true, 'sop dengan hak lolos');
eq(sopEntitled(['blueprint_app_template']), true);
eq(sopEntitled(null), false);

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
eq(mentorEntitlement({ chapterIndex:0, entry:{ ...paid, status:'tayang' }, hasVerifiedOrder:false }),
  { ok:true, basis:'terdaftar' }, 'tayang: terdaftar preview lolos');
// Alias dari field katalog (masa depan Control) ikut terbaca.
eq(findCatalogEntry([{ ...paid, slug:'slug-baru', aliases:['slug-lama'] }], 'slug-lama').slug, 'slug-baru');
ok(CATALOG_UNAVAILABLE_ANSWER.answer.includes('tidak bisa memastikan harga'));
ok(gateway.includes('loadAssistantCatalog') && gateway.includes('CATALOG_UNAVAILABLE_ANSWER'),
  'asisten fail-closed di handler');
ok(gateway.indexOf('loadAssistantCatalog') < gateway.indexOf('callProvider(provider'),
  'katalog dibaca sebelum provider dipanggil');
ok(gateway.includes("select: 'package_key'"), 'package_key semua pesanan terverifikasi diambil');
ok(gateway.includes("'sop_not_entitled'"), 'mode sop tanpa hak 403 sop_not_entitled');
ok(gateway.indexOf('checkMentorEntitlement(gid') < gateway.indexOf("quotaRpc('ai_quota_reserve'"),
  'gate entitlement/SOP sebelum reservasi kuota');
ok(gateway.indexOf('checkMentorEntitlement(gid') < gateway.indexOf('callProvider(provider'),
  'gate entitlement/SOP sebelum provider');
ok(gateway.includes('sanitizeAnswer(parsed'), 'respons di-whitelist sebelum kirim');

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
  { ok: false, code: 'not_entitled' }, 'paket3 gratis belum klaim tidak membuka Mentor');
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
// Slug tiap entri tampil di ringkasan (sumber links dari data).
ok(summary.includes('slug: a') && summary.includes('slug: b'), 'slug di ringkasan katalog');
ok(!summary.includes('slug: draft') && !summary.includes('slug: sembunyi'));
eq(catalogAllowedSlugs(catalog), ['a', 'b']);
eq(catalogAllowedSlugs(null), []);
// Prompt: larangan testimoni karangan kedua peran + links + mentor khusus aktif.
for (const f of ['mentor', 'asisten']) {
  ok(FEATURE_POLICIES[f].systemPrompt.includes('testimoni'), `larangan testimoni ${f}`);
  ok(FEATURE_POLICIES[f].systemPrompt.includes('kisah sukses'), `larangan kisah sukses ${f}`);
  ok(FEATURE_POLICIES[f].systemPrompt.includes('"links"'), `ANSWER_FORMAT links ${f}`);
}
ok(FEATURE_POLICIES.mentor.systemPrompt.includes('user terdaftar yang sudah login (user aktif)'));
ok(FEATURE_POLICIES.asisten.systemPrompt.includes('Mentor belajar khusus user terdaftar'));
eq(CATALOG_UNAVAILABLE_ANSWER.links, []);
// Whitelist sanitizeAnswer.
const sopObj = { title:'SOP Buka', purpose:'p', useWhen:'u', jahat:'x',
  sections:[{ heading:'Pagi', items:['cek stok'], extra:1 }] };
const kotor = { answer:'Halo', nextStep:'Lanjut', followUps:['A?','B?','C?','D?'],
  links:[{ slug:'a', label:'Blueprint A https://jahat.example/x' },
         { slug:'asing', label:'Asing' },
         { slug:'a', label:'duplikat' },
         { slug:'b', label:'Blueprint B' },
         { slug:'https://jahat.example', label:'URL' }],
  worksheetSuggestions:[{ fieldKey:'modal', value:'1000', note:'contoh', extra:1 }],
  sop: sopObj, fieldBebas:'buang', provider:'palsu' };
const asistenBersih = sanitizeAnswer(kotor,
  { feature:'asisten', mode:'tanya', sopEntitled:false, allowedSlugs:['a','b'] });
eq(Object.keys(asistenBersih).sort(),
  ['answer','followUps','links','nextStep','nextStepLink','sop','worksheetSuggestions']);
eq(asistenBersih.sop, null, 'SOP dibuang di asisten');
eq(asistenBersih.worksheetSuggestions, [], 'worksheet dibuang di asisten');
eq(asistenBersih.links, [{ slug:'a', label:'Blueprint A' }, { slug:'b', label:'Blueprint B' }],
  'slug asing/URL/duplikat dibuang, label dibersihkan');
eq(asistenBersih.followUps.length, 3);
const mentorTanya = sanitizeAnswer(kotor,
  { feature:'mentor', mode:'tanya', sopEntitled:true, allowedSlugs:['a'] });
eq(mentorTanya.sop, null, 'SOP dibuang di luar mode sop');
eq(mentorTanya.worksheetSuggestions,
  [{ fieldKey:'modal', value:'1000', note:'contoh' }], 'worksheet mentor lolos ter-whitelist');
eq(mentorTanya.links, [{ slug:'a', label:'Blueprint A' }], 'links mentor hanya slug blueprint itu');
const mentorSopTanpaHak = sanitizeAnswer(kotor,
  { feature:'mentor', mode:'sop', sopEntitled:false, allowedSlugs:['a'] });
eq(mentorSopTanpaHak.sop, null, 'SOP dibuang tanpa hak');
const mentorSopHak = sanitizeAnswer(kotor,
  { feature:'mentor', mode:'sop', sopEntitled:true, allowedSlugs:['a'] });
eq(mentorSopHak.sop, { title:'SOP Buka', purpose:'p', useWhen:'u',
  sections:[{ heading:'Pagi', items:['cek stok'] }] }, 'SOP berhak lolos ter-whitelist');
eq(sanitizeAnswer(null, { feature:'asisten', mode:'tanya', sopEntitled:false, allowedSlugs:[] }),
  { answer:'', nextStep:'', nextStepLink:null, followUps:[], links:[], worksheetSuggestions:[], sop:null });
// --- Asisten umum TANPA login; Mentor tetap wajib sesi ---
eq(resolveAccess('asisten', false), 'anon', 'anon asisten lolos konteks katalog');
eq(resolveAccess('mentor', false), null, 'anon mentor ditolak 401');
eq(resolveAccess('asisten', true), 'akun', 'login asisten jalan kuota akun');
eq(resolveAccess('mentor', true), 'akun', 'login mentor jalan entitlement');
// Anon tidak bisa mode SOP: feature asisten dipaksa tanya.
eq(resolveFeature({ app:'ide-bisnis', feature:'asisten', mode:'sop', blueprint_slug:'x' }),
  { ok:true, feature:'asisten', mode:'tanya' }, 'anon SOP dipaksa tanya');
// Jatah anon lebih kecil dari akun di semua sumbu.
ok(ANON_DAILY_LIMIT < MONTHLY_POOL, 'jatah harian anon < pool akun');
ok(ANON_RATE_PER_MINUTE < RATE_PER_MINUTE, 'rate anon < akun');
eq(ANON_MAX_CONCURRENT, 1);
ok(ANON_MAX_OUTPUT_TOKENS < FEATURE_POLICIES.asisten.maxOutputTokens, 'jawaban anon ringkas');
ok(ANON_MAX_PROMPT_CHARS < FEATURE_POLICIES.asisten.maxPromptChars, 'prompt anon pendek');
// Kunci kuota anon: hash + tanggal, berganti tiap hari (jatah harian
// memakai RPC yang ada, tanpa skema baru); IP mentah tidak masuk.
eq(anonQuotaGid('abc123', '2026-12-18'), 'anon:abc123:2026-12-18');
ok(anonQuotaGid('abc123', '2026-12-18') !== anonQuotaGid('abc123', '2026-12-19'),
  'kunci berganti hari = jatah harian terisi lagi');

// --- Langkah + saran wajib nyambung rekomendasi (keluhan pemilik
// 2026-12-18: nextStep katalog generik + saran preview/paket
// generik padahal jawabannya merekomendasikan blueprint tertentu) ---
const opsiRekomendasi = [
  { slug:'jasa-setrika-kiloan', label:'Jasa Setrika Kiloan' },
  { slug:'donat-topping-rumahan', label:'Donat Topping Rumahan' },
  { slug:'camilan-pedas-kemasan', label:'Camilan Pedas Kemasan' },
];
const generik = sanitizeAnswer({
  answer:'Untuk pemula modal kecil di rumah, Jasa Setrika Kiloan Blueprint Saja Gratis dan Donat Topping Rumahan Blueprint Saja Gratis cocok.',
  nextStep:'Buka katalog ide bisnis untuk melihat estimasi modal',
  followUps:['Bagaimana cara melihat preview gratis?', 'Apa saja pilihan paket yang tersedia?'],
  links:[{ slug:'jasa-setrika-kiloan', label:'Setrika' },
         { slug:'donat-topping-rumahan', label:'Donat' }],
}, { feature:'asisten', mode:'tanya', sopEntitled:false,
     allowedSlugs:opsiRekomendasi.map((o) => o.slug),
     recommendations:opsiRekomendasi });
ok(generik.nextStep.includes('Jasa Setrika Kiloan') &&
   generik.nextStep.includes('Donat Topping Rumahan'),
   'nextStep generik diganti turunan rekomendasi');
ok(!generik.nextStep.startsWith('Buka katalog'), 'nextStep katalog generik dibuang');
eq(generik.nextStepLink, opsiRekomendasi[0], 'nextStep bisa diklik ke rekomendasi pertama');
eq(generik.links, opsiRekomendasi.slice(0, 2), 'label resmi data menang atas label model');
ok(generik.followUps.length === 3 &&
   generik.followUps.every((f) => f.includes('Jasa Setrika Kiloan') || f.includes('Donat Topping Rumahan')),
   'followUps generik diganti saran menyebut rekomendasi');
ok(!generik.followUps.some((f) => f.includes('preview gratis?') && !f.includes('Setrika')),
   'saran preview generik hilang');
// Satu rekomendasi: langkah + saran menyebut blueprint itu.
const satu = sanitizeAnswer({
  answer:'Yang paling cocok Jasa Setrika Kiloan, Blueprint Saja Gratis.',
  nextStep:'Lihat katalog untuk membandingkan',
  followUps:['Apa saja pilihan paket yang tersedia?'],
  links:[],
}, { feature:'asisten', mode:'tanya', sopEntitled:false,
     allowedSlugs:opsiRekomendasi.map((o) => o.slug),
     recommendations:opsiRekomendasi });
eq(satu.links, [opsiRekomendasi[0]], 'rekomendasi disebut jawaban jadi tautan walau links kosong');
ok(satu.nextStep.includes('detail Jasa Setrika Kiloan') &&
   satu.nextStep.includes('preview gratis Bab 1–2-nya'), 'nextStep satu rekomendasi nyambung');
ok(satu.followUps.every((f) => f.includes('Jasa Setrika Kiloan')),
   'followUps satu rekomendasi menyebut namanya');
// Saran model yang sudah nyambung dipertahankan apa adanya.
const sudahNyambung = sanitizeAnswer({
  answer:'Jasa Setrika Kiloan cocok untukmu.',
  nextStep:'Buka preview Bab 1–2 Jasa Setrika Kiloan dulu ya.',
  followUps:['Berapa modal awal Jasa Setrika Kiloan?'],
  links:[{ slug:'jasa-setrika-kiloan', label:'Jasa Setrika Kiloan' }],
}, { feature:'asisten', mode:'tanya', sopEntitled:false,
     allowedSlugs:opsiRekomendasi.map((o) => o.slug),
     recommendations:opsiRekomendasi });
eq(sudahNyambung.nextStep, 'Buka preview Bab 1–2 Jasa Setrika Kiloan dulu ya.');
eq(sudahNyambung.followUps[0], 'Berapa modal awal Jasa Setrika Kiloan?');
eq(sudahNyambung.nextStepLink, opsiRekomendasi[0]);
// Mentor: aturan sama, turunan checklist bab blueprint itu.
const mentorGenerik = sanitizeAnswer({
  answer:'Di bab ini fokus dulu ke hitungan modal Jasa Setrika Kiloan.',
  nextStep:'Buka katalog ide bisnis',
  followUps:['Bagaimana cara melihat preview gratis?'],
  links:[{ slug:'jasa-setrika-kiloan', label:'Jasa Setrika Kiloan' }],
}, { feature:'mentor', mode:'tanya', sopEntitled:false,
     allowedSlugs:['jasa-setrika-kiloan'],
     recommendations:[opsiRekomendasi[0]] });
ok(mentorGenerik.nextStep.includes('checklist bab ini untuk Jasa Setrika Kiloan'),
   'nextStep mentor nyambung bab + blueprint');
ok(mentorGenerik.followUps.every((f) => f.includes('Jasa Setrika Kiloan')),
   'followUps mentor menyebut blueprint');
// Prompt kedua peran memuat aturan nyambung yang sama.
for (const f of ['mentor', 'asisten']) {
  ok(FEATURE_POLICIES[f].systemPrompt.includes('WAJIB nyambung ke jawaban ini'),
     `aturan nextStep nyambung ${f}`);
  ok(FEATURE_POLICIES[f].systemPrompt.includes('DILARANG nextStep/followUps generik'),
     `larangan generik ${f}`);
}
eq(catalogRecommendationOptions(catalog),
  [{ slug:'a', label:'Blueprint A' }, { slug:'b', label:'Blueprint B' }],
  'opsi rekomendasi hanya entri tampil + nama data');
ok(gateway.includes('catalogRecommendationOptions(entries)'),
   'handler asisten meneruskan nama rekomendasi data');
ok(gateway.includes('recommendations = entitled.recommendations'),
   'handler mentor meneruskan nama blueprint data');

console.log(`OK ${n} assertion`);
