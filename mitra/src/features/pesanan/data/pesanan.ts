/**
 * Data Pesanan — satu-satunya jalur baca pesanan hardware Akun Kasol.
 *
 * Kontrak server (disiapkan sisi Mitra, menunggu skema Control dijalankan):
 * RPC `account_my_hardware_orders` (grant authenticated, pola
 * account_my_profile/account_my_apps) mengembalikan pesanan milik sesi
 * login — server mencocokkan global_identity_id dari auth.uid(), BUKAN
 * parameter dari client, supaya tidak bisa menunjuk pesanan orang lain.
 * Tabelnya `hardware_orders` (rancangan control/docs/
 * hardware-orders-schema.sql, belum dijalankan): global_identity_id +
 * buyer_wa (WA Akun Kasol) sebagai kaitan pesanan + garansi.
 *
 * Selama RPC/tabel belum ada, fungsi mengembalikan null dan UI
 * menampilkan keadaan jujur "belum aktif" — bukan daftar kosong palsu
 * dan bukan error merah (pola lib/account).
 */
import { accountClient, accountReady, rpcSafe } from '../../../lib/supabase-client';

export interface ItemPesanan {
  label: string;
  qty: number;
  unitPrice: number;
  /** Masa garansi snapshot saat beli (bulan); 0 = tidak tercatat. */
  garansiBulan: number;
  /** Nomor seri unit-unitnya bila sudah dicatat server. */
  serials: string[];
}

export interface PesananHardware {
  id: string;
  createdAt: string;
  status: string;
  items: ItemPesanan[];
  subtotal: number;
  shippingCost: number;
  payableAmount: number;
  uniqueCode: number | null;
  paymentMethod: string;
  shippingCourier: string;
  shippingResi: string;
  shippedAt: string;
  completedAt: string;
  /** Kode referral yang dipakai pembeli (pola ide_bisnis_orders). */
  referralCode: string;
  promoCode: string;
  /** Potongan yang diterima pembeli (diskon referral/promo). */
  discountAmount: number;
  // Fee pemilik kode TIDAK ditampilkan ke pembeli dan bukan angka
  // otoritatif di pesanan: fee dicatat server per item terverifikasi
  // lewat referral_record_verified_item (tier bulanan, cap
  // Rp300.000/item); referral_fee di pesanan hanya snapshot tampilan
  // untuk Control. Pemilik kode melihatnya di tab Ringkasan.
}

const num = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
const str = (v: unknown) => (typeof v === 'string' ? v : '');

function petakanItem(raw: unknown): ItemPesanan {
  const it = (raw ?? {}) as Record<string, unknown>;
  return {
    label: str(it.label) || str(it.nama) || str(it.hardware_id) || 'Produk hardware',
    qty: Math.max(1, num(it.qty) || 1),
    unitPrice: num(it.unit_price ?? it.unitPrice ?? it.harga),
    garansiBulan: num(it.garansi_bulan ?? it.garansiBulan),
    serials: Array.isArray(it.serial_numbers)
      ? it.serial_numbers.map((s) => str(s)).filter(Boolean)
      : [str(it.serial ?? it.serial_no ?? it.nomor_seri)].filter(Boolean),
  };
}

function petakanPesanan(raw: Record<string, unknown>): PesananHardware {
  const itemsRaw = Array.isArray(raw.items) ? raw.items : [];
  return {
    id: str(raw.id),
    createdAt: str(raw.created_at ?? raw.createdAt),
    status: str(raw.status) || 'menunggu_bayar',
    items: itemsRaw.map(petakanItem),
    subtotal: num(raw.subtotal),
    shippingCost: num(raw.shipping_cost ?? raw.shippingCost),
    payableAmount: num(raw.payable_amount ?? raw.payableAmount),
    uniqueCode: raw.unique_code == null ? null : num(raw.unique_code),
    paymentMethod: str(raw.payment_method ?? raw.paymentMethod),
    shippingCourier: str(raw.shipping_courier ?? raw.shippingCourier),
    shippingResi: str(raw.shipping_resi ?? raw.shippingResi),
    shippedAt: str(raw.shipped_at ?? raw.shippedAt),
    completedAt: str(raw.completed_at ?? raw.completedAt),
    referralCode: str(raw.referral_code ?? raw.referralCode),
    promoCode: str(raw.promo_code ?? raw.promoCode),
    discountAmount: num(raw.discount_amount ?? raw.discountAmount),
  };
}

/**
 * Riwayat pesanan hardware akun yang sedang login.
 * null = jalur pesanan belum aktif di server (RPC/tabel belum ada) atau
 * sesi tidak terbaca; [] = aktif dan memang belum ada pesanan.
 */
export async function pesananHardwareSaya(): Promise<PesananHardware[] | null> {
  const sb = accountClient();
  if (!sb || !accountReady) return null;
  const { data, error } = await rpcSafe<unknown>(sb, 'account_my_hardware_orders');
  if (error || data == null) return null;
  const rows = Array.isArray(data)
    ? data
    : Array.isArray((data as Record<string, unknown>).orders)
      ? ((data as Record<string, unknown>).orders as unknown[])
      : null;
  if (!rows) return null;
  return rows
    .filter((r): r is Record<string, unknown> => Boolean(r) && typeof r === 'object')
    .map(petakanPesanan);
}
