// Klaim domain beta masjid yang bersih: masjidbeta.vercel.app
// (pola sama seperti mitrabeta / laundrybeta / tpabeta; "masjid-beta.vercel.app"
// dipakai akun lain sehinggabpsudah terisi app pihak ketiga).
import fs from 'node:fs';

const root = 'C:\\Users\\Admin\\Documents\\kasol';
const env = fs.readFileSync(root + '\\.env.local', 'utf8');
let token = '';
for (const line of env.split(/\r?\n/)) {
  const m = line.match(/vercel token:\s*(vcp_[A-Za-z0-9]+)/i);
  if (m) { token = m[1]; break; }
}
if (!token) { console.error('Token tidak ditemukan'); process.exit(1); }

const TEAM = 'team_VPDFCbDl3nLlG8rmsam7Px7H';
const PID = 'prj_i1KsXAEGk4uTqUTDIUGgcR5uHqln';
const H = { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' };
const NAME = 'masjidbeta.vercel.app';

const run = async () => {
  const before = await (await fetch(`https://api.vercel.com/v9/projects/${PID}/domains?teamId=${TEAM}`, { headers: H })).json();
  console.log('=== domains sebelum ===');
  for (const d of before.domains || []) console.log(` - ${d.name} (verified=${d.verified})`);

  const res = await fetch(`https://api.vercel.com/v9/projects/${PID}/domains?teamId=${TEAM}`, {
    method: 'POST', headers: H, body: JSON.stringify({ name: NAME }),
  });
  const txt = await res.text();
  console.log(`\n=== POST domain ${NAME} → HTTP ${res.status} ===`);
  console.log(txt.slice(0, 500));

  // tunggu propagasi
  for (let i = 1; i <= 6; i++) {
    await new Promise((r) => setTimeout(r, 8000));
    const after = await (await fetch(`https://api.vercel.com/v9/projects/${PID}/domains?teamId=${TEAM}`, { headers: H })).json();
    const dom = (after.domains || []).find((d) => d.name === NAME);
    const head = await fetch('https://' + NAME + '/', { redirect: 'manual' });
    const body = await head.text().catch(() => '');
    const title = (body.match(/<title[^>]*>(.*?)<\/title>/i) || [])[1] || '';
    console.log(` [try ${i}] verified=${dom?.verified} | HTTP ${head.status} | title="${title}"`);
    if (dom?.verified && head.status === 200 && /Masjid|Kasir/i.test(title)) {
      console.log('\n✅ DOMAIN SIAP: https://' + NAME + '/');
      break;
    }
  }
};

run().catch((e) => { console.error('GAGAL', e.message); process.exit(1); });
