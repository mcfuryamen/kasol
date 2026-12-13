#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  bankAccountsFromValue,
  maskBankInfo,
  mergeBankInfo,
  mergeQrisInfo,
  validateQrisUpload,
} from '../api/_payment-settings.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const control = path.resolve(here, '..');

/* Legacy satu rekening terbaca sebagai accounts[0] dan termasking. */
const legacy = { bank: 'OCBC NISP', account_name: 'Pemilik', account_number: '1234567895142' };
assert.deepEqual(bankAccountsFromValue(legacy), [
  { id: 'utama', bank: 'OCBC NISP', account_name: 'Pemilik', account_number: '1234567895142' },
]);
const maskedLegacy = maskBankInfo(legacy);
assert.equal(maskedLegacy.accounts.length, 1);
assert.equal(maskedLegacy.accounts[0].account_number, '');
assert.equal(maskedLegacy.accounts[0].account_number_masked, '••••5142');
assert.equal(JSON.stringify(maskedLegacy).includes('1234567895142'), false);

/* Tambah rekening kedua: nomor lama dipertahankan per id, cermin = pertama. */
const multi = mergeBankInfo({
  accounts: [
    { id: 'utama', bank: 'OCBC NISP', account_name: 'Pemilik', account_number: '' },
    { id: 'kedua', bank: 'BCA', account_name: 'Pemilik', account_number: '9876543210' },
  ],
}, legacy);
assert.equal(multi.accounts.length, 2);
assert.equal(multi.accounts[0].account_number, '1234567895142');
assert.equal(multi.accounts[1].account_number, '9876543210');
assert.equal(multi.bank, 'OCBC NISP');
assert.equal(multi.account_number, '1234567895142');
const maskedMulti = maskBankInfo(multi);
assert.equal(maskedMulti.accounts[1].account_number_masked, '••••3210');
assert.equal(JSON.stringify(maskedMulti).includes('9876543210'), false);

/* Edit nama/bank tanpa nomor baru tidak menghapus nomor tersimpan. */
const edited = mergeBankInfo({
  accounts: [
    { id: 'utama', bank: 'OCBC', account_name: 'Nama Baru', account_number: '••••5142' },
    { id: 'kedua', bank: 'BCA', account_name: 'Pemilik', account_number: '' },
  ],
}, multi);
assert.equal(edited.accounts[0].account_number, '1234567895142');
assert.equal(edited.accounts[1].account_number, '9876543210');

/* Hapus satu dan hapus semua rekening. */
const oneLeft = mergeBankInfo({ accounts: [edited.accounts[1]] }, edited);
assert.deepEqual(oneLeft.accounts.map((a) => a.id), ['kedua']);
assert.equal(oneLeft.bank, 'BCA');
assert.deepEqual(mergeBankInfo({ accounts: [] }, edited), {
  accounts: [], bank: '', account_name: '', account_number: '',
});

/* Penulis lama satu rekening hanya mengubah rekening pertama. */
const legacyWrite = mergeBankInfo(
  { bank: 'Mandiri', account_name: 'Pemilik', account_number: '' },
  multi,
);
assert.equal(legacyWrite.accounts.length, 2);
assert.equal(legacyWrite.accounts[0].bank, 'Mandiri');
assert.equal(legacyWrite.accounts[0].account_number, '1234567895142');
assert.equal(legacyWrite.accounts[1].bank, 'BCA');

/* Rekening tidak lengkap / id ganda ditolak. */
assert.throws(
  () => mergeBankInfo({ accounts: [{ id: 'x', bank: 'BCA', account_name: '', account_number: '12345' }] }, null),
  /invalid_bank_info/,
);
assert.throws(
  () => mergeBankInfo({
    accounts: [
      { id: 'x', bank: 'BCA', account_name: 'A', account_number: '12345' },
      { id: 'x', bank: 'BRI', account_name: 'A', account_number: '67890' },
    ],
  }, null),
  /invalid_bank_info/,
);

/* QRIS kanonis {url}; flag UI dibuang, URL asing ditolak. */
assert.deepEqual(
  mergeQrisInfo({ url: 'https://example.test/qris.png?v=1', configured: true }),
  { url: 'https://example.test/qris.png?v=1' },
);
assert.deepEqual(mergeQrisInfo({ url: '' }), { url: '' });
assert.throws(() => mergeQrisInfo({ configured: true }), /invalid_qris_url/);
assert.throws(() => mergeQrisInfo({ url: 'javascript:alert(1)' }), /invalid_qris_url/);

/* Validasi unggah QRIS sama untuk produksi dan dev. */
assert.ok(validateQrisUpload({
  bucket: 'qris', filename: 'merchant-qris.png', contentType: 'image/png', data: 'aGVsbG8=',
}));
assert.equal(validateQrisUpload({
  bucket: 'qris', filename: 'merchant-qris.svg', contentType: 'image/svg+xml', data: 'aGVsbG8=',
}), null);
assert.equal(validateQrisUpload({
  bucket: 'lain', filename: 'merchant-qris.png', contentType: 'image/png', data: 'aGVsbG8=',
}), null);

/* Kedua proxy memakai modul bersama yang sama. */
for (const file of ['api/rest.js', 'server.js']) {
  const src = fs.readFileSync(path.join(control, file), 'utf8');
  assert.match(src, /_payment-settings\.js/, `${file} belum memakai modul pembayaran bersama`);
  assert.match(src, /validateQrisUpload\(body\)/, `${file} belum memvalidasi unggah QRIS bersama`);
  assert.match(src, /mergeQrisInfo\(row\.value\)/, `${file} belum menormalisasi qris_url`);
}

console.log('✅ test-payment-settings: multi-rekening, masking, legacy, QRIS lolos');
