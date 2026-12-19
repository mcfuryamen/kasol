// ==================== NOMOR (ESM) — Item 5(e) ====================
// Penomoran order laundry (port pola kaki5 js/nomor.js).
// Format DIPERTAHANKAN persis: `LD{yy}{mm}-{nnnn}` — bulan LOKAL, pindai
// nomor max + counter bulanan, tahan restore/impor, tidak dobel.
//   LD2609-0001 = Laundry, Des 2026 (yy=26, mm=09→September… dst), urut 0001.
// Nomor dihitung dari data tersimpan (max yang ada + 1), BUKAN dari counter
// semata, sehingga restore file lama tidak pernah memakai ulang nomor.
import { todayStr } from './helpers.pure.js';

function _db() {
  try {
    if (window.LaundryCore && typeof window.LaundryCore.getDB === 'function') return window.LaundryCore.getDB();
  } catch (_) {}
  return null;
}
function _saveDB() {
  try { if (window.LaundryCore && typeof window.LaundryCore.saveDB === 'function') window.LaundryCore.saveDB(); } catch (_) {}
}

// 'YYYY-MM' lokal -> prefix 'LD{yy}{mm}-'.
export function prefixBulan(monthKey) {
  const m = String(monthKey || '');
  if (!/^\d{4}-\d{2}$/.test(m)) return null;
  return 'LD' + m.slice(2, 4) + m.slice(5, 7) + '-';
}

function pad4(n) { return String(n).padStart(4, '0'); }

/**
 * Nomor berikutnya — MURNI (tanpa tulis DB): pindai max dari daftar order +
 * counter bulanan bila lebih besar. Dipakai unit-test & backfill.
 * @param {Array} orders daftar order (field noOrder)
 * @param {{month,last}|null} counter DB.nomorCounter
 * @param {string} monthKey 'YYYY-MM' lokal (default bulan berjalan)
 */
export function nextNomorFor(orders, counter, monthKey) {
  const mKey = monthKey || todayStr().slice(0, 7);
  const prefix = prefixBulan(mKey);
  let max = 0;
  for (const o of Array.isArray(orders) ? orders : []) {
    if (o && typeof o.noOrder === 'string' && o.noOrder.startsWith(prefix)) {
      const n = parseInt(o.noOrder.slice(prefix.length), 10);
      if (!isNaN(n) && n > max) max = n;
    }
  }
  if (counter && counter.month === mKey && Number(counter.last) > max) max = Number(counter.last);
  return { nomor: prefix + pad4(max + 1), month: mKey, last: max + 1 };
}

/** Nomor berikutnya + tulis counter (dipakai checkout). */
export function nextOrderNumber() {
  const db = _db();
  const mKey = todayStr().slice(0, 7);
  const r = nextNomorFor(db ? db.orders : [], db ? db.nomorCounter : null, mKey);
  if (db) {
    db.nomorCounter = { month: r.month, last: r.last };
    _saveDB();
  }
  return r.nomor;
}

// Backfill: bangun ulang counter dari nomor max yang ada (idempoten).
// Dipakai sekali tiap boot (app.js) + setelah restore: counter yang hilang /
// basi diperbaiki tanpa mengubah nomor order yang sudah terbit.
export function ensureNomorBackfill() {
  const FLAG = 'ksldry_nomor_backfill_v1';
  try {
    if (typeof localStorage !== 'undefined' && localStorage.getItem(FLAG) === '1') {
      // Flag sudah ada, tapi tetap perbaiki bila counter hilang (mis. restore
      // yang me-null-kan nomorCounter di applyBackup).
      const db = _db();
      if (db && !db.nomorCounter) {
        const r = nextNomorFor(db.orders, null, todayStr().slice(0, 7));
        db.nomorCounter = { month: r.month, last: r.last - 1 };
        _saveDB();
      }
      return { ok: true, repaired: !!(_db() && _db().nomorCounter) };
    }
    const db = _db();
    if (!db) return { ok: false, reason: 'db-belum-siap' };
    const r = nextNomorFor(db.orders, db.nomorCounter, todayStr().slice(0, 7));
    // Counter = max yang sudah terbit (last = max, BUKAN max+1 — nomor
    // berikutnya dihitung +1 dari sini).
    db.nomorCounter = { month: r.month, last: r.last - 1 };
    _saveDB();
    try { localStorage.setItem(FLAG, '1'); } catch (_) {}
    return { ok: true, repaired: true };
  } catch (e) {
    console.error('[NOMOR] backfill gagal', e);
    return { ok: false, reason: String((e && e.message) || e) };
  }
}
