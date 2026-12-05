// Tampilkan persis domain/alias yang Vercel knowing untuk project masjid-beta.
import fs from 'node:fs';
const root = 'C:\\Users\\Admin\\Documents\\kasol';
const env = fs.readFileSync(root + '\\.env.local', 'utf8');
let token = '';
for (const line of env.split(/\r?\n/)) { const m = line.match(/vercel token:\s*(vcp_[A-Za-z0-9]+)/i); if (m) { token = m[1]; break; } }
const TEAM = 'team_VPDFCbDl3nLlG8rmsam7Px7H';
const PID = 'prj_i1KsXAEGk4uTqUTDIUGgcR5uHqln';
const H = { Authorization: 'Bearer ' + token };

const j = async (p) => (await fetch('https://api.vercel.com' + p, { headers: H })).json();

const run = async () => {
  const p = await j(`/v9/projects/${PID}?teamId=${TEAM}`);
  console.log('=== PROJECT ===');
  for (const k of ['name', 'rootDirectory', 'canonical', 'alias', 'preferredAlias', 'autoAssignCustomDomains', 'autoAssignCustomDomainsUpdatedBy', 'customDomains', 'domains', 'targets']) {
    if (p[k] !== undefined) console.log(` ${k} = ${JSON.stringify(p[k])}`);
  }

  const dep = await j(`/v13/deployments/dpl_6iTCcwvny9JmtLDYU7zAYEwL6kVN?teamId=${TEAM}`);
  console.log('\n=== DEPLOYMENT ===');
  for (const k of ['url', 'alias', 'state', 'readyState', 'target', 'deploymentHostname']) {
    if (dep[k] !== undefined) console.log(` ${k} = ${JSON.stringify(dep[k])}`);
  }

  const al = await j(`/v4/aliases?projectId=${PID}&teamId=${TEAM}&limit=30`);
  console.log('\n=== ALIASES ===');
  for (const a of al.aliases || []) console.log(` ${a.alias} -> ${a.target} (deployment ${a.deployment?.id || '-'} created ${a.created ? new Date(a.created).toISOString() : '-'})`);

  const dom = await j(`/v9/projects/${PID}/domains?teamId=${TEAM}`);
  console.log('\n=== DOMAINS ===');
  for (const d of dom.domains || []) console.log(` ${d.name} | verified=${d.verified} | ${d.apexName || ''}`);
};
run().catch((e) => { console.error('GAGAL', e.message); process.exit(1); });
