/**
 * Inti penanda tangan upload Cloudinary — SERVER SAJA.
 * Panduan: control/docs/17-cloudinary.md
 *
 * Secret dibaca dari env server (CLOUDINARY_API_SECRET) dan tidak pernah
 * dikembalikan ke klien. Yang dikirim ke browser hanya signature sekali
 * pakai + api_key + timestamp + folder yang sudah divalidasi allowlist,
 * serta status konfigurasi (nama env yang belum terisi, cloud name,
 * upload preset, folder proyek — semuanya bukan rahasia).
 */
import { createHash } from 'node:crypto';

/**
 * Folder akar Cloudinary = nama proyek persis (keputusan pemilik
 * 2026-12-14 pukul 20.09 WIB), mis. idebisnis, control, mitra, rosok,
 * kaki5 — biar aset antarproyek tidak nyampur. Tanpa awalan kasol/ dan
 * tanpa tanda hubung buatan (idebisnis, bukan ide-bisnis; kaki5, bukan
 * kaki-5). Nama mengikuti folder proyek di repo ekosistem.
 */
export const CLOUDINARY_PROJECT_FOLDERS = [
  'idebisnis', 'control', 'mitra', 'rosok', 'kaki5',
  'retail', 'minimarket', 'laundry', 'tpa', 'masjid',
  'kamarkos', 'shop', 'company',
];

/** Subfolder keperluan yang sah di dalam folder proyek, mis. mitra/avatar,
 *  control/qris, control/logo, idebisnis/blueprint, <proyek>/tes. */
export const CLOUDINARY_SUBFOLDERS = [
  'produk', 'blueprint', 'avatar', 'promosi', 'banner', 'materi',
  'qris', 'logo', 'tes', 'portofolio', 'artikel',
];

/** Tujuan upload yang sah = nama proyek (folder akarnya). */
export const CLOUDINARY_PURPOSES = CLOUDINARY_PROJECT_FOLDERS;

/**
 * Folder proyek permukaan ini (Control). Env CLOUDINARY_FOLDER lama
 * tidak dipakai lagi: folder ditentukan nama proyek, bukan folder dasar
 * bersama, supaya aset tidak kembali nyampur di satu folder.
 */
export function cloudinaryFolderBase() {
  return 'control';
}

/** Folder yang boleh ditandatangani; samakan dengan design-src/cloudinary.ts. */
export function cloudinaryFolderAllowlist() {
  const folders = new Set();
  for (const project of CLOUDINARY_PROJECT_FOLDERS) {
    folders.add(project);
    for (const sub of CLOUDINARY_SUBFOLDERS) folders.add(`${project}/${sub}`);
  }
  return folders;
}

export const CLOUDINARY_FOLDER_ALLOWLIST = cloudinaryFolderAllowlist({});

const ENV_NAMES = [
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
  'CLOUDINARY_UPLOAD_PRESET',
];

/* Cloud name + nama preset unsigned BUKAN rahasia (docs/17-cloudinary.md):
   keduanya memang tampil di klien untuk jalur unsigned. Bawaan ini membuat
   unggah gambar publik (foto owner, QRIS, logo, galeri) tetap jalan sebelum
   env server diisi; env tetap menang bila diisi. API key/secret tidak
   punya bawaan — jalur signed tetap fail-closed tanpa env. */
export const CLOUDINARY_DEFAULT_CLOUD_NAME = 'khljyz4o';
export const CLOUDINARY_DEFAULT_UPLOAD_PRESET = 'kasol-unsigned';

export function cloudinaryCloudName(env = process.env) {
  return String(env.CLOUDINARY_CLOUD_NAME || '').trim() || CLOUDINARY_DEFAULT_CLOUD_NAME;
}

export function cloudinaryUploadPreset(env = process.env) {
  return String(env.CLOUDINARY_UPLOAD_PRESET || '').trim() || CLOUDINARY_DEFAULT_UPLOAD_PRESET;
}

export function cloudinaryConfigured(env = process.env) {
  return Boolean(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET);
}

/**
 * Status konfigurasi untuk kartu Pengaturan. Tidak pernah memuat
 * api_key/secret; cloud name + preset + folder proyek bukan rahasia.
 */
export function cloudinaryStatus(env = process.env) {
  // Yang benar-benar belum terisi hanya kredensial signed; cloud name +
  // preset unsigned punya bawaan publik di atas.
  const missing = ENV_NAMES.filter(
    (name) => name !== 'CLOUDINARY_CLOUD_NAME' && name !== 'CLOUDINARY_UPLOAD_PRESET'
      && !String(env[name] || '').trim(),
  );
  const signedReady = cloudinaryConfigured(env);
  const unsignedReady = Boolean(cloudinaryCloudName(env) && cloudinaryUploadPreset(env));
  return {
    ok: true,
    ready: signedReady || unsignedReady,
    signedReady,
    unsignedReady,
    missing,
    cloudName: cloudinaryCloudName(env),
    uploadPreset: cloudinaryUploadPreset(env),
    // folderBase dipertahankan untuk klien lama; isinya folder proyek ini.
    folderBase: cloudinaryFolderBase(),
    projectFolder: cloudinaryFolderBase(),
    projectFolders: [...CLOUDINARY_PROJECT_FOLDERS],
  };
}

/**
 * Signature Cloudinary: parameter terurut abjad "k=v&k=v" + api_secret,
 * di-hash SHA-1. Hanya parameter yang ikut dikirim saat upload yang
 * ditandatangani (folder + timestamp + metadata SEO opsional).
 */
export function signCloudinaryParams(params, apiSecret) {
  const toSign = Object.keys(params)
    .filter((k) => params[k] !== undefined && params[k] !== null && params[k] !== '')
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join('&');
  return createHash('sha1').update(toSign + apiSecret).digest('hex');
}

export function mintCloudinarySignature(
  { folder, purpose, public_id, context, overwrite, invalidate } = {},
  env = process.env,
  nowSeconds = Math.floor(Date.now() / 1000),
) {
  if (!cloudinaryConfigured(env)) return { ok: false, code: 503, error: 'cloudinary_not_configured' };
  let target = folder;
  if (purpose !== undefined && purpose !== null && purpose !== '') {
    // Purpose = nama proyek persis; foldernya folder proyek itu sendiri.
    if (!CLOUDINARY_PURPOSES.includes(purpose)) {
      return { ok: false, code: 400, error: 'purpose_not_allowed' };
    }
    target = purpose;
  }
  if (typeof target !== 'string' || !cloudinaryFolderAllowlist().has(target)) {
    return { ok: false, code: 400, error: 'folder_not_allowed' };
  }
  // public_id hanya slug SEO di dalam folder allowlist, bukan path bebas.
  if (
    public_id !== undefined && public_id !== null && public_id !== '' &&
    (typeof public_id !== 'string' || public_id.length > 120 ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(public_id))
  ) {
    return { ok: false, code: 400, error: 'public_id_not_allowed' };
  }
  if (
    context !== undefined && context !== null && context !== '' &&
    (typeof context !== 'string' || context.length > 520 ||
      /[\u0000-\u001f\u007f]/.test(context) ||
      !/^(?:alt|caption)=[^|]+(?:\|(?:alt|caption)=[^|]+)?$/.test(context))
  ) {
    return { ok: false, code: 400, error: 'context_not_allowed' };
  }
  for (const flag of [overwrite, invalidate]) {
    if (flag !== undefined && flag !== null && flag !== false && flag !== true) {
      return { ok: false, code: 400, error: 'upload_option_not_allowed' };
    }
  }
  const params = { folder: target, timestamp: nowSeconds };
  if (public_id) params.public_id = public_id;
  if (context) params.context = context;
  if (overwrite === true) params.overwrite = 'true';
  if (invalidate === true) params.invalidate = 'true';
  const signature = signCloudinaryParams(params, env.CLOUDINARY_API_SECRET);
  return {
    ok: true,
    cloudName: env.CLOUDINARY_CLOUD_NAME,
    apiKey: env.CLOUDINARY_API_KEY,
    uploadPreset: cloudinaryUploadPreset(env),
    timestamp: nowSeconds,
    folder: target,
    ...(public_id ? { public_id } : {}),
    ...(context ? { context } : {}),
    ...(overwrite === true ? { overwrite: true } : {}),
    ...(invalidate === true ? { invalidate: true } : {}),
    signature,
  };
}
