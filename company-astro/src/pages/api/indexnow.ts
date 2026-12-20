/**
 * GET/POST /api/indexnow — ping IndexNow (Bing/Yandex) URL artikel
 * baru/berubah supaya cepat terindeks tanpa nunggu crawl.
 *
 * Terlindungi sama seperti pemicu email: Authorization Bearer
 * CRON_SECRET (Vercel Cron harian) atau x-mesin-key. Tanpa secret
 * terpasang 503, secret tidak cocok 401.
 *
 * Key IndexNow publik by design: file verifikasi
 * public/<key>.txt di root situs membuktikan kepemilikan domain.
 * Dedupe: settings.indexnow_log {slug: tanda} — artikel yang
 * tanda (dateModified/date) sama tidak di-ping ulang. Jalan pertama
 * (log kosong) ikut ping beranda + sitemap. ?dry=1 rencana saja.
 * ?url=<path> ping satu URL spesifik (uji manual terlindungi).
 */
import type { APIRoute } from 'astro';
export const prerender = false;
const env = (n: string) => (typeof process !== 'undefined' ? process.env?.[n] : '') || '';
const SITUS = 'https://www.kasirsolo.com';
const HOST = 'www.kasirsolo.com';
const KEY = '26041ebf6ad16dcdd1179a33e5e73c71';
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

function berhak(request: Request): 'ok' | 'belum' | 'tolak' {
  const cron = env('CRON_SECRET');
  const mesin = env('EMAIL_KIRIM_KEY') || env('MESIN_ARTIKEL_KEY');
  if (!cron && !mesin) return 'belum';
  const auth = request.headers.get('authorization') || '';
  const kunci = request.headers.get('x-mesin-key') || '';
  if ((cron && auth === `Bearer ${cron}`) || (mesin && kunci === mesin)) return 'ok';
  return 'tolak';
}

async function ping(urlList: string[]) {
  const r = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `${SITUS}/${KEY}.txt`, urlList }),
  });
  return r.status; // 200/202 diterima
}

const jalan: APIRoute = async ({ request, url }) => {
  const hak = berhak(request);
  if (hak === 'belum') return json(503, { ok: false, error: 'pemicu_belum_aktif' });
  if (hak === 'tolak') return json(401, { ok: false, error: 'unauthorized' });
  const dry = url.searchParams.get('dry') === '1';

  const spesifik = url.searchParams.get('url');
  if (spesifik) {
    const target = spesifik.startsWith('http') ? spesifik : SITUS + (spesifik.startsWith('/') ? spesifik : '/' + spesifik);
    if (!target.startsWith(SITUS)) return json(400, { ok: false, error: 'url_di_luar_situs' });
    if (dry) return json(200, { ok: true, dry, urlList: [target] });
    const status = await ping([target]).catch(() => 0);
    return json(status === 200 || status === 202 ? 200 : 502, { ok: status === 200 || status === 202, status, urlList: [target] });
  }

  const sb = (env('SUPABASE_URL') || env('PUBLIC_SUPABASE_URL')).replace(/\/$/, '');
  const service = env('SUPABASE_SERVICE_ROLE_KEY');
  if (!sb || !service) return json(503, { ok: false, error: 'supabase_belum_aktif' });
  const kepala = { apikey: service, authorization: `Bearer ${service}`, 'content-type': 'application/json' };
  const ambil = async (path: string) => {
    const r = await fetch(sb + path, { headers: kepala });
    if (!r.ok) throw new Error(`${path} HTTP ${r.status}`);
    return r.json();
  };

  try {
    const batas = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' })
      .format(new Date(Date.now() - 7 * 864e5));
    const [konten, logRows] = await Promise.all([
      ambil('/rest/v1/site_content?select=value&key=eq.artikel'),
      ambil('/rest/v1/settings?select=value&key=eq.indexnow_log'),
    ]);
    const log: Record<string, string> = logRows?.[0]?.value?.artikel || {};
    const artikel = (konten?.[0]?.value?.items || [])
      .filter((a: any) => a?.slug && a.published !== false &&
        String(a.status || '').toLowerCase() !== 'draft')
      .map((a: any) => ({ slug: a.slug, tanda: String(a.dateModified || a.date || '') }))
      .filter((a: any) => a.tanda >= batas && log[a.slug] !== a.tanda);

    const urlList = artikel.map((a: any) => `${SITUS}/artikel/${a.slug}`);
    const awal = !Object.keys(log).length;
    if (awal) urlList.push(`${SITUS}/`, `${SITUS}/sitemap.xml`);
    if (!urlList.length) return json(200, { ok: true, dry, ping: 0 });
    if (dry) return json(200, { ok: true, dry, urlList });

    const status = await ping(urlList).catch(() => 0);
    if (status !== 200 && status !== 202)
      return json(502, { ok: false, status, urlList });

    const logBaru = { ...log };
    for (const a of artikel) logBaru[a.slug] = a.tanda;
    if (awal) logBaru['__awal'] = new Date().toISOString();
    await fetch(`${sb}/rest/v1/settings?on_conflict=key`, {
      method: 'POST',
      headers: { ...kepala, prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({ key: 'indexnow_log', value: { artikel: logBaru }, scope: 'global' }),
    }).catch(() => null);
    return json(200, { ok: true, status, ping: urlList.length, urlList });
  } catch (e: any) {
    return json(502, { ok: false, error: String(e?.message || e) });
  }
};
export const GET = jalan;
export const POST = jalan;
