/* Cloudinary Ide Bisnis (keputusan pemilik 2026-12-14, dikeraskan
   workstream keamanan D).
   Foto blueprint/aset gambar lewat Cloudinary dengan transformasi
   ukuran + format otomatis; URL sumber tetap tersimpan di
   Supabase (image_url katalog/CMS) seperti sekarang.
   Hanya cloud name + upload preset unsigned yang boleh ada di
   frontend (keduanya bukan secret). API secret TIDAK PERNAH
   ditaruh di website ini.

   KEAMANAN PRESET: preset unsigned itu PUBLIK menurut desain —
   siapa pun yang tahu cloud name + nama preset bisa mengunggah
   langsung ke Cloudinary tanpa lewat website ini. Validasi di
   file ini hanya menjaga jalur resmi (UX + konsistensi), BUKAN
   pagar keamanan. Pagar sebenarnya adalah pengaturan preset di
   konsol Cloudinary pemilik (folder terkunci idebisnis, format
   webp/jpg/png saja, ukuran maks, tanpa overwrite, moderasi) —
   daftar persisnya di control/docs/keamanan-ide-bisnis-d.md.
   Selama konsol belum terbukti terkunci, anggap preset bisa
   disalahgunakan untuk mengisi kuota Free; jalur jangka panjang
   yang aman adalah signed upload dari server admin. */
/* Nilai pemilik 2026-12-14 (bukan secret): cloud khljyz4o,
   preset unsigned kasol-unsigned, paket Free. Folder proyek ini
   idebisnis (satu folder per proyek, tidak dicampur).
   Env deployment boleh menimpa bila suatu saat pindah cloud. */
export const CLOUDINARY_CLOUD_NAME = (
  import.meta.env.VITE_CLOUDINARY_CLOUD_NAME ?? "khljyz4o"
).trim();
export const CLOUDINARY_UPLOAD_PRESET = (
  import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET ?? "kasol-unsigned"
).trim();
export const CLOUDINARY_FOLDER = "idebisnis";
/* Batas unggah jalur resmi — samakan dengan batas preset di konsol. */
export const CLOUDINARY_MAX_BYTES = 5 * 1024 * 1024;
export const CLOUDINARY_MAX_DIMENSION = 6000;
const ALLOWED_TYPES: Record<string, string[]> = {
  "image/jpeg": ["jpg", "jpeg"],
  "image/png": ["png"],
  "image/webp": ["webp"],
};
/* Fetch = Cloudinary mengambil gambar dari URL Supabase lalu
   mentransformasinya. Fitur ini harus diaktifkan dulu di
   konsol Cloudinary pemilik; sebelum itu flag tetap mati supaya
   foto yang sudah tayang tidak rusak. URL yang sudah berupa
   URL Cloudinary selalu ditransformasi tanpa flag ini. */
const CLOUDINARY_FETCH_ENABLED =
  (import.meta.env.VITE_CLOUDINARY_FETCH ?? "").trim() === "1";

export const cloudinaryConfigured = CLOUDINARY_CLOUD_NAME.length > 0;

function transform(width: number): string {
  const w = Math.max(80, Math.min(2400, Math.round(width)));
  return `f_auto,q_auto,w_${w},c_limit`;
}

/* Hanya URL Cloudinary milik cloud ini yang ditransformasi; URL
   res.cloudinary.com cloud lain dibiarkan apa adanya. */
function ownCloudinaryPath(url: string): URL | null {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") return null;
    if (parsed.hostname !== "res.cloudinary.com") return null;
    if (!parsed.pathname.startsWith(`/${CLOUDINARY_CLOUD_NAME}/image/`)) return null;
    return parsed;
  } catch {
    return null;
  }
}

/* Fetch hanya untuk gambar publik Supabase Storage proyek sendiri:
   tanpa batas host, image_url katalog yang disusupi bisa memakai
   cloud ini sebagai proxy fetch URL sembarang. */
function fetchableSupabaseUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:"
      && /^[a-z0-9-]+\.supabase\.co$/i.test(parsed.hostname)
      && parsed.pathname.startsWith("/storage/v1/object/public/");
  } catch {
    return false;
  }
}

/* URL gambar siap tampil: URL Cloudinary cloud ini disisipi
   transformasi f_auto,q_auto,lebar permukaan; URL publik Supabase
   hanya lewat fetch bila cloud name terisi DAN fetch diaktifkan
   pemilik; selain itu URL asli apa adanya. Data URL/aset lokal
   tidak disentuh. */
export function cloudinaryImageUrl(
  url: string | null | undefined,
  width = 800,
): string | null {
  if (!url) return null;
  if (!/^https:\/\//i.test(url)) return url;
  const own = ownCloudinaryPath(url);
  if (own) {
    for (const marker of ["/image/upload/", "/image/fetch/"]) {
      const at = own.pathname.indexOf(marker);
      if (at < 0) continue;
      const head = own.origin + own.pathname.slice(0, at);
      const tail = own.pathname.slice(at + marker.length);
      /* Buang segmen transformasi lama bila ada (f_/q_/w_/c_...),
         supaya tidak dobel; public id + versi dipertahankan. */
      const parts = tail.split("/");
      if (parts[0] && /^(f_|q_|w_|h_|c_|dpr_|e_|g_|r_|ar_|b_|o_|fl_|t_)/.test(parts[0])) {
        parts.shift();
      }
      return `${head}${marker}${transform(width)}/${parts.join("/")}`;
    }
    return url;
  }
  if (cloudinaryConfigured && CLOUDINARY_FETCH_ENABLED && fetchableSupabaseUrl(url)) {
    return `https://res.cloudinary.com/${CLOUDINARY_CLOUD_NAME}/image/fetch/${transform(width)}/${encodeURIComponent(url)}`;
  }
  return url;
}

/* Nama file SEO: huruf kecil, kata kunci deskriptif dari nama asli,
   tanpa path/karakter aneh. Suffix acak pendek mencegah tabrakan
   dan overwrite aset lama yang namanya sama. */
export function cloudinaryPublicId(fileName: string): string {
  const base = fileName
    .replace(/\.[a-z0-9]+$/i, "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "gambar-ide-bisnis";
  const suffix = Math.random().toString(36).slice(2, 8);
  return `${base}-${suffix}`;
}

async function sniffImageType(file: File): Promise<string | null> {
  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  if (head.length >= 3 && head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    head.length >= 8
    && head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47
  ) {
    return "image/png";
  }
  if (
    head.length >= 12
    && String.fromCharCode(...head.slice(0, 4)) === "RIFF"
    && String.fromCharCode(...head.slice(8, 12)) === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

/** Validasi berkas sebelum unggah jalur resmi. Melempar Error berbahasa
    pengguna bila tidak lolos; tidak mengandalkan preset longgar. */
export async function validateCloudinaryFile(file: File): Promise<void> {
  const extensions = ALLOWED_TYPES[file.type];
  if (!extensions) {
    throw new Error("Gambar harus berformat JPG, PNG, atau WebP.");
  }
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!extensions.includes(ext)) {
    throw new Error("Nama berkas gambar tidak sesuai formatnya. Ganti nama berkas lalu coba lagi.");
  }
  if (file.size <= 0) throw new Error("Berkas gambar kosong.");
  if (file.size > CLOUDINARY_MAX_BYTES) {
    throw new Error("Gambar terlalu besar. Pilih gambar maksimal 5 MB.");
  }
  /* Isi berkas wajib benar-benar gambar sesuai tipenya — SVG/HTML yang
     diganti nama jadi .jpg ditolak di sini (dan wajib ditolak preset). */
  const sniffed = await sniffImageType(file);
  if (sniffed !== file.type) {
    throw new Error("Isi berkas bukan gambar JPG, PNG, atau WebP yang valid.");
  }
  if (typeof createImageBitmap === "function") {
    let bitmap: ImageBitmap | null = null;
    try {
      bitmap = await createImageBitmap(file);
      if (bitmap.width > CLOUDINARY_MAX_DIMENSION || bitmap.height > CLOUDINARY_MAX_DIMENSION) {
        throw new Error("Ukuran gambar terlalu besar. Pilih gambar maksimal 6000×6000 piksel.");
      }
    } catch (e) {
      if (e instanceof Error && e.message.startsWith("Ukuran gambar")) throw e;
      throw new Error("Gambar tidak bisa dibaca. Pilih berkas gambar lain.");
    } finally {
      bitmap?.close();
    }
  }
}

/* Upload unsigned memakai preset yang disiapkan pemilik di
   konsol Cloudinary, selalu ke folder idebisnis proyek ini.
   Mengembalikan secure_url untuk disimpan ke Supabase
   (image_url). Tanpa cloud name/preset, gagal jelas — tidak ada
   jalur upload diam-diam. */
export async function uploadToCloudinary(
  file: File,
  folder: string = CLOUDINARY_FOLDER,
): Promise<string> {
  if (!cloudinaryConfigured || !CLOUDINARY_UPLOAD_PRESET) {
    throw new Error(
      "Cloudinary belum disiapkan: cloud name / upload preset belum diisi.",
    );
  }
  if (folder !== CLOUDINARY_FOLDER) {
    throw new Error("Folder unggah Ide Bisnis terkunci ke idebisnis.");
  }
  await validateCloudinaryFile(file);
  const form = new FormData();
  form.append("file", file);
  form.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
  form.append("folder", CLOUDINARY_FOLDER);
  form.append("public_id", cloudinaryPublicId(file.name));
  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
    { method: "POST", body: form },
  );
  if (!res.ok) throw new Error(`Upload Cloudinary gagal (${res.status}).`);
  const data = (await res.json()) as {
    secure_url?: string;
    format?: string;
    bytes?: number;
    width?: number;
    height?: number;
  };
  /* Respons tidak dipercaya buta: URL wajib milik cloud ini, format
     dan ukuran wajib dalam batas. Aset yang terlanjur terunggah tapi
     tidak lolos tidak dipakai/disimpen ke Supabase. */
  const secureUrl = data.secure_url ?? "";
  if (!ownCloudinaryPath(secureUrl) || !secureUrl.includes("/image/upload/")) {
    throw new Error("Upload Cloudinary mengembalikan alamat gambar yang tidak dikenal.");
  }
  if (!["jpg", "jpeg", "png", "webp"].includes(String(data.format ?? "").toLowerCase())) {
    throw new Error("Upload Cloudinary mengembalikan format gambar yang tidak diizinkan.");
  }
  if (typeof data.bytes === "number" && data.bytes > CLOUDINARY_MAX_BYTES) {
    throw new Error("Gambar hasil unggah melebihi batas 5 MB dan tidak dipakai.");
  }
  if (
    (typeof data.width === "number" && data.width > CLOUDINARY_MAX_DIMENSION)
    || (typeof data.height === "number" && data.height > CLOUDINARY_MAX_DIMENSION)
  ) {
    throw new Error("Gambar hasil unggah melebihi batas ukuran dan tidak dipakai.");
  }
  return secureUrl;
}
