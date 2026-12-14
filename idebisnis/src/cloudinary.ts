/* Cloudinary Ide Bisnis (keputusan pemilik 2026-12-14).
   Foto blueprint/aset gambar lewat Cloudinary dengan transformasi
   ukuran + format otomatis; URL sumber tetap tersimpan di
   Supabase (image_url katalog/CMS) seperti sekarang.
   Hanya cloud name + upload preset unsigned yang boleh ada di
   frontend (keduanya bukan secret). API secret TIDAK PERNAH
   ditaruh di website ini.
   URL Supabase yang sudah tayang tetap apa adanya selama
   fetch belum diaktifkan; hanya URL Cloudinary yang
   ditransformasi. */
/* Nilai pemilik 2026-12-14 (bukan secret): cloud khljyz4o,
   preset unsigned kasol-unsigned folder kasol, paket Free.
   Env deployment boleh menimpa bila suatu saat pindah cloud. */
export const CLOUDINARY_CLOUD_NAME = (
  import.meta.env.VITE_CLOUDINARY_CLOUD_NAME ?? "khljyz4o"
).trim();
export const CLOUDINARY_UPLOAD_PRESET = (
  import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET ?? "kasol-unsigned"
).trim();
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

/* URL gambar siap tampil: URL Cloudinary disisipi transformasi
   f_auto,q_auto,lebar permukaan; URL Supabase hanya lewat fetch
   bila cloud name terisi DAN fetch diaktifkan pemilik; selain
   itu URL asli apa adanya. Data URL/aset lokal tidak disentuh. */
export function cloudinaryImageUrl(
  url: string | null | undefined,
  width = 800,
): string | null {
  if (!url) return null;
  if (!/^https:\/\//i.test(url)) return url;
  const uploadMarker = "/image/upload/";
  const fetchMarker = "/image/fetch/";
  if (url.includes("res.cloudinary.com") && url.includes(uploadMarker)) {
    const head = url.slice(0, url.indexOf(uploadMarker));
    const tail = url.slice(url.indexOf(uploadMarker) + uploadMarker.length);
    /* Buang segmen transformasi lama bila ada (f_/q_/w_/c_...),
       supaya tidak dobel; public id + versi dipertahankan. */
    const parts = tail.split("/");
    if (parts[0] && /^(f_|q_|w_|h_|c_|dpr_|e_|g_|r_|ar_|b_|o_|fl_|t_)/.test(parts[0])) {
      parts.shift();
    }
    return `${head}${uploadMarker}${transform(width)}/${parts.join("/")}`;
  }
  if (url.includes("res.cloudinary.com") && url.includes(fetchMarker)) {
    const head = url.slice(0, url.indexOf(fetchMarker));
    const tail = url.slice(url.indexOf(fetchMarker) + fetchMarker.length);
    const parts = tail.split("/");
    if (parts[0] && /^(f_|q_|w_|h_|c_|dpr_|e_|g_|r_|ar_|b_|o_|fl_|t_)/.test(parts[0])) {
      parts.shift();
    }
    return `${head}${fetchMarker}${transform(width)}/${parts.join("/")}`;
  }
  if (cloudinaryConfigured && CLOUDINARY_FETCH_ENABLED) {
    return `https://res.cloudinary.com/${CLOUDINARY_CLOUD_NAME}/image/fetch/${transform(width)}/${encodeURIComponent(url)}`;
  }
  return url;
}

/* Upload unsigned memakai preset yang disiapkan pemilik di
   konsol Cloudinary. Mengembalikan secure_url untuk disimpan
   ke Supabase (image_url). Tanpa cloud name/preset, gagal
   jelas — tidak ada jalur upload diam-diam. */
export async function uploadToCloudinary(
  file: File,
  folder = "kasol",
): Promise<string> {
  if (!cloudinaryConfigured || !CLOUDINARY_UPLOAD_PRESET) {
    throw new Error(
      "Cloudinary belum disiapkan: cloud name / upload preset belum diisi.",
    );
  }
  const form = new FormData();
  form.append("file", file);
  form.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
  form.append("folder", folder);
  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
    { method: "POST", body: form },
  );
  if (!res.ok) throw new Error(`Upload Cloudinary gagal (${res.status}).`);
  const data = (await res.json()) as { secure_url?: string };
  if (!data.secure_url) throw new Error("Upload Cloudinary tanpa secure_url.");
  return data.secure_url;
}
