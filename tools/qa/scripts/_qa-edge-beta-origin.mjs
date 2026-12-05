// QA read-only: uji end-to-end account-register dari origin beta masjid.
import fs from 'node:fs';

const root = 'C:\\Users\\Admin\\Documents\\kasol';
const env = fs.readFileSync(root + '\\.env.local', 'utf8');
const get = (k) => {
  for (const line of env.split(/\r?\n/)) {
    const t = line.trim();
    if (!t.startsWith(k + '=')) continue;
    let v = t.slice(k.length + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    return v;
  }
  return '';
};
const URL_BASE = get('SUPABASE_URL');
const ANON = get('SUPABASE_ANON_KEY');
const FN = URL_BASE + '/functions/v1/account-register';
const BODY = { wa: '62823251033366', pin: '123456', nama: 'Probe Deploy' };

const call = async (origin) => {
  const headers = { 'Content-Type': 'application/json', apikey: ANON };
  if (origin) headers.Origin = origin;
  const r = await fetch(FN, { method: 'POST', headers, body: JSON.stringify(BODY) });
  const t = await r.text();
  console.log(`Origin=${origin || '(tanpa origin)'} -> HTTP ${r.status} | ACAO=${r.headers.get('access-control-allow-origin') || '-'} | ${t.slice(0, 120)}`);
};

const run = async () => {
  console.log('=== POST account-register (WA sudah terdaftar → 409, tanpa write) ===');
  await call('https://masjidbeta.vercel.app');
  await call('https://masjid-beta-mcfury.vercel.app');
  await call('https://masjid-beta-git-main-mcfury.vercel.app');
  await call('https://masjid-beta-weld.vercel.app');
  await call('https://evil.example');
  await call(null);
};
run().catch((e) => { console.error('GAGAL', e.message); process.exit(1); });
