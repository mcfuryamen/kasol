/**
 * Uji gerbang validasi katalog (fixture lokal, tanpa sentuh data produksi):
 * data rusak struktural harus gagal spesifik koleksi+field+penyebab,
 * data berbentuk produksi (termasuk field opsional kosong) harus lolos.
 * Jalankan: node scripts/uji-validasi-katalog.mjs
 */
import {
  validasiProduk,
  validasiSiteContent,
  validasiBlueprint,
  validasiPaketan,
  GalatValidasiKatalog,
} from '../src/logic/validasi-katalog.ts';

let lolos = 0;
let gagalUji = 0;
const harusLolos = (nama, fn) => {
  try { fn(); lolos++; console.log(`LOLOS  ${nama}`); }
  catch (e) { gagalUji++; console.log(`GAGAL  ${nama} — mestinya lolos: ${e.message}`); }
};
const harusGagal = (nama, fn, potongan) => {
  try {
    fn();
    gagalUji++; console.log(`GAGAL  ${nama} — mestinya ditolak gerbang`);
  } catch (e) {
    const ok = e instanceof GalatValidasiKatalog && potongan.every((p) => e.message.includes(p));
    if (ok) { lolos++; console.log(`LOLOS  ${nama} -> ${e.message}`); }
    else { gagalUji++; console.log(`GAGAL  ${nama} — pesan tidak spesifik: ${e.message}`); }
  }
};

// Bentuk seperti produksi saat ini: harga null, tayangToko belum
// diisi, EN belum diisi, draft blueprint belum lengkap = lolos.
harusLolos('data bentuk produksi', () => {
  validasiProduk([{ id: '1', app_type: 'rosok', name: 'Kasir Rosok', tagline: '', description: 'x', license_price_annual: null, license_price_lifetime: 150000, price_amount: null, features: ['a'] }]);
  validasiSiteContent({
    projects: [{ title: 'T', client: 'C', city: 'Solo', en: { title: 'T EN' } }],
    services: [{ title: 'S', desc: 'D' }],
    hardware: [{ id: 1, name: 'MKS', price: 1000, category: 'ANDROID', specs: [], inBox: [], gallery: [] }],
    cities: [{ slug: 'solo', name: 'Solo', type: 'Kandang' }],
    cityInfo: { solo: { intro: 'i', landmark: 'l', en: { intro: 'i en' } } },
    testimonials: [{ quote: 'q', name: 'n', business: 'b', en: { quote: 'q en' } }],
    site: { brand: 'KASIRSOLO' }, about: {}, productsEn: {}, blueprintEn: {},
    artikel: { items: [] },
  });
  validasiBlueprint([
    { slug: 'a', name: 'A', status: 'tampil', visible: true, active: true, packages: { blueprint: { price: 1000 } } },
    { status: 'draft' },
  ]);
  validasiPaketan({ paket: [{ judul: 'P', tayang: true, tiers: [{ nama: 'Basic', harga: 1000, isi: 'x' }] }, { tayang: false }] });
});
harusLolos('fetch gagal/kosong bukan kerusakan', () => {
  validasiProduk(null);
  validasiSiteContent({});
  validasiBlueprint(null);
  validasiPaketan(null);
});

harusGagal('produk tanpa nama',
  () => validasiProduk([{ id: '1', app_type: 'rosok', name: '' }]),
  ['products', 'name[0]']);
harusGagal('harga produk salah tipe',
  () => validasiProduk([{ id: '1', app_type: 'rosok', name: 'R', price_amount: 'mahal' }]),
  ['products', 'price_amount[0]']);
harusGagal('hardware harga string',
  () => validasiSiteContent({ hardware: [{ id: 1, name: 'MKS', price: '3,5jt' }] }),
  ['hardware', 'price[0]']);
harusGagal('hardware tayangToko bukan boolean',
  () => validasiSiteContent({ hardware: [{ id: 1, name: 'MKS', price: 1, tayangToko: 'ya' }] }),
  ['hardware', 'tayangToko[0]']);
harusGagal('projects bukan daftar',
  () => validasiSiteContent({ projects: { judul: 'x' } }),
  ['projects']);
harusGagal('kota tanpa slug',
  () => validasiSiteContent({ cities: [{ name: 'Solo', type: 'Kandang' }] }),
  ['cities', 'slug[0]']);
harusGagal('blueprint tayang tanpa slug',
  () => validasiBlueprint([{ name: 'A', status: 'tampil' }]),
  ['ide_bisnis_catalog', 'slug[0]']);
harusGagal('paketan tier harga hilang',
  () => validasiPaketan({ paket: [{ judul: 'P', tiers: [{ nama: 'Basic' }] }] }),
  ['paketanJasa', 'harga']);
harusLolos('paketan tier Custom harga kesepakatan', () => {
  validasiPaketan({ paket: [{ judul: 'P', tayang: true, tiers: [
    { nama: 'Basic', harga: 1000, isi: 'x' },
    { nama: 'Custom', harga: null, hargaKesepakatan: true, hari: 0, revisi: 0, isi: 'y' },
  ] }] });
});
harusGagal('paketan hargaKesepakatan bukan boolean',
  () => validasiPaketan({ paket: [{ judul: 'P', tiers: [{ nama: 'Custom', harga: null, hargaKesepakatan: 'ya' }] }] }),
  ['paketanJasa', 'hargaKesepakatan']);
harusGagal('paketan bukan daftar',
  () => validasiPaketan({ paket: 'semua' }),
  ['paketanJasa', 'paket']);

console.log(`\n${lolos} lolos, ${gagalUji} gagal`);
process.exit(gagalUji ? 1 : 0);
