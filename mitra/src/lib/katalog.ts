/**
 * Katalog aplikasi — identitas diambil dari Supabase, bukan tulisan tangan.
 * =============================================================================
 * Sumber: tabel `products` (nama, deskripsi, harga, ikon, warna, URL) dan
 * `settings.app_links` (fallback URL per app_type). Perubahan di Control
 * langsung tercermin di sini tanpa edit kode.
 *
 * Hanya kolom identitas aman yang diminta. Kolom rahasia tidak pernah
 * disentuh — server juga menolaknya untuk kunci publik.
 *
 * URL tombol: store_url → app_links[app_type] → vercel_url.
 * Gagal/kosong dikembalikan apa adanya supaya UI tampil jujur
 * (tidak jatuh ke daftar lama seolah-olah live).
 */
import { accountUrl, accountAnonKey } from './account';

export interface ProdukKatalog {
  id: string;
  appType: string;
  cardTemplate: string;
  jenisProduk: string;
  name: string;
  tagline: string;
  description: string;
  priceLabel: string | null;
  priceStatusLabel: string | null;
  priceBeforeLabel: string | null;
  licensePriceAnnual: number | null;
  licensePriceLifetime: number | null;
  txQuota: number | null;
  features: string[];
  icon: string | null;
  color: string | null;
  orderIndex: number;
  storeUrl: string | null;
  vercelUrl: string | null;
  status: string;
  visible: boolean;
  active: boolean;
  kodeProduk: string | null;
  imageUrl: string | null;
  /** URL akhir tombol "Lihat & beli" / "Buka aplikasi". */
  url: string | null;
}

const KOLOM_DASAR =
  'id,app_type,name,tagline,description,price_label,price_before_label,price_status_label,features,icon,color,order_index,visible,store_url,vercel_url,status,kode_produk,active,image_url,card_template,jenis_produk';
// Format final lisensi: harga paket di kolom produk, bukan tabel
// license_packages. Kolomnya lahir di migrasi expand; sebelum itu
// select-nya gagal, jadi ambilKatalog jatuh ke KOLOM_DASAR dan
// harga paket null (belum dijual jujur), katalog tetap tampil.
const KOLOM_AMAN = KOLOM_DASAR + ',license_price_annual,license_price_lifetime,tx_quota';

// Label harga di data kadang angka mentah ("500000", Laundry);
// tampilkan sebagai rupiah. Label yang sudah berformat dibiarkan.
function labelHarga(v: unknown): string | null {
  const t = typeof v === 'string' ? v.trim() : '';
  if (!t) return null;
  return /^\d+$/.test(t) ? 'Rp ' + Number(t).toLocaleString('id-ID') : t;
}

async function ambilJson(path: string): Promise<unknown> {
  if (!accountUrl || !accountAnonKey) throw new Error('katalog_belum_siap');
  const res = await fetch(`${accountUrl}${path}`, {
    headers: {
      apikey: accountAnonKey,
      Authorization: `Bearer ${accountAnonKey}`,
    },
  });
  if (!res.ok) throw new Error('katalog_gagal');
  return res.json();
}

function urlAman(v: unknown): string | null {
  // https saja (audit 2026-12-16): URL http dari database tidak boleh
  // menurunkan keamanan tautan beli/gambar katalog.
  return typeof v === 'string' && /^https:\/\//.test(v) ? v : null;
}

/** Warna produk masuk atribut style — hanya hex yang boleh lewat,
 *  supaya nilai database tidak bisa menyuntik deklarasi CSS lain. */
function warnaAman(v: unknown): string | null {
  return typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v.trim()) ? v.trim() : null;
}

/**
 * Ambil katalog + app_links sekaligus.
 * `hanyaLive=true` untuk katalog publik (status tayang saja);
 * dashboard memakai semua yang tampil untuk identitas Aplikasi Saya.
 */
export async function ambilKatalog(
  hanyaLive: boolean
): Promise<{ produk: ProdukKatalog[]; appLinks: Record<string, string> }> {
  const filterStatus = hanyaLive ? '&status=eq.live' : '';
  const ambilProduk = (kolom: string) => ambilJson(
    `/rest/v1/products?select=${kolom}&visible=eq.true&active=eq.true${filterStatus}&order=order_index.asc`);
  const [rows, settings] = await Promise.all([
    ambilProduk(KOLOM_AMAN).catch(() => ambilProduk(KOLOM_DASAR)),
    ambilJson('/rest/v1/settings?select=key,value&key=eq.app_links').catch(() => []),
  ]);

  const appLinks: Record<string, string> = {};
  if (Array.isArray(settings)) {
    const value = (settings[0] as { value?: unknown } | undefined)?.value;
    if (value && typeof value === 'object') {
      for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
        const u = urlAman(v);
        if (u) appLinks[k] = u;
      }
    }
  }

  const produk: ProdukKatalog[] = (Array.isArray(rows) ? rows : []).map(
    (r: Record<string, unknown>) => {
      const appType = String(r.app_type || '');
      const storeUrl = urlAman(r.store_url);
      const vercelUrl = urlAman(r.vercel_url);
      return {
        id: String(r.id || ''),
        appType,
        cardTemplate: String(r.card_template || 'standar'),
        // Jenis dinormalkan ke tiga seksi katalog (aplikasi/
        // hardware/layanan): nilai lain/kosong dari database
        // masuk aplikasi, supaya tiap produk yang terambil dari
        // Supabase selalu tampil tepat satu kartu dan label
        // jumlah produk tidak pernah beda dari isi katalog.
        jenisProduk:
          r.jenis_produk === 'hardware' || r.jenis_produk === 'layanan'
            ? r.jenis_produk
            : 'aplikasi',
        name: String(r.name || ''),
        tagline: String(r.tagline || ''),
        description: String(r.description || ''),
        priceLabel: labelHarga(r.price_label),
        priceStatusLabel: (r.price_status_label as string) || null,
        priceBeforeLabel: labelHarga(r.price_before_label),
        licensePriceAnnual: r.license_price_annual == null ? null : Number(r.license_price_annual),
        licensePriceLifetime: r.license_price_lifetime == null ? null : Number(r.license_price_lifetime),
        txQuota: r.tx_quota == null ? null : Number(r.tx_quota),
        features: Array.isArray(r.features) ? r.features.map(String) : [],
        icon: (r.icon as string) || null,
        color: warnaAman(r.color),
        orderIndex: Number(r.order_index || 0),
        storeUrl,
        vercelUrl,
        status: String(r.status || ''),
        visible: r.visible === true,
        active: r.active === true,
        kodeProduk: (r.kode_produk as string) || null,
        imageUrl: urlAman(r.image_url),
        url: storeUrl || appLinks[appType] || vercelUrl || null,
      };
    }
  );

  return { produk, appLinks };
}

/** Peta app_type → produk, untuk label Aplikasi Saya di dashboard. */
export function petaKatalog(produk: ProdukKatalog[]): Map<string, ProdukKatalog> {
  const map = new Map<string, ProdukKatalog>();
  for (const p of produk) {
    if (p.appType) map.set(p.appType, p);
    if (p.kodeProduk) map.set(p.kodeProduk, p);
  }
  return map;
}

/** Harga penawaran dari kolom lisensi (sumber kebenaran), bukan price_label lama. */
export function labelHargaLisensi(p: { licensePriceAnnual: number | null; licensePriceLifetime: number | null; priceLabel: string | null }): string {
  const rp = (n: number) => 'Rp ' + n.toLocaleString('id-ID');
  if (p.licensePriceLifetime != null) return rp(p.licensePriceLifetime) + ' seumur hidup';
  if (p.licensePriceAnnual != null) return rp(p.licensePriceAnnual) + '/tahun';
  return p.priceLabel || '';
}
