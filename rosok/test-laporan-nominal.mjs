#!/usr/bin/env node
/**
 * test-laporan-nominal.mjs — guard tampilan nominal kartu statistik laporan.
 *
 * Tes MURNI: tanpa browser, tanpa Supabase, TANPA akses data user (IndexedDB
 * tidak dibuka — `Dexie` di-stub karena db.js memakainya sebagai global dari
 * <script src="dexie.min.js">, bukan import).
 *
 *   1. fmtRupiah  TIDAK berubah (format penuh tetap sama di seluruh app)
 *   2. fmtRupiahShort: nilai < 1 juta tetap penuh, di atasnya jt/M/T
 *      (maks 1 desimal, panjang hasil dibatasi → pasti muat di kartu sempit)
 *   3. muatNominal: nilai PENUH hanya selama masih di tingkat NYAMAN (22px
 *      lalu 18px). Begitu tak muat di 18px, pakai bentuk SINGKAT (jt/M/T) di
 *      tingkat nyaman itu — angka panjang tidak dipaksa mengecil ke 15/13px
 *      (koreksi pemilik 2026-12-04: ukuran angka harus nyaman di iPhone SE,
 *      bukan sekadar "yang terbesar masih muat"). Tanda minus tak pernah hilang.
 *   4. invariant sumber: kartu nominal laporan lewat pasangNominalStat,
 *      nilai penuh dipasang di title + aria-label, kelas tingkat font ada,
 *      serta rule CSS pengunci lebar kartu tetap ada.
 *
 * Jalankan dari folder rosok/:   node test-laporan-nominal.mjs
 * (Exit 1 bila ada kasus gagal — pola test-receipt-privacy.mjs.)
 */
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
let failed = 0;
const ok = (name, cond, extra = '') => {
  if (cond) { console.log(`✓ ${name}`); return; }
  failed++;
  console.error(`✗ ${name}${extra ? ' — ' + extra : ''}`);
};

globalThis.Dexie = class {
  constructor(name) { this.name = name; }
  version() { return { stores() { return {}; } }; }
};

const { fmtRupiah, fmtRupiahShort, muatNominal, lebarTeks, akarFontPx } = await import('./js/utils.js');

// Pengukur tiruan: lebar rata-rata 0,607 em/karakter (angka nyata hasil ukur
// kanvas font Plus Jakarta Sans 800 di robot harness; lihat laporan).
const ukur = (teks, px) => String(teks).length * px * 0.607;

// ── 1. fmtRupiah tidak berubah (dipakai nota/riwayat/kas) ──────────────────
ok('fmtRupiah: 0 → "Rp 0"', fmtRupiah(0) === 'Rp 0', fmtRupiah(0));
ok('fmtRupiah: -300000 → "Rp -300.000"', fmtRupiah(-300000) === 'Rp -300.000', fmtRupiah(-300000));
ok('fmtRupiah: 1234567.891 → "Rp 1.234.567,89"',
  fmtRupiah(1234567.891) === 'Rp 1.234.567,89', fmtRupiah(1234567.891));
ok('fmtRupiah: 999999999 → "Rp 999.999.999"',
  fmtRupiah(999999999) === 'Rp 999.999.999', fmtRupiah(999999999));

// ── 2. fmtRupiahShort — nilai kecil tetap penuh (regresi kartu Laba) ───────
ok('short: -300000 tetap penuh "Rp -300.000"', fmtRupiahShort(-300000) === 'Rp -300.000', fmtRupiahShort(-300000));
ok('short: 0 → "Rp 0"', fmtRupiahShort(0) === 'Rp 0', fmtRupiahShort(0));
ok('short: 999999 tetap penuh "Rp 999.999"', fmtRupiahShort(999999) === 'Rp 999.999', fmtRupiahShort(999999));
ok('short: -999999 tetap penuh "Rp -999.999"', fmtRupiahShort(-999999) === 'Rp -999.999', fmtRupiahShort(-999999));
ok('short: undefined/NaN → "Rp 0"',
  fmtRupiahShort(undefined) === 'Rp 0' && fmtRupiahShort(NaN) === 'Rp 0',
  fmtRupiahShort(undefined) + ' / ' + fmtRupiahShort(NaN));
ok('short: 1000000 → "Rp 1 jt"', fmtRupiahShort(1000000) === 'Rp 1 jt', fmtRupiahShort(1000000));
ok('short: 1500000 → "Rp 1,5 jt"', fmtRupiahShort(1500000) === 'Rp 1,5 jt', fmtRupiahShort(1500000));
ok('short: -1000000 → "Rp -1 jt"', fmtRupiahShort(-1000000) === 'Rp -1 jt', fmtRupiahShort(-1000000));
ok('short: 123456789 → "Rp 123,5 jt"', fmtRupiahShort(123456789) === 'Rp 123,5 jt', fmtRupiahShort(123456789));
ok('short: -123456789 → "Rp -123,5 jt"', fmtRupiahShort(-123456789) === 'Rp -123,5 jt', fmtRupiahShort(-123456789));
ok('short: 12500000 → "Rp 12,5 jt"', fmtRupiahShort(12500000) === 'Rp 12,5 jt', fmtRupiahShort(12500000));
ok('short: 999999999 → "Rp 1 M" (bukan "1.000 jt")',
  fmtRupiahShort(999999999) === 'Rp 1 M', fmtRupiahShort(999999999));
ok('short: -999999999 → "Rp -1 M"', fmtRupiahShort(-999999999) === 'Rp -1 M', fmtRupiahShort(-999999999));
ok('short: 1000000000 → "Rp 1 M"', fmtRupiahShort(1000000000) === 'Rp 1 M', fmtRupiahShort(1000000000));
ok('short: 1250000000 → "Rp 1,3 M"', fmtRupiahShort(1250000000) === 'Rp 1,3 M', fmtRupiahShort(1250000000));
ok('short: 300000000 → "Rp 300 jt"', fmtRupiahShort(300000000) === 'Rp 300 jt', fmtRupiahShort(300000000));
ok('short: 999999999999 → "Rp 1 T" (bukan "1.000 M")',
  fmtRupiahShort(999999999999) === 'Rp 1 T', fmtRupiahShort(999999999999));
ok('short: 1500000000000 → "Rp 1,5 T"', fmtRupiahShort(1500000000000) === 'Rp 1,5 T', fmtRupiahShort(1500000000000));

const CONTOH = [-999999999999, -123456789, -300000, -999999, 0, 999999, 1000000,
  2500000, 99999999, 123456789, 999999999, 1000000000, 9876543210, 999999999999,
  1500000000000, 12345678912345];

// Panjang hasil selalu dibatasi → tidak mungkin meluber di kartu 2 kolom.
let worst = '';
for (const v of CONTOH) {
  const s = fmtRupiahShort(v);
  if (s.length > worst.length) worst = s;
}
ok('short: panjang hasil maksimum <= 12 karakter', worst.length <= 12, `${worst} (${worst.length})`);
// Kartu tersempit yang didukung (320px) menyisakan ±109px → bentuk singkat
// pada font terkecil (0,8125rem = 13px saat font dasar 16px) WAJIB muat.
let worstShort = 0;
for (const v of CONTOH) worstShort = Math.max(worstShort, ukur(fmtRupiahShort(v), 13));
ok('short: bentuk singkat @13px selalu muat di kotak 109px',
  worstShort <= 109, `${Math.round(worstShort * 100) / 100}px`);

// ── 3. muatNominal — nilai penuh hanya di tingkat NYAMAN, lalu singkat ─────
// (a) Tangga eksak: pengukur linear 1 em/karakter supaya batas tiap tingkat
//     pasti. Penuh "Rp -300.000" = 11 karakter → 18/18/15/13px = 198/198/165/143.
//     REVISI 2026-12-05 (permintaan pemilik: angka KPI terlalu besar, samakan dengan
//     kartu Stok): tingkat dasar turun 22px → 18px, jadi '' dan 'stat-sm' sama-sama
//     18px — '' = nilai penuh, 'stat-sm' = bentuk singkat @18px.
//     Singkat "Rp 0" = 4 karakter → 18/15/13px = 72/60/52. Batas = kotak - 1px.
const ukurLinear = (teks, px) => String(teks).length * px;
const PANJANG = fmtRupiah(-300000);
const SINGKAT_UJI = 'Rp 0';
const pil = (kotak) => muatNominal(PANJANG, SINGKAT_UJI, kotak, ukurLinear);
ok('muatNominal: kotak longgar → nilai penuh tanpa kelas tingkat',
  pil(243).cls === '' && pil(243).teks === PANJANG);
ok('muatNominal: 242px → nilai penuh di tingkat dasar 18px',
  pil(242).cls === '' && pil(242).teks === PANJANG);
ok('muatNominal: 199px → nilai penuh di tingkat dasar 18px (batas pas)', pil(199).cls === '' && pil(199).teks === PANJANG);
ok('muatNominal: 198px → GANTI ke bentuk singkat di stat-sm (bukan full 15px)',
  pil(198).cls === 'stat-sm' && pil(198).teks === SINGKAT_UJI);
ok('muatNominal: 73px → bentuk singkat tetap di stat-sm', pil(73).cls === 'stat-sm' && pil(73).teks === SINGKAT_UJI);
ok('muatNominal: 72px → bentuk singkat turun ke stat-xs', pil(72).cls === 'stat-xs' && pil(72).teks === SINGKAT_UJI);
ok('muatNominal: 61px → bentuk singkat di stat-xs', pil(61).cls === 'stat-xs');
ok('muatNominal: 60px → bentuk singkat di stat-xxs', pil(60).cls === 'stat-xxs');
ok('muatNominal: 53px → masih stat-xxs (batas desain terkecil)', pil(53).cls === 'stat-xxs');
ok('muatNominal: 51px → jaring terakhir tetap bentuk singkat, bukan crash',
  pil(51).cls === 'stat-xxs' && pil(51).teks === SINGKAT_UJI);
// (a2) Nilai < 1 juta tidak punya bentuk lebih pendek → font yang turun,
//      satu-satunya jalur yang masih mengecilkan nilai penuh (disengaja).
ok('muatNominal: -300.000 @170px → penuh di stat-xs (tak ada bentuk singkat)',
  muatNominal(PANJANG, PANJANG, 170, ukurLinear).teks === PANJANG
  && muatNominal(PANJANG, PANJANG, 170, ukurLinear).cls === 'stat-xs');
ok('muatNominal: -300.000 @140px → jaring terakhir stat-xxs, teks tetap penuh',
  muatNominal(PANJANG, PANJANG, 140, ukurLinear).teks === PANJANG
  && muatNominal(PANJANG, PANJANG, 140, ukurLinear).cls === 'stat-xxs');

// (b) Kasus nyata (metrik 0,607 em/karakter = angka ukur font asli; kotak
//     375px = 137px, 320px = 109px). Hanya kasus yang tahan galat metrik.
const kasus = [
  [-300000, 137, '', 'Rp -300.000'],              // < 1 juta: tetap penuh di 18px (revisi 2026-12-05)
  [-300000, 109, 'stat-xs', 'Rp -300.000'],       // ... 320px: turun (tak ada bentuk lebih pendek)
  [2500000, 137, '', 'Rp 2.500.000'],             // jutaan pendek: penuh masih muat di 18px
  [560300000, 137, 'stat-sm', 'Rp 560,3 jt'],     // ratusan juta: SINGKAT, font tetap nyaman
  [-560300000, 137, 'stat-sm', 'Rp -560,3 jt'],   // ... minus wajib ikut
  [560300000, 109, 'stat-xs', 'Rp 560,3 jt'],     // ... 320px: singkat, satu tingkat turun
  [123456789, 137, 'stat-sm', 'Rp 123,5 jt'],
  [999999999, 137, 'stat-sm', 'Rp 1 M'],
  [0, 137, '', 'Rp 0'],
  [999999, 137, '', 'Rp 999.999'],
  [999999, 200, '', 'Rp 999.999']
];
for (const [nilai, kotak, clsHarap, teksHarap] of kasus) {
  const p = muatNominal(fmtRupiah(nilai), fmtRupiahShort(nilai), kotak, ukur);
  ok(`muatNominal(${nilai} @${kotak}px) → "${teksHarap}" [${clsHarap || 'val fs18'}]`,
    p.cls === clsHarap && p.teks === teksHarap, `dapat "${p.teks}" [${p.cls}]`);
}

// (b2) FONT DASAR perangkat. Tingkat memakai token rem di style.css, jadi px =
//      rem × font dasar; pada font dasar 18-20px teks jadi lebih LEBAR daripada
//      hitungan px tetap. Regresi nyata (app asli 2026-12-04, sebelumnya px
//      tetap): font dasar 18px → "Rp 350.000.000" 143px di kotak 137px =
//      meluber; font dasar 20px → empat kartu meluber.
const REM = { '': 1.125, 'stat-sm': 1.125, 'stat-xs': 0.9375, 'stat-xxs': 0.8125 }; // '' = 18px sejak 2026-12-05
const URUT = ['', 'stat-sm', 'stat-xs', 'stat-xxs'];
const lebarPilihan = (p, rootPx) => ukur(p.teks, REM[p.cls] * rootPx);
const NILAI_BESAR = 350000000;
const p16 = muatNominal(fmtRupiah(NILAI_BESAR), fmtRupiahShort(NILAI_BESAR), 137, ukur, 16);
const p18 = muatNominal(fmtRupiah(NILAI_BESAR), fmtRupiahShort(NILAI_BESAR), 137, ukur, 18);
const p20 = muatNominal(fmtRupiah(NILAI_BESAR), fmtRupiahShort(NILAI_BESAR), 137, ukur, 20);
for (const [nama, p, rootPx] of [['16px', p16, 16], ['18px', p18, 18], ['20px', p20, 20]]) {
  ok(`muatNominal: hasilnya muat di kotak 137px @font dasar ${nama}`,
    lebarPilihan(p, rootPx) <= 136,
    `"${p.teks}" [${p.cls || 'val fs18'}] = ${Math.round(lebarPilihan(p, rootPx) * 100) / 100}px`);
}
ok('muatNominal: @font dasar 16/18/20 nominal ratusan juta pakai bentuk SINGKAT',
  [p16, p18, p20].every((p) => p.teks === fmtRupiahShort(NILAI_BESAR)),
  `"${p16.teks}" / "${p18.teks}" / "${p20.teks}"`);
ok('muatNominal: ratusan juta tetap di tingkat NYAMAN (stat-sm), bukan 15/13px',
  [p16, p18, p20].every((p) => p.cls === 'stat-sm'),
  `[${p16.cls || 'fs18'}] [${p18.cls || 'fs18'}] [${p20.cls || 'fs18'}]`);
ok('muatNominal: ratusan juta tidak dipaksa nilai penuh (hindari angka raksasa)',
  [p16, p18, p20].every((p) => p.cls !== ''));
ok('akarFontPx: tanpa DOM (Node) → 16 (fallback aman)',
  akarFontPx() === 16, String(akarFontPx()));

// (c) Jaminan umum, tak bergantung metrik & font dasar: hasil selalu muat bila
//     ada yang muat; tanda minus tak pernah hilang; angka panjang tidak dipaksa
//     ke tingkat kecil demi nilai penuh; bentuk singkat dipakai begitu tingkat
//     nyaman tak cukup; tingkat tidak pernah naik saat font dasar diperbesar.
const KOTAK = [60, 109, 137, 200, 400, 1200];
const AKAR = [14, 16, 18, 20, 24];
let gagalMuat = 0, gagalTanda = 0, gagalPaksaKecil = 0, gagalSingkatTelat = 0, gagalMonoton = 0;
for (const v of CONTOH) {
  const penuh = fmtRupiah(v), singkat = fmtRupiahShort(v);
  for (const kotak of KOTAK) {
    let idxSebelumnya = -1;
    for (const rootPx of AKAR) {
      const p = muatNominal(penuh, singkat, kotak, ukur, rootPx);
      const lebar = lebarPilihan(p, rootPx);
      const muatPenuhNyaman = ukur(penuh, REM['stat-sm'] * rootPx) <= kotak - 1;
      const muatSingkatNyaman = ukur(singkat, REM['stat-sm'] * rootPx) <= kotak - 1;
      const adaYangMuat = muatPenuhNyaman
        || URUT.some((c) => ukur(singkat, REM[c] * rootPx) <= kotak - 1);
      if (!adaYangMuat) {
        // kotak ekstrem: apa pun tak muat → jaring terakhir, cukup pastikan
        // yang dipakai memang bentuk singkat (bukan teks lain)
        if (p.teks !== singkat) gagalMuat++;
      } else if (lebar > kotak - 1) {
        gagalMuat++;
      }
      // Tidak boleh menampilkan nilai penuh di 15/13px kalau ada bentuk singkat
      // (itu justru yang dikeluhkan: angka panjang dipaksa mengecil).
      if (penuh !== singkat && p.teks === penuh && (p.cls === 'stat-xs' || p.cls === 'stat-xxs')) {
        gagalPaksaKecil++;
      }
      // Kalau bentuk singkat sudah muat di tingkat nyaman, hasil wajib memakainya
      // (bukan turun lebih kecil dari yang perlu).
      if (penuh !== singkat && !muatPenuhNyaman && muatSingkatNyaman && p.cls !== 'stat-sm') gagalSingkatTelat++;
      if (v < 0 && !p.teks.includes('-')) gagalTanda++;
      const idx = URUT.indexOf(p.cls);
      if (idxSebelumnya >= 0 && idx < idxSebelumnya) gagalMonoton++;
      idxSebelumnya = idx;
    }
  }
}
ok('muatNominal: hasil selalu muat bila ada tingkat/bentuk yang muat (5 font dasar)',
  gagalMuat === 0, `${gagalMuat} kasus`);
ok('muatNominal: nilai negatif tak pernah kehilangan tanda minus', gagalTanda === 0, `${gagalTanda} kasus`);
ok('muatNominal: nilai penuh tidak pernah dipaksa ke 15/13px bila singkatan tersedia',
  gagalPaksaKecil === 0, `${gagalPaksaKecil} kasus`);
ok('muatNominal: bentuk singkat dipakai begitu tingkat nyaman tak cukup',
  gagalSingkatTelat === 0, `${gagalSingkatTelat} kasus`);
ok('muatNominal: font dasar makin besar → tingkat tidak pernah naik', gagalMonoton === 0, `${gagalMonoton} kasus`);

// lebarTeks: di Node (tanpa DOM) memakai cadangan 0,607 em/karakter.
ok('lebarTeks: cadangan non-browser wajar (Rp -300.000 @22px ≈ 146,9px)',
  Math.abs(lebarTeks('Rp -300.000', 22) - 146.9) < 0.2, String(lebarTeks('Rp -300.000', 22)));

// ── 4. Invariant sumber ────────────────────────────────────────────────────
const laporan = await readFile(join(here, 'js', 'laporan.js'), 'utf8');
const utils = await readFile(join(here, 'js', 'utils.js'), 'utf8');
const css = await readFile(join(here, 'style.css'), 'utf8');
const html = await readFile(join(here, 'index.html'), 'utf8');
const dashboard = await readFile(join(here, 'js', 'dashboard.js'), 'utf8');

const ID_NOMINAL = ['lapBeli', 'lapJual', 'lapPengeluaran', 'lapLaba', 'lapUtang', 'lapPiutang', 'lapKasHarian'];
for (const id of ID_NOMINAL) {
  ok(`laporan.js: ${id} lewat setNominalStat`, new RegExp(`setNominalStat\\('${id}'`).test(laporan));
  ok(`index.html: kartu ${id} ada`, html.includes(`id="${id}"`));
}
ok("laporan.js: tidak ada lagi setEl('lapLaba', …) (jalur lama)",
  !/setEl\('lapLaba'/.test(laporan) && !/setEl\('lapBeli'/.test(laporan));
ok('laporan.js: setNominalStat delegasi ke pasangNominalStat (utils.js)',
  /pasangNominalStat\(document\.getElementById\(id\), value\)/.test(laporan)
  && /import \{[^}]*pasangNominalStat[^}]*\} from '\.\/utils\.js'/.test(laporan));
ok('laporan.js: tidak lagi mengukur lebar sendiri (logika pilih tingkat di utils.js)',
  !/scrollWidth/.test(laporan) && !/fmtRupiahShort/.test(laporan));

ok('utils.js: pasangNominalStat memasang title + aria-label nilai penuh',
  /\.title = penuh/.test(utils) && /setAttribute\('aria-label', penuh\)/.test(utils));
ok('utils.js: nominal penuh dari fmtRupiah (bukan hitungan baru)',
  /const penuh = fmtRupiah\(value\)/.test(utils));
ok('utils.js: nilai penuh dipasang dulu, lalu hasil pilihan (penuh/singkat)',
  /el\.textContent = penuh;/.test(utils) && /el\.textContent = pilih\.teks;/.test(utils));
ok('utils.js: ada batas NYAMAN eksplisit (angka panjang tak dipaksa mengecil)',
  /const TINGKAT_NYAMAN_NOMINAL = 1;/.test(utils) && /TINGKAT_NOMINAL\.slice\(0, TINGKAT_NYAMAN_NOMINAL \+ 1\)/.test(utils));
// Blok nominal = dari NOMINAL_FONT sampai sebelum fmtKg. Komentar dibuang dulu
// (di sana justru ada penjelasan mengapa getComputedStyle/scrollWidth TIDAK
// dipakai).
const blokNominal = utils.slice(utils.indexOf('const NOMINAL_FONT'), utils.indexOf('export function fmtKg'))
  .replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
ok('utils.js: pengukuran nominal lewat kanvas (measureText), bukan pembacaan DOM',
  /measureText/.test(blokNominal) && !/scrollWidth|offsetWidth/.test(blokNominal));
// getComputedStyle hanya untuk AKAR dokumen (font dasar perangkat — nilainya
// tidak berubah karena kelas yang baru dipasang). Membacanya pada elemen kartu
// terbukti basi dalam satu task.
ok('utils.js: getComputedStyle hanya dipakai untuk font dasar akar dokumen',
  /getComputedStyle\(document\.documentElement\)\.fontSize/.test(blokNominal)
  && (blokNominal.match(/getComputedStyle/g) || []).length === 1,
  String((blokNominal.match(/getComputedStyle/g) || []).length));
ok('utils.js: tingkat nominal ditulis dalam rem (ikut font dasar perangkat)',
  /TINGKAT_NOMINAL = \[\['', 1\.125\], \['stat-sm', 1\.125\], \['stat-xs', 0\.9375\], \['stat-xxs', 0\.8125\]\]/.test(utils));
ok('utils.js: tingkat rem itu SAMA dengan token --fs-* di style.css',
  /--fs-22:1\.375rem/.test(css) && /--fs-18:1\.125rem/.test(css)
  && /--fs-15:\.9375rem/.test(css) && /--fs-13:\.8125rem/.test(css));
ok('utils.js: pasangNominalStat memakai lebarTeks + akarFontPx()',
  /muatNominal\(penuh, fmtRupiahShort\(value\), kotak, lebarTeks, akarFontPx\(\)\)/.test(utils));
ok('utils.js: cadangan panjang "jt/M/T" tetap ada',
  /export function fmtRupiahShort/.test(utils) && /export function lebarTeks/.test(utils)
  && /export function muatNominal/.test(utils) && /export function pasangNominalStat/.test(utils)
  && /export function akarFontPx/.test(utils));
for (const tier of ['stat-sm', 'stat-xs', 'stat-xxs']) {
  ok(`style.css: .stat-card .val.${tier} ada`, css.includes(`.stat-card .val.${tier}`));
}
// Rule pengunci lebar: tanpa ini clientWidth ikut membesar dengan isi sehingga
// pengukuran jadi sirkular (terukur: 205px vs 137px saat teks memang panjang).
ok('style.css: rule min-width kartu stat kini mencakup laporan + dashboard (revisi 2026-12-04)',
  /#screen-laporan \.stat-grid \.stat-card, #screen-dashboard \.stat-grid \.stat-card\{min-width:0;\}/.test(css)
  && /#screen-laporan \.stat-grid \.stat-card \.val, #screen-dashboard \.stat-grid \.stat-card \.val\{min-width:0;\}/.test(css));
ok('style.css: rule min-width tetap hanya 2 baris (tak menyebar ke selector lain)',
  (css.match(/#screen-laporan \.stat-grid[^{]*\{min-width:0;\}/g) || []).length === 2);
// Revisi 2026-12-04: kartu uang beranda (Kas/Beli/Jual) ikut mekanisme laporan
// — pasangNominalStat (bentuk singkat jt/M/T + nilai penuh di title/aria).
ok('dashboard.js: pasangNominalStat diimpor dari utils.js',
  /import \{[^}]*pasangNominalStat[^}]*\} from '\.\/utils\.js'/.test(dashboard));
ok('dashboard.js: statKas lewat pasangNominalStat',
  /pasangNominalStat\(document\.getElementById\('statKas'\), saldo\)/.test(dashboard));
ok('dashboard.js: statBeliHariIni lewat pasangNominalStat',
  /pasangNominalStat\(document\.getElementById\('statBeliHariIni'\), beliHariIni\)/.test(dashboard));
ok('dashboard.js: statJualHariIni lewat pasangNominalStat',
  /pasangNominalStat\(document\.getElementById\('statJualHariIni'\), jualHariIni\)/.test(dashboard));
ok('dashboard.js: fitStat tersisa hanya untuk statStok (bukan kartu uang)',
  /fitStat\('statStok'\)/.test(dashboard) && !/forEach\(fitStat\)/.test(dashboard));
ok('style.css: logo overlay update di tengah card (align-self:center)',
  /\.lock-overlay img\{[^}]*align-self:center/.test(css));

// ── Bukti tampilan (untuk audit Verifier / laporan) ────────────────────────
console.log('\nKartu nominal laporan — hasil muatNominal (kotak 375px=137px, 320px=109px):');
for (const v of [-300000, 2500000, 560300000, -560300000, 123456789, 999999999, -300000]) {
  const p137 = muatNominal(fmtRupiah(v), fmtRupiahShort(v), 137, ukur);
  const p109 = muatNominal(fmtRupiah(v), fmtRupiahShort(v), 109, ukur);
  console.log(`  ${String(v).padStart(13)} → 375px: "${p137.teks}" [${p137.cls || 'val fs18'}]`
    + ` · 320px: "${p109.teks}" [${p109.cls || 'val fs18'}]`
    + ` · penuh "${fmtRupiah(v)}" selalu di title/aria-label`);
}

console.log('\nFont dasar perangkat besar (kotak 137px = kartu 375px, "Rp 350.000.000"):');
for (const rootPx of [16, 18, 20, 22]) {
  const p = muatNominal(fmtRupiah(NILAI_BESAR), fmtRupiahShort(NILAI_BESAR), 137, ukur, rootPx);
  console.log(`  font dasar ${String(rootPx).padStart(2)}px → "${p.teks}" [${p.cls || 'val fs18'}]`
    + ` = ${Math.round(lebarPilihan(p, rootPx) * 100) / 100}px (kotak 137px)`);
}

if (failed) { console.error(`\n✗ ${failed} kasus GAGAL`); process.exit(1); }
console.log('\n✓ Semua guard nominal kartu laporan lulus');
