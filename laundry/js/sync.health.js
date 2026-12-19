// ==================== DIAGNOSA SINKRONISASI (laundry — Item 3, 2026-12-06) ====================
// Adaptasi kaki5/js/sync.health.js (13 langkah) ke laundry. Panel per-langkah
// untuk menjawab: "perangkat online, kenapa profil tidak masuk ke server?"
// Setiap langkah diberi status ✅/⚠️/❌ + pesan, jadi kegagalan senyap jadi
// terbaca. Hasil bisa disalin dan dikirim ke admin via WhatsApp.
//
// READ-ONLY terhadap data user: diagnosa TIDAK menulis DB lokal, TIDAK
// memanggil ensureSynced/pullCloudProfile, TIDAK mengubah lisensi. Satu
// pengecualian (sama seperti kaki5): langkah 8 memanggil RPC `device_known`
// — klaim kepemilikan baris yang idempotent, bukan perubahan data usaha.
// Dipanggil dari Pengaturan → Data & Cadangan → "🩺 Diagnosa Sinkronisasi".
import { getSupabaseClient } from './license.sync.js';
import { getUnitId, getDeviceCode, getLicenseStatus, getEffectiveNow } from './license.logic.js';
import { getSetting, isDexieAvailable } from './db.js';
import { showToast, escapeHtml } from './helpers.js';
import { APP_VERSION } from './version.js';

const OK = 'ok', WARN = 'warn', FAIL = 'fail';
const ICON = { ok: '✅', warn: '⚠️', fail: '❌' };
const WA_ADMIN = '628816566935';

function step(name, status, detail, label) {
  // label = diksi klien (non-teknikal) yang tampil di layar; name+detail
  // tetap teknikal — dipakai saat hasil disalin ke admin via WhatsApp.
  return { name, status, detail: String(detail ?? ''), label: label || name };
}

// Info perangkat lokal (baca saja) — versi ringkas getDeviceInfo() inline.
function deviceInfoLocal() {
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
  else if (/Safari/i.test(uaLower) && !/chrome|android/i.test(uaLower)) { browser = 'Safari'; browserMajor = match(/Version\/(\d+)/i); }
  let os = 'Lainnya';
  if (/windows nt/i.test(ua)) os = 'Windows';
  else if (/android/i.test(ua)) os = 'Android';
  else if (/iphone|ipad|ipod/i.test(ua)) os = 'iOS';
  else if (/mac os x/i.test(ua)) os = 'macOS';
  else if (/linux/i.test(ua)) os = 'Linux';
  const deviceType = /ipad/i.test(ua) || (/android/i.test(ua) && !/mobile/i.test(ua))
    ? 'tablet' : (/mobile/i.test(uaLower) ? 'mobile' : 'desktop');
  return { browser, browserMajor, os, deviceType };
}

/**
 * Jalankan seluruh rantai pemeriksaan sinkronisasi secara berurutan.
 * Mengembalikan { steps, summary }. Read-only terhadap data user.
 */
export async function runSyncDiagnostics() {
  const steps = [];
  const coreDB = () => {
    try { return window.LaundryCore && window.LaundryCore.getDB ? window.LaundryCore.getDB() : null; } catch (_) { return null; }
  };

  // 1. Metadata perangkat lokal
  try {
    const dev = deviceInfoLocal();
    steps.push(step('1. Metadata perangkat lokal', OK,
      `Browser ${dev.browser}${dev.browserMajor ? ' ' + dev.browserMajor : ''} · OS ${dev.os} · tipe ${dev.deviceType}`,
      'Perangkat terdeteksi'));
  } catch (_) {
    steps.push(step('1. Metadata perangkat lokal', WARN, 'Kategori perangkat tidak dapat dibaca.', 'Info perangkat belum tersedia'));
  }

  // 2. Skrip supabase.min.js termuat
  const sbLoaded = !!window.supabase;
  steps.push(step('2. Skrip supabase.min.js termuat', sbLoaded ? OK : FAIL,
    sbLoaded ? 'window.supabase tersedia' : 'window.supabase TIDAK ada — skrip gagal dimuat. Muat ulang halaman; kalau tetap, versi app lama masih ter-cache.',
    'Aplikasi siap terhubung'));

  // 3. Konfigurasi URL & kunci anon
  const url = window.KASIRSOLO_SUPABASE_URL;
  const key = window.KASIRSOLO_SUPABASE_ANON_KEY;
  const keyLooksReal = typeof key === 'string' && key.includes('.') && !key.includes('***') && !key.includes('...');
  steps.push(step('3. Konfigurasi URL & kunci anon', (url && key && keyLooksReal) ? OK : FAIL,
    `URL: ${url || '—'} · kunci: ${!key ? 'tidak ada' : (keyLooksReal ? 'format benar' : 'masih placeholder')}`,
    'Pengaturan server benar'));

  // 4. Koneksi internet
  steps.push(step('4. Koneksi internet', navigator.onLine ? OK : FAIL,
    navigator.onLine ? 'navigator.onLine = true' : 'Perangkat sedang offline.',
    'Koneksi internet aktif'));

  // 5. Client Supabase siap
  const sb = (sbLoaded && url && keyLooksReal) ? getSupabaseClient() : null;
  steps.push(step('5. Client Supabase siap', sb ? OK : FAIL,
    sb ? 'createClient berhasil' : 'Client tidak bisa dibuat (lihat langkah 2–3).',
    'Jalur data ke server siap'));

  // 6. Identitas perangkat (lokal)
  let unitId = null;
  let deviceCode = null;
  if (sb) {
    try {
      unitId = await getUnitId();
      deviceCode = await getDeviceCode();
      const okId = typeof unitId === 'string' && unitId.startsWith('KSL-');
      steps.push(step('6. Identitas perangkat (lokal)', okId ? OK : WARN,
        `unit_id: ${unitId} · device_code: ${deviceCode}`,
        `ID Perangkat: ${unitId || deviceCode || '—'}`));
    } catch (e) {
      steps.push(step('6. Identitas perangkat (lokal)', FAIL,
        'Gagal membaca identitas: ' + (e?.message || e),
        'ID Perangkat belum terpasang'));
    }

    // 7. Sesi akun Kasol + sesi anonim (baca saja)
    try {
      let akunLogin = false;
      try {
        const akun = await import('./account.js');
        akunLogin = !!(akun && typeof akun.sudahLogin === 'function' && akun.sudahLogin());
      } catch (_) { /* modul akun belum termuat — bukan kegagalan diagnosa */ }
      const { data: sessData } = await sb.auth.getSession();
      const uid = sessData?.session?.user?.id;
      const metaUnit = sessData?.session?.user?.user_metadata?.unit_id;
      if (akunLogin) {
        steps.push(step('7. Sesi Akun Kasol aktif', OK,
          `Login akun aktif${uid ? ' · uid: ' + uid.slice(0, 8) + '…' : ''}${metaUnit && metaUnit !== unitId ? ' · claim unit_id sesi (' + metaUnit + ') beda dengan unit lokal' : ''}`,
          'Masuk sebagai Akun Kasol'));
      } else if (uid) {
        steps.push(step('7. Sesi anonim aktif', metaUnit === unitId ? OK : WARN,
          `uid: ${uid.slice(0, 8)}… · claim unit_id: ${metaUnit || 'belum ada'}${metaUnit !== unitId ? ' (akan diperbarui otomatis saat sync)' : ''}`,
          'Koneksi aman untuk perangkat ini'));
      } else {
        steps.push(step('7. Sesi anonim aktif', WARN, 'Belum ada session — akan sign-in otomatis saat sync.',
          'Sesi akan dibuat otomatis saat data tersinkron'));
      }
    } catch (e) {
      steps.push(step('7. Sesi akun / anonim', FAIL, 'Gagal membaca session: ' + (e?.message || e),
        'Koneksi aman belum siap'));
    }

    // 8. Klaim perangkat (RPC device_known) — satu-satunya panggilan yang
    // bisa menulis di diagnosa ini (klaim kepemilikan, idempotent); TIDAK
    // menyentuh data usaha. Paritas kaki5 langkah 7.
    try {
      if (deviceCode) {
        const { data, error } = await sb.rpc('device_known', {
          p_unit_id: unitId, p_device_code: deviceCode, p_app_type: 'laundry'
        });
        if (error) steps.push(step('8. Klaim perangkat (RPC device_known)', FAIL, 'RPC error: ' + error.message,
          'Perangkat belum dikenali server'));
        else steps.push(step('8. Klaim perangkat (RPC device_known)', data === true ? OK : WARN,
          data === true ? 'Perangkat dikenal server' : 'Server belum mengenal perangkat ini (baru) — normal untuk install pertama.',
          data === true ? 'Server mengenali perangkat ini' : 'Perangkat baru — server akan mengenalinya otomatis'));
      }
    } catch (e) {
      steps.push(step('8. Klaim perangkat (RPC device_known)', FAIL, 'RPC gagal dijalankan: ' + (e?.message || e),
        'Pemeriksaan perangkat gagal dijalankan'));
    }

    // 9. Baris profil di server (baca saja)
    let cloudRow = null;
    try {
      const { data, error } = await sb.from('clients')
        .select('unit_id, nama_usaha, nama_pemilik, no_whatsapp, license_status, last_seen')
        .eq('unit_id', unitId).eq('app_type', 'laundry').maybeSingle();
      if (error) steps.push(step('9. Baris profil di server', FAIL, 'Select error: ' + error.message,
        'Profil usaha belum bisa diperiksa'));
      else {
        cloudRow = data || null;
        steps.push(step('9. Baris profil di server', data ? OK : WARN,
          data ? `Ada: ${data.nama_usaha || '(tanpa nama)'} · lisensi: ${data.license_status || '—'} · last_seen ${data.last_seen || '—'}` : 'Belum ada baris untuk unit ini.',
          data ? `Profil usaha tersimpan: ${data.nama_usaha || '(tanpa nama)'}` : 'Profil usaha belum tersimpan di server'));
      }
    } catch (e) {
      steps.push(step('9. Baris profil di server', FAIL, 'Select gagal: ' + (e?.message || e),
        'Profil usaha belum bisa diperiksa'));
    }

    // 10. Profil lokal vs cloud (BACA SAJA — pengganti uji sync force kaki5:
    // diagnosa laundry tidak boleh menulis; selisih dilaporkan, bukan
    // diperbaiki di sini. Perbaikan = simpan form profil / tombol sinkron).
    try {
      const DB = coreDB();
      const localNama = (DB?.settings?.namaToko || '').trim();
      const localWa = (DB?.settings?.wa || '').trim();
      if (!cloudRow) {
        steps.push(step('10. Profil lokal vs cloud', WARN,
          'Belum ada baris cloud untuk dibandingkan — isi & simpan profil di Pengaturan supaya tersinkron.',
          'Profil belum bisa dibandingkan — simpan profil dulu'));
      } else if (!localNama && !localWa) {
        steps.push(step('10. Profil lokal vs cloud', WARN,
          'Profil lokal kosong (nama/WA belum diisi) sementara cloud punya baris — lengkapi profil di Pengaturan.',
          'Profil lokal belum lengkap'));
      } else {
        const beda = [];
        if ((cloudRow.nama_usaha || '') !== localNama) beda.push('nama usaha');
        if ((cloudRow.no_whatsapp || '') !== localWa) beda.push('no. WhatsApp');
        steps.push(step('10. Profil lokal vs cloud', beda.length ? WARN : OK,
          beda.length
            ? `Beda di: ${beda.join(', ')} — cloud: "${cloudRow.nama_usaha || ''}" / "${cloudRow.no_whatsapp || ''}"; lokal: "${localNama}" / "${localWa}". Simpan ulang form profil untuk menyamakan.`
            : 'Nama usaha & no. WhatsApp lokal sama dengan cloud.',
          beda.length ? `Profil beda di ${beda.join(' & ')} — simpan ulang form profil` : 'Profil lokal sama dengan server'));
      }
    } catch (e) {
      steps.push(step('10. Profil lokal vs cloud', WARN, 'Tidak terbaca: ' + (e?.message || e),
        'Profil belum bisa dibandingkan'));
    }
  } else {
    // Tanpa client Supabase, langkah 6–10 tidak bisa jalan — tandai dilewati.
    for (const n of ['6. Identitas perangkat (lokal)', '7. Sesi akun / anonim',
      '8. Klaim perangkat (RPC device_known)', '9. Baris profil di server',
      '10. Profil lokal vs cloud']) {
      steps.push(step(n, FAIL, 'Dilewati: client Supabase belum siap (lihat langkah 2–5).', 'Belum bisa diperiksa — jalur server belum siap'));
    }
  }

  // 11. Status lisensi & kuota (baca lokal saja) + jam perangkat
  try {
    const st = await getLicenseStatus();
    const nowMs = Date.now();
    const effNow = await getEffectiveNow();
    const jamMundur = effNow !== nowMs && Math.abs(effNow - nowMs) > 2 * 24 * 3600 * 1000;
    let licStatus = OK, licDetail = '', licLabel = '';
    if (st.status === 'active') {
      licDetail = 'Lisensi aktif' + (st.expiryLabel ? ` (${st.expiryLabel})` : '');
      licLabel = 'Lisensi aktif';
    } else if (st.status === 'trial') {
      licStatus = WARN;
      licDetail = `Tier gratis — sisa kuota ${st.txRemaining ?? '?'} dari ${st.txQuota ?? '?'} transaksi bulan ini`;
      licLabel = 'Tier gratis (kuota)';
    } else if (st.status === 'expired') {
      licStatus = FAIL;
      licDetail = 'Masa coba / lisensi habis — beli lisensi untuk lanjut';
      licLabel = 'Lisensi habis';
    } else if (st.status === 'revoked') {
      licStatus = FAIL;
      licDetail = 'Lisensi dicabut admin — hubungi admin';
      licLabel = 'Lisensi dicabut';
    } else {
      licStatus = WARN;
      licDetail = 'Status lisensi belum ada (none) — onboarding belum tuntas';
      licLabel = 'Lisensi belum aktif';
    }
    if (jamMundur) {
      licStatus = licStatus === OK ? WARN : licStatus;
      licDetail += ' · ⚠️ jam perangkat mundur dari anchor — pakai jam tersimpan (anti-rollback)';
    }
    steps.push(step('11. Status lisensi, kuota & jam perangkat', licStatus, licDetail, licLabel));
  } catch (e) {
    steps.push(step('11. Status lisensi, kuota & jam perangkat', WARN,
      'Tidak terbaca: ' + (e?.message || e), 'Status lisensi belum bisa diperiksa'));
  }

  // 12. Data lokal & Dexie (baca saja)
  try {
    const DB = coreDB();
    const counts = DB
      ? `layanan ${(DB.products || []).length} · order ${(DB.orders || []).length} · pelanggan ${(DB.customers || []).length} · supplier ${(DB.suppliers || []).length} · pembelian ${(DB.purchases || []).length}`
      : 'DB lokal tidak terbaca';
    const dexieOn = isDexieAvailable();
    const dexieNote = dexieOn
      ? 'Dexie aktif (cermin IndexedDB jalan)'
      : 'Dexie belum aktif — file vendor dexie.min.js belum ditempatkan pemilik (data tetap aman di localStorage)';
    steps.push(step('12. Data lokal & Dexie', DB ? (dexieOn ? OK : WARN) : FAIL,
      counts + ' · ' + dexieNote,
      DB ? (dexieOn ? 'Data lokal tersimpan & Dexie aktif' : 'Data lokal tersimpan (Dexie belum aktif)') : 'Data lokal tidak terbaca'));
  } catch (e) {
    steps.push(step('12. Data lokal & Dexie', WARN, 'Tidak terbaca: ' + (e?.message || e),
      'Data lokal belum bisa diperiksa'));
  }

  // 13. Cadangan terakhir & versi app / service worker (baca saja)
  try {
    const DB = coreDB();
    const lastBackup = DB?.settings?.lastCloudBackupAt || null;
    let lastLocal = null;
    try { lastLocal = await getSetting('lastLocalBackupAt', null); } catch (_) { /* abaikan */ }
    const swOn = !!(navigator.serviceWorker && navigator.serviceWorker.controller);
    const detail = `Cadangan cloud terakhir: ${lastBackup || 'belum pernah'} · ` +
      `file lokal terakhir: ${lastLocal || 'belum pernah'} · ` +
      `versi app ${APP_VERSION} · service worker ${swOn ? 'aktif' : 'belum aktif'}`;
    steps.push(step('13. Cadangan terakhir & versi app', lastBackup ? OK : WARN, detail,
      lastBackup ? 'Cadangan cloud tersedia' : 'Belum ada cadangan cloud — simpan lewat Data & Cadangan'));
  } catch (e) {
    steps.push(step('13. Cadangan terakhir & versi app', WARN, 'Tidak terbaca: ' + (e?.message || e),
      'Cadangan belum bisa diperiksa'));
  }

  const failed = steps.some(s => s.status === FAIL);
  return { steps, summary: failed ? 'ADA MASALAH' : 'SEMUA BAIK' };
}

function renderDiag(result) {
  const box = document.getElementById('diagBody');
  if (!box) return;

  const hasFail = result.steps.some(s => s.status === FAIL);
  const hasWarn = result.steps.some(s => s.status === WARN);

  // Ringkasan bahasa awam untuk user
  let summary;
  if (!hasFail && !hasWarn) {
    summary = `
      <div style="background:#E7F3E9;border:1px solid #BFE3C6;border-radius:12px;padding:14px;text-align:center;">
        <div style="font-size:28px;">✅</div>
        <div style="font-weight:800;font-size:15px;color:#2E7D32;">Data Anda Aman &amp; Tersinkron</div>
        <div style="font-size:13px;color:#555;margin-top:6px;">Semua pemeriksaan berhasil. Data usaha Anda tersimpan dengan baik di server.</div>
      </div>`;
  } else if (!hasFail) {
    summary = `
      <div style="background:#FFF4D6;border:1px solid #F2D38A;border-radius:12px;padding:14px;text-align:center;">
        <div style="font-size:28px;">⚠️</div>
        <div style="font-weight:800;font-size:15px;">Ada Hal yang Perlu Diperhatikan</div>
        <div style="font-size:13px;color:#555;margin-top:6px;">Data Anda tersinkron, tapi ada beberapa catatan. Jika ada masalah, coba muat ulang aplikasi.</div>
      </div>`;
  } else {
    const offline = result.steps.find(s => s.name.includes('internet') && s.status === FAIL);
    summary = `
      <div style="background:#FBEAE7;border:1px solid #F0B8B0;border-radius:12px;padding:14px;text-align:center;">
        <div style="font-size:28px;">❌</div>
        <div style="font-weight:800;font-size:15px;color:#B3261E;">Data Belum Tersinkron</div>
        <div style="font-size:13px;color:#555;margin-top:6px;">${offline ? 'Perangkat Anda sedang <b>tidak terhubung internet</b>. Data tetap aman di HP — akan otomatis tersinkron saat online.' : 'Ada masalah koneksi ke server. Data tetap aman di HP. Coba muat ulang aplikasi, atau kirim hasil pemeriksaan ke admin.'}</div>
      </div>`;
  }

  const rows = result.steps.map(s => `
    <div style="display:flex;align-items:flex-start;gap:10px;padding:9px 0;border-bottom:1px solid var(--border);">
      <div style="font-size:16px;flex-shrink:0;">${ICON[s.status]}</div>
      <div style="flex:1;min-width:0;">
        <div style="font-size:13px;font-weight:700;">${escapeHtml(s.label || s.name)}</div>
        <div class="muted" style="font-size:11.5px;">${escapeHtml(s.detail)}</div>
      </div>
    </div>`).join('');

  box.innerHTML = `
    ${summary}
    <details style="margin-top:12px;">
      <summary style="font-size:13px;color:var(--ink-soft);cursor:pointer;padding:8px 0;">🔍 Hasil Pemeriksaan (${result.steps.length} langkah)</summary>
      <div style="margin-top:8px;">${rows}</div>
    </details>`;
}

export function diagPlainText(result) {
  return '[Diagnosa Sinkronisasi Laundry ' + new Date().toISOString() + ']\n' +
    result.steps.map(s => `${ICON[s.status]} ${s.name}\n    ${s.detail}`).join('\n') +
    '\n' + result.summary;
}

let _running = false;
let _lastResult = null;

export async function openSyncDiag() {
  if (_running) return;
  if (typeof window.openModal !== 'function') {
    showToast('Modal tidak tersedia — muat ulang halaman', 'error', 4000);
    return;
  }
  window.openModal(`
    <div class="modal-head"><h2>🩺 Diagnosa Sinkronisasi</h2><button class="modal-close" onclick="closeModal()">✕</button></div>
    <div id="diagBody"><p class="muted">Mengecek…</p></div>
    <div class="btn-row" style="margin-top:14px;">
      <button class="btn btn-secondary" onclick="copyDiagResult()">📋 Salin Hasil</button>
      <button class="btn btn-secondary" onclick="sendDiagWA()">💬 Kirim ke Admin</button>
    </div>
  `);
  _running = true;
  const box = document.getElementById('diagBody');
  try {
    const result = await runSyncDiagnostics();
    _lastResult = result;
    renderDiag(result);
  } catch (e) {
    if (box) box.innerHTML = '<div style="font-size:13px;color:var(--red);padding:12px">Diagnosa crash: ' + escapeHtml(String(e?.message || e)) + '</div>';
  } finally {
    _running = false;
  }
}

export async function copySyncDiag() {
  const result = _lastResult;
  if (!result) return;
  try {
    const text = diagPlainText(result);
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta); ta.select();
      document.execCommand('copy'); ta.remove();
    }
    showToast('Hasil pemeriksaan disalin — kirim ke admin via WhatsApp jika perlu bantuan.');
  } catch (e) {
    showToast('Gagal menyalin — screenshot layar ini saja.', 'error');
  }
}

export function sendDiagWA() {
  const result = _lastResult;
  const text = result ? diagPlainText(result) : 'Diagnosa Kasir Solo Laundry — belum ada hasil.';
  window.open('https://wa.me/' + WA_ADMIN + '?text=' + encodeURIComponent(text), '_blank');
}

export function closeSyncDiag() {
  try { if (typeof window.closeModal === 'function') window.closeModal(); } catch (_) { /* abaikan */ }
}
