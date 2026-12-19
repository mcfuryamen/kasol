/**
 * Pesanan lisensi (Modul Beli Lisensi) — verifikasi transfer admin.
 * Admin saja (gate di license.js / server.js, service role).
 * Skema: mitra/docs/beli-lisensi-schema.sql (BELUM dijalankan produksi).
 * Tabel/RPC belum ada -> error spesifik, UI menampilkan apa adanya.
 * Semua data dari Supabase; tidak ada data contoh/hardcode.
 */
const text = (v) => (typeof v === 'string' ? v : v == null ? '' : String(v));

const ORDER_FIELDS = [
  'id', 'global_identity_id', 'product_id', 'app_type', 'product_name',
  'price_amount', 'license_months', 'method', 'status', 'unique_code',
  'payable_amount', 'bukti_url', 'referral_code', 'promo_code',
  'discount_amount', 'discount_source', 'amount_before_discount',
  'created_at', 'updated_at',
].join(',');

export function makeLicenseOrdersCore({ supabaseUrl, serviceKey }) {
  const base = text(supabaseUrl).replace(/\/$/, '');
  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    'Content-Type': 'application/json',
  };

  const missingKind = (status, raw) => {
    if (/admin_verify_license_order|PGRST202|42883/i.test(raw)) return 'rpc';
    if (status === 404 || /PGRST205|42P01|does not exist|Could not find the table/i.test(raw)) return 'tabel';
    return '';
  };

  const rest = async (path, init = {}) => {
    if (!base || !serviceKey) {
      const err = new Error('Server Control belum punya akses Supabase (SUPABASE_URL / service key kosong), pesanan lisensi belum bisa dimuat.');
      err.code = 'supabase_belum_dikonfigurasi';
      err.status = 503;
      throw err;
    }
    const res = await fetch(`${base}/rest/v1${path}`, {
      ...init, headers: { ...headers, ...(init.headers || {}) },
      signal: AbortSignal.timeout(20_000),
    });
    const raw = await res.text();
    let json = null;
    try { json = raw ? JSON.parse(raw) : null; } catch { /* abaikan */ }
    if (!res.ok) {
      const kind = missingKind(res.status, raw);
      const err = new Error(
        kind === 'tabel'
          ? 'Tabel license_orders belum dibuat di Supabase. Jalankan skema beli lisensi (mitra/docs/beli-lisensi-schema.sql) dulu atas perintah Amin.'
          : kind === 'rpc'
            ? 'RPC admin_verify_license_order belum ada di Supabase. Jalankan skema beli lisensi (mitra/docs/beli-lisensi-schema.sql) dulu atas perintah Amin.'
            : `Supabase menolak permintaan pesanan lisensi (HTTP ${res.status}): ${raw.slice(0, 200)}`,
      );
      err.code = kind === 'tabel' ? 'tabel_belum_ada' : kind === 'rpc' ? 'rpc_belum_ada' : 'supabase';
      err.status = kind ? 503 : 502;
      throw err;
    }
    return json;
  };

  /* Bukti transfer di bucket privat license-proofs: admin membaca
     lewat signed URL service role (10 menit), best effort. */
  const signProof = async (path) => {
    const clean = text(path).trim().replace(/^\/+/, '');
    if (!clean) return '';
    try {
      const res = await fetch(`${base}/storage/v1/object/sign/license-proofs/${clean}`, {
        method: 'POST', headers,
        body: JSON.stringify({ expiresIn: 600 }),
        signal: AbortSignal.timeout(20_000),
      });
      if (!res.ok) return '';
      const json = await res.json().catch(() => null);
      const signed = text(json?.signedURL || json?.signedUrl);
      return signed ? `${base}/storage/v1${signed.startsWith('/') ? '' : '/'}${signed}` : '';
    } catch { return ''; }
  };

  const list = async () => {
    const orders = await rest(
      `/license_orders?select=${ORDER_FIELDS}&status=eq.menunggu_verifikasi&order=created_at.desc&limit=200`,
    );
    const rows = Array.isArray(orders) ? orders : [];
    const gids = [...new Set(rows.map((r) => text(r.global_identity_id)).filter(Boolean))];
    let identities = [];
    if (gids.length) {
      const inList = gids.map((g) => `"${g.replace(/"/g, '')}"`).join(',');
      identities = await rest(
        `/global_identities?select=id,display_name,phone_e164&id=in.(${encodeURIComponent(inList)})`,
      ).catch(() => []);
    }
    const byId = new Map((Array.isArray(identities) ? identities : []).map((g) => [text(g.id), g]));
    const out = [];
    for (const row of rows) {
      const g = byId.get(text(row.global_identity_id)) || {};
      out.push({
        ...row,
        buyer_name: text(g.display_name),
        buyer_phone: text(g.phone_e164),
        bukti_signed_url: await signProof(row.bukti_url),
      });
    }
    return { status: 200, json: { ok: true, rows: out } };
  };

  const verify = async (body) => {
    const orderId = text(body.order_id || body.id).trim();
    if (!orderId) {
      return { status: 400, json: { ok: false, error: 'pesanan_tidak_dikenal', message: 'Pesanan lisensi ini tidak dikenal. Muat ulang daftar lalu coba lagi.' } };
    }
    if (typeof body.approve !== 'boolean') {
      return { status: 400, json: { ok: false, error: 'keputusan_tidak_sah', message: 'Keputusan verifikasi harus Setujui atau Tolak.' } };
    }
    const note = text(body.note).trim();
    if (!body.approve && !note) {
      return { status: 400, json: { ok: false, error: 'alasan_wajib', message: 'Penolakan wajib disertai alasan, supaya pembeli tahu kenapa transfernya ditolak.' } };
    }
    const result = await rest('/rpc/admin_verify_license_order', {
      method: 'POST',
      body: JSON.stringify({ p_order_id: orderId, p_approve: body.approve, p_note: note || null }),
    });
    if (result && result.ok === false) {
      const messages = {
        not_found: 'Pesanan lisensi tidak ditemukan di Supabase. Muat ulang daftar, mungkin sudah diproses.',
        bad_status: 'Pesanan ini sudah tidak menunggu verifikasi. Muat ulang daftar untuk melihat status terbarunya.',
      };
      return {
        status: 409,
        json: { ok: false, error: text(result.code) || 'verifikasi_ditolak', message: messages[result.code] || 'Verifikasi ditolak server. Muat ulang daftar lalu coba lagi.' },
      };
    }
    return { status: 200, json: { ok: true, result } };
  };

  const handle = async (body = {}) => {
    try {
      switch (text(body.action)) {
        case 'list': return await list();
        case 'verify': return await verify(body);
        default:
          return { status: 400, json: { ok: false, error: 'aksi_tidak_dikenal', message: 'Aksi pesanan lisensi tidak dikenal.' } };
      }
    } catch (e) {
      return {
        status: e.status || 502,
        json: { ok: false, error: e.code || 'supabase', message: e.message || 'Pesanan lisensi belum bisa diproses.' },
      };
    }
  };

  return { handle };
}
