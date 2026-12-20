/**
 * POST /api/kirim-cv — penerimaan CV pelamar (kontrak Control
 * docs/job-applications-schema.sql, BELUM dijalankan produksi).
 * Multipart {nama,wa,email,posisi,pesan,cv:PDF<=5MB}.
 * Unggah bucket privat cv-pelamar (policy anon-insert terbatas),
 * lalu insert job_applications status 'baru'. Skema/bucket belum
 * ada -> 503 cv_belum_aktif jujur, tidak ada sukses palsu.
 * kode_singkat 8 karakter digenerate server dan WAJIB tersimpan
 * (satu-satunya kunci cek lamaran publik, mudah disimpan pelamar);
 * kolom/RPC belum ada -> 503 jujur.
 * Insert profil dikunci: login -> insert memakai JWT pemilik
 * (RLS global_identity_id = auth.uid), tanpa login gid selalu null.
 * Tidak ada fallback melepas gid/kode diam-diam.
 */
import type { APIRoute } from 'astro';
import { cekAntiSpam } from '../../logic/anti-spam';
export const prerender = false;
const env = (n: string) => (typeof process !== 'undefined' ? process.env?.[n] : '') || '';
const URL_SB = (env('PUBLIC_SUPABASE_URL') || env('SUPABASE_URL')).replace(/\/$/, '');
const ANON = env('PUBLIC_SUPABASE_ANON_KEY') || env('SUPABASE_ANON_KEY') || env('SUPABASE_PUBLISHABLE_KEY');
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const teks = (v: FormDataEntryValue | null, maks: number) =>
  (typeof v === 'string' ? v.trim().slice(0, maks) : '');
// Kode singkat 8 karakter tanpa huruf ambigu (0/O/1/I/L dibuang):
// 31^8 ≈ 8,5e11 kombinasi, unik dikunci indeks database.
const ABJAD_KODE = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const buatKodeSingkat = () => {
  let kode = '';
  while (kode.length < 8) {
    const acak = crypto.getRandomValues(new Uint8Array(16));
    for (const b of acak) {
      if (b >= 248) continue; // rejection sampling: 248 = 31*8, tanpa bias
      kode += ABJAD_KODE[b % 31];
      if (kode.length === 8) break;
    }
  }
  return kode;
};
const tampilKode = (kode: string) => `${kode.slice(0, 4)}-${kode.slice(4)}`;

export const POST: APIRoute = async ({ request }) => {
  if (!URL_SB || !ANON) return json(503, { ok: false, error: 'cv_belum_aktif', message: 'Penerimaan CV online belum aktif.' });
  let form: FormData;
  try { form = await request.formData(); } catch { return json(400, { ok: false, message: 'Form tidak terbaca.' }); }
  const spam = await cekAntiSpam(request, 'kirim-cv', {
    website: form.get('website'),
    mulai: form.get('mulai'),
  });
  if (!spam.ok) return json(429, { ok: false, error: 'terlalu_cepat', message: 'Tunggu sebentar lalu coba lagi.' });
  const nama = teks(form.get('nama'), 120);
  const wa = teks(form.get('wa'), 20);
  const email = teks(form.get('email'), 160);
  const posisi = teks(form.get('posisi'), 120);
  const pesan = teks(form.get('pesan'), 4000);
  const jobOpeningId = teks(form.get('job_opening_id'), 64);
  const cv = form.get('cv');
  if (nama.length < 2) return json(400, { ok: false, message: 'Nama wajib diisi.' });
  if (wa.replace(/\D/g, '').length < 9) return json(400, { ok: false, message: 'Nomor WhatsApp tidak valid.' });
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json(400, { ok: false, message: 'Email tidak valid.' });
  if (posisi.length < 2) return json(400, { ok: false, message: 'Posisi wajib diisi.' });
  if (!(cv instanceof File) || !cv.size) return json(400, { ok: false, message: 'Berkas CV PDF wajib dipilih.' });
  if (cv.size > 5 * 1024 * 1024) return json(400, { ok: false, message: 'Berkas CV lebih dari 5 MB.' });
  const bytes = new Uint8Array(await cv.arrayBuffer());
  if (String.fromCharCode(...bytes.slice(0, 4)) !== '%PDF')
    return json(400, { ok: false, message: 'Berkas CV harus PDF asli.' });

  const aman = cv.name.toLowerCase().replace(/[^a-z0-9.]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'cv.pdf';
  const kini = new Date();
  const path = `${kini.getUTCFullYear()}/${String(kini.getUTCMonth() + 1).padStart(2, '0')}/${crypto.randomUUID()}-${aman}`;
  const headers = { apikey: ANON, Authorization: `Bearer ${ANON}` };
  const unggah = await fetch(`${URL_SB}/storage/v1/object/cv-pelamar/${path}`, {
    method: 'POST', headers: { ...headers, 'content-type': 'application/pdf' }, body: bytes,
  }).catch(() => null);
  if (!unggah?.ok)
    return json(503, { ok: false, error: 'cv_belum_aktif', message: 'Penerimaan CV online belum aktif.' });

  // Ikat ke profil Akun Kasol bila login (JWT diverifikasi server).
  // Token dikirim tapi tidak sah -> tolak, jangan diam-diam jadi anon.
  let gid: string | null = null;
  const auth = request.headers.get('authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (token) {
    const u = await fetch(`${URL_SB}/auth/v1/user`, { headers: { apikey: ANON, Authorization: `Bearer ${token}` } }).catch(() => null);
    const user = u?.ok ? await u.json().catch(() => null) : null;
    if (!user?.id)
      return json(401, { ok: false, message: 'Sesi login tidak sah. Masuk lagi, atau kirim CV tanpa login.' });
    gid = String(user.id);
  }
  // Insert memakai JWT pemilik bila login supaya RLS bisa mengunci
  // global_identity_id = auth.uid(); anon selalu gid null.
  // Kode singkat bentrok (409 indeks unik) -> generate ulang, maks 5x.
  for (let coba = 0; coba < 5; coba++) {
    const kodeSingkat = buatKodeSingkat();
    const res = await fetch(`${URL_SB}/rest/v1/job_applications`, {
      method: 'POST',
      headers: { apikey: ANON, Authorization: `Bearer ${token || ANON}`, 'content-type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({ nama, wa, email, posisi, pesan, cv_path: path, kode_lacak: crypto.randomUUID(), kode_singkat: kodeSingkat, global_identity_id: gid, ...(jobOpeningId ? { job_opening_id: jobOpeningId } : {}) }),
    }).catch(() => null);
    if (res?.ok)
      return json(200, { ok: true, status: 'baru', kode_singkat: tampilKode(kodeSingkat), kode_lacak: tampilKode(kodeSingkat) });
    if (res?.status !== 409) break;
  }
  return json(503, { ok: false, error: 'cv_belum_aktif', message: 'Penerimaan CV online belum aktif.' });
};
