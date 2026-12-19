// ==================== LICENSE UI (ESM) ====================
// DOM operations only. NO crypto, NO direct DB access.
import { getLicense, isLicensed, getLicenseStatus, markLicenseRevoked, persistCloudLicense, getDeviceIdentity, getTxQuota } from './license.logic.js';
import { statusLisensiCloud, pendingUntukAkun, PENDING_PEMBELIAN_KEY } from './quota.offline.js';

/** Cermin pending pembelian milik akun login: pesanan RPC tercatat
 *  membawa order_id/payable/unique_code dari server; pending lama
 *  tanpa orderId ditampilkan apa adanya (belum tercatat). */
async function pendingPembelianSaya() {
  try {
    const raw = localStorage.getItem(PENDING_PEMBELIAN_KEY);
    if (!raw) return null;
    const pending = JSON.parse(raw);
    const { akunKlien } = await import('./account.js');
    const akun = akunKlien();
    if (!akun) return null;
    const { data } = await akun.auth.getSession();
    const user = data && data.session && data.session.user;
    const accountId = (user && !user.is_anonymous) ? user.id : null;
    if (!pendingUntukAkun(pending, accountId)) {
      try { localStorage.removeItem(PENDING_PEMBELIAN_KEY); } catch (_) { /* abaikan */ }
      return null;
    }
    return pending;
  } catch (_) { return null; }
}
import { APP_VERSION } from './version.js';
import { escapeHtml } from './helpers.js';
import { rateLimiters } from './helpers.pure.js';
import { showToast } from './helpers.js';

// ----- UI wiring (refs injected by app.js to avoid circular imports) -----
let _updateTrialChip = null;
let _renderLicenseInfoCard = null;
let _checkLicenseGate = null;
let _openLicenseSheet = null;
let _openPurchaseSheet = null;

export function setLicenseRefs(refs) {
  _updateTrialChip = refs.updateTrialChip;
  _renderLicenseInfoCard = refs.renderLicenseInfoCard;
  _checkLicenseGate = refs.checkLicenseGate;
  _openLicenseSheet = refs.openLicenseSheet;
  _openPurchaseSheet = refs.openPurchaseSheet;
}

// ── Overlay helpers ─────────────────────────────────────────────────
// Use centralized modal management with focus trap (a11y)
import { openModal, closeModal, registerModalSelector } from './modal.js';

// Register custom selector for lockOverlay (uses .card.license-lock-card)
registerModalSelector('lockOverlay', '.card.license-lock-card');

export async function openOverlay(id) {
  await openModal(id);
}
export function closeOverlay(id) {
  closeModal(id);
}
export function closeSheet(id) { closeOverlay(id); }

// ── License status HTML template (cloud-first) ────────────────────────
// Flow utama: trial → beli → verifikasi → aktif. Tiap state punya satu CTA utama.
function licenseSteps(activeStep) {
  const steps = [['1', 'Gratis'], ['2', 'Beli'], ['3', 'Proses'], ['4', 'Aktif']];
  return `<div class="license-steps" aria-label="Tahapan lisensi">${steps.map(([number, label], index) => `
    <div class="license-step ${index + 1 < activeStep ? 'is-done' : ''} ${index + 1 === activeStep ? 'is-current' : ''}">
      <span class="license-step-dot">${index + 1 < activeStep ? '✓' : number}</span><span>${label}</span>
    </div>${index < steps.length - 1 ? '<span class="license-step-line"></span>' : ''}`).join('')}</div>`;
}

// Baris ID Perangkat — pindah dari blok Tentang Aplikasi ke KARTU lisensi
// (permintaan pemilik 2026-09-15): di kartu aktif posisinya tepat di bawah
// serial; di kartu trial/cabut di bawah kartu. User butuh ID ini untuk minta
// bantuan, jadi tampil di SEMUA state kartu (Pengaturan + sheet Status Lisensi).
function licUnitHtml(deviceCode) {
  const code = (deviceCode || '').trim();
  // TANPA id — kartu bisa dirender di dua area sekaligus (Pengaturan + sheet
  // 'Status Lisensi'); id duplikat = HTML invalid & getElementById salah tangkap.
  return code ? `<div class="kfs11 ktext3 lic-unit">ID Perangkat: ${escapeHtml(code)}</div>` : '';
}

// Kartu status tier gratis = KUOTA TRANSAKSI per bulan kalender (2026-08-29).
// st = hasil getLicenseStatus() (txRemaining/txQuota/txUsed/txAdjust).
// Tombol WhatsApp & aktivasi manual DIHAPUS (keputusan pemilik 2026-09-14):
// semua proses lisensi terpusat di aplikasi Control via Supabase.
export function licenseStatusHtml(st) {
  const habis = st.status === 'expired' || st.status === 'quota-error';
  const quota = Number(st.txQuota) || 0;
  const remaining = habis ? 0 : Math.max(0, Number(st.txRemaining) || 0);
  const used = Math.max(0, quota - remaining);
  const pct = quota > 0 ? Math.min(100, Math.max(4, Math.round((remaining / quota) * 100))) : 0;
  const adj = Number(st.txAdjust) || 0;
  // Warna bar kuota dimiliki style.css (.license-progress): v160 (komentar
  // browser #1 & #2) = ISI hijau di atas track oranye. Jangan pasang override
  // inline di sini lagi — v151 pernah begitu dan warnanya jadi tidak konsisten.
  return `
    <div class="card license-card-trial license-state-card">
      ${licenseSteps(1)}
      <div class="lic-quota-head">
        <div class="lic-quota-ic" aria-hidden="true">🎁</div>
        <div class="lic-quota-title">Kuota Gratis<div class="lic-quota-sub">Transaksi gratis tiap bulan, tanpa batas waktu</div></div>
      </div>
      <div class="lic-quota-big"><b>${remaining}</b><span>${habis ? 'sisa transaksi — habis bulan ini' : 'sisa transaksi'} · terpakai ${used} dari ${quota} bulan ini${adj ? ' · bonus admin ' + (adj > 0 ? '+' : '') + adj : ''}</span></div>
      <div class="license-progress" role="progressbar" aria-label="Sisa kuota transaksi gratis" aria-valuemin="0" aria-valuemax="${quota}" aria-valuenow="${remaining}"><span style="width:${pct}%;animation:none"></span></div>
      ${st.message ? `<div class="license-description" style="margin-bottom:8px">${escapeHtml(st.message)}</div>` : ''}
      <div class="license-description" style="margin-bottom:0">${st.status === 'quota-error' ? 'Order baru ditahan sampai kuota bisa diperiksa — data lama tetap bisa dibuka.' : 'Kuota segar lagi di awal bulan. Beli lisensi kalau mau order tanpa batas kuota.'}</div>
    </div>
    <div class="license-actions license-actions-row" style="grid-template-columns:1fr">
      <button class="btn btn-primary" data-action="open-purchase-sheet">💳 Beli Lisensi</button>
    </div>
    <div class="lic-foot">${licUnitHtml(st.deviceCode)}</div>
  `;
}

// ── Cloud status cards ────────────────────────────────────────────────
function activeLicenseCardHtml(serial, expTxt, deviceCode) {
  return `
    <div class="card license-card-active license-state-card">
      ${licenseSteps(4)}
      <div class="license-icon">✅</div>
      <div class="badge green compact">✓ Lisensi Aktif</div>
      <p class="license-key"><b>${escapeHtml(serial || '-')}</b></p>
      ${licUnitHtml(deviceCode)}
      <p class="license-expiry">${expTxt}</p>
      <p class="license-desc">Semua fitur sudah terbuka. Terima kasih sudah memakai Kasir Solo Laundry.</p>
      <div class="license-active-actions"><button class="btn btn-outline" data-action="check-license-status">🔄 Refresh Status</button></div>
    </div>`;
}

function revokedLicenseActionsHtml() {
  return `
    <div class="badge red compact">✖ Lisensi Dinonaktifkan</div>
    <div class="license-actions license-actions-row" style="grid-template-columns:1fr">
      <button class="btn btn-primary" data-action="open-purchase-sheet">💳 Beli Lisensi</button>
    </div>`;
}

function revokedLicenseCardHtml(deviceCode) {
  return `
    <div class="card license-card-revoked license-state-card">
      <div class="license-icon">🚫</div>
      <div class="badge red compact">✖ Lisensi Dinonaktifkan</div>
      <div class="license-title kmt8">Lisensi Dicabut</div>
      <p class="license-desc">Lisensi untuk perangkat ini telah <b>dinonaktifkan</b> oleh admin. Aplikasi tidak dapat digunakan sampai lisensi dipulihkan.</p>
      ${licUnitHtml(deviceCode)}
      <div class="license-actions license-actions-row" style="grid-template-columns:1fr">
        <button class="btn btn-primary" data-action="open-purchase-sheet">💳 Beli Lisensi</button>
      </div>
    </div>`;
}

// Mode tampilan lockOverlay: 'revoked' = halaman penuh putih bergaya gate
// (permintaan pemilik 2026-08-17, konsisten dengan #gateLicenseBlock);
// 'default' = kartu kecil untuk kondisi lain (trial habis).
function setLockMode(mode) {
  const lock = document.getElementById('lockOverlay');
  const card = lock ? lock.querySelector('.license-lock-card') : null;
  const page = document.getElementById('lockRevokedPage');
  const revoked = mode === 'revoked';
  if (lock) lock.classList.toggle('revoked-page', revoked);
  if (card) card.style.display = revoked ? 'none' : '';
  if (page) {
    if (revoked) {
      // Hapus khide (display:none dari CSS) dan tampilkan halaman revoked
      page.classList.remove('hidden');
      page.style.display = 'block';
    } else {
      page.style.display = 'none';
      page.classList.add('hidden');
    }
  }
}

// Halaman "Lisensi Dicabut" — struktur meniru gate lisensi (logo, judul,
// tombol beli/tanya, footer WA) supaya pengalaman konsisten.
function revokedPageHtml(deviceCode) {
  return `
    <img src="assets/logo.svg" alt="Logo" style="width:80px;height:80px;border-radius:50%;margin:0 auto 8px;display:block;object-fit:cover">
    <div class="kfs22 kfw800 kmb8">Kasir Solo</div>
    <div style="font-size:14px;color:var(--text2);margin-bottom:16px">Laundry Edition</div>
    <div style="font-size:17px;font-weight:800;color:var(--red)">Lisensi Dinonaktifkan</div>
    <p style="font-size:13px;color:var(--text2);margin:8px 0 14px;line-height:1.5">Lisensi untuk perangkat ini telah dicabut oleh admin.<br>Beli lisensi baru — aktivasi otomatis oleh admin setelah pembayaran diverifikasi.</p>
    <div class="license-actions license-actions-row" style="grid-template-columns:1fr">
      <button class="btn btn-primary" data-action="buy-gate">💳 Beli Lisensi</button>
    </div>
    <div class="kfs12 ktext3 kmt14" style="line-height:1.7">Versi ${APP_VERSION} · ID Perangkat: <b style="color:var(--text2);user-select:all">${deviceCode || '—'}</b><br>Ada masalah? Hubungi <a href="https://wa.me/628816566935" style="color:var(--green);text-decoration:none">WhatsApp</a> — sertakan ID perangkat</div>
  `;
}

async function renderRevokedLockOverlay() {
  const lock = document.getElementById('lockOverlay');
  setLockMode('revoked');
  if (lock) openModal('lockOverlay');
  const page = document.getElementById('lockRevokedPage');
  // Info versi + ID perangkat (permintaan pemilik 2026-08-29) — sama dengan gate.
  let deviceCode = '';
  try { deviceCode = (await getDeviceIdentity()).deviceCode; } catch (_) { /* halaman tetap tampil tanpa ID */ }
  if (page) page.innerHTML = revokedPageHtml(deviceCode);
  // lockLicenseStatusArea tidak dipakai di mode ini (halaman punya aksinya sendiri)
  const area = document.getElementById('lockLicenseStatusArea');
  if (area) area.innerHTML = '';
}

/** Enforce revoke: tandai local license revoked + tampilkan lock/kartu revoked. */
export async function enforceRevoked() {
  // Dicabut = turun ke kuota gratis, bukan kunci penuh: data lama tetap
  // bisa dibuka, order baru mengikuti kuota gratis.
  await markLicenseRevoked('admin');
  closeModal('lockOverlay');
  const st = await getLicenseStatus();
  if (st.status === 'expired' || st.status === 'quota-error') showQuotaBanner(st);
  showToast('ℹ️ Lisensi dicabut server — kamu kembali ke kuota gratis. Data lama tetap bisa dibuka.', 'warning', 7000);
  if (_updateTrialChip) _updateTrialChip();
  if (_renderLicenseInfoCard) _renderLicenseInfoCard();
}

function pendingVerificationHtml(pending) {
  const rp = (n) => 'Rp' + Number(n || 0).toLocaleString('id-ID');
  const detail = pending ? `
      <div class="license-description">Paket <b>${pending.packageKey === 'seumur_hidup' ? 'Seumur Hidup' : 'Tahunan'}</b> · nominal <b>${rp(pending.payable || pending.finalAmount)}</b>${pending.uniqueCode ? ' (termasuk kode unik <b>' + escapeHtml(String(pending.uniqueCode)) + '</b>)' : ''}${(pending.referralCode || pending.promoCode) ? ' · kode <b>' + escapeHtml(pending.referralCode || pending.promoCode) + '</b>' : ''}.<br>
      ${pending.orderId ? 'Pesanan <b>' + escapeHtml(pending.orderId) + '</b> sudah tercatat di server dan menunggu verifikasi admin. Lisensi aktif otomatis sesudah terverifikasi.' : 'Pembelian lama ini <b>belum tercatat di server</b> — kirim ulang buktinya dari Beli Lisensi supaya tercatat sebagai pesanan.'}</div>` : `
      <div class="license-description">Bukti pembayaran sudah diterima server. Lisensi akan aktif otomatis setelah verifikasi selesai.</div>`;
  return `
    <div class="card license-card-pending license-state-card">
      ${licenseSteps(3)}
      <div class="license-header"><div class="license-icon">⏳</div><div class="license-title">Aktivasi sedang diproses</div><span class="badge amber">Menunggu admin</span></div>
      ${detail}
      <div class="license-progress"><span></span></div>
      <div class="license-actions license-actions-primary"><button class="btn btn-primary" data-action="check-license-status">🔄 Cek Status Sekarang</button></div>
      <div class="license-hint">Tidak perlu kirim ulang bukti pembayaran.</div>
    </div>
  `;
}

/**
 * Render area status lisensi berbasis cloud (tabel `clients`).
 * - aktif              → card lisensi aktif + unlock otomatis
 * - menunggu_verifikasi → card "Menunggu Verifikasi Admin"
 * - belum / tidak ada   → template lokal (trial / beli)
 * @returns {Promise<boolean>} true bila lisensi aktif (sudah unlock)
 */
export async function renderLicenseStatusArea(targetId) {
  const el = document.getElementById(targetId);
  if (!el) return false;
  // Lisensi lokal sah (terkonfirmasi server) menang atas kartu pending.
  const stAwal = await getLicenseStatus();
  if (stAwal.status === 'active') {
    try { localStorage.removeItem(PENDING_PEMBELIAN_KEY); } catch (_) { /* abaikan */ }
    const lic = await getLicense();
    const expTxt = 'Masa berlaku: ' + escapeHtml(lic.expiryLabel || (lic.lifetime ? 'Seumur Hidup' : '-'));
    el.innerHTML = activeLicenseCardHtml(lic.serial, expTxt, lic.deviceCode);
    closeModal('lockOverlay');
    hideQuotaBanner();
    if (_updateTrialChip) _updateTrialChip();
    return true;
  }
  // Pending pembelian milik akun login (detail paket/nominal/kode lokal).
  const pending = await pendingPembelianSaya();
  if (pending) {
    el.innerHTML = pendingVerificationHtml(pending);
    return false;
  }
  // Jalur perangkat lama hanya tanpa sesi akun (fetch mengembalikan null
  // bila ada sesi akun — app_my_license satu-satunya sumber kebenaran).
  const { fetchLicenseStatusFromCloud } = await import('./license.sync.js');
  const cloud = await fetchLicenseStatusFromCloud();
  const statusCloud = statusLisensiCloud(cloud);

  if (cloud && statusCloud === 'aktif') {
    const persisted = await persistCloudLicense(cloud);
    if (!persisted.valid) {
      // Tanggal rusak/kosong dsb: JANGAN tampilkan kartu aktif.
      showToast('⚠️ ' + (persisted.message || 'Lisensi belum bisa diaktifkan — kamu tetap di kuota gratis.'), 'warning', 7000);
      const st = await getLicenseStatus();
      el.innerHTML = licenseStatusHtml(st);
      return false;
    }
    const lic = await getLicense();
    const expTxt = 'Masa berlaku: ' + escapeHtml(lic.expiryLabel || '-');
    el.innerHTML = activeLicenseCardHtml(cloud.license_serial || lic.serial, expTxt, lic.deviceCode || cloud.device_code);
    closeModal('lockOverlay');
    hideQuotaBanner();
    if (_updateTrialChip) _updateTrialChip();
    return true;
  }

  if (cloud && (statusCloud === 'batal' || statusCloud === 'nonaktif' || statusCloud === 'revoked')) {
    await markLicenseRevoked('admin'); // turun ke kuota gratis, bukan kunci penuh
    const st = await getLicenseStatus();
    el.innerHTML = licenseStatusHtml(st);
    if (_updateTrialChip) _updateTrialChip();
    return false;
  }

  if (cloud && statusCloud === 'menunggu_verifikasi') {
    el.innerHTML = pendingVerificationHtml(null);
    return false;
  }

  const st = await getLicenseStatus();
  el.innerHTML = licenseStatusHtml(st);
  return false;
}

/**
 * Tombol "Cek Status" — refresh status cloud; kalau sudah aktif, unlock.
 */
export async function checkCloudStatusAndUnlock() {
  const { showToast } = await import('./helpers.js');
  const { fetchLicenseStatusFromCloud } = await import('./license.sync.js');
  const cloud = await fetchLicenseStatusFromCloud();
  const statusCloud = statusLisensiCloud(cloud);
  if (cloud && statusCloud === 'aktif') {
    await renderLicenseInfoCard();
    closeModal('lockOverlay');
    hideQuotaBanner();
    if (_checkLicenseGate) _checkLicenseGate();
    showToast('🎉 Lisensi berhasil diaktifkan!', 'success', 3000);
    return true;
  }
    if (cloud && (statusCloud === 'batal' || statusCloud === 'nonaktif' || statusCloud === 'revoked')) {
      await enforceRevoked();
      return false;
    }
    const st = await getLicenseStatus();
    if (st.status === 'active') {
      closeModal('lockOverlay'); hideQuotaBanner();
      showToast('🎉 Lisensi aktif!', 'success', 3000);
      return true;
    }
    showToast(st.message || 'Lisensi belum aktif. Pembayaran menunggu verifikasi admin.', 'info', 5000);
    return false;
  }

/**
 * Toggle input serial manual (fallback tersembunyi) DIHAPUS 2026-09-14
 * (aktivasi manual tidak lagi tersedia — terpusat di Control).
 */

// ── Trial / License UI ─────────────────────────────────────────────────
// ── Banner kuota (2026-08-29) — pengganti full-screen gate ──────────────
// Kuota habis TIDAK mengunci aplikasi: banner bisa-ditutup + blok transaksi
// di pos.js. Revoke admin tetap full-lock (lockOverlay). Banner menampilkan
// ID Perangkat agar mudah disebut saat hubungi admin.
function showQuotaBanner(st) {
  const b = document.getElementById('quotaBanner');
  if (!b) return;
  const txt = document.getElementById('quotaBannerText');
  if (txt) {
    txt.innerHTML = escapeHtml(st.message || '🚫 Kuota transaksi bulan ini habis — data lama tetap bisa dibuka, order baru terkunci.')
      + ' <b>ID Perangkat: ' + escapeHtml(st.deviceCode || '—') + '</b>';
  }
  b.classList.remove('hidden');
}
export function hideQuotaBanner() {
  const b = document.getElementById('quotaBanner');
  if (b) b.classList.add('hidden');
}

export async function checkLicenseGate() {
  // Satu sumber kebenaran = getLicenseStatus() (lisensi sah terkonfirmasi
  // server / kuota gratis). Tidak ada kunci penuh dari state lokal lama:
  // dicabut/kedaluwarsa/tanggal rusak = kuota gratis + banner, data lama
  // tetap bisa dibuka.
  let st;
  try { st = await getLicenseStatus(); }
  catch (_) {
    st = { status: 'quota-error', message: 'Kuota gratis belum bisa diperiksa di perangkat ini, jadi order baru ditahan dulu. Data lama tetap bisa dibuka.' };
  }
  setLockMode('default');
  closeModal('lockOverlay');
  if (_updateTrialChip) _updateTrialChip();
  if (_renderLicenseInfoCard) _renderLicenseInfoCard();
  if (st.status === 'expired' || st.status === 'quota-error') showQuotaBanner(st);
  else hideQuotaBanner();
}

/** Badge panel Cadangan Cloud di Pengaturan: keadaan jujur dari status
 *  lisensi existing (isLicensed) — terkunci khusus lisensi aktif, atau
 *  aktif dan siap dipakai. Teks bawaan HTML = terkunci. */
export async function refreshCloudBackupBadge() {
  const badge = document.getElementById('cloudLicBadge');
  if (!badge) return;
  try {
    const aktif = await isLicensed();
    badge.textContent = aktif ? '✓ Lisensi aktif' : '🔒 Khusus lisensi aktif';
    badge.classList.toggle('is-active', !!aktif);
  } catch { /* status belum terbaca → badge terkunci bawaan tetap */ }
}

export async function updateTrialChip() {
  refreshCloudBackupBadge().catch(() => {});
  // Chip lisensi compact pojok kanan atas (paritas rosok #trialChip) — satu
  // sumber kebenaran: cermin persis getLicenseStatus() (sama dengan gate boot
  // & cek 60 detik). Logika tampilan info: tier gratis SELALU menampilkan
  // angka kuota (sisa + ' trx', format kaki5/rosok) — TIDAK ada '—', termasuk
  // status 'none' pra-boot (auto startTrial belum selesai).
  const mini = document.getElementById('trialChip');
  if (!mini) return;
  const lbl = mini.querySelector('.trial-label-xs');
  const val = mini.querySelector('.trial-value-sm');
  if (!lbl || !val) return;
  const setMini = (label, value, warn) => {
    lbl.textContent = label;
    val.textContent = value;
    mini.classList.toggle('warn', !!warn);
  };
  let st;
  try { st = await getLicenseStatus(); }
  catch (_) { setMini('KUOTA', 'Cek ulang', true); return; }
  if (st.status === 'active') { setMini('LISENSI', '✓ Aktif', false); return; }
  if (st.status === 'quota-error') { setMini('KUOTA', 'Cek ulang', true); return; }
  if (st.status === 'trial') {
    setMini('GRATIS', st.txRemaining + ' trx', st.txRemaining <= 10);
    return;
  }
  if (st.status === 'expired') {
    setMini('KUOTA HABIS', 'Beli', true);
    return;
  }
  if (st.status === 'revoked') { setMini('LISENSI', '✕ Dicabut', true); return; }
  // 'none' (boot belum selesai / auto startTrial belum jalan): angka dari
  // kuota produk existing (getTxQuota = cache products.tx_quota); bila
  // belum terbaca tampil … — jangan menulis angka kuota di kode tampilan.
  let quota = null;
  try { quota = await getTxQuota(); } catch (_) { }
  setMini('GRATIS', (Number(quota) > 0 ? Number(quota) : '…') + ' trx', false);
}

export async function openLicenseSheet() {
  // Alias lama → modal lisensi bersama yang sama (bukan sheet terpisah).
  await renderLicenseInfoCard();
  openOverlay('licenseAccountModal');
}

export async function renderLicenseInfoCard() {
  refreshCloudBackupBadge().catch(() => {});
  const card = document.getElementById('licenseInfoCard');
  if (!card) return;
  if (await isLicensed()) {
    const lic = await getLicense();
    const expTxt = 'Masa berlaku: ' + escapeHtml(lic.expiryLabel || (lic.lifetime ? 'Seumur Hidup' : '-'));
    card.innerHTML = `
      <div class="card license-card-active">
        <div class="license-icon">✅</div>
        <div class="badge green compact">✓ Lisensi Aktif</div>
        <p class="license-key"><b>${escapeHtml(lic.serial || '-')}</b></p>
        ${licUnitHtml(lic.deviceCode)}
        <p class="license-expiry">${expTxt}</p>
        <p class="license-desc">Lisensi terkonfirmasi server dan membuka semua fitur tanpa batas kuota.</p>
      </div>`;
    return;
  }
  await renderLicenseStatusArea('licenseInfoCard');
  }

// ── Share / Extension UI ──────────────────────────────────────────────
// contactViaWA & toggleManualKey & activateLicense DIHAPUS (2026-09-14,
// keputusan pemilik): beli lisensi hanya via sheet (bukti → verifikasi
// admin) dan aktivasi terpusat di aplikasi Control via Supabase.

// Lock overlay penuh (mode revoked) saat profil perangkat TIDAK cocok dengan
// serial — aplikasi terkunci dan hanya bisa hubungi admin / beli lisensi baru.
// Tidak ada tombol tutup (mirip halaman "Lisensi Dicabut").
export function renderProfileMismatchOverlay() {
  setLockMode('revoked');
  const page = document.getElementById('lockRevokedPage');
  if (page) {
    page.innerHTML = `
      <img src="assets/logo.svg" alt="Logo" style="width:80px;height:80px;border-radius:50%;margin:0 auto 8px;display:block;object-fit:cover">
      <div class="kfs22 kfw800 kmb8">Kasir Solo</div>
      <div style="font-size:14px;color:var(--text2);margin-bottom:16px">Laundry Edition</div>
      <div style="font-size:17px;font-weight:800;color:var(--red)">Profil Tidak Cocok</div>
      <p style="font-size:13px;color:var(--text2);margin:8px 0 14px;line-height:1.5">Lisensi ini terikat ke profil usaha lain.<br>Data usaha perangkat ini harus sesuai dengan data lisensi agar bisa digunakan.</p>
      <div class="kfs12 ktext3 kmt14">Perbaiki profil di Pengaturan, atau hubungi admin (Control Center) untuk penyesuaian lisensi.</div>
    `;
  }
  const area = document.getElementById('lockLicenseStatusArea');
  if (area) area.innerHTML = '';
  // Fallback kalau lockRevokedPage absen (mis. boot sebelum DOM modal siap):
  // render ke konten utama overlay supaya aplikasi tetap terkunci.
  if (!page) {
    const lockEl = document.getElementById('lockOverlay');
    const holder = lockEl && lockEl.querySelector('.modal-body, .mdl-body, [data-modal-body]');
    if (holder) holder.innerHTML = `
      <div style="padding:24px;text-align:center">
        <div style="font-size:18px;font-weight:800;color:var(--red)">Profil Tidak Cocok</div>
        <p style="font-size:13px;color:var(--text2);margin:10px 0">Lisensi ini terikat ke profil usaha lain.<br>Perbaiki profil di Pengaturan, atau hubungi admin.</p>
      </div>`;
  }
  openModal('lockOverlay');
}