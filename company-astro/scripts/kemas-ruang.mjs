#!/usr/bin/env node
/*
 * kemas-ruang.mjs — skrip kemas Ruang resmi Company Kasol Lokal.
 *
 * Mengemas ulang PENUH kemasan Ruang (index.html + assets/pg/*.js)
 * dari sumber segar, idempoten: menjalankan dua kali dengan token
 * yang sama menghasilkan kemasan yang sama. Basis logika:
 * kemas-company-apiruang.mjs (kemas penuh terakhir token
 * 20261221apiruang1).
 *
 * Prasyarat (WAJIB, urut):
 *   1. Build dulu company-astro sampai selesai, mis. `npm run build`
 *      di folder company-astro — bundle JS diambil dari hasil build
 *      dist/client/_astro dan manifest entry
 *      .vercel/output/functions/_render.func/entry.mjs. Tanpa build
 *      segar, script form/CSS yang dikemas ikut basi.
 *   2. Dev server company-astro jalan di port resmi 13131
 *      (http://127.0.0.1:13131) — body + judul + daftar script/style
 *      per rute diambil segar dari dev (data Supabase lengkap;
 *      server build lokal 404 untuk slug dinamis).
 *
 * Cara pakai (dari folder company-astro):
 *   node scripts/kemas-ruang.mjs <token> [--dev URL] [--ruang path] [--astro path]
 *
 *   <token>       WAJIB, format ^[a-z0-9]+$ (huruf kecil + angka,
 *                 tanpa spasi/tanda hubung). Semua token lama pola
 *                 2026[0-9]{4}[a-z0-9]* di head/router diganti token
 *                 ini. Contoh token: 20261221apiruang2
 *   --dev URL     alamat dev server. Default http://127.0.0.1:13131
 *   --ruang path  folder kemasan Ruang. Default: ts-spaces/
 *                 company-kasol-lokal relatif terhadap workspace
 *                 (dicari yang benar-benar ada).
 *   --astro path  folder company-astro (atau langsung folder
 *                 dist/client/_astro). Default: folder induk scripts/.
 *
 * Yang dikemas:
 *   - rute detail artikel BARU yang belum ada di ROUTES lama
 *     ditemukan dari tautan daftar /artikel dev + sitemap.xml dev
 *     lalu ditambah sebagai rute + chunk artikel__<slug> (C-01
 *     22 Des 2026: tanpa ini artikel terbaru tidak pernah masuk
 *     Ruang dan klik kartu daftar mendarat 404). Bundle adaptasi
 *     blueprint-adaptif chunk detail baru diwarisi dari chunk
 *     detail lama (definisinya generik, identik di semua chunk).
 *   - body + judul + daftar script/style per rute dari dev;
 *     rute yang 404 di dev dibuang (chunk-nya dihapus), rute
 *     non-HTML dipertahankan apa adanya.
 *   - bundle JS dari hasil BUILD dist/client/_astro (manifest entry
 *     memetakan /src/...?type=script -> file _astro), dibundel
 *     classic IIFE via rollup + minify esbuild — script form
 *     (booking, langganan, garansi, CV, checkout, klik-wa/catatan)
 *     ikut, tidak hilang.
 *   - CSS inline per sumber style dev (minify), slot s0=global
 *     s1=KartuArtikel di head, sisanya di chunk. PENGECUALIAN
 *     beranda: beranda inline di dokumen awal (tanpa chunk), jadi
 *     SEMUA slot CSS beranda (termasuk c-* mis.
 *     KalkulatorLayanan) ditanam di head sesuai
 *     urutan cascade dev dan didaftarkan di styles cache['/']
 *     router — tanpa itu CSS c-* beranda hilang di muat awal dan
 *     dimatikan pasangStyles saat kembali ke beranda (P0 QA
 *     24 Des 2026, token 20261224kalkmodal1: modal kalkulator
 *     polos di beranda Ruang). Tombol pemanggil kalkulator
 *     sejak 24 Des 2026 malam HANYA di kartu paket Custom
 *     halaman layanan, jadi CSS .tk-btn hidup di chunk
 *     layanan, bukan head beranda.
 *   - bundle adaptasi Ruang dipertahankan verbatim dari chunk lama:
 *     blueprint-adaptif.js, rekrutmen-dinamis, art-akordeon,
 *     cari-form (hanya token lama di dalamnya yang diganti).
 *   - router/guard lama dipertahankan; urutan rute/chunk mengikuti
 *     ROUTES lama persis (stabil + idempoten; mengurutkan alfabetis
 *     akan membalik rute alias layanan).
 *
 * Assert gagal-berhenti SEBELUM menulis apa pun (semua hasil dibangun
 * di memori dulu; bila satu assert gagal, tidak ada file ditulis):
 *   - bundle artikel memuat handler "muat lainnya" (data-art-muat
 *     dari src/logic/artikel.ts) dan preserve art-akordeon tetap ada;
 *   - CSS kartu blueprint lama tidak terbawa: tidak ada
 *     .dtl-blueprint-foto aspect-ratio 16/9|21/10|21/8|21/7 di chunk
 *     artikel hasil, dan CSS segar KartuBlueprintSidebar ada;
 *   - chunk booking-demo, artikel (langganan-artikel), klaim-garansi
 *     dan rekrutmen memuat bundle form-nya (penanda /api/...);
 *   - bundle form memuat www.kasirsolo.com (src/logic/alamat-api.ts),
 *     minimal di satu chunk form;
 *   - _guard.js tetap dirujuk head, index hasil tanpa tag iframe
 *     dan tanpa script type="module";
 *   - semua slot CSS beranda ada sebagai style data-kasol di head
 *     (termasuk .km-modal/.km-latar modal kalkulator) dan
 *     styles cache['/'] router sama persis daftar style beranda;
 *   - tombol kalkulator (data-buka-kalkulator) tepat 1 di tiap
 *     halaman layanan dan 0 di beranda/direktori/portofolio,
 *     CSS .tk-btn ada di chunk layanan;
 *   - token baru terpasang dan tidak ada token lama tersisa di
 *     head/router.
 *
 * Backup: kemasan lama (index.html + assets/pg/) disalin ke
 * ~/workspace/tmp/ruang-company-backup-<token>/ sebelum menulis.
 * Bila folder backup token itu sudah ada (jalan ulang token sama),
 * backup lama TIDAK ditimpa — backup pertama yang dipertahankan.
 *
 * esbuild/rollup dicari dari node_modules company-astro dulu, lalu
 * fallback idebisnis-astro (saudara repo / ~/workspace/kasol/
 * idebisnis-astro), yang benar-benar ada di disk.
 *
 * TANPA push/deploy. Skrip ini hanya menulis folder kemasan Ruang
 * lokal + backup di tmp.
 */
import {
  readFileSync, writeFileSync, existsSync, unlinkSync,
  mkdirSync, cpSync, readdirSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve, basename } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { homedir } from 'node:os';

const require = createRequire(import.meta.url);
const SKRIP_DIR = dirname(fileURLToPath(import.meta.url));

/* ---------- argumen: validasi SEBELUM menyentuh file apa pun ---------- */
const argv = process.argv.slice(2);
if (argv.includes('--help') || argv.includes('-h')) {
  console.log('Pakai: node scripts/kemas-ruang.mjs <token> [--dev URL] [--ruang path] [--astro path]');
  console.log('Token wajib, format ^[a-z0-9]+$, contoh: 20261221apiruang2');
  process.exit(0);
}
let TOKEN = null;
const opsi = {};
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '--dev' || a === '--ruang' || a === '--astro') {
    if (i + 1 >= argv.length) { console.error(`Opsi ${a} butuh nilai.`); process.exit(2); }
    opsi[a.slice(2)] = argv[++i];
  } else if (a.startsWith('--')) {
    console.error(`Opsi tidak dikenal: ${a}`);
    process.exit(2);
  } else if (TOKEN === null) {
    TOKEN = a;
  } else {
    console.error(`Argumen berlebih: ${a} (token sudah "${TOKEN}")`);
    process.exit(2);
  }
}
if (!TOKEN || !/^[a-z0-9]+$/.test(TOKEN)) {
  console.error('Token wajib dan harus cocok ^[a-z0-9]+$ (huruf kecil + angka saja), contoh: 20261221apiruang2');
  console.error('Tidak ada file yang ditulis.');
  process.exit(2);
}
const gantiToken = (s) => s.replace(/2026[0-9]{4}[a-z0-9]*/g, TOKEN);
const PRESERVE = ['blueprint-adaptif.js', 'rekrutmen-dinamis', 'art-akordeon', 'cari-form'];

/* ---------- path ---------- */
const ASTRO_ROOT_AWAL = opsi.astro ? resolve(opsi.astro) : resolve(SKRIP_DIR, '..');
const ASTRO_ROOT = basename(ASTRO_ROOT_AWAL) === '_astro'
  ? resolve(ASTRO_ROOT_AWAL, '..', '..', '..')
  : ASTRO_ROOT_AWAL;
const ASTRO = basename(ASTRO_ROOT_AWAL) === '_astro'
  ? ASTRO_ROOT_AWAL
  : join(ASTRO_ROOT, 'dist', 'client', '_astro');
// Adapter Vercel baru menaruh entry di _functions/entry.mjs
// (layout lama: functions/_render.func/entry.mjs).
const ENTRY = [
  join(ASTRO_ROOT, '.vercel', 'output', 'functions', '_render.func', 'entry.mjs'),
  join(ASTRO_ROOT, '.vercel', 'output', '_functions', 'entry.mjs'),
  join(ASTRO_ROOT, '.vercel', 'output', 'functions', '_render.func', '.vercel', 'output', 'server', 'entry.mjs'),
].find((p) => existsSync(p))
  || join(ASTRO_ROOT, '.vercel', 'output', 'functions', '_render.func', 'entry.mjs');
const DEV = (opsi.dev || 'http://127.0.0.1:13131').replace(/\/+$/, '');
const RUANG = opsi.ruang ? resolve(opsi.ruang) : [
  resolve(ASTRO_ROOT, '..', '..', 'ts-spaces', 'company-kasol-lokal'),
  resolve(ASTRO_ROOT, '..', 'ts-spaces', 'company-kasol-lokal'),
  join(homedir(), 'workspace', 'ts-spaces', 'company-kasol-lokal'),
].find((p) => existsSync(join(p, 'index.html')))
  || resolve(ASTRO_ROOT, '..', '..', 'ts-spaces', 'company-kasol-lokal');
const PG = join(RUANG, 'assets', 'pg');
const BACKUP = join(homedir(), 'workspace', 'tmp', `ruang-company-backup-${TOKEN}`);

for (const [nama, p] of [['kemasan Ruang (index.html)', join(RUANG, 'index.html')],
  ['folder chunk assets/pg', PG], ['hasil build _astro', ASTRO], ['manifest entry build', ENTRY]]) {
  if (!existsSync(p)) throw new Error(`${nama} tidak ketemu: ${p} — build dulu / cek --ruang --astro`);
}

/* esbuild/rollup: node_modules company-astro dulu, fallback idebisnis-astro */
function cariPaket(nama, penanda) {
  const kandidat = [
    join(ASTRO_ROOT, 'node_modules', nama),
    join(ASTRO_ROOT, '..', 'idebisnis-astro', 'node_modules', nama),
    join(homedir(), 'workspace', 'kasol', 'idebisnis-astro', 'node_modules', nama),
    join(homedir(), 'workspace', 'kasol-company-tahap1', 'idebisnis-astro', 'node_modules', nama),
  ];
  const ketemu = kandidat.find((p) => existsSync(join(p, penanda)));
  if (!ketemu) throw new Error(`${nama} tidak ketemu di node_modules company-astro maupun idebisnis-astro`);
  return ketemu;
}
const esbuild = require(cariPaket('esbuild', 'package.json'));
const { rollup } = await import(pathToFileURL(join(cariPaket('rollup', join('dist', 'es', 'rollup.js')), 'dist', 'es', 'rollup.js')).href);
console.log('token', TOKEN, '| dev', DEV, '| ruang', RUANG, '| astro', ASTRO_ROOT);

/* manifest build: /src/...?astro&type=script&... -> _astro/<file> */
const manifest = {};
for (const m of readFileSync(ENTRY, 'utf8').matchAll(/"(\/src\/[^"]+\?astro&type=script[^"]*)":"(_astro\/[^"]+)"/g)) {
  manifest[m[1]] = m[2].replace('_astro/', '');
}
console.log('manifest script', Object.keys(manifest).length);
if (!Object.keys(manifest).length) throw new Error('manifest script kosong — build dulu company-astro');

const indexLama = readFileSync(join(RUANG, 'index.html'), 'utf8');
const ROUTES = JSON.parse(indexLama.match(/var ROUTES = (\{.*?\});\n/s)[1]);
const paths = Object.keys(ROUTES); // urutan lama dipertahankan: stabil + alias tidak terbalik
console.log('rute lama', paths.length);

/* ---------- temukan detail artikel baru (C-01) ----------
 * ROUTES lama tidak pernah bertambah sendiri: slug yang terbit
 * sesudah kemas terakhir tidak punya chunk, padahal daftar
 * /artikel hasil kemas menautnya -> klik mendarat 404. Sumber
 * slug segar: tautan kartu di /artikel dev + sitemap.xml dev
 * (satu segmen sesudah /artikel/; kategori/tag dua segmen,
 * otomatis tersisih). Slug baru ditambah di akhir paths —
 * urutan rute lama tidak digeser. */
{
  const slugSegar = new Set();
  for (const sumber of ['/artikel', '/sitemap.xml']) {
    let r;
    try {
      r = await fetch(DEV + sumber);
    } catch (e) {
      throw new Error(`dev tidak terjangkau di ${DEV} (discovery ${sumber}): ${e.cause?.message || e.message} — jalankan dev company-astro port 13131 dulu`);
    }
    if (!r.ok) { console.log('discovery lewati', sumber, r.status); continue; }
    const teks = await r.text();
    for (const m of teks.matchAll(/\/artikel\/([a-z0-9][a-z0-9-]*)(?=["'<\s])/g)) slugSegar.add(m[1]);
  }
  const baru = [...slugSegar].filter((s) => !ROUTES['/artikel/' + s]);
  for (const slug of baru) {
    ROUTES['/artikel/' + slug] = ['artikel__' + slug, ''];
    paths.push('/artikel/' + slug);
  }
  console.log('slug artikel segar', slugSegar.size, '| rute detail baru ditambah', baru.length, baru);
  if (!slugSegar.size) throw new Error('discovery slug artikel kosong dari dev — berhenti sebelum menulis');
}

function transformBody(html) {
  const bm = html.match(/<body[^>]*>/);
  let body = html.slice(bm.index + bm[0].length, html.lastIndexOf('</body>'));
  body = body.replace(/<script(?![^>]*type="application\/(?:ld\+json|json)")[^>]*>[\s\S]*?<\/script>/g, '');
  body = body.replace(/<style[^>]*>[\s\S]*?<\/style>/g, '');
  body = body.replace(/\sdata-astro-source-(?:file|loc)="[^"]*"/g, '');
  body = body.replace(/href="\/(?!\/)/g, 'href="#/');
  return body.trim();
}

/* bundle classic dari entry build, cache per file */
const cacheBundle = new Map();
async function bundel(nama) {
  if (cacheBundle.has(nama)) return cacheBundle.get(nama);
  const b = await rollup({ input: join(ASTRO, nama), treeshake: { moduleSideEffects: false }, onwarn: () => {} });
  // inlineDynamicImports: chunk malas web (mis. kamus i18n yang
  // dynamic-import di client.ts) dilebur ke bundle classic Ruang;
  // tanpa ini output[0] saja yang diambil dan import() di Ruang
  // menunjuk berkas chunk yang tidak ikut dikemas.
  const { output } = await b.generate({ format: 'iife', inlineDynamicImports: true });
  const min = await esbuild.transform(output[0].code, { minify: true, target: 'es2020' });
  if (min.code.includes('import.meta')) throw new Error('import.meta tersisa di ' + nama);
  cacheBundle.set(nama, min.code);
  return min.code;
}
const cacheCss = new Map();
async function minCss(css) {
  if (cacheCss.has(css)) return cacheCss.get(css);
  const min = await esbuild.transform(css, { loader: 'css', minify: true });
  cacheCss.set(css, min.code);
  return min.code;
}

/* definisi bundle adaptasi Ruang dari chunk lama, verbatim (token diganti).
 * Chunk detail artikel BARU belum punya file lama: blueprint-adaptif
 * diwarisi dari chunk detail lama mana pun (definisi generik identik). */
function bundleLama(chunk, key) {
  let f = join(PG, chunk + '.js');
  if (!existsSync(f) && key === 'blueprint-adaptif.js' && chunk.startsWith('artikel__')) {
    const donor = readdirSync(PG).find((n) => n.startsWith('artikel__') && n.endsWith('.js')
      && readFileSync(join(PG, n), 'utf8').includes('KASOL_JS["blueprint-adaptif.js"]=function(){'));
    if (donor) { console.log('preserve blueprint-adaptif.js untuk', chunk, 'diwarisi dari', donor); f = join(PG, donor); }
  }
  if (!existsSync(f)) return null;
  const c = readFileSync(f, 'utf8');
  const mulai = c.indexOf(`KASOL_JS[${JSON.stringify(key)}]=function(){`);
  if (mulai < 0) return null;
  const sisa = c.slice(mulai);
  const akhir1 = sisa.indexOf('\nKASOL_JS[', 10);
  const akhir2 = sisa.indexOf('\nwindow.__KASOL_PG__[', 10);
  const akhir = [akhir1, akhir2].filter((x) => x > 0).sort((a, b) => a - b)[0];
  return gantiToken((akhir ? sisa.slice(0, akhir) : sisa).trim());
}

function slotCss(sumber) {
  if (sumber.endsWith('/src/styles/global.css')) return 's0';
  if (sumber.includes('/src/components/KartuArtikel.astro')) return 's1';
  const slug = sumber
    .replace(/^.*\/src\//, '')
    .replace(/\?astro.*$/, '')
    .replace(/\.(astro|css)$/, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase();
  return 'c-' + slug;
}

/* ---------- ambil semua rute dari dev (belum menulis apa pun) ---------- */
const halaman = {};
const dibuang = [], gagal = [];
for (const path of paths) {
  const [chunk, judulLama] = ROUTES[path];
  let r;
  try {
    r = await fetch(DEV + path);
  } catch (e) {
    throw new Error(`dev tidak terjangkau di ${DEV} (rute ${path}): ${e.cause?.message || e.message} — jalankan dev company-astro port 13131 dulu`);
  }
  if (r.status === 404 && path !== '/404' && path !== '/500') { dibuang.push(path); continue; }
  const html = await r.text();
  if (!/<body[ >]/.test(html)) { console.log('lewati non-html, chunk lama dipertahankan', path, r.status); halaman[path] = { chunk, judul: judulLama, pertahankan: true }; continue; }
  const judul = ((html.match(/<title>([^<]*)<\/title>/) || [])[1] || judulLama)
    .replaceAll('&amp;', '&').replaceAll('&quot;', '"').replaceAll('&#39;', "'");

  /* script module -> entry build */
  const js = [];
  for (const m of html.matchAll(/<script type="module" src="([^"]+)"/g)) {
    const src = m[1].replaceAll('&amp;', '&');
    if (!src.includes('type=script')) continue;
    const file = manifest[src];
    if (!file) { gagal.push(path + ' script tak terpetakan ' + src); continue; }
    if (!js.includes(file)) js.push(file);
  }
  /* script inline halaman (bukan head gtag/tema, bukan dev toolbar) */
  const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
    .map((m) => m[1])
    .filter((s) => !s.includes('googletagmanager') && !s.includes('mks-theme-v2') && !s.includes('__astro_dev_toolbar__'));
  /* CSS per sumber style */
  const styles = [], css = {};
  for (const m of html.matchAll(/<style data-vite-dev-id="([^"]+)">([\s\S]*?)<\/style>/g)) {
    const sumber = m[1].replaceAll('&amp;', '&');
    const sid = slotCss(sumber);
    if (!styles.includes(sid)) styles.push(sid);
    if (sid !== 's0' && sid !== 's1') css[sid] = await minCss(m[2]);
    else halaman['__css_' + sid] = await minCss(m[2]);
  }
  halaman[path] = { chunk, judul, js, inline, styles, css, body: transformBody(html) };
}
console.log('dibuang 404:', dibuang);
console.log('gagal:', gagal);
if (gagal.length) throw new Error('ada rute gagal, berhenti sebelum menulis chunk');
if (!halaman['__css_s0'] || !halaman['__css_s1']) throw new Error('CSS s0/s1 tidak ketemu');
if (!halaman['/'] || halaman['/'].pertahankan) throw new Error('beranda / tidak terambil dari dev');

/* ---------- bangun semua chunk + index di memori ---------- */
const perChunk = {};
for (const path of paths) {
  if (!halaman[path]) continue;
  const chunk = halaman[path].chunk;
  if (!chunk || halaman[path].pertahankan) continue; // beranda di dokumen awal; non-html dipertahankan
  (perChunk[chunk] = perChunk[chunk] || []).push(path);
}
const chunkHasil = new Map(); // chunk -> isi file hasil
const bundleRute = new Map(); // path -> teks bundle JS+inline rute itu (untuk assert)
for (const [chunk, ruteChunk] of Object.entries(perChunk)) {
  const path = ruteChunk[0];
  const h = halaman[path];
  let out = `/* Halaman ${path} — dimuat malas oleh router (classic script). Isi persis build/dev lokal terbaru company-astro, token ${TOKEN}. */\n` +
    'window.__KASOL_PG__=window.__KASOL_PG__||{};\nwindow.KASOL_JS=window.KASOL_JS||{};\n';
  const jsKeys = [...h.js];
  let bundleTeks = '';
  for (const nama of h.js) {
    const kode = await bundel(nama);
    bundleTeks += kode + '\n';
    out += `KASOL_JS[${JSON.stringify(nama)}]=function(){${kode}};\n`;
  }
  h.inline.forEach((kode, i) => {
    const key = 'inline-' + chunk + (h.inline.length > 1 ? '-' + i : '');
    jsKeys.push(key);
    bundleTeks += kode + '\n';
    out += `KASOL_JS[${JSON.stringify(key)}]=function(){(()=>{${kode}})()};\n`;
  });
  for (const key of PRESERVE) {
    const def = bundleLama(chunk, key);
    if (def) { jsKeys.push(key); out += def + '\n'; console.log('preserve', key, 'di', chunk); }
  }
  for (const p of ruteChunk) bundleRute.set(p, bundleTeks);
  const cssUrut = {};
  for (const sid of Object.keys(h.css).sort()) cssUrut[sid] = h.css[sid];
  const data = { styles: h.styles, css: cssUrut, js: jsKeys, html: h.body };
  out += `window.__KASOL_PG__[${JSON.stringify(path)}]=${JSON.stringify(data)};\n`;
  for (const alias of ruteChunk.slice(1)) {
    out += `window.__KASOL_PG__[${JSON.stringify(alias)}]=window.__KASOL_PG__[${JSON.stringify(path)}];\n`;
  }
  chunkHasil.set(chunk, out);
}

/* index: head lama (guard + s0/s1 segar) + body beranda segar +
 * router lama (token/routes/cache js baru) + bundle beranda segar */
const appMulai = indexLama.indexOf('<div id="kasol-app">');
const routerMulai = indexLama.indexOf('<style>#kasol-app');
const bundleMulai = indexLama.lastIndexOf('<script>\nvar KASOL_JS');
if (appMulai < 0 || routerMulai < 0 || bundleMulai < 0) throw new Error('penanda index lama tidak ketemu');
const beranda = halaman['/'];
let head = gantiToken(indexLama.slice(0, appMulai));
for (const sid of ['s0', 's1']) {
  const re = new RegExp(`(<style data-kasol="${sid}">)[\\s\\S]*?(</style>)`);
  if (!re.test(head)) throw new Error('style ' + sid + ' tidak ketemu di head lama');
  head = head.replace(re, (m, a, b) => a + halaman['__css_' + sid] + b);
}
/* CSS c-* beranda WAJIB ikut di head dokumen awal: beranda tidak
 * punya chunk (body inline di index, muat awal tidak memanggil
 * pasangStyles), jadi slot c-* yang hanya disimpan di
 * halaman['/'].css tidak pernah sampai ke browser — persis P0
 * modal kalkulator polos (KalkulatorLayanan).
 * Style c-* lama dibuang dulu (idempoten + tidak basi), lalu
 * yang segar disisipkan mengelilingi s1 mengikuti urutan
 * cascade daftar style beranda dari dev. */
head = head.replace(/<style data-kasol="c-[^"]*">[\s\S]*?<\/style>/g, '');
{
  const posisiS1 = beranda.styles.indexOf('s1');
  const slotC = beranda.styles.filter((sid) => beranda.css[sid]);
  const buatStyle = (sid) => `<style data-kasol="${sid}">${beranda.css[sid]}</style>`;
  const sebelumS1 = slotC.filter((sid) => posisiS1 < 0 || beranda.styles.indexOf(sid) < posisiS1)
    .map(buatStyle).join('');
  const sesudahS1 = slotC.filter((sid) => posisiS1 >= 0 && beranda.styles.indexOf(sid) > posisiS1)
    .map(buatStyle).join('');
  const reS1 = /<style data-kasol="s1">[\s\S]*?<\/style>/;
  if (!reS1.test(head)) throw new Error('style s1 tidak ketemu untuk sisipan CSS beranda');
  head = head.replace(reS1, (m) => sebelumS1 + m + sesudahS1);
  console.log('CSS beranda di head:', beranda.styles.join(' '));
}
let router = gantiToken(indexLama.slice(routerMulai, bundleMulai));
const routesBaru = {};
for (const p of paths) if (halaman[p]) routesBaru[p] = [halaman[p].chunk, halaman[p].judul];
if (!/var ROUTES = \{.*?\};\n/s.test(router)) throw new Error('var ROUTES tidak ketemu di router lama');
router = router.replace(/var ROUTES = \{.*?\};\n/s, 'var ROUTES = ' + JSON.stringify(routesBaru) + ';\n');
/* styles cache['/'] harus daftar style beranda LENGKAP, bukan
 * hanya s0/s1: pasangStyles mematikan (media="not all") semua
 * style data-kasol di luar daftar itu saat kembali ke beranda,
 * jadi slot c-* beranda di head akan ikut mati tanpa ini.
 * css tetap {} — isinya sudah tertanam di head, sama seperti
 * perlakuan s0/s1 selama ini. */
const reCacheBeranda = /cache\['\/'\] = \{ html: app\.innerHTML, styles: \[[^\]]*\], css: \{\}, js: \[[^\]]*\] \};/;
if (!reCacheBeranda.test(router)) throw new Error("cache['/'] beranda tidak ketemu di router lama");
router = router.replace(reCacheBeranda, () =>
  `cache['/'] = { html: app.innerHTML, styles: ${JSON.stringify(beranda.styles)}, css: {}, js: ${JSON.stringify(beranda.js)} };`);

let bundleBeranda = '<script>\nvar KASOL_JS = window.KASOL_JS || {};\n';
for (const nama of beranda.js) {
  bundleBeranda += `KASOL_JS[${JSON.stringify(nama)}]=function(){${await bundel(nama)}};\n`;
}
beranda.inline.forEach((kode, i) => {
  const key = 'inline-beranda' + (beranda.inline.length > 1 ? '-' + i : '');
  bundleBeranda += `KASOL_JS[${JSON.stringify(key)}]=function(){(()=>{${kode}})()};\n`;
});
bundleBeranda += '</script>\n</body></html>\n';
const indexBaru = head + '<div id="kasol-app">' + beranda.body + '</div>\n' + router + bundleBeranda;

/* ---------- assert: gagal = berhenti, BELUM ada yang ditulis ---------- */
const assertGagal = [];
const cek = (kondisi, pesan) => { if (!kondisi) assertGagal.push(pesan); };
const chunkDariRute = (path) => {
  const h = halaman[path];
  if (!h) return null;
  if (chunkHasil.has(h.chunk)) return chunkHasil.get(h.chunk);
  const f = join(PG, h.chunk + '.js'); // rute pertahankan: chunk lama
  return existsSync(f) ? readFileSync(f, 'utf8') : null;
};

/* 1. muat lainnya artikel ikut + akordeon filter tidak menimpa */
const bundleArtikel = bundleRute.get('/artikel') || '';
const chunkArtikel = chunkDariRute('/artikel') || '';
cek(bundleArtikel.includes('data-art-muat'),
  'bundle artikel tidak memuat handler muat lainnya (penanda data-art-muat dari src/logic/artikel.ts)');
// Akordeon filter sejak 25 Des 2026 hidup di bundle sumber
// (pasangFilterArtikel, penanda data-art-filter-btn), bukan lagi
// preserve art-akordeon di chunk lama — kemasan token
// 20261225artikelpanel2 sudah tidak memuat preserve itu.
cek(chunkArtikel.includes('data-art-filter-btn'),
  'handler akordeon filter hilang dari chunk artikel (penanda data-art-filter-btn)');

/* 2. CSS lama kartu blueprint tidak terbawa; CSS segar sidebar ada */
const cssBlueprintLama = /\.dtl-blueprint-foto[^{]*\{[^}]*aspect-ratio\s*:\s*(?:16\s*\/\s*9|21\s*\/\s*10|21\s*\/\s*8|21\s*\/\s*7)\b/;
const ruteDetailArtikel = paths.filter((p) => p.startsWith('/artikel/') && halaman[p] && !halaman[p].pertahankan);
cek(ruteDetailArtikel.length > 0, 'tidak ada rute detail artikel yang terambil dari dev');
let adaCssSidebarSegar = false;
for (const p of ruteDetailArtikel) {
  const isi = chunkDariRute(p) || '';
  cek(!cssBlueprintLama.test(isi),
    `CSS lama kartu blueprint terbawa di chunk ${halaman[p].chunk} (.dtl-blueprint-foto aspect-ratio lama)`);
  if (isi.includes('.dtl-blueprint-foto') && /aspect-ratio\s*:\s*auto/.test(isi)
    && halaman[p].styles.some((s) => s.includes('kartublueprintsidebar'))) adaCssSidebarSegar = true;
}
cek(adaCssSidebarSegar,
  'CSS segar KartuBlueprintSidebar tidak ketemu di chunk detail artikel (slot c-...kartublueprintsidebar + .dtl-blueprint-foto aspect-ratio:auto)');

/* 2b. C-01: setiap slug yang ditaut daftar artikel hasil kemas
 * punya rute+chunk (klik kartu tidak mendarat 404), dan tiap
 * chunk detail memuat bundle adaptasi blueprint-adaptif. */
const slugDaftar = [...new Set([...(halaman['/artikel']?.body || '')
  .matchAll(/href="#\/artikel\/([a-z0-9][a-z0-9-]*)"/g)].map((m) => m[1]))];
cek(slugDaftar.length > 0, 'daftar artikel hasil kemas tidak menaut slug detail apa pun');
for (const slug of slugDaftar) {
  cek(Boolean(routesBaru['/artikel/' + slug]) && chunkHasil.has('artikel__' + slug),
    `slug daftar artikel tanpa rute/chunk hasil kemas: ${slug} (klik kartu akan 404)`);
}
for (const p of ruteDetailArtikel) {
  cek((chunkDariRute(p) || '').includes('KASOL_JS["blueprint-adaptif.js"]'),
    `chunk detail ${halaman[p].chunk} tidak memuat preserve blueprint-adaptif.js`);
}
console.log('slug daftar artikel', slugDaftar.length, '| rute detail artikel', ruteDetailArtikel.length);

/* 3. script form ikut di chunk-nya masing-masing */
const FORM = [
  ['/booking-demo', '/api/booking-demo'],
  ['/artikel', '/api/langganan-artikel'],
  ['/klaim-garansi', '/api/klaim-garansi'],
  ['/rekrutmen', '/api/kirim-cv'],
];
for (const [path, penanda] of FORM) {
  cek((bundleRute.get(path) || '').includes(penanda),
    `bundle form ${path} tidak memuat penanda ${penanda} di chunk ${halaman[path]?.chunk || '(rute hilang)'}`);
}

/* 4. alamat API Ruang: www.kasirsolo.com minimal di satu chunk form */
const formBeralamatApi = FORM.filter(([path]) => (bundleRute.get(path) || '').includes('www.kasirsolo.com'));
cek(formBeralamatApi.length >= 1,
  'tidak ada bundle form yang memuat www.kasirsolo.com (src/logic/alamat-api.ts) — alamat API Ruang hilang');

/* 5. guard tetap, tanpa iframe/module di index hasil */
cek(head.includes('_guard.js'), '_guard.js tidak lagi dirujuk di head index hasil');
cek(!/<iframe[\s>]/i.test(indexBaru), 'index hasil memuat tag <iframe>');
cek(!/<script[^>]*type=["']module["']/i.test(indexBaru), 'index hasil memuat script type="module"');

/* 6. token baru terpasang, token lama habis di head/router */
cek(head.includes(TOKEN) && router.includes(TOKEN), 'token baru tidak terpasang di head/router');
const tokenSisa = [...(head + router).matchAll(/2026[0-9]{4}[a-z0-9]*/g)]
  .map((m) => m[0]).filter((t) => t !== TOKEN);
cek(tokenSisa.length === 0, `token lama tersisa di head/router: ${[...new Set(tokenSisa)].join(', ')}`);

/* 7. P0 kalkulator: semua slot CSS beranda tertanam di head
 * dokumen awal + terdaftar di styles cache['/'] router, dan
 * CSS modal kalkulator benar-benar ada di head (modal hidup
 * di Base semua halaman). Tombol pemanggilnya hanya di kartu
 * Custom halaman layanan (Amin 24 Des 2026 malam): tepat 1
 * per halaman layanan, 0 di beranda/direktori/portofolio,
 * CSS .tk-btn di chunk layanan. */
for (const sid of beranda.styles) {
  cek(head.includes(`<style data-kasol="${sid}">`),
    `slot CSS beranda ${sid} tidak tertanam di head index hasil`);
}
cek(router.includes(`styles: ${JSON.stringify(beranda.styles)}`),
  "styles cache['/'] router tidak sama daftar style beranda (pasangStyles akan mematikan CSS c-* beranda)");
for (const penanda of ['.km-modal', '.km-latar']) {
  cek(head.includes(penanda),
    `CSS ${penanda} kalkulator tidak ada di head index hasil (modal beranda akan polos)`);
}
const jumlahTombolKalk = (body) =>
  (String(body || '').match(/<button[^>]*data-buka-kalkulator/g) || []).length;
for (const rute of ['/', '/layanan/paketan-jasa', '/portfolio']) {
  cek(jumlahTombolKalk(halaman[rute]?.body) === 0,
    `tombol kalkulator masih ada di ${rute} (hanya boleh di kartu Custom halaman layanan)`);
}
const RUTE_LAYANAN_KALK = [
  '/layanan/webapp/company-profile', '/layanan/webapp/toko-online',
  '/layanan/webapp/sistem-kasir', '/layanan/webapp/sistem-booking',
  '/layanan/paketan-jasa/perbaikan-bug', '/layanan/paketan-jasa/katalog-whatsapp',
  '/layanan/paketan-jasa/jasa-ai', '/layanan/jasa-digital/optimasi-seo-website',
  '/layanan/jasa-digital/google-bisnis',
];
for (const rute of RUTE_LAYANAN_KALK) {
  cek(halaman[rute] && !halaman[rute].pertahankan,
    `halaman layanan ${rute} tidak terambil dari dev`);
  cek(jumlahTombolKalk(halaman[rute]?.body) === 1,
    `tombol kalkulator di ${rute} harus tepat 1 (kartu Custom), ketemu ${jumlahTombolKalk(halaman[rute]?.body)}`);
}
cek([...chunkHasil.values()].some((isi) => isi.includes('.tk-btn')),
  'CSS .tk-btn tombol kalkulator tidak ada di chunk mana pun (tombol kartu Custom akan polos)');

if (assertGagal.length) {
  console.error(`ASSERT GAGAL (${assertGagal.length}) — berhenti, tidak ada file yang ditulis:`);
  for (const p of assertGagal) console.error(' -', p);
  process.exit(1);
}
console.log('assert lolos: muat-lainnya+art-akordeon, CSS blueprint segar, form x4,',
  `www.kasirsolo.com di ${formBeralamatApi.map(([p]) => p).join('/')}, guard, tanpa iframe/module, token bersih,`,
  'CSS beranda lengkap di head + styles cache router (.km-modal/.km-latar ikut), tombol kalkulator 1x per layanan/0 di beranda-direktori-portofolio');

/* ---------- backup kemasan lama, baru menulis ---------- */
if (existsSync(BACKUP)) {
  console.log('backup token ini sudah ada, tidak ditimpa:', BACKUP);
} else {
  mkdirSync(join(BACKUP, 'assets'), { recursive: true });
  cpSync(join(RUANG, 'index.html'), join(BACKUP, 'index.html'));
  cpSync(PG, join(BACKUP, 'assets', 'pg'), { recursive: true });
  console.log('backup kemasan lama:', BACKUP,
    `(${readdirSync(join(BACKUP, 'assets', 'pg')).length} file chunk)`);
}

let totalChunk = 0;
for (const [chunk, out] of chunkHasil) {
  writeFileSync(join(PG, chunk + '.js'), out);
  totalChunk += out.length;
}
for (const p of dibuang) {
  const f = join(PG, ROUTES[p][0] + '.js');
  if (existsSync(f)) unlinkSync(f);
}
writeFileSync(join(RUANG, 'index.html'), indexBaru);
console.log('chunk ditulis', chunkHasil.size, 'total byte', totalChunk);
console.log('index', indexBaru.length, 'token', TOKEN, 'rute', Object.keys(routesBaru).length);
console.log('beranda js', beranda.js, 'inline', beranda.inline.length);
