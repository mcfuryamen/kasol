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

export interface OpsiGambar {
  /** Kualitas Cloudinary eksplisit (mis. 85); kosong = q_auto. */
  kualitas?: number;
  /** Rasio tampil "4:3": crop di server (c_fill) supaya piksel
   *  yang terbuang kena object-fit:cover tidak ikut diunduh dan
   *  resolusi efektifnya utuh untuk layar retina. */
  rasio?: string;
  /** Gravitasi crop Cloudinary (mis. 'north' untuk capture
   *  full-page: ambil bagian atas halaman, bukan tengahnya). */
  gravitasi?: string;
}

/** URL foto pada lebar tertentu; URL tak dikenal apa adanya. */
export function varianLebar(
  url: string | null | undefined,
  lebar: number,
  opsi?: OpsiGambar,
): string | undefined {
  if (!url) return undefined;
  const m = POLA_CLOUDINARY.exec(url);
  if (m) {
    const sisa = segmenTransformasi(m[2]) ? m[3] : `${m[2] ?? ''}${m[3]}`;
    const q = opsi?.kualitas ? `q_${opsi.kualitas}` : 'q_auto';
    const crop = opsi?.rasio ? `,c_fill${opsi.gravitasi ? `,g_${opsi.gravitasi}` : ''},ar_${opsi.rasio}` : '';
    return `${m[1]}f_auto,${q}${crop},w_${lebar}/${sisa}`;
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
  opsi?: OpsiGambar,
): string | undefined {
  if (!url) return undefined;
  if (!POLA_CLOUDINARY.test(url) && !/^https:\/\/images\.unsplash\.com\//.test(url)) {
    return undefined;
  }
  return lebarDaftar.map((w) => `${varianLebar(url, w, opsi)} ${w}w`).join(', ');
}
