/** QA — cek nullable kolom global_identities (untuk guards "identitas hilang"). */
import fs from 'node:fs';
const env = Object.fromEntries(
  fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)
    .filter((l) => l && !l.trim().startsWith('#') && l.includes('='))
    .map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, '')]; })
);
const ref = env.SUPABASE_URL.match(/https:\/\/([^.]+)/)[1];
const sql = `select column_name, is_nullable, data_type
from information_schema.columns
where table_schema = 'public' and table_name = 'global_identities'
order by ordinal_position;`;
const r = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${env.SUPABASE_ACCESS_TOKEN}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({ query: sql }),
});
console.log(JSON.stringify(await r.json(), null, 1));
