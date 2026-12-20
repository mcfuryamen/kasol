/**
 * Vercel Serverless — api/ai-artikel.js
 * Mesin otak AI artikel: satu jalur generate resmi memakai Otak AI
 * Global (settings.ai_providers). Lihat _ai-artikel-core.js untuk
 * aksi status/save-config/generate/run.
 *
 * Gate: sesi admin Control (cookie/x-session-key) ATAU header
 * x-mesin-key yang sama dengan env MESIN_ARTIKEL_KEY (mesin
 * server-to-server) ATAU Authorization: Bearer CRON_SECRET
 * (Vercel Cron GET: satu tahap artikel per invocation,
 * run-tahap; ?aksi=update = update artikel lama mingguan
 * Selasa 08.00 WIB; ?slot=&peran= opsional jalur lama). Nilai env tidak
 * pernah dicetak; endpoint tidak terbuka publik.
 * API key provider tidak pernah keluar server.
 */
import { createHash, timingSafeEqual } from 'node:crypto';
import { checkAdminGate } from './_gate.js';
import { makeAiArtikelCore } from './_ai-artikel-core.js';

export const maxDuration = 300;

function secretOk(supplied, expected) {
  if (!expected || typeof supplied !== 'string' || !supplied) return false;
  const a = createHash('sha256').update(supplied).digest();
  const b = createHash('sha256').update(expected).digest();
  return timingSafeEqual(a, b);
}

export function mesinKeyOk(req) {
  return secretOk(req.headers['x-mesin-key'], process.env.MESIN_ARTIKEL_KEY || '');
}

/** Vercel Cron mengirim Authorization: Bearer <CRON_SECRET>. */
export function cronKeyOk(req) {
  const auth = req.headers.authorization || '';
  const supplied = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  return secretOk(supplied, process.env.CRON_SECRET || '');
}

export default async function handler(req, res) {
  const mesin = mesinKeyOk(req) || cronKeyOk(req);
  if (req.method === 'GET') {
    // Jalur Vercel Cron saja: GET tanpa secret mesin/cron ditolak.
    if (!mesin) return res.status(401).json({ error: 'unauthorized' });
    const url = new URL(req.url || '/', 'http://localhost');
    const core = makeAiArtikelCore({
      supabaseUrl: process.env.SUPABASE_URL,
      serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY,
    });
    const aksiUpdate = url.searchParams.get('aksi') === 'update';
    const out = await core.handle({
      action: 'run-tahap',
      // Cron Selasa 08.00 WIB (01.00 UTC): update artikel lama
      // bertahap, satu tahap per invocation.
      jenis: aksiUpdate ? 'update' : '',
      slot: Math.min(4, Math.max(0, Number(url.searchParams.get('slot')) || 0)),
      peran: aksiUpdate ? 'update'
        : ['pilar', 'cluster'].includes(url.searchParams.get('peran')) ? url.searchParams.get('peran') : '',
      source: aksiUpdate ? 'vercel-cron-update' : 'vercel-cron',
    });
    return res.status(out.status).json(out.json);
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'method_not_allowed' });

  if (!mesin) {
    const gate = checkAdminGate(req);
    if (!gate.ok) {
      if (gate.error === 'token_expired' || gate.error === 'token_unauthorized') {
        return res.status(401).json({ error: gate.error, refresh: true });
      }
      return res.status(gate.code).json({ error: gate.error });
    }
  }

  let body;
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
  } catch {
    return res.status(400).json({ error: 'bad_json' });
  }
  // Mesin server-to-server hanya boleh status/generate/run; ubah
  // config tetap hak admin Control.
  if (mesin && body?.action === 'save-config') {
    const gate = checkAdminGate(req);
    if (!gate.ok) return res.status(403).json({ error: 'admin_only' });
  }

  const core = makeAiArtikelCore({
    supabaseUrl: process.env.SUPABASE_URL,
    serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY,
  });
  const out = await core.handle(body || {});
  return res.status(out.status).json(out.json);
}
