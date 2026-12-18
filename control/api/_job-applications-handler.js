/**
 * Vercel Serverless — penerimaan CV pelamar, admin Control saja.
 * list / update status+catatan / cv-url (signed URL bucket privat).
 */
import { checkAdminGate } from './_gate.js';
import { makeJobApplicationsCore } from './_job-applications-core.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method_not_allowed' });
  const gate = checkAdminGate(req);
  if (!gate.ok) return res.status(gate.code || 401).json({ error: gate.error || 'unauthorized' });
  let body;
  try { body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {}); }
  catch { return res.status(400).json({ error: 'bad_json' }); }
  const core = makeJobApplicationsCore({
    supabaseUrl: process.env.SUPABASE_URL,
    serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY,
  });
  const out = await core.handle(body || {});
  return res.status(out.status).json(out.json);
}
