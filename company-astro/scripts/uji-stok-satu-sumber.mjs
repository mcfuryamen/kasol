/**
 * Uji lokal stok hardware satu sumber + gid kanonis (tanpa jaringan).
 * Jalankan: node scripts/uji-stok-satu-sumber.mjs
 * Node >= 23 men-strip tipe .ts langsung; modul yang diuji hanya
 * memakai sintaks tipe yang bisa di-strip.
 */
import assert from 'node:assert/strict';
import {
  petaStokHardware,
  normalisasiProdukToko,
  stokEfektifProduk,
  stokVarian,
} from '../src/data/toko-hardware.ts';
import { ambilPetaStokHardware } from '../src/logic/stok-hardware.ts';

let lolos = 0;
const uji = (nama, fn) => {
  const r = fn();
  if (r instanceof Promise) return r.then(() => { lolos += 1; console.log(`ok ${lolos} - ${nama}`); });
  lolos += 1;
  console.log(`ok ${lolos} - ${nama}`);
};

const item = (lebih = {}) => ({
  id: 7, name: 'Mesin A', price: 1_000_000, image: '', gallery: [],
  desc: '', review: '', specs: [], inBox: [], weight: '', dimensions: '',
  category: 'ANDROID', tayangToko: true, ...lebih,
});

uji('peta RPC: product_key + stok_tersedia, null tidak masuk', () => {
  const peta = petaStokHardware([
    { product_key: '7', stok_tersedia: 5 },
    { product_key: '7:std', stok_tersedia: 2 },
    { product_key: '8', stok_tersedia: null },
  ]);
  assert.equal(peta.get('7'), 5);
  assert.equal(peta.get('7:std'), 2);
  assert.equal(peta.has('8'), false);
});

uji('peta tabel: on_hand - reserved; null = tidak diketahui, bukan 0', () => {
  const peta = petaStokHardware([
    { product_key: '7', stock_on_hand: 9, stock_reserved: 4 },
    { product_key: '8', stock_on_hand: null, stock_reserved: 0 },
    { product_key: '9', stock_on_hand: 3, stock_reserved: null },
  ]);
  assert.equal(peta.get('7'), 5);
  assert.equal(peta.has('8'), false);
  assert.equal(peta.has('9'), false);
});

uji('baris ganda se-kunci bernilai beda = ambigu, dibuang', () => {
  const peta = petaStokHardware([
    { product_key: '7', stok_tersedia: 5 },
    { product_key: '7', stok_tersedia: 3 },
    { product_key: '8', stok_tersedia: 4 },
    { product_key: '8', stok_tersedia: 4 },
  ]);
  assert.equal(peta.has('7'), false);
  assert.equal(peta.get('8'), 4);
});

uji('varian[].stok JSON dipensiunkan: tidak dibaca', () => {
  const p = normalisasiProdukToko(
    item({ varian: [{ id: 'std', label: 'Standar', harga: null, stok: 99 }] }),
    new Map(),
  );
  assert.equal(p.varian[0].stok, null);
  assert.equal(p.stokTersedia, null);
  assert.equal(p.statusStok, 'konfirmasi');
});

uji('kolam varian <id>:<varian> menang untuk variannya', () => {
  const p = normalisasiProdukToko(
    item({ varian: [
      { id: 'std', label: 'Standar', harga: null, stok: 99 },
      { id: 'pro', label: 'Pro', harga: null },
    ] }),
    new Map([['7', 5], ['7:std', 2]]),
  );
  assert.equal(stokVarian(p, p.varian[0]), 2);
  assert.equal(stokVarian(p, p.varian[1]), 5);
  assert.equal(p.statusStok, 'tersedia');
});

uji('stok efektif tanpa dobel hitung (bug 3 varian null + 5 = 15)', () => {
  assert.equal(stokEfektifProduk({
    varian: [{ stok: null }, { stok: null }, { stok: null }],
    stokTersedia: 5,
  }), 5);
  assert.equal(stokEfektifProduk({
    varian: [{ stok: 2 }, { stok: 3 }], stokTersedia: 5,
  }), 5);
  assert.equal(stokEfektifProduk({
    varian: [{ stok: 2 }, { stok: null }], stokTersedia: 5,
  }), 7);
  assert.equal(stokEfektifProduk({ varian: [], stokTersedia: null }), null);
  assert.equal(stokEfektifProduk({ varian: [{ stok: 0 }], stokTersedia: 0 }), 0);
});

uji('status habis hanya dari kolam diketahui 0', () => {
  const habis = normalisasiProdukToko(item(), new Map([['7', 0]]));
  assert.equal(habis.statusStok, 'habis');
  const tidakTahu = normalisasiProdukToko(item(), new Map());
  assert.equal(tidakTahu.statusStok, 'konfirmasi');
});

await uji('jalur tunggal: RPC array dipakai, tabel tidak dipanggil', async () => {
  const panggilan = [];
  const peta = await ambilPetaStokHardware(async (path) => {
    panggilan.push(path);
    return [{ product_key: '7', stok_tersedia: 5 }];
  });
  assert.equal(peta.get('7'), 5);
  assert.equal(panggilan.length, 1);
  assert.match(panggilan[0], /hardware_stock_publik/);
});

await uji('jalur tunggal: RPC kosong sah, tidak fallback', async () => {
  let n = 0;
  const peta = await ambilPetaStokHardware(async () => { n += 1; return []; });
  assert.equal(peta.size, 0);
  assert.equal(n, 1);
});

await uji('jalur tunggal: RPC gagal -> fallback tabel; dua-duanya gagal -> null', async () => {
  const peta = await ambilPetaStokHardware(async (path) =>
    path.includes('/rpc/') ? null : [{ product_key: '7', stock_on_hand: 4, stock_reserved: 1 }]);
  assert.equal(peta.get('7'), 3);
  const gagal = await ambilPetaStokHardware(async () => null);
  assert.equal(gagal, null);
});

console.log(`\n${lolos} uji lolos`);
