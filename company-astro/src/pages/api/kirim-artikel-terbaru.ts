/**
 * GET/POST /api/kirim-artikel-terbaru — pemicu kirim email artikel
 * baru ke pelanggan aktif langganan_artikel via Resend
 * (EMAIL_PROVIDER_URL/API_KEY/EMAIL_FROM env server).
 *
 * Terlindungi: wajib Authorization: Bearer <CRON_SECRET> (Vercel
 * Cron) atau header x-mesin-key <EMAIL_KIRIM_KEY|MESIN_ARTIKEL_KEY>.
 * Tanpa secret terpasang -> 503, tidak pernah terbuka publik.
 * Tanpa secret yang cocok -> 401.
 *
 * Dedupe: klaim dulu baris langganan_kirim (unique artikel+email)
 * sebelum kirim; bentrok = sudah terkirim/diklaim, dilewati.
 * Kirim gagal -> klaim dihapus supaya cron berikutnya mencoba lagi.
 * Hanya artikel tayang 3 hari terakhir dan tidak lebih tua dari
 * tanggal pelanggan mendaftar, jadi pelanggan baru tidak menerima
 * artikel lama. Maks 50 email per jalan (kuota Resend gratis
 * 100/hari). ?dry=1 = rencana saja, tidak mengirim/mengklaim.
 */
import type { APIRoute } from 'astro';
export const prerender = false;
const env = (n: string) => (typeof process !== 'undefined' ? process.env?.[n] : '') || '';
const SITUS = 'https://www.kasirsolo.com';
const MAKS_PER_JALAN = 50;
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

const tanggalWib = (d: Date) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(d);

function susunEmail(artikel: any, token: string, bahasa: string) {
  const berhenti = `${SITUS}/berhenti-langganan?token=${token}`;
  const link = `${SITUS}/artikel/${artikel.slug}`;
  const en = bahasa === 'en' && artikel.en?.title;
  const judul = en ? artikel.en.title : artikel.title;
  const ringkas = (en ? artikel.en.excerpt : artikel.excerpt) || '';
  return {
    subject: en ? `New article: ${judul}` : `Artikel baru: ${judul}`,
    text: en
      ? `${judul}\n\n${ringkas}\n\nRead it: ${link}\n\n— PT Mesin Kasir Solo (artikel@kasirsolo.com)\nYou receive this because you subscribed to new article emails.\nUnsubscribe: ${berhenti}`
      : `${judul}\n\n${ringkas}\n\nBaca di sini: ${link}\n\n— PT Mesin Kasir Solo (artikel@kasirsolo.com)\nKamu menerima email ini karena langganan artikel baru.\nBerhenti langganan: ${berhenti}`,
    berhenti,
  };
}

const jalan: APIRoute = async ({ request, url }) => {
  const hak = berhak(request);
  if (hak === 'belum') return json(503, { ok: false, error: 'pemicu_belum_aktif' });
  if (hak === 'tolak') return json(401, { ok: false, error: 'unauthorized' });
  const dry = url.searchParams.get('dry') === '1';

  const sb = (env('SUPABASE_URL') || env('PUBLIC_SUPABASE_URL')).replace(/\/$/, '');
  const service = env('SUPABASE_SERVICE_ROLE_KEY');
  const providerUrl = env('EMAIL_PROVIDER_URL');
  const providerKey = env('EMAIL_PROVIDER_API_KEY');
  const dari = env('EMAIL_FROM');
  if (!sb || !service) return json(503, { ok: false, error: 'supabase_belum_aktif' });
  if (!dry && (!providerUrl || !providerKey || !dari))
    return json(503, { ok: false, error: 'provider_email_belum_aktif' });

  const kepala = { apikey: service, authorization: `Bearer ${service}`, 'content-type': 'application/json' };
  const ambil = async (path: string) => {
    const r = await fetch(sb + path, { headers: kepala });
    if (!r.ok) throw new Error(`${path} HTTP ${r.status}`);
    return r.json();
  };

  try {
    const batas = tanggalWib(new Date(Date.now() - 3 * 864e5));
    const konten = await ambil('/rest/v1/site_content?select=value&key=eq.artikel');
    const artikel = (konten?.[0]?.value?.items || [])
      .filter((a: any) => a?.slug && a.published !== false &&
        String(a.status || '').toLowerCase() !== 'draft' &&
        String(a.date || '') >= batas)
      .sort((x: any, y: any) => String(x.date).localeCompare(String(y.date)));
    if (!artikel.length) return json(200, { ok: true, dry, artikel: 0, rencana: 0, terkirim: 0 });

    const pelanggan = await ambil(
      '/rest/v1/langganan_artikel?select=email,bahasa,status,created_at&status=eq.aktif&limit=1000');
    const slugList = artikel.map((a: any) => `"${a.slug}"`).join(',');
    const sudah = await ambil(
      `/rest/v1/langganan_kirim?select=artikel_slug,email&artikel_slug=in.(${encodeURIComponent(slugList)})&limit=5000`);
    const terkirimSet = new Set(sudah.map((k: any) => `${k.artikel_slug}|${k.email}`));

    const rencana: { artikel: any; email: string; bahasa: string }[] = [];
    const emailUnik = [...new Map(pelanggan.map((p: any) => [p.email, p])).values()];
    for (const a of artikel) {
      for (const p of emailUnik as any[]) {
        if (String(a.date) < tanggalWib(new Date(p.created_at))) continue;
        if (terkirimSet.has(`${a.slug}|${p.email}`)) continue;
        rencana.push({ artikel: a, email: p.email, bahasa: p.bahasa || 'id' });
      }
    }
    const batch = rencana.slice(0, MAKS_PER_JALAN);
    if (dry) return json(200, {
      ok: true, dry, artikel: artikel.map((a: any) => a.slug),
      pelangganAktif: emailUnik.length, rencana: rencana.length, batch: batch.length, terkirim: 0,
    });

    let terkirim = 0, gagal = 0, dilewati = 0;
    for (const r of batch) {
      // Klaim dedupe dulu; bentrok unique = sudah terkirim.
      const klaim = await fetch(`${sb}/rest/v1/langganan_kirim`, {
        method: 'POST', headers: { ...kepala, prefer: 'return=minimal' },
        body: JSON.stringify({ artikel_slug: r.artikel.slug, email: r.email }),
      }).catch(() => null);
      if (!klaim?.ok) { dilewati++; continue; }
      const lepasKlaim = () => fetch(
        `${sb}/rest/v1/langganan_kirim?artikel_slug=eq.${encodeURIComponent(r.artikel.slug)}&email=eq.${encodeURIComponent(r.email)}`,
        { method: 'DELETE', headers: kepala }).catch(() => null);

      const token = crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '');
      const rpc = await fetch(`${sb}/rest/v1/rpc/langganan_buat_token`, {
        method: 'POST', headers: kepala,
        body: JSON.stringify({ p_email: r.email, p_token: token }),
      }).catch(() => null);
      if (!rpc?.ok) { await lepasKlaim(); gagal++; continue; }

      const email = susunEmail(r.artikel, token, r.bahasa);
      const kirim = await fetch(providerUrl, {
        method: 'POST',
        headers: { authorization: `Bearer ${providerKey}`, 'content-type': 'application/json' },
        body: JSON.stringify({
          from: dari, to: [r.email], subject: email.subject, text: email.text,
          headers: { 'List-Unsubscribe': `<${email.berhenti}>` },
        }),
      }).catch(() => null);
      if (!kirim?.ok) { await lepasKlaim(); gagal++; continue; }
      terkirim++;
    }
    return json(200, {
      ok: true, dry, artikel: artikel.map((a: any) => a.slug),
      pelangganAktif: emailUnik.length, rencana: rencana.length,
      terkirim, gagal, dilewati,
    });
  } catch (e: any) {
    return json(502, { ok: false, error: 'gagal', message: String(e?.message || e).slice(0, 200) });
  }
};

export const GET = jalan;
export const POST = jalan;
