/**
 * Vercel Serverless — api/ai-artikel.js
 * Mesin otak AI artikel: satu jalur generate resmi memakai Otak AI
 * Global (settings.ai_providers). Lihat _ai-artikel-core.js untuk
 * aksi status/save-config/generate/run.
 *
 * Gate: sesi admin Control (cookie/x-session-key) ATAU header
 * x-mesin-key yang sama dengan env MESIN_ARTIKEL_KEY (untuk mesin
 * Company server-to-server; nilai env tidak pernah dicetak).
 * API key provider tidak pernah keluar server.
 */
import { createHash, timingSafeEqual } from 'node:crypto';
import { checkAdminGate } from './_gate.js';
import { makeAiArtikelCore } from './_ai-artikel-core.js';

export const maxDuration = 300;

export function mesinKeyOk(req) {
  const expected = process.env.MESIN_ARTIKEL_KEY || '';
  const supplied = req.headers['x-mesin-key'];
  if (!expected || typeof supplied !== 'string' || !supplied) return false;
  const a = createHash('sha256').update(supplied).digest();
  const b = createHash('sha256').update(expected).digest();
  return timingSafeEqual(a, b);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method_not_allowed' });

  if (!mesinKeyOk(req)) {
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
  if (mesinKeyOk(req) && body?.action === 'save-config') {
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
