/**
 * QA E2E — verifikasi kredensial hasil "Siapkan Login" (akun Rejeki Moro /
 * WA 6282325103336, 2 aplikasi: kaki5 + rosok) + cleanup restore.
 */
import fs from 'node:fs';

const env = Object.fromEntries(
  fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)
    .filter((l) => l && !l.trim().startsWith('#') && l.includes('='))
    .map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, '')]; })
);
const SB = env.SUPABASE_URL, SVC = env.SUPABASE_SERVICE_ROLE_KEY, ANON = env.SUPABASE_ANON_KEY;
const S = (k) => ({ apikey: k, Authorization: `Bearer ${k}`, 'Content-Type': 'application/json' });
const WA = '6282325103336', PIN = '864209', EMAIL = `${WA}@accounts.kasirsolo.local`;

const restore = process.argv.includes('--restore');

const au = await fetch(`${SB}/auth/v1/admin/users?per_page=1000`, { headers: S(SVC) });
const user = ((await au.json()).users || []).find((u) => String(u.email || '') === EMAIL);
console.log('auth user utk WA tsb:', user ? `ADA (${user.id})` : 'TIDAK ADA');

if (user) {
  const tok = await fetch(`${SB}/auth/v1/token?grant_type=password`, {
    method: 'POST', headers: S(ANON), body: JSON.stringify({ email: EMAIL, password: PIN }),
  });
  const tj = await tok.json().catch(() => ({}));
  console.log('1) LOGIN WA+PIN hasil Siapkan Login →', tok.status, '| token:', !!tj.access_token, '|', tj.msg || tj.error_code || '');

  if (tj.access_token) {
    const AT = tj.access_token;
    for (const key of ['kaki5', 'rosok']) {
      const r = await fetch(`${SB}/rest/v1/rpc/app_my_access`, {
        method: 'POST', headers: { ...S(ANON), Authorization: `Bearer ${AT}` }, body: JSON.stringify({ p_app_key: key }),
      });
      const d = await r.json().catch(() => ({}));
      console.log(`2) app_my_access(${key}) →`, r.status, '| role:', d.role, '| has_access:', d.has_access, '| outlet:', d.outlet_nama || '-');
    }
    const prof = await fetch(`${SB}/rest/v1/rpc/account_my_profile`, {
      method: 'POST', headers: { ...S(ANON), Authorization: `Bearer ${AT}` }, body: '{}',
    });
    const p = await prof.json().catch(() => ({}));
    console.log('3) account_my_profile → nama:', p.nama, '| mitra:', p.mitra?.code || '-', '| status:', p.status);
  }
}

if (restore) {
  console.log('\n--- RESTORE: kembalikan akun ke kondisi awal (tanpa kredensial) ---');
  const d1 = await fetch(`${SB}/auth/v1/admin/users/${user.id}`, { method: 'DELETE', headers: { apikey: SVC, Authorization: `Bearer ${SVC}` } });
  console.log('  hapus auth user:', d1.status);
  const gi = await fetch(`${SB}/rest/v1/global_identities?phone_e164=eq.${WA}&select=id`, { headers: S(SVC) });
  for (const r of (await gi.json()) || []) {
    const d2 = await fetch(`${SB}/rest/v1/global_identities?id=eq.${r.id}`, {
      method: 'PATCH', headers: S(SVC), body: JSON.stringify({ auth_user_id: null }),
    });
    console.log('  reset auth_user_id:', d2.status);
  }
  const cek = await fetch(`${SB}/rest/v1/global_identities?phone_e164=eq.${WA}&select=id,auth_user_id`, { headers: S(SVC) });
  console.log('  kondisi akhir:', JSON.stringify(await cek.json()));
}
