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
import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';

declare const __MKS_SUPABASE_URL__: string;
declare const __MKS_SUPABASE_ANON_KEY__: string;

const buildUrl = typeof __MKS_SUPABASE_URL__ === 'undefined' ? '' : __MKS_SUPABASE_URL__;
const buildAnon = typeof __MKS_SUPABASE_ANON_KEY__ === 'undefined' ? '' : __MKS_SUPABASE_ANON_KEY__;

export const accountUrl = (
  buildUrl || (import.meta.env.PUBLIC_SUPABASE_URL as string | undefined) || ''
).replace(/\/$/, '');
const anonKey =
  buildAnon || (import.meta.env.PUBLIC_SUPABASE_ANON_KEY as string | undefined) || '';

/** Kunci publik (anon) — dipakai katalog.ts membaca katalog tayang. */
export const accountAnonKey = anonKey;

/** False = akun belum bisa dipakai (env belum diset) — UI harus menampilkan
 *  keadaan "belum siap", bukan error. */
export const accountReady = Boolean(accountUrl && anonKey);

let _sb: SupabaseClient | null = null;

export function accountClient(): SupabaseClient | null {
  if (!accountReady) return null;
  if (!_sb) {
    _sb = createClient(accountUrl, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
        storageKey: 'ksr_account_session',
      },
    });
  }
  return _sb;
}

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

export interface HasilDaftar {
  ok: boolean;
  code?: string;
  reason?: string;
  licensesAttached?: number;
  referralCode?: string | null;
}

/**
 * Daftar akun baru → lalu langsung login.
 * 1) POST Edge Function (membuat auth user + global_identities + menautkan
 *    lisensi perangkat lama yang nomornya sama)
 * 2) signInWithPassword dengan PIN yang sama.
 */
export async function daftar(input: { wa: string; pin: string; nama: string }): Promise<HasilDaftar> {
  const sb = accountClient();
  if (!sb || !accountReady) return { ok: false, code: 'not_ready', reason: 'Akun belum tersedia di server ini.' };

  const email = emailForWa(input.wa);
  if (!email) return { ok: false, code: 'invalid_wa', reason: 'Nomor WhatsApp nggak valid.' };
  if (!/^[0-9]{6,}$/.test(input.pin)) return { ok: false, code: 'invalid_pin', reason: 'PIN minimal 6 digit angka.' };
  if (String(input.nama || '').trim().length < 2) return { ok: false, code: 'invalid_nama', reason: 'Nama minimal 2 huruf.' };

  try {
    const res = await fetch(`${accountUrl}/functions/v1/account-register`, {
      method: 'POST',
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ wa: input.wa, pin: input.pin, nama: input.nama }),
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

    const login = await sb.auth.signInWithPassword({ email, password: input.pin });
    if (login.error) {
      // Akun sudah terbuat; user tinggal masuk manual.
      return { ok: false, code: 'created_login_failed', reason: 'Akun dibuat, tapi login otomatis gagal. Coba masuk manual.' };
    }

    return { ok: true, licensesAttached: Number(data.licenses_attached || 0), referralCode: (data.referral_code as string) ?? null };
  } catch {
    return { ok: false, code: 'network', reason: 'Gagal menghubungi server. Periksa koneksi.' };
  }
}

export async function masuk(wa: string, pin: string): Promise<{ ok: boolean; reason?: string }> {
  const sb = accountClient();
  if (!sb) return { ok: false, reason: 'Akun belum tersedia di server ini.' };
  const email = emailForWa(wa);
  if (!email) return { ok: false, reason: LOGIN_ERROR };
  const { error } = await sb.auth.signInWithPassword({ email, password: pin });
  if (error) return { ok: false, reason: LOGIN_ERROR };
  return { ok: true };
}

export async function keluar(): Promise<void> {
  // scope 'local' (2026-11-11): default supabase-js = 'global' → menekan
  // "Keluar" di halaman ini ikut mencabut sesi Akun Kasol di HP pelanggan
  // (app klien). Keluar-lokal cukup mengakhiri sesi browser ini; untuk
  // mencabut semua perangkat ada tombol khusus `keluarSemuaPerangkat`.
  await accountClient()?.auth.signOut({ scope: 'local' }).catch(() => {});
}

export async function sesiSekarang(): Promise<Session | null> {
  const sb = accountClient();
  if (!sb) return null;
  const { data } = await sb.auth.getSession();
  return data.session ?? null;
}

export interface ProfilAkun {
  gid: string;
  nama: string | null;
  wa: string | null;
  /** URL foto profil (bucket storage `avatars`) — null = belum ada foto. */
  avatarUrl: string | null;
  status: string;
  phoneVerified: boolean;
  licenseCount: number;
  mitra: null | {
    partnerId: string;
    status: string;
    code: string;
    kota: string | null;
    provinsi: string | null;
    tier: string | null;
    registeredVia: string | null;
  };
  /** Registri app klien terhubung (repo control) — untuk prefill Data Diri. */
  client: null | {
    unitId: string;
    appType: string;
    namaUsaha: string | null;
    namaPemilik: string | null;
    kabkota: string | null;
    provinsi: string | null;
    kecamatan: string | null;
    desa: string | null;
    alamatDetail: string | null;
  };
}

/**
 * Panggil RPC dengan 1x retry.
 * Tiba setelah login, PostgREST kadang balas 401 "JWT issued at future" karena
 * selisih beberapa detik jam server — gejalanya sesaat, sesi tetap sah.
 * Retry sekali setelah jeda pendek supaya profil/foto tetap kebaca.
 */
async function rpcSafe<T = unknown>(
  sb: SupabaseClient,
  fn: string,
  args?: Record<string, unknown>
): Promise<{ data: T | null; error: unknown }> {
  const call = () => (
    sb.rpc as unknown as (
      f: string,
      a: Record<string, unknown>
    ) => Promise<{ data: T | null; error: unknown }>
  )(fn, args ?? {});
  let r = await call();
  if (r.error) {
    await new Promise((res) => setTimeout(res, 1200));
    r = await call();
  }
  return r;
}

export async function profil(): Promise<ProfilAkun | null> {
  const sb = accountClient();
  if (!sb) return null;
  const { data, error } = await rpcSafe<Record<string, unknown>>(sb, 'account_my_profile');
  if (error || !data || (data as { ok?: boolean }).ok === false) return null;
  const d = data as Record<string, unknown>;
  const m = d.mitra as Record<string, unknown> | null | undefined;
  const c = d.client as Record<string, unknown> | null | undefined;
  return {
    gid: String(d.gid || ''),
    nama: (d.nama as string) ?? null,
    wa: (d.wa as string) ?? null,
    avatarUrl: (d.avatar_url as string) ?? null,
    status: String(d.status || 'pending'),
    phoneVerified: Boolean(d.phone_verified),
    licenseCount: Number(d.license_count || 0),
    mitra: m && m.partner_id ? {
      partnerId: String(m.partner_id),
      status: String(m.status || ''),
      code: String(m.code || ''),
      kota: (m.kota as string) ?? null,
      provinsi: (m.provinsi as string) ?? null,
      tier: (m.tier as string) ?? null,
      registeredVia: (m.registered_via as string) ?? null,
    } : null,
    client: c && c.unit_id ? {
      unitId: String(c.unit_id),
      appType: String(c.app_type || ''),
      namaUsaha: (c.nama_usaha as string) ?? null,
      namaPemilik: (c.nama_pemilik as string) ?? null,
      kabkota: (c.kabkota as string) ?? null,
      provinsi: (c.provinsi as string) ?? null,
      kecamatan: (c.kecamatan as string) ?? null,
      desa: (c.desa as string) ?? null,
      alamatDetail: (c.alamat_detail as string) ?? null,
    } : null,
  };
}

export interface LisensiAkun {
  licenseId: string;
  appType: string;
  kodeProduk: string | null;
  // `plan` dihapus (2026-11-05): kuota perangkat = SATU angka global
  // `products.max_devices` di Katalog. Pakai `maxDevices` untuk tampilan.
  maxDevices: number;
  status: string;
  expired: boolean;
  txUsed: number;
  txQuota: number | null;
  devices: Array<{ deviceCode: string; label: string | null; status: string; lastSeen: string | null }>;
}

/** RPC `hub_my_licenses` — butuh sesi login (grant authenticated). */
export async function lisensiSaya(): Promise<LisensiAkun[]> {
  const sb = accountClient();
  if (!sb) return [];
  const { data, error } = await sb.rpc('hub_my_licenses');
  if (error || !Array.isArray(data)) return [];
  return (data as Array<Record<string, unknown>>).map((r) => ({
    licenseId: String(r.license_id || ''),
    appType: String(r.app_type || ''),
    kodeProduk: (r.kode_produk as string) ?? null,
    maxDevices: Number(r.max_devices || 2),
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
export async function aplikasiSaya(): Promise<AplikasiAkun[]> {
  const sb = accountClient();
  if (!sb) return [];
  const { data, error } = await sb.rpc('account_my_apps');
  if (error || !Array.isArray(data)) return [];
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

export interface HasilGantiProfil {
  ok: boolean;
  code?: string;
  reason?: string;
  nama?: string | null;
  kota?: string | null;
  provinsi?: string | null;
  clientsUpdated?: number;
}

/** RPC `account_update_profile` — edit identitas akun (nama + wilayah + alamat). */
export async function gantiProfil(input: {
  nama?: string; kota?: string; provinsi?: string;
  kecamatan?: string; desa?: string; alamat_detail?: string;
}): Promise<HasilGantiProfil> {
  const sb = accountClient();
  if (!sb) return { ok: false, code: 'not_ready' };
  // Nama kosong tidak boleh terkirim: RPC menulis p_nama apa adanya ke
  // display_name, jadi '' akan menghapus nama akun di server.
  if (input.nama !== undefined && input.nama.trim().length < 2) {
    return { ok: false, code: 'invalid_nama', reason: 'Nama lengkap wajib diisi, minimal 2 huruf.' };
  }
  const { data, error } = await sb.rpc('account_update_profile', {
    p_nama: input.nama ?? '',
    p_kota: input.kota ?? '',
    p_provinsi: input.provinsi ?? '',
    p_alamat_detail: input.alamat_detail ?? '',
    p_kecamatan: input.kecamatan ?? '',
    p_desa: input.desa ?? '',
  });
  if (error) return { ok: false, code: 'rpc_failed', reason: 'Gagal menghubungi server.' };
  const d = (data || {}) as Record<string, unknown>;
  if (!d.ok) {
    return { ok: false, code: String(d.code || 'failed'), reason: String(d.reason || '') };
  }
  return {
    ok: true,
    nama: (d.nama as string) ?? null,
    kota: (d.kota as string) ?? null,
    provinsi: (d.provinsi as string) ?? null,
    clientsUpdated: Number(d.clients_updated || 0),
  };
}

export async function gantiPin(pinBaru: string): Promise<{ ok: boolean; reason?: string }> {
  const sb = accountClient();
  if (!sb) return { ok: false, reason: 'Akun belum tersedia.' };
  if (!/^[0-9]{6,}$/.test(pinBaru)) return { ok: false, reason: 'PIN minimal 6 digit angka.' };
  const { error } = await sb.auth.updateUser({ password: pinBaru });
  if (error) return { ok: false, reason: 'Gagal mengganti PIN. Coba lagi.' };
  return { ok: true };
}

// ── Foto profil (bucket storage `avatars`) ──────────────────────────────────
// Foto dikompres di browser (maks 512px, JPEG) supaya ringan & hemat kuota,
// lalu diunggah ke bucket `avatars` pada folder uid akun sendiri.
// URL publiknya disimpan lewat RPC `account_update_avatar` → kolom
// `global_identities.avatar_url` (sumber kebenaran lintas aplikasi).

export interface HasilFoto {
  ok: boolean;
  url?: string | null;
  reason?: string;
}

/** Bucket + format yang diizinkan server (harus sama dengan migrasi SQL). */
const BUCKET_AVATAR = 'avatars';
const TIPE_OK = ['image/jpeg', 'image/png', 'image/webp'];

/** Ubah URL publik bucket → path objek di storage (untuk hapus file lama). */
function pathDariUrlFoto(url: string): string | null {
  const m = String(url || '').match(/\/storage\/v1\/object\/public\/avatars\/(.+)$/);
  return m ? m[1] : null;
}

/**
 * Kompres foto di browser: skala sisi terpanjang jadi maxSide px, simpan JPEG.
 * File HEIC/gambar rusak → error dilempar (ditangkap pemanggil).
 */
export async function kompresFoto(file: File, maxSide = 512, quality = 0.82): Promise<Blob> {
  if (!file) throw new Error('file_kosong');
  if (!TIPE_OK.includes(file.type)) throw new Error('tipe_gagal');
  const bitmap = await createImageBitmap(file);
  try {
    const sisi = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const w = Math.max(1, Math.round(bitmap.width * sisi));
    const h = Math.max(1, Math.round(bitmap.height * sisi));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas_gagal');
    ctx.drawImage(bitmap, 0, 0, w, h);
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', quality));
    if (!blob) throw new Error('canvas_gagal');
    return blob;
  } finally {
    bitmap.close?.();
  }
}

/**
 * Unggah foto profil → simpan URL-nya di server.
 * `urlLama` (opsional) = foto sebelumnya → dihapus setelah yang baru tersimpan.
 */
export async function unggahFotoProfil(file: File, urlLama?: string | null): Promise<HasilFoto> {
  const sb = accountClient();
  if (!sb) return { ok: false, reason: 'Akun belum tersedia di server ini.' };
  const { data: sdata } = await sb.auth.getSession();
  const uid = sdata.session?.user?.id;
  if (!uid) return { ok: false, reason: 'Sesi habis. Masuk ulang ya.' };

  let blob: Blob;
  try {
    blob = await kompresFoto(file);
  } catch (e) {
    const code = String((e as Error)?.message || '');
    if (code === 'tipe_gagal') return { ok: false, reason: 'Format foto harus JPG, PNG, atau WEBP.' };
    return { ok: false, reason: 'Foto gagal diproses. Coba foto lain.' };
  }

  const path = `${uid}/avatar-${Date.now()}.jpg`;
  const up = await sb.storage.from(BUCKET_AVATAR).upload(path, blob, {
    contentType: 'image/jpeg',
    upsert: true,
  });
  if (up.error) return { ok: false, reason: 'Foto gagal diunggah. Coba lagi sebentar.' };

  const url = `${accountUrl}/storage/v1/object/public/${BUCKET_AVATAR}/${path}`;
  const { data, error } = await rpcSafe<{ ok?: boolean }>(sb, 'account_update_avatar', { p_url: url });
  if (error || !(data as { ok?: boolean })?.ok) {
    // Gagal simpan URL → buang file yang barusan diunggah (jangan navu).
    await sb.storage.from(BUCKET_AVATAR).remove([path]).catch(() => {});
    return { ok: false, reason: 'Foto gagal disimpan. Coba lagi sebentar.' };
  }

  // Foto lama tidak dipakai lagi → hapus biar storage tidak menumpuk.
  const pathLama = urlLama ? pathDariUrlFoto(urlLama) : null;
  if (pathLama && pathLama !== path) {
    await sb.storage.from(BUCKET_AVATAR).remove([pathLama]).catch(() => {});
  }

  return { ok: true, url };
}

/** Hapus foto profil → kembali ke avatar default. */
export async function hapusFotoProfil(url?: string | null): Promise<HasilFoto> {
  const sb = accountClient();
  if (!sb) return { ok: false, reason: 'Akun belum tersedia di server ini.' };
  const { data, error } = await rpcSafe<{ ok?: boolean }>(sb, 'account_update_avatar', { p_url: null });
  if (error || !(data as { ok?: boolean })?.ok) {
    return { ok: false, reason: 'Foto gagal dihapus. Coba lagi sebentar.' };
  }
  const path = url ? pathDariUrlFoto(url) : null;
  if (path) await sb.storage.from(BUCKET_AVATAR).remove([path]).catch(() => {});
  return { ok: true, url: null };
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
export async function riwayatReferral(limit = 5): Promise<RiwayatReferral[]> {
  const sb = accountClient();
  if (!sb) return [];
  const { data, error } = await sb.rpc('account_my_referrals', { p_limit: limit });
  if (error || !Array.isArray(data)) return [];
  return (data as Array<Record<string, unknown>>).map((r) => ({
    name: String(r.name || ''),
    city: String(r.city || ''),
    product: String(r.product || ''),
    status: String(r.status || ''),
    date: String(r.date || ''),
  }));
}

/** RPC `account_create_activation_code` — kode aktivasi perangkat (10 menit). */
export async function buatKodeAktivasi(licenseId: string): Promise<{ ok: boolean; code?: string; expiresAt?: string; reason?: string }> {
  const sb = accountClient();
  if (!sb) return { ok: false, reason: 'Akun belum tersedia.' };
  const { data, error } = await sb.rpc('account_create_activation_code', { p_license_id: licenseId });
  if (error) return { ok: false, reason: 'Gagal membuat kode aktivasi.' };
  const d = (data || {}) as Record<string, unknown>;
  if (!d.ok) return { ok: false, reason: String(d.reason || 'Kode aktivasi gagal dibuat.') };
  return { ok: true, code: String(d.code || ''), expiresAt: String(d.expires_at || '') };
}

/** `settings.app_links` — peta app_type → URL (dipakai launcher "buka app"). */
export async function appLinks(): Promise<Record<string, string>> {
  const sb = accountClient();
  if (!sb) return {};
  try {
    const { data, error } = await sb
      .from('settings')
      .select('value')
      .eq('key', 'app_links')
      .maybeSingle();
    if (error || !data?.value) return {};
    const v = data.value as unknown;
    if (!v || typeof v !== 'object') return {};
    const out: Record<string, string> = {};
    for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
      if (typeof val === 'string' && /^https?:\/\//.test(val)) out[k] = val;
    }
    return out;
  } catch {
    return {};
  }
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
export async function riwayatPencairanFee(): Promise<RiwayatPencairanFee[]> {
  const sb = accountClient();
  if (!sb) return [];
  const { data, error } = await sb.rpc('account_my_ide_referral_payouts');
  if (error) return [];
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
