/**
 * Akun Kasol + multi-role — lapisan DOM (kaki5).
 * =============================================================================
 * · Kartu "Akun & Peran" di halaman Pengaturan.
 * · Modal login (WA + PIN) dan modal kelola pegawai (owner-only).
 * · Penegakan TAMPILAN berbasis peran lewat atribut `data-role="owner|manajer"`.
 *   Penegakan AKSI juga terjadi di dispatcher app.js (bukan hanya sembunyi UI).
 *
 * Tidak ada inline handler (CSP `script-src 'self'`): semua lewat data-action.
 */
import {
  masuk, keluar, muatCache, muatAkses, sesi, peran, boleh, sudahLogin, infoAkun,
  aksesMemori, daftarAkun, daftarPegawai, tambahPegawai, ubahRolePegawai, hapusPegawai,
  pilihOutlet, outletTerpilih, sesiKedaluwarsa,
  ROLE_LABEL, ROLE_RANK, akunSiap, normWa, EVT_SESI_MATI,
} from './account.js';
import { openModal, closeModal, HARD_GATE_OVERLAYS } from './modal.js';
import { showToast, escapeHtml, formatPhoneDisplay } from './helpers.js';
import { showConfirm } from './confirm.js';
// Fase B1: lisensi mengikuti AKUN. Login → ambil lisensi akun segera; logout →
// lepas lisensi akun dan kembali ke mode perangkat (tier gratis).
import { syncAkunLicense, lepasLisensiAkun } from './license.sync.js';
import { getLicense } from './license.logic.js';
// Google = cara masuk tambahan (docs/GOOGLE-AKUN-KASOL.md); WA+PIN tetap.
import {
  mulaiGoogle, statusGoogle, buatTokenTautGoogle, tautGoogle, putusGoogle,
  tangkapCallbackGoogle, sesiAdalahGoogle, emailSesi, segarkanSesi,
  simpanTokenTaut, ambilTokenTaut, hapusTokenTaut,
  tandaiPutusTertunda, putusTertunda,
  simpanEmailGoogle, emailGoogleTersimpan, pesanGoogle,
} from './account-google.js';

const $ = (id) => document.getElementById(id);
const ROLES = ['owner', 'manajer', 'kasir'];

/** Sembunyikan/tampilkan elemen `[data-role]` sesuai peran efektif. */
function filterRoleEls(root) {
  root.querySelectorAll('[data-role]').forEach((el) => {
    const ok = boleh(el.dataset.role);
    el.style.display = ok ? '' : 'none';
    el.setAttribute('aria-hidden', ok ? 'false' : 'true');
  });
}

/** Terapkan peran ke tampilan: sembunyikan elemen yang perannya kurang. */
export function applyRoleUI() {
  const p = peran();
  document.body.dataset.role = p || '';
  // Render kartu DULU (ia membuat elemen data-role baru), baru disapu peran —
  // urutan terbalik membuat tombol owner-only di dalam kartu tetap tampil ke
  // kasir (temuan uji gerbang 2026-11-04; aksi tetap diblokir server, tapi UI
  // jangan berbohong).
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
    // v222: tanpa sesi = belum ada peran apa pun (akses anonim dihapus) —
    // jangan sebut "Pemilik perangkat" lagi; gerbang login yang menunggu.
    host.innerHTML = `
      <div class="setting-item" data-action="open-akun-modal">
        <div class="setting-icon kbg-blue">🔐</div>
        <div class="setting-info">
          <div class="s-title">Masuk Akun Kasol</div>
          <div class="s-desc">Masuk atau daftar dulu untuk memakai aplikasi</div>
        </div>
        <div class="setting-arrow">›</div>
      </div>
      <p class="s-desc kmt8">Belum masuk — gerbang login menunggu di depan.</p>`;
    return;
  }

  const wa = formatPhoneDisplay(info.wa) || info.wa || '—';
  const aksesNote = info.has_access === false ? ' · belum punya akses app ini' : '';
  host.innerHTML = `
    <div class="setting-item">
      <div class="setting-icon kbg-green">✅</div>
      <div class="setting-info">
        <div class="s-title">${escapeHtml(info.nama || 'Akun Kasol')} ${badge}</div>
        <div class="s-desc">${escapeHtml(wa)}${aksesNote}</div>
        <div class="s-desc">🏪 ${escapeHtml(info.outlet_nama || 'Toko belum dipilih')}</div>
        <div class="s-desc" id="akunLicNote">Lisensi mengikuti akun ini.</div>
      </div>
    </div>
    <div class="setting-item" data-action="open-staff-modal" data-role="owner">
      <div class="setting-icon kbg-orange">👥</div>
      <div class="setting-info"><div class="s-title">Kelola Pegawai</div><div class="s-desc">Tambah / ubah peran kasir &amp; manajer</div></div>
      <div class="setting-arrow">›</div>
    </div>
    <div id="akunGoogleBox" class="akun-google-box"></div>
    <div class="kmt10">
      <button class="btn btn-primary" type="button" data-action="akun-logout">↩ Keluar Akun</button>
    </div>`;
  renderGoogleBox();
  // Fase B1: sumber lisensi = akun. Kuota perangkat = SATU angka global
  // `products.max_devices` di Control > Katalog (berlaku semua akun); angkanya
  // diterima dari respons RPC. Baca state lokal supaya kartu cepat.
  getLicense().then((l) => {
    const el = $('akunLicNote');
    if (!el) return;
    if (l?.source === 'account') {
      el.textContent = `Lisensi akun aktif · ${l.akunActiveDevices || 0}/${l.akunMaxDevices || 0} perangkat`;
    } else if (info && info.has_access === false) {
      // Akun ini belum punya lisensi/membership di aplikasi ini (mis. daftar
      // baru). Jangan pakai kalimat "belum tersinkron" — itu menyuruh cek
      // koneksi padahal masalahnya memang belum ada lisensinya.
      el.textContent = 'Belum ada lisensi akun di aplikasi ini — paket gratis perangkat masih aktif.';
    } else {
      el.textContent = 'Lisensi akun belum tersinkron — cek koneksi atau kuota perangkat.';
    }
  }).catch(() => { /* storage gagal → biarkan teks default */ });
}


// ── Google: hubungkan / status / putus (area akun) ─────────────────────────
// Status server hanya dijawab untuk sesi Google; saat sesi WA+PIN status
// tertaut ditampilkan dari penanda lokal email (bukan bukti otorisasi).
const GOOGLE_G_SVG = '<svg class="akun-google-g" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.7-.4-3.9z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.7-.4-3.9z"/></svg>';
const GOOGLE_WARN = '⚠️ Hati-hati: siapa pun yang bisa membuka akun Google ini bisa masuk penuh ke Akun Kasol-mu. Jangan hubungkan Google yang dipakai bersama keluarga/orang lain.';

let _googleBoxSeq = 0;
let _googleStatusCache = null;   // { t, linked, email } — render kartu sering
async function statusGoogleCached() {
  if (_googleStatusCache && Date.now() - _googleStatusCache.t < 30000) return _googleStatusCache;
  const st = await statusGoogle();
  if (st.ok) _googleStatusCache = { t: Date.now(), ok: true, linked: !!st.linked, email: st.email || null };
  return st;
}
async function renderGoogleBox() {
  const box = $('akunGoogleBox');
  if (!box) return;
  const seq = ++_googleBoxSeq;
  const tampilHubungkan = () => {
    box.innerHTML = `
      <button class="btn akun-google-btn" type="button" data-action="akun-google-hubungkan">${GOOGLE_G_SVG}Hubungkan Google</button>
      <p class="s-desc akun-google-warn">Sesudah terhubung, kamu bisa masuk pakai Google tanpa PIN. Masuk WhatsApp + PIN tetap bisa. ${GOOGLE_WARN}</p>`;
  };
  const tampilTertaut = (email) => {
    box.innerHTML = `
      <div class="setting-item">
        <div class="setting-icon kbg-green">🔗</div>
        <div class="setting-info">
          <div class="s-title">Google terhubung</div>
          <div class="s-desc">${escapeHtml(email || 'Akun Google tertaut ke Akun Kasol ini')}</div>
          <div class="s-desc">Bisa masuk pakai Google atau WhatsApp + PIN.</div>
        </div>
      </div>
      <div class="kmt10">
        <button class="btn btn-secondary" type="button" data-action="akun-google-putus">Putus tautan Google</button>
      </div>
      <p class="s-desc akun-google-warn">${GOOGLE_WARN}</p>`;
  };
  // Sesi Google + online: status pasti dari server.
  if (navigator.onLine && await sesiAdalahGoogle()) {
    const st = await statusGoogleCached();
    if (seq !== _googleBoxSeq || !$('akunGoogleBox')) return;
    if (st.ok && st.linked) { simpanEmailGoogle(st.email); tampilTertaut(st.email); return; }
    if (st.ok && !st.linked) { simpanEmailGoogle(null); tampilHubungkan(); return; }
    // Server tak terjangkau: jatuh ke penanda lokal di bawah.
  }
  const email = emailGoogleTersimpan();
  if (email) tampilTertaut(email); else tampilHubungkan();
}

/** Tombol gerbang login: Masuk dengan Google. */
export async function akunGoogleMasuk() {
  const btn = $('akunGoogleBtn');
  if (btn) { btn.disabled = true; }
  setAkunMsg('');
  const mulai = await mulaiGoogle();
  if (!mulai.ok) {
    if (btn) btn.disabled = false;
    setAkunMsg(mulai.reason || pesanGoogle(mulai.code), true);
  }
  // Sukses = browser pindah ke Google; callback ditangani initAkun.
}

/** Sudah login WA+PIN: buat token taut lalu OAuth Google untuk menebusnya. */
export function akunGoogleHubungkan() {
  if (!navigator.onLine) { showToast('⚠️ ' + pesanGoogle('offline'), 'error', 5000); return; }
  showConfirm('🔗', 'Hubungkan akun Google ke Akun Kasol ini? ' + GOOGLE_WARN, 'Ya, Hubungkan', async () => {
    const hasil = await buatTokenTautGoogle();
    if (!hasil.ok || !hasil.token) {
      showToast('⚠️ ' + pesanGoogle(hasil.code), 'error', 7000);
      return;
    }
    simpanTokenTaut(hasil.token, hasil.expires_in);
    showToast('Mengalihkan ke Google untuk menghubungkan akun…', 'success', 4000);
    const mulai = await mulaiGoogle();
    if (!mulai.ok) {
      hapusTokenTaut();
      showToast('⚠️ ' + (mulai.reason || pesanGoogle(mulai.code)), 'error', 7000);
    }
  }, 'Batal');
}

/** Putus tautan: server mensyaratkan sesi Google; sesi WA dialihkan dulu. */
export function akunGooglePutus() {
  if (!navigator.onLine) { showToast('⚠️ ' + pesanGoogle('offline'), 'error', 5000); return; }
  showConfirm('✂️', 'Putus tautan Google? Sesudah ini masuk pakai Google tidak bisa lagi, tapi masuk WhatsApp + PIN tetap bisa seperti biasa.', 'Ya, Putuskan', async () => {
    if (await sesiAdalahGoogle()) {
      const hasil = await putusGoogle();
      if (!hasil.ok) { showToast('⚠️ ' + pesanGoogle(hasil.code), 'error', 7000); return; }
      simpanEmailGoogle(null);
      _googleStatusCache = null;
      await keluar();               // sesi Google tak lagi punya akun
      applyRoleUI();
      showToast('Tautan Google diputus. Masuk lagi pakai WhatsApp + PIN ya.', 'success', 6000);
      await showAkunLock();
      return;
    }
    // Sesi WA: buktikan lewat Google dulu, callback yang memutus.
    tandaiPutusTertunda(true);
    showToast('Mengalihkan ke Google untuk membuktikan akunnya…', 'success', 4000);
    const mulai = await mulaiGoogle();
    if (!mulai.ok) {
      tandaiPutusTertunda(false);
      showToast('⚠️ ' + (mulai.reason || pesanGoogle(mulai.code)), 'error', 7000);
    }
  }, 'Batal');
}

/** Sesudah masuk Google tertaut: paritas akunLogin (lisensi mengikuti akun). */
async function selesaiMasukGoogle(access, pesan) {
  _googleStatusCache = null;
  if (access?.requires_outlet_pick) {
    await showAkunLock();
    renderPilihOutlet(access);
    return;
  }
  hideAkunLock();
  applyRoleUI();
  try {
    const lic = await syncAkunLicense();
    if (lic?.handled && !lic.ok && lic.message) showToast('⚠️ ' + lic.message, 'error', 6000);
    window._ksr_checkLicenseGate?.();
    window._ksr_updateTrialChip?.();
    window._ksr_renderLicenseInfoCard?.();
    renderAkunCard();
  } catch (e) { console.warn('[AKUN] sinkron lisensi:', e?.message || e); }
  showToast(pesan, 'success', 6000);
}

/**
 * Tangani callback Google / sesi Google yang sudah ada, SEBELUM gerbang
 * biasa. Balik true bila keadaan sudah ditangani (masuk / gerbang+pesan),
 * false bila bukan urusan Google dan init lanjut seperti biasa.
 * Offline: tidak menyentuh apa pun — cache sesi lama tetap dipakai.
 */
async function tanganiGoogleAwal() {
  const callback = await tangkapCallbackGoogle();
  if (callback === 'error') {
    hapusTokenTaut();
    tandaiPutusTertunda(false);
    await showAkunLock();
    setAkunMsg('Masuk dengan Google gagal atau dibatalkan. Coba lagi, atau masuk dengan WhatsApp + PIN.', true);
    return true;
  }
  if (!navigator.onLine) return false;
  if (callback !== 'callback' && !(await sesiAdalahGoogle())) return false;

  const status = await statusGoogle();
  if (!status.ok) {
    // Server penautan tak terjangkau: jangan keluarkan sesi yang mungkin
    // sah. Cache ada -> init biasa; belum ada -> gerbang + sebab jujur.
    if (sudahLogin()) return false;
    await showAkunLock();
    setAkunMsg(pesanGoogle(status.code), true);
    return true;
  }

  if (status.linked) {
    hapusTokenTaut();
    simpanEmailGoogle(status.email);
    if (putusTertunda()) {
      tandaiPutusTertunda(false);
      const hasil = await putusGoogle();
      simpanEmailGoogle(null);
      await keluar();
      applyRoleUI();
      await showAkunLock();
      setAkunMsg(hasil.ok
        ? 'Tautan Google sudah diputus. Masuk pakai WhatsApp + PIN ya.'
        : pesanGoogle(hasil.code), !hasil.ok);
      return true;
    }
    await segarkanSesi();
    const access = await muatAkses();
    if (!access) {
      await showAkunLock();
      setAkunMsg('Google terhubung, tapi data akses belum termuat. Periksa koneksi lalu coba masuk lagi.', true);
      return true;
    }
    await selesaiMasukGoogle(access, '✅ Masuk dengan Google sebagai ' + (ROLE_LABEL[access.role] || access.role || 'anggota') + '.');
    return true;
  }

  // Belum tertaut: tebus token bila ini callback sesudah Hubungkan Google.
  const token = ambilTokenTaut();
  if (token) {
    hapusTokenTaut();               // sekali pakai: hapus apa pun hasilnya
    const hasil = await tautGoogle(token);
    if (hasil.ok) {
      tandaiPutusTertunda(false);
      simpanEmailGoogle(status.email || await emailSesi());
      await segarkanSesi();
      const access = await muatAkses();
      if (!access) {
        await showAkunLock();
        setAkunMsg('Google sudah terhubung, tapi data akses belum termuat. Coba masuk dengan Google lagi.', true);
        return true;
      }
      await selesaiMasukGoogle(access, '✅ Akun Google terhubung. Sekarang bisa masuk pakai Google.');
      return true;
    }
    await keluar();
    applyRoleUI();
    await showAkunLock();
    setAkunMsg(pesanGoogle(hasil.code), true);
    return true;
  }

  // Belum tertaut & tanpa bukti WA: jangan biarkan sesi Google menggantung
  // seolah sudah masuk, dan jangan buat akun terpisah / cocokkan email.
  tandaiPutusTertunda(false);
  await keluar();
  applyRoleUI();
  await showAkunLock();
  setAkunMsg('Akun Google ini belum terhubung ke Akun Kasol. Masuk atau daftar dengan WhatsApp + PIN dulu, lalu hubungkan Google dari Pengaturan > Akun.', true);
  return true;
}

// ── Kotak PIN tepat 6 digit (Masuk + Daftar) ──
function syncPinBoxes(group) {
  const boxes = [...document.querySelectorAll(`.pin-box[data-pin-group="${group}"]`)];
  const hidden = $(group);
  if (hidden) hidden.value = boxes.map((b) => b.value || '').join('');
  return hidden?.value || '';
}
function clearPinBoxes() {
  document.querySelectorAll('.pin-box').forEach((b) => { b.value = ''; });
  ['akunPin', 'akunDaftarPin', 'akunDaftarPin2'].forEach((id) => { const el = $(id); if (el) el.value = ''; });
}
let _pinBoxesBound = false;
function bindPinBoxes() {
  if (_pinBoxesBound) return; _pinBoxesBound = true;
  document.addEventListener('input', (e) => {
    const box = e.target.closest?.('.pin-box'); if (!box) return;
    const digits = String(box.value || '').replace(/\D/g, '');
    const boxes = [...document.querySelectorAll(`.pin-box[data-pin-group="${box.dataset.pinGroup}"]`)];
    const idx = Number(box.dataset.pinIndex || 0);
    if (digits.length > 1) { // paste/ketik banyak: distribusi dari kotak ini, potong di 6
      digits.slice(0, 6 - idx).split('').forEach((d, i) => { if (boxes[idx + i]) boxes[idx + i].value = d; });
      const next = boxes[Math.min(idx + digits.length, 5)]; next?.focus(); next?.select?.();
    } else {
      box.value = digits;
      if (digits && boxes[idx + 1]) boxes[idx + 1].focus();
    }
    syncPinBoxes(box.dataset.pinGroup);
  });
  document.addEventListener('keydown', (e) => {
    const box = e.target.closest?.('.pin-box'); if (!box) return;
    const boxes = [...document.querySelectorAll(`.pin-box[data-pin-group="${box.dataset.pinGroup}"]`)];
    const idx = Number(box.dataset.pinIndex || 0);
    if (e.key === 'Backspace' && !box.value && boxes[idx - 1]) { e.preventDefault(); boxes[idx - 1].focus(); boxes[idx - 1].value = ''; syncPinBoxes(box.dataset.pinGroup); }
    if (e.key === 'ArrowLeft' && boxes[idx - 1]) boxes[idx - 1].focus();
    if (e.key === 'ArrowRight' && boxes[idx + 1]) boxes[idx + 1].focus();
  });
  document.addEventListener('paste', (e) => {
    const box = e.target.closest?.('.pin-box'); if (!box) return;
    const text = (e.clipboardData?.getData('text') || '').replace(/\D/g, '');
    if (!text) return; e.preventDefault();
    box.value = text; box.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

// ── Modal login ─────────────────────────────────────────────────────────────
export async function openAkunModal() {
  const msg = $('akunMsg'); if (msg) { msg.textContent = ''; msg.style.color = ''; }
  const w = $('akunWa'); if (w) w.value = '';
  const pin = $('akunPin'); if (pin) pin.value = '';
  // v215: reset juga form daftar — buka modal selalu mulai dari tab Masuk.
  ['akunDaftarNama', 'akunDaftarWa', 'akunDaftarPin', 'akunDaftarPin2'].forEach((id) => {
    const el = $(id); if (el) el.value = '';
  });
  clearPinBoxes(); bindPinBoxes();
  akunTabUI('masuk');
  // v222: reset panel pemilih toko (multi-outlet) — buka modal selalu kembali
  // ke tab Masuk, pemilih & judulnya tidak pernah tersisa dari sesi sebelumnya.
  const fPilih = $('akunFormPilihOutlet'); if (fPilih) fPilih.hidden = true;
  const gGate = $('akunGoogleGate'); if (gGate) gGate.hidden = false;
  const gBtn = $('akunGoogleBtn'); if (gBtn) gBtn.disabled = false;
  const tabbar = document.querySelector('.akun-tabs');
  if (tabbar) tabbar.style.display = '';
  const title = $('akunModalTitle');
  if (title) title.textContent = 'Gunakan Akun Kasol';
  await openModal('akunModal');
  setTimeout(() => { try { $('akunWa')?.focus(); } catch { /* noop */ } }, 120);
}

export function closeAkunModal() { closeModal('akunModal'); }

// ── Gerbang login sebagai LAYER PERTAMA (2026-11-04, v222 no-anon) ─────────
// Modal login ditampilkan saat boot bila belum ada sesi Akun Kasol. v222:
// akses anonim DHAPUS — tidak ada "Lanjut tanpa akun" / tautan khusus. Selama
// gerbang aktif: Escape / klik backdrop / klik navbar TIDAK bisa menutupnya
// (HARD_GATE_OVERLAYS) dan tombol "Batal" disembunyikan. Satu-satunya pintu
// keluar = login/daftar sukses.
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

// ── Pemilih toko (v222: outlet = bisnis multi-perangkat) ────────────────────
// Saat satu akun punya membership aktif di >1 outlet (pegawai pindah kerja,
// multi-usaha), login WA+PIN berhasil → TAMPILKAN pemilih toko DULU (decision
// user 2026-11-09: wajib pilih toko). UI memakai panel #akunFormPilihOutlet
// di dalam modal akun; setelah pilih, akses di-refresh ber-scope outlet itu.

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
  const gGate = $('akunGoogleGate'); if (gGate) gGate.hidden = true;
  const tabbar = document.querySelector('.akun-tabs');
  if (tabbar) tabbar.style.display = 'none';
  const title = $('akunModalTitle');
  if (title) title.textContent = 'Pilih Toko';
  if (list) {
    const outlets = Array.isArray(access.outlets) ? access.outlets : [];
    list.innerHTML = outlets.length
      ? outlets.map((o) => `
        <button type="button" class="btn btn-secondary kw-full akun-outlet-item" data-action="akun-pilih-outlet" data-outlet="${escapeHtml(o.outlet_id)}">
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
    const lic = await syncAkunLicense();
    if (lic?.handled && !lic.ok && lic.message) showToast('⚠️ ' + lic.message, 'error', 6000);
    window._ksr_checkLicenseGate?.();
    window._ksr_updateTrialChip?.();
    window._ksr_renderLicenseInfoCard?.();
    renderAkunCard();
  } catch (e) { console.warn('[AKUN] sinkron lisensi:', e?.message || e); }
  showToast('✅ Masuk ke ' + (access.outlet_nama || 'toko') + ' sebagai ' + (ROLE_LABEL[access.role] || access.role || 'anggota') + '.', 'success');
}

// ── Tab Masuk / Daftar + pendaftaran in-page (v215) ─────────────────────────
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
    b.classList.toggle('is-on', on);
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

/** Daftar akun baru → sukses = langsung masuk (alur lisensi paritas akunLogin). */
export async function akunDaftar() {
  const nama = $('akunDaftarNama')?.value || '';
  const wa = $('akunDaftarWa')?.value || '';
  const pin = syncPinBoxes('akunDaftarPin');
  const pin2 = syncPinBoxes('akunDaftarPin2');
  if (!/^[0-9]{6}$/.test(pin)) { setAkunMsg('PIN harus tepat 6 digit angka.', true); return; }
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
    // v222: akun aktif di >1 toko → WAJIB pilih toko dulu (keputusan user
    // 2026-11-09). Gerbang tetap terkunci sampai pilihan tiba.
    if (login.access?.requires_outlet_pick) { renderPilihOutlet(login.access); return; }
    hideAkunLock();          // lepas gerbang (sekaligus menutup modal)
    applyRoleUI();
    // Fase B1: lisensi milik akun — tarik segera (paritas akunLogin).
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

export async function akunLogin() {
  const wa = $('akunWa')?.value || '';
  const pin = syncPinBoxes('akunPin');
  const btn = $('akunLoginBtn');
  if (btn) { btn.disabled = true; btn.textContent = 'Memproses...'; }
  try {
    const res = await masuk(wa, pin);
    if (!res.ok) { setAkunMsg(res.reason || 'Gagal masuk.', true); return; }
    setAkunMsg('Berhasil masuk.', false);
    // v222: akun dengan membership aktif di >1 toko → tampilkan pemilih toko
    // DULU sebelum gerbang dilepas (force picker, keputusan user 2026-11-09).
    if (res.access?.requires_outlet_pick) { renderPilihOutlet(res.access); return; }
    hideAkunLock();          // lepas gerbang (sekaligus menutup modal)
    applyRoleUI();
    // Fase B1: lisensi sekarang MILIK AKUN — ambil SEGERA setelah login, jangan
    // menunggu reload/boot berikutnya. Kuota perangkat ditegakkan server di sini.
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
  showConfirm('🚪', 'Keluar dari akun ini?', 'Ya, Keluar', async () => {
    await keluar();
    // Fase B1: lisensi ikut akun ⇒ saat keluar, lepas lisensi akun dan kembali
    // ke mode perangkat (tier gratis). Bukan revoke penuh — app tetap bisa
    // dipakai, gerbang login tampil sebagai layer pertama lagi.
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
  }, 'Batal');
}

// ── Modal kelola pegawai (owner-only) ───────────────────────────────────────

/** Tukar panel daftar/tambah tanpa memindah fokus (dipakai reset openStaffModal). */
function staffTabUI(tab) {
  const isTambah = tab === 'tambah';
  const pD = $('staffPanelDaftar'); if (pD) pD.hidden = isTambah;
  const pT = $('staffPanelTambah'); if (pT) pT.hidden = !isTambah;
  [['staffTabDaftar', !isTambah], ['staffTabTambah', isTambah]].forEach(([id, on]) => {
    const b = $(id); if (!b) return;
    b.classList.toggle('is-on', on);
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
    list.innerHTML = `<p class="s-desc">Gagal memuat daftar pegawai${ket}. Periksa koneksi.</p>`;
    return;
  }
  const members = Array.isArray(res.members) ? res.members : [];
  if (!members.length) { list.innerHTML = '<p class="s-desc">Belum ada pegawai.</p>'; return; }
  list.innerHTML = members.map((m) => {
    const nm = escapeHtml(m.nama || m.wa || 'Pegawai');
    const wa = escapeHtml(formatPhoneDisplay(m.wa) || m.wa || '');
    const opts = ROLES.map((r) => `<option value="${r}"${r === m.role ? ' selected' : ''}>${escapeHtml(ROLE_LABEL[r])}</option>`).join('');
    return `
      <div class="staff-row">
        <div class="staff-info">
          <div class="s-title">${nm}${m.is_self ? ' <span class="akun-badge">saya</span>' : ''}</div>
          <div class="s-desc">${wa}</div>
        </div>
        <div class="staff-actions">
          <select class="form-input staff-role" data-action="staff-ubah-role" data-member="${escapeHtml(m.member_id)}" aria-label="Peran pegawai">${opts}</select>
          <button type="button" class="btn btn-secondary btn-sm" data-action="staff-hapus" data-member="${escapeHtml(m.member_id)}">Hapus</button>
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
    // Pesan sukses pindah ke toast (pesan di #staffMsg ada di panel Tambah yang
    // baru saja disembunyikan — kalau tetap ditulis, user tak akan membacanya).
    staffTabUI('daftar');
    if (msg) msg.textContent = '';
    showToast('Pegawai ditambahkan.', 'success');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'Tambah'; }
  }
}

export function hapusStaff(memberId) {
  if (!memberId) return;
  showConfirm('🗑️', 'Hapus pegawai ini? Aksesnya ke aplikasi akan dicabut.', 'Ya, Hapus', async () => {
    const res = await hapusPegawai(memberId);
    if (!res || res.ok === false) { showToast(res?.reason || 'Gagal menghapus pegawai.', 'error'); return; }
    showToast('Pegawai dihapus.', 'success');
    await muatDaftarStaff();
  }, 'Batal');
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

// ── Inisialisasi (dipanggil dari app.js init) ───────────────────────────────

/**
 * Sesi account MATI di server (token dicabut / logout dari perangkat lain /
 * refresh token tak sah) → peran di-nolkan + gerbang login muncul lagi.
 * (Audit 2026-11-10: tanpa ini, UI tetap menampilkan peran lama "Pemilik"
 * padahal semua RPC sudah 401 — user melihat aplikasi yang "normal" tapi
 * setiap aksi ditolak.)
 */
if (typeof window !== 'undefined') {
  window.addEventListener(EVT_SESI_MATI, async () => {
    applyRoleUI();                       // peran → null (bukan peran basi)
    try { await showAkunLock(); } catch { /* abaikan */ }
    showToast('Sesi akun berakhir — silakan masuk lagi.', 'error', 5000);
  });
}

export async function initAkun() {
  bindPinBoxes();
  try {
    await muatCache();
    applyRoleUI();
    if (!akunSiap()) return;
    // Callback Google / sesi Google ditangani sebelum gerbang biasa:
    // tertaut = masuk, belum tertaut = gerbang WA+PIN + pesan jelas.
    if (await tanganiGoogleAwal()) return;
    // Cek sesi LOKAL dulu (cepat, tanpa jaringan) → putuskan gerbang lebih awal
    // supaya modal login tampil sebagai layer pertama sebelum UI berat render.
    const s = await sesi();
    const cacheAda = sudahLogin();
    // Cache TAPI Guarantean sesi: sesi Supabase bisa hilang (logout di perangkat
    // lain, storage dibersihkan, refresh token dicabut). Kalau online dan cache
    // ada tapi sesi sudah tiada → JANGAN percaya cache: gerbang wajib tampil.
    if (cacheAda && !s && navigator.onLine) {
      await keluar();
      applyRoleUI();
      await showAkunLock();
      return;
    }
    const masukSesi = cacheAda || !!s;
    // v222: akses anonim DHAPUS — belum ada sesi = gerbang login WAJIB tampil
    // (layer pertama), tak bisa ditutup maupun dilewati.
    if (!masukSesi) {
      await showAkunLock();
      return;
    }
    if (sesiKedaluwarsa()) {
      // Grace offline 7 hari (tanpa kontak server) sudah lewat → sesi dianggap
      // kedaluwarsa: keluar dari akun & minta login ulang (v222).
      await keluar();
      applyRoleUI();   // sapu ulang peran → null (jangan sisakan 'owner' basi di body)
      await showAkunLock();
      showToast('Sesi offline lebih dari 7 hari — silakan masuk kembali untuk melanjutkan.', 'error', 6000);
      return;
    }
    // v222: sesi ada tapi pilihan toko belum ada (multi-outlet, cache lama) →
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
        // tampil lagi (keputusan user 2026-11-09: wajib pilih toko).
        if (res?.requires_outlet_pick && !akunLockAktif()) {
          showAkunLock().then(() => renderPilihOutlet(res));
        }
      }).catch(() => {});
    }
  } catch (e) {
    console.warn('[AKUN] init:', e?.message || e);
  }
}