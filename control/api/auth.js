/** Satu fungsi serverless auth admin (batas Hobby 12 fungsi).
 * Kontrak lama via rewrite: /api/login|logout|token -> /api/auth?aksi=... */
import loginHandler from './_login-handler.js';
import logoutHandler from './_logout-handler.js';
import tokenHandler from './_token-handler.js';
export default async function handler(req, res) {
  const aksi = req.query?.aksi || new URL(req.url, 'http://x').searchParams.get('aksi');
  if (aksi === 'login') return loginHandler(req, res);
  if (aksi === 'logout') return logoutHandler(req, res);
  if (aksi === 'token') return tokenHandler(req, res);
  return res.status(404).json({ error: 'aksi_tidak_dikenal' });
}
