// ==================== MENU (ESM) — Item 5(d) ====================
// CRUD layanan/produk laundry (port pola kaki5 js/menu.js).
// Field: kategori (layanan/produk), tipe (kiloan/satuan), durasiHari,
// hargaBeli/hargaJual, stok/minStok, aktif (1/0 — default 1).
// Grid POS hanya menampilkan menu AKTIF (renderPosProducts inline menyaring
// `p.aktif !== 0`). Hapus SELALU lewat dialog konfirmasi (confirm.js).
// Snapshot nama+harga di item order dipertahankan — edit/hapus produk tidak
// mengubah order lama (sudah benar di inline checkout/openOrderDetail).
import { showConfirm } from './confirm.js';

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
  try { if (typeof window.toast === 'function') window.toast(msg); } catch (_) {}
}
function _uid(p) {
  try { if (typeof window.uid === 'function') return window.uid(p); } catch (_) {}
  return (p || '') + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

/** Validasi data produk sebelum simpan. Return {ok, message}. */
export function validateProduk(data) {
  if (!data || typeof data !== 'object') return { ok: false, message: 'Data produk tidak valid.' };
  const nama = String(data.nama || '').trim();
  if (!nama) return { ok: false, message: 'Nama wajib diisi.' };
  if (Number(data.hargaBeli) < 0 || Number(data.hargaJual) < 0) return { ok: false, message: 'Harga tidak boleh negatif.' };
  if (Number(data.hargaJual) <= 0) return { ok: false, message: 'Harga jual harus lebih dari 0.' };
  if (data.kategori === 'layanan') {
    if (!['kiloan', 'satuan'].includes(String(data.tipe || ''))) return { ok: false, message: 'Tipe layanan harus kiloan / satuan.' };
    if (!(Number(data.durasiHari) >= 1)) return { ok: false, message: 'Durasi minimal 1 hari.' };
  }
  if (data.kategori === 'produk') {
    if (Number(data.stok) < 0 || Number(data.minStok) < 0) return { ok: false, message: 'Stok tidak boleh negatif.' };
  }
  return { ok: true, message: '' };
}

/** Default `aktif=1` untuk produk lama yang belum punya field itu. Idempoten. */
export function ensureProdukAktifDefaults() {
  const db = _db();
  if (!db || !Array.isArray(db.products)) return 0;
  let n = 0;
  for (const p of db.products) {
    if (p && p.aktif !== 0 && p.aktif !== 1) { p.aktif = 1; n++; }
  }
  if (n) _saveDB();
  return n;
}

/** Daftar menu AKTIF saja (untuk grid POS). */
export function getActiveMenus() {
  const db = _db();
  if (!db || !Array.isArray(db.products)) return [];
  // Dexie tidak bisa mengindeks boolean — saring di JS (pola kaki5 pos.js).
  return db.products.filter(p => p && p.aktif !== 0);
}

/** Toggle aktif/nonaktif satu produk. Return produk baru / null bila tak ada. */
export function toggleProdukAktif(id) {
  const db = _db();
  if (!db) return null;
  const p = (db.products || []).find(x => x && x.id === id);
  if (!p) return null;
  p.aktif = p.aktif === 0 ? 1 : 0;
  _saveDB();
  if (typeof window.renderProdukList === 'function') window.renderProdukList();
  if (typeof window.renderPosProducts === 'function') window.renderPosProducts();
  _toast(p.aktif ? '▶️ Layanan diaktifkan' : '⏸️ Layanan dinonaktifkan (disembunyikan dari POS)');
  return p;
}

/** Simpan (baru/edit) produk dari objek data tervalidasi. */
export function simpanProduk(id, data) {
  const v = validateProduk(data);
  if (!v.ok) { _toast(v.message); return null; }
  const db = _db();
  if (!db) return null;
  const clean = {
    kategori: data.kategori,
    nama: String(data.nama).trim(),
    hargaBeli: Number(data.hargaBeli) || 0,
    hargaJual: Number(data.hargaJual) || 0,
    aktif: data.aktif === 0 ? 0 : 1,
  };
  if (data.kategori === 'layanan') {
    clean.tipe = data.tipe;
    clean.durasiHari = Number(data.durasiHari) || 1;
    clean.stok = null; clean.minStok = 0;
  } else {
    clean.stok = Number(data.stok) || 0;
    clean.minStok = Number(data.minStok) || 0;
  }
  if (id) {
    const p = (db.products || []).find(x => x && x.id === id);
    if (!p) return null;
    Object.assign(p, clean);
  } else {
    db.products.push(Object.assign({ id: _uid('p') }, clean));
  }
  _saveDB();
  return clean;
}

/**
 * Hapus produk SETELAH konfirmasi. Return Promise<boolean> (true = terhapus).
 * Menolak bila produk masih dipakai order aktif? TIDAK — snapshot nama+harga
 * di order lama membuat hapus aman; konfirmasi cukup (pola kaki5 menu.js).
 */
export async function hapusProduk(id) {
  const db = _db();
  if (!db) return false;
  const p = (db.products || []).find(x => x && x.id === id);
  if (!p) return false;
  const dipakai = (db.orders || []).filter(o => o && (o.items || []).some(it => it.productId === id)).length;
  const msg = 'Hapus "' + p.nama + '" dari daftar layanan?' +
    (dipakai ? ' Produk ini dipakai ' + dipakai + ' order lama (data order TIDAK berubah — nama & harga sudah tersimpan di order).' : ' Order lama tidak terpengaruh.');
  const ok = await showConfirm('Hapus Layanan?', msg, 'Ya, Hapus');
  if (!ok) return false;
  db.products = db.products.filter(x => x && x.id !== id);
  _saveDB();
  if (typeof window.closeModal === 'function') window.closeModal();
  if (typeof window.renderProdukList === 'function') window.renderProdukList();
  if (typeof window.renderPosProducts === 'function') window.renderPosProducts();
  _toast('Layanan dihapus');
  return true;
}
