/**
 * Akun Kasol — adapter akun universal (WA + PIN) untuk aplikasi mitra.
 * =============================================================================
 * Konsep: satu akun (`global_identities`, kunci nomor WhatsApp) dipakai untuk
 * SELURUH ekosistem — jadi mitra, dan beli/aktivasi lisensi app apa pun.
 *
 * Kontrak lengkap: docs/ACCOUNT-KASOL.md
 *
 * Kredensial:
 *   · Browser hanya memakai ANON key (`__MKS_SUPABASE_*`, sama dengan api.ts).
 *   · Pembuatan akun dilakukan Edge Function `account-register` (service_role
 *     di server). Service key TIDAK PERNAH ada di file ini / bundle.
 *
 * Sesi:
 *   · Supabase Auth menyimpan sesi di localStorage + auto-refresh.
 *   · `account_my_profile`, `hub_my_licenses`, `account_become_partner` hanya
 *     bisa dipanggil dengan sesi login (grant `authenticated`).
 *
 * Kalau kredensial kosong / RPC belum ada → fungsi mengembalikan null dan UI
 * tetap jalan (pola yang sama dengan `api.ts`, tanpa banner merah).
 */

import type { Session } from '@supabase/supabase-js';
import { pinKuat, PESAN_PIN } from './pin';
import {
  accountAnonKey as anonKey,
  accountClient,
  accountReady,
  accountUrl,
} from './supabase-client';

export { accountAnonKey, accountClient, accountReady, accountUrl } from './supabase-client';
export {
  profil,
  gantiProfil,
  gantiPin,
  kompresFoto,
  unggahFotoProfil,
  hapusFotoProfil,
  type ProfilAkun,
  type HasilGantiProfil,
  type HasilFoto,
} from '../features/profil/data/profil';
/**
 * Email sintetis untuk Supabase Auth — pola yang sama dengan TPA
 * (`tpa/services/auth.js:122-123`): 08xx / +62xx / 8xx → 62xx.
 * Return null bila nomor tidak valid.
 */
export function normWa(input: string): string | null {
  let v = String(input || '').replace(/[^0-9]/g, '');
  if (!v) return null;
  if (v.startsWith('0')) v = '62' + v.slice(1);
  else if (v.startsWith('8')) v = '62' + v;
  if (v.length < 9 || v.length > 15) return null;
  return v;
}

export function emailForWa(wa: string): string | null {
  const n = normWa(wa);
  return n ? `${n}@accounts.kasirsolo.local` : null;
}

/** Pesan login SELALU generik — jangan bocorkan nomor terdaftar/tidak. */
export const LOGIN_ERROR = 'Nomor WhatsApp atau PIN tidak valid.';

export interface HasilMasuk {
  ok: boolean;
  code?: string;
  reason?: string;
}

/** Simpan sesi dari balasan account-login / grant cadangan ke storage
 *  yang sama (ksr_account_session), lalu setSession dicoba supaya
 *  getSession/auto-refresh hidup. */
async function simpanSesi(data: Record<string, unknown>): Promise<boolean> {
  const sb = accountClient();
  if (!sb || typeof data.access_token !== 'string') return false;
  const expiresIn = typeof data.expires_in === 'number' ? data.expires_in : 3600;
  const stored = {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    token_type: typeof data.token_type === 'string' ? data.token_type : 'bearer',
    expires_in: expiresIn,
    expires_at:
      typeof data.expires_at === 'number'
        ? data.expires_at
        : Math.floor(Date.now() / 1000) + expiresIn,
    user: data.user,
  };
  try {
    localStorage.setItem('ksr_account_session', JSON.stringify(stored));
  } catch {
    /* storage tak tersedia: setSession di bawah tetap dicoba */
  }
  try {
    await sb.auth.setSession({
      access_token: data.access_token,
      refresh_token: String(data.refresh_token || ''),
    });
  } catch {
    /* sesi manual di atas sudah cukup untuk getSession */
  }
  return true;
}

const PESAN_CAPTCHA =
  'Verifikasi keamanan gagal atau sudah kedaluwarsa. Tunggu kotak verifikasi selesai, lalu coba masuk lagi ya.';

function timeoutSignal(): AbortSignal | undefined {
  try {
    return AbortSignal.timeout(15000);
  } catch {
    return undefined;
  }
}

/**
 * Grant langsung lama — HANYA cadangan bila account-login 404 (belum
 * terdeploy di lingkungan ini, token belum terpakai). Fetch header
 * minimal + credentials omit (pola terbukti jalan di Ruang Muse;
 * supabase-js signInWithPassword gagal generik di iframe Ruang).
 * Token Turnstile diteruskan sebagai gotrue_meta_security supaya
 * jalur ini tidak langsung ditolak begitu CAPTCHA aktif. Retry
 * jaringan/5xx hanya tanpa token: token sekali pakai tidak boleh
 * dikirim ulang.
 */
async function grantCadangan(
  email: string,
  pin: string,
  urlLogin: string,
  anonLogin: string,
  captchaToken?: string,
): Promise<HasilMasuk> {
  let status = 0;
  let galatTerakhir = '';
  const maksPercobaan = captchaToken ? 1 : 3;
  for (let attempt = 0; attempt < maksPercobaan; attempt++) {
    try {
      const res = await fetch(`${urlLogin}/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: {
          apikey: anonLogin,
          Authorization: `Bearer ${anonLogin}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          password: pin,
          ...(captchaToken
            ? { gotrue_meta_security: { captcha_token: captchaToken } }
            : {}),
        }),
        mode: 'cors',
        credentials: 'omit',
        cache: 'no-store',
        signal: timeoutSignal(),
      });
      status = res.status;
      const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      if (res.ok && (await simpanSesi(data))) return { ok: true };
      // Pesan spesifik per error server (perintah Amin 17 Des 2026:
      // jangan generik) — kode + status ikut ditampilkan supaya
      // penyebabnya langsung terbaca, bukan ditebak.
      const kode = String(data.error_code || data.code || '');
      const pesanServer = String(data.msg || data.message || '');
      if (
        /captcha/i.test(
          [data.msg, data.message, data.error_description, data.error_code, data.code]
            .filter((v) => typeof v === 'string')
            .join(' '),
        )
      ) {
        return { ok: false, code: 'captcha_failed', reason: PESAN_CAPTCHA };
      }
      if (kode === 'invalid_credentials') {
        return {
          ok: false,
          code: kode,
          reason: `PIN tidak cocok untuk nomor WhatsApp itu (server: invalid_credentials, HTTP ${status}). Kalau nomor ini belum pernah daftar, daftar dulu di tab Daftar.`,
        };
      }
      if (kode === 'over_request_rate_limit' || status === 429) {
        return { ok: false, code: 'rate_limited', reason: `Terlalu banyak percobaan masuk (HTTP 429). Tunggu beberapa menit lalu coba lagi.` };
      }
      if (kode === 'user_banned') {
        return { ok: false, code: kode, reason: `Akun nomor ini sedang diblokir server (user_banned). Hubungi admin.` };
      }
      if (kode === 'email_not_confirmed') {
        return { ok: false, code: kode, reason: `Akun nomor ini belum terkonfirmasi di server (email_not_confirmed). Hubungi admin.` };
      }
      if (status < 500) {
        return {
          ok: false,
          code: kode || undefined,
          reason: `Login ditolak server${kode ? ` (${kode})` : ''} HTTP ${status}${pesanServer ? `: ${pesanServer}` : ''}.`,
        };
      }
    } catch (e) {
      galatTerakhir = e instanceof Error ? `${e.name}: ${e.message}` : String(e);
      if (attempt < maksPercobaan - 1) {
        await new Promise((resolve) => setTimeout(resolve, 800 * (attempt + 1)));
      }
    }
  }
  return {
    ok: false,
    code: 'network',
    reason: status
      ? `Server akun membalas HTTP ${status} sesudah ${maksPercobaan} percobaan. Coba lagi sebentar.`
      : `Tidak bisa menghubungi server akun sesudah ${maksPercobaan} percobaan (${galatTerakhir || 'jaringan/CORS'}, origin: ${location.origin}). Periksa koneksi lalu coba lagi.`,
  };
}

/**
 * Masuk WA + PIN satu pintu lewat Edge Function account-login
 * (lockout progresif server + token Turnstile diteruskan ke Supabase
 * Auth sebagai gotrue_meta_security.captcha_token). Tanpa token
 * payload sama persis seperti lama, jadi login tetap jalan selama
 * CAPTCHA dashboard belum aktif dan widget gagal dimuat tidak
 * mengunci pengguna. Token sekali pakai: tidak ada retry otomatis
 * dengan token yang sama. Cadangan grant langsung HANYA bila
 * account-login 404 (token belum terpakai); 429/401/503 dari
 * account-login TIDAK di-fallback (pagarnya bekerja / fail-closed),
 * dan Edge tidak menjawab = error jaringan spesifik, bukan kirim
 * ulang dan bukan jatuh ke grant langsung (token mungkin sudah
 * terpakai di server, lockout tidak boleh dilewati).
 */
async function masukSatuPintu(
  wa: string,
  pin: string,
  captchaToken?: string,
): Promise<HasilMasuk> {
  const sb = accountClient();
  if (!sb || !accountReady) return { ok: false, reason: 'Akun belum tersedia di server ini.' };
  // Adopsi Ide Bisnis: URL + anon dibaca dari data attribute dokumen
  // awal (data-supabase-url/data-supabase-anon), fallback env build.
  const penanda = document.querySelector<HTMLElement>('[data-kasol-supabase]');
  const urlLogin = (penanda?.dataset.supabaseUrl || accountUrl).replace(/\/$/, '');
  const anonLogin = penanda?.dataset.supabaseAnon || anonKey;

  let res: Response;
  try {
    res = await fetch(`${urlLogin}/functions/v1/account-login`, {
      method: 'POST',
      headers: {
        apikey: anonLogin,
        Authorization: `Bearer ${anonLogin}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        wa,
        pin,
        ...(captchaToken ? { captchaToken } : {}),
      }),
      mode: 'cors',
      credentials: 'omit',
      cache: 'no-store',
      signal: timeoutSignal(),
    });
  } catch (e) {
    const galat = e instanceof Error ? `${e.name}: ${e.message}` : String(e);
    return {
      ok: false,
      code: 'network',
      reason: `Tidak bisa menghubungi server akun (${galat || 'jaringan/CORS'}, origin: ${location.origin}). Periksa koneksi lalu coba lagi ya.`,
    };
  }

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (res.ok && data.ok === true && (await simpanSesi(data))) {
    return { ok: true };
  }
  if (res.status === 404) {
    const email = emailForWa(wa);
    if (!email) return { ok: false, reason: 'Nomor WhatsApp tidak valid.' };
    return grantCadangan(email, pin, urlLogin, anonLogin, captchaToken);
  }
  const code = String(data.code || '');
  const reasonServer = String(data.reason || '').trim();
  if (code === 'captcha_failed') {
    /* Bukan PIN salah: token basi/gagal. Form me-reset widget untuk
       token segar sebelum percobaan berikutnya. */
    return { ok: false, code, reason: reasonServer || PESAN_CAPTCHA };
  }
  if (code === 'locked' || code === 'rate_limited' || res.status === 429) {
    const menit = Math.max(1, Math.ceil(Number(data.retry_after_sec || 60) / 60));
    return {
      ok: false,
      code: code || 'rate_limited',
      reason: reasonServer || `Terlalu banyak percobaan masuk. Coba lagi sekitar ${menit} menit ya.`,
    };
  }
  if (code === 'invalid_credentials') {
    return {
      ok: false,
      code,
      reason: `PIN tidak cocok untuk nomor WhatsApp itu (server: invalid_credentials, HTTP ${res.status}). Kalau nomor ini belum pernah daftar, daftar dulu di tab Daftar.`,
    };
  }
  if (code === 'pin_reset_required') {
    return {
      ok: false,
      code,
      reason: reasonServer || 'PIN wajib tepat 6 digit angka. Reset PIN lewat chat admin KasirSolo ya.',
    };
  }
  if (code === 'origin_not_allowed') {
    return {
      ok: false,
      code,
      reason: 'Alamat halaman ini belum diizinkan server akun (origin_not_allowed). Buka Mitra dari alamat resminya ya.',
    };
  }
  return {
    ok: false,
    code: code || undefined,
    reason:
      reasonServer ||
      `Login ditolak server${code ? ` (${code})` : ''} HTTP ${res.status}. Coba lagi sebentar.`,
  };
}

export interface HasilDaftar {
  ok: boolean;
  code?: string;
  reason?: string;
  licensesAttached?: number;
  referralCode?: string | null;
}

/**
 * Daftar akun baru → lalu langsung login.
 * 1) POST Edge Function account-register (membuat auth user +
 *    global_identities + menautkan lisensi perangkat lama yang
 *    nomornya sama). account-register sendiri tidak kena CAPTCHA
 *    (Admin API, bukan sign-up publik).
 * 2) Masuk otomatis satu pintu account-login dengan PIN yang sama,
 *    membawa token Turnstile form daftar (token belum terpakai oleh
 *    langkah 1).
 */
export async function daftar(input: { wa: string; pin: string; nama: string; captchaToken?: string }): Promise<HasilDaftar> {
  const sb = accountClient();
  if (!sb || !accountReady) return { ok: false, code: 'not_ready', reason: 'Akun belum tersedia di server ini.' };

  const email = emailForWa(input.wa);
  if (!email) return { ok: false, code: 'invalid_wa', reason: 'Nomor WhatsApp nggak valid.' };
  if (!pinKuat(input.pin)) return { ok: false, code: 'invalid_pin', reason: PESAN_PIN };
  const namaTrim = String(input.nama || '').trim();
  if (namaTrim.length < 2 || namaTrim.length > 80) return { ok: false, code: 'invalid_nama', reason: 'Nama 2–80 huruf.' };

  try {
    const res = await fetch(`${accountUrl}/functions/v1/account-register`, {
      method: 'POST',
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ wa: input.wa, pin: input.pin, nama: namaTrim }),
    });

    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;

    if (!res.ok || !data.ok) {
      return {
        ok: false,
        code: String(data.code || (res.status === 409 ? 'already_registered' : 'failed')),
        reason: String(data.reason || (res.status === 409
          ? 'Nomor ini sudah punya akun. Coba masuk ya.'
          : 'Pendaftaran gagal. Coba lagi sebentar.')),
      };
    }

    const login = await masukSatuPintu(normWa(input.wa) ?? input.wa, input.pin, input.captchaToken);
    if (!login.ok) {
      // Akun sudah terbuat; user tinggal masuk manual (jangan daftar
      // ulang). Gagal verifikasi disebut apa adanya, bukan PIN salah.
      return {
        ok: false,
        code: 'created_login_failed',
        reason: login.code === 'captcha_failed'
          ? 'Akunmu sudah jadi, tapi verifikasi keamanan untuk masuk otomatis gagal atau sudah kedaluwarsa. Masuk manual lewat tab Masuk ya, jangan daftar ulang.'
          : `Akun sudah jadi, tapi masuk otomatis gagal${login.reason ? `: ${login.reason}` : '.'} Masuk manual lewat tab Masuk ya, jangan daftar ulang.`,
      };
    }

    return { ok: true, licensesAttached: Number(data.licenses_attached || 0), referralCode: (data.referral_code as string) ?? null };
  } catch {
    return { ok: false, code: 'network', reason: 'Gagal menghubungi server. Periksa koneksi.' };
  }
}

export async function masuk(wa: string, pin: string, captchaToken?: string): Promise<HasilMasuk> {
  const email = emailForWa(wa);
  if (!email) return { ok: false, reason: 'Nomor WhatsApp tidak valid: isi 9–15 digit, contoh 08xxxxxxxxxx.' };
  if (!pin) return { ok: false, reason: 'PIN masih kosong.' };
  if (!/^[0-9]{6}$/.test(pin)) return { ok: false, reason: 'PIN harus tepat 6 digit angka. PIN lama yang lebih panjang harus direset, chat admin.' };
  return masukSatuPintu(normWa(wa) ?? wa, pin, captchaToken);
}

export async function keluar(): Promise<void> {
  // scope 'local' (2026-11-11): default supabase-js = 'global' → menekan
  // "Keluar" di halaman ini ikut mencabut sesi Akun Kasol di HP pelanggan
  // (app klien). Keluar-lokal cukup mengakhiri sesi browser ini; untuk
  // mencabut semua perangkat ada tombol khusus `keluarSemuaPerangkat`.
  // signOut bisa menggantung di jembatan Ruang (tombol Keluar
  // loading terus, 19 Des 2026): beri batas 1,5 detik, sesudah itu
  // sesi lokal tetap dibersihkan dan halaman dimuat ulang.
  await Promise.race([
    accountClient()?.auth.signOut({ scope: 'local' }).catch(() => {}),
    new Promise((r) => setTimeout(r, 1500)),
  ]);
  // Pastikan sesi lokal benar-benar hilang walau signOut server
  // gagal/lambat (tombol Keluar terasa tidak berfungsi, 19 Des 2026).
  try { localStorage.removeItem('ksr_account_session'); } catch { /* abaikan */ }
}

export async function sesiSekarang(): Promise<Session | null> {
  const sb = accountClient();
  if (!sb) return null;
  const { data } = await sb.auth.getSession();
  return data.session ?? null;
}

export interface LisensiAkun {
  licenseId: string;
  appType: string;
  kodeProduk: string | null;
  // Lisensi menempel Akun Kasol, TANPA batas jumlah perangkat
  // (keputusan pemilik 2026-12-16): tidak ada kuota/max_devices yang
  // ditampilkan atau diberlakukan di portal. `devices` di bawah tetap
  // dicatat supaya perangkat yang memakai akun bisa dipantau.
  status: string;
  expired: boolean;
  txUsed: number;
  txQuota: number | null;
  devices: Array<{ deviceCode: string; label: string | null; status: string; lastSeen: string | null }>;
}

/** RPC `hub_my_licenses` — butuh sesi login (grant authenticated). */
export async function lisensiSaya(): Promise<LisensiAkun[] | null> {
  const sb = accountClient();
  if (!sb) return null;
  const { data, error } = await sb.rpc('hub_my_licenses');
  if (error || !Array.isArray(data)) return null;
  return (data as Array<Record<string, unknown>>).map((r) => ({
    licenseId: String(r.license_id || ''),
    appType: String(r.app_type || ''),
    kodeProduk: (r.kode_produk as string) ?? null,
    status: String(r.status || ''),
    expired: Boolean(r.expired),
    txUsed: Number(r.tx_used || 0),
    txQuota: r.tx_quota == null ? null : Number(r.tx_quota),
    devices: Array.isArray(r.devices)
      ? (r.devices as Array<Record<string, unknown>>).map((d) => ({
          deviceCode: String(d.device_code || ''),
          label: (d.label as string) ?? null,
          status: String(d.status || ''),
          lastSeen: (d.last_seen as string) ?? null,
        }))
      : [],
  }));
}

export interface AplikasiAkun {
  appKey: string;
  kodeProduk: string | null;
  namaProduk: string | null;
  icon: string | null;
  role: string | null;
  memberStatus: string | null;
  licenseStatus: string | null;
  expiresAt: string | null;
  units: number;
  usaha: string | null;
  lastSeen: string | null;
  sejak: string | null;
}

/**
 * RPC `account_my_apps` — SEMUA aplikasi yang tercatat di akun, termasuk yang
 * lisensinya belum dibeli. Sumbernya tiga: baris app (clients), peran
 * (app_memberships), dan lisensi (licenses). Ini yang membuat "akun punya N
 * aplikasi" terlihat walau lisensinya baru di satu app.
 */
export async function aplikasiSaya(): Promise<AplikasiAkun[] | null> {
  const sb = accountClient();
  if (!sb) return null;
  const { data, error } = await sb.rpc('account_my_apps');
  if (error || !Array.isArray(data)) return null;
  return (data as Array<Record<string, unknown>>).map((r) => ({
    appKey: String(r.app_key || ''),
    kodeProduk: (r.kode_produk as string) ?? null,
    namaProduk: (r.nama_produk as string) ?? null,
    icon: (r.icon as string) ?? null,
    role: (r.role as string) ?? null,
    memberStatus: (r.member_status as string) ?? null,
    licenseStatus: (r.license_status as string) ?? null,
    expiresAt: (r.expires_at as string) ?? null,
    units: Number(r.units || 0),
    usaha: (r.usaha as string) ?? null,
    lastSeen: (r.last_seen as string) ?? null,
    sejak: (r.sejak as string) ?? null,
  }));
}

export interface HasilJadiMitra {
  ok: boolean;
  code?: string;
  reason?: string;
  already?: boolean;
}

/** RPC `account_become_partner` — opt-in kemitraan dari sesi login. */
export async function jadiMitra(input: { kota?: string; provinsi?: string; catatan?: string }): Promise<HasilJadiMitra> {
  const sb = accountClient();
  if (!sb) return { ok: false, code: 'not_ready' };
  const { data, error } = await sb.rpc('account_become_partner', {
    p_kota: input.kota ?? '',
    p_provinsi: input.provinsi ?? '',
    p_catatan: input.catatan || null,
  });
  if (error) return { ok: false, code: 'rpc_failed', reason: 'Gagal menghubungi server.' };
  const d = (data || {}) as Record<string, unknown>;
  if (!d.ok) {
    return { ok: false, code: String(d.code || 'failed'), reason: String(d.reason || '') };
  }
  return { ok: true, code: String(d.code || ''), already: Boolean(d.already) };
}

/** Keluar dari SEMUA perangkat/sesi akun ini (Supabase Auth global sign-out). */
export async function keluarSemuaPerangkat(): Promise<{ ok: boolean; reason?: string }> {
  const sb = accountClient();
  if (!sb) return { ok: false, reason: 'Akun belum tersedia.' };
  const { error } = await sb.auth.signOut({ scope: 'global' });
  if (error) return { ok: false, reason: 'Gagal keluar dari semua perangkat.' };
  return { ok: true };
}

// ── Ringkasan dashboard (Fase A2) ────────────────────────────────────────────

export interface RingkasanAkun {
  licenses: number;
  devices: number;
  referrals: number;
  rupiahBalance: number;
}

/** RPC `account_ensure_referral` — pastikan akun punya kode referal (idempoten).
 *  Dipanggil setiap dashboard dibuka: menambal akun lama yang belum punya kode. */
export async function pastikanReferral(): Promise<{ ok: boolean; code?: string; reason?: string }> {
  const sb = accountClient();
  if (!sb) return { ok: false, reason: 'Akun belum tersedia.' };
  const { data, error } = await sb.rpc('account_ensure_referral');
  if (error) return { ok: false, reason: 'Gagal menyiapkan kode referal.' };
  const d = (data || {}) as Record<string, unknown>;
  if (!d.ok) return { ok: false, code: String(d.code || ''), reason: String(d.reason || '') };
  return { ok: true, code: String(d.code || '') };
}

/** RPC `account_my_summary` — angka kartu ringkasan dashboard. */
export async function ringkasan(): Promise<RingkasanAkun | null> {
  const sb = accountClient();
  if (!sb) return null;
  const { data, error } = await sb.rpc('account_my_summary');
  if (error || !data || (data as { ok?: boolean }).ok === false) return null;
  const d = data as Record<string, unknown>;
  const s = (d.saldo || {}) as Record<string, unknown>;
  return {
    licenses: Number(d.licenses || 0),
    devices: Number(d.devices || 0),
    referrals: Number(d.referrals || 0),
    rupiahBalance: Number(s.rupiah_balance || 0),
  };
}

export interface RiwayatReferral {
  name: string;
  city: string;
  product: string;
  status: string;
  date: string;
}

/** RPC `account_my_referrals` — riwayat referral mitra. */
export async function riwayatReferral(limit = 5): Promise<RiwayatReferral[] | null> {
  const sb = accountClient();
  if (!sb) return null;
  const { data, error } = await sb.rpc('account_my_referrals', { p_limit: limit });
  if (error || !Array.isArray(data)) return null;
  return (data as Array<Record<string, unknown>>).map((r) => ({
    name: String(r.name || ''),
    city: String(r.city || ''),
    product: String(r.product || ''),
    status: String(r.status || ''),
    date: String(r.date || ''),
  }));
}

/**
 * RPC `account_revoke_device` — cabut akses satu perangkat pada lisensi
 * milik akun sesi login (keputusan pemilik 2026-12-16). Perangkat
 * terhubung OTOMATIS saat aplikasi dipakai dengan Akun Kasol; tidak ada
 * lagi tambah perangkat manual/kode aktivasi di portal.
 */
export async function cabutAksesPerangkat(
  licenseId: string,
  deviceCode: string,
): Promise<{ ok: boolean; already?: boolean; reason?: string }> {
  const sb = accountClient();
  if (!sb) return { ok: false, reason: 'Akun belum tersedia.' };
  const { data, error } = await sb.rpc('account_revoke_device', {
    p_license_id: licenseId,
    p_device_code: deviceCode,
  });
  if (error) return { ok: false, reason: 'Gagal mencabut akses perangkat. Coba lagi sebentar.' };
  const d = (data || {}) as Record<string, unknown>;
  if (!d.ok) return { ok: false, reason: String(d.reason || 'Akses perangkat gagal dicabut.') };
  return { ok: true, already: Boolean(d.already) };
}

export interface IdeReferral { code:string; sales:number; tierPct:number; nextTierAt:number|null; feeTotal:number; feeReady:number; payoutMin:number;
  // Skema bulanan per item (RPC baru; null bila server masih skema lama)
  isMitra:boolean|null; itemsThisMonth:number|null; tierNameThisMonth:string|null;
  feeEstimateThisMonth:number|null; feeTestThisMonth:number|null; payoutDueDate:string|null; balanceForLicense:number|null;
  orders:Array<{blueprint:string;amount:number;fee:number;tierPct:number;saleNo:number;readyAt:string;paidAt:string;verifiedAt:string}> }
export async function ideReferral(): Promise<IdeReferral|null> {
  const sb = accountClient(); if (!sb) return null;
  const { data, error } = await sb.rpc('account_my_ide_referral');
  if (error || !data || (data as {ok?:boolean}).ok === false) return null;
  const d = data as Record<string, unknown>;
  return { code:String(d.code||''), sales:Number(d.sales||0), tierPct:Number(d.tier_pct||8),
    nextTierAt: d.next_tier_at==null?null:Number(d.next_tier_at), feeTotal:Number(d.fee_total||0),
    feeReady:Number(d.fee_ready||0), payoutMin:Number(d.payout_min||100000),
    isMitra: d.is_mitra==null?null:Boolean(d.is_mitra),
    itemsThisMonth: d.items_this_month==null?null:Number(d.items_this_month),
    tierNameThisMonth: (d.tier_name_this_month ?? d.tier_name)==null?null:String(d.tier_name_this_month ?? d.tier_name),
    feeEstimateThisMonth: (d.fee_estimate_this_month ?? d.fee_this_month)==null?null:Number(d.fee_estimate_this_month ?? d.fee_this_month),
    feeTestThisMonth: d.fee_test_this_month==null?null:Number(d.fee_test_this_month),
    payoutDueDate: d.payout_due_date==null?null:String(d.payout_due_date),
    balanceForLicense: d.balance_for_license==null?null:Number(d.balance_for_license),
    orders: Array.isArray(d.orders ?? d.items)?((d.orders ?? d.items) as Array<Record<string,unknown>>).map((o,i)=>{
      const amount=Number(o.amount||o.item_price||0);
      const tierPct=Number(o.tier_pct||d.tier_pct||0);
      const cap=Number(d.fee_cap_per_item||300000);
      const fee=o.fee!=null?Number(o.fee):Math.min(cap,Math.round(amount*tierPct/100));
      return {blueprint:String(o.blueprint||o.item_ref||o.app_type||'')+(o.is_test?' (TES)':''),amount,fee,tierPct,saleNo:Number(o.sale_no||o.item_no||i+1),readyAt:String(o.ready_at||d.payout_due_date||''),paidAt:String(o.paid_at||''),verifiedAt:String(o.verified_at||'')};
    }):[] };
}

// ── Pencairan fee referral ───────────────────────────────────────────────────
// Seluruh fee yang siap cair diajukan sekaligus (nominal tidak dipilih user).
// Skema bulanan: cair bulan berikutnya (mitra maks tgl 7, user biasa maks
// tgl 14), minimal Rp100.000; saldo juga bisa dipakai membeli lisensi.

export interface HasilPencairanFee {
  ok: boolean;
  code?: string;
  reason?: string;
  payoutId?: string;
  amount?: number;
  orders?: number;
  feeReady?: number;
}

const PESAN_PENCAIRAN: Record<string, string> = {
  no_session: 'Sesi habis. Masuk ulang ya.',
  bank_info_required: 'Isi rekening tujuan dulu.',
  no_code: 'Kode referral belum aktif di akun ini.',
  pending_exists: 'Masih ada pengajuan pencairan yang menunggu. Tunggu selesai dulu ya.',
  below_min: 'Fee siap cair belum mencapai minimal Rp100.000.',
};

/** RPC `account_request_ide_referral_payout` — ajukan pencairan fee. */
export async function ajukanPencairanFee(bankInfo: string): Promise<HasilPencairanFee> {
  const sb = accountClient();
  if (!sb) return { ok: false, reason: 'Akun belum tersedia.' };
  if (!bankInfo || bankInfo.trim().length < 4) {
    return { ok: false, code: 'bank_info_required', reason: PESAN_PENCAIRAN.bank_info_required };
  }
  const { data, error } = await sb.rpc('account_request_ide_referral_payout', {
    p_bank_info: bankInfo.trim(),
  });
  if (error) return { ok: false, code: 'rpc_failed', reason: 'Gagal menghubungi server.' };
  const d = (data || {}) as Record<string, unknown>;
  if (!d.ok) {
    const code = String(d.code || 'failed');
    return {
      ok: false,
      code,
      reason: PESAN_PENCAIRAN[code] || String(d.reason || 'Pengajuan belum bisa diproses.'),
      feeReady: d.fee_ready == null ? undefined : Number(d.fee_ready),
    };
  }
  return {
    ok: true,
    payoutId: String(d.payout_id || ''),
    amount: Number(d.amount || 0),
    orders: Number(d.orders || 0),
  };
}

export interface RiwayatPencairanFee {
  id: string;
  amount: number;
  orders: number;
  bankInfo: string;
  status: string;
  note: string;
  createdAt: string;
  paidAt: string;
}

/** RPC `account_my_ide_referral_payouts` — status pengajuan pencairan fee. */
export async function riwayatPencairanFee(): Promise<RiwayatPencairanFee[] | null> {
  const sb = accountClient();
  if (!sb) return null;
  const { data, error } = await sb.rpc('account_my_ide_referral_payouts');
  if (error) return null;
  const rows = Array.isArray(data)
    ? data
    : Array.isArray((data as { payouts?: unknown })?.payouts)
      ? ((data as { payouts: unknown[] }).payouts)
      : [];
  return (rows as Array<Record<string, unknown>>).map((r) => ({
    id: String(r.id || r.payout_id || ''),
    amount: Number(r.amount || 0),
    orders: Number(r.orders || r.order_count || 0),
    bankInfo: String(r.bank_info || ''),
    status: String(r.status || ''),
    note: String(r.note || ''),
    createdAt: String(r.created_at || r.date || ''),
    paidAt: String(r.paid_at || ''),
  }));
}

// ── Bagikan katalog + request produk (layer data; logic tidak
// memanggil Supabase langsung — aturan atomic pemilik) ────────────────

/** RPC `record_product_share` — catat kejadian Bagikan (best-effort). */
export async function catatBagikanProduk(input: {
  appType: string; channel: 'perangkat' | 'salin'; deviceType: 'hp' | 'desktop';
}): Promise<void> {
  const sb = accountClient();
  if (!sb || !input.appType) return;
  await sb.rpc('record_product_share', {
    p_item_type: 'product',
    p_item_slug: input.appType,
    p_channel: input.channel,
    p_device_type: input.deviceType,
    p_source_app: 'mitra',
    p_event_id: crypto.randomUUID(),
  });
}

/** INSERT `product_requests` — form Request produk/layanan katalog. */
export async function kirimRequestProduk(input: {
  jenis: string; namaKebutuhan: string; cerita: string;
  nama: string; whatsapp: string; anggaran: string | null;
  kodeReferral: string | null;
}): Promise<boolean> {
  if (!accountReady) return false;
  // Batas ukuran di layer data juga (bukan hanya maxlength form),
  // supaya payload request tidak bisa dibesarkan dari klien lain.
  if (!['produk', 'layanan', 'aplikasi'].includes(input.jenis)) return false;
  if (input.namaKebutuhan.length > 120 || input.cerita.length > 2000 ||
      input.nama.length > 60 || input.whatsapp.length > 20 ||
      (input.anggaran?.length ?? 0) > 60 ||
      (input.kodeReferral?.length ?? 0) > 32) return false;
  try {
    const res = await fetch(`${accountUrl}/rest/v1/product_requests`, {
      method: 'POST',
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        jenis: input.jenis,
        nama_kebutuhan: input.namaKebutuhan,
        cerita: input.cerita,
        nama: input.nama,
        whatsapp: input.whatsapp,
        anggaran: input.anggaran,
        kode_referral: input.kodeReferral,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
