/**
 * POST /api/login — login admin Control.
 * Body { password } dicek terhadap env CONTROL_ADMIN_PASSWORD (server-only).
 * Sukses → cookie sesi HttpOnly. Gagal → 401 generik.
 */
import { adminPasswordConfigured, checkAdminPassword, mintAdminSession, sessionCookieHeader, originAllowed, loginRateLimited, loginSucceeded } from './_auth.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method_not_allowed' });
  if (!originAllowed(req)) return res.status(403).json({ error: 'origin_not_allowed' });
  if (!process.env.ADMIN_API_KEY || !adminPasswordConfigured()) {
    return res.status(503).json({ error: 'server_not_configured' });
  }
  if (loginRateLimited(req)) return res.status(429).json({ error: 'too_many_attempts' });
  let body;
  try { body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {}); }
  catch { return res.status(400).json({ error: 'bad_json' }); }
  if (!checkAdminPassword(body.password)) {
    return res.status(401).json({ error: 'invalid_credentials' });
  }
  loginSucceeded(req);
  const { token, expiresAt } = mintAdminSession();
  res.setHeader('Set-Cookie', sessionCookieHeader(req, token));
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({ ok: true, expiresAt });
}
