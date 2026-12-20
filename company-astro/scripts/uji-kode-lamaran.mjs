#!/usr/bin/env node
/* Uji lokal Cek Lamaran kode-saja + kunci insert profil.
 * Mock Supabase di 127.0.0.1:54399 + chunk endpoint hasil build.
 * Jalankan sesudah build: node scripts/uji-kode-lamaran.mjs
 * Bukti: nama/WA ditolak, kode UUID lolos satu lamaran tanpa kode
 * dikembalikan, login daftar sendiri, insert anon gid null,
 * insert login memakai JWT pemilik + gid pemilik, token palsu 401. */
import { createServer } from 'node:http';
import { readdirSync } from 'node:fs';

const KODE = '11111111-2222-4333-8444-555555555555';
const KODE_SINGKAT = 'K7QX3M9P';
const GID = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
const catat = { insert: [], rpc: [] };
const mock = createServer((req, res) => {
  let body = '';
  req.on('data', (c) => (body += c));
  req.on('end', () => {
    const j = (code, obj) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(obj)); };
    const auth = req.headers.authorization || '';
    if (req.url === '/auth/v1/user')
      return auth === 'Bearer token-sah' ? j(200, { id: GID }) : j(401, {});
    if (req.url.startsWith('/rest/v1/rpc/')) {
      const nama = req.url.split('/').pop();
      catat.rpc.push({ nama, auth, body: body ? JSON.parse(body) : {} });
      if (nama === 'lamaran_saya')
        return auth === 'Bearer token-sah'
          ? j(200, [{ status: 'dilihat', posisi: 'Teknisi', created_at: '2026-12-18T00:00:00Z', kode_lacak: KODE, kode_singkat: KODE_SINGKAT }])
          : j(401, {});
      if (nama === 'cek_lamaran_kode_singkat')
        return JSON.parse(body).p_kode_singkat === KODE_SINGKAT
          ? j(200, [{ status: 'baru', posisi: 'Teknisi', created_at: '2026-12-18T00:00:00Z' }])
          : j(200, []);
      if (nama === 'cek_lamaran_kode')
        return JSON.parse(body).p_kode_lacak === KODE
          ? j(200, [{ status: 'baru', posisi: 'Teknisi', created_at: '2026-12-18T00:00:00Z' }])
          : j(200, []);
      return j(404, {});
    }
    if (req.url.startsWith('/storage/v1/object/cv-pelamar/')) return j(200, { Key: 'x' });
    if (req.url === '/rest/v1/job_applications' && req.method === 'POST') {
      const isi = JSON.parse(body);
      if (isi.nama === 'Bentrok Sekali' && !catat.bentrok) {
        catat.bentrok = true; catat.insert.push({ auth, body: isi, bentrok: true });
        res.writeHead(409, { 'content-type': 'application/json' });
        return res.end(JSON.stringify({ code: '23505' }));
      }
      catat.insert.push({ auth, body: isi });
      res.writeHead(201); return res.end();
    }
    // Loader konten Company: jawab kosong supaya halaman tetap render.
    if (req.url.startsWith('/rest/v1/')) return j(200, []);
    return j(404, {});
  });
});
await new Promise((r) => mock.listen(54399, '127.0.0.1', r));

// Impor chunk endpoint hasil `npm run build` langsung (dev kedua
// ditolak Astro selagi dev utama 13131 jalan). Env diarahkan ke mock
// SEBELUM chunk dimuat karena URL/anon dibaca saat modul dimuat.
process.env.PUBLIC_SUPABASE_URL = 'http://127.0.0.1:54399';
process.env.SUPABASE_URL = 'http://127.0.0.1:54399';
process.env.PUBLIC_SUPABASE_ANON_KEY = 'anon-mock';
process.env.SUPABASE_ANON_KEY = 'anon-mock';
const CHUNKS = new URL('../.vercel/output/_functions/chunks/', import.meta.url);
const muat = async (awal) => {
  const f = readdirSync(CHUNKS).find((n) => n.startsWith(awal) && n.endsWith('.mjs'));
  if (!f) throw new Error('chunk ' + awal + ' tidak ada — jalankan npm run build dulu');
  return (await import(new URL(f, CHUNKS))).page();
};
const statusApi = await muat('status-lamaran_');
const kirimApi = await muat('kirim-cv_');
const panggil = async (api, request) => {
  const res = await api.POST({ request });
  return { status: res.status, j: await res.json().catch(() => ({})) };
};

let lolos = 0, gagal = 0;
const cek = (nama, ok) => { console.log((ok ? '✓' : '✗'), nama); ok ? lolos++ : gagal++; };
const post = (path, body, token) => panggil(statusApi, new Request('http://uji' + path, {
  method: 'POST',
  headers: { 'content-type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  body: JSON.stringify(body),
}));

let r = await post('/api/status-lamaran', { cari: 'Budi Santoso' });
cek('cari nama ditolak 400', r.status === 400);
r = await post('/api/status-lamaran', { wa: '081234567890' });
cek('cari WA ditolak 400', r.status === 400);
r = await post('/api/status-lamaran', { kode_lacak: '081234567890' });
cek('kode bukan format ditolak 400', r.status === 400);
r = await post('/api/status-lamaran', { kode_singkat: 'k7qx-3m9p' });
cek('kode singkat huruf kecil+tanda hubung lolos', r.status === 200 && r.j.lamaran?.length === 1);
r = await post('/api/status-lamaran', { kode_singkat: 'ZZZZ9999' });
cek('kode singkat asing 404', r.status === 404);
r = await post('/api/status-lamaran', { kode_lacak: KODE });
cek('kode sistem lolos 1 lamaran', r.status === 200 && r.j.lamaran?.length === 1 && r.j.sumber === 'kode');
cek('kode tidak dikembalikan ke publik', !('kode_lacak' in (r.j.lamaran?.[0] || {})));
r = await post('/api/status-lamaran', { kode_lacak: '99999999-8888-4777-8666-555555555555' });
cek('kode asing 404', r.status === 404);
r = await post('/api/status-lamaran', {}, 'token-sah');
cek('login daftar lamaran sendiri', r.status === 200 && r.j.sumber === 'profil' && r.j.lamaran?.length === 1);
cek('profil menampilkan kode singkat terformat', r.j.lamaran?.[0]?.kode_singkat === 'K7QX-3M9P');
cek('RPC nama/WA tidak pernah dipanggil', !catat.rpc.some((x) => x.nama === 'daftar_lamaran_profil'));

const kirim = async (token) => {
  const f = new FormData();
  f.set('nama', 'Budi Santoso'); f.set('wa', '081234567890'); f.set('email', '');
  f.set('posisi', 'Teknisi'); f.set('pesan', '');
  f.set('cv', new Blob(['%PDF-1.4 mock'], { type: 'application/pdf' }), 'cv.pdf');
  return panggil(kirimApi, new Request('http://uji/api/kirim-cv', {
    method: 'POST', body: f,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  }));
};
r = await kirim(null);
cek('kirim anon sukses + kode singkat 8 karakter', r.status === 200
  && /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{4}-[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{4}$/.test(r.j.kode_singkat || ''));
cek('insert anon gid null + kode singkat tersimpan', catat.insert.at(-1)?.body.global_identity_id === null
  && catat.insert.at(-1)?.body.kode_singkat === r.j.kode_singkat.replace('-', ''));
r = await kirim('token-sah');
cek('kirim login sukses', r.status === 200);
cek('insert login JWT pemilik + gid pemilik', catat.insert.at(-1)?.auth === 'Bearer token-sah'
  && catat.insert.at(-1)?.body.global_identity_id === GID);
// Bentrok kode singkat -> generate ulang otomatis
{
  const f = new FormData();
  f.set('nama', 'Bentrok Sekali'); f.set('wa', '081234567890'); f.set('email', '');
  f.set('posisi', 'Teknisi'); f.set('pesan', '');
  f.set('cv', new Blob(['%PDF-1.4 mock'], { type: 'application/pdf' }), 'cv.pdf');
  r = await panggil(kirimApi, new Request('http://uji/api/kirim-cv', { method: 'POST', body: f }));
  const dua = catat.insert.slice(-2);
  cek('bentrok kode digenerate ulang dan sukses', r.status === 200 && dua[0].bentrok === true
    && dua[1].body.kode_singkat !== dua[0].body.kode_singkat);
}
const sebelum = catat.insert.length;
r = await kirim('token-palsu');
cek('token palsu 401 tanpa insert', r.status === 401 && catat.insert.length === sebelum);

console.log(`\n${lolos} lolos, ${gagal} gagal`);
mock.close();
process.exit(gagal ? 1 : 0);
