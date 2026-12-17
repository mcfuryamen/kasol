/**
 * Uji lokal mesin ongkir RajaOngkir (mock, tanpa jaringan/key asli).
 * Jalankan: node scripts/uji-ongkir.mjs
 * Node >= 23 men-strip tipe .ts langsung; ongkir-server.ts hanya
 * memakai sintaks tipe yang bisa di-strip dan tanpa import runtime.
 */
import assert from 'node:assert/strict';
import {
  CacheTtl,
  PembatasLaju,
  buatKlienOngkir,
  hitungBeratGram,
  normalisasiOpsi,
  normalisasiTujuan,
  parseBeratKemasanGram,
  pilihOpsiOngkir,
} from '../src/logic/ongkir-server.ts';

let lolos = 0;
const uji = async (nama, fn) => {
  await fn();
  lolos += 1;
  console.log(`ok ${lolos} - ${nama}`);
};

/** Mock fetch: catat panggilan, jawab dari handler(url, init). */
const mockFetch = (handler) => {
  const panggilan = [];
  const fetchFn = async (url, init) => {
    panggilan.push({ url, init });
    const { status = 200, body } = handler(url, init);
    return { ok: status >= 200 && status < 300, status, json: async () => body };
  };
  return { fetchFn, panggilan };
};

const TUJUAN_MENTAH = [
  {
    id: 12345,
    label: 'KARTASURA, SUKOHARJO, JAWA TENGAH',
    province_name: 'JAWA TENGAH',
    city_name: 'SUKOHARJO',
    district_name: 'KARTASURA',
    subdistrict_name: '',
    zip_code: '57161',
  },
  { id: '678', label: 'KARTASURA LAIN', zip_code: 57162 },
  { id: '', label: 'tanpa id' },
  { id: 999, label: '' },
  { id: 12345, label: 'duplikat id' },
  'bukan objek',
];

const OPSI_MENTAH = [
  { name: 'JNE', code: 'jne', service: 'REG', description: 'Layanan Reguler', cost: 15000, etd: '2-3 day' },
  { name: 'J&T', code: 'JNT', service: 'EZ', description: 'Reguler', cost: 12000, etd: '2 day' },
  { name: 'SiCepat', code: 'sicepat', service: 'SIUNT', description: '', cost: 12000, etd: null },
  { name: 'AnterAja', code: 'anteraja', service: 'REG', description: 'Reguler', cost: 0, etd: '1 day' },
  { name: 'POS', code: 'pos', service: 'Kilat', description: 'Kilat Khusus', cost: -5000, etd: '3 day' },
  { name: 'Kurir Lain', code: 'wahana', service: 'REG', description: 'bukan whitelist', cost: 1000, etd: '1 day' },
  { name: 'JNE', code: 'jne', service: 'REG', description: 'duplikat lebih mahal', cost: 18000, etd: '2-3 day' },
  { name: 'JNE', code: 'jne', service: '', description: 'tanpa layanan', cost: 9000, etd: '1 day' },
];

await uji('tanpa key: belum_aktif + fallback, TANPA fetch', async () => {
  const { fetchFn, panggilan } = mockFetch(() => ({ body: { data: [] } }));
  const klien = buatKlienOngkir({ apiKey: '', fetchFn, cache: new CacheTtl() });
  assert.equal(klien.aktif, false);
  assert.deepEqual(await klien.cariTujuan('kartasura'), {
    ok: false,
    error: 'ongkir_belum_aktif',
    fallback: 'konfirmasi_admin',
  });
  assert.deepEqual(await klien.hitungOngkir({ destinationId: '1', beratGram: 1000 }), {
    ok: false,
    error: 'ongkir_belum_aktif',
    fallback: 'konfirmasi_admin',
  });
  assert.equal(panggilan.length, 0);
});

await uji('cari tujuan: normalisasi id/label/zip, buang baris rusak+duplikat', async () => {
  assert.deepEqual(normalisasiTujuan(TUJUAN_MENTAH), [
    { id: '12345', label: 'KARTASURA, SUKOHARJO, JAWA TENGAH', zip_code: '57161' },
    { id: '678', label: 'KARTASURA LAIN', zip_code: '57162' },
  ]);
  const { fetchFn, panggilan } = mockFetch(() => ({ body: { data: TUJUAN_MENTAH } }));
  const klien = buatKlienOngkir({ apiKey: 'kunci-uji', fetchFn, cache: new CacheTtl() });
  const hasil = await klien.cariTujuan('kartasura');
  assert.equal(hasil.ok, true);
  assert.equal(hasil.tujuan.length, 2);
  assert.match(panggilan[0].url, /\/destination\/domestic-destination\?search=kartasura&limit=10&offset=0$/);
  assert.equal(panggilan[0].init.headers.key, 'kunci-uji');
});

await uji('hitung opsi: whitelist + cost>0 + urut termurah + dedupe', async () => {
  const opsi = normalisasiOpsi(OPSI_MENTAH);
  assert.deepEqual(
    opsi.map((o) => `${o.kurir}:${o.layanan}:${o.ongkir}`),
    ['jnt:EZ:12000', 'sicepat:SIUNT:12000', 'jne:REG:15000'],
  );
  assert.equal(opsi[1].deskripsi, 'SiCepat'); // description kosong -> name
  assert.equal(opsi[1].etd, null);
});

await uji('hitung via klien: satu panggilan courier gabungan titik-dua, form-urlencoded', async () => {
  const { fetchFn, panggilan } = mockFetch((url) =>
    url.includes('/calculate/')
      ? { body: { data: OPSI_MENTAH } }
      : { body: { data: TUJUAN_MENTAH } },
  );
  const klien = buatKlienOngkir({
    apiKey: 'kunci-uji',
    originId: '555',
    fetchFn,
    cache: new CacheTtl(),
  });
  const hasil = await klien.hitungOngkir({ destinationId: '678', beratGram: 1500 });
  assert.equal(hasil.ok, true);
  assert.equal(panggilan.length, 1); // origin dari env, tanpa cari Kartasura
  const { url, init } = panggilan[0];
  assert.match(url, /\/calculate\/domestic-cost$/);
  assert.equal(init.method, 'POST');
  assert.equal(init.headers['Content-Type'], 'application/x-www-form-urlencoded');
  const form = new URLSearchParams(init.body);
  assert.equal(form.get('origin'), '555');
  assert.equal(form.get('destination'), '678');
  assert.equal(form.get('weight'), '1500');
  assert.equal(form.get('courier'), 'jne:jnt:sicepat:anteraja:pos');
  assert.equal(form.get('price'), 'lowest');
});

await uji('origin tanpa env: cari Kartasura, pilih label Kartasura+Sukoharjo', async () => {
  const { fetchFn, panggilan } = mockFetch((url) =>
    url.includes('/calculate/')
      ? { body: { data: OPSI_MENTAH } }
      : { body: { data: TUJUAN_MENTAH } },
  );
  const klien = buatKlienOngkir({ apiKey: 'kunci-uji', fetchFn, cache: new CacheTtl() });
  const hasil = await klien.hitungOngkir({ destinationId: '678', beratGram: 1000 });
  assert.equal(hasil.ok, true);
  assert.equal(panggilan.length, 2);
  assert.match(panggilan[0].url, /search=Kartasura/);
  assert.equal(new URLSearchParams(panggilan[1].init.body).get('origin'), '12345');
  // Hitung kedua tujuan/berat lain: origin ter-cache, hanya calculate baru.
  const lagi = await klien.hitungOngkir({ destinationId: '999', beratGram: 1000 });
  assert.equal(lagi.ok, true);
  assert.equal(panggilan.length, 3);
  assert.match(panggilan[2].url, /\/calculate\//);
});

await uji('origin Kartasura tidak ketemu: ongkir_gagal fallback, tanpa calculate', async () => {
  const { fetchFn, panggilan } = mockFetch(() => ({
    body: { data: [{ id: 1, label: 'KARTASURA, KOTA LAIN', zip_code: '' }] },
  }));
  const klien = buatKlienOngkir({ apiKey: 'kunci-uji', fetchFn, cache: new CacheTtl() });
  assert.deepEqual(await klien.hitungOngkir({ destinationId: '678', beratGram: 1000 }), {
    ok: false,
    error: 'ongkir_gagal',
    fallback: 'konfirmasi_admin',
  });
  assert.equal(panggilan.length, 1);
});

await uji('berat: items x beratGram katalog + kemasan; null/tidak dikenal -> null', async () => {
  const katalog = [
    { id: 1, beratGram: 2000 },
    { id: '2', beratGram: 500 },
    { id: 3, beratGram: null },
  ];
  assert.equal(
    hitungBeratGram(
      [
        { hardware_id: 1, qty: 2 },
        { hardware_id: 2, qty: 1 },
      ],
      katalog,
      250,
    ),
    4750,
  );
  assert.equal(hitungBeratGram([{ hardware_id: 3, qty: 1 }], katalog), null);
  assert.equal(hitungBeratGram([{ hardware_id: 99, qty: 1 }], katalog), null);
  assert.equal(hitungBeratGram([], katalog), null);
  assert.equal(hitungBeratGram([{ hardware_id: 1, qty: 0 }], katalog), null);
  assert.equal(parseBeratKemasanGram(''), 0);
  assert.equal(parseBeratKemasanGram(undefined), 0);
  assert.equal(parseBeratKemasanGram('300'), 300);
  assert.equal(parseBeratKemasanGram('abc'), null);
  assert.equal(parseBeratKemasanGram('-5'), null);
});

await uji('cache hit: cari + hitung yang sama tidak fetch ulang; TTL kedaluwarsa fetch lagi', async () => {
  let kini = 1_000_000;
  const cache = new CacheTtl(60_000, () => kini);
  const { fetchFn, panggilan } = mockFetch((url) =>
    url.includes('/calculate/')
      ? { body: { data: OPSI_MENTAH } }
      : { body: { data: TUJUAN_MENTAH } },
  );
  const klien = buatKlienOngkir({ apiKey: 'kunci-uji', originId: '555', fetchFn, cache });
  await klien.cariTujuan('solo');
  await klien.cariTujuan('SOLO');
  await klien.hitungOngkir({ destinationId: '678', beratGram: 1000 });
  await klien.hitungOngkir({ destinationId: '678', beratGram: 1000 });
  assert.equal(panggilan.length, 2);
  kini += 61_000; // lewat TTL
  await klien.cariTujuan('solo');
  assert.equal(panggilan.length, 3);
});

await uji('rate limiter: batas per jendela, reset sesudah jendela, kunci terpisah', async () => {
  let kini = 0;
  const pembatas = new PembatasLaju(3, 60_000, () => kini);
  assert.equal(pembatas.izinkan('1.2.3.4'), true);
  assert.equal(pembatas.izinkan('1.2.3.4'), true);
  assert.equal(pembatas.izinkan('1.2.3.4'), true);
  assert.equal(pembatas.izinkan('1.2.3.4'), false);
  assert.equal(pembatas.izinkan('5.6.7.8'), true);
  kini += 60_000;
  assert.equal(pembatas.izinkan('1.2.3.4'), true);
});

await uji('pilih opsi: cocok tidak peka huruf; tidak cocok -> null', async () => {
  const opsi = normalisasiOpsi(OPSI_MENTAH);
  assert.equal(pilihOpsiOngkir(opsi, 'JNE', 'reg')?.ongkir, 15000);
  assert.equal(pilihOpsiOngkir(opsi, 'jne', 'YES'), null);
  assert.equal(pilihOpsiOngkir(opsi, 'wahana', 'REG'), null);
  assert.equal(pilihOpsiOngkir(opsi, '', ''), null);
});

await uji('upstream gagal/bentuk rusak: ongkir_gagal tanpa bocor error mentah', async () => {
  const { fetchFn } = mockFetch(() => ({ status: 500, body: { message: 'rahasia upstream' } }));
  const klien = buatKlienOngkir({ apiKey: 'kunci-uji', originId: '555', fetchFn, cache: new CacheTtl() });
  const hasil = await klien.hitungOngkir({ destinationId: '678', beratGram: 1000 });
  assert.deepEqual(hasil, { ok: false, error: 'ongkir_gagal', fallback: 'konfirmasi_admin' });
  assert.equal(JSON.stringify(hasil).includes('rahasia'), false);

  const rusak = buatKlienOngkir({
    apiKey: 'kunci-uji',
    originId: '555',
    fetchFn: async () => ({ ok: true, status: 200, json: async () => ({ data: 'bukan array' }) }),
    cache: new CacheTtl(),
  });
  assert.equal((await rusak.cariTujuan('solo')).ok, false);
  // Semua opsi tidak lolos whitelist/cost -> gagal, bukan opsi kosong palsu.
  const kosong = buatKlienOngkir({
    apiKey: 'kunci-uji',
    originId: '555',
    fetchFn: async () => ({
      ok: true,
      status: 200,
      json: async () => ({ data: [{ code: 'wahana', service: 'REG', cost: 1000 }] }),
    }),
    cache: new CacheTtl(),
  });
  assert.deepEqual(await kosong.hitungOngkir({ destinationId: '678', beratGram: 1000 }), {
    ok: false,
    error: 'ongkir_gagal',
    fallback: 'konfirmasi_admin',
  });
});

console.log(`\n${lolos} uji ongkir lolos`);
