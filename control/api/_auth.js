/**
 * Admin auth core — control/api/_auth.js
 * Login admin sungguhan: password dari env server CONTROL_ADMIN_PASSWORD,
 * sesi = cookie HttpOnly berisi session token HMAC (lihat _token.js).
 * Password tidak pernah ada di browser bundle; cookie tidak bisa dibaca JS.
 */
import { createHmac, timingSafeEqual } from 'node:crypto';
import { mintSessionToken, validateSessionToken, SESSION_TTL_MS } from './_token.js';

export const SESSION_COOKIE = 'kasol_control_session';

export function adminPasswordConfigured() {
  return Boolean(process.env.CONTROL_ADMIN_PASSWORD);
}

/** Bandingkan password constant-time lewat digest HMAC (panjang tak bocor). */
export function checkAdminPassword(supplied) {
  const expected = process.env.CONTROL_ADMIN_PASSWORD || '';
  if (!expected || typeof supplied !== 'string' || !supplied) return false;
  const key = process.env.ADMIN_API_KEY || 'kasol-control';
  const a = createHmac('sha256', key).update(supplied).digest();
  const b = createHmac('sha256', key).update(expected).digest();
  return timingSafeEqual(a, b);
}

export function parseCookies(req) {
  const out = {};
  const raw = req.headers?.cookie || '';
  for (const part of String(raw).split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function isSecureRequest(req) {
  return req.headers?.['x-forwarded-proto'] === 'https' || process.env.VERCEL === '1';
}

export function sessionCookieHeader(req, token) {
  const maxAge = Math.floor(SESSION_TTL_MS / 1000);
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${isSecureRequest(req) ? '; Secure' : ''}`;
}

export function clearCookieHeader(req) {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${isSecureRequest(req) ? '; Secure' : ''}`;
}

/** Mint sesi baru (setelah password benar). */
export function mintAdminSession() {
  return mintSessionToken(process.env.ADMIN_API_KEY || '');
}

/** Validasi sesi dari cookie. */
export function checkSessionCookie(req) {
  const token = parseCookies(req)[SESSION_COOKIE];
  if (!token) return { ok: false, code: 401, error: 'unauthorized' };
  return validateSessionToken(process.env.ADMIN_API_KEY || '', token);
}

/** Origin wajib same-origin bila header Origin ada; tanpa Origin (curl) tetap
 *  harus lolos auth — origin bukan pengganti autentikasi. */
export function originAllowed(req) {
  const origin = req.headers?.origin;
  const host = req.headers?.host;
  if (!origin) return true;
  if (!host) return false;
  try {
    const o = new URL(origin);
    const loopback = new Set(['localhost', '127.0.0.1', '[::1]']);
    if (loopback.has(o.hostname) && loopback.has(String(host).split(':')[0])) return true;
    return o.host === host;
  } catch { return false; }
}

// Rate limit login best-effort per IP (memori instance; cukup menahan brute force kasar).
const attempts = new Map();
export function loginRateLimited(req) {
  const ip = String(req.headers?.['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
  const now = Date.now();
  const rec = attempts.get(ip) || { count: 0, resetAt: now + 15 * 60 * 1000 };
  if (now > rec.resetAt) { rec.count = 0; rec.resetAt = now + 15 * 60 * 1000; }
  rec.count += 1;
  attempts.set(ip, rec);
  return rec.count > 10;
}
export function loginSucceeded(req) {
  const ip = String(req.headers?.['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
  attempts.delete(ip);
}
