/** QA — bersihkan sisa artefak uji (628990010099). */
import fs from 'node:fs';
const env = Object.fromEntries(
  fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)
    .filter((l) => l && !l.trim().startsWith('#') && l.includes('='))
    .map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, '')]; })
);
const SB = env.SUPABASE_URL, SVC = env.SUPABASE_SERVICE_ROLE_KEY;
const S = (k) => ({ apikey: k, Authorization: `Bearer ${k}`, 'Content-Type': 'application/json' });

const WA = process.argv[2] || '628990010099';
const EMAIL = `${WA}@accounts.kasirsolo.local`;

const gi = await fetch(`${SB}/rest/v1/global_identities?phone_e164=eq.${WA}&select=id`, { headers: S(SVC) });
const rows = (await gi.json()) || [];
for (const r of rows) {
  for (const t of ['referral_referrals', 'referral_partners', 'partner_referrals', 'app_memberships']) {
    const d = await fetch(`${SB}/rest/v1/${t}?global_identity_id=eq.${r.id}`, { method: 'DELETE', headers: S(SVC) });
    if (d.status === 204) console.log(`hapus ${t} (${r.id}): 204`);
  }
  const d = await fetch(`${SB}/rest/v1/global_identities?id=eq.${r.id}`, { method: 'DELETE', headers: S(SVC) });
  console.log(`hapus global_identities ${r.id}:`, d.status);
}
const au = await fetch(`${SB}/auth/v1/admin/users?per_page=1000`, { headers: S(SVC) });
const auj = await au.json();
for (const u of (auj.users || []).filter((x) => String(x.email || '') === EMAIL)) {
  const d = await fetch(`${SB}/auth/v1/admin/users/${u.id}`, { method: 'DELETE', headers: { apikey: SVC, Authorization: `Bearer ${SVC}` } });
  console.log('hapus auth user', u.id, ':', d.status);
}
const chk = await fetch(`${SB}/rest/v1/global_identities?phone_e164=eq.${WA}&select=id`, { headers: S(SVC) });
console.log('sisa identitas:', ((await chk.json()) || []).length);
const au2 = await fetch(`${SB}/auth/v1/admin/users?per_page=1000`, { headers: S(SVC) });
const au2j = await au2.json();
console.log('sisa auth user:', (au2j.users || []).filter((u) => String(u.email || '') === EMAIL).length);
