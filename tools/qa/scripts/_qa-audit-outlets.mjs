/** QA audit read-only — integritas outlet/membership/indeks + domain app_links. */
import fs from 'node:fs';

const env = Object.fromEntries(
  fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)
    .filter((l) => l && !l.trim().startsWith('#') && l.includes('='))
    .map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, '')]; })
);
const ref = (env.SUPABASE_URL.match(/https:\/\/([^.]+)/) || [])[1];

const sqls = {
  'app_outlets (isi)': `select id, nama, owner_gid from public.app_outlets order by created_at limit 30;`,
  'app_memberships (isi)': `select id, global_identity_id, app_key, role, outlet_ref, status from public.app_memberships order by created_at limit 30;`,
  'indeks unik app_memberships': `select indexname, indexdef from pg_indexes where tablename='app_memberships';`,
  'licenses (outlet_ref + gid)': `select id, app_type, status, global_identity_id, outlet_ref, product_id from public.licenses order by created_at limit 20;`,
  'settings.app_links': `select value from public.settings where key='app_links';`,
  'global_identities ringkas': `select status, count(*)::int as n, count(auth_user_id)::int as dengan_auth from public.global_identities group by status;`,
  'lisensi tanpa outlet_ref': `select count(*)::int as n from public.licenses where global_identity_id is not null and (outlet_ref is null or outlet_ref='');`,
  'membership outlet_ref tak dikenal': `select count(*)::int as n from public.app_memberships m where m.outlet_ref is not null and m.outlet_ref <> '' and not exists (select 1 from public.app_outlets o where o.id::text = m.outlet_ref);`,
};

for (const [label, sql] of Object.entries(sqls)) {
  const r = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.SUPABASE_ACCESS_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: sql }),
  });
  const t = await r.text();
  console.log(`\n===== ${label} =====`);
  try {
    const j = JSON.parse(t);
    console.log(JSON.stringify(j, null, 1).slice(0, 2500));
  } catch { console.log(t.slice(0, 800)); }
}
