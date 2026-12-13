/**
 * Control Center Kasir Solo — Toast Notifications
 * Toast bertumpuk (maks 3): pesan baru tidak lagi menimpa pesan sebelumnya,
 * pesan identik yang beruntun digabung (timer diperpanjang), error/peringatan
 * dan pesan panjang diberi durasi minimum agar sempat dibaca, dan toast bisa
 * ditutup dengan ketukan.
 */

import { escapeHtml } from './utils.js';

const MAKS_TUMPUK = 3;
const IKON = { info: 'ℹ️', success: '✅', error: '❌', warning: '⚠️' };

let toastEl = null;
const aktif = new Map(); // kunci pesan+tipe -> { el, timer }

export function initToast() {
  toastEl = document.getElementById('toast');
}

function host() {
  if (!toastEl || !toastEl.isConnected) initToast();
  return toastEl;
}

function durasiEfektif(message, duration, type) {
  let d = Number(duration) > 0 ? Number(duration) : 2400;
  if (type === 'error' || type === 'warning') d = Math.max(d, 3500);
  if (String(message).length > 90) d = Math.max(d, 4500);
  return Math.min(d, 8000);
}

function jadwalTutup(kunci, entri, duration) {
  clearTimeout(entri.timer);
  entri.timer = setTimeout(() => {
    entri.el.classList.remove('show');
    setTimeout(() => entri.el.remove(), 280);
    aktif.delete(kunci);
  }, duration);
}

/**
 * Show toast notification
 * @param {string} message
 * @param {number} duration - Duration in ms (default 2400, ada lantai per tipe/panjang)
 * @param {string} type - 'info' | 'success' | 'error' | 'warning'
 */
export function showToast(message, duration = 2400, type = 'info') {
  const el = host();
  if (!el) return;
  const tipe = IKON[type] ? type : 'info';
  const pesan = String(message ?? '');
  const kunci = tipe + '\n' + pesan;
  const durasi = durasiEfektif(pesan, duration, tipe);

  const sama = aktif.get(kunci);
  if (sama && sama.el.isConnected) {
    jadwalTutup(kunci, sama, durasi);
    return;
  }

  while (aktif.size >= MAKS_TUMPUK) {
    const [kunciLama, lama] = aktif.entries().next().value;
    clearTimeout(lama.timer);
    lama.el.remove();
    aktif.delete(kunciLama);
  }

  const toast = document.createElement('div');
  toast.className = `toast ${tipe}`;
  toast.setAttribute('role', tipe === 'error' || tipe === 'warning' ? 'alert' : 'status');
  toast.title = 'Ketuk untuk tutup';
  toast.innerHTML = `<span aria-hidden="true">${IKON[tipe]}</span><span>${escapeHtml(pesan)}</span>`;
  el.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add('show'));

  const entri = { el: toast, timer: null };
  aktif.set(kunci, entri);
  jadwalTutup(kunci, entri, durasi);
  toast.addEventListener('click', () => {
    clearTimeout(entri.timer);
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 280);
    aktif.delete(kunci);
  });
}

export function hideToast() {
  for (const entri of aktif.values()) {
    clearTimeout(entri.timer);
    entri.el.remove();
  }
  aktif.clear();
}
