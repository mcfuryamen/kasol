/**
 * Pesanan toko online hardware — prinsip Ide Bisnis.
 * Aksi: create (checkout website server-to-server), list,
 * verify, ship, cancel (admin Control).
 * Harga divalidasi ulang dari site_content.hardware; klien tidak
 * menentukan harga. Kode unik 3 digit, payable = total + kode.
 */
const text = (v) => (typeof v === 'string' ? v : v == null ? '' : String(v));
const num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };

export function makeHardwareOrdersCore({ supabaseUrl, serviceKey }) {
  const base = text(supabaseUrl).replace(/\/$/, '');
  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    'Content-Type': 'application/json',
  };
  const rest = async (path, init = {}) => {
    const res = await fetch(`${base}/rest/v1${path}`, {
      ...init, headers: { ...headers, ...(init.headers || {}) },
      signal: AbortSignal.timeout(20_000),
    });
    const raw = await res.text();
    let json = null;
    try { json = raw ? JSON.parse(raw) : null; } catch { /* abaikan */ }
    if (!res.ok) throw new Error(`Supabase HTTP ${res.status}: ${raw.slice(0, 200)}`);
    return json;
  };

  const create = async (body) => {
    const buyerWa = text(body.buyer_wa).replace(/[^\d+]/g, '');
    const itemsIn = Array.isArray(body.items) ? body.items : [];
    if (!body.global_identity_id) {
      return { status: 401, json: { ok: false, error: 'wajib_akun_kasol', message: 'Checkout wajib masuk Akun Kasol.' } };
    }
    if (!text(body.buyer_name).trim() || !buyerWa || !itemsIn.length) {
      return { status: 400, json: { ok: false, error: 'data_kurang', message: 'Nama, WA Akun Kasol, dan item wajib.' } };
    }
    if (body.idempotency_key) {
      const dup = await rest(`/hardware_orders?idempotency_key=eq.${encodeURIComponent(text(body.idempotency_key))}&select=*&limit=1`);
      if (dup?.length) return { status: 200, json: { ok: true, order: dup[0], duplicate: true } };
    }
    const rows = await rest('/site_content?key=eq.hardware&select=value&limit=1');
    const catalog = Array.isArray(rows?.[0]?.value) ? rows[0].value : [];
    const items = [];
    let subtotal = 0;
    for (const want of itemsIn) {
      const hw = catalog.find((h) => text(h.id) === text(want.hardware_id));
      if (!hw || hw.tayangToko !== true) {
        return { status: 400, json: { ok: false, error: 'tidak_tayang', message: `Hardware ${text(want.hardware_id)} tidak tayang di toko.` } };
      }
      const varian = (Array.isArray(hw.varian) ? hw.varian : [])
        .find((v) => text(v.id) === text(want.varian_id));
      const qty = Math.max(1, Math.min(99, Math.floor(num(want.qty) || 1)));
      const unitPrice = varian?.harga != null ? num(varian.harga) : num(hw.price);
      if (!unitPrice) {
        return { status: 400, json: { ok: false, error: 'harga_belum', message: `Harga ${text(hw.name)} belum ditetapkan.` } };
      }
      if (varian?.stok != null && num(varian.stok) < qty) {
        return { status: 400, json: { ok: false, error: 'stok_habis', message: `Stok ${text(hw.name)} tidak cukup.` } };
      }
      subtotal += unitPrice * qty;
      items.push({
        hardware_id: text(hw.id), varian_id: text(varian?.id),
        label: `${text(hw.name)}${varian?.label ? ` — ${text(varian.label)}` : ''}`,
        qty, unit_price: unitPrice,
        garansi_bulan: hw.garansiBulan ?? null, serial_numbers: [],
      });
    }
    const shipping = Math.max(0, Math.floor(num(body.shipping_cost)));
    const discount = Math.max(0, Math.floor(num(body.discount_amount)));
    const beforeDiscount = subtotal + shipping;
    const uniqueCode = 100 + Math.floor(Math.random() * 900);
    const payable = Math.max(0, beforeDiscount - discount) + uniqueCode;
    const inserted = await rest('/hardware_orders', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify([{
        global_identity_id: body.global_identity_id || null,
        buyer_name: text(body.buyer_name).trim(), buyer_wa: buyerWa,
        buyer_address: text(body.buyer_address).trim(),
        items, subtotal, shipping_cost: shipping,
        shipping_courier: text(body.shipping_courier).trim(),
        unique_code: uniqueCode, payable_amount: payable,
        payment_method: body.payment_method === 'transfer' ? 'transfer' : 'qris',
        status: 'menunggu_bayar',
        referral_code: text(body.referral_code).trim() || null,
        promo_code: text(body.promo_code).trim() || null,
        discount_amount: discount,
        discount_source: text(body.discount_source).trim() || null,
        amount_before_discount: beforeDiscount,
        idempotency_key: text(body.idempotency_key).trim() || null,
      }]),
    });
    return { status: 200, json: { ok: true, order: inserted?.[0] ?? null } };
  };

  const patch = async (id, fields) => {
    const rows = await rest(`/hardware_orders?id=eq.${encodeURIComponent(id)}`, {
      method: 'PATCH', headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ ...fields, updated_at: new Date().toISOString() }),
    });
    if (!rows?.length) return { status: 404, json: { ok: false, error: 'tidak_ada' } };
    return { status: 200, json: { ok: true, order: rows[0] } };
  };

  const handle = async (body = {}) => {
    try {
      switch (text(body.action)) {
        case 'create': return await create(body);
        case 'list': {
          const rows = await rest('/hardware_orders?select=*&order=created_at.desc&limit=100');
          return { status: 200, json: { ok: true, orders: rows ?? [] } };
        }
        case 'verify':
          return await patch(text(body.id), {
            status: 'terverifikasi', verified_at: new Date().toISOString(),
            verified_by: text(body.verified_by) || 'admin',
            ...(body.items ? { items: body.items } : {}),
          });
        case 'ship':
          return await patch(text(body.id), {
            status: 'dikirim', shipped_at: new Date().toISOString(),
            shipping_courier: text(body.shipping_courier).trim(),
            shipping_resi: text(body.shipping_resi).trim(),
          });
        case 'proof':
          return await patch(text(body.id), {
            status: 'menunggu_verifikasi',
            proof_path: text(body.proof_path).trim(),
            proof_uploaded_at: new Date().toISOString(),
          });
        case 'cancel':
          return await patch(text(body.id), {
            status: 'batal', cancelled_at: new Date().toISOString(),
            cancel_reason: text(body.cancel_reason).trim(),
          });
        default:
          return { status: 400, json: { ok: false, error: 'aksi_tidak_dikenal' } };
      }
    } catch (e) {
      return { status: 502, json: { ok: false, error: 'server', message: e instanceof Error ? e.message : 'Gagal.' } };
    }
  };
  return { handle };
}
