/**
 * Uji lokal logic murni pengingat stok/harga (tanpa jaringan).
 * Jalankan: node scripts/uji-pengingat-stok.mjs
 * Node >= 23 men-strip tipe .ts langsung; pengingat-stok.ts
 * hanya memakai sintaks tipe yang bisa di-strip, tanpa import.
 */
import assert from 'node:assert/strict';
import {
  produkKiniDariToko,
  rencanaPengingatStok,
  stokKiniProduk,
} from '../src/logic/pengingat-stok.ts';

let lolos = 0;
const uji = (nama, fn) => {
  fn();
  lolos += 1;
  console.log(`ok ${lolos} - ${nama}`);
};

const orang = (lebih = {}) => ({
  id: 'id-1',
  email: 'pembeli@contoh.id',
  produk_slug: 'mesin-a',
  produk_nama: 'Mesin A',
  harga_tercatat: 1_000_000,
  stok_tercatat: 5,
  ...lebih,
});
const produk = (lebih = {}) => ({
  slug: 'mesin-a',
  nama: 'Mesin A',
  tayangToko: true,
  hargaKini: 1_000_000,
  stokKini: 5,
  ...lebih,
});
const satu = (p, k) => rencanaPengingatStok([p], [k])[0];

uji('harga berubah -> kirim alasan harga_berubah', () => {
  const r = satu(orang(), produk({ hargaKini: 900_000 }));
  assert.equal(r.aksi, 'kirim');
  assert.deepEqual(r.alasan, ['harga_berubah']);
  assert.equal(r.perluBaseline, false);
  // Naik juga berubah, bukan hanya turun.
  assert.equal(satu(orang(), produk({ hargaKini: 1_100_000 })).aksi, 'kirim');
});

uji('stok 0 -> ada -> kirim alasan stok_tersedia', () => {
  const r = satu(orang({ stok_tercatat: 0 }), produk({ stokKini: 3 }));
  assert.equal(r.aksi, 'kirim');
  assert.deepEqual(r.alasan, ['stok_tersedia']);
});

uji('harga berubah + stok 0->ada -> kirim dua alasan', () => {
  const r = satu(
    orang({ stok_tercatat: 0 }),
    produk({ hargaKini: 900_000, stokKini: 2 }),
  );
  assert.equal(r.aksi, 'kirim');
  assert.deepEqual(r.alasan, ['harga_berubah', 'stok_tersedia']);
});

uji('baseline harga+stok null -> jangan kirim, tandai perluBaseline', () => {
  const r = satu(
    orang({ harga_tercatat: null, stok_tercatat: null }),
    produk({ hargaKini: 900_000, stokKini: 3 }),
  );
  assert.equal(r.aksi, 'baseline');
  assert.equal(r.perluBaseline, true);
  assert.deepEqual(r.alasan, []);
  // Kolom stok belum ada (undefined) diperlakukan sama: null.
  const tanpaKolom = orang({ harga_tercatat: null });
  delete tanpaKolom.stok_tercatat;
  assert.equal(satu(tanpaKolom, produk()).aksi, 'baseline');
});

uji('baseline sebagian null diisi diam-diam, dimensi lain tetap bisa kirim', () => {
  // Harga tercatat sama, stok belum tercatat -> baseline saja.
  const r = satu(orang({ stok_tercatat: null }), produk({ stokKini: 3 }));
  assert.equal(r.aksi, 'baseline');
  assert.equal(r.perluBaseline, true);
  // Harga berubah walau baseline stok null -> tetap kirim.
  const r2 = satu(
    orang({ stok_tercatat: null }),
    produk({ hargaKini: 900_000, stokKini: 3 }),
  );
  assert.equal(r2.aksi, 'kirim');
  assert.deepEqual(r2.alasan, ['harga_berubah']);
  // Harga belum tercatat, stok 0 -> ada -> kirim stok.
  const r3 = satu(
    orang({ harga_tercatat: null, stok_tercatat: 0 }),
    produk({ stokKini: 1 }),
  );
  assert.equal(r3.aksi, 'kirim');
  assert.deepEqual(r3.alasan, ['stok_tersedia']);
});

uji('produk tidak tayang -> lewati walau harga/stok berubah', () => {
  const r = satu(
    orang({ stok_tercatat: 0 }),
    produk({ tayangToko: false, hargaKini: 1, stokKini: 9 }),
  );
  assert.equal(r.aksi, 'lewati');
  assert.equal(r.sebabLewati, 'tidak_tayang');
  assert.equal(r.perluBaseline, false);
});

uji('harga sama stok sama -> lewati tidak_berubah', () => {
  const r = satu(orang(), produk());
  assert.equal(r.aksi, 'lewati');
  assert.equal(r.sebabLewati, 'tidak_berubah');
  // Stok turun tapi masih ada / jadi habis bukan pemicu.
  assert.equal(satu(orang(), produk({ stokKini: 0 })).aksi, 'lewati');
  assert.equal(satu(orang({ stok_tercatat: 0 }), produk({ stokKini: 0 })).aksi, 'lewati');
});

uji('produk hilang dari katalog -> lewati produk_hilang', () => {
  const r = rencanaPengingatStok([orang()], [produk({ slug: 'mesin-lain' })])[0];
  assert.equal(r.aksi, 'lewati');
  assert.equal(r.sebabLewati, 'produk_hilang');
  assert.equal(r.produk, null);
  assert.equal(rencanaPengingatStok([orang()], [])[0].sebabLewati, 'produk_hilang');
});

uji('harga/stok kini tidak diketahui tidak dikarang jadi pemicu', () => {
  assert.equal(satu(orang(), produk({ hargaKini: null, stokKini: null })).aksi, 'lewati');
  assert.equal(
    satu(orang({ stok_tercatat: 0 }), produk({ stokKini: null })).aksi,
    'lewati',
  );
  // Harga kini 0/invalid bukan harga valid.
  assert.equal(satu(orang(), produk({ hargaKini: 0 })).aksi, 'lewati');
  // Baseline harga 0 invalid diperlakukan belum tercatat.
  const r = satu(orang({ harga_tercatat: 0, stok_tercatat: 5 }), produk());
  assert.equal(r.aksi, 'baseline');
});

uji('stokKiniProduk: kolam varian + kolam produk sekali, satu sumber', () => {
  assert.equal(stokKiniProduk({ varian: [], stokTersedia: 7 }), 7);
  assert.equal(stokKiniProduk({ varian: [], stokTersedia: null }), null);
  assert.equal(stokKiniProduk({ varian: [{ stok: 2 }, { stok: 3 }], stokTersedia: null }), 5);
  // Semua varian berkolam sendiri: kolam produk tidak dobel hitung.
  assert.equal(stokKiniProduk({ varian: [{ stok: 2 }, { stok: 3 }], stokTersedia: 5 }), 5);
  // Ada varian tanpa baris sendiri: kolam produk dihitung sekali.
  assert.equal(stokKiniProduk({ varian: [{ stok: 2 }, { stok: null }], stokTersedia: 5 }), 7);
  // Bug lama: 3 varian null + stok produk 5 bukan 15.
  assert.equal(stokKiniProduk({ varian: [{ stok: null }, { stok: null }, { stok: null }], stokTersedia: 5 }), 5);
  assert.equal(stokKiniProduk({ varian: [{ stok: null }], stokTersedia: null }), null);
  assert.equal(stokKiniProduk({ varian: [{ stok: 0 }], stokTersedia: 0 }), 0);
});

uji('produkKiniDariToko: slug/nama/tayang/harga/stok terbawa', () => {
  const k = produkKiniDariToko(
    { slug: 'mesin-a', name: 'Mesin A', tayangToko: true, varian: [{ stok: 4 }], stokTersedia: null },
    { harga: 900_000, mulaiDari: true },
  );
  assert.deepEqual(k, {
    slug: 'mesin-a', nama: 'Mesin A', tayangToko: true,
    hargaKini: 900_000, mulaiDari: true, stokKini: 4,
  });
});

uji('banyak pendaftar: urutan masukan dipertahankan', () => {
  const hasil = rencanaPengingatStok(
    [
      orang({ id: 'a' }),
      orang({ id: 'b', produk_slug: 'hilang' }),
      orang({ id: 'c', stok_tercatat: 0 }),
    ],
    [produk({ stokKini: 2 })],
  );
  assert.deepEqual(hasil.map((r) => `${r.pendaftar.id}:${r.aksi}`), [
    'a:lewati', 'b:lewati', 'c:kirim',
  ]);
});

console.log(`\n${lolos} uji pengingat stok lolos`);
