/**
 * Data Profil Akun Kasol — satu-satunya jalur baca/tulis profil ke Supabase
 * (RPC account_my_profile / account_update_profile / account_update_avatar,
 * bucket storage avatars, ganti PIN via Supabase Auth).
 * Visual dan logic fitur Profil tidak memanggil Supabase langsung.
 */
import { accountAnonKey, accountClient, accountUrl, rpcSafe } from '../../../lib/supabase-client';
import { pinKuat, PESAN_PIN } from '../../../lib/pin';

export interface ProfilAkun {
  gid: string;
  nama: string | null;
  wa: string | null;
  /** URL foto profil (bucket storage `avatars`) — null = belum ada foto. */
  avatarUrl: string | null;
  status: string;
  phoneVerified: boolean;
  licenseCount: number;
  /** Alamat kanonis Akun Kasol dari Supabase (`account_my_profile.alamat`). */
  alamat: {
    provinsi: string | null;
    kabkota: string | null;
    kecamatan: string | null;
    desa: string | null;
    alamatDetail: string | null;
  };
  mitra: null | {
    partnerId: string;
    status: string;
    code: string;
    kota: string | null;
    provinsi: string | null;
    kecamatan: string | null;
    desa: string | null;
    alamatDetail: string | null;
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

export async function profil(): Promise<ProfilAkun | null> {
  const sb = accountClient();
  if (!sb) return null;
  const { data, error } = await rpcSafe<Record<string, unknown>>(sb, 'account_my_profile');
  if (error || !data || (data as { ok?: boolean }).ok === false) return null;
  const d = data as Record<string, unknown>;
  const m = d.mitra as Record<string, unknown> | null | undefined;
  const c = d.client as Record<string, unknown> | null | undefined;
  const a = d.alamat as Record<string, unknown> | null | undefined;
  const teks = (v: unknown): string | null =>
    typeof v === 'string' && v.trim() ? v.trim() : null;
  // Alamat kanonis dari RPC v4; fallback mitra/client hanya untuk respons
  // server lama. Field alamat tidak lagi bergantung baris clients tertaut.
  const alamat = {
    provinsi: teks(a?.provinsi) ?? teks(m?.provinsi) ?? teks(c?.provinsi),
    kabkota: teks(a?.kabkota) ?? teks(m?.kota) ?? teks(c?.kabkota),
    kecamatan: teks(a?.kecamatan) ?? teks(m?.kecamatan) ?? teks(c?.kecamatan),
    desa: teks(a?.desa) ?? teks(m?.desa) ?? teks(c?.desa),
    alamatDetail:
      teks(a?.alamat_detail) ?? teks(m?.alamat_detail) ?? teks(c?.alamat_detail),
  };
  return {
    gid: String(d.gid || ''),
    nama: teks(d.nama),
    wa: teks(d.wa),
    // Hanya URL bucket avatars proyek ini yang dimuat sebagai foto
    // (audit 2026-12-16); URL asing dari database diabaikan.
    avatarUrl: (() => {
      const u = teks(d.avatar_url);
      return u && accountUrl && u.startsWith(`${accountUrl}/storage/v1/object/public/avatars/`) ? u : null;
    })(),
    status: String(d.status || 'pending'),
    phoneVerified: Boolean(d.phone_verified),
    licenseCount: Number(d.license_count || 0),
    alamat,
    mitra: m && m.partner_id ? {
      partnerId: String(m.partner_id),
      status: String(m.status || ''),
      code: String(m.code || ''),
      kota: alamat.kabkota,
      provinsi: alamat.provinsi,
      kecamatan: alamat.kecamatan,
      desa: alamat.desa,
      alamatDetail: alamat.alamatDetail,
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

export interface HasilGantiProfil {
  ok: boolean;
  code?: string;
  reason?: string;
  nama?: string | null;
  kota?: string | null;
  provinsi?: string | null;
  kecamatan?: string | null;
  desa?: string | null;
  alamatDetail?: string | null;
  clientsUpdated?: number;
}

/**
 * RPC `account_update_profile` — edit identitas akun (nama + alamat lengkap).
 * Alamat ditulis kanonis ke Akun Kasol di Supabase dan disinkronkan server
 * ke mitra/clients. Field yang tidak dikirim (`undefined`) menjadi NULL
 * (tidak diubah); string kosong pada field alamat berarti dikosongkan.
 */
export async function gantiProfil(input: {
  nama?: string; kota?: string; provinsi?: string;
  kecamatan?: string; desa?: string; alamat_detail?: string;
}): Promise<HasilGantiProfil> {
  const sb = accountClient();
  if (!sb) return { ok: false, code: 'not_ready' };
  // Nama kosong tidak boleh terkirim: nama akun tidak bisa dikosongkan.
  if (input.nama !== undefined && input.nama.trim().length < 2) {
    return { ok: false, code: 'invalid_nama', reason: 'Nama lengkap wajib diisi, minimal 2 huruf.' };
  }
  const kirim = (v: string | undefined): string | null =>
    v === undefined ? null : v.trim();
  const { data, error } = await sb.rpc('account_update_profile', {
    p_nama: kirim(input.nama),
    p_kota: kirim(input.kota),
    p_provinsi: kirim(input.provinsi),
    p_alamat_detail: kirim(input.alamat_detail),
    p_kecamatan: kirim(input.kecamatan),
    p_desa: kirim(input.desa),
  });
  if (error) return { ok: false, code: 'rpc_failed', reason: 'Gagal menghubungi server.' };
  const d = (data || {}) as Record<string, unknown>;
  if (!d.ok) {
    return { ok: false, code: String(d.code || 'failed'), reason: String(d.reason || '') };
  }
  const a = d.alamat as Record<string, unknown> | null | undefined;
  const teks = (v: unknown): string | null =>
    typeof v === 'string' && v.trim() ? v.trim() : null;
  return {
    ok: true,
    nama: teks(d.nama),
    kota: teks(a?.kabkota) ?? teks(d.kota),
    provinsi: teks(a?.provinsi) ?? teks(d.provinsi),
    kecamatan: teks(a?.kecamatan) ?? teks(d.kecamatan),
    desa: teks(a?.desa) ?? teks(d.desa),
    alamatDetail: teks(a?.alamat_detail) ?? teks(d.alamat_detail),
    clientsUpdated: Number(d.clients_updated || 0),
  };
}

export async function gantiPin(pinBaru: string): Promise<{ ok: boolean; reason?: string }> {
  const sb = accountClient();
  if (!sb) return { ok: false, reason: 'Akun belum tersedia.' };
  if (!pinKuat(pinBaru)) return { ok: false, reason: PESAN_PIN };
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

/**
 * Lengkapi WA belakangan (akun Google, koreksi Amin 21 Des 2026):
 * Edge Function account-google action lengkapi-wa menempel nomor ke
 * gid yang sama; PIN opsional sekalian membuat login WA+PIN.
 */
export async function lengkapiWa(
  wa: string, pin?: string,
): Promise<{ ok: boolean; code?: string; reason?: string; waLogin?: boolean }> {
  const sb = accountClient();
  const { data } = (await sb?.auth.getSession()) ?? { data: { session: null } };
  const jwt = data.session?.access_token;
  if (!jwt) return { ok: false, code: 'no_session', reason: 'Sesi habis. Masuk ulang ya.' };
  try {
    const res = await fetch(`${accountUrl.replace(/\/$/, '')}/functions/v1/account-google`, {
      method: 'POST',
      headers: { apikey: accountAnonKey, Authorization: `Bearer ${jwt}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'lengkapi-wa', wa, pin: pin || undefined }),
    });
    const d = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    return {
      ok: Boolean(d.ok),
      code: typeof d.code === 'string' ? d.code : undefined,
      reason: typeof d.reason === 'string' ? d.reason : undefined,
      waLogin: Boolean(d.wa_login),
    };
  } catch {
    return { ok: false, code: 'network', reason: 'Gagal menghubungi server.' };
  }
}
