/**
 * QA audit (read-only) —_flow auth/daftar akun kasol.
 * Cek: RPC yang dipanggil kaki5/mitra/control + edge function account-register
 * benar-benar ADA di schema live PostgREST (tidak PGRST202).
 * Tidak mengubah data apa pun. Tidak mencetak secret.
 */
import fs from 'node:fs';

const env = Object.fromEntries(
  fs.readFileSync('.env.local', 'utf8')
    .split(/\r?\n/)
    .filter((l) => l && !l.trim().startsWith('#') && l.includes('='))
    .map((l) => {
      const i = l.indexOf('=');
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, '')];
    })
);

const SB = env.SUPABASE_URL;
const SVC = env.SUPABASE_SERVICE_ROLE_KEY;
if (!SB || !SVC) { console.error('env kurang'); process.exit(1); }

const h = (k = SVC) => ({ apikey: k, Authorization: `Bearer ${k}` });

// 1) Skema RPC live
const res = await fetch(`${SB}/rest/v1/`, { headers: { ...h(), Accept: 'application/openapi+json' } });
const spec = await res.json();
const live = new Set(
  Object.keys(spec.paths || {})
    .filter((p) => p.startsWith('/rpc/'))
    .map((p) => p.replace('/rpc/', '')),
);
const liveTables = new Set(Object.keys(spec.definitions?.schema?.properties || {}));

const used = {
  'edge account-register': ['account_prepare_identity', 'account_bind_auth_user', 'account_attach_existing_licenses', 'account_ensure_referral_for_gid'],
  'kaki5 account.js': ['app_my_access', 'app_list_members', 'app_add_member', 'app_set_member_role', 'app_remove_member'],
  'kaki5 license.sync.js': ['app_my_license'],
  'mitra account.ts': ['account_my_profile', 'hub_my_licenses', 'account_become_partner', 'account_update_profile', 'account_ensure_referral', 'account_my_summary', 'account_my_referrals', 'account_my_payouts', 'account_request_payout', 'account_create_activation_code'],
};

let missing = 0;
console.log('=== RPC live vs dipakai ===');
for (const [grp, fns] of Object.entries(used)) {
  console.log(`\n[${grp}]`);
  for (const f of fns) {
    const ok = live.has(f);
    if (!ok) missing++;
    console.log(`  ${ok ? 'OK  ' : 'HILANG'}  ${f}`);
  }
}

console.log('\n=== RPC live lain (account_*/app_*/hub_*) ===');
console.log([...live].filter((f) => /^(account_|app_|hub_)/.test(f)).sort().join('\n'));

// 2) Tabel kunci
const tables = ['global_identities', 'app_memberships', 'app_outlets', 'app_licenses', 'app_devices', 'partner_referrals', 'clients'];
console.log('\n=== Tabel kunci ===');
for (const t of tables) console.log(`  ${liveTables.has(t) ? 'OK  ' : 'HILANG'}  ${t}`);

// 3) Smoke: panggil RPC session-scoped pakai service role (harus TIDAK error PGRST202)
console.log('\n=== Smoke call (service role) ===');
for (const [fn, args] of [
  ['app_my_access', { p_app_key: 'kaki5' }],
  ['account_my_profile', {}],
  ['hub_my_licenses', {}],
]) {
  const r = await fetch(`${SB}/rest/v1/rpc/${fn}`, {
    method: 'POST', headers: { ...h(), 'Content-Type': 'application/json' }, body: JSON.stringify(args),
  });
  const t = await r.text();
  console.log(`  ${fn} → HTTP ${r.status} ${t.slice(0, 160).replace(/\s+/g, ' ')}`);
}

console.log(`\nMISSING_TOTAL=${missing}`);
