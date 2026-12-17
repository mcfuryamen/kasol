/**
 * POST /api/hardware-orders — jalur aman checkout toko hardware.
 *
 * Browser TIDAK PERNAH memegang x-mesin-key. Alur:
 *   browser (JWT Akun Kasol) -> endpoint server Company ini
 *   -> POST ctrl/api/hardware-orders action=create
 *      dengan x-mesin-key dari env SERVER Company saja.
 *
 * Server Company: verifikasi JWT ke Supabase Auth, ambil
 * global_identity_id + buyer_wa dari akun (bukan ketikan bebas),
 * whitelist field, paksa shipping_cost/discount_amount = 0 dari
 * klien (ongkir + validasi referral/promo penuh belum ada di
 * server Control — klien tidak boleh menentukan diskon/ongkir).
 *
 * Aktif bersyarat: HARDWARE_CHECKOUT_AKTIF=1 DAN
 * HARDWARE_ORDER_MESIN_KEY (atau MESIN_ARTIKEL_KEY) terisi di env
 * server Vercel Company. Tanpa itu 503 checkout_belum_aktif dan
 * tombol bayar di UI mati jujur. Mengaktifkan = deploy atas
 * perintah Amin.
 */
import type { APIRoute } from 'astro';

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

/** Verifikasi JWT Akun Kasol; kembalikan id + WA akun. */
async function akunDariJwt(
  req: Request,
): Promise<{ id: string; wa: string } | null> {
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
    return wa ? { id: String(user.id), wa } : null;
  } catch {
    return null;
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

  let body: Record<string, any>;
  try {
    body = (await request.json()) as Record<string, any>;
  } catch {
    return json(400, { ok: false, error: 'bad_json' });
  }

  // Bukti bayar: action proof di Control masih admin-only dan
  // belum ada jalur upload privat — jangan pura-pura aktif.
  if (body?.action === 'proof')
    return json(501, {
      ok: false,
      error: 'proof_belum_aktif',
      message: 'Upload bukti bayar belum aktif.',
    });
  if (body?.action && body.action !== 'create')
    return json(400, { ok: false, error: 'aksi_tidak_dikenal' });

  const items = normalisasiItemsPesanan(body.items);
  const buyerName = teks(body.buyer_name, 120);
  if (!buyerName || !items.length)
    return json(400, {
      ok: false,
      error: 'data_kurang',
      message: 'Nama penerima dan item wajib.',
    });

  try {
    const res = await fetch(ENDPOINT_CONTROL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-mesin-key': MESIN_KEY,
      },
      body: JSON.stringify({
        action: 'create',
        global_identity_id: akun.id,
        buyer_wa: akun.wa,
        buyer_name: buyerName,
        buyer_address: teks(body.buyer_address, 500),
        items,
        payment_method: body.payment_method === 'transfer' ? 'transfer' : 'qris',
        referral_code: teks(body.referral_code, 64) || null,
        promo_code: teks(body.promo_code, 64) || null,
        // Ongkir + diskon TIDAK dari klien: server Control belum
        // menghitung ongkir/validasi referral penuh, jadi 0 jujur
        // sampai perhitungan server ada.
        shipping_cost: 0,
        discount_amount: 0,
        note: teks(body.note, 500),
        idempotency_key: teks(body.idempotency_key, 128) || null,
      }),
      signal: AbortSignal.timeout(20_000),
    });
    const data = (await res.json().catch(() => ({}))) as Record<string, any>;
    return json(res.status, data);
  } catch {
    return json(502, {
      ok: false,
      error: 'server',
      message: 'Server pesanan tidak terjangkau. Coba lagi sebentar.',
    });
  }
};
