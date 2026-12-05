/**
 * QA — cleanup artefak E2E (2026-11-10).
 * Akun uji dihapus; akun "Rejeki Moro" (WA 6282325103336) dikembalikan ke
 * kondisi awal (auth user dihapus, auth_user_id dikosongkan).
 */
import fs from 'node:fs';

const env = Object.fromEntries(
  fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)
    .filter((l) => l && !l.trim().startsWith('#') && l.includes('='))
    .map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, '')]; })
);
const SB = env.SUPABASE_URL, SVC = env.SUPABASE_SERVICE_ROLE_KEY;
const S = (k) => ({ apikey: k, Authorization: `Bearer ${k}`, 'Content-Type': 'application/json' });
const q = async (p) => { const r = await fetch(`${SB}/rest/v1/${p}`, { headers: S(SVC) }); return r.json(); };

const UJI = ['628990010091', '628990010090', '628990010088'];
const PULIH = '6282325103336';   // akun uji Control (Siapkan Login) → restore

async function hapusAuthUser(email) {
  const au = await fetch(`${SB}/auth/v1/admin/users?per_page=1000`, { headers: S(SVC) });
  for (const u of (await au.json()).users || []) {
    if (String(u.email || '') === email) {
      const r = await fetch(`${SB}/auth/v1/admin/users/${u.id}`, { method: 'DELETE', headers: { apikey: SVC, Authorization: `Bearer ${SVC}` } });
      console.log(`  auth user ${email} → ${r.status}`);
    }
  }
}

console.log('=== Hapus akun uji ===');
for (const wa of UJI) {
  const rows = await q(`global_identities?phone_e164=eq.${wa}&select=id`);
  for (const r of rows) {
    for (const t of ['referral_partners', 'referral_referrals', 'app_memberships', 'licenses', 'license_devices']) {
      await fetch(`${SB}/rest/v1/${t}?global_identity_id=eq.${r.id}`, { method: 'DELETE', headers: S(SVC) });
    }
    const d = await fetch(`${SB}/rest/v1/global_identities?id=eq.${r.id}`, { method: 'DELETE', headers: S(SVC) });
    console.log(`  identitas ${wa} → ${d.status}`);
  }
  await hapusAuthUser(`${wa}@accounts.kasirsolo.local`);
}

console.log('\n=== Restore akun "Rejeki Moro" (WA ' + PULIH + ') ===');
{
  const rows = await q(`global_identities?phone_e164=eq.${PULIH}&select=id,auth_user_id`);
  for (const r of rows) {
    if (r.auth_user_id) {
      const d = await fetch(`${SB}/rest/v1/global_identities?id=eq.${r.id}`, {
        method: 'PATCH', headers: S(SVC), body: JSON.stringify({ auth_user_id: null }),
      });
      console.log('  reset auth_user_id →', d.status);
    }
  }
  await hapusAuthUser(`${PULIH}@accounts.kasirsolo.local`);
}

console.log('\n=== State akhir ===');
const gi = await q('global_identities?select=id,auth_user_id');
console.log('  global_identities:', gi.length, '| dengan auth:', gi.filter((r) => r.auth_user_id).length);
const am = await q('app_memberships?select=id,app_key,role');
console.log('  app_memberships:', am.length, JSON.stringify(am.map((m) => m.app_key + '/' + m.role)));
const lic = await q('licenses?select=id');
console.log('  licenses:', lic.length);
const dev = await q('license_devices?select=id');
console.log('  license_devices:', dev.length);
const cl = await q('clients?select=id');
console.log('  clients:', cl.length);
const au = await fetch(`${SB}/auth/v1/admin/users?per_page=1000`, { headers: S(SVC) });
const kasol = ((await au.json()).users || []).filter((u) => String(u.email || '').endsWith('@accounts.kasirsolo.local'));
console.log('  auth user akun kasol:', kasol.length);
const sisa = [];
for (const wa of [...UJI, PULIH]) {
  const r = await q(`global_identities?phone_e164=eq.${wa}&select=id,auth_user_id`);
  if (r.length) sisa.push({ wa, ...r[0] });
}
console.log('  sisa akun uji:', JSON.stringify(sisa));
