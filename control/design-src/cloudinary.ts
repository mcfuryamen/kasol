/**
 * Modul upload Cloudinary bersama ekosistem Kasol (klien/browser).
 * Panduan: control/docs/17-cloudinary.md
 *
 * Aturan keras:
 * - API secret Cloudinary TIDAK PERNAH ada di frontend/env publik/bundle.
 * - Dua jalur upload yang sah:
 *   1. Unsigned: upload preset unsigned yang dibatasi di konsol Cloudinary
 *      (folder, format, ukuran maks dikunci di preset).
 *   2. Signed: tanda tangan diminta dari server aplikasi sendiri
 *      (Control: POST /api/cloudinary-sign, ter-gate sesi admin);
 *      secret hanya hidup di env server.
 * - Bukti pembayaran & berkas privat lain TETAP di Supabase Storage privat,
 *   bukan Cloudinary publik. Cloudinary untuk gambar publik: foto produk,
 *   blueprint, katalog, avatar, banner, materi promosi.
 */

export type CloudinaryConfig = {
  cloudName: string;
  /** Preset unsigned (jalur 1). Kosong = jalur unsigned tidak tersedia. */
  uploadPreset?: string;
  /** Endpoint server penanda tangan (jalur 2), mis. "/api/cloudinary-sign". */
  signEndpoint?: string;
  /** Header tambahan untuk endpoint tanda tangan (mis. x-session-key). */
  headers?: Record<string, string>;
  /**
   * @deprecated Folder ditentukan nama proyek (lihat
   * CLOUDINARY_PROJECT_FOLDERS), bukan folder dasar bersama.
   * Dipertahankan agar pemanggil lama tidak pecah; tidak dipakai.
   */
  folderBase?: string;
  /** Jalur signed siap (cloud name + api key + secret terisi di server). */
  signedReady?: boolean;
};

/** Status konfigurasi dari server (GET endpoint tanda tangan). */
export type CloudinaryStatus = {
  ok: boolean;
  ready: boolean;
  signedReady: boolean;
  unsignedReady: boolean;
  /** Nama env yang belum terisi (bukan nilainya). */
  missing: string[];
  cloudName: string;
  uploadPreset: string;
  /** Folder proyek permukaan ini (Control: "control"). */
  folderBase: string;
  projectFolder?: string;
  projectFolders?: string[];
};

/**
 * Folder akar Cloudinary = nama proyek persis (keputusan pemilik
 * 2026-12-14 pukul 20.09 WIB), mis. idebisnis, control, mitra, rosok,
 * kaki5 — biar aset antarproyek tidak nyampur. Tanpa awalan kasol/ dan
 * tanpa tanda hubung buatan (idebisnis, bukan ide-bisnis; kaki5, bukan
 * kaki-5). Jangan membuat folder bebas dari input pengguna.
 */
export const CLOUDINARY_PROJECT_FOLDERS = [
  "idebisnis", "control", "mitra", "rosok", "kaki5",
  "retail", "minimarket", "laundry", "tpa", "masjid",
  "kamarkos", "shop", "company",
] as const;
export type CloudinaryProject = (typeof CLOUDINARY_PROJECT_FOLDERS)[number];

/** Subfolder keperluan yang sah di dalam folder proyek, mis. mitra/avatar,
 *  control/qris, control/logo, idebisnis/blueprint, <proyek>/tes. */
export const CLOUDINARY_SUBFOLDERS = [
  "produk", "blueprint", "avatar", "promosi", "banner", "materi",
  "qris", "logo", "tes", "portofolio", "artikel", "hero",
] as const;
export type CloudinarySubfolder = (typeof CLOUDINARY_SUBFOLDERS)[number];

/** Folder baku per proyek; kuncinya nama proyek persis. */
export const CLOUDINARY_FOLDERS = {
  idebisnis: "idebisnis",
  control: "control",
  mitra: "mitra",
  rosok: "rosok",
  kaki5: "kaki5",
  retail: "retail",
  minimarket: "minimarket",
  laundry: "laundry",
  tpa: "tpa",
  masjid: "masjid",
  kamarkos: "kamarkos",
  shop: "shop",
  company: "company",
} as const;

export type CloudinaryFolder =
  | CloudinaryProject
  | `${CloudinaryProject}/${CloudinarySubfolder}`;

/** Folder proyek + subfolder keperluan opsional, mis. ("mitra", "avatar"). */
export function cloudinaryProjectFolder(
  project: CloudinaryProject,
  subfolder?: CloudinarySubfolder,
): CloudinaryFolder {
  return subfolder ? `${project}/${subfolder}` : project;
}

function assertFolder(folder: CloudinaryFolder) {
  const [project, sub, ...rest] = String(folder).split("/");
  const ok =
    (CLOUDINARY_PROJECT_FOLDERS as readonly string[]).includes(project) &&
    rest.length === 0 &&
    (sub === undefined || (CLOUDINARY_SUBFOLDERS as readonly string[]).includes(sub));
  if (!ok) throw new Error("Folder Cloudinary harus folder nama proyek yang baku.");
}

export type CloudinaryUploadResult = {
  publicId: string;
  secureUrl: string;
  width: number | null;
  height: number | null;
  format: string | null;
  bytes: number | null;
};

/**
 * Metadata SEO yang disiapkan sebelum upload (docs/17-cloudinary.md).
 * publicId adalah slug deskriptif di dalam folder tujuan, bukan nama
 * acak dan bukan path bebas; hasil akhirnya folder + "/" + publicId.
 */
export type CloudinaryUploadOptions = {
  publicId?: string;
  altText?: string;
  title?: string;
  overwrite?: boolean;
};

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"];

function assertImage(file: File) {
  if (!ALLOWED_TYPES.includes(file.type)) throw new Error("Format gambar tidak didukung.");
  if (file.size > MAX_BYTES) throw new Error("Gambar terlalu besar (maks 10 MB).");
}

function assertUploadOptions(options: CloudinaryUploadOptions) {
  if (
    options.publicId !== undefined &&
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(options.publicId)
  ) {
    throw new Error("Nama gambar Cloudinary harus slug deskriptif huruf kecil.");
  }
  for (const value of [options.altText, options.title]) {
    if (value !== undefined && (!value.trim() || value.length > 240 || /[\u0000-\u001f\u007f]/.test(value))) {
      throw new Error("Alt text dan judul gambar belum valid.");
    }
  }
}

function cloudinaryContext(options: CloudinaryUploadOptions): string {
  const escape = (value: string) => value.trim().replace(/\\/g, "\\\\").replace(/=/g, "\\=").replace(/\|/g, "\\|");
  const parts: string[] = [];
  if (options.altText) parts.push(`alt=${escape(options.altText)}`);
  if (options.title) parts.push(`caption=${escape(options.title)}`);
  return parts.join("|");
}

function appendUploadOptions(
  form: FormData,
  folder: CloudinaryFolder,
  options: CloudinaryUploadOptions,
  signed = true,
) {
  assertUploadOptions(options);
  form.append("folder", folder);
  if (options.publicId) form.append("public_id", options.publicId);
  const context = cloudinaryContext(options);
  if (context) form.append("context", context);
  // Unsigned preset tidak boleh menimpa aset lama: overwrite/invalidate
  // hanya dikirim di jalur signed. Pemanggil unsigned memakai public_id
  // unik per unggahan agar ganti gambar tidak bentrok aset sebelumnya.
  if (signed && options.overwrite) {
    form.append("overwrite", "true");
    form.append("invalidate", "true");
  }
}

function parseResult(json: Record<string, unknown>): CloudinaryUploadResult {
  const secureUrl = typeof json.secure_url === "string" ? json.secure_url : "";
  const publicId = typeof json.public_id === "string" ? json.public_id : "";
  if (!secureUrl || !publicId) throw new Error("Upload gagal: respons Cloudinary tidak lengkap.");
  return {
    publicId,
    secureUrl,
    width: typeof json.width === "number" ? json.width : null,
    height: typeof json.height === "number" ? json.height : null,
    format: typeof json.format === "string" ? json.format : null,
    bytes: typeof json.bytes === "number" ? json.bytes : null,
  };
}

async function postUpload(cloudName: string, form: FormData): Promise<CloudinaryUploadResult> {
  const res = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`, {
    method: "POST",
    body: form,
  });
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const err = json.error as { message?: string } | undefined;
    throw new Error(err?.message || `Upload gagal (${res.status}).`);
  }
  return parseResult(json);
}

/** Jalur 1 — unsigned preset. Folder/format dikunci preset di konsol. */
export async function uploadCloudinaryUnsigned(
  cfg: CloudinaryConfig,
  file: File,
  folder: CloudinaryFolder,
  options: CloudinaryUploadOptions = {},
): Promise<CloudinaryUploadResult> {
  assertImage(file);
  assertFolder(folder);
  if (!cfg.cloudName) throw new Error("Cloudinary belum dikonfigurasi (cloud name kosong).");
  if (!cfg.uploadPreset) throw new Error("Upload preset Cloudinary belum dikonfigurasi.");
  const form = new FormData();
  form.append("file", file);
  form.append("upload_preset", cfg.uploadPreset);
  appendUploadOptions(form, folder, options, false);
  return postUpload(cfg.cloudName, form);
}

/** Jalur 2 — signed lewat server aplikasi sendiri; secret tidak ke browser. */
export async function uploadCloudinarySigned(
  cfg: CloudinaryConfig,
  file: File,
  folder: CloudinaryFolder,
  options: CloudinaryUploadOptions = {},
): Promise<CloudinaryUploadResult> {
  assertImage(file);
  assertFolder(folder);
  if (!cfg.cloudName) throw new Error("Cloudinary belum dikonfigurasi (cloud name kosong).");
  if (!cfg.signEndpoint) throw new Error("Endpoint penanda tangan Cloudinary belum dikonfigurasi.");
  const signRes = await fetch(cfg.signEndpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(cfg.headers ?? {}) },
    credentials: "same-origin",
    body: JSON.stringify({
      folder,
      public_id: options.publicId,
      context: cloudinaryContext(options) || undefined,
      overwrite: options.overwrite || undefined,
      invalidate: options.overwrite || undefined,
    }),
  });
  const sign = (await signRes.json().catch(() => ({}))) as Record<string, unknown>;
  if (!signRes.ok || typeof sign.signature !== "string") {
    throw new Error(typeof sign.error === "string" ? sign.error : "Gagal meminta tanda tangan upload.");
  }
  const form = new FormData();
  form.append("file", file);
  form.append("api_key", String(sign.apiKey));
  form.append("timestamp", String(sign.timestamp));
  form.append("signature", sign.signature);
  appendUploadOptions(form, folder, options);
  return postUpload(cfg.cloudName, form);
}

/**
 * Jalur gabungan permukaan admin: signed dulu, gagal lalu coba ulang
 * unsigned preset bila tersedia. Bila signed memang belum dikonfigurasi
 * tetapi unsigned siap, langsung unsigned. Folder dipakai apa adanya:
 * folder akar nama proyek (mis. control, idebisnis), tanpa awalan bersama.
 */
export async function uploadCloudinary(
  cfg: CloudinaryConfig,
  file: File,
  folder: CloudinaryFolder,
  options: CloudinaryUploadOptions = {},
): Promise<CloudinaryUploadResult> {
  assertFolder(folder);
  assertUploadOptions(options);
  const signedAvailable = cfg.signedReady !== false && Boolean(cfg.signEndpoint);
  if (!signedAvailable) return uploadCloudinaryUnsigned(cfg, file, folder, options);
  try {
    return await uploadCloudinarySigned(cfg, file, folder, options);
  } catch (error) {
    if (!cfg.uploadPreset) throw error;
    return uploadCloudinaryUnsigned(cfg, file, folder, options);
  }
}

/**
 * URL tampil teroptimasi dari public_id atau URL Cloudinary yang sudah ada.
 * Selalu f_auto,q_auto; lebar opsional. URL non-Cloudinary dikembalikan apa adanya.
 */
export function cloudinaryUrl(
  cloudName: string,
  publicIdOrUrl: string,
  opts: { width?: number; height?: number; crop?: "fill" | "fit" | "thumb" } = {},
): string {
  if (!publicIdOrUrl) return "";
  const parts = ["f_auto", "q_auto"];
  if (opts.width) parts.push(`w_${Math.round(opts.width)}`);
  if (opts.height) parts.push(`h_${Math.round(opts.height)}`);
  if (opts.width || opts.height) parts.push(`c_${opts.crop ?? "fill"}`);
  const transform = parts.join(",");
  const marker = "/image/upload/";
  if (publicIdOrUrl.includes(marker)) {
    return publicIdOrUrl.replace(marker, `${marker}${transform}/`);
  }
  if (/^https?:\/\//.test(publicIdOrUrl)) return publicIdOrUrl;
  return `https://res.cloudinary.com/${encodeURIComponent(cloudName)}/image/upload/${transform}/${publicIdOrUrl}`;
}
