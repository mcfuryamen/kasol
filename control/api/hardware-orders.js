/**
 * Vercel Serverless — pesanan toko hardware.
 * create: server-to-server website (x-mesin-key) atau admin.
 * list/verify/ship/cancel: admin Control saja.
 */
import { checkAdminGate } from './_gate.js';
import { mesinKeyOk } from './ai-artikel.js';
import { makeHardwareOrdersCore } from './_hardware-orders-core.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method_not_allowed' });
  let body;
  try { body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {}); }
  catch { return res.status(400).json({ error: 'bad_json' }); }
  const admin = checkAdminGate(req).ok;
  if (!admin && !(mesinKeyOk(req) && ['create', 'proof'].includes(body?.action))) {
    return res.status(401).json({ error: 'unauthorized' });
  }
  const core = makeHardwareOrdersCore({
    supabaseUrl: process.env.SUPABASE_URL,
    serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY,
  });
  const out = await core.handle(body || {});
  return res.status(out.status).json(out.json);
}
