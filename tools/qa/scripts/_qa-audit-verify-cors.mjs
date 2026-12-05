/**
 * QA verifikasi pasca-deploy account-register (2026-11-10):
 *  1. Origin resmi  → boleh (201)
 *  2. Origin asing   → ditolak (403 origin_not_allowed), akun TIDAK dibuat
 *  3. Tanpa Origin   → boleh (jalur server-ke-server = proxy Control)
 * Semua akun uji dibersihkan.
 */
import fs from 'node:fs';

const env = Object.fromEntries(
  fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)
    .filter((l) => l && !l.trim().startsWith('#') && l.includes('='))
    .map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, '')]; })
);
const SB = env.SUPABASE_URL, SVC = env.SUPABASE_SERVICE_ROLE_KEY, ANON = env.SUPABASE_ANON_KEY;
const S = (k) => ({ apikey: k, Authorization: `Bearer ${k}`, 'Content-Type': 'application/json' });
const WA = ['628990010097', '628990010096', '628990010095'];

async function daftar(wa, { origin } = {}) {
  const headers = { ...S(ANON) };
  if (origin !== undefined) headers.Origin = origin;
  const r = await fetch(`${SB}/functions/v1/account-register`, {
    method: 'POST', headers, body: JSON.stringify({ wa, pin: '123456', nama: 'QA Verifikasi' }),
  });
  let body = {};
  try { body = await r.json(); } catch { /* bukan JSON */ }
  return { status: r.status, acao: r.headers.get('access-control-allow-origin'), body };
}

async function bersihkan(wa) {
  const gi = await fetch(`${SB}/rest/v1/global_identities?phone_e164=eq.${wa}&select=id`, { headers: S(SVC) });
  const rows = (await gi.json()) || [];
  for (const r of rows) {
    for (const t of ['referral_partners', 'app_memberships', 'licenses']) {
      await fetch(`${SB}/rest/v1/${t}?global_identity_id=eq.${r.id}`, { method: 'DELETE', headers: S(SVC) });
    }
    await fetch(`${SB}/rest/v1/global_identities?id=eq.${r.id}`, { method: 'DELETE', headers: S(SVC) });
  }
  const au = await fetch(`${SB}/auth/v1/admin/users?per_page=1000`, { headers: S(SVC) });
  const auj = await au.json();
  for (const u of (auj.users || []).filter((x) => String(x.email || '') === `${wa}@accounts.kasirsolo.local`)) {
    await fetch(`${SB}/auth/v1/admin/users/${u.id}`, { method: 'DELETE', headers: { apikey: SVC, Authorization: `Bearer ${SVC}` } });
  }
}

try {
  console.log('1) ORIGIN RESMI (kq5beta):');
  const a = await daftar(WA[0], { origin: 'https://kq5beta.vercel.app' });
  console.log('   →', a.status, '| ACAO:', a.acao, '| ok:', a.body.ok, '| code:', a.body.code || '-');

  console.log('\n2) ORIGIN ASING (https://evil.example):');
  const b = await daftar(WA[1], { origin: 'https://evil.example' });
  console.log('   →', b.status, '| ACAO:', b.acao, '| ok:', b.body.ok, '| code:', b.body.code || '-');
  const cek = await fetch(`${SB}/rest/v1/global_identities?phone_e164=eq.${WA[1]}&select=id`, { headers: S(SVC) });
  console.log('   akun ikut dibuat?', ((await cek.json()) || []).length > 0 ? 'YA (BAHAYA)' : 'TIDAK (benar)');

  console.log('\n3) TANPA ORIGIN (server-ke-server = proxy Control):');
  const c = await daftar(WA[2]);
  console.log('   →', c.status, '| ACAO:', c.acao, '| ok:', c.body.ok, '| code:', c.body.code || '-');

  console.log('\n4) LOGIN akun hasil (1):');
  if (a.body.ok) {
    const tok = await fetch(`${SB}/auth/v1/token?grant_type=password`, {
      method: 'POST', headers: S(ANON), body: JSON.stringify({ email: `${WA[0]}@accounts.kasirsolo.local`, password: '123456' }),
    });
    const tj = await tok.json().catch(() => ({}));
    console.log('   login →', tok.status, '| token:', !!tj.access_token);
  }
} finally {
  console.log('\n--- CLEANUP ---');
  for (const wa of WA) { await bersihkan(wa); console.log('  bersihkan', wa, 'selesai'); }
  for (const wa of WA) {
    const chk = await fetch(`${SB}/rest/v1/global_identities?phone_e164=eq.${wa}&select=id`, { headers: S(SVC) });
    const left = ((await chk.json()) || []).length;
    if (left) console.log('  ⚠️ SISA', wa, left);
  }
  console.log('  selesai');
}
