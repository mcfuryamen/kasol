// ==================== CONFIRM DIALOG (ESM) — Item 5(d) ====================
// Dialog konfirmasi in-app pengganti dialog bawaan browser (pola kaki5
// js/confirm.js). Dipakai sebelum aksi destruktif — pertama: hapus layanan /
// produk (menu.js). Callback disimpan di app-state.js (pola kaki5: baca
// callback SEBELUM menutup, karena closeConfirm() me-null-kannya).
// Render memakai modal generik inline `window.openModal(html)` /
// `window.closeModal()` (skrip klasik index.html) + escapeHtml dari
// helpers.js. Tombol dipasang via addEventListener langsung (bukan
// data-action) supaya dialog tetap jalan walau dispatcher belum dimuat;
// dispatcher app.js juga menyediakan case 'confirm-ok'/'confirm-cancel'
// sebagai jalur kedua yang memanggil resolve yang sama.
import { confirmCallback, setConfirmCallback, setConfirmState } from './app-state.js';
import { escapeHtml } from './helpers.js';

let _resolve = null;

function _openModalHtml(html) {
  if (typeof window.openModal === 'function') { window.openModal(html); return true; }
  return false;
}
function _closeModal() {
  if (typeof window.closeModal === 'function') window.closeModal();
}

function _finish(result) {
  // Simpan resolver dulu: closeConfirm() tidak menyentuh resolver, tapi
  // urutan ini menjaga perilaku kaki5 (callback dibaca sebelum ditimpa).
  const resolve = _resolve;
  _resolve = null;
  closeConfirm();
  if (typeof resolve === 'function') resolve(result);
}

/**
 * Tampilkan dialog konfirmasi. Resolves `true` bila user menekan tombol OK,
 * `false` bila Batal / tombol ✕ / backdrop.
 * @param {string} title  judul dialog
 * @param {string} msg    pesan (teks biasa — selalu di-escape)
 * @param {string} okLabel label tombol aksi (default 'Hapus')
 */
export function showConfirm(title, msg, okLabel) {
  // Dialog baru menggantikan yang lama (resolve false agar pemanggil lama
  // tidak menggantung selamanya).
  if (_resolve) { const prev = _resolve; _resolve = null; try { prev(false); } catch (_) {} }
  setConfirmCallback(null);
  setConfirmState({ open: true, title: String(title || ''), text: String(msg || ''), okLabel: String(okLabel || 'Hapus') });
  const label = String(okLabel || 'Hapus');
  const html =
    '<div class="modal-head"><h2>' + escapeHtml(title || 'Konfirmasi') + '</h2>' +
    '<button class="modal-close" id="confirmNoX" type="button" aria-label="Tutup">✕</button></div>' +
    '<p class="muted" style="margin:4px 0 0;">' + escapeHtml(msg || '') + '</p>' +
    '<div class="btn-row" style="margin-top:16px;">' +
    '<button class="btn btn-secondary" id="confirmNoBtn" type="button">Batal</button>' +
    '<button class="btn btn-danger" id="confirmYesBtn" type="button">' + escapeHtml(label) + '</button>' +
    '</div>';
  if (!_openModalHtml(html)) return Promise.resolve(false);
  return new Promise((resolve) => {
    _resolve = resolve;
    const yes = document.getElementById('confirmYesBtn');
    const no = document.getElementById('confirmNoBtn');
    const x = document.getElementById('confirmNoX');
    if (yes) yes.addEventListener('click', () => _finish(true), { once: true });
    if (no) no.addEventListener('click', () => _finish(false), { once: true });
    if (x) x.addEventListener('click', () => _finish(false), { once: true });
  });
}

/** Tutup dialog tanpa resolve (dipakai jalur dispatcher). */
export function closeConfirm() {
  setConfirmCallback(null);
  setConfirmState({ open: false, title: '', text: '', okLabel: '' });
  _closeModal();
}

/** Jalur dispatcher: tombol OK di dialog konfirmasi aktif. */
export function resolveConfirmOk() { _finish(true); }
/** Jalur dispatcher: tombol Batal / ✕ di dialog konfirmasi aktif. */
export function resolveConfirmCancel() { _finish(false); }

export function isConfirmOpen() {
  return typeof _resolve === 'function';
}
