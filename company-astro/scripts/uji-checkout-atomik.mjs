/**
 * Uji stub checkout hardware atomik sisi Company (lokal, tanpa
 * jaringan/pesanan/email nyata). Jalankan:
 *   node scripts/uji-checkout-atomik.mjs
 * Node >= 23 men-strip tipe .ts; checkout-hardware-server.ts
 * tanpa import runtime.
 *
 * Stub Control/RPC meniru kontrak app_create_hardware_order
 * (control/docs/hardware-checkout-atomik.migration.sql):
 * idempotency dedupe, referral tidak valid ditolak, harga server
 * dari katalog stub (harga klien dimanipulasi diabaikan),
 * destination_id diteruskan, bukti susulan status/ kepemilikan.
 */
import assert from 'node:assert/strict';
import {
  bacaValidasiServerPesanan,
  bangunPayloadControlCreate,
  normalisasiIdempotencyKey,
  normalisasiKodeCheckout,
  normalisasiResponsControlCreate,
  pesanErrorCheckout,
  statusBisaBukti,
} from '../src/logic/checkout-hardware-server.ts';

let lolos = 0;
const uji = (nama, fn) => {
  fn();
  lolos += 1;
  console.log(`ok ${lolos} - ${nama}`);
};

const KUNCI = '123e4567-e89b-42d3-a456-426614174000';

/** Stub RPC atomik: satu pesanan per idempotency_key. */
function buatStubRpc() {
  const pesanan = new Map();
  const katalog = new Map([[1, { harga: 2_500_000, tayangToko: true }]]);
  let urutan = 0;
  return {
    jumlahPesanan: () => pesanan.size,
    create(payload) {
      if (pesanan.has(payload.idempotency_key)) {
        const lama = pesanan.get(payload.idempotency_key);
        return {
          ok: true, duplicate: true, order_id: lama.id,
          status: lama.status, payable_amount: lama.payable_amount,
          unique_code: lama.unique_code,
        };
      }
      if (payload.referral_code && payload.referral_code !== 'MKS-BAIK')
        return { ok: false, code: 'kode_invalid', reason: 'Kode referral tidak ditemukan.' };
      const subtotal = payload.items.reduce(
        (a, i) => a + katalog.get(i.hardware_id).harga * i.qty, 0);
      const discount = payload.referral_code ? Math.floor(subtotal * 0.05) : 0;
      urutan += 1;
      const order = {
        id: `00000000-0000-4000-8000-${String(urutan).padStart(12, '0')}`,
        status: 'menunggu_bayar',
        payable_amount: subtotal - discount + payload.shipping_cost + 123,
        unique_code: 123,
        shipping_destination_id: payload.shipping_destination_id,
      };
      pesanan.set(payload.idempotency_key, order);
      return {
        ok: true, order_id: order.id, status: order.status, subtotal,
        discount_amount: discount,
        discount_source: discount ? 'referral' : null,
        shipping_cost: payload.shipping_cost, unique_code: 123,
        payable_amount: order.payable_amount,
        reserved_until: '2026-12-22T00:00:00Z',
        shipping_destination_id: order.shipping_destination_id,
      };
    },
  };
}

const payloadDasar = (tambah = {}) =>
  bangunPayloadControlCreate({
    globalIdentityId: 'gid-1', buyerWa: '6281200000000',
    buyerName: 'Pembeli Uji', buyerAddress: 'Kartasura',
    items: [{ hardware_id: 1, varian_id: null, qty: 1 }],
    paymentMethod: 'qris', referralCode: null, promoCode: null,
    shipping: {
      destinationId: '57161', kurir: 'jne', layanan: 'REG',
      cost: 15000, courierLabel: 'JNE REG',
    },
    note: '', idempotencyKey: KUNCI, ...tambah,
  });

uji('idempotency key wajib UUID', () => {
  assert.equal(normalisasiIdempotencyKey(KUNCI), KUNCI);
  assert.equal(normalisasiIdempotencyKey('bukan-uuid'), null);
  assert.equal(normalisasiIdempotencyKey(null), null);
  assert.match(pesanErrorCheckout('idempotency_tidak_valid'), /tidak dibuat dobel/);
});

uji('kode referral/promo dinormalkan, bentuk aneh ditolak spesifik', () => {
  assert.deepEqual(normalisasiKodeCheckout(' mks-baik ', 'referral'),
    { ok: true, kode: 'MKS-BAIK' });
  assert.deepEqual(normalisasiKodeCheckout('', 'promo'), { ok: true, kode: null });
  const jelek = normalisasiKodeCheckout('kode <script>', 'promo');
  assert.equal(jelek.ok, false);
  assert.equal(jelek.error, 'promo_tidak_valid');
});

uji('payload whitelist: harga/diskon/total klien tidak diteruskan, destination_id terkirim', () => {
  const p = payloadDasar({ referralCode: 'MKS-BAIK' });
  assert.equal(p.shipping_destination_id, '57161');
  assert.equal(p.shipping_service, 'REG');
  assert.equal(p.shipping_courier, 'JNE REG');
  assert.equal(p.referral_code, 'MKS-BAIK');
  assert.equal('discount_amount' in p, false);
  assert.equal('subtotal' in p, false);
  assert.equal('payable_amount' in p, false);
});

uji('dobel submit idempotency sama = satu pesanan (stub RPC)', () => {
  const rpc = buatStubRpc();
  const a = normalisasiResponsControlCreate(rpc.create(payloadDasar()));
  const b = normalisasiResponsControlCreate(rpc.create(payloadDasar()));
  assert.equal(rpc.jumlahPesanan(), 1);
  assert.equal(a.order.id, b.order.id);
  assert.equal(b.order.duplicate, true);
});

uji('referral tidak valid ditolak spesifik, tanpa pesanan', () => {
  const rpc = buatStubRpc();
  const hasil = normalisasiResponsControlCreate(
    rpc.create(payloadDasar({ referralCode: 'MKS-ASAL' })));
  assert.equal(hasil.ok, false);
  assert.equal(hasil.error, 'kode_invalid');
  assert.match(hasil.message, /tidak ditemukan/);
  assert.equal(rpc.jumlahPesanan(), 0);
});

uji('harga client dimanipulasi diabaikan server stub', () => {
  const rpc = buatStubRpc();
  // Klien mencoba menyelipkan harga 1 rupiah; payload whitelist
  // Company membuangnya, stub menghitung dari katalog server.
  const p = payloadDasar();
  p.items = [{ hardware_id: 1, varian_id: null, qty: 1, unit_price: 1 }];
  const hasil = normalisasiResponsControlCreate(rpc.create(p));
  assert.equal(hasil.order.subtotal, 2_500_000);
  assert.equal(hasil.order.payable_amount, 2_500_000 + 15000 + 123);
});

uji('diskon hanya dari server + destination tersimpan terbaca', () => {
  const rpc = buatStubRpc();
  const hasil = normalisasiResponsControlCreate(
    rpc.create(payloadDasar({ referralCode: 'MKS-BAIK' })));
  assert.equal(hasil.order.discount_amount, 125_000);
  const validasi = bacaValidasiServerPesanan(hasil.order, {
    referralCode: 'MKS-BAIK', promoCode: null, destinationId: '57161',
  });
  assert.equal(validasi.discountAmount, 125_000);
  assert.equal(validasi.destinationTersimpan, true);
  assert.deepEqual(validasi.peringatan, []);
});

uji('server lama tanpa gemaan validasi = peringatan jujur, bukan pura-pura', () => {
  const validasi = bacaValidasiServerPesanan(
    { id: 'x', discount_amount: undefined },
    { referralCode: 'MKS-BAIK', promoCode: null, destinationId: '57161' });
  assert.equal(validasi.peringatan.length, 2);
  assert.match(validasi.peringatan[0], /belum tervalidasi server/);
  assert.match(validasi.peringatan[1], /belum tercatat otomatis/);
});

uji('bukti susulan: hanya status menunggu bukti yang boleh', () => {
  assert.equal(statusBisaBukti('menunggu_bayar'), true);
  assert.equal(statusBisaBukti('menunggu_verifikasi'), true);
  assert.equal(statusBisaBukti('terverifikasi'), false);
  assert.equal(statusBisaBukti('batal'), false);
  assert.match(pesanErrorCheckout('tidak_ada'), /tidak ditemukan di akunmu/);
});

console.log(`\n${lolos} uji lolos, 0 gagal (stub lokal, nol pesanan/email nyata).`);
