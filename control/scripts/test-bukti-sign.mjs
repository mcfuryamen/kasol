#!/usr/bin/env node
/**
 * test-bukti-sign.mjs — tes statis handler `storageSign` (control/api/rest.js)
 * =============================================================================
 * Menjalankan handler SUNGGUHAN dengan `globalThis.fetch` di-stub, jadi yang
 * diuji adalah perilaku asli (bukan salinan logika): validasi bentuk path,
 * prefix unit, dan kepemilikan path pada baris `clients`.
 *
 * Cakupan (permintaan celine-rosok):
 *   • path relatif privat Rosok/kaki5 `<unit>/<ts>-<suffix>.jpg` → 200
 *   • URL legacy `.../storage/v1/object/public/bukti/<...>` → 200
 *   • traversal (`..`, `%2e%2e`, backslash), URL luar, ekstensi aneh → 400
 *   • prefix unit tidak cocok → 400
 *   • path selaras prefix tapi bukan bukti_url baris itu → 403
 *   • baris arsip saja → 403
 *   • bucket selain `bukti` → 400
 *   • tidak ada permintaan sign ke storage untuk kasus yang ditolak
 *
 * Jalankan: node scripts/test-bukti-sign.mjs   (exit 0 = lulus)
 * =============================================================================
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Env HARUS diset sebelum modul dimuat (gate membaca ADMIN_API_KEY saat import).
process.env.ADMIN_API_KEY = 'test-admin-key';
process.env.SUPABASE_URL = 'https://demo.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-key';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REST_PATH = path.join(HERE, '..', 'api', 'rest.js');

let failed = 0;
let passed = 0;
function check(name, cond, detail) {
  if (cond) { passed++; console.log(`   ✓ ${name}`); }
  else { failed++; console.log(`   ✗ ${name}${detail ? ' — ' + detail : ''}`); }
}

const { buktiObjectPath, buktiPathForUnit } = await import(
  new URL(`file://${REST_PATH.replace(/\\/g, '/')}`).href
);
const rest = await import(new URL(`file://${REST_PATH.replace(/\\/g, '/')}`).href);
const handler = rest.default;

const UNIT_A = 'unit-a123';
const UNIT_B = 'unit-b456';
const GOOD_PATH = `${UNIT_A}/1750000000000-abcdefgh12345678.jpg`;
const LEGACY_URL = `https://demo.supabase.co/storage/v1/object/public/bukti/${UNIT_A}/1750000000000-abcdefgh12345678.jpg`;
const FLAT_LEGACY = `${UNIT_A}_1750000000000_abc123xy.jpg`;

/* ── Bagian 1: helper murni ─────────────────────────────────────────────── */
console.log('\n▶ helper: buktiObjectPath');
check('path relatif apa adanya', buktiObjectPath(GOOD_PATH) === GOOD_PATH);
check('URL legacy → object path', buktiObjectPath(LEGACY_URL) === GOOD_PATH);
check('URL sign → object path', buktiObjectPath(`https://demo.supabase.co/storage/v1/object/sign/bukti/${GOOD_PATH}?token=x.y`) === GOOD_PATH);
check('prefix bucket `bukti/` dibuang', buktiObjectPath(`bukti/${GOOD_PATH}`) === GOOD_PATH);
check('nama flat legacy diterima', buktiObjectPath(FLAT_LEGACY) === FLAT_LEGACY);
check('URL situs luar → null', buktiObjectPath('https://evil.example.com/x.jpg') === null);
check('string kosong → null', buktiObjectPath('') === null);
check('jalur public non-bukti → null', buktiObjectPath('https://demo.supabase.co/storage/v1/object/public/qris/merchant-qris.png') === null);

console.log('\n▶ helper: buktiPathForUnit');
check('path sah + unit cocok', buktiPathForUnit(GOOD_PATH, UNIT_A) === GOOD_PATH);
check('nama flat legacy + unit cocok', buktiPathForUnit(FLAT_LEGACY, UNIT_A) === FLAT_LEGACY);
check('prefix unit beda → null', buktiPathForUnit(GOOD_PATH, UNIT_B) === null);
check('traversal `..` → null', buktiPathForUnit(`${UNIT_A}/../../etc/passwd.jpg`, UNIT_A) === null);
check('encode `%2e%2e` → null', buktiPathForUnit(`${UNIT_A}/%2e%2e/x.jpg`, UNIT_A) === null);
check('backslash → null', buktiPathForUnit(`${UNIT_A}\\x.jpg`, UNIT_A) === null);
check('URL absolut → null', buktiPathForUnit(LEGACY_URL, UNIT_A) === null);
check('ekstensi aneh (.svg) → null', buktiPathForUnit(`${UNIT_A}/1750000000000-abcdefgh12345678.svg`, UNIT_A) === null);
check('segmen ganda → null', buktiPathForUnit(`${UNIT_A}/${UNIT_B}/1750000000000-abcdefgh12345678.jpg`, UNIT_A) === null);
check('unitId kosong → null', buktiPathForUnit(GOOD_PATH, '') === null);
check('unitId bentuk aneh → null', buktiPathForUnit(`${UNIT_A}/1750000000000-abcdefgh12345678.jpg`, 'unit/a') === null);

/* ── Bagian 2: handler dengan fetch di-stub ─────────────────────────────── */
/** Baris `clients` yang dikembalikan stub untuk unitId tertentu. */
let rowsForUnit = {};
let signCalls = [];
let lookupFails = false;

const realFetch = globalThis.fetch;
globalThis.fetch = async (url, opts = {}) => {
  const u = String(url);
  if (u.includes('/rest/v1/clients')) {
    if (lookupFails) return { ok: false, status: 500, json: async () => ({}) };
    const m = u.match(/unit_id=eq\.([^&]+)/);
    const unit = m ? decodeURIComponent(m[1]) : '';
    return { ok: true, status: 200, json: async () => (rowsForUnit[unit] || []) };
  }
  if (u.includes('/storage/v1/object/sign/')) {
    signCalls.push({ url: u, body: JSON.parse(opts.body || '{}') });
    return { ok: true, status: 200, json: async () => ({ signedURL: '/object/sign/bukti/x.jpg?token=abc' }) };
  }
  throw new Error('fetch tak terduga: ' + u);
};

function fakeRes() {
  const out = { code: null, body: null, headers: {} };
  return {
    out,
    status(c) { out.code = c; return this; },
    json(b) { out.body = b; return this; },
    setHeader(k, v) { out.headers[k] = v; },
    send(b) { out.body = b; },
  };
}

async function call(body) {
  const res = fakeRes();
  await handler({ method: 'POST', headers: { 'x-admin-key': 'test-admin-key' }, body }, res);
  return res.out;
}

async function scenario(name, { body, rows = {}, expectCode, expectError }) {
  rowsForUnit = rows;
  signCalls = [];
  const out = await call(body);
  const codeOk = out.code === expectCode;
  const errOk = !expectError || out.body?.error === expectError;
  check(`${name} → ${expectCode}${expectError ? ' ' + expectError : ''}`,
    codeOk && errOk, `dapat ${out.code} ${JSON.stringify(out.body)}`);
  return out;
}

console.log('\n▶ handler: storageSign');

const rowGood = { status: 'menunggu_verifikasi', bukti_url: GOOD_PATH };
const rowLegacy = { status: 'menunggu_verifikasi', bukti_url: LEGACY_URL };
const rowFlat = { status: 'menunggu_verifikasi', bukti_url: FLAT_LEGACY };
const rowArsip = { status: 'arsip', bukti_url: GOOD_PATH };

const okSign = await scenario('path relatif sah + baris cocok', {
  body: { storageSign: true, bucket: 'bukti', path: GOOD_PATH, unitId: UNIT_A },
  rows: { [UNIT_A]: [rowGood] }, expectCode: 200,
});
check('mengembalikan url signed', typeof okSign.body?.url === 'string' && okSign.body.url.includes('/storage/v1'));
check('sign dikirim dengan expiresIn 900', signCalls[0]?.body?.expiresIn === 900);

await scenario('URL legacy sah', {
  body: { storageSign: true, bucket: 'bukti', path: LEGACY_URL, unitId: UNIT_A },
  rows: { [UNIT_A]: [rowLegacy] }, expectCode: 200,
});

await scenario('nama flat legacy sah', {
  body: { storageSign: true, bucket: 'bukti', path: FLAT_LEGACY, unitId: UNIT_A },
  rows: { [UNIT_A]: [rowFlat] }, expectCode: 200,
});

await scenario('traversal `..` ditolak', {
  body: { storageSign: true, bucket: 'bukti', path: `${UNIT_A}/../../etc/passwd.jpg`, unitId: UNIT_A },
  expectCode: 400, expectError: 'invalid_storage_path',
});
check('traversal tidak sampai ke sign', signCalls.length === 0);

await scenario('encode `%2e%2e` ditolak', {
  body: { storageSign: true, bucket: 'bukti', path: `${UNIT_A}/%2e%2e/etc.jpg`, unitId: UNIT_A },
  expectCode: 400, expectError: 'invalid_storage_path',
});

await scenario('URL situs luar ditolak', {
  body: { storageSign: true, bucket: 'bukti', path: 'https://evil.example.com/a.jpg', unitId: UNIT_A },
  expectCode: 400, expectError: 'invalid_storage_path',
});

await scenario('prefix unit tidak cocok ditolak', {
  body: { storageSign: true, bucket: 'bukti', path: GOOD_PATH, unitId: UNIT_B },
  rows: { [UNIT_B]: [{ status: 'menunggu_verifikasi', bukti_url: GOOD_PATH }] },
  expectCode: 400, expectError: 'invalid_storage_path',
});

await scenario('objek lain di unit sama ditolak (bukan bukti_url baris)', {
  body: { storageSign: true, bucket: 'bukti', path: `${UNIT_A}/1750000000000-hijklmno12345678.jpg`, unitId: UNIT_A },
  rows: { [UNIT_A]: [rowGood] }, expectCode: 403, expectError: 'bukti_not_owned',
});

await scenario('baris arsip saja ditolak', {
  body: { storageSign: true, bucket: 'bukti', path: GOOD_PATH, unitId: UNIT_A },
  rows: { [UNIT_A]: [rowArsip] }, expectCode: 403, expectError: 'bukti_not_owned',
});

await scenario('unit tanpa baris ditolak', {
  body: { storageSign: true, bucket: 'bukti', path: GOOD_PATH, unitId: UNIT_A },
  rows: {}, expectCode: 403, expectError: 'bukti_not_owned',
});

await scenario('bucket selain bukti ditolak', {
  body: { storageSign: true, bucket: 'qris', path: GOOD_PATH, unitId: UNIT_A },
  rows: { [UNIT_A]: [rowGood] }, expectCode: 400, expectError: 'invalid_storage_bucket',
});

lookupFails = true;
await scenario('gagal baca clients → fail-closed', {
  body: { storageSign: true, bucket: 'bukti', path: GOOD_PATH, unitId: UNIT_A },
  expectCode: 502, expectError: 'clients_lookup_failed',
});
lookupFails = false;

globalThis.fetch = realFetch;

console.log(`\n${failed ? '❌' : '✅'} ${passed} lulus, ${failed} gagal\n`);
process.exit(failed ? 1 : 0);
