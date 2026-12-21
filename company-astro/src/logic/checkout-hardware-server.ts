/**
 * checkout-hardware-server.ts — logika murni SERVER checkout
 * hardware (dipakai /api/hardware-orders, diuji unit lokal).
 * Tanpa env/fetch/secret di sini: pemanggil yang mengambil data
 * segar (katalog+stok, settings pembayaran) lalu menyerahkan
 * hasilnya ke fungsi-fungsi ini.
 */
import type { ProdukToko } from '../data/toko-hardware';

export interface ItemPesananServer {
  hardware_id: number | string;
  varian_id: number | string | null;
  qty: number;
}

export type HasilGuardStok =
  | { ok: true }
  | { ok: false; status: number; error: string; message: string };

/**
 * Guard stok tidak diketahui (anti oversell buta): item ditolak
 * bila stok efektifnya tidak diketahui — tidak ada varian.stok
 * DAN tidak ada baris stok publik produk (stokTersedia null).
 * Qty melebihi stok diketahui juga ditolak. Qty item duplikat
 * dijumlahkan per kolam stok: varian berstok sendiri kolamnya
 * sendiri; varian tanpa stok sendiri berbagi kolam stok produk.
 * Reservasi atomik tetap celah Control — guard ini hanya
 * mencegah pesanan dibuat saat stok sama sekali tidak diketahui
 * atau jelas tidak cukup pada saat dibaca segar.
 */
export function guardStokPesanan(
  items: ItemPesananServer[],
  produk: ProdukToko[],
): HasilGuardStok {
  const terpakai = new Map<string, number>();
  for (const item of items) {
    const p = produk.find((x) => String(x.id) === String(item.hardware_id));
    if (!p || !p.tayangToko)
      return {
        ok: false,
        status: 400,
        error: 'tidak_tayang',
        message: 'Salah satu produk tidak tayang di toko online.',
      };
    const varian =
      item.varian_id != null
        ? (p.varian.find((v) => String(v.id) === String(item.varian_id)) ?? null)
        : null;
    if (item.varian_id != null && !varian)
      return {
        ok: false,
        status: 400,
        error: 'varian_tidak_ditemukan',
        message: `Varian untuk ${p.name} tidak ditemukan di katalog segar. Muat ulang halaman.`,
      };
    const stok = varian?.stok ?? p.stokTersedia;
    if (stok == null)
      return {
        ok: false,
        status: 409,
        error: 'stok_belum_diketahui',
        message: `Stok ${p.name} belum diketahui, pesanan belum bisa dibuat online. Coba lagi nanti.`,
      };
    const kolam =
      varian && varian.stok != null
        ? `${p.id}::${varian.id}`
        : `${p.id}::produk`;
    const total = (terpakai.get(kolam) ?? 0) + item.qty;
    terpakai.set(kolam, total);
    if (total > stok)
      return {
        ok: false,
        status: 400,
        error: 'stok_habis',
        message:
          stok > 0
            ? `Stok ${p.name} tersisa ${stok}, tidak cukup untuk ${total} unit.`
            : `Stok ${p.name} habis.`,
      };
  }
  return { ok: true };
}

/** Instruksi bayar terstruktur dari settings (tanpa nilai karangan). */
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

const sebagaiObjek = (v: unknown): Record<string, unknown> => {
  if (typeof v === 'string') {
    try {
      const parsed = JSON.parse(v) as unknown;
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : {};
    } catch {
      return {};
    }
  }
  return v && typeof v === 'object' && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : {};
};

const teksSetting = (v: unknown): string | null => {
  const s =
    typeof v === 'string'
      ? v.trim()
      : typeof v === 'number' && Number.isFinite(v)
        ? String(v)
        : '';
  return s ? s.slice(0, 200) : null;
};

/**
 * Baris settings qris_url/bank_info -> instruksi terstruktur.
 * Bentuk settings (sama dengan checkout Ide Bisnis):
 * qris_url = { url }, bank_info = { bank, account_number,
 * account_name }. Data sebagian tidak ditampilkan sama sekali;
 * baris hilang/gagal dibaca = tersedia:false, bukan karangan.
 */
export function instruksiBayarDariSettings(rows: unknown): InstruksiBayar {
  const perKey = new Map<string, Record<string, unknown>>();
  if (Array.isArray(rows))
    for (const mentah of rows) {
      const r = sebagaiObjek(mentah);
      if (typeof r.key === 'string') perKey.set(r.key, sebagaiObjek(r.value));
    }
  const urlQrisMentah = teksSetting(perKey.get('qris_url')?.url);
  const imageUrl =
    urlQrisMentah && /^https:\/\//i.test(urlQrisMentah) ? urlQrisMentah : null;
  const bankMentah = perKey.get('bank_info') ?? {};
  const bank = teksSetting(bankMentah.bank);
  const nomor = teksSetting(bankMentah.account_number);
  const nama = teksSetting(bankMentah.account_name);
  const bankLengkap = Boolean(bank && nomor && nama);
  return {
    tersedia: Boolean(imageUrl || bankLengkap),
    qris: { tersedia: Boolean(imageUrl), image_url: imageUrl },
    bank: bankLengkap
      ? { tersedia: true, bank, account_number: nomor, account_name: nama }
      : { tersedia: false, bank: null, account_number: null, account_name: null },
  };
}

export const BUKTI_MAKS_BYTE = 5 * 1024 * 1024;

export type JenisGambarBukti = 'jpg' | 'png' | 'webp';

export const MIME_BUKTI: Record<JenisGambarBukti, string> = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

/** Jenis gambar dari magic bytes saja (bukan nama file/MIME klien). */
export function deteksiGambarBukti(bytes: Uint8Array): JenisGambarBukti | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff)
    return 'jpg';
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
    bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
  )
    return 'png';
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 && // RIFF
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50 // WEBP
  )
    return 'webp';
  return null;
}

export type HasilValidasiBukti =
  | { ok: true; jenis: JenisGambarBukti; mime: string }
  | { ok: false; status: number; error: string; message: string };

/**
 * Validasi file bukti: ukuran 1..5MB, MIME klien termasuk
 * jpg/png/webp, dan magic bytes cocok dengan keluarga MIME itu
 * (ekstensi path diambil dari magic bytes, bukan nama file).
 */
export function validasiFileBukti(input: {
  ukuran: number;
  mimeKlien: string;
  bytes: Uint8Array;
}): HasilValidasiBukti {
  if (!input.ukuran || input.ukuran > BUKTI_MAKS_BYTE)
    return {
      ok: false,
      status: 400,
      error: 'bukti_terlalu_besar',
      message: 'File bukti bayar maksimal 5 MB.',
    };
  const mime = input.mimeKlien.trim().toLowerCase();
  const jenisDariMime = (Object.keys(MIME_BUKTI) as JenisGambarBukti[]).find(
    (j) => MIME_BUKTI[j] === mime,
  );
  if (!jenisDariMime)
    return {
      ok: false,
      status: 400,
      error: 'bukti_format_salah',
      message: 'Bukti bayar harus gambar JPG, PNG, atau WebP.',
    };
  const jenis = deteksiGambarBukti(input.bytes);
  if (!jenis || jenis !== jenisDariMime)
    return {
      ok: false,
      status: 400,
      error: 'bukti_format_salah',
      message: 'Isi file bukan gambar JPG, PNG, atau WebP yang valid.',
    };
  return { ok: true, jenis, mime: MIME_BUKTI[jenis] };
}

/* ── Checkout atomik: idempotency, referral/promo, destination ──
 * Kontrak persis: docs/checkout-hardware-kontrak.md. Fungsi murni
 * di bawah adalah whitelist Company -> Control: harga/diskon/
 * ongkir/total dari klien TIDAK PERNAH diteruskan; diskon+fee+
 * total hanya hasil hitung server Control. */

export const UUID_CHECKOUT_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Idempotency key wajib UUID (client generate per percobaan). */
export function normalisasiIdempotencyKey(v: unknown): string | null {
  return typeof v === 'string' && UUID_CHECKOUT_RE.test(v.trim())
    ? v.trim().toLowerCase()
    : null;
}

export type HasilKodeCheckout =
  | { ok: true; kode: string | null }
  | { ok: false; status: number; error: string; message: string };

/**
 * Kode referral/promo apa adanya untuk divalidasi server Control
 * (hanya dibersihkan: trim + huruf besar; isi TIDAK dinilai di
 * Company). Kosong = null. Karakter aneh/terlalu panjang ditolak
 * spesifik sebelum diteruskan — bukan dinilai sah/tidak sah.
 */
export function normalisasiKodeCheckout(
  v: unknown,
  jenis: 'referral' | 'promo',
): HasilKodeCheckout {
  if (v == null) return { ok: true, kode: null };
  if (typeof v !== 'string')
    return {
      ok: false, status: 400,
      error: jenis === 'referral' ? 'referral_tidak_valid' : 'promo_tidak_valid',
      message: jenis === 'referral'
        ? 'Kode referral tidak valid. Periksa lagi kodenya atau kosongkan.'
        : 'Kode promo tidak valid. Periksa lagi kodenya atau kosongkan.',
    };
  const kode = v.trim().toUpperCase();
  if (!kode) return { ok: true, kode: null };
  if (kode.length > 32 || !/^[A-Z0-9][A-Z0-9_-]*$/.test(kode))
    return {
      ok: false, status: 400,
      error: jenis === 'referral' ? 'referral_tidak_valid' : 'promo_tidak_valid',
      message: jenis === 'referral'
        ? 'Kode referral tidak valid. Periksa lagi kodenya atau kosongkan.'
        : 'Kode promo tidak valid. Periksa lagi kodenya atau kosongkan.',
    };
  return { ok: true, kode };
}

export interface PilihanKirimServer {
  destinationId: string | null;
  kurir: string | null;
  layanan: string | null;
  /** Ongkir hasil hitung ulang server Company; 0 = fallback admin. */
  cost: number;
  courierLabel: string | null;
}

/**
 * Payload create Company -> Control (whitelist persis kontrak).
 * Sengaja TIDAK menerima/meneruskan subtotal, harga satuan,
 * discount_amount, payable_amount, shipping_cost mentah klien:
 * Control menghitung harga+diskon+fee+total dari katalog/kode di
 * server, Company hanya menyerahkan ongkir hasil hitung ulang
 * servernya sendiri. destination_id ikut disimpan di pesanan
 * (shipping_destination_id) walau ongkir fallback admin.
 */
export function bangunPayloadControlCreate(input: {
  globalIdentityId: string;
  buyerWa: string;
  buyerName: string;
  buyerAddress: string;
  items: ItemPesananServer[];
  paymentMethod: 'qris' | 'transfer';
  referralCode: string | null;
  promoCode: string | null;
  shipping: PilihanKirimServer | null;
  note: string;
  idempotencyKey: string;
}): Record<string, unknown> {
  return {
    action: 'create',
    global_identity_id: input.globalIdentityId,
    buyer_wa: input.buyerWa,
    buyer_name: input.buyerName,
    buyer_address: input.buyerAddress,
    items: input.items,
    payment_method: input.paymentMethod,
    referral_code: input.referralCode,
    promo_code: input.promoCode,
    shipping_destination_id: input.shipping?.destinationId ?? null,
    shipping_courier:
      input.shipping?.courierLabel ??
      (input.shipping?.kurir && input.shipping?.layanan
        ? `${input.shipping.kurir.toUpperCase()} ${input.shipping.layanan}`
        : null),
    shipping_service: input.shipping?.layanan ?? null,
    shipping_cost: input.shipping?.cost ?? 0,
    note: input.note,
    idempotency_key: input.idempotencyKey,
  };
}

export interface ValidasiServerPesanan {
  /** Diskon dari server (rupiah); null = server tidak mengembalikan. */
  discountAmount: number | null;
  referralStatus: string | null;
  promoStatus: string | null;
  destinationTersimpan: boolean | null;
  duplicate: boolean;
  /** Peringatan jujur bila server lama belum menggemakan validasi. */
  peringatan: string[];
}

const angkaServer = (v: unknown): number | null =>
  typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null;
const teksServer = (v: unknown): string | null =>
  typeof v === 'string' && v.trim() ? v.trim() : null;

/**
 * Baca hasil validasi server dari respons Control. Control kontrak
 * baru menggemakan discount_amount + referral_status/promo_status
 * + shipping_destination_id. Bila kode dikirim tapi gemaan tidak
 * ada (server lama), JANGAN pura-pura diskon diterapkan: beri
 * peringatan jujur untuk ditampilkan ke pembeli. Fee referral
 * tidak pernah ditampilkan ke pembeli (aturan ekosistem).
 */
export function bacaValidasiServerPesanan(
  order: Record<string, unknown> | null | undefined,
  dikirim: { referralCode: string | null; promoCode: string | null; destinationId: string | null },
): ValidasiServerPesanan {
  const o = order ?? {};
  const discountAmount = angkaServer(o.discount_amount);
  const referralStatus = teksServer(o.referral_status);
  const promoStatus = teksServer(o.promo_status);
  const destinationEcho = teksServer(o.shipping_destination_id);
  const peringatan: string[] = [];
  if (dikirim.referralCode && o.duplicate !== true && !referralStatus && discountAmount == null)
    peringatan.push(
      'Kode referral belum tervalidasi server, jadi diskon belum diterapkan pada pesanan ini. Admin akan mengonfirmasi sebelum kamu bayar.',
    );
  if (dikirim.promoCode && o.duplicate !== true && !promoStatus && discountAmount == null)
    peringatan.push(
      'Kode promo belum tervalidasi server, jadi diskon belum diterapkan pada pesanan ini. Admin akan mengonfirmasi sebelum kamu bayar.',
    );
  if (dikirim.destinationId && !destinationEcho)
    peringatan.push(
      'Tujuan pengiriman pilihanmu belum tercatat otomatis di pesanan. Admin akan mengonfirmasi alamat dan ongkir sebelum kamu bayar.',
    );
  return {
    discountAmount,
    referralStatus,
    promoStatus,
    destinationTersimpan: dikirim.destinationId
      ? destinationEcho === dikirim.destinationId
      : null,
    duplicate: o.duplicate === true,
    peringatan,
  };
}

/** Pesan pengunjung per kode error checkout (tanpa nama tabel/endpoint). */
export const PESAN_ERROR_CHECKOUT: Record<string, string> = {
  checkout_belum_aktif: 'Pembayaran online belum aktif.',
  wajib_akun_kasol: 'Masuk Akun Kasol dulu — pesanan dan garansi tercatat di akunmu.',
  data_kurang: 'Data penerima dan item keranjang wajib lengkap.',
  idempotency_tidak_valid:
    'Sesi checkout tidak valid. Muat ulang halaman lalu coba lagi — pesananmu tidak dibuat dobel.',
  referral_tidak_valid: 'Kode referral tidak valid. Periksa lagi kodenya atau kosongkan.',
  referral_tidak_ditemukan: 'Kode referral tidak ditemukan. Periksa lagi kodenya atau kosongkan.',
  referral_milik_sendiri: 'Kode referral milikmu sendiri tidak bisa dipakai untuk pesanan ini.',
  referral_sudah_dipakai:
    'Kode referral ini sudah pernah dipakai untuk pembelian pertamamu, jadi diskonnya tidak berlaku lagi.',
  promo_tidak_valid: 'Kode promo tidak valid. Periksa lagi kodenya atau kosongkan.',
  promo_tidak_ditemukan: 'Kode promo tidak ditemukan. Periksa lagi kodenya atau kosongkan.',
  promo_kedaluwarsa: 'Kode promo ini sudah kedaluwarsa. Kosongkan kodenya untuk melanjutkan.',
  promo_habis: 'Kuota kode promo ini sudah habis. Kosongkan kodenya untuk melanjutkan.',
  promo_belum_aktif:
    'Kode referral/promo belum bisa divalidasi server, jadi belum bisa dipakai. Kosongkan kodenya untuk melanjutkan.',
  stok_habis: 'Stok salah satu produk tidak cukup untuk jumlah yang kamu pesan.',
  stok_belum_diketahui: 'Stok belum diketahui, pesanan belum bisa dibuat online. Coba lagi nanti.',
  tidak_tayang: 'Salah satu produk tidak dijual online. Muat ulang halaman.',
  varian_tidak_ditemukan: 'Varian yang kamu pilih tidak ditemukan. Muat ulang halaman.',
  harga_belum: 'Harga salah satu produk belum ditetapkan. Coba lagi nanti.',
  proof_belum_aktif: 'Upload bukti bayar belum aktif.',
  status_tidak_bisa_bukti: 'Bukti bayar tidak bisa diunggah untuk status pesanan ini.',
  tidak_ada: 'Pesanan tidak ditemukan di akunmu.',
  kode_invalid: 'Kode referral/promo tidak valid. Periksa lagi kodenya atau kosongkan.',
  stok_belum_diisi: 'Stok salah satu produk belum diisi, pesanan belum bisa dibuat online. Coba lagi nanti.',
  ongkir_invalid: 'Ongkir tidak valid. Muat ulang halaman lalu coba lagi.',
  katalog_kosong: 'Katalog mesin belum tersedia. Coba lagi sebentar.',
  server: 'Server pesanan tidak terjangkau. Coba lagi sebentar.',
};

export function pesanErrorCheckout(kode: string, fallback?: string): string {
  return PESAN_ERROR_CHECKOUT[kode] || fallback || 'Pesanan gagal dibuat. Coba lagi sebentar.';
}

/** Status pesanan yang boleh menerima bukti bayar (termasuk susulan). */
export const STATUS_BISA_BUKTI = ['menunggu_bayar', 'menunggu_verifikasi'];
export const statusBisaBukti = (status: unknown): boolean =>
  STATUS_BISA_BUKTI.includes(String(status));

/**
 * Normalisasi respons create Control/RPC `app_create_hardware_order`
 * (SQL Control: control/docs/hardware-checkout-atomik.migration.sql,
 * lokal belum produksi). RPC mengembalikan bentuk datar
 * {ok, order_id, status, subtotal, discount_amount,
 * discount_source, shipping_cost, unique_code, payable_amount,
 * reserved_until, duplicate?} dan error {ok:false, code, reason}.
 * Endpoint Control lama mengembalikan {ok, order:{...}}. Keduanya
 * dinormalkan ke {ok, order:{id,...}} untuk UI; angka hanya dari
 * server, field yang tidak dikembalikan RPC (mis. duplicate tanpa
 * subtotal) dibiarkan null, tidak dikarang.
 */
export function normalisasiResponsControlCreate(
  data: Record<string, unknown> | null | undefined,
): { ok: boolean; order: Record<string, unknown> | null; error: string | null; message: string | null } {
  const d = data ?? {};
  if (d.ok === true) {
    const orderMentah =
      d.order && typeof d.order === 'object' && !Array.isArray(d.order)
        ? (d.order as Record<string, unknown>)
        : null;
    if (orderMentah?.id) return { ok: true, order: orderMentah, error: null, message: null };
    if (typeof d.order_id === 'string' && d.order_id)
      return {
        ok: true,
        error: null,
        message: null,
        order: {
          id: d.order_id,
          status: teksServer(d.status) ?? 'menunggu_bayar',
          subtotal: angkaServer(d.subtotal),
          discount_amount: angkaServer(d.discount_amount),
          discount_source: teksServer(d.discount_source),
          shipping_cost: angkaServer(d.shipping_cost),
          unique_code: angkaServer(d.unique_code),
          payable_amount: angkaServer(d.payable_amount),
          payment_method: teksServer(d.payment_method),
          reserved_until: teksServer(d.reserved_until),
          expires_at: teksServer(d.reserved_until),
          shipping_destination_id: teksServer(d.shipping_destination_id),
          referral_code: teksServer(d.referral_code),
          promo_code: teksServer(d.promo_code),
          duplicate: d.duplicate === true,
        },
      };
    return { ok: false, order: null, error: 'server', message: pesanErrorCheckout('server') };
  }
  const kode = teksServer(d.error) ?? teksServer(d.code) ?? 'server';
  const alasan = teksServer(d.message) ?? teksServer(d.reason);
  return {
    ok: false,
    order: null,
    error: kode,
    // reason RPC/validator adalah pesan pengunjung (mis. kode_invalid
    // spesifik dari referral_validate_code); kode dikenal memakai
    // pesan Company supaya konsisten + Inggris di klien.
    message:
      kode === 'kode_invalid' && alasan
        ? alasan
        : (PESAN_ERROR_CHECKOUT[kode] ?? alasan ?? pesanErrorCheckout(kode)),
  };
}
