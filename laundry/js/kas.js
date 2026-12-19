// ==================== KAS (ESM) — Item 5(b) ====================
// Buka/tutup kas + shift laci (port pola kaki5 js/kas.js).
// Penyimpanan TETAP `DB.kas` + `DB.kasShift` (localStorage `ksldry_db_v2`,
// pola laundry) — JANGAN pindah ke Dexie (Dexie masih cermin, Item 2).
// Aritmetika di kas.logic.js (murni); DOM + DB di sini.
//
// CATATAN BATAS (2026-12-06): renderer inline (`renderKasCard`,
// `openBukaKas`, `bukaKas`, `openCatatKas`, `catatKas`, `tutupKas`,
// `saveFiturKas`, `addKasEntry`, `removeKasByOrder` di index.html) MASIH
// menjadi implementasi yang dipakai `init()` — skrip klasik dieksekusi saat
// parse, SEBELUM modul ESM dimuat, jadi blok inline itu belum bisa dihapus
// tanpa mengubah boot menjadi modul. Modul ini adalah lapisan gerbang +
// penegak: baca segar tiap panggil, cache shift, watcher gerbang halaman
// Jualan, dan jembatan `window._ksr_kas` yang dipakai dispatcher app.js.
// Perilaku inline & modul membaca DB yang SAMA (LaundryCore.getDB()), jadi
// tidak ada split-brain: saklar & shift yang ditulis satu sisi langsung
// terlihat sisi lain.
import { setOpenShift } from './app-state.js';
import { showToast } from './helpers.js';
import { hitungKasSistem, rekapShift, validateModalAwal, validateKasNominal, durasiStr } from './kas.logic.js';

// ---- Akses DB (sumber kebenaran: DB in-memory + localStorage) ----
function _db() {
  try {
    if (window.LaundryCore && typeof window.LaundryCore.getDB === 'function') return window.LaundryCore.getDB();
  } catch (_) {}
  return null;
}
function _saveDB() {
  try { if (window.LaundryCore && typeof window.LaundryCore.saveDB === 'function') window.LaundryCore.saveDB(); } catch (_) {}
}
function _toast(msg) {
  try { if (typeof window.toast === 'function') window.toast(msg); else showToast(msg, 'info', 2200); } catch (_) {}
}

// ---- Saklar fitur (pola kaki5 konvensi 11) ----
// (a) WAJIB baca DB tiap dipanggil — jangan cache; IndexedDB/localStorage
//     dipakai bersama antar tab, cache yang menyimpang membuka gerbang POS
//     diam-diam (bug kaki5 2026-09-04). `_fiturKas` hanya fallback bila baca
//     gagal; gagal baca tanpa pernah sukses = AKTIF (lebih aman memaksa buka
//     kas daripada kehilangan modal awal).
// (b) Saklar disinkronkan dari DB di awal loadSettings() —
//     `fillPayOptionsToggles()` (index.html) membaca fiturKasAktif() segar
//     tiap Pengaturan dibuka; settings.js loadSettings() memanggil
//     fillSettingsForm() → fillPayOptionsToggles() (lihat laporan Item 5).
let _fiturKas = null;
export function fiturKasAktif() {
  try {
    const db = _db();
    if (db && db.settings) { _fiturKas = db.settings.fiturKas !== false; return _fiturKas; }
  } catch (e) { console.warn('[KAS] baca fiturKas gagal:', e && e.message ? e.message : e); }
  if (_fiturKas === null) _fiturKas = true;
  return _fiturKas;
}
// Dipanggil SETELAH nilai tersimpan (saveFiturKas), supaya tampilan langsung
// berubah tanpa reload. Bukan sumber kebenaran — lihat fiturKasAktif().
export function setFiturKasAktif(v) { _fiturKas = !!v; }

// ---- Status shift ----
export function getActiveShift() {
  const db = _db();
  if (!db) return null;
  const list = Array.isArray(db.kasShift) ? db.kasShift.filter(k => k && k.status === 'buka') : [];
  // Bila lebih dari satu (dua tab/perangkat), pakai yang TERAKHIR dibuka.
  const sh = list.length ? list[list.length - 1] : null;
  setOpenShift(sh);
  return sh;
}
export async function refreshShiftCache() { return getActiveShift(); }
export function isKasOpen() { return !!getActiveShift(); }

export function kasEntries(shift) {
  const db = _db();
  const sh = shift || getActiveShift();
  if (!db || !sh) return [];
  return (Array.isArray(db.kas) ? db.kas : []).filter(e => e && e.shiftId === sh.id);
}

export function kasSistem(shift) {
  const sh = shift || getActiveShift();
  if (!sh) return 0;
  return hitungKasSistem(sh.modalAwal, kasEntries(sh)).sistem;
}

// ---- Gerbang POS (dipakai dispatcher + pos.js) ----
// true = boleh jualan (fitur mati ATAU shift terbuka); false = blokir.
export function bolehJualan() {
  if (!fiturKasAktif()) return true;
  return !!getActiveShift();
}

// ---- Aksi (dipakai dispatcher; renderer modal tetap inline) ----
export function openBukaKasModal(pesan) {
  if (!fiturKasAktif()) { _toast('Fitur buka/tutup kas sedang dimatikan di Pengaturan ⚙️'); return; }
  // Kas yang sudah dibuka dan belum ditutup TETAP terbuka — modal buka
  // tidak muncul lagi dan shift tidak dobel (perintah pemilik 19 Des 2026).
  if (getActiveShift()) { _toast('Kas sudah terbuka — tutup dulu sebelum membuka shift baru'); return; }
  if (typeof window.openBukaKas === 'function') window.openBukaKas(pesan || '');
}

export function bukaKas() {
  const input = document.getElementById('modalAwalVal');
  const check = validateModalAwal(input ? input.value : '');
  if (!check.ok) { _toast(check.message); return; }
  if (getActiveShift()) { _toast('Kas sudah dibuka'); return; }
  const db = _db();
  if (!db) { _toast('Data belum siap — coba lagi'); return; }
  db.kasShift = Array.isArray(db.kasShift) ? db.kasShift : [];
  const uid = (typeof window.uid === 'function') ? window.uid('ks') : ('ks' + Date.now().toString(36));
  db.kasShift.push({ id: uid, status: 'buka', waktuBuka: Date.now(), modalAwal: check.value });
  _saveDB();
  refreshShiftCache();
  if (typeof window.closeModal === 'function') window.closeModal();
  if (typeof window.renderKasCard === 'function') window.renderKasCard();
  if (typeof window.renderDashboard === 'function') window.renderDashboard();
  _toast('✅ Kas dibuka — selamat bekerja!');
}

export function catatKas() {
  const tipeEl = document.querySelector('#kasTipe .pay-chip.active');
  const tipe = tipeEl ? tipeEl.dataset.t : 'masuk';
  const nominalEl = document.getElementById('kasNominal');
  const ketEl = document.getElementById('kasKet');
  const check = validateKasNominal(nominalEl ? nominalEl.value : '');
  if (!check.ok) { _toast(check.message); return; }
  const db = _db();
  const sh = getActiveShift();
  if (!db || !sh) { _toast('Buka kas dulu sebelum mencatat'); return; }
  db.kas = Array.isArray(db.kas) ? db.kas : [];
  const uid = (typeof window.uid === 'function') ? window.uid('kk') : ('kk' + Date.now().toString(36));
  db.kas.push({ id: uid, shiftId: sh.id, waktu: Date.now(), tipe, jumlah: check.value, keterangan: ketEl ? ketEl.value.trim() : '', refOrderId: null });
  _saveDB();
  if (typeof window.closeModal === 'function') window.closeModal();
  if (typeof window.renderKasCard === 'function') window.renderKasCard();
  if (typeof window.renderDashboard === 'function') window.renderDashboard();
  _toast('Kas ' + tipe + ' dicatat');
}

export function tutupKas() {
  const sh = getActiveShift();
  if (!sh) return;
  const r = rekapShift(sh, kasEntries(sh));
  const fmt = (typeof window.fmtRp === 'function') ? window.fmtRp : (n => 'Rp' + Math.round(n || 0).toLocaleString('id-ID'));
  const msg = 'Modal ' + fmt(r.modalAwal) + ' · Masuk order ' + fmt(r.masukOrder) + ' · Masuk manual ' + fmt(r.masukManual) + ' · Keluar ' + fmt(r.keluar) + ' → Kas sistem akhir ' + fmt(r.akhir) + '. Tutup shift sekarang?';
  const doClose = () => {
    const db = _db();
    const semuaBuka = db && Array.isArray(db.kasShift) ? db.kasShift.filter(k => k && k.status === 'buka') : [sh];
    for (const s2 of semuaBuka) {
      const r2 = rekapShift(s2, kasEntries(s2));
      s2.status = 'tutup';
      s2.waktuTutup = Date.now();
      s2.rekap = { masukOrder: r2.masukOrder, masukManual: r2.masukManual, keluar: r2.keluar, akhir: r2.akhir };
    }
    _saveDB();
    refreshShiftCache();
    if (typeof window.renderKasCard === 'function') window.renderKasCard();
    if (typeof window.renderDashboard === 'function') window.renderDashboard();
    _toast('✅ Kas ditutup — rekap tersimpan');
  };
  // Konfirmasi via confirm.js bila tersedia, kalau tidak langsung tutup
  // (perilaku inline lama memakai confirmDialog).
  if (typeof window._ksr_confirmShow === 'function') {
    window._ksr_confirmShow('Tutup Kas?', msg, 'Ya, Tutup').then(ok => { if (ok) doClose(); });
  } else if (typeof window.confirmDialog === 'function') {
    window.confirmDialog('Tutup Kas?', msg, 'Ya, Tutup', doClose);
  } else { doClose(); }
}

// Saklar Pengaturan → simpan ke DB (JANGAN PERNAH hapus baris kasShift user
// saat fitur dimatikan — shift terbuka harus bisa ditutup setelah fitur
// nyala lagi; baris shift hanya berubah status lewat tutupKas()).
export function saveFiturKas() {
  const toggle = document.getElementById('fiturKasToggle');
  if (!toggle) return;
  const on = !!toggle.checked;
  const db = _db();
  if (db && db.settings) { db.settings.fiturKas = on; _saveDB(); }
  setFiturKasAktif(on);
  const desc = document.getElementById('fiturKasDesc');
  if (desc) desc.textContent = on ? 'Laci punya modal awal; order diblok kalau kas belum dibuka' : 'Nonaktif — order bebas tanpa perlu buka kas';
  if (typeof window.renderKasCard === 'function') window.renderKasCard();
  _toast(on ? 'Fitur kas diaktifkan' : 'Fitur kas dimatikan');
}

// ---- Watcher gerbang kas (pola kaki5 v181) ----
// `bukaKasModal` BUKAN hard gate: Escape/backdrop/navigasi boleh menutup.
// Selama masih di halaman Jualan (view-kasir aktif) tanpa shift terbuka,
// watcher menegakkan ulang modal buka-kas (debounce 80 ms). Modal inline
// laundry tinggal di #modalBackdrop generik, jadi yang diamati adalah class
// backdrop + view aktif, bukan satu elemen modal khusus.
let _kasGateWatcher = null;
let _kasGateTimer = null;
export function armKasGateWatcher() {
  if (_kasGateWatcher || typeof MutationObserver === 'undefined') return;
  const backdrop = document.getElementById('modalBackdrop');
  if (!backdrop) return;
  _kasGateWatcher = new MutationObserver(() => {
    if (_kasGateTimer) clearTimeout(_kasGateTimer);
    _kasGateTimer = setTimeout(() => {
      try {
        const diKasir = !!(document.getElementById('view-kasir') && document.getElementById('view-kasir').classList.contains('active'));
        const modalTerbuka = backdrop.classList.contains('open');
        if (!diKasir || modalTerbuka) return;
        if (fiturKasAktif() && !getActiveShift()) openBukaKasModal('Buka kas dulu sebelum menerima order.');
      } catch (_) { /* kondisi tak terbaca — masuk Jualan berikutnya menegakkan */ }
    }, 80);
  });
  _kasGateWatcher.observe(backdrop, { attributes: true, attributeFilter: ['class'] });
  // Sekali saat boot: bila langsung mendarat di kasir tanpa shift, tegakkan.
  try {
    const diKasir = !!(document.getElementById('view-kasir') && document.getElementById('view-kasir').classList.contains('active'));
    if (diKasir && fiturKasAktif() && !getActiveShift()) openBukaKasModal('Buka kas dulu sebelum menerima order.');
  } catch (_) {}
}

// Ringkasan shift untuk kartu Beranda / laporan (dipakai dispatcher bila perlu).
export function ringkasanShift() {
  const sh = getActiveShift();
  if (!sh) return null;
  const h = hitungKasSistem(sh.modalAwal, kasEntries(sh));
  return { shift: sh, ...h, durasi: durasiStr(Date.now() - (Number(sh.waktuBuka) || Date.now())) };
}

/** Riwayat shift kas (terbaru dulu) untuk kartu kas / laporan. */
export function riwayatKas(limit) {
  const db = _db();
  const list = db && Array.isArray(db.kasShift) ? db.kasShift.slice() : [];
  list.sort((a, b) => (Number(b.waktuBuka) || 0) - (Number(a.waktuBuka) || 0));
  return list.slice(0, limit || 10).map(sh => ({ shift: sh, ...rekapShift(sh, kasEntries(sh)) }));
}
