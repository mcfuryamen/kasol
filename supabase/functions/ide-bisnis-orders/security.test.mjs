// Harness uji logika keamanan pesanan Ide Bisnis.
// Jalankan: node --test supabase/functions/ide-bisnis-orders/security.test.mjs
// (Node >= 22.6 mengimpor .ts erasable tanpa build.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  catalogEntryIsPublic,
  pickCatalogPackage,
  pickFreeClaimPackage,
  proofKind,
  stripProofMetadata,
  waSimilar,
  nameSimilar,
  scoreAltSignals,
  IDEMPOTENCY_KEY_RE,
  rateWindowStart,
} from './security.ts';

const u8 = (...a) => new Uint8Array(a);
const ascii = (s) => [...s].map((c) => c.charCodeAt(0));
const contains = (bytes, s) =>
  Buffer.from(bytes).includes(Buffer.from(s, 'latin1'));

function jpegWithExif() {
  // SOI, APP0 JFIF, APP1 Exif+GPS, COM, SOF0, SOS + scan, EOI.
  const seg = (marker, payload) => [
    0xff, marker, 0x00, payload.length + 2, ...payload,
  ];
  return u8(
    0xff, 0xd8,
    ...seg(0xe0, [...ascii('JFIF\0'), 1, 1, 0, 0, 1, 0, 1, 0, 0]),
    ...seg(0xe1, [...ascii('Exif\0\0GPS:-6.2,106.8')]),
    ...seg(0xfe, ascii('komentar rahasia')),
    ...seg(0xc0, [8, 0, 16, 0, 16, 1, 1, 0x11, 0]),
    0xff, 0xda, 0x00, 0x08, 1, 1, 0, 0, 0x3f, 0,
    0x12, 0x34, 0xff, 0x00, 0x56, // data scan (FF00 = byte stuffing)
    0xff, 0xd9,
  );
}

test('JPEG: EXIF/GPS dan komentar dibuang, gambar utuh', () => {
  const src = jpegWithExif();
  const out = stripProofMetadata(src, proofKind(src));
  assert.ok(out);
  assert.equal(contains(out, 'Exif'), false);
  assert.equal(contains(out, 'GPS'), false);
  assert.equal(contains(out, 'rahasia'), false);
  assert.equal(contains(out, 'JFIF'), true);
  assert.deepEqual([...out.slice(-2)], [0xff, 0xd9]);
});

test('JPEG terpotong / bukan JPEG ditolak', () => {
  assert.equal(stripProofMetadata(u8(0xff, 0xd8, 0xff), { ext: 'jpg', type: 'image/jpeg' }), null);
  assert.equal(proofKind(u8(1, 2, 3)), null);
  assert.equal(proofKind(ascii('GIF89a......')), null);
});

function pngChunk(type, payload) {
  const len = payload.length;
  return [
    (len >> 24) & 255, (len >> 16) & 255, (len >> 8) & 255, len & 255,
    ...ascii(type), ...payload, 0, 0, 0, 0, // CRC dummy (parser tidak cek)
  ];
}

test('PNG: eXIf dan tEXt dibuang', () => {
  const src = u8(
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ...pngChunk('IHDR', [0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0]),
    ...pngChunk('eXIf', ascii('GPSDATA')),
    ...pngChunk('tEXt', ascii('Author\0Budi')),
    ...pngChunk('IDAT', [1, 2, 3]),
    ...pngChunk('IEND', []),
  );
  const out = stripProofMetadata(src, proofKind(src));
  assert.ok(out);
  assert.equal(contains(out, 'GPSDATA'), false);
  assert.equal(contains(out, 'Budi'), false);
  assert.equal(contains(out, 'IDAT'), true);
});

test('WebP: chunk EXIF/XMP dibuang, ukuran RIFF diperbaiki', () => {
  const chunk = (fourcc, payload) => {
    const pad = payload.length % 2 ? [0] : [];
    return [...ascii(fourcc), payload.length, 0, 0, 0, ...payload, ...pad];
  };
  const body = [
    ...chunk('VP8X', [0x0c, 0, 0, 0, 0, 0, 0, 0, 0, 0]), // flag EXIF|XMP
    ...chunk('VP8 ', [1, 2, 3, 4]),
    ...chunk('EXIF', ascii('GPS:-6.2')),
    ...chunk('XMP ', ascii('<x:xmpmeta/>')),
  ];
  const src = u8(...ascii('RIFF'), body.length + 4, 0, 0, 0, ...ascii('WEBP'), ...body);
  const out = stripProofMetadata(src, proofKind(src));
  assert.ok(out);
  assert.equal(contains(out, 'GPS'), false);
  assert.equal(contains(out, 'xmpmeta'), false);
  const riffSize = out[4] | (out[5] << 8);
  assert.equal(riffSize, out.length - 8);
  // Flag EXIF/XMP pada VP8X ikut dibersihkan (offset: 12 header + 8 chunk).
  assert.equal(out[20] & 0x0c, 0);
});

test('WA mirip: variasi 1-2 digit dan akhiran sama terdeteksi', () => {
  assert.equal(waSimilar('081234567890', '+62 812-3456-7890'), true);
  assert.equal(waSimilar('081234567890', '081234567891'), true);
  assert.equal(waSimilar('081234567890', '089999999999'), false);
  assert.equal(waSimilar('', '081234567890'), false);
});

test('Nama mirip: sama / token ujung sama, beda orang tidak', () => {
  assert.equal(nameSimilar('Budi Santoso', 'budi  santoso'), true);
  assert.equal(nameSimilar('Budi A Santoso', 'Budi Santoso'), true);
  assert.equal(nameSimilar('Budi Santoso', 'Ani Wijaya'), false);
  assert.equal(nameSimilar('Budi', 'Budi Santoso'), true);
});

const base = {
  sameDeviceAsOwner: false, sameIpAsOwner: false,
  sameDeviceAsOtherBuyerOfCode: false, waSimilarToOwner: false,
  nameSimilarToOwner: false, buyerAccountNew: false, ownerCodeNew: false,
};

test('Skor alt: sinyal tunggal lemah tidak menahan fee', () => {
  assert.equal(scoreAltSignals({ ...base, sameIpAsOwner: true }).hold, false);
  assert.equal(scoreAltSignals({ ...base, nameSimilarToOwner: true }).hold, false);
  assert.equal(scoreAltSignals({
    ...base, buyerAccountNew: true, ownerCodeNew: true,
  }).hold, false);
});

test('Skor alt: kombinasi kuat menahan fee untuk review', () => {
  assert.equal(scoreAltSignals({ ...base, sameDeviceAsOwner: true }).hold, true);
  assert.equal(scoreAltSignals({
    ...base, waSimilarToOwner: true, nameSimilarToOwner: true,
  }).hold, true);
  assert.equal(scoreAltSignals({
    ...base, sameDeviceAsOtherBuyerOfCode: true,
    buyerAccountNew: true, ownerCodeNew: true,
  }).hold, true);
  const r = scoreAltSignals({ ...base, sameDeviceAsOwner: true });
  assert.deepEqual(r.reasons, ['perangkat_sama_dengan_pemilik_kode']);
});

test('Kunci idempotensi dan jendela rate-limit', () => {
  assert.equal(IDEMPOTENCY_KEY_RE.test('550e8400-e29b-41d4-a716'), true);
  assert.equal(IDEMPOTENCY_KEY_RE.test('pendek'), false);
  assert.equal(IDEMPOTENCY_KEY_RE.test('ada spasi di sini!!'), false);
  assert.equal(rateWindowStart(3600_500, 3600), 3600_000);
  assert.equal(rateWindowStart(3599_999, 3600), 0);
});

test('Katalog pesanan: bundleApp string bebas, kosong = tanpa aplikasi', () => {
  const entry = { key:'IB-X', slug:'x', status:'tampil', visible:true, active:true,
    bundleApp:'aplikasi-baru-2027',
    packages:{ blueprint:{price:79000}, blueprint_app:{price:199000},
               blueprint_template:{price:149000}, blueprint_app_template:{price:289000} } };
  // Aplikasi bundle di luar allowlist lama 4 nama tetap sah dari katalog.
  assert.equal(pickCatalogPackage([entry],'IB-X','blueprint_app_template').bundleApp,
    'aplikasi-baru-2027');
  const noApp = { ...entry, bundleApp:'' };
  assert.equal(pickCatalogPackage([noApp],'IB-X','blueprint_template').bundleApp, null);
  assert.equal(pickCatalogPackage([noApp],'IB-X','blueprint').price, 79000);
  // Tanpa aplikasi: paket +Aplikasi ditolak, TIDAK diturunkan diam-diam
  // ke blueprint_template.
  assert.equal(pickCatalogPackage([noApp],'IB-X','blueprint_app_template'), null);
  assert.equal(pickCatalogPackage([noApp],'IB-X','blueprint_app'), null);
  const badApp = { ...entry, bundleApp:'ada spasi!' };
  assert.equal(pickCatalogPackage([badApp],'IB-X','blueprint_app'), null);
});

test('Katalog pesanan: kontrak status sama dengan learning', () => {
  const entry = { key:'IB-X', slug:'x', status:'tampil', visible:true, active:true,
    bundleApp:'kaki5', packages:{ blueprint:{price:79000} } };
  assert.equal(catalogEntryIsPublic(entry), true);
  assert.equal(catalogEntryIsPublic({ ...entry, status:'tayang' }), true);
  assert.ok(pickCatalogPackage([{ ...entry, status:'tayang' }],'IB-X','blueprint'));
  // visible/active kosong menggugurkan (fallback transisi dicabut).
  assert.equal(pickCatalogPackage([{ ...entry, visible:undefined }],'IB-X','blueprint'), null);
  assert.equal(pickCatalogPackage([{ ...entry, active:undefined }],'IB-X','blueprint'), null);
  assert.equal(pickCatalogPackage([{ ...entry, active:false }],'IB-X','blueprint'), null);
  assert.equal(pickCatalogPackage([{ ...entry, status:'draft' }],'IB-X','blueprint'), null);
  assert.equal(pickCatalogPackage([entry],'IB-TIDAK-ADA','blueprint'), null);
  assert.equal(pickCatalogPackage('rusak','IB-X','blueprint'), null);
});

test('Checkout baru: blueprint_app dilebur ke paket3 atau ditolak', () => {
  const entry = { key:'IB-X', slug:'x', status:'tampil', visible:true, active:true,
    bundleApp:'kaki5',
    packages:{ blueprint:{price:79000}, blueprint_app:{price:199000},
               blueprint_app_template:{price:289000} } };
  const lebur = pickCatalogPackage([entry],'IB-X','blueprint_app');
  assert.equal(lebur.packageKey, 'blueprint_app_template');
  assert.equal(lebur.price, 289000);
  // Tanpa paket3 berharga: warisan tidak dijual lagi.
  const noPaket3 = { ...entry, packages:{ blueprint:{price:79000},
    blueprint_app:{price:199000} } };
  assert.equal(pickCatalogPackage([noPaket3],'IB-X','blueprint_app'), null);
  // Paket3 gratis: checkout berbayar menolak (jalurnya claim_free).
  const freePaket3 = { ...entry, packages:{ blueprint:{price:79000},
    blueprint_app:{price:199000},
    blueprint_app_template:{price:null, free:true} } };
  assert.equal(pickCatalogPackage([freePaket3],'IB-X','blueprint_app'), null);
  assert.equal(
    pickCatalogPackage([freePaket3],'IB-X','blueprint_app_template'), null);
  // Paket3 berharga tanpa bundle tetap ditolak, tidak turun paket.
  const noBundle = { ...entry, bundleApp:'' };
  assert.equal(
    pickCatalogPackage([noBundle],'IB-X','blueprint_app_template'), null);
  assert.equal(pickCatalogPackage([noBundle],'IB-X','blueprint_app'), null);
});

test('claim_free pick: gratis baku saja, paket3 wajib bundle', () => {
  const entry = { key:'IB-X', slug:'x', status:'tampil', visible:true,
    active:true, bundleApp:'kaki5',
    packages:{ blueprint:{price:null, free:true},
               blueprint_template:{price:149000, free:false},
               blueprint_app_template:{price:0, free:true},
               blueprint_app:{price:null, free:true} } };
  const claim = pickFreeClaimPackage([entry], { slug:'x' }, 'blueprint');
  assert.equal(claim.ok, true);
  assert.equal(claim.blueprintKey, 'IB-X');
  assert.equal(claim.packageKey, 'blueprint');
  assert.equal(claim.bundleApp, null);
  const claim3 = pickFreeClaimPackage(
    [entry], { slug:'x' }, 'blueprint_app_template');
  assert.equal(claim3.ok, true);
  assert.equal(claim3.bundleApp, 'kaki5');
  // blueprint_key juga diterima sebagai target.
  assert.equal(pickFreeClaimPackage(
    [entry], { blueprintKey:'IB-X' }, 'blueprint').ok, true);
  // Warisan dilebur ke paket3 gratis+bundle.
  const lebur = pickFreeClaimPackage([entry], { slug:'x' }, 'blueprint_app');
  assert.equal(lebur.ok, true);
  assert.equal(lebur.packageKey, 'blueprint_app_template');
  // Berbayar ditolak spesifik.
  assert.deepEqual(
    pickFreeClaimPackage([entry], { slug:'x' }, 'blueprint_template'),
    { ok:false, code:'package_not_free', status:409 });
  // Harga kosong tanpa free=true bukan gratis.
  const unset = { ...entry, packages:{ blueprint:{price:null} } };
  assert.equal(pickFreeClaimPackage([unset], { slug:'x' }, 'blueprint').code,
    'package_not_free');
  // free=true tapi harga terisi bukan gratis.
  const pricedFree = { ...entry,
    packages:{ blueprint:{price:15000, free:true} } };
  assert.equal(
    pickFreeClaimPackage([pricedFree], { slug:'x' }, 'blueprint').code,
    'package_not_free');
  // Paket3 gratis tanpa bundle: ditolak spesifik, tidak membuka.
  const noBundle = { ...entry, bundleApp:'' };
  assert.equal(pickFreeClaimPackage(
    [noBundle], { slug:'x' }, 'blueprint_app_template').code,
    'bundle_not_available');
  assert.equal(pickFreeClaimPackage(
    [noBundle], { slug:'x' }, 'blueprint_app').code,
    'bundle_not_available');
  // Warisan tanpa paket3 gratis: tidak ditawarkan.
  const legacyOnly = { ...entry, packages:{
    blueprint:{price:79000}, blueprint_app:{price:null, free:true} } };
  assert.equal(pickFreeClaimPackage(
    [legacyOnly], { slug:'x' }, 'blueprint_app').code,
    'legacy_package_not_offered');
  // Katalog mati / slug tidak ada: not_available.
  assert.equal(pickFreeClaimPackage(
    [{ ...entry, status:'draft' }], { slug:'x' }, 'blueprint').code,
    'not_available');
  assert.equal(pickFreeClaimPackage(
    [entry], { slug:'tidak-ada' }, 'blueprint').code, 'not_available');
  // Slug website lama ter-resolve via alias bersama.
  const kopi = { ...entry, key:'IB-KOPI-GEROBAKAN', slug:'kopi-gerobakan' };
  const aliasClaim = pickFreeClaimPackage(
    [kopi], { slug:'kopi-gerobak' }, 'blueprint');
  assert.equal(aliasClaim.ok, true);
  assert.equal(aliasClaim.blueprintSlug, 'kopi-gerobakan');
});
