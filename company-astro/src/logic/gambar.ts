/**
 * gambar.ts — varian lebar + srcset untuk foto Cloudinary/Unsplash.
 * URL dari Supabase/Control apa adanya; hanya segmen transformasi
 * Cloudinary (f_auto,q_auto,w_…) yang diganti lebarnya, path foto
 * tidak pernah diubah. URL lain dikembalikan apa adanya dan
 * srcset-nya undefined (browser memakai src tunggal).
 */

const POLA_CLOUDINARY =
  /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)([^/]+\/)?(.+)$/;
/** Segmen sesudah /upload/ adalah transformasi bila berbentuk
 *  kunci_nilai (f_auto, w_800, c_fill, …), bukan folder/versi. */
const segmenTransformasi = (seg: string | undefined): boolean =>
  !!seg && /(^|,)[a-z]{1,3}_[^,/]+/.test(seg.replace(/\/$/, ''));

/** URL foto pada lebar tertentu; URL tak dikenal apa adanya. */
export function varianLebar(
  url: string | null | undefined,
  lebar: number,
): string | undefined {
  if (!url) return undefined;
  const m = POLA_CLOUDINARY.exec(url);
  if (m) {
    const sisa = segmenTransformasi(m[2]) ? m[3] : `${m[2] ?? ''}${m[3]}`;
    return `${m[1]}f_auto,q_auto,w_${lebar}/${sisa}`;
  }
  if (/^https:\/\/images\.unsplash\.com\//.test(url)) {
    return /[?&]w=\d+/.test(url)
      ? url.replace(/([?&]w=)\d+/, `$1${lebar}`)
      : `${url}${url.includes('?') ? '&' : '?'}w=${lebar}`;
  }
  return url;
}

/** srcset "url 320w, url 480w, …" atau undefined bila URL tidak
 *  bisa divariasikan (bukan Cloudinary/Unsplash). */
export function srcsetGambar(
  url: string | null | undefined,
  lebarDaftar: number[],
): string | undefined {
  if (!url) return undefined;
  if (!POLA_CLOUDINARY.test(url) && !/^https:\/\/images\.unsplash\.com\//.test(url)) {
    return undefined;
  }
  return lebarDaftar.map((w) => `${varianLebar(url, w)} ${w}w`).join(', ');
}
