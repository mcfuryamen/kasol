// ==================== LAUNDRY LICENSE BOOTSTRAP ====================
// Menyatukan modul lisensi kaki5 (license.logic/ui/sync + quota.offline +
// purchase) dengan aplikasi laundry:
//   • migrasi sekali dari state lisensi inline lama (DB.license v2)
//   • wiring UI (chip/banner/kartu/sheet) + delegasi data-action modul
//   • boot sequence standar ekosistem: ensureUnitId → reanchor → sync →
//     verify serial-bound → push profil → gate → realtime + interval 60 dtk
import { setLicenseRefs, checkLicenseGate, enforceRevoked, renderLicenseInfoCard, updateTrialChip, hideQuotaBanner } from './license.ui.js';
import { syncLicenseStatus, syncAkunLicense, reanchorUnitId, verifyAndAssignSerial, fetchLicenseStatusFromCloud, adaSesiAkun } from './license.sync.js';
import { statusLisensiCloud, PENDING_PEMBELIAN_KEY } from './quota.offline.js';
import { startTrial, incrementTxCount, decrementTxCount, isLicensed, getLicenseStatus, getUnitId, ensureUnitId, getDeviceCode, getLicense, getLicense as getLicenseState, persistCloudLicense } from './license.logic.js';
import { openPurchaseSheet as modOpenPurchaseSheet, pollLicenseStatus, subscribeToLicenseUpdates } from './purchase.js';
import { migrateLegacyLicenseState, setSetting, getSetting, initDexie } from './db.js';
import { showToast } from './helpers.js';
import { pullCloudProfileIfOnline, resolveSessionClient } from './sync.js';
import {
  BACKUP_FORMAT_VERSION, buildBackupPayload, sanitizeProfileSettings,
  validateBackupData, generateBackupSignature, verifyBackupSignature,
  getBackupTrust, createCloudBackupEnvelope, unwrapCloudBackup,
  exportData, importData, cloudSaveBackup, cloudRestoreLatest,
  maybeOfferCloudRestore, confirmClearAll
} from './backup.js';
import { runSyncDiagnostics, openSyncDiag, copySyncDiag, sendDiagWA, closeSyncDiag } from './sync.health.js';
import { setupPWA } from './pwa.js';

/* ---- wrappers untuk POS laundry (index.html) ---- */
async function canCreateTxDetail(){
  try {
    const st = await getLicenseStatus();
    if (st.status === 'active' || st.status === 'trial') return { ok: true, status: st.status };
    return {
      ok: false, status: st.status,
      message: st.message || (st.status === 'quota-error'
        ? 'Kuota gratis belum bisa diperiksa di perangkat ini, jadi order baru ditahan dulu. Data lama tetap bisa dibuka.'
        : 'Kuota transaksi gratis bulan ini habis. Kuota segar lagi di awal bulan, atau beli lisensi untuk order tanpa batas kuota.')
    };
  } catch (_) {
    // Fail-closed untuk order baru (bukan fail-open); data lama tidak dikunci.
    return {
      ok: false, status: 'quota-error',
      message: 'Kuota gratis belum bisa diperiksa di perangkat ini, jadi order baru ditahan dulu. Data lama tetap bisa dibuka — tutup lalu buka lagi aplikasi, atau hubungi admin bila tetap muncul.'
    };
  }
}
async function canCreateTx(){
  const hasil = await canCreateTxDetail();
  if (!hasil.ok && hasil.status === 'quota-error') showToast('⚠️ ' + hasil.message, 'warning', 7000);
  return hasil.ok;
}
async function bumpTx(){
  try { await incrementTxCount(); } catch (_){ /* non-kritikel */ }
  try { await updateTrialChip(); } catch (_){ }
}

/* ---- UI helpers laundry ---- */
async function openLicenseSheet(){
  // Alias lama: satu modal lisensi bersama untuk chip header, baris Akun
  // Kasol, dan tombol mana pun (window.openLicenseModal).
  try { hideQuotaBanner(); } catch (_){ }
  if (typeof window.openLicenseModal === 'function') { await window.openLicenseModal(); return; }
  const m = await import('./account.ui.js');
  await m.openLicenseModal();
}
async function openPurchaseSheet(){
  try { await modOpenPurchaseSheet(); } catch (e){
    console.warn('[LICENSE] purchase sheet gagal:', e);
  }
}
async function refreshLicenseUI(){
  try { await updateTrialChip(); } catch (_){ }
  try { await renderLicenseInfoCard(); } catch (_){ }
  try { await checkLicenseGate(); } catch (_){ }
}

/* ---- delegasi data-action dari markup modul (laundry tanpa CSP dispatcher) ---- */
function bindDataActions(){
  document.addEventListener('click', (e) => {
    const el = e.target && e.target.closest ? e.target.closest('[data-action]') : null;
    if (!el) return;
    const a = el.getAttribute('data-action');
    if (a === 'open-purchase-sheet'){ e.preventDefault();
      // Sheet pembelian (z 640) di bawah modal lisensi akun (z 642):
      // tutup modalnya dulu supaya sheet pembelian tampil di depan.
      import('./modal.js').then(m => m.closeModal('licenseAccountModal')).catch(() => {});
      openPurchaseSheet(); }
    else if (a === 'check-license-status'){ e.preventDefault(); (async () => {
      // Item 1: cek manual juga lewat runLicenseSync — syncLicenseStatus()
      // langsung akan mentok di pagar 'account-managed' dan tidak me-refresh
      // lisensi akun (mis. pencabutan di server tak terlihat).
      await runLicenseSync().catch(() => {});
      await refreshLicenseUI();
    })(); }
    else if (a === 'buy-gate'){ e.preventDefault(); openPurchaseSheet(); }
    else if (a === 'close-sheet-purchase'){
      // Tombol ✕ header sticky sheet pembelian — closeModal agar
      // focus-trap modal ikut dibersihkan (pola kaki5 app.js:412).
      e.preventDefault();
      import('./modal.js').then(m => m.closeModal('sheetPurchase')).catch(() => {});
    }
    else if (a === 'trigger-bukti-input'){
      e.preventDefault();
      // Dua fase (pola dispatcher kaki5): foto belum dipilih → buka file picker;
      // foto sudah dipilih → kirim bukti.
      if (window._ksr_currentBuktiFile){
        import('./purchase.js')
          .then(m => m.submitPurchase(window._ksr_purchaseUnitId, window._ksr_purchaseDeviceCode))
          .catch(() => {});
      } else {
        const f = document.getElementById('buktiInput');
        if (f) f.click();
      }
    }
  });
  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el && el.getAttribute && el.getAttribute('data-action') === 'handle-bukti-upload'){
      import('./purchase.js').then(m => m.handleBuktiUpload(e)).catch(() => {});
    }
  });
  // Klik backdrop sheet lisensi/pembelian menutup sheet
  document.addEventListener('click', (e) => {
    const bd = e.target && e.target.closest ? e.target.closest('.license-sheet-backdrop') : null;
    if (bd){
      const holder = bd.closest('.license-sheet');
      if (holder) import('./modal.js').then(m => m.closeModal(holder.id)).catch(() => {});
    }
  });
  // Escape menutup sheet Beli Lisensi (jalur Escape generik app.js hanya
  // menutup modalBackdrop + sheet syarat). Sheet syarat di atasnya (z 646)
  // didahulukan: selama syarat terbuka, Escape tidak menutup pembelian.
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const syarat = document.getElementById('sheetSyarat');
    if (syarat && syarat.classList.contains('open')) return;
    const sheet = document.getElementById('sheetPurchase');
    if (sheet && sheet.classList.contains('open')){
      import('./modal.js').then(m => m.closeModal('sheetPurchase')).catch(() => {});
    }
  });
}

/* ---- Fase B1: lisensi mengikuti AKUN, bukan perangkat (Item 1) ---- */
let _licenseSyncInFlight = null;
async function runLicenseSync(){
  if (!navigator.onLine || _licenseSyncInFlight) return _licenseSyncInFlight;
  _licenseSyncInFlight = (async () => {
    // Kalau ada sesi Akun Kasol, RPC `app_my_license` adalah SATU-SATUNYA
    // sumber kebenaran. Jalur legacy (tabel clients / unit_id) sengaja
    // DILEWATI: pada perangkat yang belum punya baris clients, jalur itu akan
    // menganggap lisensi "not-found" lalu mencabut lisensi akun yang sah.
    // Tanpa sesi akun jalur legacy tetap dipakai → instalasi lama tidak mati.
    const akun = await syncAkunLicense().catch(() => ({ handled: false, reason: 'error' }));
    if (akun && akun.handled) {
      return { ok: !!akun.ok, reason: akun.code || 'account', message: akun.message, data: akun.data };
    }
    // Pasti tidak ada sesi akun (logout/ganti akun) → kode referral &
    // pending akun lama dibersihkan, tidak menempel ke akun berikutnya.
    if ((await adaSesiAkun().catch(() => 'error')) === 'tidak') {
      try {
        localStorage.removeItem('kasol-kode-referral');
        localStorage.removeItem('kasol-kode-referral-hasil');
        localStorage.removeItem(PENDING_PEMBELIAN_KEY);
      } catch (_){ /* abaikan */ }
    }
    const result = await syncLicenseStatus().catch(() => ({ ok: false, reason: 'network' }));
    if (result && result.revoked && window._ksr_enforceRevoked) await window._ksr_enforceRevoked();
    return result;
  })().catch(() => ({ ok: false, reason: 'network' })).finally(() => { _licenseSyncInFlight = null; });
  return _licenseSyncInFlight;
}

async function boot(){
  // DEXIE (Item 2, 2026-12-06): inisialisasi + migrasi SATU KALI
  // localStorage → IndexedDB sebagai langkah PALING AWAL boot — sebelum
  // modul lisensi membaca setting. Tanpa dexie.min.js (vendor, ditempatkan
  // pemilik) initDexie() no-op dan boot lanjut normal di localStorage;
  // boot lisensi TIDAK BOLEH gagal karena Dexie.
  try { await initDexie(); } catch (_){ /* Dexie tidak tersedia — jalur localStorage tetap jalan */ }

  try { await migrateLegacyLicenseState(); } catch (_){ }

  // AKUN KASOL (Item 1, 2026-12-06): init akun = langkah AWAL boot — gerbang
  // login tampil sebagai layer pertama bila belum ada sesi. Urutan boot
  // lisensi di bawah ini TIDAK diubah.
  try {
    const akunUI = await import('./account.ui.js');
    await akunUI.initAkun();
  } catch (e){ console.warn('[AKUN] init gagal:', e?.message || e); }
  try {
    const akun = await import('./account.js');
    window._ksr_akun = { peran: akun.peran, boleh: akun.boleh, sudahLogin: akun.sudahLogin, infoAkun: akun.infoAkun };
  } catch (_){ /* jembatan peran opsional — guard inline fail-open */ }
  try {
    const { bindAkunSesi } = await import('./sync.js');
    window._ksr_bindAkunSesi = bindAkunSesi;
  } catch (_){ /* pengikat sesi opsional */ }

  // Wiring UI (refs ala kaki5) + jendela global untuk POS/QA
  setLicenseRefs({
    updateTrialChip: async () => { try { await updateTrialChip(); } catch (_){ } },
    renderLicenseInfoCard: async () => { try { await renderLicenseInfoCard(); } catch (_){ } },
    checkLicenseGate: async () => { try { await checkLicenseGate(); } catch (_){ } },
    openLicenseSheet,
    openPurchaseSheet,
  });
  window._ksr_updateTrialChip = async () => { try { await updateTrialChip(); } catch (_){ } };
  window._ksr_checkLicenseGate = async () => { try { await checkLicenseGate(); } catch (_){ } };
  window._ksr_renderLicenseInfoCard = async () => { try { await renderLicenseInfoCard(); } catch (_){ } };
  window._ksr_enforceRevoked = async () => { try { await enforceRevoked(); } catch (_){ } };
  window._ksr_pollLicenseStatus = (unitId) => { try { pollLicenseStatus(unitId); } catch (_){ } };
  window._ksr_runLicenseSync = runLicenseSync;
  window._ksr_pullProfile = (silent = true) => { try { return pullCloudProfileIfOnline(silent); } catch (_){ return Promise.resolve(); } };
  // Jembatan sesi profil untuk index.html inline: sesi Akun Kasol yang
  // sudah login sebagai jalur utama push/pull profil + laporan error.
  window._ksr_profileSession = (unitId) => resolveSessionClient(unitId);
  // BACKUP v5 + DIAGNOSA (Item 3, 2026-12-06): jembatan untuk wrapper inline
  // di index.html (backupData/restoreData/cloudSaveBackup/cloudRestoreLatest/
  // confirmClearAll/runDiagnosa/copyDiagResult/sendDiagWA). Modul gagal
  // dimuat → wrapper inline menampilkan toast, bukan crash.
  window._ksr_backup = {
    BACKUP_FORMAT_VERSION, buildBackupPayload, sanitizeProfileSettings,
    validateBackupData, generateBackupSignature, verifyBackupSignature,
    getBackupTrust, createCloudBackupEnvelope, unwrapCloudBackup,
    exportData, importData, cloudSaveBackup, cloudRestoreLatest,
    maybeOfferCloudRestore, confirmClearAll
  };
  window._ksr_diag = {
    runSyncDiagnostics, openSyncDiag, copySyncDiag, sendDiagWA, closeSyncDiag
  };
  window.openLicenseSheet = openLicenseSheet;
  window.openPurchaseSheet = openPurchaseSheet;
  window.LicenseAPI = {
    getLicenseStatus, isLicensed, startTrial, incrementTxCount, decrementTxCount, canCreateTx, canCreateTxDetail, bumpTx,
    getUnitId, getDeviceCode, getLicense: getLicenseState, syncLicenseStatus, runLicenseSync, checkLicenseGate,
    updateTrialChip, openLicenseSheet, openPurchaseSheet, enforceRevoked,
  };

  bindDataActions();

  // Boot sequence standar ekosistem (ala kaki5 app.js)
  try { await ensureUnitId(); } catch (_){ }
  try { await reanchorUnitId(); } catch (_){ }
  try { await runLicenseSync(); } catch (_){ }
  try {
    const lic = await getLicense();
    // Fase B1: serial lisensi AKUN bukan baris `clients` (device-bound HMAC).
    // verifyAndAssignSerial() akan selalu 'serial-not-found' — dan berisiko
    // memicu overlay mismatch palsu. Validasi lisensi akun sudah otoritatif di
    // RPC app_my_license, jadi lewati jalur lama ini.
    if (lic && lic.source === 'account') {
      /* lewati — lisensi akun */
    } else if (lic && lic.status === 'active' && lic.serial && lic.source === 'cloud-clients'){
      const unitId = await getUnitId();
      await verifyAndAssignSerial(lic.serial, unitId).catch(() => { /* self-healing opsional */ });
    }
  } catch (_){ }
  // ONBOARDING ala kaki5 (2026-10-03): TANPA gate blocking. status 'none'
  // → (a) cek cloud: lisensi aktif → persist lokal (continueKnownDevice);
  // (b) selain itu auto startTrial — tier gratis kuota langsung aktif.
  // Profil dilengkapi lewat banner non-blocking (checkProfileNotification).
  try {
    let st = await getLicenseStatus();
    if (st.status === 'none') {
      try {
        const cloud = await fetchLicenseStatusFromCloud();
        if (cloud && statusLisensiCloud(cloud) === 'aktif') await persistCloudLicense(cloud);
      } catch (_){ /* offline — startTrial tetap */ }
      await startTrial();
      st = await getLicenseStatus();
    }
    if (st.status !== 'none'){
      // P1 paritas kaki5 (2026-10-03): tarik profil cloud dulu di boot
      // (device baru/install ulang tidak kehilangan profil), baru backfill.
      try { await pullCloudProfileIfOnline(); } catch (_){ /* non-kritikel */ }
      const { ensureSynced } = await import('./sync.js');
      await ensureSynced({ silent: true });
    }
  } catch (_){ }
  try { await checkLicenseGate(); } catch (_){ }
  try { await updateTrialChip(); } catch (_){ }
  try {
    const unitId = await getUnitId();
    if (unitId) subscribeToLicenseUpdates(unitId);
  } catch (_){ }
  // BACKUP v5 (Item 3): tawarkan pulihkan dari cloud bila perangkat
  // berlisensi tapi data lokal kosong (maks 1×/hari, tidak pernah
  // mengganggu boot — semua kegagalan ditelan di dalam).
  try { maybeOfferCloudRestore().catch(() => {}); } catch (_){ }
  // Cek berkala + saat kembali online / tab terlihat
  setInterval(async () => {
    try { await runLicenseSync(); } catch (_){ }
    try { await checkLicenseGate(); } catch (_){ }
  }, 60 * 1000);
  window.addEventListener('online', async () => {
    try { await runLicenseSync(); } catch (_){ }
    try { await checkLicenseGate(); } catch (_){ }
    // P2 paritas kaki5: kembali online → push profil nunggu (backfill-only).
    try { (await import('./sync.js')).ensureSynced({ silent: true }); } catch (_){ }
  });
  window.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible'){
      runLicenseSync().catch(() => {});
      checkLicenseGate().catch(() => {});
    }
  });
  // Konsen S&K non-blocking ala kaki5 (2026-10-03): catat tcAcceptedAt,
  // baris "✓ Saya Setuju" disembunyikan; disegarkan tiap Pengaturan dibuka.
  window._ksr_acceptTC = async () => {
    try { await setSetting('tcAcceptedAt', new Date().toISOString()); } catch (_){ }
    const row = document.getElementById('tcAcceptRow');
    if (row) row.style.display = 'none';
    showToast('✅ Terima kasih — persetujuan tersimpan', 'success', 3000);
  };
  window._ksr_tcState = async () => {
    let accepted = false;
    try { accepted = !!await getSetting('tcAcceptedAt', null); } catch (_){ }
    const row = document.getElementById('tcAcceptRow');
    if (row) row.style.display = accepted ? 'none' : 'block';
  };
  window.acceptTC = window._ksr_acceptTC;
  try { window._ksr_tcState(); } catch (_){ }
  try { if (window.checkProfileNotification) window.checkProfileNotification(); } catch (_){ }
  // PWA (Item 4, 2026-12-06): pola kaki5 — setupPWA setelah settings siap
  // (di kaki5: checkProfileNotification → setupPWA → subscribeToLicenseUpdates;
  // di laundry subscribe sudah jalan di atas — urutan boot lisensi Item 1/2/3
  // TIDAK diubah). setupPWA: registrasi SW (+ unregister di host dev),
  // deteksi terpasang, listener display-mode, status awal baris install.
  // Listener beforeinstallprompt/appinstalled sudah aktif sejak modul pwa.js
  // dievaluasi (top-level, saat impor di atas) — prompt tidak hilang walau
  // boot masih berjalan.
  try { setupPWA(); } catch (_){ /* PWA opsional — app tetap jalan tanpa SW */ }
  // Sinyal ke index.html: status lisensi siap (banner profil boleh dirender)
  window.dispatchEvent(new Event('laundry-license-ready'));
}

boot();
