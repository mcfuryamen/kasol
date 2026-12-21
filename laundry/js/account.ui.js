// ==================== AKUN KASOL — LAUNDRY (lapisan DOM) ====================
// Diadaptasi dari kaki5/js/account.ui.js (v1.0.150) untuk laundry:
//   • Kartu "Akun & Peran" di halaman Pengaturan (#akunCard).
//   • Modal login (WA + PIN), modal kelola pegawai (owner-only), pemilih toko.
//   • Penegakan TAMPILAN berbasis peran lewat atribut `data-role`.
//   • Laundry belum punya dispatcher CSP (itu ITEM 5): klik memakai inline
//     `onclick` → jembatan `window._ksr_*`, mengikuti pola index.html laundry.
//   • Konfirmasi memakai `confirmDialog` inline bawaan index.html (bukan
//     modul confirm.js kaki5 — tidak ada di laundry).
//   • Tanpa modal Ubah Pegawai v225 kaki5 (ubah nama + PIN via Edge Function)
//     — di luar Item 1; tambah/ubah role/hapus sudah mencakup tugas ini.
import {
  masuk, keluar, muatCache, muatAkses, sesi, peran, boleh, sudahLogin, infoAkun,
  aksesMemori, daftarAkun, daftarPegawai, tambahPegawai, ubahRolePegawai, hapusPegawai,
  pilihOutlet, outletTerpilih, sesiKedaluwarsa, muatFotoAkun,
  ROLE_LABEL, ROLE_RANK, akunSiap, normWa, EVT_SESI_MATI,
} from './account.js';
import { openModal, closeModal, HARD_GATE_OVERLAYS } from './modal.js';
import { showToast, escapeHtml } from './helpers.js';
// Fase B1: lisensi mengikuti AKUN. Login → ambil lisensi akun segera; logout →
// lepas lisensi akun dan kembali ke tier gratis perangkat.
import { syncAkunLicense, lepasLisensiAkun } from './license.sync.js';
import { getLicense } from './license.logic.js';
import { getSetting, setSetting } from './db.js';
// Google = cara masuk tambahan ke Akun Kasol yang sama (kontrak
// docs/GOOGLE-AKUN-KASOL.md). Lapisan data di account-google.js; di sini
// hanya merangkai gerbang login + kartu Akun & Peran.
import {
  masukGoogle, statusGoogle, buatTokenTautGoogle, tautGoogle, putusGoogle,
  tangkapCallbackGoogle, sesiAdalahGoogle, segarkanSesi, keluarLokalGoogle,
  simpanTokenTaut, ambilTokenTaut, hapusTokenTaut, tandaiPerluTaut,
  perluTautSesudahWa,
} from './account-google.js';

const LOGO_GOOGLE_SVG = '<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>';
const PERINGATAN_GOOGLE_BERSAMA = 'Jangan pakai akun Google bersama orang lain — siapa pun yang bisa masuk ke Google itu bisa masuk penuh ke Akun Kasol dan toko ini.';

/** Pesan error Google selalu menyebut tahap + penyebab (aturan pemilik). */
function pesanGoogle(tahap, hasil) {
  const code = hasil?.code || '';
  const sebab = {
    offline: 'perangkat sedang offline, Google hanya bisa dipakai saat ada internet',
    network: 'tidak bisa menghubungi server, periksa koneksi internet',
    no_session: 'sesi masuk sudah tidak ada, masuk lagi dulu',
    session_invalid: 'sesi masuk sudah tidak berlaku di server, masuk lagi dulu',
    perlu_login_wa: 'tahap ini wajib dari sesi WhatsApp + PIN, bukan sesi Google',
    bukan_sesi_google: 'tahap ini wajib dari sesi Google, bukan sesi WhatsApp + PIN',
    token_kosong: 'token penautan kosong, ulangi dari tombol Hubungkan Google',
    token_invalid: 'token penautan sudah kedaluwarsa (10 menit) atau sudah dipakai',
    already_linked_other: 'akun Google ini sudah tertaut ke Akun Kasol lain',
    not_ready: 'akun belum tersedia di perangkat ini',
    server_error: `server membalas error${hasil?.status ? ` (HTTP ${hasil.status})` : ''}, coba lagi sebentar`,
  }[code] || `server membalas kode ${code || 'tidak dikenal'}, coba lagi sebentar`;
  return `Tahap ${tahap} Google gagal: ${sebab}.`;
}

const $ = (id) => document.getElementById(id);
const ROLES = ['owner', 'manajer', 'kasir'];

/** Tampilan nomor WA 62xx → 0812-3456-7890 (lokal; laundry tak punya formatPhoneDisplay). */
function formatWaDisplay(wa) {
  let v = String(wa || '').replace(/[^0-9]/g, '');
  if (!v) return '';
  if (v.startsWith('62')) v = '0' + v.slice(2);
  if (v.length <= 4) return v;
  if (v.length <= 8) return v.slice(0, 4) + '-' + v.slice(4);
  return v.slice(0, 4) + '-' + v.slice(4, 8) + '-' + v.slice(8);
}

/** Cache baris pegawai terakhir (dipakai hapus — supaya tidak perlu jaringan kedua). */
const _staffRows = new Map();

/** Sembunyikan/tampilkan elemen `[data-role]` sesuai peran efektif. */
function filterRoleEls(root) {
  root.querySelectorAll('[data-role]').forEach((el) => {
    // body membawa data-role sebagai penanda peran efektif (applyRoleUI),
    // BUKAN elemen yang digerbangi peran: menyapunya menyembunyikan
    // seluruh aplikasi saat belum login (body display:none).
    if (el === document.body || el === document.documentElement) return;
    const ok = boleh(el.dataset.role);
    el.style.display = ok ? '' : 'none';
    el.setAttribute('aria-hidden', ok ? 'false' : 'true');
  });
}

/** Terapkan peran ke tampilan: sembunyikan elemen yang perannya kurang. */
export function applyRoleUI() {
  const p = peran();
  document.body.dataset.role = p || '';
  // Pulihkan bila sapuan lama sempat menyembunyikan body.
  document.body.style.display = '';
  document.body.removeAttribute('aria-hidden');
  // Render kartu DULU (ia membuat elemen data-role baru), baru disapu peran —
  // urutan terbalik membuat tombol owner-only di dalam kartu tetap tampil ke
  // kasir (temuan uji gerbang kaki5 2026-11-04; aksi tetap diblokir server,
  // tapi UI jangan berbohong).
  renderAkunCard();
  filterRoleEls(document);
}

/** Render isi kartu akun di Pengaturan (termasuk sapu peran untuk isinya). */
export function renderAkunCard() {
  const host = $('akunCard');
  if (!host) return;
  _renderAkunCardInner(host);
  filterRoleEls(host);
}

function _renderAkunCardInner(host) {
  const p = peran();
  const pLabel = p ? (ROLE_LABEL[p] || p) : 'Tanpa Akses';
  const badge = `<span class="akun-badge akun-badge-${p || 'none'}">${escapeHtml(pLabel)}</span>`;

  if (!akunSiap()) {
    host.innerHTML = '<p class="s-desc">Fitur akun belum aktif di perangkat ini (kredensial server belum tersedia).</p>';
    return;
  }

  const info = infoAkun();
  if (!sudahLogin() || !info) {
    // Tanpa sesi = belum ada peran apa pun (akses anonim dihapus) — jangan
    // sebut "Pemilik perangkat" lagi; gerbang login yang menunggu.
    host.innerHTML = `
      <div class="setting-item" data-action="open-akun-modal">
        <div class="setting-icon kbg-blue">🔐</div>
        <div class="setting-info">
          <div class="s-title">Masuk Akun Kasol</div>
          <div class="s-desc">Masuk atau daftar dulu untuk memakai aplikasi</div>
        </div>
        <div class="setting-arrow">›</div>
      </div>
      <p class="s-desc" style="margin-top:8px;white-space:normal;">Belum masuk — gerbang login menunggu di depan.</p>`;
    return;
  }

  const wa = formatWaDisplay(info.wa) || info.wa || '—';
  const aksesNote = info.has_access === false ? ' · belum punya akses app ini' : '';
  // Nama toko: outlet aktif dari server; bila kosong (akun pemilik tunggal
  // tanpa baris outlet terpilih), profil usaha tersinkron yang jadi nama
  // toko — jangan tampilkan "Toko belum dipilih" padahal profil sudah ada.
  const outlets = Array.isArray(info.outlets) ? info.outlets : [];
  const outletNama = info.outlet_nama
    || outlets.find((o) => o && o.outlet_id === info.outlet_id)?.nama
    || (outlets.length === 1 ? outlets[0]?.nama : '')
    || '';
  const namaAkun = String(info.nama || 'Akun Kasol').trim();
  const inisial = namaAkun.split(/\s+/).filter(Boolean).slice(0, 2)
    .map((k) => k[0].toUpperCase()).join('') || 'AK';
  host.innerHTML = `
    <div class="akun-license-row" data-action="open-license-modal" role="button" tabindex="0" aria-label="Lihat lisensi akun" title="Lihat lisensi">
      <div class="akun-head">
        <div class="akun-avatar" id="akunAvatar" aria-hidden="true"><span class="akun-avatar-inisial">${escapeHtml(inisial)}</span><span class="akun-avatar-dot"></span></div>
        <div class="akun-ident">
          <div class="akun-name-row"><span class="akun-name">${escapeHtml(namaAkun)}</span>${badge}</div>
          <div class="akun-meta"><span>📱 ${escapeHtml(wa)}${aksesNote}</span><span id="akunOutletNama">· 🏪 ${escapeHtml(outletNama || 'Toko belum dipilih')}</span></div>
        </div>
      </div>
      <div class="akun-lic-strip">
        <span class="akun-lic-icon" aria-hidden="true">🎁</span>
        <span class="akun-lic-note" id="akunLicNote">Lisensi mengikuti akun ini.</span>
        <span class="akun-license-hint">Lisensi<span class="setting-arrow">›</span></span>
      </div>
    </div>
    <div class="setting-item akun-staff-row" data-role="owner" data-action="open-staff-modal">
      <div class="setting-icon kbg-orange">👥</div>
      <div class="setting-info"><div class="s-title">Kelola Pegawai</div><div class="s-desc">Tambah / ubah peran kasir &amp; manajer</div></div>
      <div class="setting-arrow">›</div>
    </div>
    <div class="akun-google-row" id="akunGoogleRow">${_googleRowGid === info.gid && _googleRowHtml ? _googleRowHtml : `
      <div class="akun-google-head">${LOGO_GOOGLE_SVG}<div class="akun-google-text">
        <div class="s-title">Masuk dengan Google</div>
        <div class="s-desc">Memeriksa status Google…</div>
      </div></div>`}
    </div>
    <div class="akun-logout-wrap">
      <button class="btn btn-primary" type="button" data-action="akun-logout">↩ Keluar Akun</button>
    </div>`;
  // Fase B1: sumber lisensi = akun. Sejak aturan 2026-12-05 jumlah PERANGKAT
  // tidak dibatasi lagi — angka perangkat hanya informasi; yang dibatasi
  // jumlah pengguna (lihat panel Kelola Pegawai).
  if (!outletNama) {
    // Fallback nama toko dari profil usaha lokal/cloud yang sudah tersinkron
    // (mis. Laundry Suci): outlet server kosong bukan berarti toko belum ada.
    getSetting('namaUsaha', '').then(async (nama) => {
      let usaha = String(nama || '').trim();
      if (!usaha) usaha = String(await getSetting('namaWarung', '') || '').trim();
      const el = $('akunOutletNama');
      if (el && usaha && usaha.toLowerCase() !== 'laundry saya') el.textContent = '· 🏪 ' + usaha;
    }).catch(() => {});
  }
  // Foto profil tersinkron (global_identities.avatar_url via RPC
  // account_my_avatar): tampilkan di avatar; inisial hanya fallback
  // bila foto kosong/gagal muat.
  pasangFotoAkun(info.avatar_url);
  muatFotoAkun().then((url) => { if (url) pasangFotoAkun(url); }).catch(() => {});
  refreshAkunLicNote(info);
  isiStatusGoogleRow(info.gid, false).catch(() => {});
}

// ── Baris Google di kartu Akun & Peran ──────────────────────────────────────
// Status dicek ke server (action status) tanpa mengganggu sesi yang hidup.
// Batas server: status hanya terbaca dari sesi Google; sesi WA dibalas
// bukan_sesi_google — itu BUKAN berarti belum tertaut, jadi tampilannya
// tombol Hubungkan (kalau Google yang sama sudah tertaut, callback-nya
// langsung masuk dan status + tombol Putus tampil dari sesi Google itu).
let _googleRowHtml = '';
let _googleRowGid = null;
let _googleStatusAt = 0;
let _googleStatusJalan = false;

function _setGoogleRow(gid, html) {
  _googleRowGid = gid;
  _googleRowHtml = html;
  const host = $('akunGoogleRow');
  if (host && infoAkun()?.gid === gid) host.innerHTML = html;
}

async function isiStatusGoogleRow(gid, paksa) {
  if (!gid || _googleStatusJalan) return;
  if (!paksa && _googleRowGid === gid && _googleRowHtml && Date.now() - _googleStatusAt < 60000) return;
  _googleStatusJalan = true;
  try {
    const sesiGoogle = await sesiAdalahGoogle();
    const hasil = await statusGoogle();
    _googleStatusAt = Date.now();
    const kepala = (desc) => `
      <div class="akun-google-head">${LOGO_GOOGLE_SVG}<div class="akun-google-text">
        <div class="s-title">Masuk dengan Google</div>
        <div class="s-desc">${desc}</div>
      </div></div>`;
    const catatan = `<p class="akun-google-note">${PERINGATAN_GOOGLE_BERSAMA}</p>`;
    if (sesiGoogle && hasil.ok && hasil.linked) {
      const email = hasil.email ? ` (${escapeHtml(hasil.email)})` : '';
      _setGoogleRow(gid, `${kepala(`Tertaut${email} — lain kali bisa masuk tanpa PIN.`)}
        <button class="btn btn-secondary akun-google-btn" type="button" data-action="akun-google-putus">Putus Google</button>
        ${catatan}`);
    } else if (sesiGoogle && hasil.ok && !hasil.linked) {
      _setGoogleRow(gid, `${kepala('Akun Google ini belum tertaut ke Akun Kasol. Keluar, masuk dengan WhatsApp + PIN, lalu hubungkan dari sini.')}
        ${catatan}`);
    } else if (sesiGoogle) {
      _setGoogleRow(gid, `${kepala(escapeHtml(pesanGoogle('cek status', hasil)))}
        <button class="btn btn-secondary akun-google-btn" type="button" data-action="akun-google-cek">Coba Lagi Cek Status Google</button>
        ${catatan}`);
    } else if (hasil.code === 'offline' || hasil.code === 'network') {
      _setGoogleRow(gid, `${kepala('Status Google belum bisa dicek karena koneksi. Hubungkan Google perlu internet.')}
        <button class="btn btn-secondary akun-google-btn" type="button" data-action="akun-google-hubungkan">${LOGO_GOOGLE_SVG}<span>Hubungkan Google</span></button>
        ${catatan}`);
    } else {
      // Sesi WA (bukan_sesi_google) / sesi lain: status tautan tidak terbaca
      // dari sesi ini — jangan klaim belum tertaut.
      _setGoogleRow(gid, `${kepala('Tautkan akun Google supaya lain kali bisa masuk tanpa PIN. Kalau Google yang sama sudah tertaut, kamu akan langsung masuk dengan Google itu.')}
        <button class="btn btn-secondary akun-google-btn" type="button" data-action="akun-google-hubungkan">${LOGO_GOOGLE_SVG}<span>Hubungkan Google</span></button>
        ${catatan}`);
    }
  } finally {
    _googleStatusJalan = false;
  }
}

/** Tombol "Coba Lagi Cek Status Google" di kartu Akun & Peran. */
export async function akunGoogleCek() {
  _googleStatusAt = 0;
  await isiStatusGoogleRow(infoAkun()?.gid, true);
}

let _googleHubungJalan = false;
/** Hubungkan Google dari Pengaturan (wajib sesi WA+PIN untuk buat token). */
export async function akunGoogleHubungkan() {
  if (_googleHubungJalan) return;
  if (!navigator.onLine) {
    showToast('Tahap hubungkan Google gagal: perangkat sedang offline. Sambungkan internet dulu — masuk WhatsApp + PIN tetap bisa dipakai.', 'error', 6000);
    return;
  }
  _googleHubungJalan = true;
  try {
    if (await sesiAdalahGoogle()) {
      showToast('Kamu sudah masuk dengan Google. Status tautannya ada di kartu Akun & Peran.', 'error', 5000);
      await akunGoogleCek();
      return;
    }
    const hasil = await buatTokenTautGoogle();
    if (!hasil.ok || !hasil.token) {
      showToast(pesanGoogle('buat token taut', hasil) + ' Masuk WhatsApp + PIN tetap aman.', 'error', 6000);
      return;
    }
    simpanTokenTaut(hasil.token);
    showToast('Mengalihkan ke Google untuk menautkan akun…', 'success', 4000);
    const mulai = await masukGoogle();
    if (!mulai.ok) {
      hapusTokenTaut();
      showToast(mulai.reason || pesanGoogle('mulai', mulai), 'error', 6000);
    }
    // Sukses = browser pindah ke Google; callback boot yang menebus token.
  } finally {
    _googleHubungJalan = false;
  }
}

/** Putus Google (dari sesi Google tertaut; login WA+PIN tetap bisa). */
export function akunGooglePutus() {
  const jalankan = async () => {
    const hasil = await putusGoogle();
    if (!hasil.ok) {
      showToast(pesanGoogle('putus tautan', hasil), 'error', 6000);
      await akunGoogleCek();
      return;
    }
    hapusTokenTaut();
    tandaiPerluTaut(false);
    _googleRowHtml = ''; _googleRowGid = null; _googleStatusAt = 0;
    // Sesi Google ini sudah tidak tertaut — jangan menggantung di dalam app.
    await keluarLokalGoogle();
    try {
      await lepasLisensiAkun('akun-google-putus');
      window._ksr_checkLicenseGate?.();
      window._ksr_updateTrialChip?.();
      window._ksr_renderLicenseInfoCard?.();
    } catch (e) { console.warn('[AKUN] lepas lisensi sesudah putus Google:', e?.message || e); }
    applyRoleUI();
    await showAkunLock();
    setAkunMsg('Google sudah diputus dari Akun Kasol. Masuk dengan WhatsApp + PIN tetap bisa.', false);
    showToast('Google sudah diputus. Masuk WhatsApp + PIN tetap bisa.', 'success', 5000);
  };
  if (typeof window.confirmDialog === 'function') {
    window.confirmDialog('🔗', 'Putus Google dari Akun Kasol? Sesudah ini masuk hanya bisa pakai WhatsApp + PIN.', 'Ya, Putus', () => { jalankan(); });
  } else {
    jalankan();
  }
}

/** Pasang foto profil ke avatar kartu akun (gagal muat → inisial tetap).
 *  Img ditempel ke DOM SEGERA dan dimuat eager: img detached +
 *  loading=lazy di webview bisa ditunda selamanya (tidak pernah masuk
 *  viewport), onload tidak pernah datang, avatar selamanya inisial —
 *  itu akar foto tidak sinkron di layar pemilik. Inisial tetap di
 *  belakang sampai foto benar-benar termuat. */
function pasangFotoAkun(url) {
  const host = $('akunAvatar');
  if (!host || !url || !/^https:\/\//.test(String(url))) return;
  if (host.querySelector('img.akun-avatar-img')?.src === url) return;
  host.querySelector('img.akun-avatar-img')?.remove();
  const img = document.createElement('img');
  img.className = 'akun-avatar-img';
  img.alt = '';
  img.loading = 'eager';
  img.decoding = 'async';
  img.referrerPolicy = 'no-referrer';
  img.onerror = () => {
    console.warn('[AKUN] foto profil gagal dimuat dari server foto — avatar inisial dipakai.');
    img.remove();
  };
  img.onload = () => {
    // Kartu bisa ter-render ulang selama foto dimuat: pasang ke host
    // yang hidup sekarang, bukan host lama yang sudah lepas dari DOM.
    const hidup = $('akunAvatar');
    if (hidup && img.parentElement !== hidup) {
      hidup.querySelector('img.akun-avatar-img')?.remove();
      hidup.prepend(img);
    }
    (hidup || host).querySelector('.akun-avatar-inisial')?.remove();
  };
  host.prepend(img);
  img.src = url;
}

// ── Catatan lisensi di baris akun + modal lisensi ───────────────────────────
// Teks harus JUJUR: lisensi berbayar yang memang belum ada (server menjawab
// no_license/no_access) BUKAN "belum tersinkron — cek koneksi". Kalimat cek
// koneksi hanya bila pengecekan ke server benar-benar gagal jaringan/RPC.
let _licNoteSyncAt = 0;
let _licNoteSyncPromise = null;
async function refreshAkunLicNote(info) {
  const el = $('akunLicNote');
  if (!el) return;
  try {
    const l = await getLicense();
    if (l?.source === 'account' && l?.status === 'active') {
      el.textContent = `Lisensi akun aktif · ${l.akunActiveDevices || 0} perangkat — ketuk untuk detail.`;
      return;
    }
    if (info && info.has_access === false) {
      el.textContent = 'Belum ada lisensi akun di aplikasi ini — kuota gratis aktif. Ketuk untuk detail.';
      return;
    }
    if (!navigator.onLine) {
      el.textContent = 'Status lisensi belum bisa dicek (offline) — kuota gratis perangkat aktif.';
      return;
    }
    // Online tapi lisensi lokal bukan lisensi akun: tanya server sekali
    // (dijaga jeda 60 detik supaya render kartu tidak memicu RPC berulang),
    // lalu nilai dari kode jawabannya, bukan menebak "belum tersinkron".
    if (!_licNoteSyncPromise && Date.now() - _licNoteSyncAt > 60000) {
      _licNoteSyncAt = Date.now();
      _licNoteSyncPromise = syncAkunLicense().catch(() => null)
        .finally(() => { _licNoteSyncPromise = null; });
    }
    const res = _licNoteSyncPromise ? await _licNoteSyncPromise : null;
    const el2 = $('akunLicNote');
    if (!el2) return;
    if (res?.ok) {
      const l2 = await getLicense();
      el2.textContent = `Lisensi akun aktif · ${l2?.akunActiveDevices || 0} perangkat — ketuk untuk detail.`;
      window._ksr_renderLicenseInfoCard?.();
    } else if (res && ['no_license', 'no_access'].includes(res.code)) {
      el2.textContent = 'Belum ada lisensi berbayar — kuota gratis aktif. Ketuk untuk detail.';
    } else if (res && ['license_expired'].includes(res.code)) {
      el2.textContent = 'Lisensi berbayar kedaluwarsa — kuota gratis aktif. Ketuk untuk detail.';
    } else if (res && ['outlet_required', 'invalid_outlet'].includes(res.code)) {
      el2.textContent = 'Pilih toko dulu untuk membaca lisensi akun.';
    } else if (res && res.handled) {
      el2.textContent = 'Status lisensi belum bisa dicek — cek koneksi. Kuota gratis perangkat aktif.';
    } else {
      el2.textContent = 'Belum ada lisensi berbayar — kuota gratis aktif. Ketuk untuk detail.';
    }
  } catch (_) { /* storage gagal → biarkan teks default */ }
}

/** Klik baris Akun Kasol → modal lisensi (isi sama persis kartu lama). */
/**
 * PEMANGGIL BERSAMA modal lisensi — bisa dipakai tombol mana pun:
 *   • markup:  <button data-action="open-license-modal">Lisensi</button>
 *   • JS:      window.openLicenseModal()
 * Tutup: data-action="close-license-modal" / window.closeLicenseModal().
 */
export async function openLicenseModal() {
  await openModal('licenseAccountModal');
  try {
    if (typeof window._ksr_renderLicenseInfoCard === 'function') {
      await window._ksr_renderLicenseInfoCard();
    } else {
      const { renderLicenseInfoCard } = await import('./license.ui.js');
      await renderLicenseInfoCard();
    }
  } catch (e) { console.warn('[AKUN] render modal lisensi:', e?.message || e); }
  // Segarkan status dari server di latar; modal + catatan ikut diperbarui.
  refreshAkunLicNote(infoAkun()).catch(() => {});
}

export function closeLicenseModal() { closeModal('licenseAccountModal'); }
// Alias nama lama (kompatibilitas pemanggil sebelumnya).
export const openLicenseAccountModal = openLicenseModal;
export const closeLicenseAccountModal = closeLicenseModal;

// ── Kotak PIN per digit (permintaan pemilik 2026-12-19) ─────────────
// Komponen custom di atas input tersembunyi existing (#akunPin dst):
// nilai gabungan kotak ditulis ke input itu, jadi logika masuk/daftar
// Keputusan ekosistem 19 Des 2026 20:11 WIB: PIN tepat 6 digit semua —
// login maupun daftar tepat 6 kotak, tidak menambah kotak di atas 6.
// Digit ke-7 dst yang diketik/ditempel tidak tampil sebagai kotak,
// tapi dicatat (g.lebih) supaya login menolaknya dengan pesan spesifik
// mengarahkan reset PIN, bukan diam-diam memotong PIN lama.
const PIN_MIN_KOTAK = 6;
const PIN_MAKS = 6;
const _pinGroups = new Map(); // id input tersembunyi → {wrap, hidden}

function pinKotak(wrap) { return [...wrap.querySelectorAll('.pin-box')]; }
function pinSinkron(g) {
  g.hidden.value = pinKotak(g.wrap).map((b) => b.value).join('') + (g.lebih || '');
  pinKotak(g.wrap).forEach((b) => b.classList.toggle('terisi', !!b.value));
}
function pinBuatKotak(g, idx) {
  const b = document.createElement('input');
  b.type = 'password';
  b.className = 'pin-box';
  b.id = `${g.hidden.id}-${idx + 1}`;
  b.inputMode = 'numeric';
  b.autocomplete = idx === 0
    ? (g.hidden.id === 'akunPin' ? 'current-password' : 'new-password')
    : 'off';
  b.placeholder = '•';
  b.setAttribute('aria-label', `Digit PIN ke-${idx + 1}`);
  b.dataset.pinFor = g.hidden.id;
  g.wrap.appendChild(b);
  return b;
}
function pinAturJumlah(g, jumlah) {
  const target = PIN_MIN_KOTAK;
  let kotak = pinKotak(g.wrap);
  while (kotak.length < target) { pinBuatKotak(g, kotak.length); kotak = pinKotak(g.wrap); }
  while (kotak.length > target) { kotak[kotak.length - 1].remove(); kotak = pinKotak(g.wrap); }
  return kotak;
}
/** Isi digit mulai kotak ke-`mulai` (ketik/paste/autofill), lalu fokus lanjut. */
function pinIsi(g, mulai, digit) {
  const semua = String(digit || '').replace(/[^0-9]/g, '');
  const bersih = semua.slice(0, PIN_MAKS - mulai);
  if (semua.length > bersih.length) g.lebih = ((g.lebih || '') + semua.slice(bersih.length)).slice(0, 6);
  if (!bersih) { pinSinkron(g); return; }
  const perlu = mulai + bersih.length;
  const kotak = pinAturJumlah(g, Math.max(PIN_MIN_KOTAK, perlu));
  bersih.split('').forEach((d, i) => { kotak[mulai + i].value = d; });
  pinSinkron(g);
  const lanjut = Math.min(mulai + bersih.length, kotak.length - 1);
  kotak[lanjut].focus();
  // Kotak tujuan sudah terisi (ujung PIN): kursor di akhir supaya digit
  // berikutnya menempel (lalu terdistribusi menambah kotak), bukan
  // mengganti digit terakhir.
  try { kotak[lanjut].setSelectionRange(kotak[lanjut].value.length, kotak[lanjut].value.length); } catch { /* noop */ }
}
function initPinBoxes() {
  document.querySelectorAll('.pin-boxes[data-pin-for]').forEach((wrap) => {
    const hidden = $(wrap.dataset.pinFor);
    if (!hidden || _pinGroups.has(hidden.id)) return;
    const g = { wrap, hidden, lebih: '' };
    _pinGroups.set(hidden.id, g);
    pinAturJumlah(g, PIN_MIN_KOTAK);
    wrap.addEventListener('input', (e) => {
      const kotak = pinKotak(wrap);
      const idx = kotak.indexOf(e.target);
      if (idx < 0) return;
      const v = e.target.value.replace(/[^0-9]/g, '');
      if (v.length > 1) { e.target.value = ''; pinIsi(g, idx, v); return; }
      e.target.value = v;
      pinSinkron(g);
      if (v && idx < kotak.length - 1) { kotak[idx + 1].focus(); kotak[idx + 1].select?.(); }
      else if (v && idx === kotak.length - 1) {
        // Ujung PIN: kursor di akhir; digit berikutnya menempel jadi
        // 2 karakter dan terdistribusi menambah kotak (PIN > 6 digit).
        try { e.target.setSelectionRange(1, 1); } catch { /* noop */ }
      }
    });
    wrap.addEventListener('keydown', (e) => {
      const kotak = pinKotak(wrap);
      const idx = kotak.indexOf(e.target);
      if (idx < 0) return;
      if (/^[0-9]$/.test(e.key) && e.target.value && idx === kotak.length - 1) {
        // Digit ke-7 dst: kotak tetap tepat 6; digit dicatat supaya
        // login menolak PIN lama >6 digit dengan pesan reset PIN.
        e.preventDefault();
        g.lebih = ((g.lebih || '') + e.key).slice(0, 6);
        pinSinkron(g);
        return;
      }
      if (e.key === 'Backspace') {
        e.preventDefault();
        if (g.lebih) { g.lebih = g.lebih.slice(0, -1); pinSinkron(g); return; }
        if (e.target.value) {
          e.target.value = '';
          pinSinkron(g);
          if (idx >= PIN_MIN_KOTAK) { const k = pinAturJumlah(g, idx); k[idx - 1]?.focus(); }
        } else if (idx > 0) {
          kotak[idx - 1].value = '';
          pinSinkron(g);
          const k = pinAturJumlah(g, Math.max(PIN_MIN_KOTAK, idx));
          k[idx - 1]?.focus();
        }
      } else if (e.key === 'Delete') {
        e.preventDefault();
        e.target.value = '';
        pinSinkron(g);
      } else if (e.key === 'ArrowLeft' && idx > 0) {
        e.preventDefault(); kotak[idx - 1].focus(); kotak[idx - 1].select?.();
      } else if (e.key === 'ArrowRight' && idx < kotak.length - 1) {
        e.preventDefault(); kotak[idx + 1].focus(); kotak[idx + 1].select?.();
      }
    });
    wrap.addEventListener('paste', (e) => {
      const kotak = pinKotak(wrap);
      const idx = kotak.indexOf(e.target);
      if (idx < 0) return;
      e.preventDefault();
      pinIsi(g, idx, e.clipboardData?.getData('text') || '');
    });
    wrap.addEventListener('focusin', (e) => { e.target.select?.(); });
  });
}
/** Kosongkan semua kotak PIN (dipanggil saat modal akun dibuka). */
function resetPinBoxes() {
  _pinGroups.forEach((g) => {
    g.lebih = '';
    pinAturJumlah(g, PIN_MIN_KOTAK).forEach((b) => { b.value = ''; });
    pinSinkron(g);
  });
}

// Klik latar modal lisensi menutupnya (klik isi kartu tidak).
if (typeof document !== 'undefined') {
  initPinBoxes();
  document.addEventListener('click', (e) => {
    if (e.target && e.target.id === 'licenseAccountModal') closeLicenseModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeLicenseModal();
  });
  // Enter di kolom login = tombol Masuk; Enter di kolom daftar = Buat Akun.
  // Handler yang sama persis (validasi + pesan error existing), guard di
  // akunLogin/akunDaftar mencegah dobel-submit saat proses jalan.
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.isComposing) return;
    const id = e.target && e.target.id;
    const pinUntuk = e.target?.dataset?.pinFor;
    if (id === 'akunWa' || id === 'akunPin' || pinUntuk === 'akunPin') { e.preventDefault(); akunLogin(); }
    else if (['akunDaftarNama', 'akunDaftarWa', 'akunDaftarPin', 'akunDaftarPin2'].includes(id)
      || pinUntuk === 'akunDaftarPin' || pinUntuk === 'akunDaftarPin2') {
      e.preventDefault(); akunDaftar();
    }
  });
}

// ── Modal login ─────────────────────────────────────────────────────────────
export async function openAkunModal() {
  const msg = $('akunMsg'); if (msg) { msg.textContent = ''; msg.style.color = ''; }
  const w = $('akunWa'); if (w) w.value = '';
  const pin = $('akunPin'); if (pin) pin.value = '';
  ['akunDaftarNama', 'akunDaftarWa', 'akunDaftarPin', 'akunDaftarPin2'].forEach((id) => {
    const el = $(id); if (el) el.value = '';
  });
  resetPinBoxes();
  akunTabUI('masuk');
  const gBlock = $('akunGoogleBlock'); if (gBlock) gBlock.hidden = false;
  const gBtn = $('akunGoogleBtn');
  if (gBtn) { gBtn.disabled = false; const s = gBtn.querySelector('span'); if (s) s.textContent = 'Masuk dengan Google'; }
  const fPilih = $('akunFormPilihOutlet'); if (fPilih) fPilih.hidden = true;
  const tabbar = document.querySelector('.akun-tabs');
  if (tabbar) tabbar.style.display = '';
  const title = $('akunModalTitle');
  if (title) title.textContent = 'Gunakan Akun Kasol';
  await openModal('akunModal');
  setTimeout(() => { try { $('akunWa')?.focus(); } catch { /* noop */ } }, 120);
}

export function closeAkunModal() { closeModal('akunModal'); }

// ── Gerbang login sebagai LAYER PERTAMA (paritas kaki5 v222, no-anon) ───────
// Modal login ditampilkan saat boot bila belum ada sesi Akun Kasol. Akses
// anonim DIHAPUS — tidak ada "Lanjut tanpa akun" / tautan khusus. Selama
// gerbang aktif: Escape / klik backdrop / klik navbar TIDAK bisa menutupnya
// (HARD_GATE_OVERLAYS + overlay menutup layar penuh di atas nav) dan tombol
// "Batal" disembunyikan. Satu-satunya pintu keluar = login/daftar sukses.
let _lockActive = false;
export function akunLockAktif() { return _lockActive; }

export async function showAkunLock() {
  if (!akunSiap()) return;               // tanpa kredensial server → jangan kunci
  if (!$('akunModal')) return;
  _lockActive = true;
  HARD_GATE_OVERLAYS.add('akunModal');   // tak bisa ditutup dari UI
  // Presentasi SELALU lock overlay penuh (kelas permanen `akun-lock-overlay` di
  // index.html) — tak ada kelas tampilan yang ditoggle di sini; yang berubah
  // hanya hak-tutup (HARD_GATE) dan footer gerbang.
  const cancel = $('akunCancel'); if (cancel) cancel.style.display = 'none';
  await openAkunModal();
}

/** Lepas gerbang (login sukses / buka dari Pengaturan). */
export function hideAkunLock() {
  _lockActive = false;
  HARD_GATE_OVERLAYS.delete('akunModal');
  const cancel = $('akunCancel'); if (cancel) cancel.style.display = '';
  closeAkunModal();
}

// ── Pemilih toko (multi-outlet) ─────────────────────────────────────────────
// Saat satu akun punya membership aktif di >1 outlet, login WA+PIN berhasil →
// TAMPILKAN pemilih toko DULU (wajib pilih toko). UI memakai panel
// #akunFormPilihOutlet di dalam modal akun; setelah pilih, akses di-refresh
// ber-scope outlet itu.

/** Render panel pemilih toko di dalam modal akun (dari data akses). */
export function renderPilihOutlet(access) {
  if (!access) return;
  const list = $('akunOutletList');
  const fMasuk = $('akunFormMasuk');
  const fDaftar = $('akunFormDaftar');
  const fPilih = $('akunFormPilihOutlet');
  // Sembunyikan panel masuk/daftar + tab, tampilkan pemilih.
  if (fMasuk) fMasuk.hidden = true;
  if (fDaftar) fDaftar.hidden = true;
  if (fPilih) fPilih.hidden = false;
  const gBlock = $('akunGoogleBlock'); if (gBlock) gBlock.hidden = true;
  const tabbar = document.querySelector('.akun-tabs');
  if (tabbar) tabbar.style.display = 'none';
  const title = $('akunModalTitle');
  if (title) title.textContent = 'Pilih Toko';
  if (list) {
    const outlets = Array.isArray(access.outlets) ? access.outlets : [];
    list.innerHTML = outlets.length
      ? outlets.map((o) => `
        ""<button type="button" class="btn btn-secondary akun-outlet-item" data-action="akun-pilih-outlet" data-outlet="${escapeHtml(o.outlet_id)}">""
          <span class="akun-outlet-name">🏪 ${escapeHtml(o.nama || 'Toko')}</span>
          <span class="akun-badge akun-badge-${escapeHtml(o.role || 'none')}">${escapeHtml(ROLE_LABEL[o.role] || o.role || 'Toko')}</span>
        </button>`).join('')
      : '<p class="s-desc">Tidak ada toko yang bisa dipilih.</p>';
  }
}

/** Tombol toko di pemilih diklik → pilih outlet, refresh akses, lepas gerbang. */
export async function akunPilihOutlet(outletId) {
  if (!outletId) { setAkunMsg('Pilih salah satu toko dulu.', true); return; }
  const access = await pilihOutlet(outletId);
  if (!access || access.ok === false) { setAkunMsg('Gagal memuat toko. Coba lagi.', true); return; }
  hideAkunLock();
  applyRoleUI();
  try {
    const { pullCloudProfileIfOnline } = await import('./sync.js');
    await pullCloudProfileIfOnline();
  } catch (e) { console.warn('[AKUN] tarik profil cloud:', e?.message || e); }
  try {
    const lic = await syncAkunLicense();
    if (lic?.handled && !lic.ok && lic.message) showToast('⚠️ ' + lic.message, 'error', 6000);
    window._ksr_checkLicenseGate?.();
    window._ksr_updateTrialChip?.();
    window._ksr_renderLicenseInfoCard?.();
    renderAkunCard();
  } catch (e) { console.warn('[AKUN] sinkron lisensi:', e?.message || e); }
  showToast('✅ Masuk ke ' + (access.outlet_nama || 'toko') + ' sebagai ' + (ROLE_LABEL[access.role] || access.role || 'anggota') + '.', 'success');
}

// ── Tab Masuk / Daftar + pendaftaran in-page ────────────────────────────────
// Daftar = POST Edge Function account-register (backend sama dengan situs
// mitra — satu tabel akun), lalu auto-masuk. Pesan selalu lewat setAkunMsg.

function setAkunMsg(t, err) {
  const msg = $('akunMsg'); if (!msg) return;
  msg.textContent = t || '';
  msg.style.color = t ? (err ? 'var(--danger,#dc2626)' : 'var(--success,#16a34a)') : '';
}

/** Tukar panel tanpa memindah fokus (dipakai reset openAkunModal). */
function akunTabUI(mode) {
  const isDaftar = mode === 'daftar';
  const fM = $('akunFormMasuk'); if (fM) fM.hidden = isDaftar;
  const fD = $('akunFormDaftar'); if (fD) fD.hidden = !isDaftar;
  [['akunTabMasuk', !isDaftar], ['akunTabDaftar', isDaftar]].forEach(([id, on]) => {
    const b = $(id); if (!b) return;
    b.classList.toggle('active', on);
    b.setAttribute('aria-selected', String(on));
  });
  setAkunMsg('');
}

/** Aksi tab dari UI — tukar panel + fokus ke field pertama. */
export function akunTab(mode) {
  akunTabUI(mode);
  const target = mode === 'daftar' ? 'akunDaftarNama' : 'akunWa';
  setTimeout(() => { try { $(target)?.focus(); } catch { /* noop */ } }, 80);
}

let _akunDaftarJalan = false;
/** Daftar akun baru → sukses = langsung masuk. */
export async function akunDaftar() {
  if (_akunDaftarJalan) return;
  _akunDaftarJalan = true;
  try { await _akunDaftarIsi(); } finally { _akunDaftarJalan = false; }
}
async function _akunDaftarIsi() {
  const nama = $('akunDaftarNama')?.value || '';
  const wa = $('akunDaftarWa')?.value || '';
  const pin = $('akunDaftarPin')?.value || '';
  const pin2 = $('akunDaftarPin2')?.value || '';
  if (pin !== pin2) { setAkunMsg('PIN dan ulangannya tidak sama.', true); return; }
  const btn = $('akunDaftarBtn');
  if (btn) { btn.disabled = true; btn.textContent = 'Membuat akun...'; }
  try {
    const res = await daftarAkun({ wa, pin, nama });
    if (!res.ok) {
      if (res.code === 'already_registered') {
        // Sudah punya akun → bawa ke tab Masuk dengan nomor terisi.
        const w = $('akunWa'); if (w && wa) w.value = wa;
        akunTabUI('masuk');
        setAkunMsg('Nomor ini sudah punya akun — silakan masuk.', true);
        return;
      }
      setAkunMsg(res.reason || 'Pendaftaran gagal. Coba lagi sebentar.', true);
      return;
    }
    setAkunMsg('Akun dibuat — masuk otomatis...', false);
    const login = await masuk(wa, pin);
    if (!login.ok) {
      akunTabUI('masuk');
      setAkunMsg(
        login.code === 'access_failed'
          ? 'Akun dibuat, tapi data akses belum termuat. Coba masuk lagi.'
          : 'Akun dibuat, tapi login otomatis gagal. Coba masuk manual.',
        true
      );
      return;
    }
    // Google belum tertaut menunggu bukti WA: tautkan sekarang (daftar =
    // bukti WA juga). Redirect ke Google; callback boot yang menyelesaikan.
    if (await lanjutTautSesudahWa()) return;
    // Akun aktif di >1 toko → WAJIB pilih toko dulu. Gerbang tetap terkunci
    // sampai pilihan tiba.
    if (login.access?.requires_outlet_pick) { renderPilihOutlet(login.access); return; }
    hideAkunLock();          // lepas gerbang (sekaligus menutup modal)
    applyRoleUI();
    // Profil ikut akun: prefill nama pemilik + nomor telepon dari akun,
    // lalu push supaya baris app terikat ke akun (paritas akunLogin).
    try {
      // Tarik profil cloud milik akun DULU (lokal reset/kosong pulih dari
      // cloud, bukan diminta isi lagi), baru prefill + push ikat akun.
      const { pullCloudProfileIfOnline, ensureSynced } = await import('./sync.js');
      await pullCloudProfileIfOnline();
      await prefillProfilDariAkun();
      ensureSynced({ force: true, silent: true }).catch(() => {});
    } catch (e) { console.warn('[AKUN] prefill/ikat profil:', e?.message || e); }
    // Fase B1: lisensi milik akun — tarik segera.
    try {
      const lic = await syncAkunLicense();
      if (lic?.handled && !lic.ok && lic.message) showToast('⚠️ ' + lic.message, 'error', 6000);
      window._ksr_checkLicenseGate?.();
      window._ksr_updateTrialChip?.();
      window._ksr_renderLicenseInfoCard?.();
      renderAkunCard();
    } catch (e) { console.warn('[AKUN] sinkron lisensi:', e?.message || e); }
    showToast('✅ Akun Kasol dibuat — selamat datang, ' + (nama.trim() || 'Sahabat Kasol') + '!', 'success', 5000);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'Buat Akun'; }
  }
}

let _akunLoginJalan = false;
export async function akunLogin() {
  if (_akunLoginJalan) return;
  _akunLoginJalan = true;
  try { await _akunLoginIsi(); } finally { _akunLoginJalan = false; }
}
async function _akunLoginIsi() {
  const wa = $('akunWa')?.value || '';
  const pin = $('akunPin')?.value || '';
  const btn = $('akunLoginBtn');
  if (btn) { btn.disabled = true; btn.textContent = 'Memproses...'; }
  try {
    const res = await masuk(wa, pin);
    if (!res.ok) { setAkunMsg(res.reason || 'Gagal masuk.', true); return; }
    setAkunMsg('Berhasil masuk.', false);
    // Google belum tertaut menunggu bukti WA: tautkan sekarang.
    if (await lanjutTautSesudahWa()) return;
    // Akun dengan membership aktif di >1 toko → tampilkan pemilih toko
    // DULU sebelum gerbang dilepas (force picker).
    if (res.access?.requires_outlet_pick) { renderPilihOutlet(res.access); return; }
    hideAkunLock();          // lepas gerbang (sekaligus menutup modal)
    applyRoleUI();
    // Profil ikut akun: isi nama pemilik + nomor telepon dari akun
    // (hanya yang masih kosong), lalu push supaya baris app langsung terikat
    // ke akun lewat RPC app_bind_client (sesi, bukan nomor WA).
    try {
      // Tarik profil cloud milik akun DULU (lokal reset/kosong pulih dari
      // cloud, bukan diminta isi lagi), baru prefill + push ikat akun.
      const { pullCloudProfileIfOnline, ensureSynced } = await import('./sync.js');
      await pullCloudProfileIfOnline();
      await prefillProfilDariAkun();
      ensureSynced({ force: true, silent: true }).catch(() => {});
    } catch (e) { console.warn('[AKUN] prefill/ikat profil:', e?.message || e); }
    // Fase B1: lisensi sekarang MILIK AKUN — ambil SEGERA setelah login,
    // jangan menunggu reload/boot berikutnya.
    try {
      const lic = await syncAkunLicense();
      if (lic?.handled && !lic.ok && lic.message) showToast('⚠️ ' + lic.message, 'error', 6000);
      window._ksr_checkLicenseGate?.();
      window._ksr_updateTrialChip?.();
      window._ksr_renderLicenseInfoCard?.();
      renderAkunCard();
    } catch (e) { console.warn('[AKUN] sinkron lisensi:', e?.message || e); }
    const p = peran();
    showToast(p ? '✅ Masuk sebagai ' + (ROLE_LABEL[p] || p) : '✅ Masuk. Akun belum punya akses aplikasi ini.', 'success');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'Masuk'; }
  }
}

export function akunLogout() {
  const jalankan = async () => {
    hapusTokenTaut();
    tandaiPerluTaut(false);
    _googleRowHtml = ''; _googleRowGid = null; _googleStatusAt = 0;
    await keluar();
    // Fase B1: lisensi ikut akun ⇒ saat keluar, lepas lisensi akun dan kembali
    // ke tier gratis perangkat. Bukan revoke penuh — app tetap bisa dipakai,
    // gerbang login tampil sebagai layer pertama lagi.
    try {
      await lepasLisensiAkun('akun-logout');
      window._ksr_checkLicenseGate?.();
      window._ksr_updateTrialChip?.();
      window._ksr_renderLicenseInfoCard?.();
    } catch (e) { console.warn('[AKUN] lepas lisensi:', e?.message || e); }
    applyRoleUI();
    closeModal('staffModal');
    showToast('Sudah keluar dari akun.', 'success');
    await showAkunLock();   // kembali ke gerbang login (layer pertama)
  };
  if (typeof window.confirmDialog === 'function') {
    window.confirmDialog('🚪', 'Keluar dari akun ini?', 'Ya, Keluar', () => { jalankan(); });
  } else {
    jalankan();
  }
}

// ── Modal kelola pegawai (owner-only) ───────────────────────────────────────

/** Tukar panel daftar/tambah tanpa memindah fokus (dipakai reset openStaffModal). */
function staffTabUI(tab) {
  const isTambah = tab === 'tambah';
  const pD = $('staffPanelDaftar'); if (pD) pD.hidden = isTambah;
  const pT = $('staffPanelTambah'); if (pT) pT.hidden = !isTambah;
  [['staffTabDaftar', !isTambah], ['staffTabTambah', isTambah]].forEach(([id, on]) => {
    const b = $(id); if (!b) return;
    b.classList.toggle('active', on);
    b.setAttribute('aria-selected', String(on));
  });
}

/** Aksi tab dari UI — tukar panel + fokus ke field pertama di panel tujuan. */
export function staffTab(tab) {
  staffTabUI(tab);
  if (tab === 'tambah') setTimeout(() => { try { $('staffWa')?.focus(); } catch { /* noop */ } }, 80);
}

export async function openStaffModal() {
  if (!boleh('owner')) { showToast('Kelola pegawai khusus pemilik.', 'error'); return; }
  const list = $('staffList');
  if (list) list.innerHTML = '<p class="s-desc">Memuat...</p>';
  const msg = $('staffMsg'); if (msg) msg.textContent = '';
  staffTabUI('daftar');   // selalu mulai di tab Daftar (bukan sisa tab terakhir)
  await openModal('staffModal');
  await muatDaftarStaff();
}

export function closeStaffModal() { closeModal('staffModal'); }

async function muatDaftarStaff() {
  const list = $('staffList');
  if (!list) return;
  const res = await daftarPegawai();
  if (!res || res.ok === false) {
    const ket = res?.code === 'forbidden' ? ' (khusus pemilik)' : '';
    list.innerHTML = `<p class="s-desc" style="white-space:normal;">Gagal memuat daftar pegawai${ket}. Periksa koneksi.</p>`;
    return;
  }
  const members = Array.isArray(res.members) ? res.members : [];
  // Batas PENGGUNA (aturan 2026-12-05): perangkat bebas, pengguna dibatasi.
  const quotaEl = $('staffQuota');
  if (quotaEl) {
    const n = Number(res.users);
    const jumlah = Number.isFinite(n) ? n : members.length;
    if (res.licensed === false) {
      quotaEl.textContent = 'Akun ini belum berlisensi — baru pemilik yang bisa memakai aplikasi. Pegawai bisa ditambah setelah lisensi aktif.';
      quotaEl.style.color = 'var(--warning,#F97316)';
    } else if (res.max_users == null) {
      quotaEl.textContent = `Pengguna aplikasi ini: ${jumlah} · tanpa batas`;
      quotaEl.style.color = '';
    } else {
      quotaEl.textContent = `Pengguna aplikasi ini: ${jumlah} dari ${res.max_users}`;
      quotaEl.style.color = '';
    }
  }
  if (!members.length) { list.innerHTML = '<p class="s-desc">Belum ada pegawai.</p>'; return; }
  _staffRows.clear();
  members.forEach((m) => { if (m && m.member_id) _staffRows.set(String(m.member_id), m); });
  list.innerHTML = members.map((m) => {
    const nm = escapeHtml(m.nama || m.wa || 'Pegawai');
    const wa = escapeHtml(formatWaDisplay(m.wa) || m.wa || '');
    const opts = ROLES.map((r) => `<option value="${r}"${r === m.role ? ' selected' : ''}>${escapeHtml(ROLE_LABEL[r])}</option>`).join('');
    const mid = escapeHtml(m.member_id);
    return `
      <div class="staff-row">
        <div class="staff-info">
          <div class="s-title">${nm}${m.is_self ? ' <span class="akun-badge">saya</span>' : ''}</div>
          <div class="s-desc">${wa}</div>
        </div>
        <div class="staff-actions">
          <select class="staff-role" data-member="${mid}" onchange="window._ksr_ubahRoleStaff(this.dataset.member, this.value)" aria-label="Peran pegawai">${opts}</select>
          ""<button type="button" class="btn btn-secondary btn-sm" data-action="hapus-staff" data-member="${mid}">Hapus</button>""
        </div>
      </div>`;
  }).join('');
}

export async function tambahStaff() {
  const wa = $('staffWa')?.value || '';
  const nama = $('staffNama')?.value || '';
  const role = $('staffRole')?.value || 'kasir';
  const msg = $('staffMsg');
  const btn = $('staffAddBtn');
  const setMsg = (t, err) => { if (msg) { msg.textContent = t; msg.style.color = err ? 'var(--danger,#dc2626)' : 'var(--success,#16a34a)'; } };
  if (!normWa(wa)) { setMsg('Nomor WhatsApp tidak valid.', true); return; }
  if (btn) { btn.disabled = true; btn.textContent = 'Menyimpan...'; }
  try {
    const res = await tambahPegawai({ wa, nama, role });
    if (!res || res.ok === false) { setMsg(res?.reason || 'Gagal menyimpan pegawai.', true); return; }
    if ($('staffWa')) $('staffWa').value = '';
    if ($('staffNama')) $('staffNama').value = '';
    await muatDaftarStaff();
    // Sukses → lompat ke tab Daftar: user langsung lihat baris pegawai barunya.
    staffTabUI('daftar');
    if (msg) msg.textContent = '';
    showToast('Pegawai ditambahkan.', 'success');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'Tambah'; }
  }
}

export function hapusStaff(memberId) {
  if (!memberId) return;
  const jalankan = async () => {
    const res = await hapusPegawai(memberId);
    if (!res || res.ok === false) { showToast(res?.reason || 'Gagal menghapus pegawai.', 'error'); return; }
    showToast('Pegawai dihapus.', 'success');
    await muatDaftarStaff();
  };
  if (typeof window.confirmDialog === 'function') {
    window.confirmDialog('🗑️', 'Hapus pegawai ini? Aksesnya ke aplikasi akan dicabut.', 'Ya, Hapus', () => { jalankan(); });
  } else {
    jalankan();
  }
}

export async function ubahRoleStaff(memberId, role) {
  if (!memberId || !ROLE_RANK[role]) return;
  const res = await ubahRolePegawai(memberId, role);
  if (!res || res.ok === false) {
    showToast(res?.reason || 'Gagal mengubah peran.', 'error');
    await muatDaftarStaff();
    return;
  }
  showToast('Peran diperbarui.', 'success');
}

// ── Prefill profil dari akun (2026-12-06) ───────────────────────────────────
/**
 * Isi nama pemilik & nomor telepon dari AKUN KASOL yang sedang login — hanya
 * field yang masih KOSONG (editan user & hasil pull cloud tidak pernah
 * ditimpa). Keduanya tetap bebas diubah: pengikat app ke akun = SESI login.
 * Dipakai sesaat setelah login dan tiap membuka Pengaturan.
 */
export async function prefillProfilDariAkun() {
  try {
    if (!sudahLogin()) return false;
    let info = aksesMemori();
    if (!info) { try { await muatCache(); } catch (_) {} info = aksesMemori(); }
    if (!info) return false;
    let changed = false;
    if (!String(await getSetting('namaPemilik', '')).trim() && info.nama) {
      await setSetting('namaPemilik', String(info.nama).trim()); changed = true;
    }
    if (!String(await getSetting('noWhatsapp', '')).trim() && info.wa) {
      await setSetting('noWhatsapp', normWa(info.wa) || String(info.wa)); changed = true;
    }
    return changed;
  } catch (_) { return false; }
}

// ── Masuk / Hubungkan Google (gerbang + callback boot) ──────────────────────
// Google bukan akun terpisah: belum tertaut = wajib bukti WA+PIN dulu.
// Token taut sekali pakai 10 menit (server); salinan lokal hanya di
// sessionStorage dan dibersihkan sesudah dipakai/gagal/kedaluwarsa.

let _googleMasukJalan = false;
/** Tombol "Masuk dengan Google" di gerbang login (hanya online). */
export async function akunGoogleMasuk() {
  if (_googleMasukJalan) return;
  if (!navigator.onLine) {
    setAkunMsg('Tahap mulai Google gagal: perangkat sedang offline. Masuk dengan Google perlu internet — sambungkan dulu, atau masuk dengan WhatsApp + PIN.', true);
    return;
  }
  _googleMasukJalan = true;
  const btn = $('akunGoogleBtn');
  if (btn) { btn.disabled = true; const s = btn.querySelector('span'); if (s) s.textContent = 'Mengalihkan ke Google…'; }
  setAkunMsg('');
  try {
    const mulai = await masukGoogle();
    if (!mulai.ok) {
      setAkunMsg(mulai.reason || pesanGoogle('mulai', mulai), true);
      if (btn) { btn.disabled = false; const s = btn.querySelector('span'); if (s) s.textContent = 'Masuk dengan Google'; }
    }
    // Sukses = browser pindah ke Google; tombol tetap nonaktif.
  } finally {
    _googleMasukJalan = false;
  }
}

/**
 * Sesudah Masuk/Daftar WA+PIN berhasil dan ada Google belum tertaut yang
 * menunggu: buat token taut (sesi WA) → OAuth Google → callback menebus.
 * Balik true bila browser dialihkan (gerbang jangan dilepas dulu).
 */
async function lanjutTautSesudahWa() {
  if (!perluTautSesudahWa()) return false;
  if (!navigator.onLine) {
    tandaiPerluTaut(false);
    showToast('Sudah masuk. Tahap taut Google ditunda karena offline — hubungkan nanti dari Pengaturan > Akun & Peran.', 'error', 6000);
    return false;
  }
  const hasil = await buatTokenTautGoogle();
  if (!hasil.ok || !hasil.token) {
    tandaiPerluTaut(false);
    showToast('Sudah masuk. ' + pesanGoogle('buat token taut', hasil) + ' Hubungkan Google nanti dari Pengaturan > Akun & Peran.', 'error', 6000);
    return false;
  }
  simpanTokenTaut(hasil.token);
  showToast('Sudah masuk. Mengalihkan ke Google untuk menautkan akun…', 'success', 4000);
  const mulai = await masukGoogle();
  if (!mulai.ok) {
    hapusTokenTaut();
    tandaiPerluTaut(false);
    showToast(mulai.reason || pesanGoogle('mulai', mulai), 'error', 6000);
    return false;
  }
  return true;
}

/** Selesai masuk lewat Google tertaut — jalur sama seperti login WA. */
async function selesaiMasukGoogle(access, pesanSukses) {
  if (access?.requires_outlet_pick) {
    await showAkunLock();
    renderPilihOutlet(access);
    setAkunMsg(pesanSukses, false);
    return;
  }
  hideAkunLock();
  applyRoleUI();
  try {
    const { pullCloudProfileIfOnline, ensureSynced } = await import('./sync.js');
    await pullCloudProfileIfOnline();
    await prefillProfilDariAkun();
    ensureSynced({ force: true, silent: true }).catch(() => {});
  } catch (e) { console.warn('[AKUN] profil sesudah masuk Google:', e?.message || e); }
  try {
    const lic = await syncAkunLicense();
    if (lic?.handled && !lic.ok && lic.message) showToast('⚠️ ' + lic.message, 'error', 6000);
    window._ksr_checkLicenseGate?.();
    window._ksr_updateTrialChip?.();
    window._ksr_renderLicenseInfoCard?.();
    renderAkunCard();
  } catch (e) { console.warn('[AKUN] sinkron lisensi sesudah masuk Google:', e?.message || e); }
  const p = peran();
  showToast(pesanSukses || (p ? '✅ Masuk dengan Google sebagai ' + (ROLE_LABEL[p] || p) : '✅ Masuk dengan Google. Akun belum punya akses aplikasi ini.'), 'success', 5000);
}

/**
 * Tangani callback / sesi Google saat boot, SEBELUM gerbang diputuskan.
 * Balik {lanjut:true, toast?} = bukan urusan Google / sesi WA aman, init
 * normal jalan; {lanjut:false, pesanGate} = tampilkan gerbang + pesan;
 * {lanjut:false} = sudah masuk lewat Google.
 */
async function tanganiGoogleAwal() {
  if (!akunSiap()) return { lanjut: true };
  const callback = await tangkapCallbackGoogle();
  if (callback === 'error') {
    hapusTokenTaut();
    tandaiPerluTaut(false);
    const s = await sesi();
    if (s && !(await sesiAdalahGoogle())) {
      // Penautan dari Pengaturan dibatalkan: sesi WA tidak tersentuh.
      return { lanjut: true, toast: 'Tahap callback Google: penautan dibatalkan atau ditolak Google. Sesi WhatsApp kamu tetap aman — coba Hubungkan Google lagi dari Pengaturan > Akun & Peran.' };
    }
    if (s) await keluarLokalGoogle();
    return { lanjut: false, pesanGate: 'Tahap callback Google: masuk dengan Google dibatalkan atau ditolak. Coba lagi, atau masuk dengan WhatsApp + PIN.' };
  }
  if (callback !== 'callback') {
    if (!(await sesiAdalahGoogle())) return { lanjut: true };
    if (sudahLogin()) return { lanjut: true }; // sesi Google tertaut + cache cocok: jangan ganggu (grace offline)
    if (!navigator.onLine) {
      return { lanjut: false, pesanGate: 'Tahap cek status Google gagal: perangkat sedang offline dan belum ada data akses tersimpan. Sambungkan internet lalu masuk dengan Google, atau masuk dengan WhatsApp + PIN.' };
    }
    // Sesi Google tanpa cache akses (mis. sesi pulih): cek tautan di bawah.
  }

  const status = await statusGoogle();
  if (!status.ok) {
    hapusTokenTaut();
    await keluarLokalGoogle();
    return { lanjut: false, pesanGate: pesanGoogle('cek status', status) + ' Coba Masuk dengan Google lagi, atau masuk dengan WhatsApp + PIN.' };
  }
  if (status.linked) {
    hapusTokenTaut();
    tandaiPerluTaut(false);
    await segarkanSesi();
    const access = await muatAkses();
    if (!access) {
      await keluarLokalGoogle();
      return { lanjut: false, pesanGate: 'Google sudah tertaut, tapi tahap muat data akses gagal (koneksi/server). Periksa internet lalu coba Masuk dengan Google lagi, atau masuk dengan WhatsApp + PIN.' };
    }
    await selesaiMasukGoogle(access);
    return { lanjut: false };
  }

  // Belum tertaut: tebus token bila ini callback sesudah bukti WA.
  const token = ambilTokenTaut();
  if (token) {
    hapusTokenTaut(); // sekali pakai — bersihkan sebelum ditebus, apa pun hasilnya
    const hasil = await tautGoogle(token);
    if (hasil.ok) {
      tandaiPerluTaut(false);
      await segarkanSesi();
      const access = await muatAkses();
      if (!access) {
        await keluarLokalGoogle();
        return { lanjut: false, pesanGate: 'Google berhasil tertaut, tapi tahap muat data akses gagal (koneksi/server). Periksa internet lalu coba Masuk dengan Google lagi.' };
      }
      await selesaiMasukGoogle(access, '✅ Akun Google tertaut. Sekarang bisa masuk dengan Google tanpa PIN.');
      return { lanjut: false };
    }
    await keluarLokalGoogle();
    if (hasil.code === 'already_linked_other') {
      tandaiPerluTaut(false);
      return { lanjut: false, pesanGate: pesanGoogle('taut', hasil) + ' Masuk dengan WhatsApp + PIN akunmu, lalu hubungkan akun Google lain dari Pengaturan > Akun & Peran.' };
    }
    tandaiPerluTaut(true);
    return { lanjut: false, pesanGate: pesanGoogle('taut', hasil) + ' Masuk dengan WhatsApp + PIN dulu — sesudah itu Google ditautkan otomatis lagi.' };
  }

  // Belum tertaut & belum ada bukti WA: jangan buat akun terpisah, jangan
  // gantung sesi Google. Arahkan WA+PIN; sesudah itu taut otomatis.
  await keluarLokalGoogle();
  tandaiPerluTaut(true);
  return { lanjut: false, pesanGate: 'Akun Google ini belum tertaut ke Akun Kasol. Masuk dengan nomor WhatsApp + PIN dulu (atau Daftar bila belum punya akun) — sesudah itu Google ditautkan otomatis. Email Google saja tidak cukup untuk mencocokkan akun.' };
}

// ── Inisialisasi (dipanggil dari laundry-license.js boot) ──────────────────

/**
 * Sesi account MATI di server (token dicabut / logout dari perangkat lain /
 * refresh token tak sah) → peran di-nolkan + gerbang login muncul lagi.
 */
if (typeof window !== 'undefined') {
  window.addEventListener(EVT_SESI_MATI, async () => {
    applyRoleUI();                       // peran → null (bukan peran basi)
    try { await showAkunLock(); } catch { /* abaikan */ }
    showToast('Sesi akun berakhir — silakan masuk lagi.', 'error', 5000);
  });
}

export async function initAkun() {
  try {
    await muatCache();
    // Callback / sesi Google ditangani SEBELUM gerbang diputuskan: tertaut
    // langsung masuk, belum tertaut diarahkan bukti WA+PIN (sesi Google
    // dikeluarkan lokal, tidak menggantung).
    const google = await tanganiGoogleAwal().catch((e) => {
      console.warn('[AKUN] tangani Google awal:', e?.message || e);
      return { lanjut: true };
    });
    if (google.toast) showToast(google.toast, 'error', 7000);
    if (!google.lanjut) {
      if (google.pesanGate) {
        applyRoleUI();
        await showAkunLock();
        setAkunMsg(google.pesanGate, true);
      }
      return;
    }
    applyRoleUI();
    if (!akunSiap()) return;
    // Cek sesi LOKAL dulu (cepat, tanpa jaringan) → putuskan gerbang lebih awal
    // supaya modal login tampil sebagai layer pertama sebelum UI berat render.
    const s = await sesi();
    const cacheAda = sudahLogin();
    // Cache TAPI sesi Supabase bisa hilang (logout di perangkat lain, storage
    // dibersihkan, refresh token dicabut). Kalau online dan cache ada tapi
    // sesi sudah tiada → JANGAN percaya cache: gerbang wajib tampil.
    if (cacheAda && !s && navigator.onLine) {
      await keluar();
      applyRoleUI();
      await showAkunLock();
      return;
    }
    const masukSesi = cacheAda || !!s;
    // Akses anonim DIHAPUS — belum ada sesi = gerbang login WAJIB tampil
    // (layer pertama), tak bisa ditutup maupun dilewati.
    if (!masukSesi) {
      await showAkunLock();
      return;
    }
    if (sesiKedaluwarsa()) {
      // Grace offline 7 hari (tanpa kontak server) sudah lewat → sesi dianggap
      // kedaluwarsa: keluar dari akun & minta login ulang.
      await keluar();
      applyRoleUI();   // sapu ulang peran → null (jangan sisakan 'owner' basi di body)
      await showAkunLock();
      showToast('Sesi offline lebih dari 7 hari — silakan masuk kembali untuk melanjutkan.', 'error', 6000);
      return;
    }
    // Sesi ada tapi pilihan toko belum ada (multi-outlet, cache lama) →
    // gerbang + pemilih toko tampil SEGERA, tanpa menunggu jaringan.
    const cached = aksesMemori();
    if (cached?.requires_outlet_pick && !akunLockAktif()) {
      await showAkunLock();
      renderPilihOutlet(cached);
    }
    // Segarkan peran dari server di latar (tidak menahan boot / gerbang).
    if (s) {
      muatAkses().then((res) => {
        applyRoleUI();
        // Pilihan toko hilang/basi (server minta pilih ulang) → paksa pemilih
        // tampil lagi (wajib pilih toko).
        if (res?.requires_outlet_pick && !akunLockAktif()) {
          showAkunLock().then(() => renderPilihOutlet(res));
        }
      }).catch(() => {});
    }
  } catch (e) {
    console.warn('[AKUN] init:', e?.message || e);
  }
}

// ── Jembatan window (laundry: inline onclick, belum ada dispatcher CSP) ─────
if (typeof window !== 'undefined') {
  window._ksr_openAkunModal = openAkunModal;
  window._ksr_closeAkunModal = closeAkunModal;
  window._ksr_akunTab = akunTab;
  window._ksr_akunLogin = akunLogin;
  window._ksr_akunDaftar = akunDaftar;
  window._ksr_akunLogout = akunLogout;
  window._ksr_akunPilihOutlet = akunPilihOutlet;
  window._ksr_akunGoogleMasuk = akunGoogleMasuk;
  window._ksr_akunGoogleHubungkan = akunGoogleHubungkan;
  window._ksr_akunGooglePutus = akunGooglePutus;
  window._ksr_akunGoogleCek = akunGoogleCek;
  // Pemanggil bersama modal lisensi untuk tombol mana pun (lihat
  // openLicenseModal di atas); alias _ksr_* dipertahankan.
  window.openLicenseModal = openLicenseModal;
  window.closeLicenseModal = closeLicenseModal;
  window._ksr_openLicenseModal = openLicenseModal;
  window._ksr_closeLicenseModal = closeLicenseModal;
  window._ksr_openLicenseAccountModal = openLicenseModal;
  window._ksr_closeLicenseAccountModal = closeLicenseModal;
  window._ksr_openStaffModal = openStaffModal;
  window._ksr_closeStaffModal = closeStaffModal;
  window._ksr_staffTab = staffTab;
  window._ksr_tambahStaff = tambahStaff;
  window._ksr_hapusStaff = hapusStaff;
  window._ksr_ubahRoleStaff = ubahRoleStaff;
  window._ksr_renderAkunCard = renderAkunCard;
  window._ksr_applyRoleUI = applyRoleUI;
  window._ksr_prefillProfilDariAkun = prefillProfilDariAkun;
  window._ksr_akunLockAktif = akunLockAktif;
  window._ksr_initAkun = initAkun;
}
