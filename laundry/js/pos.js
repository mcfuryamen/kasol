// ==================== POS (FACADE + ORKESTRASI) — Item 5(f) ====================
// Facade POS laundry (pola kaki5 js/pos.js): re-export logic/ui/sync +
// orkestrasi checkout berantai (kuota lisensi → kas shift → stok).
// Checkout & render grid/keranjang MASIH inline di index.html (dipakai
// init() saat parse); facade ini dipakai dispatcher app.js + validasi
// inline checkout — SATU jalur gerbang, bukan dua.
export { lineTotal, hitungTotalCart, bisaDijual, validasiTambah, validasiCheckout, gerbangCheckout, infoPembayaranOrder, hitungPembayaran } from './pos.logic.js';
export { saveCart, loadCart, clearCartStorage, listHeld, tahanOrder, bukaHeld, hapusHeld, selesaikanHeld, lupakanHeldAktif, saringBarisHantu } from './pos.sync.js';
export { renderHeldBar, openHeldListModal, buktiFieldHtml, buktiDetailRow } from './pos.ui.js';

import { validasiCheckout, gerbangCheckout } from './pos.logic.js';
import { getResumedHeldId } from './app-state.js';

function _db() {
  try {
    if (window.LaundryCore && typeof window.LaundryCore.getDB === 'function') return window.LaundryCore.getDB();
  } catch (_) {}
  return null;
}
function _toast(msg) {
  try { if (typeof window.toast === 'function') window.toast(msg); } catch (_) {}
}

/**
 * Orkestrasi gerbang checkout (async karena kuota lisensi async).
 * @param {Object} args {lines, statusBayar, metode, buktiRef}
 * @returns {Promise<{ok, gate, message}>} — panggil SEBELUM tulis order.
 * Urutan gerbang (pola _simpanPenjualanCore kaki5): kuota → kas → stok.
 */
export async function cekGerbangCheckout({ lines, statusBayar, metode, buktiRef, dibayar }) {
  const db = _db();
  const products = db ? (db.products || []) : [];
  // 1) Kuota lisensi (modul kaki5 via LicenseAPI; gagal baca = fail-open,
  //    perilaku lama dipertahankan — kuota habis tetap diblok bila terbaca).
  let kuotaOk = true;
  try {
    if (window.LicenseAPI && typeof window.LicenseAPI.canCreateTx === 'function') kuotaOk = await window.LicenseAPI.canCreateTx();
    else if (typeof window.canCreateTx === 'function') kuotaOk = await window.canCreateTx();
  } catch (_) { kuotaOk = true; }
  // 2) Kas shift (baca segar via modul kas.js bila ada, fallback inline).
  let fiturKas = true, shiftTerbuka = false;
  try {
    if (window._ksr_kas) {
      fiturKas = window._ksr_kas.fiturKasAktif();
      shiftTerbuka = !!window._ksr_kas.getActiveShift();
    } else if (typeof window.fiturKasAktif === 'function' && typeof window.getActiveShift === 'function') {
      fiturKas = window.fiturKasAktif();
      shiftTerbuka = !!window.getActiveShift();
    }
  } catch (_) {}
  // 3) Stok + bukti non-tunai (murni, pos.logic.js).
  const stokCheck = validasiCheckout({ lines, products, statusBayar, metode, buktiRef, dibayar });
  const g = gerbangCheckout({ kuotaOk, fiturKasAktif: fiturKas, shiftTerbuka, stokCheck });
  if (!g.ok) {
    if (g.gate === 'kuota' && typeof window.openPurchaseSheetSafe === 'function') window.openPurchaseSheetSafe();
    if (g.gate === 'kas' && window._ksr_kas) window._ksr_kas.openBukaKasModal('Buka kas dulu sebelum menerima order.');
    _toast(g.message);
  }
  return g;
}

/** Id held yang sedang dibuka di keranjang (untuk selesaikanHeld pasca-bayar). */
export function heldAktifId() { return getResumedHeldId(); }
