/**
 * checkout-hardware.ts — klien endpoint pesanan toko hardware.
 * Kontrak persis: docs/checkout-hardware-kontrak.md (koordinasi
 * Control). Endpoint server yang otoritatif: validasi ulang
 * harga/stok/varian/tayangToko/referral/promo/ongkir, kode unik,
 * reservasi stok, bukti privat. Client hanya mengirim
 * hardware_id+varian_id+qty (snapshot harga TIDAK dikirim),
 * data penerima, metode, idempotency_key (kode referral/promo
 * ditolak promo_belum_aktif sampai validasi diskon server ada),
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

export interface InstruksiBayar {
  tersedia: boolean;
  qris: { tersedia: boolean; image_url: string | null };
  bank: {
    tersedia: boolean;
    bank: string | null;
    account_number: string | null;
    account_name: string | null;
  };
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
  /** true/bentuk lain dari server: ongkir belum final, admin konfirmasi. */
  shipping_fallback?: boolean | string | null;
  payment_instruction?: InstruksiBayar | null;
  expires_at?: string | null;
}

/** Pilihan ongkir pembeli. Angka ongkir TIDAK dikirim ke checkout:
 * server menghitung ulang dari destination_id+kurir+layanan. */
export interface PilihanOngkir {
  destination_id: string | number;
  kurir: string;
  layanan: string;
  /** Hanya untuk tampilan ringkasan; dibuang saat kirim pesanan. */
  ongkir?: number;
  etd?: string;
}

export interface TujuanOngkir {
  id: string | number;
  label: string;
  zip_code?: string | null;
}

export interface OpsiOngkir {
  kurir: string;
  layanan: string;
  deskripsi: string;
  ongkir: number;
  etd: string;
}

export type HasilCariTujuan =
  | { ok: true; tujuan: TujuanOngkir[] }
  | { ok: false; kode: string; pesan: string; fallback: 'konfirmasi_admin' };

export type HasilHitungOngkir =
  | { ok: true; berat_gram: number; opsi: OpsiOngkir[] }
  | { ok: false; kode: string; pesan: string; fallback: 'konfirmasi_admin' };

const ENDPOINT_ONGKIR = '/api/ongkir';

async function panggilOngkir(body: Record<string, unknown>): Promise<Record<string, any>> {
  const token = await tokenAkun();
  const res = await fetch(ENDPOINT_ONGKIR, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, any>;
  if (!res.ok || data?.ok !== true)
    throw Object.assign(new Error(String(data?.message || 'Ongkir belum bisa dihitung otomatis.')), {
      kode: String(data?.error || data?.code || `http_${res.status}`),
    });
  return data;
}

const gagalOngkir = (e: unknown) => ({
  ok: false as const,
  kode: String((e as any)?.kode || 'jaringan'),
  pesan:
    e instanceof Error && e.message
      ? e.message
      : 'Ongkir belum bisa dihitung otomatis.',
  fallback: 'konfirmasi_admin' as const,
});

/** Cari tujuan kirim. Gagal/key kosong -> fallback konfirmasi admin. */
export async function cariTujuanOngkir(q: string): Promise<HasilCariTujuan> {
  try {
    const data = await panggilOngkir({ action: 'cari_tujuan', q: q.trim() });
    const tujuan = (Array.isArray(data.tujuan) ? data.tujuan : [])
      .filter((t: any) => t && (typeof t.id === 'string' || typeof t.id === 'number') && t.label)
      .map((t: any) => ({
        id: t.id,
        label: String(t.label),
        zip_code: t.zip_code != null ? String(t.zip_code) : null,
      }));
    return { ok: true, tujuan };
  } catch (e) {
    return gagalOngkir(e);
  }
}

/** Hitung opsi ongkir dari isi keranjang. Angka hanya dari server. */
export async function hitungOngkirCheckout(
  destinationId: string | number,
  items: ItemKeranjang[],
): Promise<HasilHitungOngkir> {
  try {
    const data = await panggilOngkir({
      action: 'hitung',
      destination_id: destinationId,
      items: items.map((i) => ({
        hardware_id: i.hardwareId,
        varian_id: i.varianId,
        qty: i.qty,
      })),
    });
    const opsi = (Array.isArray(data.opsi) ? data.opsi : [])
      .filter(
        (o: any) =>
          o && o.kurir && o.layanan && Number.isFinite(Number(o.ongkir)) && Number(o.ongkir) >= 0,
      )
      .map((o: any) => ({
        kurir: String(o.kurir),
        layanan: String(o.layanan),
        deskripsi: String(o.deskripsi || ''),
        ongkir: Number(o.ongkir),
        etd: String(o.etd || ''),
      }));
    if (!opsi.length)
      return {
        ok: false,
        kode: 'opsi_kosong',
        pesan: 'Belum ada opsi kurir untuk tujuan ini.',
        fallback: 'konfirmasi_admin',
      };
    return { ok: true, berat_gram: Number(data.berat_gram) || 0, opsi };
  } catch (e) {
    return gagalOngkir(e);
  }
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
  shipping?: PilihanOngkir | null;
}): Promise<HasilCheckout> {
  // Aktif/tidak diputuskan server Company (503 bila belum aktif).
  if (!input.items.length) return gagal('keranjang_kosong', 'Keranjang kosong.');
  // Referral/promo belum aktif (diskon server 0): tolak jelas di
  // klien juga, server menjawab promo_belum_aktif yang sama.
  if (input.referralCode.trim() || input.promoCode.trim())
    return gagal(
      'promo_belum_aktif',
      'Kode referral/promo belum aktif, jadi belum bisa dipakai dan tidak dicatat. Kosongkan kodenya untuk melanjutkan.',
    );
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
        // Hanya pilihan tujuan/kurir/layanan; angka ongkir
        // dihitung ulang server, tidak pernah dari klien.
        shipping: input.shipping
          ? {
              destination_id: input.shipping.destination_id,
              kurir: input.shipping.kurir,
              layanan: input.shipping.layanan,
            }
          : null,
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
    const pesanan = data.order as PesananHardware;
    if (pesanan.shipping_fallback == null && data.shipping_fallback != null)
      pesanan.shipping_fallback = data.shipping_fallback;
    if (!pesanan.payment_instruction && data.payment_instruction)
      pesanan.payment_instruction = data.payment_instruction as InstruksiBayar;
    return { ok: true, pesanan };
  } catch {
    return gagal('jaringan', 'Gagal menghubungi server pesanan. Periksa koneksi.');
  }
}

export type HasilBukti =
  | { ok: true; status: string }
  | { ok: false; kode: string; pesan: string };

/**
 * Upload bukti bayar privat (multipart) ke endpoint pesanan yang
 * sama: server Company memvalidasi kepemilikan pesanan, status,
 * ukuran/MIME/magic bytes, lalu menyimpan ke bucket privat.
 * Klien hanya pra-validasi ukuran/format supaya gagal cepat.
 */
export async function unggahBuktiHardware(
  orderId: string,
  file: File,
): Promise<HasilBukti> {
  const gagalBukti = (kode: string, pesan: string): HasilBukti => ({
    ok: false,
    kode,
    pesan,
  });
  if (!file.size || file.size > 5 * 1024 * 1024)
    return gagalBukti('bukti_terlalu_besar', 'File bukti bayar maksimal 5 MB.');
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
    return gagalBukti(
      'bukti_format_salah',
      'Bukti bayar harus gambar JPG, PNG, atau WebP.',
    );
  const token = await tokenAkun();
  if (!token) return gagalBukti('belum_masuk', 'Masuk Akun Kasol dulu.');
  const form = new FormData();
  form.set('order_id', orderId);
  form.set('file', file);
  try {
    const res = await fetch(ENDPOINT_PESANAN_HARDWARE, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    });
    const data = (await res.json().catch(() => ({}))) as Record<string, any>;
    if (!res.ok || !data?.ok)
      return gagalBukti(
        String(data?.error || data?.code || `http_${res.status}`),
        String(data?.message || 'Bukti bayar gagal diunggah. Coba lagi.'),
      );
    return {
      ok: true,
      status: String(data?.order?.status || 'menunggu_verifikasi'),
    };
  } catch {
    return gagalBukti('jaringan', 'Gagal menghubungi server pesanan. Periksa koneksi.');
  }
}
