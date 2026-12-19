// ==================== REGION PICKER — API Wilayah Indonesia ====================
// Data: https://github.com/emsifa/api-wilayah-indonesia (static JSON, tanpa key).
// Struktur rantai: Provinsi → Kabupaten → Kecamatan → Desa
// Path (dicoba berurutan ke tiap BASE):
//   /provinces.json                 (semua provinsi)
//   /regencies/{provinsiId}.json    (kabupaten per provinsi)
//   /districts/{kabupatenId}.json   (kecamatan per kabupaten)
//   /villages/{kecamatanId}.json    (desa per kecamatan)
//
// FIX v172: repo emsifa direstrukturisasi upstream (2026-09-05, PR #43) — path lama
// `master/static/api` hilang (404) sehingga kabupaten/kecamatan/desa mati total.
// Kini multi-BASE: utama = domain resmi baru www.emsifa.com (200 JSON, CORS terbuka),
// cadangan = raw cabang gh-pages. Fetch ber-timeout agar UI tak menggantung, dan
// hasil fetch DIPERSIST ke localStorage agar picker alamat tetap jalan offline
// setelah sekali online (dulu hanya provinsi yang ber-fallback lokal).
// LOCAL FALLBACK: provinces.json tersimpan di assets/region/provinces.json
//
// BUG FIX: loadDesa() sekarang dipanggil saat inisialisasi prefill modal,
//          sehingga desa terpilih otomatis ter-load saat modal dibuka.
import { escapeHtml, showToast } from './helpers.js';

const BASES = [
  'https://www.emsifa.com/api-wilayah-indonesia/api',
  'https://raw.githubusercontent.com/emsifa/api-wilayah-indonesia/gh-pages/api'
];
const LOCAL_BASE = './assets/region';
const cache = {};
const CACHE_KEY = 'kaki5-region-cache-v1';
const FETCH_TIMEOUT_MS = 12000;

// Muat cache persisten dari sesi sebelumnya (cache korup / tanpa localStorage = abaikan).
try {
  const _raw = localStorage.getItem(CACHE_KEY);
  if (_raw) Object.assign(cache, JSON.parse(_raw));
} catch (e) { /* lanjut dengan cache memori saja */ }

function persistCache() {
  try {
    // Batasi 60 entri terakhir (villages terbesar; data wilayah statis, aman dipangkas).
    const keys = Object.keys(cache);
    const trimmed = {};
    for (const k of keys.slice(-60)) trimmed[k] = cache[k];
    localStorage.setItem(CACHE_KEY, JSON.stringify(trimmed));
  } catch (e) { /* kuota penuh: cukup cache memori */ }
}

function fetchWithTimeout(url) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
  return fetch(url, { signal: ctrl.signal }).finally(() => clearTimeout(t));
}

// M5 (audit 2026-09-05): peta penggantian di bawah salah — karakter dimapping
// ke dirinya sendiri (& → &, < → <…) sehingga esc() tidak mengganti apa pun.
// Pakai escapeHtml dari helpers.js (satu implementasi, tidak duplikasi).
function esc(s) {
  return escapeHtml(String(s == null ? '' : s));
}

async function getJson(path) {
  const key = 'kaki5-region:' + path;
  if (cache[key]) return cache[key];

  // Provinsi: fallback lokal dulu (satu-satunya level yang dibundel — offline-safe).
  if (path === '/provinces.json') {
    try {
      const r = await fetchWithTimeout(LOCAL_BASE + path);
      if (r.ok) {
        const j = await r.json();
        cache[key] = j;
        persistCache();
        return j;
      }
    } catch (e) {
      console.warn('[REGION] Fallback lokal provinsi gagal, coba remote');
    }
  }

  // Coba tiap BASE berurutan (www.emsifa.com → raw gh-pages) sampai ada yang sukses.
  let lastErr = null;
  for (const base of BASES) {
    try {
      const r = await fetchWithTimeout(base + path);
      if (r.ok) {
        const j = await r.json();
        cache[key] = j;
        persistCache();
        return j;
      }
      lastErr = new Error('region ' + r.status);
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new Error('region: semua sumber wilayah gagal');
}

export function getProvinces()   { return getJson('/provinces.json'); }
export function getKabupaten(provId) { return getJson('/regencies/' + provId + '.json'); }
export function getKecamatan(kabId)  { return getJson('/districts/' + kabId + '.json'); }
export function getDesa(kecId)       { return getJson('/villages/' + kecId + '.json'); }

// Nilai tersimpan/cloud bisa beda format dari opsi emsifa: id bertitik
// ("33.16.09") atau id kosong tapi nama terisi (baris lama). Cocokkan id
// digit-saja dulu, lalu nama ternormalisasi — jangan sampai wilayah yang
// sudah ada di cloud tampil kosong hanya karena formatnya beda.
function normRegionId(v) { return String(v == null ? '' : v).replace(/\D/g, ''); }
function normRegionName(v) { return String(v == null ? '' : v).toUpperCase().replace(/[^A-Z0-9]/g, ''); }
function findRegionItem(items, selectedId, selectedName) {
  const id = normRegionId(selectedId);
  if (id) {
    const byId = items.find(i => normRegionId(i.id) === id);
    if (byId) return byId;
  }
  const name = normRegionName(selectedName);
  if (name) return items.find(i => normRegionName(i.name) === name) || null;
  return null;
}

function fill(sel, items, placeholder, selectedId, selectedName) {
  const matched = findRegionItem(items, selectedId, selectedName);
  sel.innerHTML =
    '<option value="">' + esc(placeholder) + '</option>' +
    items.map(i =>
      '<option value="' + esc(i.id) + '"' + (matched && String(i.id) === String(matched.id) ? ' selected' : '') + '>' +
      esc(i.name) + '</option>'
    ).join('');
  if (matched) sel.value = String(matched.id);
  return matched;
}

/**
 * Wiring rantai 4 dropdown.
 * @param {Object} opts
 *  - provSel/kabSel/kecSel/desaSel: element ATAU id string.
 *  - state: objek referensi berisi nilai awal ({provinsi_id, provinsi, ...}),
 *    sekaligus tempat hasil dibaca setelah user memilih.
 */
export function setupRegionPicker({ provSel, kabSel, kecSel, desaSel, state }) {
  const pEl = typeof provSel === 'string' ? document.getElementById(provSel) : provSel;
  const kEl = typeof kabSel  === 'string' ? document.getElementById(kabSel)  : kabSel;
  const cEl = typeof kecSel  === 'string' ? document.getElementById(kecSel)  : kecSel;
  const dEl = typeof desaSel === 'string' ? document.getElementById(desaSel) : desaSel;
  if (!pEl || !kEl || !cEl) return;
  if (!state) state = {};

  // ── Loaders ────────────────────────────────────────────────────────────────
  // `sel` = snapshot nilai terpilih semua level ({kabId, kabName, kecId,
  // kecName, desaId, desaName}) yang diteruskan BERJENJANG sampai desa.
  // Bug 2026-12-19: loadKab memanggil loadKec(selectKab) tanpa meneruskan
  // kecamatan terpilih, jadi sesudah pull profil cloud yang lengkap,
  // Kota terisi tapi Kecamatan + Desa tampil kosong ("Pilih Kecamatan").
  // `gen` menjaga rantai lama (init/pull) tidak menimpa pilihan user yang
  // lebih baru saat fetch-nya selesai belakangan.
  // State + generasi rantai disimpan di elemen supaya setup ulang pada
  // elemen yang sama (listener lama tetap terpasang) tidak menulis ke
  // objek state basi.
  pEl._regionState = state;
  const chain = pEl._regionChain || (pEl._regionChain = { gen: 0 });
  const curState = () => pEl._regionState || state;

  function resetBelow(level) {
    if (level <= 1) { kEl.innerHTML = '<option value="">Pilih Kota / Kabupaten</option>'; kEl.disabled = true; }
    if (level <= 2) { cEl.innerHTML = '<option value="">Pilih Kecamatan</option>'; cEl.disabled = true; }
    if (level <= 3 && dEl) { dEl.innerHTML = '<option value="">Pilih Desa / Kelurahan</option>'; dEl.disabled = true; }
  }

  async function loadKab(provId, sel = {}, gen = chain.gen) {
    try {
      const items = await getKabupaten(provId);
      if (gen !== chain.gen) return;
      const matched = fill(kEl, items, 'Pilih Kota / Kabupaten', sel.kabId, sel.kabName);
      kEl.disabled = false;
      if (matched) {
        // Kanonkan state ke id/nama opsi (format cloud bisa beda) supaya
        // simpan ulang menulis nilai yang sama, bukan mengosongkannya.
        curState().kabkota_id = String(matched.id);
        curState().kabkota = matched.name;
        await loadKec(matched.id, sel, gen);
      } else {
        // Belum dipilih / nilai tersimpan tak ketemu di daftar: tampilan
        // bawah dikosongkan, tapi state tersimpan TIDAK dihapus.
        resetBelow(2);
      }
    } catch (e) {
      if (gen !== chain.gen) return;
      kEl.innerHTML = '<option value="">Kota tidak tersedia</option>';
      // Audit toast 2026-09-07: inline "tidak tersedia" tidak menjelaskan
      // penyebab (offline) & tanpa petunjuk retry.
      showToast('⚠️ Daftar wilayah gagal dimuat — cek internet lalu pilih ulang', 'warning', 4000);
    }
  }

  async function loadKec(kabId, sel = {}, gen = chain.gen) {
    if (!kabId) { resetBelow(2); return; }
    try {
      const items = await getKecamatan(kabId);
      if (gen !== chain.gen) return;
      const matched = fill(cEl, items, 'Pilih Kecamatan', sel.kecId, sel.kecName);
      cEl.disabled = false;
      if (matched) {
        curState().kecamatan_id = String(matched.id);
        curState().kecamatan = matched.name;
        if (dEl) await loadDesa(matched.id, sel, gen);
      } else {
        resetBelow(3);
      }
    } catch (e) {
      if (gen !== chain.gen) return;
      cEl.innerHTML = '<option value="">Kecamatan tidak tersedia</option>';
    }
  }

  async function loadDesa(kecId, sel = {}, gen = chain.gen) {
    if (!kecId || !dEl) { resetBelow(3); return; }
    try {
      const items = await getDesa(kecId);
      if (gen !== chain.gen) return;
      const matched = fill(dEl, items, 'Pilih Desa / Kelurahan', sel.desaId, sel.desaName);
      dEl.disabled = false;
      if (matched) {
        curState().desa_id = String(matched.id);
        curState().desa = matched.name;
      }
    } catch (e) {
      if (gen !== chain.gen) return;
      dEl.innerHTML = '<option value="">Desa tidak tersedia</option>';
    }
  }

  // ── Inisialisasi / refresh: prefill semua level dari state ────────────────
  // Dipanggil saat setup DAN tiap fillSettingsForm mendapati state wilayah
  // berubah (mis. pull profil cloud selesai SESUDAH picker terpasang dengan
  // state kosong) — tanpa refresh ini, DOM select tidak pernah mengikuti
  // nilai hasil pull.
  async function refreshRegionPicker() {
    const gen = ++chain.gen;
    const sel = {
      provId: curState().provinsi_id, provName: curState().provinsi,
      kabId: curState().kabkota_id, kabName: curState().kabkota,
      kecId: curState().kecamatan_id, kecName: curState().kecamatan,
      desaId: curState().desa_id, desaName: curState().desa
    };
    pEl.innerHTML = '<option value="">Memuat provinsi...</option>';
    try {
      const provs = await getProvinces();
      if (gen !== chain.gen) return;
      const matched = fill(pEl, provs, 'Pilih Provinsi', sel.provId, sel.provName);
      pEl.disabled = false;
      if (matched) {
        curState().provinsi_id = String(matched.id);
        curState().provinsi = matched.name;
        await loadKab(matched.id, sel, gen);
      } else {
        resetBelow(1);
      }
    } catch (e) {
      if (gen !== chain.gen) return;
      pEl.innerHTML = '<option value="">Gagal memuat wilayah (cek internet)</option>';
    }
  }
  refreshRegionPicker();
  try {
    Object.defineProperty(state, 'refreshRegionPicker', {
      value: refreshRegionPicker, configurable: true, writable: true
    });
  } catch (_){ state.refreshRegionPicker = refreshRegionPicker; }

  // ── Event listeners ────────────────────────────────────────────────────────

  // Guard idempoten: jangan pasang listener berulang bila setupRegionPicker dipanggil
  // lagi pada elemen yang sama (kebocoran listener; pola rosok v66).
  if (pEl.dataset.regionWired !== '1') {
    pEl.dataset.regionWired = '1';
    pEl.addEventListener('change', () => {
      const st = curState();
      st.provinsi_id = pEl.value;
      const o = pEl.selectedOptions[0];
      st.provinsi = pEl.value && o ? o.textContent : '';
      st.kabkota_id = st.kabkota = st.kecamatan_id = st.kecamatan = st.desa_id = st.desa = '';
      if (pEl.value) loadKab(pEl.value, {}, ++chain.gen);
      else { chain.gen++; resetBelow(1); }
    });
  }

  if (kEl.dataset.regionWired !== '1') {
    kEl.dataset.regionWired = '1';
    kEl.addEventListener('change', () => {
      const st = curState();
      st.kabkota_id = kEl.value;
      const o = kEl.selectedOptions[0];
      st.kabkota = kEl.value && o ? o.textContent : '';
      st.kecamatan_id = st.kecamatan = st.desa_id = st.desa = '';
      if (kEl.value) loadKec(kEl.value, {}, ++chain.gen);
      else { chain.gen++; resetBelow(2); }
    });
  }

  if (cEl.dataset.regionWired !== '1') {
    cEl.dataset.regionWired = '1';
    cEl.addEventListener('change', () => {
      const st = curState();
      st.kecamatan_id = cEl.value;
      const o = cEl.selectedOptions[0];
      st.kecamatan = cEl.value && o ? o.textContent : '';
      st.desa_id = st.desa = '';
      if (cEl.value && dEl) loadDesa(cEl.value, {}, ++chain.gen);
      else { chain.gen++; resetBelow(3); }
    });
  }

  if (dEl && dEl.dataset.regionWired !== '1') {
    dEl.dataset.regionWired = '1';
    dEl.addEventListener('change', () => {
      const st = curState();
      st.desa_id = dEl.value;
      const o = dEl.selectedOptions[0];
      st.desa = dEl.value && o ? o.textContent : '';
    });
  }

  return state;
}
