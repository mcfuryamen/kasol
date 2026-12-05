import fs from 'node:fs';
const root = 'C:\\Users\\Admin\\Documents\\kasol';
const env = fs.readFileSync(root + '\\.env.local', 'utf8');
let token = '';
for (const line of env.split(/\r?\n/)) { const m = line.match(/vercel token:\s*(vcp_[A-Za-z0-9]+)/i); if (m) { token = m[1]; break; } }
const TEAM = 'team_VPDFCbDl3nLlG8rmsam7Px7H';
const H = { Authorization: 'Bearer ' + token };
const list = await (await fetch(`https://api.vercel.com/v9/projects?teamId=${TEAM}&limit=100`, { headers: H })).json();
for (const name of ['control-beta','masjid-beta','mitrabeta']) {
  const p = (list.projects || []).find((x) => x.name === name);
  if (!p) { console.log(name + ': TIDAK ADA'); continue; }
  const d = await (await fetch(`https://api.vercel.com/v9/projects/${p.id}/domains?teamId=${TEAM}`, { headers: H })).json();
  console.log('--- ' + name + ' (' + p.id + ') domains:');
  for (const dom of d.domains || []) console.log(`    ${dom.name} | verified=${dom.verified} | ${dom.alias || ''} ${dom.verificationError ? '| ERR:' + dom.verificationError : ''}`);
}
