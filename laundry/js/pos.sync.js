// ==================== POS SYNC (ESM) — Item 5(f) ====================
// Persistensi keranjang + order ditahan (held), tanpa DOM (pola kaki5
// js/pos.sync.js). Keranjang laundry = array [{pid, qty}] (qty = kg desimal
// untuk kiloan) — BUKAN map kaki5. Cart dipegang inline (`let cart` di
// index.html) dan diakses modul ini lewat jembatan LaundryCore
// (getCart/setCart) supaya tidak ada duplikat state.
//   • keranjang aktif  → localStorage 'ksldry-cart' (pulih saat reload)
//   • order ditahan    → localStorage 'ksldry_held_orders' (daftar, multi-held)
// Held order TIDAK memakai nomor order (nomor LD… baru diterbitkan saat
// order benar-benar disimpan lewat checkout — satu deret, tanpa dobel).
import { getResumedHeldId, setResumedHeldId } from './app-state.js';

const CART_KEY = 'ksldry-cart';
const HELD_KEY = 'ksldry_held_orders';

function _core() {
  return (typeof window !== 'undefined' && window.LaundryCore) ? window.LaundryCore : null;
}
function _getCart() {
  try { const c = _core(); if (c && typeof c.getCart === 'function') return c.getCart() || []; } catch (_) {}
  return [];
}
function _setCart(lines) {
  try { const c = _core(); if (c && typeof c.setCart === 'function') { c.setCart(lines || []); return true; } } catch (_) {}
  return false;
}

export function saveCart() {
  try {
    const lines = _getCart();
    localStorage.setItem(CART_KEY, JSON.stringify(lines));
  } catch (e) {
    console.warn('[POS] gagal menyimpan keranjang:', e && e.message ? e.message : e);
  }
}

// Saring baris pid hantu (produk sudah dihapus): baris seperti itu
// membuat modal keranjang error dan total tidak masuk akal. Bila daftar
// produk belum terbaca, baris dipertahankan apa adanya (fail-open).
export function saringBarisHantu(lines) {
  const list = (Array.isArray(lines) ? lines : [])
    .filter(c => c && typeof c.pid === 'string' && Number(c.qty) > 0)
    .map(c => ({ pid: c.pid, qty: Number(c.qty) }));
  try {
    const c = _core();
    const db = c && typeof c.getDB === 'function' ? c.getDB() : null;
    if (db && Array.isArray(db.products)) {
      const ada = new Set(db.products.map(p => p && p.id));
      return list.filter(x => ada.has(x.pid));
    }
  } catch (_) {}
  return list;
}

export function loadCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const lines = saringBarisHantu(parsed);
    _setCart(lines);
    return lines;
  } catch (e) {
    console.warn('[POS] keranjang tersimpan rusak — tidak bisa dipulihkan:', e && e.message ? e.message : e);
    return [];
  }
}

export function clearCartStorage() {
  try { localStorage.removeItem(CART_KEY); } catch (_) {}
}

// ---- Held orders ----
export function listHeld() {
  try {
    const raw = localStorage.getItem(HELD_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch (_) { return []; }
}

function _saveHeld(list) {
  try { localStorage.setItem(HELD_KEY, JSON.stringify(list)); } catch (_) {}
}

/**
 * Tahan keranjang aktif sebagai held order baru. Keranjang dikosongkan.
 * @param {string} label label opsional (mis. nama pelanggan)
 * @returns {Object|null} held order yang dibuat
 */
export function tahanOrder(label, payment) {
  const lines = saringBarisHantu(_getCart());
  if (!lines.length) return null;
  const list = listHeld();
  const paymentBaru = payment && typeof payment === 'object'
    ? { diskon: Number(payment.diskon) || 0, dibayar: Number(payment.dibayar) || 0, uangDiterima: Number(payment.uangDiterima) || 0 } : null;
  // Tahan-ulang held yang sedang dibuka = UPDATE baris held yang sama,
  // bukan membuat held kedua yang isinya nyaris sama.
  const resumedId = getResumedHeldId();
  const lama = resumedId ? list.find(h => h && h.id === resumedId) : null;
  if (lama) {
    lama.label = String(label || '').trim() || lama.label || '';
    lama.waktu = Date.now();
    lama.lines = lines;
    lama.payment = paymentBaru;
    _saveHeld(list);
    _setCart([]);
    setResumedHeldId(null);
    try { localStorage.removeItem(CART_KEY); } catch (_) {}
    return lama;
  }
  const held = {
    id: 'h' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
    label: String(label || '').trim(),
    waktu: Date.now(),
    lines,
    payment: paymentBaru,
  };
  list.push(held);
  _saveHeld(list);
  _setCart([]);
  setResumedHeldId(null);
  try { localStorage.removeItem(CART_KEY); } catch (_) {}
  return held;
}

/** Buka held order ke keranjang (row tetap ada sampai dibayar / ditahan ulang). */
export function bukaHeld(id) {
  const held = listHeld().find(h => h && h.id === id);
  if (!held) return null;
  const lines = saringBarisHantu(held.lines || []);
  const dibuang = (held.lines || []).length - lines.length;
  if (!lines.length) {
    // Semua itemnya sudah dihapus dari daftar layanan: jangan kosongkan
    // keranjang yang sedang berisi demi held yang tidak bisa dibuka.
    return { ...held, lines: [], semuaHantu: true, dibuang };
  }
  _setCart(lines);
  setResumedHeldId(held.id);
  saveCart();
  return { ...held, lines, dibuang };
}

/** Lupakan held yang sedang dibuka (keranjang dikosongkan manual). */
export function lupakanHeldAktif() { setResumedHeldId(null); }

/** Hapus satu held order (tanpa checkout). */
export function hapusHeld(id) {
  const list = listHeld().filter(h => h && h.id !== id);
  _saveHeld(list);
  if (getResumedHeldId() === id) setResumedHeldId(null);
  return list;
}

/**
 * Held order selesai dibayar (checkout dari keranjang yang dibuka dari held):
 * hapus row held-nya supaya tidak dobel. Dipanggil checkout setelah order
 * tersimpan — nomor LD… order baru diterbitkan normal (deret checkout).
 */
export function selesaikanHeld(id) {
  if (!id) return;
  hapusHeld(id);
}
