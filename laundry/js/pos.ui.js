// ==================== POS UI (ESM) — Item 5(f) ====================
// Lapisan DOM POS: tanpa akses DB langsung (pola kaki5 js/pos.ui.js).
// Data dibaca lewat LaundryCore.getDB(); aksi lewat pos.js / inline.
// Bagian yang SUDAH pindah ke sini: bar held-order + field bukti non-tunai.
// Grid produk, keranjang & modal checkout MASIH inline di index.html
// (dipakai init() saat parse, sebelum ESM dimuat) — modul ini menyediakan
// potongan HTML-nya agar inline tinggal memanggil, tanpa duplikasi string.
import { escapeHtml } from './helpers.js';
import { formatRp } from './helpers.pure.js';
import { listHeld } from './pos.sync.js';

function _db() {
  try {
    if (window.LaundryCore && typeof window.LaundryCore.getDB === 'function') return window.LaundryCore.getDB();
  } catch (_) {}
  return null;
}

// ---- Bar "Order Ditahan" di halaman Kasir (#heldBar) ----
// Menampilkan jumlah held + tombol buka (data-action, ditangani dispatcher).
export function renderHeldBar() {
  const bar = document.getElementById('heldBar');
  if (!bar) return;
  const held = listHeld();
  if (!held.length) { bar.innerHTML = ''; return; }
  bar.innerHTML =
    '<button type="button" class="btn btn-secondary btn-sm" style="width:100%;" data-action="open-held-list">' +
    '⏸️ Order Ditahan (' + held.length + ') — ketuk untuk membuka</button>';
}

// ---- Modal daftar held order (dibuka dari #heldBar) ----
export function openHeldListModal() {
  const held = listHeld();
  if (typeof window.openModal !== 'function') return;
  if (!held.length) { if (typeof window.toast === 'function') window.toast('Tidak ada order ditahan'); return; }
  const db = _db();
  const rows = held.map(h => {
    const items = (h.lines || []).map(c => {
      const p = db ? (db.products || []).find(x => x && x.id === c.pid) : null;
      return p ? escapeHtml(p.nama) + ' × ' + escapeHtml(String(c.qty)) : 'item';
    }).join(', ');
    const d = new Date(Number(h.waktu) || 0);
    const jam = isNaN(d.getTime()) ? '' : d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    const label = (h.label || '').trim();
    return '<div class="list-item">' +
      '<div class="avatar" style="background:var(--warning-bg);color:var(--warning);">⏸️</div>' +
      '<div class="meta"><div class="t">' + escapeHtml(label || 'Order ditahan') + ' · ' + escapeHtml(jam) + '</div>' +
      '<div class="s">' + items + '</div></div>' +
      '<div style="display:flex;gap:6px;flex-shrink:0;">' +
      '<button class="btn btn-primary btn-sm" type="button" data-action="resume-held" data-id="' + escapeHtml(h.id) + '">Buka</button>' +
      '<button class="btn btn-danger btn-sm" type="button" data-action="delete-held" data-id="' + escapeHtml(h.id) + '">✕</button>' +
      '</div></div>';
  }).join('');
  window.openModal(
    '<div class="modal-head"><h2>⏸️ Order Ditahan</h2><button class="modal-close" data-action="close-modal" type="button">✕</button></div>' +
    '<p class="muted" style="font-size:12.5px;margin:0 0 10px;">Order ditahan belum punya nomor &amp; belum mengurangi stok — nomor LD… baru diterbitkan saat disimpan.</p>' +
    rows
  );
}

// ---- Field bukti bayar non-tunai (dipakai modal checkout inline) ----
// Selalu dirender (di bawah pilihan metode); wajib diisi bila metode bukan
// Tunai dan status bayar bukan 'belum' — divalidasi pos.logic.js.
export function buktiFieldHtml() {
  // Dibungkus #payBuktiWrap: modal order menampilkannya hanya bila
  // Transfer/QRIS dan sudah ada nominal dibayar (DP/lunas).
  return '<div id="payBuktiWrap"><label for="cartBuktiRef" id="cartBuktiLabel">Bukti Bayar / Referensi (wajib)</label>' +
    '<input type="text" id="cartBuktiRef" placeholder="cth: BCA 123456 / a.n. Budi / ref QRIS" autocomplete="off"></div>';
}

// ---- Baris bukti di detail order (bila ada) ----
export function buktiDetailRow(buktiRef) {
  if (!buktiRef) return '';
  return '<div class="total-row"><span>Bukti Bayar</span><span>' + escapeHtml(buktiRef) + '</span></div>';
}
