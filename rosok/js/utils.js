/* =========================================================================
   KASIR SOLO - ROSOK
   utils.js — Utilities. No imports from app modules.
   ========================================================================= */
import { db } from './db.js';
import { SETTINGS, setSETTINGS } from './app-state.js';

// URL website dinamis — mengikuti domain aktif tempat aplikasi dibuka.
// Fallback ke domain produksi Vercel untuk kasus file:// atau origin kosong.
const DEFAULT_WEBSITE = 'https://kasir-rosok.vercel.app';
export function getWebsiteUrl(){
  const origin = (typeof window !== 'undefined' && window.location && window.location.origin) || '';
  if(origin && origin !== 'null' && !origin.startsWith('file:')) return origin;
  return DEFAULT_WEBSITE;
}

export function fmtRupiah(n){
  n = Math.round((n||0) * 100) / 100;
  return "Rp " + n.toLocaleString('id-ID', {minimumFractionDigits: 0, maximumFractionDigits: 2});
}

// Singkatan nominal HANYA untuk kartu statistik sempit (mis. kartu ringkasan
// laporan di ponsel 375px, 2 kolom): "Rp 999.999.999" tidak muat → "Rp 1 M".
//   < 1 juta            → penuh via fmtRupiah  (mis. "Rp -300.000" tetap utuh)
//   >= 1 juta           → "Rp 1,5 jt"   (maks 1 desimal)
//   >= 1 miliar         → "Rp 1,2 M"
//   >= 1 triliun        → "Rp 1,2 T"
// Nilai penuh tetap disediakan pemanggil lewat title/aria-label.
// JANGAN dipakai untuk nota/riwayat/kas — di sana nominal penuh wajib.
export function fmtRupiahShort(n){
  const v = Math.round((n||0) * 100) / 100;
  const abs = Math.abs(v);
  if(abs < 1e6) return fmtRupiah(v);
  const UNITS = [{f:1e12, s:'T'}, {f:1e9, s:'M'}, {f:1e6, s:'jt'}];
  const idx = UNITS.findIndex(u => abs >= u.f);
  let unit = UNITS[idx];
  let scaled = Math.round((v / unit.f) * 10) / 10;
  // 999,99 jt → 1 M (jangan "1.000 jt"); satuan terbesar tidak dinaikkan lagi.
  if(Math.abs(scaled) >= 1000 && idx > 0){
    unit = UNITS[idx - 1];
    scaled = Math.round((v / unit.f) * 10) / 10;
  }
  const num = Number.isInteger(scaled)
    ? scaled.toLocaleString('id-ID')
    : scaled.toLocaleString('id-ID', {minimumFractionDigits: 1, maximumFractionDigits: 1});
  return 'Rp ' + num + ' ' + unit.s;
}

// ── Kartu nominal sempit: pilih tingkat font / bentuk singkat ──────────────
// Dipakai kartu ringkasan Laporan (js/laporan.js). Font kartu = Plus Jakarta
// Sans 800 (style.css `.stat-card .val`), kelas tingkat = stat-sm/xs/xxs.
// PENTING: tingkat font di style.css memakai token --fs-* berbasis REM
// (--fs-22:1.375rem, --fs-18:1.125rem, --fs-15:.9375rem, --fs-13:.8125rem),
// jadi ukuran px-nya ikut FONT DASAR perangkat. Membandingkan dengan px tetap
// (22/18/15/13) membuat teks dinilai lebih sempit daripada kenyataan begitu
// pengguna memperbesar font OS/browser → kartu meluber (terukur di app asli:
// font dasar 18px, "Rp 350.000.000" = 143px > kotak 137px; font dasar 20px
// empat kartu meluber). Karena itu faktornya ditulis dalam rem.
const NOMINAL_FONT = '"Plus Jakarta Sans", sans-serif';
const TINGKAT_NOMINAL = [['', 1.125], ['stat-sm', 1.125], ['stat-xs', 0.9375], ['stat-xxs', 0.8125]]; // rem — sinkron style.css
// REVISI 2026-12-05 (permintaan pemilik: "angkanya terlalu gede… samakan dengan
// angka di kartu stok"): tingkat DASAR kartu KPI turun 1.375rem (22px) → 1.125rem
// (18px) = ukuran kartu Stok. Angka pertama dua-duanya 1.125rem dengan sengaja:
// '' = penuh @18px, 'stat-sm' = bentuk SINGKAT @18px (dulu penuh 22px → singkat 18px).
// Tanpa ini pengukur mengira kartu masih 22px, jadi nilai penuh yang sebenarnya
// muat di 18px akan salah dipaksa jadi "Rp 2,5 jt".
// Batas NYAMAN (desain): indeks terakhir di TINGKAT_NOMINAL yang masih layak
// untuk menampilkan nilai penuh. 1 = stat-sm (1.125rem). Di bawah itu angka
// panjang (12-15 karakter) tidak lagi dipaksa, diganti bentuk singkat.
const TINGKAT_NYAMAN_NOMINAL = 1;
const MARGIN_NOMINAL = 1; // px — cadangan pembulatan clientWidth; kanvas vs DOM terukur <=0,02px
const LEBAR_EM_NOMINAL = 0.607; // lebar rata-rata per em (hasil ukur font ini)

// Font dasar perangkat dalam px (dasar konversi rem→px, sama seperti CSS).
// Dibaca dari AKAR dokumen: nilainya berasal dari pengaturan perangkat/browser,
// bukan dari kelas yang baru dipasang, jadi tidak terkena masalah gaya basi.
export function akarFontPx(){
  if(typeof document === 'undefined' || !document.documentElement) return 16;
  const px = parseFloat(getComputedStyle(document.documentElement).fontSize);
  return Number.isFinite(px) && px > 0 ? px : 16;
}

// Lebar teks (px) pada bobot 800 ukuran `px`.
// Diukur lewat KANVAS, bukan elemen DOM: di dalam satu task Chrome belum
// menghitung ulang gaya setelah classList.add — terukur di Chrome headless,
// getComputedStyle dan scrollWidth masih nilai LAMA sampai 2 frame berlalu
// (22px/147px padahal kelas stat-sm sudah terpasang). Di sisi lain lebar KOTAK
// (clientWidth) andal seketika, karena kolom grid 1fr tidak bergantung isi.
// Kanvas tidak bergantung style-recalc → hasil langsung & deterministik.
let _ctxUkur = null;
export function lebarTeks(teks, px){
  const s = String(teks);
  const cadangan = s.length * px * LEBAR_EM_NOMINAL;
  if(typeof document === 'undefined' || !document.createElement) return cadangan;
  if(!_ctxUkur) _ctxUkur = document.createElement('canvas').getContext('2d');
  if(!_ctxUkur) return cadangan;
  _ctxUkur.font = '800 ' + px + 'px ' + NOMINAL_FONT;
  return _ctxUkur.measureText(s).width;
}

// Pilih tampilan nominal untuk lebar kotak `kotak` px pada font dasar
// `rootPx`. KOREKSI PEMILIK 2026-12-04: patokan bukan lagi "font terbesar yang
// masih muat", karena itu memaksa angka ratusan juta mengecil ke 15/13px dan
// justru terlihat tidak nyaman di layar kecil (iPhone SE). Urutannya sekarang:
//   1. nilai PENUH selama masih di tingkat NYAMAN (22px lalu 18px);
//   2. begitu tak muat di 18px → pakai bentuk SINGKAT (jt/M/T) pada 18px;
//   3. baru turun ke 15px lalu 13px, tetap bentuk singkat (batas desain akal);
//   4. nilai < 1 juta tak punya bentuk lebih pendek → turunkan font seperti
//      biasa (tanda minus selalu ikut, tidak pernah dibuang).
// Nilai penuh selalu tersedia di title + aria-label (lihat pasangNominalStat).
// Murni: `ukur` + `rootPx` disuntik agar bisa diuji tanpa browser.
export function muatNominal(penuh, singkat, kotak, ukur, rootPx = 16){
  const batas = kotak - MARGIN_NOMINAL;
  const nyaman = TINGKAT_NOMINAL.slice(0, TINGKAT_NYAMAN_NOMINAL + 1); // '' + stat-sm
  const kecil = TINGKAT_NOMINAL.slice(TINGKAT_NYAMAN_NOMINAL + 1);     // stat-xs + stat-xxs
  for(const [cls, rem] of nyaman){
    if(ukur(penuh, rem * rootPx) <= batas) return { teks: penuh, cls };
  }
  if(singkat !== penuh){
    // Bentuk singkat mulai dari tingkat NYAMAN, bukan dari yang terbesar —
    // supaya angka panjang tidak "dipaksa besar" hanya karena kebetulan muat.
    const clsN = nyaman[nyaman.length - 1][0];
    if(ukur(singkat, nyaman[nyaman.length - 1][1] * rootPx) <= batas) return { teks: singkat, cls: clsN };
    for(const [cls, rem] of kecil){
      if(ukur(singkat, rem * rootPx) <= batas) return { teks: singkat, cls };
    }
  } else {
    for(const [cls, rem] of kecil){
      if(ukur(penuh, rem * rootPx) <= batas) return { teks: penuh, cls };
    }
  }
  // Jaring terakhir: kotak sangat sempit / font dasar sangat besar — bentuk
  // singkat di tingkat terkecil (bisa sedikit meluber, tapi tetap terbaca).
  return { teks: singkat, cls: 'stat-xxs' };
}

// Pasang nominal ke satu kartu statistik: teks + kelas tingkat font. Nilai
// PENUH selalu tersedia di title & aria-label (tooltip + pembaca layar).
// Kartu yang layarnya belum tampil (clientWidth 0) dilewati — halaman Laporan
// dirender ulang saat dibuka (nav.js showScreen), jadi nilainya tetap dihitung.
export function pasangNominalStat(el, value){
  if(!el) return;
  const penuh = fmtRupiah(value);
  el.title = penuh;
  el.setAttribute('aria-label', penuh);
  el.classList.remove('stat-sm', 'stat-xs', 'stat-xxs');
  el.textContent = penuh;
  const kotak = el.clientWidth;
  if(!kotak) return;
  const pilih = muatNominal(penuh, fmtRupiahShort(value), kotak, lebarTeks, akarFontPx());
  if(pilih.cls) el.classList.add(pilih.cls);
  el.textContent = pilih.teks;
}

export function fmtKg(n){
  return (Math.round((n||0)*100)/100).toLocaleString('id-ID',{minimumFractionDigits:1, maximumFractionDigits:2}) + " kg";
}

export function fmtDate(d){
  d = new Date(d);
  return d.toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'}) + " " + d.toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'});
}

export function todayStr(){
  // Tanggal LOKAL (port kaki5 helpers.pure.todayStr) — dulu toISOString()
  // berbasis UTC: antara 00:00–07:00 WIB "hari ini" mundur satu hari
  // (ketahuan saat QA backdate Catat Kas tepat lewat tengah malam).
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
}

export function showLoading(text = 'Memproses...'){
  const overlay = document.getElementById('loadingOverlay');
  const textEl = document.getElementById('loadingText');
  if(textEl) textEl.textContent = text;
  if(overlay) overlay.classList.add('show');
}

export function hideLoading(){
  const overlay = document.getElementById('loadingOverlay');
  if(overlay) overlay.classList.remove('show');
}

export function escapeHtml(text){
  if(!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

export function formatInputRupiah(el) {
  let n = parseInt(el.value.replace(/\D/g,''), 10);
  if (isNaN(n)) n = 0;
  el.value = n.toLocaleString('id-ID');
}

export function unformatRupiah(formattedString) {
  return parseFloat(String(formattedString).replace(/\D/g,'')) || 0;
}

export function toast(msg){
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(()=>t.classList.remove('show'), 2200);
}

export async function getSetting(key, def){
  const row = await db.settings.get(key);
  return row ? row.value : def;
}

export async function setSetting(key, value){
  await db.settings.put({key, value});
  setSETTINGS({ ...SETTINGS, [key]: value }); // sinkronkan state in-memory agar UI langsung update
}

export function generateDeviceId(){
  const rand = 'xxxxxxxxxxxx4xxxyxxxxxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random()*16|0;
    const v = c === 'x' ? r : (r&0x3|0x8);
    return v.toString(16);
  });
  return 'DEV-' + rand.toUpperCase();
}

// ── Deteksi tipe browser & perangkat utk CRM (kolom clients) — port kaki5
// helpers.getDeviceInfo: murni parse userAgent, ramah offline.
export function getDeviceInfo(){
  const ua = String(navigator.userAgent || '');
  const uaLower = ua.toLowerCase();
  let browser = 'Lainnya';
  let browserMajor = '';
  const match = (re) => ua.match(re)?.[1] || '';
  if (/\bwv\b|; wv\)|webview/i.test(ua)) browser = 'WebView';
  else if (/Edg\//i.test(ua)) { browser = 'Edge'; browserMajor = match(/Edg\/(\d+)/i); }
  else if (/OPR\//i.test(ua)) { browser = 'Opera'; browserMajor = match(/OPR\/(\d+)/i); }
  else if (/SamsungBrowser\//i.test(ua)) { browser = 'Samsung Internet'; browserMajor = match(/SamsungBrowser\/(\d+)/i); }
  else if (/Firefox\//i.test(ua)) { browser = 'Firefox'; browserMajor = match(/Firefox\/(\d+)/i); }
  else if (/CriOS\//i.test(ua)) { browser = 'Chrome'; browserMajor = match(/CriOS\/(\d+)/i); }
  else if (/Chrome\//i.test(ua)) { browser = 'Chrome'; browserMajor = match(/Chrome\/(\d+)/i); }
  else if (/Safari\//i.test(uaLower) && !/chrome|android/i.test(uaLower)) { browser = 'Safari'; browserMajor = match(/Version\/(\d+)/i); }
  let os = 'Lainnya';
  if (/windows nt/i.test(ua)) os = 'Windows';
  else if (/android/i.test(ua)) os = 'Android';
  else if (/iphone|ipad|ipod/i.test(ua)) os = 'iOS';
  else if (/mac os x/i.test(ua)) os = 'macOS';
  else if (/linux/i.test(ua)) os = 'Linux';
  const isTablet = /ipad/i.test(ua) ||
    (/android/i.test(ua) && !/mobile/i.test(ua)) ||
    (navigator.maxTouchPoints > 1 && /tablet/i.test(ua)) ||
    (ua.includes('Macintosh') && navigator.maxTouchPoints > 1 && typeof window.orientation !== 'undefined');
  const isMobile = !isTablet && (
    /mobile/i.test(ua) ||
    /iphone|ipod|android.*mobile|iemobile|blackberry|opera mini/i.test(uaLower)
  );
  const deviceType = isTablet ? 'tablet' : (isMobile ? 'mobile' : 'desktop');
  const diagnosticUserAgent = ua.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 300);
  return { browser, browserMajor, os, deviceType, diagnosticUserAgent };
}

// Overlay yang TIDAK boleh ditutup dari UI (Escape) selama anggotanya aktif.
// Dipakai gerbang login #akunModal (port kaki5 HARD_GATE_OVERLAYS modal.js).
// CATATAN: ini hanya melarang penutupan DARI LUAR — closeSheet() sendiri tetap
// bebas dipanggil modul, dan itu jalur yang dipakai hideAkunLock() setelah
// login sukses. rosok tanpa backdrop-click-close, jadi Escape = satu-satunya
// penutup eksternal yang perlu dijaga.
export const HARD_GATE_OVERLAYS = new Set();

// ── TUMPUKAN OVERLAY (2026-11-10) ──────────────────────────────────────────
// Hanya overlay PALING ATAS yang memegang focus-trap Tab + listener Escape.
// Sebelumnya tiap overlay memasang handler sendiri: saat sheet S&K dibuka di
// ATAS gerbang login, dua trap Tab saling berebut fokus dan Escape ikut
// menutup gerbang di bawahnya — padahal gerbang wajib bertahan sampai
// login/daftar sukses. Fokus sebelum dibuka disimpan PER ID supaya menutup
// sheet mengembalikan kursor ke form login, bukan ke elemen yang sudah tak
// terlihat.
const _stack = [];     // id overlay terbuka, dari bawah ke atas
const _prevFocus = {}; // id → elemen fokus sebelum overlay dibuka
const _handlers = {};  // id → handler keydown yang sedang terpasang

const FOCUSABLE_SEL = 'a[href], area[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), iframe, [tabindex]:not([tabindex="-1"])';

function _focusables(el){ return Array.from(el.querySelectorAll(FOCUSABLE_SEL)); }

/** Lepas SEMUA handler, lalu pasang trap HANYA untuk puncak tumpukan. */
function _syncHandlers(){
  Object.keys(_handlers).forEach(id => {
    window.removeEventListener('keydown', _handlers[id]);
    delete _handlers[id];
  });
  const top = _stack[_stack.length - 1];
  if(!top) return;
  const el = document.getElementById(top);
  if(!el) return;
  const nodes = _focusables(el);
  const handler = function(e){
    if(e.key === 'Escape' && !HARD_GATE_OVERLAYS.has(top)){ closeSheet(top); return; }
    if(e.key === 'Tab'){
      if(nodes.length === 0){ e.preventDefault(); return; }
      const idx = nodes.indexOf(document.activeElement);
      if(e.shiftKey){ if(idx === 0 || document.activeElement === el){ e.preventDefault(); nodes[nodes.length - 1].focus(); } }
      else { if(idx === nodes.length - 1){ e.preventDefault(); nodes[0].focus(); } }
    }
  };
  _handlers[top] = handler;
  window.addEventListener('keydown', handler);
}

export function openOverlay(id){
  const el = document.getElementById(id);
  if(!el) return;
  if(_stack.indexOf(id) === -1){
    // simpan fokus SEBELUM dibuka — jangan ditimpa kalau overlay sudah
    // terbuka (buka ulang akan menyimpan fokus yang sudah di dalamnya).
    try{ _prevFocus[id] = document.activeElement; } catch(e){}
    _stack.push(id);
  }
  el.classList.add('show');
  const nodes = _focusables(el);
  if(nodes.length) nodes[0].focus();
  _syncHandlers();
}

export function closeSheet(id){
  const el = document.getElementById(id);
  if(el) el.classList.remove('show');
  const at = _stack.indexOf(id);
  if(at !== -1) _stack.splice(at, 1);
  _syncHandlers();   // turunkan trap ke overlay di bawahnya (kalau ada)
  const prev = _prevFocus[id];
  delete _prevFocus[id];
  try{
    if(prev && prev.isConnected) prev.focus();
  }catch(e){ /* elemen sudah lepas dari DOM — biarkan */ }
}
