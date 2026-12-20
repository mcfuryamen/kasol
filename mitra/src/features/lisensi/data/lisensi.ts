/**
 * Data Beli Lisensi — satu-satunya jalur RPC pesanan lisensi.
 * Kontrak server: draf mitra/docs/beli-lisensi-schema.sql +
 * format final supabase-perbaikan/lisensi-00-audit-dan-desain.md
 * (harga paket di products.license_price_annual /
 * license_price_lifetime, kunci paket tahunan|seumur_hidup,
 * licenses.package_key; license_packages dibuang fase contract).
 * Sinkron kontrak aplikasi (Amin via Laundry, 19 Des 2026):
 * app_submit_license_purchase di server adalah pembungkus
 * account_create_license_order(transfer_manual) + set bukti +
 * status menunggu_verifikasi pada tabel license_orders yang sama.
 * Mitra memakai jalur inti yang sama (buat pesanan -> payable +
 * kode unik -> unggah bukti license-proofs/<gid>/<order_id>/ ->
 * account_submit_license_proof), jadi satu jalur pesanan untuk
 * pembelian dari aplikasi maupun dashboard, tanpa dobel; metode
 * saldo_fee tetap khusus Mitra. Selama RPC belum ada, error-nya
 * spesifik jujur "modul belum aktif di server", bukan generik
 * dan bukan sukses palsu.
 */
import { accountClient, accountReady } from '../../../lib/supabase-client';

export type KunciPaket = 'tahunan' | 'seumur_hidup';

export interface PaketLisensi {
  key: KunciPaket;
  label: string;
  priceAmount: number;
  /** 12 = tahunan, null = seumur hidup. */
  licenseMonths: number | null;
}

/** Paket diturunkan dari kolom harga produk; null = tidak dijual. */
export function paketDariProduk(p: {
  licensePriceAnnual: number | null;
  licensePriceLifetime: number | null;
}): PaketLisensi[] {
  const daftar: PaketLisensi[] = [];
  if (p.licensePriceAnnual != null && p.licensePriceAnnual > 0)
    daftar.push({ key: 'tahunan', label: 'Tahunan', priceAmount: p.licensePriceAnnual, licenseMonths: 12 });
  if (p.licensePriceLifetime != null && p.licensePriceLifetime > 0)
    daftar.push({ key: 'seumur_hidup', label: 'Seumur Hidup', priceAmount: p.licensePriceLifetime, licenseMonths: null });
  return daftar;
}

export interface PesananLisensi {
  id: string;
  appType: string;
  productName: string;
  packageKey: string | null;
  packageLabel: string | null;
  priceAmount: number;
  licenseMonths: number | null;
  method: string;
  status: string;
  uniqueCode: number | null;
  payableAmount: number;
  rejectNote: string | null;
  proofPrefix: string;
  createdAt: string;
}

export interface InstruksiBayar {
  tersedia: boolean;
  qrisUrl: string | null;
  bank: { nama: string; nomor: string; atasNama: string } | null;
}

export interface HasilPesanan {
  ok: boolean;
  code?: string;
  reason?: string;
  orderId?: string;
  status?: string;
  payableAmount?: number;
  uniqueCode?: number | null;
  proofPrefix?: string;
  instruksi?: InstruksiBayar | null;
}

function petakanInstruksi(raw: unknown): InstruksiBayar | null {
  const d = (raw || {}) as Record<string, any>;
  if (!d || typeof d !== 'object') return null;
  const qris = d.qris || {};
  const bank = d.bank || {};
  return {
    tersedia: Boolean(d.tersedia),
    qrisUrl: qris.tersedia && qris.image_url ? String(qris.image_url) : null,
    bank: bank.tersedia
      ? { nama: String(bank.bank || ''), nomor: String(bank.account_number || ''), atasNama: String(bank.account_name || '') }
      : null,
  };
}

const BELUM_AKTIF =
  'Modul Beli Lisensi belum aktif di server — pesanan belum bisa dibuat. Coba lagi sesudah modulnya diaktifkan.';

function petakanError(error: { code?: string; message?: string } | null): HasilPesanan {
  const pesan = String(error?.message || '');
  if (error?.code === 'PGRST202' || /function .* does not exist|Could not find the function/i.test(pesan)) {
    return { ok: false, code: 'not_active', reason: BELUM_AKTIF };
  }
  return { ok: false, code: error?.code || 'rpc_failed', reason: pesan || 'Gagal menghubungi server.' };
}

export async function buatPesananLisensi(input: {
  productId: string;
  packageKey: KunciPaket;
  method: 'saldo_fee' | 'transfer_manual';
  referralCode?: string;
  promoCode?: string;
}): Promise<HasilPesanan> {
  const sb = accountClient();
  if (!sb || !accountReady) return { ok: false, code: 'not_ready', reason: 'Akun belum tersedia.' };
  const { data, error } = await sb.rpc('account_create_license_order', {
    p_product_id: input.productId,
    p_package_key: input.packageKey,
    p_method: input.method,
    p_referral_code: input.referralCode || null,
    p_promo_code: input.promoCode || null,
  });
  if (error) return petakanError(error);
  const d = (data || {}) as Record<string, unknown>;
  if (!d.ok) return { ok: false, code: String(d.code || ''), reason: String(d.reason || d.code || '') };
  return {
    ok: true,
    orderId: String(d.order_id || ''),
    status: String(d.status || ''),
    payableAmount: Number(d.payable_amount || 0),
    uniqueCode: d.unique_code == null ? null : Number(d.unique_code),
    proofPrefix: d.proof_prefix ? String(d.proof_prefix) : undefined,
    instruksi: petakanInstruksi(d.payment_instruction),
  };
}

/** Tujuan bayar transfer dari settings server; null = RPC belum aktif. */
export async function instruksiBayarLisensi(): Promise<InstruksiBayar | null> {
  const sb = accountClient();
  if (!sb || !accountReady) return null;
  const { data, error } = await sb.rpc('license_payment_instruction');
  if (error) return null;
  return petakanInstruksi(data);
}

const TIPE_BUKTI_OK = ['image/jpeg', 'image/png', 'image/webp'];
const MAKS_BUKTI = 5 * 1024 * 1024;

/**
 * Unggah bukti transfer ke bucket privat license-proofs pada path
 * <gid>/<order_id>/... (proofPrefix dari server), lalu catat lewat
 * RPC sampai status menunggu_verifikasi.
 */
export async function unggahBuktiLisensi(
  orderId: string,
  proofPrefix: string,
  file: File,
): Promise<HasilPesanan> {
  if (!TIPE_BUKTI_OK.includes(file.type)) {
    return { ok: false, code: 'bad_type', reason: 'Bukti harus gambar JPG, PNG, atau WEBP.' };
  }
  if (file.size > MAKS_BUKTI) {
    return { ok: false, code: 'too_big', reason: 'Bukti maksimal 5 MB. Kecilkan dulu gambarnya ya.' };
  }
  const sb = accountClient();
  if (!sb || !accountReady) return { ok: false, code: 'not_ready', reason: 'Akun belum tersedia.' };
  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const path = `${proofPrefix}/bukti-${Date.now()}.${ext}`;
  const up = await sb.storage.from('license-proofs').upload(path, file, {
    contentType: file.type,
    upsert: false,
  });
  if (up.error) {
    const pesan = String(up.error.message || '');
    if (/bucket not found/i.test(pesan)) return { ok: false, code: 'not_active', reason: BELUM_AKTIF };
    return { ok: false, code: 'upload_failed', reason: `Bukti gagal diunggah: ${pesan}` };
  }
  return kirimBuktiLisensi(orderId, path);
}

export async function kirimBuktiLisensi(orderId: string, buktiUrl: string): Promise<HasilPesanan> {
  const sb = accountClient();
  if (!sb || !accountReady) return { ok: false, code: 'not_ready', reason: 'Akun belum tersedia.' };
  const { data, error } = await sb.rpc('account_submit_license_proof', {
    p_order_id: orderId,
    p_bukti_url: buktiUrl,
  });
  if (error) return petakanError(error);
  const d = (data || {}) as Record<string, unknown>;
  if (!d.ok) return { ok: false, code: String(d.code || ''), reason: String(d.reason || d.code || '') };
  return { ok: true, status: String(d.status || '') };
}

/** null = RPC belum aktif/gagal (UI tampil jujur, bukan kosong palsu). */
export async function pesananLisensiSaya(): Promise<PesananLisensi[] | null> {
  const sb = accountClient();
  if (!sb || !accountReady) return null;
  const { data, error } = await sb.rpc('account_my_license_orders');
  if (error || !Array.isArray(data)) return null;
  return (data as Array<Record<string, unknown>>).map((r) => ({
    id: String(r.id || ''),
    appType: String(r.app_type || ''),
    productName: String(r.product_name || ''),
    packageKey: (r.package_key as string) ?? null,
    packageLabel: (r.package_label as string) ?? null,
    priceAmount: Number(r.price_amount || 0),
    licenseMonths: r.license_months == null ? null : Number(r.license_months),
    method: String(r.method || ''),
    status: String(r.status || ''),
    uniqueCode: r.unique_code == null ? null : Number(r.unique_code),
    payableAmount: Number(r.payable_amount || 0),
    rejectNote: (r.reject_note as string) ?? null,
    proofPrefix: String(r.proof_prefix || ''),
    createdAt: String(r.created_at || ''),
  }));
}
