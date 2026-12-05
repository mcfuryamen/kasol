/**
 * QA audit E2E alur DAFTAR → LOGIN → AKSES (produksi).
 * Nomor uji 628990010098. Semua artefak dibersihkan di akhir.
 */
import fs from 'node:fs';

const env = Object.fromEntries(
  fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)
    .filter((l) => l && !l.trim().startsWith('#') && l.includes('='))
    .map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, '')]; })
);
const SB = env.SUPABASE_URL, SVC = env.SUPABASE_SERVICE_ROLE_KEY, ANON = env.SUPABASE_ANON_KEY;
const WA = '628990010098', PIN = '123456', NAMA = 'QA Alur Daftar';
const EMAIL = `${WA}@accounts.kasirsolo.local`;
const S = (k) => ({ apikey: k, Authorization: `Bearer ${k}`, 'Content-Type': 'application/json' });
const ORIGIN = 'https://kq5beta.vercel.app';
let gid = null;

async function cleanup() {
  console.log('\n--- CLEANUP ---');
  if (!gid) {
    const f = await fetch(`${SB}/rest/v1/global_identities?phone_e164=eq.${WA}&select=id`, { headers: S(SVC) });
    const fr = (await f.json()) || [];
    if (fr[0]) gid = fr[0].id;
  }
  if (gid) {
    for (const t of ['referral_partners', 'referral_referrals', 'app_memberships', 'licenses']) {
      const d = await fetch(`${SB}/rest/v1/${t}?global_identity_id=eq.${gid}`, { method: 'DELETE', headers: S(SVC) });
      if (d.status === 204) console.log(`  hapus ${t}: 204`);
    }
    const d = await fetch(`${SB}/rest/v1/global_identities?id=eq.${gid}`, { method: 'DELETE', headers: S(SVC) });
    console.log('  hapus global_identities:', d.status);
  }
  const au = await fetch(`${SB}/auth/v1/admin/users?per_page=1000`, { headers: S(SVC) });
  const auj = await au.json();
  for (const u of (auj.users || []).filter((x) => String(x.email || '') === EMAIL)) {
    const d = await fetch(`${SB}/auth/v1/admin/users/${u.id}`, { method: 'DELETE', headers: { apikey: SVC, Authorization: `Bearer ${SVC}` } });
    console.log('  hapus auth user:', d.status);
  }
  const chk = await fetch(`${SB}/rest/v1/global_identities?phone_e164=eq.${WA}&select=id`, { headers: S(SVC) });
  console.log('  sisa identitas:', ((await chk.json()) || []).length);
  const au2 = await fetch(`${SB}/auth/v1/admin/users?per_page=1000`, { headers: S(SVC) });
  const au2j = await au2.json();
  console.log('  sisa auth user:', (au2j.users || []).filter((u) => String(u.email || '') === EMAIL).length);
}

// 0) Preflight CORS dari origin tak terdaftar (tanpa efek samping)
const pre = await fetch(`${SB}/functions/v1/account-register`, {
  method: 'OPTIONS',
  headers: { Origin: 'https://evil.example', 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'apikey,authorization,content-type' },
});
console.log('0) PREFLIGHT origin tak terdaftar → HTTP', pre.status, '| ACAO:', pre.headers.get('access-control-allow-origin'));

// 1) Daftar
const reg = await fetch(`${SB}/functions/v1/account-register`, {
  method: 'POST',
  headers: { apikey: ANON, Authorization: `Bearer ${ANON}`, 'Content-Type': 'application/json', Origin: ORIGIN },
  body: JSON.stringify({ wa: WA, pin: PIN, nama: NAMA }),
});
const rj = await reg.json().catch(() => ({}));
console.log('\n1) DAFTAR → HTTP', reg.status, '| ACAO:', reg.headers.get('access-control-allow-origin'));
console.log('   body:', JSON.stringify({ ok: rj.ok, gid: rj.gid, wa: rj.wa, referral: rj.referral_code, lic: rj.licenses_attached, clients: rj.clients_linked }));
gid = rj.gid || null;

if (rj.ok) {
  // 2) Baris yang otomatis dibuat saat daftar
  console.log('\n2) BARIS OTOMATIS DIBUAT:');
  for (const [label, path] of [
    ['global_identities', 'global_identities?phone_e164=eq.' + WA + '&select=id,status,auth_user_id,display_name'],
    ['app_memberships', 'app_memberships?global_identity_id=eq.' + gid + '&select=app_key,role,status,outlet_ref'],
    ['referral_partners', 'referral_partners?global_identity_id=eq.' + gid + '&select=code,status,tier'],
    ['licenses', 'licenses?global_identity_id=eq.' + gid + '&select=app_type,status'],
  ]) {
    const r = await fetch(`${SB}/rest/v1/${path}`, { headers: S(SVC) });
    const d = (await r.json().catch(() => null)) || [];
    console.log(`   ${label}: ${Array.isArray(d) ? d.length : '?'} →`, JSON.stringify(Array.isArray(d) ? d : d).slice(0, 320));
  }

  // 3) Login
  const tok = await fetch(`${SB}/auth/v1/token?grant_type=password`, {
    method: 'POST', headers: S(ANON), body: JSON.stringify({ email: EMAIL, password: PIN }),
  });
  const tj = await tok.json().catch(() => ({}));
  console.log('\n3) LOGIN → HTTP', tok.status, '| token:', !!tj.access_token, '| app_metadata:', JSON.stringify(tj.user?.app_metadata));
  const AT = tj.access_token;

  if (AT) {
    for (const [label, fn, args] of [
      ['app_my_access', 'app_my_access', { p_app_key: 'kaki5' }],
      ['app_my_license', 'app_my_license', { p_app_key: 'kaki5', p_device_code: 'QA-AUDIT-DEV', p_device_label: 'QA Audit' }],
      ['account_my_profile', 'account_my_profile', {}],
      ['hub_my_licenses', 'hub_my_licenses', {}],
      ['account_my_summary', 'account_my_summary', {}],
    ]) {
      const r = await fetch(`${SB}/rest/v1/rpc/${fn}`, {
        method: 'POST', headers: { apikey: ANON, Authorization: `Bearer ${AT}`, 'Content-Type': 'application/json' }, body: JSON.stringify(args),
      });
      console.log(`4) ${label} → HTTP ${r.status} |`, (await r.text()).slice(0, 340));
    }
  }

  // 5) Daftar ulang
  const dup = await fetch(`${SB}/functions/v1/account-register`, {
    method: 'POST',
    headers: { apikey: ANON, Authorization: `Bearer ${ANON}`, 'Content-Type': 'application/json', Origin: ORIGIN },
    body: JSON.stringify({ wa: WA, pin: PIN, nama: NAMA }),
  });
  const dj = await dup.json().catch(() => ({}));
  console.log('\n5) DAFTAR ULANG → HTTP', dup.status, '| code:', dj.code, '| reason:', dj.reason);
}

// 6) Login dengan PIN salah → harus generik
const bad = await fetch(`${SB}/auth/v1/token?grant_type=password`, {
  method: 'POST', headers: S(ANON), body: JSON.stringify({ email: EMAIL, password: '999999' }),
});
console.log('\n6) LOGIN PIN SALAH → HTTP', bad.status, '|', (await bad.text()).slice(0, 120));

await cleanup();
