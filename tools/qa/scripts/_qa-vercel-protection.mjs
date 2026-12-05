// QA/operasi: matikan proteksi login project masjid-beta agar sesuai norma
// ekosistem (semua beta lain公开/public). Token dibaca dari .env.local saat runtime.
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

const run = async () => {
  const before = await fetch(`https://api.vercel.com/v9/projects/${PID}?teamId=${TEAM}`, { headers: H });
  const jb = await before.json();
  const keys = Object.keys(jb).filter((k) => /protect|password|sso|auth|visibility|private/i.test(k));
  console.log('=== field proteksi (sebelum) ===');
  for (const k of keys) console.log(` ${k} = ${JSON.stringify(jb[k])}`);

  const patch = await fetch(`https://api.vercel.com/v9/projects/${PID}?teamId=${TEAM}`, {
    method: 'PATCH',
    headers: H,
    body: JSON.stringify({
      ssoProtection: null,
      passwordProtection: null,
    }),
  });
  const ptxt = await patch.text();
  console.log('\n=== PATCH proteksi → status ' + patch.status + ' ===');
  console.log(ptxt.slice(0, 400));

  const after = await fetch(`https://api.vercel.com/v9/projects/${PID}?teamId=${TEAM}`, { headers: H });
  const ja = await after.json();
  console.log('\n=== field proteksi (sesudah) ===');
  for (const k of Object.keys(ja).filter((x) => /protect|password|sso|auth|visibility|private/i.test(x))) {
    console.log(` ${k} = ${JSON.stringify(ja[k])}`);
  }
};

run().catch((e) => { console.error('GAGAL', e.message); process.exit(1); });
