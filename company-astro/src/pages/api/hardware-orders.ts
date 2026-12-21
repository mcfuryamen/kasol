/**
 * POST /api/hardware-orders — jalur aman checkout toko hardware.
 *
 * Browser TIDAK PERNAH memegang x-mesin-key / service key. Alur:
 *   browser (JWT Akun Kasol) -> endpoint server Company ini
 *   -> POST ctrl/api/hardware-orders action=create|proof
 *      dengan x-mesin-key dari env SERVER Company saja.
 *
 * Create (JSON): verifikasi JWT ke Supabase Auth, selesaikan
 * gid KANONIS current_global_identity_id() dari JWT pembeli
 * (gid != auth.uid — pembelian-lisensi-rpc Control; auth user
 * id mentah tidak pernah dipakai sebagai global_identity_id)
 * + buyer_wa dari akun (bukan ketikan bebas),
 * whitelist field, angka ongkir/diskon dari klien selalu diabaikan
 * (body.shipping hanya pilihan destination_id+kurir+layanan;
 * ongkir dihitung ulang server RajaOngkir, gagal = 0 fallback
 * konfirmasi admin), kirim kode referral/promo apa adanya untuk divalidasi
 * server Control/RPC app_create_hardware_order (diskon+fee server),
 * guard stok segar (stok tidak diketahui / qty melebihi stok
 * diketahui ditolak), lalu sesudah create sukses lampirkan
 * payment_instruction terstruktur dari settings bank_info/
 * qris_url (dibaca anon; gagal/kosong = tersedia:false jujur).
 *
 * Proof (multipart/form-data: order_id + file): upload privat ke
 * bucket Supabase 'bukti' lewat server Company saja memakai env
 * service key server (SUPABASE_SERVICE_ROLE_KEY /
 * SUPABASE_SECRET_KEY). Wajib JWT valid, pesanan milik gid
 * kanonis JWT (current_global_identity_id) dan status menunggu_bayar/
 * menunggu_verifikasi, file <=5MB jpg/png/webp (MIME + magic
 * bytes), path hardware/<order-id>/<uuid>.<ext>, lalu Control
 * action=proof dengan x-mesin-key + proof_path. Control gagal
 * -> file terunggah dihapus lagi.
 *
 * Aktif bersyarat: HARDWARE_CHECKOUT_AKTIF=1 DAN
 * HARDWARE_ORDER_MESIN_KEY (atau MESIN_ARTIKEL_KEY) terisi di env
 * server Vercel Company. Tanpa itu 503 checkout_belum_aktif dan
 * tombol bayar di UI mati jujur. Mengaktifkan = deploy atas
 * perintah Amin.
 */
import type { APIRoute } from 'astro';
import { daftarProdukToko } from '../../data/toko-hardware';
import { ambilPetaStokHardware } from '../../logic/stok-hardware';
import {
  bacaValidasiServerPesanan,
  bangunPayloadControlCreate,
  guardStokPesanan,
  instruksiBayarDariSettings,
  normalisasiIdempotencyKey,
  normalisasiKodeCheckout,
  normalisasiResponsControlCreate,
  pesanErrorCheckout,
  statusBisaBukti,
  validasiFileBukti,
  type InstruksiBayar,
} from '../../logic/checkout-hardware-server';
import {
  buatKlienOngkir,
  hitungBeratGram,
  parseBeratKemasanGram,
  pilihOpsiOngkir,
} from '../../logic/ongkir-server';
import type { ProdukToko } from '../../data/toko-hardware';

export const prerender = false;

const env = (nama: string): string =>
  (typeof process !== 'undefined' ? process.env?.[nama] : '') || '';

const ENDPOINT_CONTROL =
  env('HARDWARE_ORDER_ENDPOINT') || 'https://ctrl.kasirsolo.com/api/hardware-orders';
const MESIN_KEY = env('HARDWARE_ORDER_MESIN_KEY') || env('MESIN_ARTIKEL_KEY');
const SUPABASE_URL = (
  env('PUBLIC_SUPABASE_URL') || env('SUPABASE_URL') || env('NEXT_PUBLIC_SUPABASE_URL')
).replace(/\/$/, '');
const SUPABASE_ANON =
  env('PUBLIC_SUPABASE_ANON_KEY') ||
  env('SUPABASE_ANON_KEY') ||
  env('SUPABASE_PUBLISHABLE_KEY') ||
  env('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY');
/** Service key server saja — tidak pernah ke klien/log. */
const SUPABASE_SERVICE =
  env('SUPABASE_SERVICE_ROLE_KEY') || env('SUPABASE_SECRET_KEY');

export const checkoutAktifServer = (): boolean =>
  env('HARDWARE_CHECKOUT_AKTIF') === '1' && MESIN_KEY.length > 0;

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });

const teks = (v: unknown, maks = 500): string =>
  typeof v === 'string' ? v.trim().slice(0, maks) : '';

/**
 * Header kunci Supabase. Kunci format baru (sb_secret_… /
 * sb_publishable_…) hanya lewat apikey — bukan JWT, jangan
 * dikirim sebagai Bearer. JWT lama (service_role/anon) lewat
 * apikey + Authorization seperti pola Control.
 */
const headerKunci = (kunci: string): Record<string, string> =>
  kunci.startsWith('sb_')
    ? { apikey: kunci }
    : { apikey: kunci, Authorization: `Bearer ${kunci}` };

/**
 * ID item keranjang: hardware_id dari keranjang berupa ANGKA
 * (logic/keranjang.ts), varian_id bisa angka/string — teks()
 * menolak angka sehingga item sah ikut terbuang. Terima
 * number|string saja: angka harus integer positif yang aman,
 * string terbatas 64 karakter tanpa spasi/kontrol dan tidak
 * dipotong diam-diam (ID terpotong bisa menunjuk item lain).
 * Selain itu null.
 */
const idItemAman = (v: unknown): number | string | null => {
  if (typeof v === 'number')
    return Number.isSafeInteger(v) && v > 0 ? v : null;
  if (typeof v === 'string') {
    const s = v.trim();
    return s && s.length <= 64 && !/[\s\u0000-\u001f\u007f]/.test(s)
      ? s
      : null;
  }
  return null;
};

/**
 * Item pesanan ternormalisasi untuk diteruskan ke Control.
 * Item tanpa hardware_id valid dibuang; varian_id yang dikirim
 * tapi tidak valid menggugurkan item-nya (bukan diam-diam jadi
 * pesanan tanpa varian). Diekspor untuk uji unit lokal.
 */
export const normalisasiItemsPesanan = (
  itemsIn: unknown,
): { hardware_id: number | string; varian_id: number | string | null; qty: number }[] =>
  (Array.isArray(itemsIn) ? itemsIn.slice(0, 50) : []).flatMap((i: any) => {
    const hardware_id = idItemAman(i?.hardware_id);
    if (hardware_id === null) return [];
    const varianMentah = i?.varian_id;
    const adaVarian = !(
      varianMentah == null ||
      (typeof varianMentah === 'string' && !varianMentah.trim())
    );
    const varian_id = adaVarian ? idItemAman(varianMentah) : null;
    if (adaVarian && varian_id === null) return [];
    return [
      {
        hardware_id,
        varian_id,
        qty: Math.max(1, Math.min(99, Math.floor(Number(i?.qty) || 1))),
      },
    ];
  });

/**
 * Gid kanonis dari JWT pembeli via RPC
 * current_global_identity_id(). Respons PostgREST untuk fungsi
 * skalar text = string JSON / null. Bentuk lain/kosong/gagal
 * = null (tidak ditebak dari auth uid).
 */
async function gidKanonisDariJwt(token: string): Promise<string | null> {
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/rpc/current_global_identity_id`,
      {
        method: 'POST',
        headers: {
          apikey: SUPABASE_ANON,
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: '{}',
        signal: AbortSignal.timeout(10_000),
        cache: 'no-store',
      },
    );
    if (!res.ok) {
      console.warn(`[company] gid kanonis tidak terbaca: HTTP ${res.status}`);
      return null;
    }
    const data: unknown = await res.json().catch(() => null);
    const gid =
      typeof data === 'string'
        ? data.trim()
        : data && typeof data === 'object'
          ? teks(
              (data as Record<string, unknown>).current_global_identity_id ??
                (data as Record<string, unknown>).global_identity_id,
              128,
            )
          : '';
    return gid && gid.length <= 128 && !/[\s\u0000-\u001f\u007f]/.test(gid)
      ? gid
      : null;
  } catch {
    return null;
  }
}

/** Verifikasi JWT Akun Kasol; kembalikan gid kanonis + WA akun. */
async function akunDariJwt(
  req: Request,
): Promise<{ id: string; wa: string; token: string } | null> {
  const auth = req.headers.get('authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token || !SUPABASE_URL || !SUPABASE_ANON) return null;
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: { apikey: SUPABASE_ANON, Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return null;
    const user = (await res.json()) as Record<string, any>;
    if (!user?.id) return null;
    const email = teks(user.email);
    const waDariEmail = email.endsWith('@accounts.kasirsolo.local')
      ? email.split('@')[0].replace(/[^\d]/g, '')
      : '';
    const wa = (
      waDariEmail ||
      teks(user.phone).replace(/[^\d]/g, '') ||
      teks(user.user_metadata?.wa).replace(/[^\d]/g, '')
    ).trim();
    if (!wa) return null;
    // Gid kanonis Akun Kasol = current_global_identity_id()
    // (text), BUKAN auth.uid()/user.id — keduanya beda dan
    // pesanan ditulis RPC atomik dengan gid. Selesaikan dari
    // JWT pembeli sendiri; gagal/kosong = identitas tidak
    // terbukti, JANGAN jatuh ke auth uid mentah (pesanan/
    // bukti akan menempel ke identitas salah / pemilik sah
    // ditolak). Menunggu Control: grant execute fungsi ini
    // ke authenticated bila belum (docs/gid-stok-satu-sumber.md).
    const gid = await gidKanonisDariJwt(token);
    return gid ? { id: gid, wa, token } : null;
  } catch {
    return null;
  }
}

/** GET/POST REST Supabase anon (katalog, stok publik, settings). */
async function ambilAnon(
  path: string,
  init?: { method?: string; body?: string },
): Promise<unknown> {
  if (!SUPABASE_URL || !SUPABASE_ANON) return null;
  try {
    const res = await fetch(`${SUPABASE_URL}${path}`, {
      method: init?.method || 'GET',
      headers: {
        ...headerKunci(SUPABASE_ANON),
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: init?.body,
      signal: AbortSignal.timeout(10_000),
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

/**
 * Katalog + stok segar untuk guard stok. Berbeda dari etalase
 * (toko-hardware-live) TIDAK ada fallback katalog build: guard
 * harus membaca keadaan segar, katalog gagal dibaca = null
 * (pesanan ditolak stok_belum_diketahui, bukan lolos buta).
 * Stok: RPC publik hardware_stock_publik() dulu, fallback tabel
 * hardware_stock; keduanya gagal = peta kosong -> stok produk
 * null -> item tanpa varian.stok ditolak guard.
 */
async function produkSegarUntukGuard() {
  const [rowsKatalog, petaStok] = await Promise.all([
    ambilAnon('/rest/v1/site_content?select=value&key=eq.hardware'),
    // Jalur tunggal logic/stok-hardware; tidak terbaca = peta
    // kosong -> stok null -> guard menolak stok_belum_diketahui.
    ambilPetaStokHardware(ambilAnon),
  ]);
  const nilai = Array.isArray(rowsKatalog)
    ? (rowsKatalog[0] as { value?: unknown } | undefined)?.value
    : null;
  if (!Array.isArray(nilai) || !nilai.length) return null;
  return daftarProdukToko(nilai as any[], petaStok ?? new Map());
}

/**
 * Instruksi bayar resmi dari settings bank_info/qris_url
 * (policy payment read anon). Gagal/kosong = tersedia:false —
 * UI menampilkan jujur belum tersedia, tidak mengarang.
 */
async function ambilInstruksiBayar(): Promise<InstruksiBayar> {
  const rows = await ambilAnon(
    '/rest/v1/settings?select=key,value&key=in.(bank_info,qris_url)',
  );
  return instruksiBayarDariSettings(rows);
}

/** Panggil endpoint Control dengan x-mesin-key server. */
async function panggilControl(
  body: Record<string, unknown>,
  tokenPembeli?: string,
) {
  const res = await fetch(ENDPOINT_CONTROL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-mesin-key': MESIN_KEY,
      // JWT pembeli diteruskan server-ke-server (HTTPS) supaya
      // Control memanggil RPC app_create_hardware_order sebagai
      // authenticated pembeli (current_global_identity_id benar),
      // bukan service role. Token tidak pernah lewat URL/log.
      ...(tokenPembeli ? { Authorization: `Bearer ${tokenPembeli}` } : {}),
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(20_000),
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, any>;
  return { status: res.status, data };
}

/** Hasil hitung ongkir server untuk satu pilihan klien. */
interface HasilShippingServer {
  destinationId: string | null;
  kurir: string | null;
  layanan: string | null;
  cost: number;
  /** "KURIR LAYANAN" bila cocok; null bila fallback. */
  courierLabel: string | null;
  /** Alasan fallback; null bila ongkir server terpasang. */
  fallbackReason: string | null;
  fallbackMessage: string | null;
}

const PESAN_FALLBACK_ONGKIR: Record<string, string> = {
  ongkir_belum_aktif:
    'Ongkir otomatis belum aktif, ongkir dikonfirmasi admin. Jangan bayar dulu sampai total final dari admin.',
  ongkir_gagal:
    'Ongkir otomatis gagal dihitung, ongkir dikonfirmasi admin. Jangan bayar dulu sampai total final dari admin.',
  berat_belum_diketahui:
    'Berat kirim salah satu produk belum tercatat, ongkir dikonfirmasi admin. Jangan bayar dulu sampai total final dari admin.',
  pilihan_tidak_cocok:
    'Pilihan kurir/layanan tidak tersedia untuk tujuan ini, ongkir dikonfirmasi admin. Jangan bayar dulu sampai total final dari admin.',
  pilihan_tidak_valid:
    'Pilihan ongkir tidak valid, ongkir dikonfirmasi admin. Jangan bayar dulu sampai total final dari admin.',
};

const shippingFallback = (
  reason: string,
  pilihan?: { destinationId: string; kurir: string; layanan: string },
): HasilShippingServer => ({
  destinationId: pilihan?.destinationId ?? null,
  kurir: pilihan?.kurir ?? null,
  layanan: pilihan?.layanan ?? null,
  cost: 0,
  courierLabel: null,
  fallbackReason: reason,
  fallbackMessage: PESAN_FALLBACK_ONGKIR[reason] ?? PESAN_FALLBACK_ONGKIR.ongkir_gagal,
});

/**
 * Hitung ulang ongkir di server dari pilihan klien
 * body.shipping {destination_id, kurir, layanan}. Angka ongkir
 * dari klien TIDAK pernah dibaca. Katalog segar guard dipakai
 * ulang untuk berat (+ env ONGKIR_BERAT_KEMASAN_GRAM opsional).
 * Key kosong/gagal/tidak cocok/berat tidak diketahui -> cost 0
 * fallback konfirmasi admin, pesanan tetap jalan. Tanpa
 * shipping (null/tidak ada) -> null = perilaku lama persis.
 */
async function hitungShippingServer(
  shippingMentah: unknown,
  items: { hardware_id: number | string; varian_id: number | string | null; qty: number }[],
  produkSegar: ProdukToko[],
): Promise<HasilShippingServer | null> {
  if (shippingMentah == null) return null;
  if (typeof shippingMentah !== 'object' || Array.isArray(shippingMentah))
    return shippingFallback('pilihan_tidak_valid');
  const pilihan = shippingMentah as Record<string, unknown>;
  const destinationId =
    typeof pilihan.destination_id === 'number'
      ? String(pilihan.destination_id)
      : teks(pilihan.destination_id, 64);
  const kurir = teks(pilihan.kurir, 32);
  const layanan = teks(pilihan.layanan, 64);
  if (!destinationId || /[\s\u0000-\u001f\u007f]/.test(destinationId) || !kurir || !layanan)
    return shippingFallback('pilihan_tidak_valid');

  const klien = buatKlienOngkir({
    apiKey: env('RAJAONGKIR_API_KEY'),
    originId: env('RAJAONGKIR_ORIGIN_ID'),
  });
  const pilihanKirim = { destinationId, kurir, layanan };
  if (!klien.aktif) return shippingFallback('ongkir_belum_aktif', pilihanKirim);

  const kemasan = parseBeratKemasanGram(env('ONGKIR_BERAT_KEMASAN_GRAM'));
  const berat =
    kemasan == null ? null : hitungBeratGram(items, produkSegar, kemasan);
  if (berat == null) return shippingFallback('berat_belum_diketahui', pilihanKirim);

  const hasil = await klien.hitungOngkir({ destinationId, beratGram: berat });
  if (!hasil.ok) return shippingFallback(hasil.error, pilihanKirim);
  const cocok = pilihOpsiOngkir(hasil.opsi, kurir, layanan);
  if (!cocok) return shippingFallback('pilihan_tidak_cocok', pilihanKirim);
  return {
    destinationId,
    kurir,
    layanan,
    cost: cocok.ongkir,
    courierLabel: `${cocok.kurir.toUpperCase()} ${cocok.layanan}`,
    fallbackReason: null,
    fallbackMessage: null,
  };
}

async function buatPesanan(request: Request, akun: { id: string; wa: string }, tokenPembeli: string) {
  let body: Record<string, any>;
  try {
    body = (await request.json()) as Record<string, any>;
  } catch {
    return json(400, { ok: false, error: 'bad_json' });
  }
  if (body?.action === 'proof')
    return json(400, {
      ok: false,
      error: 'bukti_harus_multipart',
      message: 'Upload bukti bayar memakai form file (multipart), bukan JSON.',
    });
  if (body?.action && body.action !== 'create')
    return json(400, { ok: false, error: 'aksi_tidak_dikenal' });

  // Kode referral/promo diteruskan apa adanya untuk divalidasi
  // server Control/RPC atomik (diskon+fee dihitung server; harga/
  // total/diskon klien tidak pernah dibaca). Company hanya menolak
  // bentuk kode yang jelas tidak valid. Control yang belum
  // mendukung wajib menolak promo_belum_aktif SEBELUM pesanan/
  // reservasi dibuat (kontrak); respons sukses tanpa gemaan
  // validasi diberi peringatan jujur di bawah, bukan pura-pura.
  const referral = normalisasiKodeCheckout(body.referral_code, 'referral');
  if (!referral.ok)
    return json(referral.status, { ok: false, error: referral.error, message: referral.message });
  const promo = normalisasiKodeCheckout(body.promo_code, 'promo');
  if (!promo.ok)
    return json(promo.status, { ok: false, error: promo.error, message: promo.message });
  const idempotencyKey = normalisasiIdempotencyKey(body.idempotency_key);
  if (!idempotencyKey)
    return json(400, {
      ok: false,
      error: 'idempotency_tidak_valid',
      message: pesanErrorCheckout('idempotency_tidak_valid'),
    });

  const items = normalisasiItemsPesanan(body.items);
  const buyerName = teks(body.buyer_name, 120);
  if (!buyerName || !items.length)
    return json(400, {
      ok: false,
      error: 'data_kurang',
      message: 'Nama penerima dan item wajib.',
    });

  // Guard stok segar sebelum Control: stok tidak diketahui atau
  // qty melebihi stok diketahui = tolak (anti oversell buta).
  const produkSegar = await produkSegarUntukGuard();
  if (!produkSegar)
    return json(409, {
      ok: false,
      error: 'stok_belum_diketahui',
      message:
        'Katalog/stok segar belum terjangkau, stok belum diketahui. Coba lagi sebentar.',
    });
  const guard = guardStokPesanan(items, produkSegar);
  if (!guard.ok)
    return json(guard.status, {
      ok: false,
      error: guard.error,
      message: guard.message,
    });

  // Ongkir dihitung ulang server (pilihan klien saja yang
  // diterima; angka ongkir klien diabaikan). Gagal = 0 fallback
  // konfirmasi admin, pesanan tetap dibuat seperti sekarang.
  const shipping = await hitungShippingServer(body.shipping, items, produkSegar);

  try {
    const { status, data } = await panggilControl(
      bangunPayloadControlCreate({
        globalIdentityId: akun.id,
        buyerWa: akun.wa,
        buyerName,
        buyerAddress: teks(body.buyer_address, 500),
        items,
        paymentMethod: body.payment_method === 'transfer' ? 'transfer' : 'qris',
        referralCode: referral.kode,
        promoCode: promo.kode,
        shipping: shipping
          ? {
              destinationId: shipping.destinationId,
              kurir: shipping.kurir,
              layanan: shipping.layanan,
              cost: shipping.cost,
              courierLabel: shipping.courierLabel,
            }
          : null,
        note: teks(body.note, 500),
        idempotencyKey,
      }),
      tokenPembeli,
    );
    const ternormalisasi = normalisasiResponsControlCreate(data);
    if (ternormalisasi.ok && ternormalisasi.order?.id) {
      data.order = ternormalisasi.order;
      const payment_instruction = await ambilInstruksiBayar();
      const fallbackOngkir = shipping?.fallbackReason
        ? {
            shipping_fallback: true,
            shipping_fallback_reason: shipping.fallbackReason,
            shipping_fallback_message: shipping.fallbackMessage,
          }
        : {};
      const validasiServer = bacaValidasiServerPesanan(data.order, {
        referralCode: referral.kode,
        promoCode: promo.kode,
        destinationId: shipping?.destinationId ?? null,
      });
      return json(status, {
        ...data,
        ...fallbackOngkir,
        validasi_server: validasiServer,
        order: {
          ...data.order,
          payment_instruction,
          ...fallbackOngkir,
          validasi_server: validasiServer,
        },
        payment_instruction,
      });
    }
    return json(status >= 400 ? status : 400, {
      ok: false,
      error: ternormalisasi.error || 'server',
      message: ternormalisasi.message || pesanErrorCheckout('server'),
    });
  } catch {
    return json(502, {
      ok: false,
      error: 'server',
      message: 'Server pesanan tidak terjangkau. Coba lagi sebentar.',
    });
  }
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Upload bukti bayar privat: bucket 'bukti', path
 * hardware/<order-id>/<uuid>.<ext>. Hanya server Company yang
 * memegang service key; browser hanya mengirim file + JWT.
 */
async function unggahBukti(request: Request, akun: { id: string; wa: string }) {
  if (!SUPABASE_URL || !SUPABASE_SERVICE)
    return json(503, {
      ok: false,
      error: 'proof_belum_aktif',
      message: 'Upload bukti bayar belum aktif di server.',
    });

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json(400, { ok: false, error: 'bad_form' });
  }
  const orderId = teks(form.get('order_id'), 64);
  const file = form.get('file');
  if (!UUID_RE.test(orderId) || !(file instanceof File))
    return json(400, {
      ok: false,
      error: 'data_kurang',
      message: 'Pesanan dan file bukti wajib.',
    });
  if (!file.size || file.size > 5 * 1024 * 1024)
    return json(400, {
      ok: false,
      error: 'bukti_terlalu_besar',
      message: 'File bukti bayar maksimal 5 MB.',
    });
  const bytes = new Uint8Array(await file.arrayBuffer());
  const valid = validasiFileBukti({
    ukuran: file.size,
    mimeKlien: file.type,
    bytes,
  });
  if (!valid.ok)
    return json(valid.status, {
      ok: false,
      error: valid.error,
      message: valid.message,
    });

  // Kepemilikan + status pesanan via service key server.
  let pesanan: Record<string, any> | null = null;
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/hardware_orders?id=eq.${encodeURIComponent(orderId)}&select=id,global_identity_id,status&limit=1`,
      {
        headers: headerKunci(SUPABASE_SERVICE),
        signal: AbortSignal.timeout(10_000),
        cache: 'no-store',
      },
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const rows = (await res.json()) as Record<string, any>[];
    pesanan = Array.isArray(rows) ? (rows[0] ?? null) : null;
  } catch {
    return json(502, {
      ok: false,
      error: 'server',
      message: 'Server pesanan tidak terjangkau. Coba lagi sebentar.',
    });
  }
  // Bukan milik akun ini = perlakukan seperti tidak ada (tidak
  // membocorkan keberadaan pesanan orang lain).
  if (!pesanan || String(pesanan.global_identity_id) !== akun.id)
    return json(404, {
      ok: false,
      error: 'tidak_ada',
      message: 'Pesanan tidak ditemukan di akunmu.',
    });
  if (!statusBisaBukti(pesanan.status))
    return json(409, {
      ok: false,
      error: 'status_tidak_bisa_bukti',
      message: `Bukti bayar tidak bisa diunggah untuk pesanan berstatus ${String(pesanan.status)}.`,
    });

  const proofPath = `hardware/${orderId}/${crypto.randomUUID()}.${valid.jenis}`;
  const urlObjek = `${SUPABASE_URL}/storage/v1/object/bukti/${proofPath}`;
  try {
    const res = await fetch(urlObjek, {
      method: 'POST',
      headers: {
        ...headerKunci(SUPABASE_SERVICE),
        'Content-Type': valid.mime,
        'x-upsert': 'false',
      },
      body: bytes,
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
  } catch {
    return json(502, {
      ok: false,
      error: 'bukti_gagal_unggah',
      message: 'Bukti bayar gagal diunggah. Coba lagi sebentar.',
    });
  }

  // Catat ke pesanan lewat Control; gagal = hapus file lagi
  // supaya tidak ada bukti yatim di bucket privat.
  try {
    const { status, data } = await panggilControl({
      action: 'proof',
      id: orderId,
      proof_path: proofPath,
    });
    if (!data?.ok) throw Object.assign(new Error('control'), { status, data });
    return json(200, { ok: true, order: data.order ?? null, proof_path: proofPath });
  } catch (e: any) {
    await fetch(urlObjek, {
      method: 'DELETE',
      headers: headerKunci(SUPABASE_SERVICE),
      signal: AbortSignal.timeout(10_000),
    }).catch(() => {
      console.error('[checkout-hardware] hapus bukti yatim gagal:', proofPath);
    });
    if (e?.data)
      return json(e.status || 502, {
        ok: false,
        error: String(e.data.error || 'proof_gagal'),
        message: String(
          e.data.message || 'Bukti bayar gagal dicatat. Coba lagi sebentar.',
        ),
      });
    return json(502, {
      ok: false,
      error: 'server',
      message: 'Server pesanan tidak terjangkau. Coba lagi sebentar.',
    });
  }
}

export const POST: APIRoute = async ({ request }) => {
  if (!checkoutAktifServer())
    return json(503, {
      ok: false,
      error: 'checkout_belum_aktif',
      message: 'Pembayaran online belum aktif.',
    });

  // Same-site saja: Origin (bila ada) harus host yang sama.
  const origin = request.headers.get('origin');
  if (origin) {
    try {
      if (new URL(origin).host !== new URL(request.url).host)
        return json(403, { ok: false, error: 'origin_ditolak' });
    } catch {
      return json(403, { ok: false, error: 'origin_ditolak' });
    }
  }

  const akun = await akunDariJwt(request);
  if (!akun)
    return json(401, {
      ok: false,
      error: 'wajib_akun_kasol',
      message: 'Checkout wajib masuk Akun Kasol.',
    });

  const tipe = request.headers.get('content-type') || '';
  return tipe.includes('multipart/form-data')
    ? unggahBukti(request, akun)
    : buatPesanan(request, akun, akun.token);
};
