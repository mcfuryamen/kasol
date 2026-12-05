/**
 * QA audit read-only — konsistensi data akun kasol (live).
 * Tidak mengubah data. Tidak mencetak secret / PII penuh.
 */
import fs from 'node:fs';

const env = Object.fromEntries(
  fs.readFileSync('.env.local', 'utf8')
    .split(/\r?\n/).filter((l) => l && !l.trim().startsWith('#') && l.includes('='))
    .map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, '')]; })
);
const SB = env.SUPABASE_URL, SVC = env.SUPABASE_SERVICE_ROLE_KEY, ANON = env.SUPABASE_ANON_KEY;
const H = (k) => ({ apikey: k, Authorization: `Bearer ${k}`, 'Content-Type': 'application/json' });

const get = async (path, k = SVC) => {
  const r = await fetch(`${SB}/rest/v1/${path}`, { headers: { apikey: k, Authorization: `Bearer ${k}` } });
  return { status: r.status, data: await r.json().catch(() => null) };
};
const mask = (wa) => wa ? String(wa).slice(0, 4) + '…' + String(wa).slice(-2) : null;

console.log('=== global_identities ===');
const gi = await get('global_identities?select=id,phone_e164,status,auth_user_id,created_at&order=created_at.desc&limit=200');
const rows = gi.data || [];
console.log('total sample:', rows.length);
const noAuth = rows.filter((r) => !r.auth_user_id);
console.log('tanpa auth_user_id:', noAuth.length);
console.log('contoh tanpa auth:', noAuth.slice(0, 6).map((r) => ({ wa: mask(r.phone_e164), status: r.status, dibuat: String(r.created_at).slice(0, 10) })));

console.log('\n=== auth users (akun yang bisa login) ===');
const au = await fetch(`${SB}/auth/v1/admin/users?per_page=200`, { headers: H(SVC) });
const auJson = await au.json().catch(() => ({}));
const users = auJson.users || [];
console.log('total auth user:', auJson.total_users ?? auJson.total ?? users.length);
const authEmails = new Set(users.map((u) => String(u.email || '').split('@')[0]));
const giWa = rows.map((r) => String(r.phone_e164 || ''));
console.log('identitas yang TIDAK punya auth user:', giWa.filter((w) => w && !authEmails.has(w)).length);

console.log('\n=== app_memberships ===');
const am = await get('app_memberships?select=*&limit=500');
const mem = am.data || [];
const byApp = {};
for (const m of mem) {
  const k = `${m.app_key}|${m.role}|${m.status}`;
  byApp[k] = (byApp[k] || 0) + 1;
}
console.log('total:', mem.length, byApp);

console.log('\n=== licenses ===');
const lic = await get('licenses?select=id,app_type,status,global_identity_id,max_devices&limit=500');
const lics = lic.data || [];
console.log('total:', lics.length);
const orphan = lics.filter((l) => !l.global_identity_id);
console.log('lisensi tanpa global_identity_id:', orphan.length, orphan.slice(0, 5).map((l) => l.app_type));

console.log('\n=== license_devices ===');
const dev = await get('license_devices?select=id,license_id,status&limit=500');
console.log('total:', (dev.data || []).length);

console.log('\n=== auth user tanpa identitas global (yatim) ===');
const orphanAuth = users.filter((u) => String(u.email || '').endsWith('@accounts.kasirsolo.local'))
  .filter((u) => !giWa.includes(String(u.email || '').split('@')[0]));
console.log(orphanAuth.length, orphanAuth.slice(0, 6).map((u) => ({ wa: mask(String(u.email).split('@')[0]), dibuat: String(u.created_at).slice(0, 10) })));

// anon bisa baca RPC yang butuh sesi?
console.log('\n=== grant check (anon, tanpa sesi) ===');
for (const fn of ['account_my_profile', 'app_my_access']) {
  const r = await fetch(`${SB}/rest/v1/rpc/${fn}`, { method: 'POST', headers: H(ANON), body: JSON.stringify(fn === 'app_my_access' ? { p_app_key: 'kaki5' } : {}) });
  console.log(`  ${fn} → ${r.status} ${(await r.text()).slice(0, 120)}`);
}
