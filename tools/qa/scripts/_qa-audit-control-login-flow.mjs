/**
 * QA E2E — alur "Siapkan Login" lewat proxy Control (/api/rest → edge function).
 * Meniru persis yang dilakukan browser Control:
 *   GET /api/token  → token session
 *   POST /api/rest  → { method:'POST', path:'/functions/v1/account-register', data:{wa,pin,nama} }
 * Nomor uji: 628990010094 (dibersihkan di akhir).
 */
import fs from 'node:fs';

const env = Object.fromEntries(
  fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)
    .filter((l) => l && !l.trim().startsWith('#') && l.includes('='))
    .map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, '')]; })
);
const SB = env.SUPABASE_URL, SVC = env.SUPABASE_SERVICE_ROLE_KEY;
const S = (k) => ({ apikey: k, Authorization: `Bearer ${k}`, 'Content-Type': 'application/json' });
const BASE = 'http://127.0.0.1:8082';
const WA = '628990010094', PIN = '654321', NAMA = 'QA Siapkan Login';

async function bersihkan() {
  const gi = await fetch(`${SB}/rest/v1/global_identities?phone_e164=eq.${WA}&select=id`, { headers: S(SVC) });
  for (const r of (await gi.json()) || []) {
    for (const t of ['referral_partners', 'app_memberships', 'licenses']) {
      await fetch(`${SB}/rest/v1/${t}?global_identity_id=eq.${r.id}`, { method: 'DELETE', headers: S(SVC) });
    }
    await fetch(`${SB}/rest/v1/global_identities?id=eq.${r.id}`, { method: 'DELETE', headers: S(SVC) });
  }
  const au = await fetch(`${SB}/auth/v1/admin/users?per_page=1000`, { headers: S(SVC) });
  for (const u of (await au.json()).users || []) {
    if (String(u.email || '') === `${WA}@accounts.kasirsolo.local`) {
      await fetch(`${SB}/auth/v1/admin/users/${u.id}`, { method: 'DELETE', headers: { apikey: SVC, Authorization: `Bearer ${SVC}` } });
    }
  }
}

const json = async (r) => { try { return await r.json(); } catch { return {}; } };

try {
  // 0) Siapkan kondisi: identitas TANPA auth user (s replicate "Buat Akun Hub").
  const ins = await fetch(`${SB}/rest/v1/global_identities`, {
    method: 'POST',
    headers: { ...S(SVC), Prefer: 'return=representation' },
    body: JSON.stringify({ phone_e164: WA, display_name: NAMA, status: 'active' }),
  });
  const rows = await json(ins);
  const gid = (Array.isArray(rows) ? rows[0] : null)?.id;
  console.log('0) Identitas dibuat (tanpa auth user):', gid ? 'OK' : 'GAGAL', ins.status);

  // 1) Token session dari dev server Control.
  const tok = await fetch(`${BASE}/api/token`, { headers: { Accept: 'application/json' } });
  const tokJson = await json(tok);
  console.log('1) GET /api/token →', tok.status, '| token:', !!tokJson.token);

  // 2) Panggil proxy: PERSIS bentuk yang dipakai control/js/api.js.
  const r = await fetch(`${BASE}/api/rest`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-session-key': tokJson.token || '' },
    body: JSON.stringify({ method: 'POST', path: '/functions/v1/account-register', data: { wa: WA, pin: PIN, nama: NAMA } }),
  });
  const body = await json(r);
  console.log('2) POST /api/rest (account-register) →', r.status, '| ok:', body.ok, '| code:', body.code || '-', '| gid:', body.gid || '-');

  // 3) Apakah auth user benar-benar dibuat? (inilah yang dulu tidak pernah terjadi)
  const au = await fetch(`${SB}/auth/v1/admin/users?per_page=1000`, { headers: S(SVC) });
  const user = ((await au.json()).users || []).find((u) => String(u.email || '') === `${WA}@accounts.kasirsolo.local`);
  console.log('3) Auth user dibuat:', user ? `YA (id ${user.id})` : 'TIDAK');

  const gi2 = await fetch(`${SB}/rest/v1/global_identities?id=eq.${gid}&select=id,auth_user_id,status`, { headers: S(SVC) });
  console.log('4) Identitas sekarang:', JSON.stringify((await gi2.json()) || []));

  // 4) Login dengan PIN yang dibuat admin → harus bisa masuk.
  const login = await fetch(`${SB}/auth/v1/token?grant_type=password`, {
    method: 'POST', headers: S(env.SUPABASE_ANON_KEY),
    body: JSON.stringify({ email: `${WA}@accounts.kasirsolo.local`, password: PIN }),
  });
  const loginBody = await json(login);
  console.log('5) Login WA+PIN hasil "Siapkan Login" →', login.status, '| token:', !!loginBody.access_token, '|', loginBody.msg || loginBody.error_code || '');

  // 5) Register ulang via proxy → harus 409 (artinya idempoten).
  const r2 = await fetch(`${BASE}/api/rest`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-session-key': tokJson.token || '' },
    body: JSON.stringify({ method: 'POST', path: '/functions/v1/account-register', data: { wa: WA, pin: PIN, nama: NAMA } }),
  });
  const body2 = await json(r2);
  console.log('6) Panggil kedua kali →', r2.status, '| code:', body2.code || '-');
} finally {
  await bersihkan();
  const chk = await fetch(`${SB}/rest/v1/global_identities?phone_e164=eq.${WA}&select=id`, { headers: S(SVC) });
  console.log('\nCLEANUP — sisa identitas:', ((await chk.json()) || []).length);
}
