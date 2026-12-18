/** POST /api/logout — hapus cookie sesi admin. */
import { clearCookieHeader, originAllowed } from './_auth.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method_not_allowed' });
  if (!originAllowed(req)) return res.status(403).json({ error: 'origin_not_allowed' });
  res.setHeader('Set-Cookie', clearCookieHeader(req));
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({ ok: true });
}
