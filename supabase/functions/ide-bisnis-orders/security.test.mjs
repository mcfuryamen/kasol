// Harness uji logika keamanan pesanan Ide Bisnis.
// Jalankan: node --test supabase/functions/ide-bisnis-orders/security.test.mjs
// (Node >= 22.6 mengimpor .ts erasable tanpa build.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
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
