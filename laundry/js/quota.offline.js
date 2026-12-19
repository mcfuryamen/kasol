/**
 * Jatah Offline — kaki5/js/quota.offline.js
 * =============================================================================
 * Tambal anti-kebocoran tier gratis utk device yang TIDAK pernah menyentuh
 * internet (skenario "install PWA lalu offline selamanya", <1% user).
 *
 * Telkabelan: lisensi berbayar 100% offline (HMAC local) — pembeli yang
 * menghilang dari internet = pelanggan sempurna, TIDAK kuwajibankan di sini.
 * Yang dikuwajib: user tier gratis yang offline terlalu lama. Payment butuh
 * internet juga, jadi barıkan bentkan tidak kehilangan omzet nyata.
 *
 * Aturan (bounded, jujur): kalau device offline ≥ 30 JAHARI DAN
 * (transaksi kumulatif ≥ 300 ATAU usia instal ≥ 3 bulan kalender) → transaksi
 * dikunci sampai check-in online SATU kali (syncLicenseStatus sukses set
 * lastOnlineAt → budget ter-barsen otomatis).
 *
 * Segel HMAC (speed bump, bukan tembok): meta disimpan + firma
 * hmacSignature(deviceCode|payload) — edit angka mentah = segel pecah → meta
 * dibaca sbg "tampered" → perilaku konservatif (blok+online check-in).
 *
 * Modul 100% PURE (nol import) — storage (getSetting/setSetting) & hmac
 * diinjecte dari pemanggil; bisa kuuji langsung dari node.
 * =============================================================================
 */

export const OFFLINE_DAYS_LIMIT = 30;   // hari offline tanpa check-in
export const OFFLINE_TRX_LIMIT = 300;   // transaksi kumulatif seumur instal
export const OFFLINE_MONTH_LIMIT = 3;   // usia instal (bulan kalender)
const MS_DAY = 86_400_000;
const MS_MONTH = 2_629_800_000;         // 30,44 hari

export const QUOTA_META_KEY = 'quotaMeta';

/** Meta baku utk instal baru — installedAt = dia lahir (munonic, monotonic) */
export function quotaMetaFresh(nowMs) {
  return { installedAt: nowMs, lifetimeTx: 0, lastOnlineAt: 0, _s: '' };
}

/** Firma meta: hmac(deviceCode|payload) — payload = meta TANPA _s */
export async function quotaMetaSeal(hmac, deviceCode, meta) {
  const payload = JSON.stringify({ installedAt: meta.installedAt, lifetimeTx: meta.lifetimeTx, lastOnlineAt: meta.lastOnlineAt });
  return await hmac(`${deviceCode}|${payload}`);
}

/**
 * Baca + diverifikasi meta. Kembalikan { meta, tampered }.
 *  - meta null → belum pernah inisialisasi (instal baru / storage kosong).
 *  - tampered true → segel pecah (edit/hek) — pemanggil harus blok konservatif.
 */
export async function quotaMetaRead(getSetting, hmac, deviceCode, nowMs) {
  let raw = null;
  try {
    raw = await getSetting(QUOTA_META_KEY, null);
  } catch (_) {
    // Error baca kuota = fail-closed, BUKAN instal baru (reset jatah).
    return { meta: null, tampered: true, error: true };
  }
  if (raw === null || raw === undefined || raw === '') return { meta: null, tampered: false };
  let meta = null;
  try { meta = (typeof raw === 'string') ? JSON.parse(raw) : raw; } catch (_) { meta = null; }
  // Meta ADA tapi rusak/tidak lengkap = tampered — jangan diinisialisasi
  // ulang jadi jatah segar.
  if (!meta || typeof meta !== 'object'
      || !Number.isFinite(Number(meta.installedAt)) || Number(meta.installedAt) <= 0
      || !Number.isFinite(Number(meta.lifetimeTx)) || Number(meta.lifetimeTx) < 0
      || !Number.isFinite(Number(meta.lastOnlineAt)) || Number(meta.lastOnlineAt) < 0) {
    return { meta: (meta && typeof meta === 'object') ? meta : null, tampered: true };
  }
  try {
    const expect = await quotaMetaSeal(hmac, deviceCode, meta);
    const ok = typeof meta._s === 'string' && meta._s.length && meta._s === expect;
    if (!ok) return { meta, tampered: true };
  } catch (_) {
    // Segel tidak bisa diverifikasi = fail-closed untuk order baru
    // (data lama tetap bisa dibuka; order menunggu cek kuota berhasil).
    return { meta, tampered: true, error: true };
  }
  return { meta, tampered: false };
}

/** Simpan meta dgn segel segar (overwrite) */
export async function quotaMetaWrite(setSetting, hmac, deviceCode, meta) {
  try {
    meta._s = await quotaMetaSeal(hmac, deviceCode, meta);
    await setSetting(QUOTA_META_KEY, JSON.stringify(meta));
    return true;
  } catch (_) { return false; }
}

/**
 * Inisialisace idempoten: meta belum ada → instal baru (installedAt=nowMs).
 * Meta tampered → inisialisasi ulang JANGAN — pemanggil harus memperlakukan konservatif.
 * Bila meta tampered, kembalikan ese meta (flag tampered) biar budget blok.
 */
export async function quotaEnsure(getSetting, setSetting, hmac, deviceCode, nowMs) {
  const { meta, tampered, error } = await quotaMetaRead(getSetting, hmac, deviceCode, nowMs);
  if (meta == null && !tampered) {
    const segar = quotaMetaFresh(nowMs);
    const tersimpan = await quotaMetaWrite(setSetting, hmac, deviceCode, segar);
    // Gagal simpan = boot berikutnya lahir jatah segar lagi → laporkan
    // supaya pemanggil fail-closed untuk order baru.
    return { meta: segar, tampered: false, persistFailed: !tersimpan };
  }
  return { meta, tampered, error: !!error };
}

/** +1 transaksi kumulatif (dipanggil dari incrementTxCount saat quota dicatat) */
export async function quotaTickTx(getSetting, setSetting, hmac, deviceCode, nowMs) {
  const { meta, tampered } = await quotaEnsure(getSetting, setSetting, hmac, deviceCode, nowMs);
  if (meta == null) return { meta: null, tampered };
  // Meta tampered TIDAK disegel ulang — menyegel angka hasil edit =
  // mencuci tamper jadi sah.
  if (tampered) return { meta, tampered: true };
  meta.lifetimeTx = Math.max(0, Number(meta.lifetimeTx) || 0) + 1;
  const tersimpan = await quotaMetaWrite(setSetting, hmac, deviceCode, meta);
  return { meta, tampered: false, persistFailed: !tersimpan };
}

/** -1 transaksi kumulatif (order batal yang pernah bump). */
export async function quotaUntickTx(getSetting, setSetting, hmac, deviceCode, nowMs) {
  const { meta, tampered } = await quotaEnsure(getSetting, setSetting, hmac, deviceCode, nowMs);
  if (meta == null) return { meta: null, tampered };
  if (tampered) return { meta, tampered: true };
  meta.lifetimeTx = Math.max(0, (Number(meta.lifetimeTx) || 0) - 1);
  const tersimpan = await quotaMetaWrite(setSetting, hmac, deviceCode, meta);
  return { meta, tampered: false, persistFailed: !tersimpan };
}

/** Device menyentuh internet sukses (syncLicenseStatus roundtrip OK) */
export async function quotaMarkOnline(getSetting, setSetting, hmac, deviceCode, nowMs) {
  const { meta, tampered } = await quotaEnsure(getSetting, setSetting, hmac, deviceCode, nowMs);
  if (meta == null || tampered) return; // tamper tidak dicuci oleh check-in
  meta.lastOnlineAt = Math.max(Number(meta.lastOnlineAt) || 0, nowMs); // monotonic
  await quotaMetaWrite(setSetting, hmac, deviceCode, meta);
}

/** Pura perhitungan budget — testable tanpa storage:
 *  block = offline ≥ 30 hari DAN (lifetimeTx ≥ 300 ATAU usia ≥ 3 bulan). */
export function quotaBudgetStatus(meta, nowMs) {
  // Meta hilang/rusak saat budget dicek = fail-closed (bukan jatah segar).
  if (meta == null || !Number.isFinite(Number(meta.installedAt)) || Number(meta.installedAt) <= 0) {
    return { block: true, offlineDays: 0, lifetimeTx: 0, ageMonths: 0, reason: 'quota_meta_rusak' };
  }
  const lastSeen = Number(meta.lastOnlineAt) || Number(meta.installedAt) || 0;
  const offlineDays = Math.max(0, Math.floor((nowMs - lastSeen) / MS_DAY));
  const ageMonths = Math.max(0, Math.floor((nowMs - Number(meta.installedAt)) / MS_MONTH));
  const lifetimeTx = Number(meta.lifetimeTx) || 0;
  const lamaOffline = offlineDays >= OFFLINE_DAYS_LIMIT;
  const jatahHabis = lifetimeTx >= OFFLINE_TRX_LIMIT || ageMonths >= OFFLINE_MONTH_LIMIT;
  const block = lamaOffline && jatahHabis;
  return { block, reason: block ? 'offline_budget' : '', offlineDays, lifetimeTx, ageMonths };
}
/* ============================================================================
 * LOGIKA MURNI LISENSI & PENDING PEMBELIAN (audit 2026-12-19)
 * Ditaruh di modul pure ini supaya bisa diuji harness Node tanpa DOM/DB.
 * Prinsip:
 *  - Serial dari klien BUKAN bukti lisensi (salt HMAC ada di bundle,
 *    tanda tangan cuma 6 char) — hanya server (app_my_license / baris
 *    clients yang dibaca dari server) yang bisa mengaktifkan.
 *  - Tanggal kosong/rusak BUKAN seumur hidup. Seumur hidup hanya bila
 *    server eksplisit mengirim package_key 'seumur_hidup'.
 *  - Penghitung kuota bulan berjalan TIDAK reset oleh siklus lisensi
 *    (aktif -> gratis -> aktif -> gratis dalam bulan sama).
 * ========================================================================== */

/** Parse waktu lisensi -> ms epoch, atau null bila kosong/rusak. */
export function parseWaktuLisensi(v) {
  if (v === null || v === undefined || v === '') return null;
  const t = (typeof v === 'number') ? v : new Date(v).getTime();
  return (Number.isFinite(t) && t > 0) ? t : null;
}

/**
 * Nilai lisensi DARI SERVER (app_my_license / baris clients).
 * @returns {{valid:boolean, lifetime:boolean, expiresAt:string|null, reason:string}}
 *  reason: 'seumur_hidup' | 'berjangka' | 'tanggal_kosong' |
 *          'tanggal_rusak' | 'kedaluwarsa' | 'paket_tidak_konsisten'
 */
export function nilaiLisensiServer({ packageKey = null, expiresAt = null, nowMs = Date.now() } = {}) {
  const pkg = String(packageKey || '').trim().toLowerCase();
  const adaTanggal = !(expiresAt === null || expiresAt === undefined || expiresAt === '');
  const expMs = parseWaktuLisensi(expiresAt);
  if (pkg === 'seumur_hidup') {
    // Eksplisit seumur hidup dari server. Tanggal yang ikut terkirim tapi
    // rusak/lewat = data tidak konsisten — jangan tebak jadi seumur hidup.
    if (adaTanggal && expMs === null) return { valid: false, lifetime: false, expiresAt: null, reason: 'tanggal_rusak' };
    if (expMs !== null && expMs <= nowMs) return { valid: false, lifetime: false, expiresAt: new Date(expMs).toISOString(), reason: 'paket_tidak_konsisten' };
    return { valid: true, lifetime: true, expiresAt: expMs ? new Date(expMs).toISOString() : null, reason: 'seumur_hidup' };
  }
  if (!adaTanggal) return { valid: false, lifetime: false, expiresAt: null, reason: 'tanggal_kosong' };
  if (expMs === null) return { valid: false, lifetime: false, expiresAt: null, reason: 'tanggal_rusak' };
  if (expMs <= nowMs) return { valid: false, lifetime: false, expiresAt: new Date(expMs).toISOString(), reason: 'kedaluwarsa' };
  return { valid: true, lifetime: false, expiresAt: new Date(expMs).toISOString(), reason: 'berjangka' };
}

/**
 * Apakah record lisensi lokal boleh dianggap AKTIF.
 * Syarat: status active + pernah dikonfirmasi server (serverConfirmedAt
 * valid / source account|cloud-clients) + (lifetime eksplisit ATAU
 * expiresAt valid di masa depan). Record lama hasil serial klien /
 * migrasi inline / expCode '99' tanpa konfirmasi server = TIDAK sah,
 * turun ke kuota gratis (bukan seumur hidup).
 */
export function lisensiLokalSah(lic, nowMs = Date.now()) {
  if (!lic || lic.status !== 'active') return { active: false, reason: 'bukan_aktif' };
  const terkonfirmasi = parseWaktuLisensi(lic.serverConfirmedAt) !== null
    || lic.source === 'account' || lic.source === 'cloud-clients';
  if (!terkonfirmasi) return { active: false, reason: 'belum_dikonfirmasi_server' };
  if (lic.lifetime === true) {
    const expMs = parseWaktuLisensi(lic.expiresAt);
    if (lic.expiresAt && expMs === null) return { active: false, reason: 'tanggal_rusak' };
    if (expMs !== null && expMs <= nowMs) return { active: false, reason: 'kedaluwarsa' };
    return { active: true, reason: 'seumur_hidup' };
  }
  const expMs = parseWaktuLisensi(lic.expiresAt);
  if (!lic.expiresAt) return { active: false, reason: 'tanggal_kosong' };
  if (expMs === null) return { active: false, reason: 'tanggal_rusak' };
  if (expMs <= nowMs) return { active: false, reason: 'kedaluwarsa' };
  return { active: true, reason: 'berjangka' };
}

/**
 * Serial yang diketik/ditempa klien tidak pernah cukup sebagai bukti —
 * format & HMAC-nya bisa dibuat siapa pun dari bundle. Aktivasi hanya
 * lewat konfirmasi server (app_my_license / baris clients dari server).
 */
export function serialKlienBukanBukti(rawSerial) {
  const clean = String(rawSerial || '').trim().toUpperCase().replace(/\s+/g, '');
  const formatValid = /^KSL-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{2}-[A-Z0-9]{6}$/.test(clean);
  return {
    valid: false,
    formatValid,
    reason: 'perlu_konfirmasi_server',
    message: 'Serial saja tidak bisa mengaktifkan lisensi di aplikasi ini. Lisensi aktif otomatis setelah pembayaran terverifikasi server — selama belum terkonfirmasi, kamu tetap di kuota gratis.'
  };
}

/** Penghitung kuota yang dipertahankan lintas siklus lisensi. */
export function penghitungKuotaBulan(lic, month) {
  const sama = !!lic && lic.txMonth === month;
  return {
    txMonth: month,
    txUsed: sama ? Math.max(0, Math.floor(Number(lic.txUsed) || 0)) : 0,
    txAdjust: Math.floor(Number(lic && lic.txAdjust) || 0)
  };
}

/** +1 transaksi: dicatat di SEMUA status (aktif pun), supaya turun ke
 *  gratis di bulan yang sama tidak mengembalikan kuota yang sudah terpakai. */
export function tambahPenghitungKuota(lic, month) {
  const c = penghitungKuotaBulan(lic, month);
  return { ...c, txUsed: c.txUsed + 1 };
}

/** -1 transaksi (order batal): hanya bulan berjalan, tidak di bawah 0. */
export function kurangiPenghitungKuota(lic, month) {
  const c = penghitungKuotaBulan(lic, month);
  return { ...c, txUsed: Math.max(0, c.txUsed - 1) };
}

/** Turun ke tier gratis TANPA mereset penghitung bulan berjalan. */
export function turunKeGratis(lic, { month, reason = '', atISO = null, deviceCode = null, txAdjust = null } = {}) {
  const c = penghitungKuotaBulan(lic, month);
  return {
    status: 'trial',
    txMonth: c.txMonth,
    txUsed: c.txUsed,
    txAdjust: (txAdjust === null || txAdjust === undefined) ? c.txAdjust : Math.floor(Number(txAdjust) || 0),
    deviceCode: deviceCode || (lic && lic.deviceCode) || '',
    serial: (lic && lic.serial) || '',
    downgradedFrom: (lic && lic.status) || 'none',
    downgradedAt: atISO || new Date().toISOString(),
    downgradedReason: reason || 'turun_ke_gratis'
  };
}

/** Status efektif baris clients: penulis pending memakai `status`,
 *  pembaca lama memakai `license_status` — samakan di satu tempat. */
export function statusLisensiCloud(row) {
  if (!row || typeof row !== 'object') return '';
  const a = String(row.license_status || '').trim().toLowerCase();
  const b = String(row.status || '').trim().toLowerCase();
  if (a === 'menunggu_verifikasi' || b === 'menunggu_verifikasi') return 'menunggu_verifikasi';
  return a || b;
}

export const PENDING_PEMBELIAN_KEY = 'kasol-laundry-pending-pembelian-v1';
export const PAKET_LISENSI_VALID = ['tahunan', 'seumur_hidup'];

/**
 * Pending pembelian terstruktur, terikat akun login. Sejak RPC
 * `app_submit_license_purchase` terpasang (Control, 19 Des 2026),
 * paket/nominal/kode terkirim utuh ke server dan pending lokal hanya
 * cermin hasil server (order_id/payable/unique_code). Pending lama
 * tanpa orderId = pembelian jalur lama yang detailnya memang belum
 * terkirim — ditampilkan apa adanya.
 * Referral hanya ikut bila hasil validasinya terikat akun+paket+nominal
 * yang sama; selain itu kode dibuang dari pending (bukan ditempel).
 */
export function buatPendingPembelian(input = {}) {
  const accountId = String(input.accountId || '').trim();
  const packageKey = String(input.packageKey || '').trim().toLowerCase();
  const amount = Math.floor(Number(input.amount) || 0);
  if (!accountId) return { ok: false, reason: 'akun_belum_login', message: 'Masuk Akun Kasol dulu — pembelian lisensi terikat akun yang login.' };
  if (!PAKET_LISENSI_VALID.includes(packageKey)) return { ok: false, reason: 'paket_tidak_valid', message: 'Paket lisensi belum dipilih atau tidak dikenal. Pilih paket dulu ya.' };
  if (!(amount > 0)) return { ok: false, reason: 'nominal_tidak_valid', message: 'Nominal paket belum tersedia. Muat ulang sheet pembelian lalu coba lagi.' };

  const hasil = input.referralHasil || null;
  const hasilCocok = !!hasil
    && String(hasil.accountId || '') === accountId
    && String(hasil.packageKey || '').toLowerCase() === packageKey
    && Math.floor(Number(hasil.amount) || 0) === amount
    && Math.floor(Number(hasil.total) || 0) > 0
    && Math.floor(Number(hasil.total) || 0) <= amount;
  const kodeMentah = String(input.referralCode || (hasilCocok ? hasil.code : '') || '').trim().toUpperCase();
  const kodeTerikat = !!input.referralCodeAccountId && String(input.referralCodeAccountId) === accountId;
  const referralCode = hasilCocok ? String(hasil.code || kodeMentah).trim().toUpperCase()
    : (kodeMentah && kodeTerikat ? kodeMentah : '');
  const discountAmount = hasilCocok ? Math.max(0, Math.floor(Number(hasil.discount) || 0)) : 0;
  const finalAmount = hasilCocok ? Math.floor(Number(hasil.total)) : amount;

  return {
    ok: true,
    pending: {
      version: 1,
      appType: 'laundry',
      accountId,
      unitId: String(input.unitId || ''),
      deviceCode: String(input.deviceCode || ''),
      packageKey,
      amount,
      finalAmount,
      referralCode,
      promoCode: String(input.promoCode || '').trim().toUpperCase(),
      referralValidated: hasilCocok,
      discountAmount,
      buktiUrl: String(input.buktiUrl || ''),
      orderId: String(input.orderId || ''),
      payable: Math.floor(Number(input.payable) || 0) || null,
      uniqueCode: (input.uniqueCode === null || input.uniqueCode === undefined || input.uniqueCode === '')
        ? null : Math.floor(Number(input.uniqueCode) || 0),
      status: String(input.status || 'menunggu_verifikasi'),
      serverTerkirim: {
        buktiDanStatus: input.buktiDanStatusTerkirim === true,
        paketNominalReferral: input.paketNominalReferralTerkirim === true
      },
      dibuatPada: input.dibuatPada || new Date().toISOString()
    }
  };
}

/** Pending hanya boleh ditampilkan/dipakai untuk akun pemiliknya. */
export function pendingUntukAkun(pending, accountId) {
  return !!pending && typeof pending === 'object'
    && !!accountId && String(pending.accountId || '') === String(accountId)
    && PAKET_LISENSI_VALID.includes(String(pending.packageKey || '').toLowerCase())
    && Math.floor(Number(pending.amount) || 0) > 0;
}

/** Hasil validasi referral hanya berlaku untuk akun+paket+nominal sama. */
export function hasilReferralUntuk(hasil, { accountId, packageKey, amount } = {}) {
  return !!hasil && typeof hasil === 'object'
    && !!accountId && String(hasil.accountId || '') === String(accountId)
    && String(hasil.packageKey || '').toLowerCase() === String(packageKey || '').toLowerCase()
    && Math.floor(Number(hasil.amount) || 0) === Math.floor(Number(amount) || 0)
    && Math.floor(Number(hasil.total) || 0) > 0;
}

/* ---- Kontrak RPC pembelian lisensi (Control, 19 Des 2026) ----
 * app_submit_license_purchase(p_app_type, p_package_key, p_bukti_url,
 * p_referral_code, p_promo_code) — harga divalidasi server dari
 * products, status menunggu_verifikasi, balikan order_id + payable +
 * unique_code. Bukti di bucket `license-proofs`, jalur `<gid>/...`,
 * p_bukti_url = jalur di dalam bucket (pola Mitra account_submit_
 * license_proof). Fungsi murni di bawah supaya bisa diuji harness
 * tanpa jaringan/produksi. */
export const BUCKET_BUKTI_LISENSI = 'license-proofs';

/** Jalur bukti di bucket license-proofs: `<gid>/<namaFile>`, atau null
 *  bila gid/nama file tidak aman (karakter jalur liar ditolak). */
export function jalurBuktiLisensi(gid, namaFile) {
  const g = String(gid || '').trim();
  const f = String(namaFile || '').trim();
  if (!/^[A-Za-z0-9][A-Za-z0-9-]*$/.test(g)) return null;
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*\.(jpe?g|png|webp)$/i.test(f)) return null;
  return g + '/' + f;
}

/** Pisahkan kode referral vs promo untuk RPC. Hasil validasi yang
 *  cocok akun+paket+nominal membawa `kind` server ('promo' -> promo,
 *  selain itu referral). Kode tersimpan terikat akun tapi belum
 *  terverifikasi: jenisnya belum diketahui, dikirim sebagai referral
 *  dan server yang menilai — sama seperti pending jalur lama.
 *  Kode akun lain dibuang, tidak ditempel. */
export function tentukanKodePembelian(input = {}) {
  const accountId = String(input.accountId || '');
  const hasil = input.referralHasil || null;
  const hasilCocok = !!hasil
    && String(hasil.accountId || '') === accountId
    && String(hasil.packageKey || '').toLowerCase() === String(input.packageKey || '').toLowerCase()
    && Math.floor(Number(hasil.amount) || 0) === Math.floor(Number(input.amount) || 0)
    && !!String(hasil.code || '').trim();
  if (hasilCocok) {
    const code = String(hasil.code).trim().toUpperCase();
    return String(hasil.kind || '').toLowerCase() === 'promo'
      ? { referralCode: '', promoCode: code, validated: true }
      : { referralCode: code, promoCode: '', validated: true };
  }
  const kode = String(input.referralCode || '').trim().toUpperCase();
  const terikat = !!input.referralCodeAccountId
    && String(input.referralCodeAccountId) === accountId;
  return (kode && terikat)
    ? { referralCode: kode, promoCode: '', validated: false }
    : { referralCode: '', promoCode: '', validated: false };
}

/** Argumen RPC persis kontrak; kode kosong = null (bukan string kosong). */
export function bangunArgumenPembelianLisensi(input = {}) {
  const packageKey = String(input.packageKey || '').trim().toLowerCase();
  const buktiUrl = String(input.buktiUrl || '').trim();
  if (!PAKET_LISENSI_VALID.includes(packageKey)) {
    return { ok: false, reason: 'paket_tidak_valid', message: 'Paket lisensi belum dipilih atau tidak dikenal. Pilih paket dulu ya.' };
  }
  if (!buktiUrl) {
    return { ok: false, reason: 'bukti_kosong', message: 'Foto bukti pembayaran belum terunggah. Lampirkan buktinya dulu ya.' };
  }
  const referral = String(input.referralCode || '').trim().toUpperCase();
  const promo = String(input.promoCode || '').trim().toUpperCase();
  return {
    ok: true,
    args: {
      p_app_type: 'laundry',
      p_package_key: packageKey,
      p_bukti_url: buktiUrl,
      p_referral_code: referral || null,
      p_promo_code: promo || null,
    },
  };
}

/** Tafsir balikan RPC: terima objek atau array satu baris; nama field
 *  payable/payable_amount/final_amount semuanya dibaca. Tanpa
 *  order_id = belum tercatat, jangan klaim sukses. */
export function tafsirHasilPembelianLisensi(data) {
  const r = Array.isArray(data) ? (data[0] || {}) : (data || {});
  if (!r || typeof r !== 'object') {
    return { ok: false, reason: 'balikan_kosong', message: 'Server tidak mengembalikan nomor pesanan. Pembelian belum tercatat — coba kirim lagi.' };
  }
  if (r.ok === false) {
    return {
      ok: false,
      reason: String(r.code || r.reason || 'ditolak_server'),
      message: String(r.message || r.reason || 'Server menolak pembelian ini. Periksa paket dan kode yang dipakai, lalu coba lagi.'),
    };
  }
  const orderId = String(r.order_id || r.id || '').trim();
  if (!orderId) {
    return { ok: false, reason: 'order_id_kosong', message: 'Server tidak mengembalikan nomor pesanan. Pembelian belum tercatat — coba kirim lagi.' };
  }
  const payableRaw = r.payable ?? r.payable_amount ?? r.final_amount ?? r.amount;
  const payable = Math.floor(Number(payableRaw) || 0) || null;
  const uniqueCode = (r.unique_code === null || r.unique_code === undefined || r.unique_code === '')
    ? null : Math.floor(Number(r.unique_code) || 0);
  return {
    ok: true,
    orderId,
    payable,
    uniqueCode,
    status: String(r.status || 'menunggu_verifikasi'),
  };
}
