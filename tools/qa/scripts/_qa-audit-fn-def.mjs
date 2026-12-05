/**
 * QA audit read-only — ambil definisi SQL function RPC akun dari DB live.
 */
import fs from 'node:fs';

const env = Object.fromEntries(
  fs.readFileSync('.env.local', 'utf8')
    .split(/\r?\n/).filter((l) => l && !l.trim().startsWith('#') && l.includes('='))
    .map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, '')]; })
);
const ref = (env.SUPABASE_URL.match(/https:\/\/([^.]+)/) || [])[1];

const q = async (sql, label) => {
  const r = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.SUPABASE_ACCESS_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: sql }),
  });
  const t = await r.text();
  console.log(`\n===== ${label} (HTTP ${r.status}) =====`);
  try {
    const j = JSON.parse(t);
    for (const row of j) for (const [k, v] of Object.entries(row)) console.log(`-- ${k} --\n${typeof v === 'string' ? v : JSON.stringify(v, null, 2)}`);
  } catch { console.log(t.slice(0, 4000)); }
};

const fns = process.argv[2] ? [process.argv[2]] : ['account_prepare_identity', 'account_bind_auth_user', 'account_attach_existing_licenses'];
for (const fn of fns) {
  await q(
    `select pg_get_functiondef(p.oid) as def from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='${fn}' limit 1;`,
    fn,
  );
}
