/**
 * Control Center Kasir Solo — Settings Module
 * Settings form for business info, payment, & backup
 * (konten landing pindah ke modul CMS "Konten Web"; link aplikasi
 * dikelola per kartu produk di Katalog)
 */

import { STATE, subscribe, setState } from './app-state.js';
import { storage } from './storage.js';
import { showToast } from './toast.js';
import { confirmDialog } from './dialog.js';
import { supabaseFetch, supabaseStorageUpload } from './api.js';
import { normalizePhone } from './utils.js';

function escapeAttribute(value) {
  return String(value || '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

const MAX_QRIS_SIZE = 5 * 1024 * 1024;
const QRIS_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);

// Nomor rekening write-only: browser hanya memegang last4/masked dari server.
// accountNumber di state lokal hanya berisi ketikan baru yang belum disimpan.
const MOCK_PAYMENT_SETTINGS = {
  qrisUrl: '',
  bank: '',
  accountNumber: '',
  accountNumberLast4: '',
  accountNumberMasked: '',
  accountNumberSet: false,
  accountName: ''
};

function maskLocalAccountNumber(payment) {
  const num = String(payment?.accountNumber || '').replace(/\s+/g, '');
  if (!num || /[•*]/.test(num)) return { ...payment, accountNumber: '' };
  return {
    ...payment,
    accountNumber: '',
    accountNumberLast4: num.slice(-4),
    accountNumberMasked: `••••${num.slice(-4)}`,
    accountNumberSet: true
  };
}

function getPaymentSettings(settings = STATE.settings || {}) {
  return {
    ...MOCK_PAYMENT_SETTINGS,
    ...(settings.payment || {})
  };
}

/**
 * Initialize settings module
 */
export function initSettings() {

  // Tab Pengaturan: Umum | Pembayaran | Data
  window.switchSettingsTab = function (tab) {
    document.querySelectorAll('#settingsTabs .content-tab').forEach((b) => {
      const on = b.dataset.stab === tab;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', String(on));
    });
    const v = (id) => { const el = document.getElementById(id); if (el) el.hidden = id !== `setView${tab.charAt(0).toUpperCase()}${tab.slice(1)}`; };
    v('setViewUmum'); v('setViewPembayaran'); v('setViewAi'); v('setViewData');
    if (tab === 'ai') window.refreshProductionPage?.('settings');
  };
  window.switchSettingsTab('umum');
  document.querySelectorAll('#settingsTabs .content-tab').forEach((b) => {
    b.addEventListener('click', () => window.switchSettingsTab(b.dataset.stab));
  });

  // Subscribe to settings changes
  subscribe('settings', renderSettingsForm);
  subscribe('catalog', renderSettingsForm); // for app count in info
  
  // Bersihkan nomor rekening utuh sisa versi lama dari state lokal.
  const scrubbed = maskLocalAccountNumber(getPaymentSettings());
  if (scrubbed.accountNumber !== getPaymentSettings().accountNumber) {
    const merged = { ...(STATE.settings || {}), payment: scrubbed };
    storage.set('settings', merged);
    setState('settings', merged);
  }

  // Initial render
  renderSettingsForm();
  syncPaymentSettingsFromSupabase();
  syncBizSettingsFromSupabase();

  // Bind save buttons
  const saveBizBtn = document.querySelector('button[onclick="saveBizSettings()"]');
  if (saveBizBtn) saveBizBtn.addEventListener('click', saveBizSettings);

  const savePaymentBtn = document.querySelector('button[onclick="savePaymentSettings()"]');
  if (savePaymentBtn) savePaymentBtn.addEventListener('click', savePaymentSettings);

  const qrisUpload = document.getElementById('setQrisUpload');
  if (qrisUpload) qrisUpload.addEventListener('change', handleQrisUpload);
}

/**
 * Render settings form with current state
 */
export function renderSettingsForm() {
  const s = STATE.settings || {};

  // Biz info fields
  const bizFields = {
    setBizName: s.bizName || '',
    setBizTag: s.bizTag || '',
    setBizAddr: s.bizAddr || '',
    setBizPhone: s.bizPhone || '',
    setBizEmail: s.bizEmail || '',
    setBizWa: s.bizWa || '',
    setBizIg: s.bizIg || ''
  };

  Object.entries(bizFields).forEach(([id, value]) => {
    const el = document.getElementById(id);
    if (el) el.value = value;
  });

  const payment = getPaymentSettings(s);
  const paymentFields = {
    setQrisUrl: payment.qrisUrl,
    setBankName: payment.bank,
    setAccountNumber: payment.accountNumber,
    setAccountName: payment.accountName
  };

  Object.entries(paymentFields).forEach(([id, value]) => {
    const el = document.getElementById(id);
    if (el) el.value = value;
  });
  const accountEl = document.getElementById('setAccountNumber');
  if (accountEl) {
    accountEl.value = '';
    accountEl.placeholder = payment.accountNumberMasked
      ? `Tersimpan ${payment.accountNumberMasked} — kosongkan untuk mempertahankan, isi untuk mengganti`
      : 'Nomor rekening';
    accountEl.autocomplete = 'off';
  }

  const qrisPreview = document.getElementById('qrisUploadPreview');
  if (qrisPreview) {
    qrisPreview.innerHTML = payment.qrisUrl
      ? `<img src="${escapeAttribute(payment.qrisUrl)}" alt="Gambar QRIS merchant" loading="lazy"><span>QRIS tersimpan</span>`
      : '';
    qrisPreview.hidden = !payment.qrisUrl;
  }

  const paymentStatus = document.getElementById('paymentSettingsStatus');
  if (paymentStatus) {
    const configured = payment.qrisUrl || payment.bank || payment.accountNumber || payment.accountNumberSet || payment.accountName;
    paymentStatus.textContent = configured ? 'Siap dipakai' : 'Belum diatur';
    paymentStatus.classList.toggle('is-ready', !!configured);
  }
}

/**
 * Save business info settings
 */
window.saveBizSettings = async function() {
  const newSettings = {
    ...(STATE.settings || {}),
    bizName: (document.getElementById('setBizName')?.value || '').trim(),
    bizTag: (document.getElementById('setBizTag')?.value || '').trim(),
    bizAddr: (document.getElementById('setBizAddr')?.value || '').trim(),
    bizPhone: (document.getElementById('setBizPhone')?.value || '').trim(),
    bizEmail: (document.getElementById('setBizEmail')?.value || '').trim(),
    bizWa: normalizePhone((document.getElementById('setBizWa')?.value || '').trim()),
    bizIg: (document.getElementById('setBizIg')?.value || '').trim()
  };

  // Basic validation
  if (!newSettings.bizName) {
    showToast('Nama usaha wajib diisi', 2000, 'warning');
    return;
  }
  if (!newSettings.bizWa) {
    showToast('Nomor WhatsApp wajib diisi', 2000, 'warning');
  }
  if (!newSettings.bizEmail) {
    showToast('Email wajib diisi', 2000, 'warning');
  }

  const success = await storage.set('settings', newSettings);
  if (success) {
    setState('settings', newSettings);

    // Sink ke Supabase — dulu local-only (IndexedDB) sehingga Info Usaha
    // hilang lintas perangkat dan tak dikonsumsi siapa pun.
    const cloudRes = await supabaseFetch('/rest/v1/settings?on_conflict=key', {
      method: 'POST',
      data: {
        key: 'biz_info',
        value: {
          bizName: newSettings.bizName,
          bizTag: newSettings.bizTag,
          bizAddr: newSettings.bizAddr,
          bizPhone: newSettings.bizPhone,
          bizEmail: newSettings.bizEmail,
          bizWa: newSettings.bizWa,
          bizIg: newSettings.bizIg
        }
      },
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }
    });

    if (cloudRes.ok) {
      showToast('Info usaha disimpan & tersinkron', 2000, 'success');
    } else {
      showToast('Tersimpan lokal — sinkron ke cloud gagal', 3000, 'warning');
    }
  } else {
    showToast('Gagal menyimpan info usaha', 2000, 'error');
    renderSettingsForm(); // Revert
  }
};

/** Tarik Info Usaha dari Supabase (sumber kebenaran cloud) saat init */
async function syncBizSettingsFromSupabase() {
  try {
    const res = await supabaseFetch('/rest/v1/settings?key=eq.biz_info&select=value&limit=1');
    if (!res.ok || !Array.isArray(res.data) || !res.data.length) return;
    const value = typeof res.data[0].value === 'string'
      ? (() => { try { return JSON.parse(res.data[0].value); } catch { return {}; } })()
      : (res.data[0].value || {});
    const biz = {};
    ['bizName', 'bizTag', 'bizAddr', 'bizPhone', 'bizEmail', 'bizWa', 'bizIg'].forEach((k) => {
      if (typeof value[k] === 'string' && value[k]) biz[k] = value[k];
    });
    if (!Object.keys(biz).length) return;
    const merged = { ...(STATE.settings || {}), ...biz };
    await storage.set('settings', merged);
    setState('settings', merged);
  } catch (error) {
    console.warn('Business settings sync skipped:', error);
  }
}

/** Tarik pengaturan pembayaran dari Supabase (sumber kebenaran cloud) */
async function syncPaymentSettingsFromSupabase() {
  try {
    const res = await supabaseFetch('/rest/v1/settings?key=in.(qris_url,bank_info)&select=key,value');
    if (!res.ok || !Array.isArray(res.data) || !res.data.length) return;
    const fromCloud = { ...getPaymentSettings() };
    res.data.forEach((row) => {
      const value = typeof row.value === 'string' ? (() => { try { return JSON.parse(row.value); } catch { return {}; } })() : (row.value || {});
      if (row.key === 'qris_url') fromCloud.qrisUrl = value.url || '';
      if (row.key === 'bank_info') {
        fromCloud.bank = value.bank || '';
        // Server hanya mengirim last4/masked; nomor utuh tidak ke browser.
        fromCloud.accountNumber = '';
        fromCloud.accountNumberLast4 = value.account_number_last4 || '';
        fromCloud.accountNumberMasked = value.account_number_masked || '';
        fromCloud.accountNumberSet = Boolean(value.account_number_set);
        fromCloud.accountName = value.account_name || '';
      }
    });
    const merged = { ...(STATE.settings || {}), payment: fromCloud };
    await storage.set('settings', merged);
    setState('settings', merged);
  } catch (error) {
    console.warn('Payment settings sync skipped:', error);
  }
}

async function handleQrisUpload(event) {
  const file = event.target.files?.[0];
  const preview = document.getElementById('qrisUploadPreview');
  if (!file) return;
  if (!QRIS_TYPES.has(file.type)) {
    showToast('Format QRIS harus PNG, JPG, atau WebP', 2500, 'warning');
    event.target.value = '';
    return;
  }
  if (file.size > MAX_QRIS_SIZE) {
    showToast('Ukuran gambar QRIS maksimal 5 MB', 2500, 'warning');
    event.target.value = '';
    return;
  }

  const localUrl = URL.createObjectURL(file);
  if (preview) {
    preview.innerHTML = `<img src="${escapeAttribute(localUrl)}" alt="Gambar QRIS yang dipilih"><span>Meng-upload QRIS…</span>`;
    preview.hidden = false;
  }

  const upload = await supabaseStorageUpload('qris', file);
  if (!upload.ok || !upload.data?.publicUrl) {
    showToast(upload.data?.error || 'Upload QRIS gagal. Coba lagi.', 3000, 'error');
    return;
  }
  const urlInput = document.getElementById('setQrisUrl');
  if (urlInput) urlInput.value = upload.data.publicUrl;
  if (preview) preview.innerHTML = `<img src="${escapeAttribute(upload.data.publicUrl)}" alt="Gambar QRIS merchant"><span>QRIS berhasil di-upload</span>`;
  showToast('QRIS berhasil di-upload. Klik Simpan untuk menerapkan.', 3000, 'success');
}

window.savePaymentSettings = async function() {
  const payment = {
    qrisUrl: (document.getElementById('setQrisUrl')?.value || '').trim(),
    bank: (document.getElementById('setBankName')?.value || '').trim(),
    accountNumber: (document.getElementById('setAccountNumber')?.value || '').trim(),
    accountName: (document.getElementById('setAccountName')?.value || '').trim()
  };

  if (payment.qrisUrl && !/^https?:\/\//i.test(payment.qrisUrl)) {
    showToast('URL QRIS harus diawali http:// atau https://', 2500, 'warning');
    return;
  }
  const saved = getPaymentSettings();
  const hasSavedAccount = Boolean(saved.accountNumberSet);
  const hasBankDetails = payment.bank || payment.accountNumber || payment.accountName;
  // Nomor kosong + ada nomor tersimpan = pertahankan (server-side).
  if (hasBankDetails && (!payment.bank || (!payment.accountNumber && !hasSavedAccount) || !payment.accountName)) {
    showToast('Lengkapi semua detail rekening atau kosongkan semuanya', 2500, 'warning');
    return;
  }
  const clearAccount = !hasBankDetails && hasSavedAccount;

  const cloudRows = [
    { key: 'qris_url', value: { url: payment.qrisUrl } },
    { key: 'bank_info', value: { bank: payment.bank, account_number: payment.accountNumber, account_name: payment.accountName, ...(clearAccount ? { clear_account_number: true } : {}) } }
  ];
  const cloudRes = await supabaseFetch('/rest/v1/settings?on_conflict=key', {
    method: 'POST',
    data: cloudRows,
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }
  });
  if (!cloudRes.ok) {
    showToast('Gagal menyimpan pembayaran ke Supabase', 2500, 'error');
    return;
  }

  const localPayment = clearAccount
    ? { ...payment, accountNumber: '', accountNumberLast4: '', accountNumberMasked: '', accountNumberSet: false }
    : payment.accountNumber
      ? maskLocalAccountNumber(payment)
      : { ...payment, accountNumber: '', accountNumberLast4: saved.accountNumberLast4 || '', accountNumberMasked: saved.accountNumberMasked || '', accountNumberSet: hasSavedAccount };
  const newSettings = { ...(STATE.settings || {}), payment: localPayment };
  const success = await storage.set('settings', newSettings);
  if (success) {
    setState('settings', newSettings);
    showToast('Pengaturan pembayaran Kaki5 disimpan', 2000, 'success');
  } else {
    showToast('Gagal menyimpan pengaturan pembayaran', 2000, 'error');
    renderSettingsForm();
  }
};

/**
 * Export admin backup
 */
window.exportAdminBackup = async function() {
  try {
    const data = {
      version: '1.0',
      timestamp: new Date().toISOString(),
      settings: STATE.settings || {},
      catalog: STATE.catalog || [],
      leads: STATE.leads || [],
      products: STATE.products || [],
      license: STATE.license || {}
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kasir-admin-backup-${new Date().toISOString().slice(0,10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup berhasil diekspor', 2000, 'success');
  } catch (e) {
    console.error('Export backup error:', e);
    showToast('Gagal ekspor backup', 2000, 'error');
  }
};

/**
 * Import admin backup
 */
window.importAdminBackup = async function(event) {
  const file = event.target.files[0];
  if (!file) return;

  try {
    const text = await file.text();
    const data = JSON.parse(text);

    // Validate structure
    if (!data.version) throw new Error('Format backup tidak valid');

    // Restore each section
    if (data.settings) {
      const imported = { ...data.settings, payment: maskLocalAccountNumber(getPaymentSettings(data.settings)) };
      await storage.set('settings', imported);
      setState('settings', imported);
    }
    if (data.catalog) {
      await storage.set('catalog', data.catalog);
      setState('catalog', data.catalog);
    }
    if (data.leads) {
      await storage.set('leads', data.leads);
      setState('leads', data.leads);
    }
    if (data.products) {
      await storage.set('products', data.products);
      setState('products', data.products);
    }
    if (data.license) {
      await storage.set('license', data.license);
      setState('license', data.license);
    }

    showToast('Backup berhasil diimpor', 2000, 'success');
    // Refresh current screen
    const currentScreen = document.querySelector('#screen-settings.active');
    if (currentScreen && currentScreen.id === 'screen-settings') {
      renderSettingsForm();
    }
  } catch (e) {
    console.error('Import backup error:', e);
    showToast('Gagal impor backup: ' + e.message, 3000, 'error');
  } finally {
    event.target.value = ''; // Reset file input
  }
};

/**
 * Confirm reset all admin data
 */
window.confirmResetAdminData = async function() {
  if (await confirmDialog('⚠️ PERINGATAN: Akan menghapus SEMUA data admin (leads, katalog, settings, produk lisensi). Tindakan ini TIDAK DAPAT DIBATALKAN.\n\nLanjutkan?')) {
    resetAdminData();
  }
};

async function resetAdminData() {
  try {
    await storage.clearAll();
    // Reset state
    setState('settings', {});
    setState('catalog', []);
    setState('leads', []);
    setState('products', []);
    setState('license', {});
    showToast('Semua data admin dihapus', 2000, 'success');
    renderSettingsForm();
  } catch (e) {
    console.error('Reset error:', e);
    showToast('Gagal menghapus data', 2000, 'error');
  }
}

/**
 * Selesaikan onboarding pertama kali (tombol "Mulai Pakai Admin")
 */
window.finishAdminOnboarding = async function() {
  const bizName = document.getElementById('onbBizName')?.value.trim();
  const ownerName = document.getElementById('onbOwnerName')?.value.trim();
  const phone = document.getElementById('onbPhone')?.value.trim();

  if (!bizName) {
    showToast('Nama usaha wajib diisi', 2000, 'warning');
    document.getElementById('onbBizName')?.focus();
    return;
  }

  const newSettings = {
    ...(STATE.settings || {}),
    bizName,
    ownerName: ownerName || 'Admin',
    phone: phone || ''
  };

  const ok = await storage.set('settings', newSettings);
  if (ok) setState('settings', newSettings);

  const overlay = document.getElementById('sheetOnboarding');
  if (overlay) overlay.classList.remove('open');

  showToast(ok ? 'Pengaturan awal tersimpan! 🎉' : 'Gagal menyimpan pengaturan', 2000, ok ? 'success' : 'error');
  window.dispatchEvent(new CustomEvent('app:ready'));
};