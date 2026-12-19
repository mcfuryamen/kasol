/**
 * Purchase License Module for Kaki5
 * Handles: QRIS display, upload bukti, realtime license activation
 */

import { getUnitId, getDeviceCode } from './license.js';
import { showToast, escapeHtml } from './helpers.js';
import { pullCloudProfileTo, ensureAuthSession, friendlySyncError } from './sync.js';
import { rateLimiters } from './helpers.pure.js';
import { openModal, closeModal } from './modal.js';
import { akunKlien, aksesMemori, muatAkses } from './account.js';
import {
  nilaiLisensiServer, buatPendingPembelian, pendingUntukAkun,
  hasilReferralUntuk, PENDING_PEMBELIAN_KEY, BUCKET_BUKTI_LISENSI,
  jalurBuktiLisensi, tentukanKodePembelian,
  bangunArgumenPembelianLisensi, tafsirHasilPembelianLisensi,
} from './quota.offline.js';

export { buatPendingPembelian, pendingUntukAkun };

/** Id akun login saat ini (auth user id sesi Akun Kasol), atau null. */
async function akunIdLogin() {
  try {
    const akun = akunKlien();
    if (!akun) return null;
    const { data } = await akun.auth.getSession();
    const user = data && data.session && data.session.user;
    return (user && !user.is_anonymous) ? user.id : null;
  } catch (_) { return null; }
}

function bacaPendingLokal() {
  try {
    const raw = localStorage.getItem(PENDING_PEMBELIAN_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (_) { return null; }
}

/** Pending milik akun login; pending akun lain dibersihkan, tidak ditampilkan. */
export async function pendingPembelianSaya() {
  const accountId = await akunIdLogin();
  const pending = bacaPendingLokal();
  if (!pending) return null;
  if (!pendingUntukAkun(pending, accountId)) {
    try { localStorage.removeItem(PENDING_PEMBELIAN_KEY); } catch (_) { /* abaikan */ }
    return null;
  }
  // Lisensi sudah aktif terkonfirmasi server → pending selesai.
  try {
    const { getLicense, lisensiLokalSah } = await import('./license.logic.js');
    if (lisensiLokalSah(await getLicense()).active) {
      try { localStorage.removeItem(PENDING_PEMBELIAN_KEY); } catch (_) { /* abaikan */ }
      return null;
    }
  } catch (_) { /* abaikan */ }
  return pending;
}

function simpanPendingLokal(pending) {
  try {
    localStorage.setItem(PENDING_PEMBELIAN_KEY, JSON.stringify(pending));
    return true;
  } catch (_) { return false; }
}

function bacaJsonLokal(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch (_) { return null; }
}

// Dev detection helper
function isDev() {
  return location.hostname === 'localhost' || location.hostname === '127.0.0.1' || location.hostname.startsWith('192.168.') || location.hostname.startsWith('10.') || location.hostname.endsWith('.local') || !location.hostname.includes('.');
}

const QRIS_BUCKET_URL = 'https://hhywrvedlwljawgxzpkq.supabase.co/storage/v1/object/public/qris/';
const SUPABASE_URL = window.KASIRSOLO_SUPABASE_URL;
const ANON_KEY = window.KASIRSOLO_SUPABASE_ANON_KEY;
const APP_TYPE = 'laundry';

// purchase.js tidak bergantung pada apakah sync.js sudah pernah inisialisasi
// client. Pastikan client ada (dibuat sekali), dan tolak placeholder key.
function getSupabaseClient() {
  if (!window.supabase || !SUPABASE_URL || isPlaceholderKey(ANON_KEY)) return null;
  if (!window._ksrSupabaseClient) {
    window._ksrSupabaseClient = window.supabase.createClient(SUPABASE_URL, ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true }
    });
  }
  return window._ksrSupabaseClient;
}

function isPlaceholderKey(k) {
  if (!k) return true;
  const s = String(k);
  return s.includes('***') || s.includes('...') || /^PASTE/i.test(s) || !s.includes('.');
}

/** Tutup overlay terkunci saat lisensi aktif (flow otomatis). */
function unlockGate() {
  closeModal('lockOverlay');
  import('./license.js').then(m => m.hideQuotaBanner()).catch(() => {});
}

/** Get current license status from Supabase */
export async function getCloudLicenseStatus() {
  const sb = getSupabaseClient();
  if (!SUPABASE_URL || !ANON_KEY || !sb) return null;

  // Format lisensi terbaru (Control 19 Des 2026): entitlement satu sumber
  // di `licenses`, dibaca lewat RPC `app_my_license` dengan sesi Akun Kasol.
  // Kolom lama clients.license_* di-drop fase contract — jangan dibaca lagi.
  const akun = akunKlien();
  if (!akun) return null;
  const { device_code } = await getUnitIdWithDevice();
  const { data, error } = await akun.rpc('app_my_license', {
    p_app_key: APP_TYPE,
    p_device_code: device_code,
    p_device_label: 'Laundry',
    p_outlet_id: null
  });
  if (error || !data) return null;
  if (data.ok === true) {
    // Tanggal kosong/rusak BUKAN seumur hidup: seumur hidup hanya bila
    // server eksplisit package_key 'seumur_hidup'.
    const nilai = nilaiLisensiServer({
      packageKey: data.package_key || null,
      expiresAt: data.license_expires_at || null
    });
    if (!nilai.valid) {
      return {
        license_status: 'tanggal_tidak_valid', reason: nilai.reason, source: 'account',
        message: 'Tanggal lisensi dari server kosong/rusak — lisensi belum bisa diaktifkan dan kamu tetap di kuota gratis. Hubungi admin untuk memperbaiki tanggal/paket lisensi.'
      };
    }
    return {
      license_status: 'aktif',
      license_serial: data.license_serial || '',
      license_expires_at: nilai.expiresAt,
      package_key: String(data.package_key || (nilai.lifetime ? 'seumur_hidup' : 'tahunan')).toLowerCase(),
      source: 'account'
    };
  }
  if (data.code === 'license_revoked') return { license_status: 'batal' };
  return { license_status: 'belum' };
}

/** Get unit_id and device_code */
async function getUnitIdWithDevice() {
  const unitId = await getUnitId();
  const deviceCode = await getDeviceCode();
  return { unit_id: unitId, device_code: deviceCode };
}

/** Open purchase sheet with QRIS + bank account (Step 1) */
export async function openPurchaseSheet() {
  const { unit_id, device_code } = await getUnitIdWithDevice();
  const body = document.getElementById('purchaseSheetBody');
  if (!body) return;

  // Get payment info from Supabase `settings` (qris_url + bank_info) & `products` harga
  const sb = getSupabaseClient();
  let payInfo = { qrisUrl: '', bank: '', accountNumber: '', accountName: '', priceAnnual: null, priceLifetime: null, priceBefore: null, productName: '', kodeProduk: '', isDemo: false };
  const demoPayment = {
    bank: 'Belum dikonfigurasi',
    accountNumber: '—',
    accountName: 'Atur di Control Center'
  };

  try {
    if (!sb) throw new Error('Supabase client belum siap');
    // Harga lisensi NUMERIK satu sumber di products (format Control
    // 19 Des 2026): license_price_annual / license_price_lifetime,
    // coret price_before_amount. NULL = paket tidak ditawarkan.
    // price_label TIDAK dibaca/diparsing lagi; license_packages dibuang.
    let prodRes = await sb.from('products')
      .select('app_type,kode_produk,name,license_price_annual,license_price_lifetime,price_before_amount,visible')
      .eq('app_type', APP_TYPE).eq('visible', true).limit(1).maybeSingle();
    if (prodRes.error) {
      // Kolom numerik belum ada (migrasi expand belum jalan): ambil nama/kode
      // saja, harga dianggap belum dijual — jangan parse price_label lama.
      console.warn('Harga numerik lisensi belum tersedia:', prodRes.error.message);
      prodRes = await sb.from('products')
        .select('app_type,kode_produk,name,visible')
        .eq('app_type', APP_TYPE).eq('visible', true).limit(1).maybeSingle();
    }
    const [qrisRes, bankRes] = await Promise.all([
      sb.from('settings').select('value').eq('key', 'qris_url').maybeSingle(),
      sb.from('settings').select('value').eq('key', 'bank_info').maybeSingle()
    ]);

    const parseVal = (d) => {
      if (!d) return {};
      if (typeof d.value === 'string') {
        try { return JSON.parse(d.value); } catch { return {}; }
      }
      return d.value || {};
    };

    const qrisVal = parseVal(qrisRes.data);
    const bankVal = parseVal(bankRes.data);
    payInfo = {
      qrisUrl: qrisVal.url || '',
      bank: bankVal.bank || '',
      accountNumber: bankVal.account_number || '',
      accountName: bankVal.account_name || '',
      priceAnnual: numPrice(prodRes.data?.license_price_annual),
      priceLifetime: numPrice(prodRes.data?.license_price_lifetime),
      priceBefore: numPrice(prodRes.data?.price_before_amount),
      productName: prodRes.data?.name || 'Kasir Laundry',
      kodeProduk: prodRes.data?.kode_produk || ''
    };
    if (prodRes.error) console.warn('Harga produk Kaki5 tidak tersedia:', prodRes.error.message);
    payInfo.isDemo = !payInfo.qrisUrl && !payInfo.bank && !payInfo.accountNumber && !payInfo.accountName;
  } catch (e) {
    // Audit toast 2026-09-07: gagal muat info pembayaran → sheet diam-diam
    // memakai konten DEMO — user yang mau bayar tidak tahu harus coba lagi.
    console.error('Failed to load payment info', e);
    showToast('⚠️ Gagal memuat info pembayaran — cek internet lalu buka lagi 📶', 'error', 5000);
  }

  // M6 (audit 2026-09-05): qrisUrl admin bisa arbitrary — validasi https:// prefix.
  const safeQrisUrl = (typeof payInfo.qrisUrl === 'string' && /^https:\/\//.test(payInfo.qrisUrl)) ? payInfo.qrisUrl : '';
  const hasQris = !!safeQrisUrl;
  const qrisHtml = hasQris
    ? `<img src="${safeQrisUrl}" style="width:100%;max-width:300px;border-radius:12px;margin-bottom:12px" alt="QRIS">
       <div class="kcenter kmb12">
         <a href="${safeQrisUrl}" download="qris-kasirsolo.png" class="btn btn-outline btn-sm">⤓ Unduh QRIS</a>
       </div>`
    : `<div style="text-align:center;padding:20px;border:1px dashed var(--line,var(--border));border-radius:12px;color:var(--text2)">
         <div class="kfs30 kmb8">▦</div>
         <strong>Preview QRIS demo</strong>
         <div style="font-size:12px;margin-top:4px">QRIS asli belum diatur di Control Center.</div>
       </div>`;

  // M6 (audit 2026-09-05): bank/rekening/nama admin — semua nilai dinamis di-escape.
  const bankHtml = (payInfo.bank || payInfo.accountNumber || payInfo.accountName)
    ? `
      <div style="background:var(--bg2);border-radius:12px;padding:14px;margin-bottom:16px">
        <div style="font-size:13px;color:var(--text2);margin-bottom:8px;font-weight:700">🏦 Rekening Pembayaran</div>
        <div class="kflex-between kgap8 kmb8 kfs14">
          <span class="ktext2">Bank</span><span class="kfw700">${escapeHtml(payInfo.bank || '—')}</span>
        </div>
        <div class="kflex-between kgap8 kmb8 kfs14">
          <span class="ktext2">No. Rekening</span><span style="font-size:18px;font-weight:800;font-family:monospace">${escapeHtml(payInfo.accountNumber || '—')}</span>
        </div>
        <div style="display:flex;justify-content:space-between;gap:8px;font-size:14px">
          <span class="ktext2">Atas Nama</span><span class="kfw700">${escapeHtml(payInfo.accountName || '—')}</span>
        </div>
      </div>`
    : `
      <div style="background:var(--bg2);border-radius:12px;padding:12px;margin-bottom:16px;font-size:13px;color:var(--text2)">
        💳 <strong>Mode demo:</strong> detail pembayaran belum dikonfigurasi. Jangan transfer sebelum admin mengisi QRIS dan rekening di Control Center.
      </div>`;

  const productCode = payInfo.kodeProduk || APP_TYPE.toUpperCase();
  // Paket lisensi format Control: key 'tahunan' (12 bulan) /
  // 'seumur_hidup'. Hanya paket berharga numerik yang ditawarkan;
  // dua-duanya kosong = lisensi belum dijual (tampil jujur).
  const packages = [];
  if (payInfo.priceAnnual) packages.push({ key: 'tahunan', label: 'Tahunan', desc: '12 bulan', price: payInfo.priceAnnual });
  if (payInfo.priceLifetime) packages.push({ key: 'seumur_hidup', label: 'Seumur Hidup', desc: 'sekali bayar', price: payInfo.priceLifetime });
  const belumDijual = packages.length === 0;
  // Pilihan awal: seumur hidup bila ada (pola harga existing), else tahunan.
  let selectedPackage = packages.find(x => x.key === 'seumur_hidup') || packages[0] || null;

  const packageHtml = belumDijual
    ? `<div class="buy-empty">
         <b>Lisensi belum dijual</b>
         <p>Harga lisensi Kasir Laundry belum ditetapkan. Paket gratis tetap bisa dipakai — belum perlu transfer apa pun.</p>
       </div>`
    : `<div class="buy-pack-title">Pilih paket · Kasir Solo Laundry ${escapeHtml(productCode)}</div>
        <div id="purchasePackages" class="buy-packs" role="radiogroup" aria-label="Pilih paket lisensi">
          ${packages.map(x => `
          <button type="button" role="radio" aria-checked="${selectedPackage && x.key === selectedPackage.key}" data-action="select-license-package" data-package-key="${x.key}" data-price="${x.price}"
                  class="buy-pack ${selectedPackage && x.key === selectedPackage.key ? 'is-selected' : ''}">
            <span class="buy-pack-check">✓ Dipilih</span>
            <span><span class="buy-pack-name">${x.key === 'tahunan' ? '📅' : '♾️'} ${x.label}</span><div class="buy-pack-desc">${x.key === 'tahunan' ? 'Berlaku 12 bulan, order tanpa batas kuota' : 'Sekali bayar, berlaku selamanya'}</div></span>
            <span class="buy-pack-price">
              ${x.key === 'seumur_hidup' && payInfo.priceBefore && payInfo.priceBefore > x.price ? `<s>${formatRp(payInfo.priceBefore)}</s>` : ''}
              <b>${formatRp(x.price)}</b>
              <div class="buy-pack-per">${x.key === 'tahunan' ? 'per tahun' : 'sekali bayar'}</div>
            </span>
          </button>`).join('')}
        </div>`;
  // Langkah Gratis-Beli-Proses-Aktif masuk header sticky sheet
  // (#purchaseSheetSteps di index.html) supaya tetap nempel saat isi
  // discroll; slot tidak ada → langkah tetap tampil di awal body.
  const stepsHtml = `
    <div class="buy-steps" aria-label="Tahapan lisensi: Gratis, Beli, Proses, Aktif">
      <div class="license-step is-done"><span class="license-step-dot">✓</span><span>Gratis</span></div><span class="license-step-line"></span>
      <div class="license-step is-current"><span class="license-step-dot">2</span><span>Beli</span></div><span class="license-step-line"></span>
      <div class="license-step"><span class="license-step-dot">3</span><span>Proses</span></div><span class="license-step-line"></span>
      <div class="license-step"><span class="license-step-dot">4</span><span>Aktif</span></div>
    </div>`;
  const stepsSlot = document.getElementById('purchaseSheetSteps');
  if (stepsSlot) stepsSlot.innerHTML = stepsHtml;
  // STEP 1 — info pembayaran + tombol "Kirim Bukti Pembayaran"
  const pendingSaya = await pendingPembelianSaya();
  const pendingHtml = pendingSaya ? `
    <div class="buy-now" style="margin-bottom:12px"><span aria-hidden="true">⏳</span><span><b>Pembelian sebelumnya menunggu verifikasi:</b> paket ${escapeHtml(pendingSaya.packageKey === 'seumur_hidup' ? 'Seumur Hidup' : 'Tahunan')} · ${formatRp(pendingSaya.payable || pendingSaya.finalAmount)}${pendingSaya.uniqueCode ? ' (termasuk kode unik ' + escapeHtml(String(pendingSaya.uniqueCode)) + ')' : ''}${(pendingSaya.referralCode || pendingSaya.promoCode) ? ' · kode ' + escapeHtml(pendingSaya.referralCode || pendingSaya.promoCode) : ''}. ${pendingSaya.orderId ? 'Pesanan <b>' + escapeHtml(pendingSaya.orderId) + '</b> sudah tercatat di server — tidak perlu kirim ulang, tunggu admin memverifikasi.' : 'Pembelian lama ini detailnya <b>belum tercatat di server</b> — kirim ulang buktinya supaya tercatat sebagai pesanan.'}</span></div>` : '';
  body.innerHTML = `${stepsSlot ? '' : stepsHtml}
    ${pendingHtml}
    <div class="buy-now"><span aria-hidden="true">🎁</span><span><b>Sekarang kamu di paket gratis.</b> Kuota gratis tetap jalan sampai lisensi aktif — transfer sesuai nominal paket terpilih, kirim buktinya, admin memverifikasi dan mengaktifkan lisensimu.</span></div>

    ${packageHtml}
    <!-- Form kode referral/promo/diskon universal (shared/kode-referral-form.js,
         salinan identik di js/). Validator server belum terhubung: form
         menampilkan keadaan itu apa adanya dan TIDAK memotong harga. -->
    <div data-kode-referral-form data-app="laundry" data-session-key="ksr_laundry_session" data-amount="${selectedPackage ? selectedPackage.price : ''}" data-package-key="${selectedPackage ? selectedPackage.key : ''}" class="kmb16" style="--krf-text:var(--ink);--krf-surface:var(--surface);--krf-border:var(--border);--krf-accent:var(--brand-orange-dark)"></div>
    <div class="kcenter kmb16">${qrisHtml}</div>
    ${bankHtml}

    <!-- Blok visual "Unit ID" dihapus (permintaan pemilik 2026-08-26) —
         logika unit_id TETAP jalan: dikirim ke cloud saat kirim bukti &
         dipakai polling realtime (window._ksr_purchaseUnitId). -->

    <!-- Blok "Cara Pembayaran" dipindah ke bawah info rekening (permintaan
         pemilik 2026-10-27). Urutan sheet kini: intro → harga → QRIS →
         rekening → cara pembayaran → kirim bukti. -->
    <div style="padding:12px;background:rgba(250,204,21,0.15);border-radius:8px;font-size:13px;color:var(--text2)">
      <strong>📋 Cara Pembayaran:</strong><br>
      1. Scan QRIS di atas atau transfer ke rekening yang tertera<br>
      2. Transfer sesuai nominal (<b id="purchaseNominalVal">${selectedPackage ? formatRp(selectedPackage.price) : 'belum dijual'}</b>)<br>
      3. Klik "Lampirkan Bukti Pembayaran" untuk memilih foto, lalu klik "Kirim Sekarang" untuk mengirim<br>
      4. Admin akan memverifikasi & mengaktifkan lisensi Anda<br><br>
      🏷️ Punya kode referral/promo? Isi di form di atas sebelum bayar. Diskon referral 5% untuk pembelian pertama berlaku sesudah kode terverifikasi — sebelum terverifikasi, transfer sesuai nominal yang tampil.<br>
      ℹ️ Sesudah bukti dikirim, pesananmu tercatat di server lengkap dengan paket dan kode yang dipakai. Kamu akan menerima nomor pesanan dan nominal persisnya (termasuk kode unik) — simpan untuk konfirmasi ke admin bila perlu.
    </div>

    <div id="purchaseUploadStep" class="kmt16">
      <input type="file" id="buktiInput" accept="image/png,image/jpeg,image/webp" capture="environment" style="display:none" data-action="handle-bukti-upload">
      <!-- Placeholder "📎 Lampirkan foto..." dihapus (permintaan pemilik 2026-08-26) —
           state foto kini cukup terlihat dari warna/label tombol + preview di bawah. -->
      <div id="buktiPreview" style="margin-bottom:10px;text-align:center"></div>
      <!-- Dua state (permintaan pemilik 2026-08-26): foto belum terpilih → HIJAU
           "Lampirkan Bukti Pembayaran"; foto sudah terpilih → ORANYE "Kirim Sekarang".
           Switch state dilakukan di handleBuktiUpload(). -->
      <!-- Tombol aksi utama melebar penuh; tombol tutup bulat merah di kaki
           sheet dihapus (perintah pemilik 19 Des 2026) — penutupan lewat ✕
           header sticky, klik latar, atau Escape. -->
      <button class="btn btn-green kw-full" data-action="trigger-bukti-input" ${(payInfo.isDemo || belumDijual) ? 'disabled title="Lisensi belum dijual"' : ''} id="submitPurchaseBtn">
        ${belumDijual ? 'Lisensi belum dijual' : (payInfo.isDemo ? 'Pembayaran belum siap' : '📎 Lampirkan Bukti Pembayaran')}
      </button>
    </div>
    <div class="lic-foot">
      ${device_code ? `<span>ID Perangkat: ${escapeHtml(device_code)}</span>` : ''}
      <button type="button" data-action="contact-wa" style="background:none;border:none;padding:0;font:inherit;font-weight:800;color:var(--success);cursor:pointer">💬 Bantuan via WhatsApp</button>
    </div>
  `;

  window._ksr_currentBuktiFile = null;
  window._ksr_purchaseUnitId = unit_id;
  window._ksr_purchaseDeviceCode = device_code;
  window._ksr_currentPrice = selectedPackage ? selectedPackage.price : null;
  window._ksr_purchasePackageKey = selectedPackage ? selectedPackage.key : null;
  // Sheet dirender dinamis: mount form kode referral yang baru masuk DOM
  // (script komponen dimuat sekali di index.html).
  if (window.KasolKodeReferralForm) window.KasolKodeReferralForm.init();

  // Tampilkan sheet via modal system (focus trap + a11y)
  await openModal('sheetPurchase');
}

/** Harga numerik products -> angka positif, selain itu null (belum dijual). */
function numPrice(v) {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** Format rupiah dari angka: 500000 -> "Rp500.000". */
function formatRp(n) {
  return 'Rp' + Number(n || 0).toLocaleString('id-ID');
}

/**
 * Pilih paket lisensi di sheet pembelian (data-action
 * "select-license-package", dipasang dispatcher app.js).
 * package_key format Control: 'tahunan' | 'seumur_hidup'.
 */
export function selectLicensePackage(el) {
  const key = el?.dataset?.packageKey;
  const price = numPrice(el?.dataset?.price);
  if (!key || !price) return;
  window._ksr_purchasePackageKey = key;
  window._ksr_currentPrice = price;
  document.querySelectorAll('#purchasePackages [data-package-key]').forEach(btn => {
    const aktif = btn.dataset.packageKey === key;
    btn.setAttribute('aria-checked', String(aktif));
    btn.classList.toggle('is-selected', aktif);
  });
  const nominal = document.getElementById('purchaseNominalVal');
  if (nominal) nominal.textContent = formatRp(price);
  const form = document.querySelector('[data-kode-referral-form]');
  if (form) {
    form.dataset.amount = String(price); form.dataset.packageKey = key;
    // Hasil validasi referral terikat paket+nominal lama — ganti paket
    // membatalkannya; harga kembali ke nominal paket, kode wajib dipakai ulang.
    try { localStorage.removeItem('kasol-kode-referral-hasil'); } catch (_) { /* abaikan */ }
    form.dispatchEvent(new CustomEvent('kasol-kode-referral-reset', { bubbles: true }));
  }
}

/** Pindah dari Step 1 (info) ke Step 2 (form upload bukti). */
export function purchaseShowUpload() {
  const step = document.getElementById('purchaseUploadStep');
  if (step) step.style.display = 'block';
}

/** Handle bukti upload preview */
export async function handleBuktiUpload(event) {
  const file = event.target.files[0];
  if (!file) return;

  window._ksr_currentBuktiFile = file;

  const preview = document.getElementById('buktiPreview');
  if (preview) {
    const reader = new FileReader();
    reader.onload = (e) => {
      preview.innerHTML = `<img src="${e.target.result}" alt="Preview bukti pembayaran" style="max-width:100%;max-height:200px;border-radius:8px">
                           <div style="font-size:12px;color:var(--text2);margin-top:4px">Siap dikirim</div>`;
    };
    reader.readAsDataURL(file);
  }

  // Switch state tombol (permintaan pemilik 2026-08-26):
  // HIJAU "Lampirkan Bukti Pembayaran" → ORANYE "Kirim Sekarang".
  // Aksi klik tetap lewat dispatcher data-action="trigger-bukti-input" (app.js)
  // — JANGAN pasang btn.onclick lagi (dulu klik kedua membuka file picker
  // DAN submit bersamaan).
  const btn = document.getElementById('submitPurchaseBtn');
  if (btn) {
    btn.disabled = false;
    btn.classList.remove('btn-green');
    btn.classList.add('btn-primary');
    btn.textContent = '🚀 Kirim Sekarang';
  }
}

/** Submit purchase lewat RPC app_submit_license_purchase (Control,
 * 19 Des 2026): bukti diunggah ke bucket `license-proofs` jalur
 * `<gid>/...` dengan sesi Akun Kasol, lalu RPC mencatat pesanan
 * menunggu_verifikasi — harga divalidasi server dari products,
 * balikan order_id + payable + unique_code ditampilkan ke pemilik.
 * Error spesifik per tahap: sesi, upload bukti, RPC. */
export async function submitPurchase(unitId, deviceCode) {
  if (!rateLimiters.submitPurchase('submit-purchase')) {
    showToast('Terlalu banyak percobaan kirim bukti. Tunggu sebentar.', 'error');
    return;
  }
  const file = window._ksr_currentBuktiFile;
  if (!file) {
    showToast('Pilih foto bukti transfer terlebih dahulu', 'error');
    return;
  }
  const tipeBukti = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[file.type];
  if (!tipeBukti) {
    showToast('Bukti harus gambar JPG, PNG, atau WEBP.', 'error', 6000);
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    showToast('Bukti maksimal 5 MB. Kecilkan dulu gambarnya ya.', 'error', 6000);
    return;
  }
  const packageKey = window._ksr_purchasePackageKey || null;
  // Nominal paket SEBELUM diskon: dataset form referral memegangnya;
  // window._ksr_currentPrice bisa sudah nominal akhir sesudah diskon.
  // Nominal ini hanya untuk validasi lokal + cermin pending; harga
  // resmi tetap divalidasi server dari products.
  const formEl = document.querySelector('[data-kode-referral-form]');
  const amount = Math.floor(Number(formEl && formEl.dataset.amount) || 0)
    || Math.floor(Number(window._ksr_currentPrice) || 0);

  let tahap = 'sesi';
  try {
    const sb = getSupabaseClient();
    if (!sb) throw new Error('Supabase client belum siap (cek anon key)');

    // Pembelian terikat akun login — sesi anonim/tamu tidak diterima,
    // supaya pesanan & kode tidak menempel ke akun yang salah.
    const auth = await ensureAuthSession(sb, unitId);
    if (!auth || !auth.ok || !auth.sb || auth.via !== 'akun' || !auth.userId) {
      showToast('Masuk Akun Kasol dulu ya — pembelian lisensi terikat akun yang login, bukan perangkat saja.', 'error', 6000);
      return;
    }
    const sbc = auth.sb;
    const userId = auth.userId;

    // gid = folder bukti license-proofs/<gid>/; ambil dari akses akun,
    // refresh sekali bila cache belum memuatnya.
    let gid = aksesMemori() && aksesMemori().gid;
    if (!gid) {
      const akses = await muatAkses();
      gid = (akses && akses.gid) || (aksesMemori() && aksesMemori().gid);
    }
    if (!gid) {
      showToast('Sesi Akun Kasol belum terbaca lengkap (identitas akun kosong) — keluar lalu masuk lagi, kemudian kirim ulang buktinya.', 'error', 8000);
      return;
    }

    // Validasi paket/nominal/akun SEBELUM upload supaya bukti tidak
    // terunggah yatim untuk pembelian yang pasti ditolak lokal.
    const cekAwal = buatPendingPembelian({ accountId: userId, unitId, deviceCode, packageKey, amount });
    if (!cekAwal.ok) { showToast(cekAwal.message, 'error', 6000); return; }

    // Kode referral/promo: hasil validasi terikat akun+paket+nominal
    // membawa jenisnya; kode akun lain dibuang.
    const hasilReferral = bacaJsonLokal('kasol-kode-referral-hasil');
    const kodeTersimpan = bacaJsonLokal('kasol-kode-referral');
    const kode = tentukanKodePembelian({
      accountId: userId, packageKey, amount,
      referralHasil: hasilReferralUntuk(hasilReferral, { accountId: userId, packageKey, amount }) ? hasilReferral : null,
      referralCode: (kodeTersimpan && typeof kodeTersimpan === 'object') ? kodeTersimpan.code : '',
      referralCodeAccountId: (kodeTersimpan && typeof kodeTersimpan === 'object') ? kodeTersimpan.accountId : null,
    });

    tahap = 'upload bukti';
    showToast('⏳ Mengupload bukti...', 'info', 2000);
    const rnd = Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(36)).join('').slice(0, 8);
    const jalurBukti = jalurBuktiLisensi(gid, `bukti-${Date.now()}-${rnd}.${tipeBukti}`);
    if (!jalurBukti) {
      showToast('Identitas akun tidak valid untuk folder bukti — keluar lalu masuk lagi, kemudian kirim ulang.', 'error', 8000);
      return;
    }
    const { error: uploadError } = await sbc.storage
      .from(BUCKET_BUKTI_LISENSI)
      .upload(jalurBukti, file, { contentType: file.type, upsert: false });
    if (uploadError) {
      showToast('Bukti gagal diunggah: ' + friendlySyncError(uploadError) + ' — periksa internet lalu kirim lagi, pesanan belum tercatat.', 'error', 8000);
      return;
    }

    tahap = 'kirim pesanan';
    const bangun = bangunArgumenPembelianLisensi({
      packageKey, buktiUrl: jalurBukti,
      referralCode: kode.referralCode, promoCode: kode.promoCode,
    });
    if (!bangun.ok) { showToast(bangun.message, 'error', 6000); return; }
    const { data, error: rpcError } = await sbc.rpc('app_submit_license_purchase', bangun.args);
    if (rpcError) {
      showToast('Bukti sudah terunggah, tapi pesanan gagal tercatat di server: ' + friendlySyncError(rpcError) + ' — kirim lagi sebentar lagi atau hubungi admin.', 'error', 9000);
      return;
    }
    const hasil = tafsirHasilPembelianLisensi(data);
    if (!hasil.ok) {
      showToast('Pesanan belum tercatat: ' + hasil.message, 'error', 9000);
      return;
    }

    // Cermin lokal hasil server (order_id/payable/unique_code) untuk
    // kartu menunggu verifikasi; sumber kebenaran tetap server.
    const buat = buatPendingPembelian({
      accountId: userId, unitId, deviceCode, packageKey, amount,
      buktiUrl: jalurBukti,
      referralHasil: kode.validated && kode.referralCode ? hasilReferral : null,
      referralCode: kode.referralCode,
      referralCodeAccountId: kode.referralCode ? userId : null,
      promoCode: kode.promoCode,
      orderId: hasil.orderId, payable: hasil.payable,
      uniqueCode: hasil.uniqueCode, status: hasil.status,
      buktiDanStatusTerkirim: true, paketNominalReferralTerkirim: true,
    });
    if (buat.ok) simpanPendingLokal(buat.pending);
    // Kode sudah tercatat di pesanan server — jangan bisa dipakai ulang
    // untuk pembelian berikutnya tanpa validasi server baru.
    try {
      localStorage.removeItem('kasol-kode-referral');
      localStorage.removeItem('kasol-kode-referral-hasil');
    } catch (_) { /* abaikan */ }
    showToast(
      '✅ Pesanan tercatat, menunggu verifikasi admin. Nomor pesanan ' + hasil.orderId
      + (hasil.payable ? ' · nominal ' + formatRp(hasil.payable) : '')
      + (hasil.uniqueCode ? ' (termasuk kode unik ' + hasil.uniqueCode + ')' : '')
      + '. Lisensi aktif otomatis sesudah admin memverifikasi.',
      'success', 10000);
    closeModal('sheetPurchase');
    try {
      const { renderLicenseStatusArea } = await import('./license.ui.js');
      await renderLicenseStatusArea('licenseInfoCard', 'licenseKeyInputSettings');
      await renderLicenseStatusArea('lockLicenseStatusArea', 'lockLicenseInput');
    } catch (e) { /* UI sudah ditutup — aman */ }
    window._ksr_pollLicenseStatus(unitId);
  } catch (e) {
    console.error('Submit purchase error tahap ' + tahap + ':', e);
    showToast('Gagal di tahap ' + tahap + ': ' + friendlySyncError(e) + ' — pesanan belum tercatat, coba lagi ya.', 'error', 8000);
  }
}

/** Poll license status until activated.
 * T16 (audit 2026-08-17/M6): memulai poll baru membatalkan rantai lama —
 * submit berulang tidak lagi menumpuk beberapa timer paralel (request &
 * toast ganda). */
let _pollTimer = null;

export async function pollLicenseStatus(unitId) {
  let attempts = 0;
  const maxAttempts = 60; // 30 menit (30 dtk × 60) — aksi verifikasi admin bisa lama
  if (_pollTimer) { clearTimeout(_pollTimer); _pollTimer = null; }

  const check = async () => {
    const status = await getCloudLicenseStatus();
    if (status?.license_status === 'tanggal_tidak_valid' && !pollLicenseStatus._tglWarned) {
      pollLicenseStatus._tglWarned = true;
      showToast('⚠️ ' + status.message, 'warning', 8000);
    }
    if (status?.license_status === 'aktif') {
      // License activated!
      _pollTimer = null;
      showToast('🎉 Lisensi berhasil diaktifkan!', 'success', 3000);
      closeModal('sheetPurchase');
      unlockGate();
      // Persist lisensi cloud → lokal dulu, supaya chip & gate (yang membaca
      // data lokal IndexedDB) langsung ikut aktif — bukan cuma kartu status
      // yang membaca cloud. Dulu chip tetap "TRIAL" sampai reload.
      try {
        const { persistCloudLicense } = await import('./license.logic.js');
        const persisted = await persistCloudLicense(status);
        if (!persisted.valid) showToast('⚠️ ' + (persisted.message || 'Lisensi belum bisa diaktifkan — kamu tetap di kuota gratis.'), 'warning', 7000);
      } catch (e) {
        // Audit toast 2026-09-07: toast sukses sudah tampil tapi chip tetap
        // "TRIAL" tanpa kabar tambahan.
        console.warn('Persist lisensi lokal gagal:', e);
        showToast('⚠️ Chip status belum terbarui — muat ulang aplikasi untuk aktif penuh', 'warning', 6000);
      }
      // Reload license info
      if (window._ksr_updateTrialChip) window._ksr_updateTrialChip();
      if (window._ksr_checkLicenseGate) window._ksr_checkLicenseGate();
      return true;
    }

    attempts++;
    if (attempts >= maxAttempts) {
      _pollTimer = null;
      showToast('⏳ Verifikasi masih berlangsung. Kami akan mengaktifkan lisensi Anda segera.', 'info', 5000);
      return false;
    }

    // Poll again in 30 seconds
    _pollTimer = setTimeout(check, 30000);
  };

  check();
}

/** Subscribe to realtime license updates */
export function subscribeToLicenseUpdates(unitId) {
  const sb = getSupabaseClient();
  if (!SUPABASE_URL || !ANON_KEY || !sb) return;

  const channel = sb.channel(`license:${unitId}`);

  channel.on('postgres_changes',
    { event: 'UPDATE', schema: 'public', table: 'clients', filter: `unit_id=eq.${unitId}` },
    async (payload) => {
      // Ada sesi akun → app_my_license satu-satunya sumber kebenaran;
      // event baris clients lama tidak boleh menghidupkan/mengunci lisensi.
      if (await akunIdLogin()) return;
      const statusBaru = String(payload.new.license_status || payload.new.status || '').toLowerCase();
      if (statusBaru === 'aktif') {
        console.log('License activated via realtime!', payload.new);
        showToast('🎉 Lisensi berhasil diaktifkan!', 'success', 3000);
        unlockGate();
        // C2: pull profil cloud → lokal saat lisensi aktif (device baru / install ulang)
        pullCloudProfileTo(payload.new).catch(e => console.warn('[C2] realtime pull profil gagal:', e));
        // Refresh UI agar profil yang baru di-pull langsung tampil
        (async () => {
          try {
            const { loadSettings } = await import('./settings.js');
            if (typeof loadSettings === 'function') await loadSettings();
          } catch (_) { /* abaikan */ }
        })();
        // Update local license: persist cloud → lokal dulu (chip & gate membaca
        // data lokal — tanpa ini chip tetap "TRIAL" walau server sudah aktif).
        (async () => {
          try {
            const { persistCloudLicense } = await import('./license.logic.js');
            const persisted = await persistCloudLicense(payload.new);
            if (!persisted.valid) showToast('⚠️ ' + (persisted.message || 'Lisensi belum bisa diaktifkan — kamu tetap di kuota gratis.'), 'warning', 7000);
          } catch (e) {
            console.warn('Persist lisensi lokal gagal:', e);
            showToast('⚠️ Chip status belum terbarui — muat ulang aplikasi untuk aktif penuh', 'warning', 6000);
          }
          if (window._ksr_updateTrialChip) window._ksr_updateTrialChip();
          if (window._ksr_checkLicenseGate) window._ksr_checkLicenseGate();
          if (window._ksr_renderLicenseInfoCard) window._ksr_renderLicenseInfoCard();
        })();
      } else if (statusBaru === 'batal' || statusBaru === 'nonaktif') {
        // Realtime revoke jalur perangkat: turun ke kuota gratis.
        console.warn('License revoked via realtime!', payload.new);
        if (window._ksr_enforceRevoked) window._ksr_enforceRevoked();
        else if (window._ksr_checkLicenseGate) window._ksr_checkLicenseGate();
      }
    }
  );

  channel.subscribe((status) => {
    // Audit toast 2026-09-07: error channel dulu diam total — janji "aktif
    // otomatis" bisa mati tanpa kabar (polling 30 dtk masih menolong).
    if (status === 'CHANNEL_ERROR' && !subscribeToLicenseUpdates._errWarned) {
      subscribeToLicenseUpdates._errWarned = true;
      showToast('📡 Koneksi pemantau lisensi terputus — status tetap dicek otomatis ⏳', 'warning', 5000);
    }
  });
  console.log('Subscribed to license updates for', unitId);
}