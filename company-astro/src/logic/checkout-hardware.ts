/**
 * checkout-hardware.ts — klien endpoint pesanan toko hardware.
 * Kontrak persis: docs/checkout-hardware-kontrak.md (koordinasi
 * Control). Endpoint server yang otoritatif: validasi ulang
 * harga/stok/varian/tayangToko/referral/promo/ongkir, kode unik,
 * reservasi stok, bukti privat. Client hanya mengirim
 * hardware_id+varian_id+qty (snapshot harga TIDAK dikirim),
 * data penerima, metode, kode referral/promo, idempotency_key,
 * dan access token Akun Kasol (server mengambil
 * global_identity_id + buyer_wa dari sesi, bukan ketikan bebas).
 * Tanpa PUBLIC_HARDWARE_ORDER_ENDPOINT tombol bayar mati jujur.
 */
import { sesiSekarang } from '../lib/account';
import {
  CHECKOUT_ONLINE_AKTIF,
  ENDPOINT_PESANAN_HARDWARE,
} from '../data/toko-hardware';
import type { ItemKeranjang } from './keranjang';

export { CHECKOUT_ONLINE_AKTIF, ENDPOINT_PESANAN_HARDWARE };

export interface DataPenerima {
  nama: string;
  alamat: string;
  kota: string;
  catatan: string;
}

export interface PesananHardware {
  id: string;
  status: string;
  subtotal: number;
  discount_amount: number;
  shipping_cost: number;
  unique_code: number | null;
  payable_amount: number;
  payment_method: string;
  payment_instructions?: string | null;
  payment_qris_url?: string | null;
  payment_account?: string | null;
  expires_at?: string | null;
}

export type HasilCheckout =
  | { ok: true; pesanan: PesananHardware }
  | { ok: false; kode: string; pesan: string };

const gagal = (kode: string, pesan: string): HasilCheckout => ({ ok: false, kode, pesan });

export function validasiPenerima(d: DataPenerima): string | null {
  if (d.nama.trim().length < 2) return 'Isi nama lengkap penerima.';
  if (d.alamat.trim().length < 8) return 'Isi alamat lengkap pengiriman.';
  if (d.kota.trim().length < 2) return 'Isi kota/kabupaten tujuan.';
  return null;
}

const kunciIdempoten = (): string => {
  const kunci = 'mks-checkout-hardware-idem';
  try {
    let ada = sessionStorage.getItem(kunci);
    if (!ada) {
      ada = crypto.randomUUID();
      sessionStorage.setItem(kunci, ada);
    }
    return ada;
  } catch {
    return crypto.randomUUID();
  }
};

export function resetIdempotenCheckout() {
  try {
    sessionStorage.removeItem('mks-checkout-hardware-idem');
  } catch {
    /* abaikan */
  }
}

async function tokenAkun(): Promise<string | null> {
  const sesi = await sesiSekarang().catch(() => null);
  return sesi?.access_token ?? null;
}

/** Sudah masuk Akun Kasol di origin Company? */
export const sudahMasukAkun = async (): Promise<boolean> =>
  (await tokenAkun()) != null;

export async function buatPesananHardware(input: {
  items: ItemKeranjang[];
  penerima: DataPenerima;
  metode: 'qris' | 'transfer';
  referralCode: string;
  promoCode: string;
}): Promise<HasilCheckout> {
  // Aktif/tidak diputuskan server Company (503 bila belum aktif).
  if (!input.items.length) return gagal('keranjang_kosong', 'Keranjang kosong.');
  const salah = validasiPenerima(input.penerima);
  if (salah) return gagal('data_tidak_lengkap', salah);
  const token = await tokenAkun();
  if (!token)
    return gagal(
      'belum_masuk',
      'Masuk Akun Kasol dulu — pesanan dan garansi tercatat di akunmu.',
    );
  try {
    const res = await fetch(ENDPOINT_PESANAN_HARDWARE, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        items: input.items.map((i) => ({
          hardware_id: i.hardwareId,
          varian_id: i.varianId,
          qty: i.qty,
        })),
        buyer_name: input.penerima.nama.trim(),
        buyer_address: [input.penerima.alamat.trim(), input.penerima.kota.trim()]
          .filter(Boolean)
          .join(', '),
        payment_method: input.metode,
        referral_code: input.referralCode.trim() || null,
        promo_code: input.promoCode.trim() || null,
        note: input.penerima.catatan.trim(),
        idempotency_key: kunciIdempoten(),
      }),
    });
    const data = (await res.json().catch(() => ({}))) as Record<string, any>;
    if (!res.ok || !data?.order?.id)
      return gagal(
        String(data?.error || data?.code || `http_${res.status}`),
        String(data?.message || 'Pesanan gagal dibuat. Coba lagi sebentar.'),
      );
    resetIdempotenCheckout();
    return { ok: true, pesanan: data.order as PesananHardware };
  } catch {
    return gagal('jaringan', 'Gagal menghubungi server pesanan. Periksa koneksi.');
  }
}

/** Upload bukti bayar privat ke endpoint pesanan yang sama. */
export async function unggahBuktiHardware(
  orderId: string,
  file: File,
): Promise<HasilCheckout> {
  // Aktif/tidak diputuskan server Company (503 bila belum aktif).
  const token = await tokenAkun();
  if (!token) return gagal('belum_masuk', 'Masuk Akun Kasol dulu.');
  void file;
  try {
    const res = await fetch(ENDPOINT_PESANAN_HARDWARE, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ action: 'proof', id: orderId }),
    });
    const data = (await res.json().catch(() => ({}))) as Record<string, any>;
    if (!res.ok || !data?.order?.id)
      return gagal(
        String(data?.error || data?.code || `http_${res.status}`),
        String(data?.message || 'Bukti bayar gagal diunggah. Coba lagi.'),
      );
    return { ok: true, pesanan: data.order as PesananHardware };
  } catch {
    return gagal('jaringan', 'Gagal menghubungi server pesanan. Periksa koneksi.');
  }
}
