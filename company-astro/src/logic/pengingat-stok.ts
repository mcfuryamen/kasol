/**
 * pengingat-stok.ts — logic murni rencana kirim pengingat
 * stok/harga hardware (tabel public.pengingat_hardware).
 * Tanpa fetch/env: endpoint yang membaca data dan mengirim.
 *
 * Aturan:
 * - Hanya produk tayangToko === true yang bisa memicu kirim.
 *   Produk tidak tayang / hilang dari katalog = lewati.
 * - Kirim bila harga kini valid (>0) dan beda dari
 *   harga_tercatat yang tercatat, ATAU stok kini > 0 sedangkan
 *   stok_tercatat === 0 (dulu habis, kini ada).
 * - Baseline belum tercatat (null) BUKAN perubahan: tidak
 *   pernah memicu kirim untuk dimensi itu. Bila harga+stok
 *   dua-duanya null (pendaftar lama sebelum baseline diisi),
 *   jangan kirim, tandai perluBaseline supaya endpoint mengisi
 *   baseline harga/stok kini diam-diam — cegah spam email
 *   "berubah" padahal tidak ada pembanding. Dimensi yang
 *   baseline-nya null sendirian (mis. stok_tercatat belum ada
 *   kolomnya saat daftar) juga ditandai perluBaseline untuk
 *   diisi diam-diam, sementara dimensi lain tetap bisa memicu.
 * - Stok/harga kini tidak diketahui (null) tidak dikarang:
 *   tidak memicu kirim dan tidak menimpa baseline lama.
 */

export interface PendaftarPengingat {
  id?: string;
  email: string;
  produk_slug: string;
  produk_nama?: string;
  /** Harga tampil saat daftar/baseline; null = belum tercatat. */
  harga_tercatat: number | null;
  /** Stok saat daftar/baseline; null/undefined = belum tercatat
   *  (termasuk kolom stok_tercatat belum ada di produksi). */
  stok_tercatat?: number | null;
}

export interface ProdukKiniPengingat {
  slug: string;
  nama: string;
  tayangToko: boolean;
  /** Harga tampil kini (min varian/katalog); null = belum ada harga. */
  hargaKini: number | null;
  /** Harga kini adalah harga varian termurah ("mulai dari"). */
  mulaiDari?: boolean;
  /** Stok tersedia kini; null = tidak diketahui. */
  stokKini: number | null;
}

export type AlasanKirimPengingat = 'harga_berubah' | 'stok_tersedia';

export interface RencanaPengingat {
  pendaftar: PendaftarPengingat;
  produk: ProdukKiniPengingat | null;
  aksi: 'kirim' | 'baseline' | 'lewati';
  alasan: AlasanKirimPengingat[];
  /** Baseline yang masih null perlu diisi nilai kini diam-diam. */
  perluBaseline: boolean;
  sebabLewati: 'produk_hilang' | 'tidak_tayang' | 'tidak_berubah' | null;
}

const hargaValid = (v: unknown): number | null => {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v) : NaN;
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
};

const stokValid = (v: unknown): number | null => {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v) : NaN;
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : null;
};

/**
 * Stok kini satu produk dari bentuk ProdukToko: satu sumber
 * hardware_stock — stok varian = kolam '<id>:<varian_id>',
 * stokTersedia = kolam produk. Dihitung persis
 * stokEfektifProduk (toko-hardware.ts) supaya angka pengingat
 * sama dengan status etalase: kolam varian dijumlah, kolam
 * produk dihitung sekali hanya bila ada varian tanpa baris
 * sendiri. Tidak ada kolam diketahui = null, bukan 0 karangan.
 * (Rumus lama max(jumlah override, utama) pensiun bersama
 * varian[].stok JSON.)
 */
export function stokKiniProduk(p: {
  varian?: { stok: number | null }[];
  stokTersedia?: number | null;
}): number | null {
  let total: number | null = null;
  let adaTanpaBarisSendiri = !(p.varian && p.varian.length);
  for (const v of p.varian || []) {
    const s = stokValid(v?.stok);
    if (s == null) adaTanpaBarisSendiri = true;
    else total = (total ?? 0) + s;
  }
  const utama = stokValid(p.stokTersedia);
  if (adaTanpaBarisSendiri && utama != null) total = (total ?? 0) + utama;
  return total;
}

/** ProdukToko + hasil hargaTampil -> bentuk ProdukKiniPengingat. */
export function produkKiniDariToko(
  p: {
    slug: string;
    name: string;
    tayangToko: boolean;
    varian?: { stok: number | null }[];
    stokTersedia?: number | null;
  },
  harga: { harga: number | null; mulaiDari: boolean },
): ProdukKiniPengingat {
  return {
    slug: p.slug,
    nama: p.name,
    tayangToko: p.tayangToko === true,
    hargaKini: hargaValid(harga?.harga),
    mulaiDari: harga?.mulaiDari === true,
    stokKini: stokKiniProduk(p),
  };
}

/**
 * Rencana per pendaftar aktif. Urutan keluaran = urutan
 * masukan (endpoint mengurutkan pendaftar tertua dulu,
 * lalu memotong batch kirim maks 50).
 */
export function rencanaPengingatStok(
  pendaftar: PendaftarPengingat[],
  produkKini: ProdukKiniPengingat[],
): RencanaPengingat[] {
  const peta = new Map<string, ProdukKiniPengingat>();
  for (const p of produkKini || []) {
    if (p?.slug && !peta.has(p.slug)) peta.set(p.slug, p);
  }
  return (pendaftar || []).map((orang) => {
    const produk = peta.get(orang.produk_slug) || null;
    if (!produk) {
      return { pendaftar: orang, produk: null, aksi: 'lewati', alasan: [], perluBaseline: false, sebabLewati: 'produk_hilang' };
    }
    if (produk.tayangToko !== true) {
      return { pendaftar: orang, produk, aksi: 'lewati', alasan: [], perluBaseline: false, sebabLewati: 'tidak_tayang' };
    }
    const hargaTercatat = hargaValid(orang.harga_tercatat);
    const stokTercatat = stokValid(orang.stok_tercatat);
    const hargaKini = hargaValid(produk.hargaKini);
    const stokKini = stokValid(produk.stokKini);

    const alasan: AlasanKirimPengingat[] = [];
    if (hargaTercatat != null && hargaKini != null && hargaKini !== hargaTercatat) {
      alasan.push('harga_berubah');
    }
    if (stokTercatat === 0 && stokKini != null && stokKini > 0) {
      alasan.push('stok_tersedia');
    }

    // Baseline null yang nilai kininya diketahui perlu diisi
    // diam-diam; baseline yang sudah tercatat tidak ditimpa.
    const perluBaseline =
      (hargaTercatat == null && hargaKini != null) ||
      (stokTercatat == null && stokKini != null);

    if (alasan.length) {
      return { pendaftar: orang, produk, aksi: 'kirim', alasan, perluBaseline: false, sebabLewati: null };
    }
    if (perluBaseline) {
      return { pendaftar: orang, produk, aksi: 'baseline', alasan: [], perluBaseline: true, sebabLewati: null };
    }
    return { pendaftar: orang, produk, aksi: 'lewati', alasan: [], perluBaseline: false, sebabLewati: 'tidak_berubah' };
  });
}
