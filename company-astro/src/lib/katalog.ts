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
import { accountUrl, accountAnonKey } from './supabase-config';
import { labelHargaProduk, labelDariAngka } from '../logic/harga';

/** Versi Inggris produk dari site_content.productsEn (tabel products
 *  tidak punya kolom en); field kosong = fallback teks Indonesia. */
export interface ProdukEn {
  name?: string;
  tagline?: string;
  description?: string;
  features?: string[];
  priceLabel?: string | null;
  priceBeforeLabel?: string | null;
  priceStatusLabel?: string | null;
}

export interface ProdukKatalog {
  id: string;
  appType: string;
  cardTemplate: string;
  name: string;
  tagline: string;
  description: string;
  priceLabel: string | null;
  priceStatusLabel: string | null;
  priceBeforeLabel: string | null;
  features: string[];
  icon: string | null;
  color: string | null;
  orderIndex: number;
  storeUrl: string | null;
  vercelUrl: string | null;
  status: string;
  kodeProduk: string | null;
  imageUrl: string | null;
  /** URL akhir tombol "Lihat & beli" / "Buka aplikasi". */
  url: string | null;
  en?: ProdukEn;
}

const KOLOM_AMAN =
  'id,app_type,name,tagline,description,license_price_annual,license_price_lifetime,price_amount,price_before_amount,price_status_label,features,icon,color,order_index,visible,store_url,vercel_url,status,kode_produk,active,image_url,card_template';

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
  return typeof v === 'string' && /^https?:\/\//.test(v) ? v : null;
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
  const [rows, settings, enRows] = await Promise.all([
    ambilJson(
      `/rest/v1/products?select=${KOLOM_AMAN}&visible=eq.true&active=eq.true${filterStatus}&order=order_index.asc`
    ),
    ambilJson('/rest/v1/settings?select=key,value&key=eq.app_links').catch(() => []),
    ambilJson('/rest/v1/site_content?select=value&key=eq.productsEn').catch(() => []),
  ]);
  const productsEn: Record<string, any> =
    Array.isArray(enRows) &&
    (enRows[0] as { value?: unknown } | undefined)?.value &&
    typeof (enRows[0] as { value?: unknown }).value === 'object'
      ? ((enRows[0] as { value: Record<string, any> }).value)
      : {};
  const enUntuk = (r: Record<string, unknown>): ProdukEn | undefined => {
    const mentah =
      productsEn[String(r.app_type || '')] ??
      Object.values(productsEn).find(
        (v: any) =>
          v && (v.id === r.id || (r.kode_produk && v.kodeProduk === r.kode_produk)),
      );
    if (!mentah || typeof mentah !== 'object') return undefined;
    const teksEn = (v: unknown) =>
      typeof v === 'string' && v.trim() ? v.trim() : undefined;
    const fiturId = Array.isArray(r.features) ? r.features : [];
    return {
      name: teksEn(mentah.name),
      tagline: teksEn(mentah.tagline),
      description: teksEn(mentah.description),
      // Fitur EN beda jumlah dari ID = basi; jatuh ke fitur ID.
      features:
        Array.isArray(mentah.features) && mentah.features.length === fiturId.length
          ? mentah.features.map(String)
          : undefined,
      // Harga EN diturunkan dari angka database yang sama dengan ID.
      priceLabel: labelHargaProduk(r),
      priceBeforeLabel: labelDariAngka(r.price_before_amount),
      priceStatusLabel: teksEn(r.price_status_label)
        ? teksEn(mentah.priceStatusLabel) ?? null
        : null,
    };
  };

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
        name: String(r.name || ''),
        tagline: String(r.tagline || ''),
        description: String(r.description || ''),
        priceLabel: labelHargaProduk(r),
        priceStatusLabel: (r.price_status_label as string) || null,
        priceBeforeLabel: labelDariAngka(r.price_before_amount),
        features: Array.isArray(r.features) ? r.features.map(String) : [],
        icon: (r.icon as string) || null,
        color: (r.color as string) || null,
        orderIndex: Number(r.order_index || 0),
        storeUrl,
        vercelUrl,
        status: String(r.status || ''),
        kodeProduk: (r.kode_produk as string) || null,
        imageUrl: urlAman(r.image_url),
        url: storeUrl || appLinks[appType] || vercelUrl || null,
        en: enUntuk(r),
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
