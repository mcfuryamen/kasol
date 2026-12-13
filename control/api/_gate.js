/**
 * Shared gate helper — control/api/_gate.js
 * Fail-closed untuk semua endpoint admin Control.
 *
 * Autentikasi admin sungguhan: sesi lahir hanya dari POST /api/login
 * (password env CONTROL_ADMIN_PASSWORD) sebagai cookie HttpOnly, atau
 * session token turunan sesi itu via header x-session-key.
 * Fallback x-admin-key DICABUT — ADMIN_API_KEY tidak pernah diterima
 * dari klien, hanya dipakai server sebagai kunci tanda tangan sesi.
 */
import { validateSessionToken } from './_token.js';
import { checkSessionCookie } from './_auth.js';

export function checkAdminGate(req) {
  const adminKey = process.env.ADMIN_API_KEY || '';
  if (!adminKey) return { ok: false, code: 503, error: 'server_not_configured' };

  const cookie = checkSessionCookie(req);
  if (cookie.ok) return { ok: true };

  const sessionKey = req.headers['x-session-key'];
  if (typeof sessionKey === 'string' && sessionKey.length > 0) {
    const v = validateSessionToken(adminKey, sessionKey);
    if (v.ok) return { ok: true };
    if (v.error === 'token_expired') return { ok: false, code: 401, error: 'token_expired', refresh: true };
    return { ok: false, code: 401, error: 'token_unauthorized', refresh: true };
  }

  return { ok: false, code: 401, error: 'unauthorized' };
}
