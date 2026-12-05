/** QA audit read-only — apakah kaki5/mitra/control/root menunjuk proyek Supabase yang sama. */
import fs from 'node:fs';

const parse = (f) => {
  try {
    return Object.fromEntries(
      fs.readFileSync(f, 'utf8').split(/\r?\n/)
        .filter((l) => l && !l.trim().startsWith('#') && l.includes('='))
        .map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, '')]; }),
    );
  } catch { return {}; }
};
const ref = (u) => { const m = String(u || '').match(/https:\/\/([^.]+)\.supabase/); return m ? m[1] : '(?)'; };
const keyId = (k) => {
  try { return JSON.parse(Buffer.from(String(k).split('.')[0], 'base64url').toString()).ref || '?'; }
  catch { return '(?)'; }
};

const root = parse('.env.local');
console.log('root      URL ref =', ref(root.SUPABASE_URL), '| anon =', keyId(root.SUPABASE_ANON_KEY), '| svc =', keyId(root.SUPABASE_SERVICE_ROLE_KEY));
const m = parse('mitra/.env');
console.log('mitra     URL ref =', ref(m.PUBLIC_SUPABASE_URL), '| anon =', keyId(m.PUBLIC_SUPABASE_ANON_KEY));
const c = parse('control/.env.local');
console.log('control   URL ref =', ref(c.SUPABASE_URL), '| anon =', keyId(c.SUPABASE_ANON_KEY), '| svc =', keyId(c.SUPABASE_SERVICE_ROLE_KEY));
const f = fs.readFileSync('kaki5/js/supabase-config.js', 'utf8');
const u = f.match(/FALLBACK_URL\s*=\s*'([^']+)'/);
const a = f.match(/FALLBACK_ANON_KEY\s*=\s*'([^']+)'/);
console.log('kaki5     URL ref =', u ? ref(u[1]) : '(?)', '| anon =', a ? keyId(a[1]) : '(?)');
const b = fs.readFileSync('control/js/env-loader.js', 'utf8');
console.log('\n--- control env-loader (12 baris pertama) ---\n' + b.split(/\r?\n/).slice(0, 12).join('\n'));
