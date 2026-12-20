#!/usr/bin/env node
/**
 * kirim-artikel-baru.mjs — pengirim email artikel baru tayang
 * (antrean 3). BELUM ADA provider email di ekosistem (dicek
 * 20 Des 2026: tidak ada env Resend/SendGrid/Mailgun/SMTP di
 * repo Company/Control) — skrip ini siap pakai begitu Amin
 * memilih provider (gratis/berbayar keputusannya) dan memberi
 * ijin kirim. Default DRY-RUN: tidak mengirim apa pun.
 *
 * Alur: artikel tayang terbaru dari site_content.artikel ->
 * pelanggan aktif langganan_artikel -> dedupe per artikel+email
 * lewat tabel langganan_kirim (docs/sql/langganan-artikel-kirim.sql,
 * SQL belum dijalankan) -> token berhenti dibuat per pelanggan
 * (RPC langganan_buat_token, hash saja di database) -> email
 * berisi judul, ringkasan, tautan artikel, alamat pengirim
 * jelas, dan tautan /berhenti-langganan?token=.
 *
 * Env (nama saja, isi di server, jangan di repo):
 *   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (baca pelanggan)
 *   EMAIL_FROM        mis. "PT Mesin Kasir Solo <artikel@kasirsolo.com>"
 *   EMAIL_PROVIDER_URL, EMAIL_PROVIDER_API_KEY (adapter HTTP generik)
 * Pakai: node scripts/kirim-artikel-baru.mjs [--mock] [--kirim]
 *   --mock  data contoh lokal, uji kering tanpa jaringan
 *   --kirim kirim beneran (HANYA atas ijin Amin)
 */
import { randomBytes } from 'node:crypto';

const MOCK = process.argv.includes('--mock');
const KIRIM = process.argv.includes('--kirim');
const SITUS = 'https://www.kasirsolo.com';

export function susunEmail(artikel, token, bahasa = 'id') {
  const berhenti = `${SITUS}/berhenti-langganan?token=${token}`;
  const link = `${SITUS}/artikel/${artikel.slug}`;
  if (bahasa === 'en') {
    return {
      subject: `New article: ${artikel.title}`,
      text: `${artikel.title}\n\n${artikel.excerpt || ''}\n\nRead it: ${link}\n\n— PT Mesin Kasir Solo (artikel@kasirsolo.com)\nYou receive this because you subscribed to new article emails.\nUnsubscribe: ${berhenti}`,
    };
  }
  return {
    subject: `Artikel baru: ${artikel.title}`,
    text: `${artikel.title}\n\n${artikel.excerpt || ''}\n\nBaca di sini: ${link}\n\n— PT Mesin Kasir Solo (artikel@kasirsolo.com)\nKamu menerima email ini karena langganan artikel baru.\nBerhenti langganan: ${berhenti}`,
  };
}

/** Rencana kirim: dedupe artikel+email, hanya pelanggan aktif. */
export function rencanaKirim(artikel, pelanggan, sudahKirim) {
  const terkirim = new Set(sudahKirim.map((k) => `${k.artikel_slug}|${k.email}`));
  return pelanggan
    .filter((p) => p.status === 'aktif')
    .filter((p) => !terkirim.has(`${artikel.slug}|${p.email}`))
    .map((p) => ({ email: p.email, bahasa: p.bahasa || 'id', artikel_slug: artikel.slug }));
}

async function main() {
  if (MOCK) {
    const artikel = { slug: 'contoh-artikel', title: 'Contoh Artikel', excerpt: 'Ringkasan contoh.' };
    const pelanggan = [
      { email: 'a@contoh.id', bahasa: 'id', status: 'aktif' },
      { email: 'b@contoh.id', bahasa: 'en', status: 'aktif' },
      { email: 'c@contoh.id', bahasa: 'id', status: 'berhenti' },
      { email: 'a@contoh.id', bahasa: 'id', status: 'aktif' },
    ];
    const sudah = [{ artikel_slug: 'contoh-artikel', email: 'b@contoh.id' }];
    const rencana = rencanaKirim(artikel, pelanggan, sudah);
    // dedupe email dobel di daftar pelanggan juga
    const unik = [...new Map(rencana.map((r) => [r.email, r])).values()];
    console.log('MOCK rencana kirim:', JSON.stringify(unik));
    console.log('MOCK contoh email:\n' + susunEmail(artikel, 'TOKENCONTOH123456').text);
    console.log('MOCK selesai, tidak ada email terkirim.');
    return;
  }
  const url = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!url || !service) {
    console.error('SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY belum diatur di server. Berhenti, tidak mengirim.');
    process.exit(2);
  }
  const kepala = { apikey: service, authorization: `Bearer ${service}`, 'content-type': 'application/json' };
  const ambil = async (path) => {
    const r = await fetch(url + path, { headers: kepala });
    if (!r.ok) throw new Error(`${path} HTTP ${r.status}`);
    return r.json();
  };
  const konten = await ambil('/rest/v1/site_content?select=value&key=eq.artikel');
  const items = konten?.[0]?.value?.items || [];
  const tayang = items
    .filter((a) => a && a.published !== false && String(a.status || '').toLowerCase() !== 'draft')
    .sort((x, y) => String(y.date || '').localeCompare(String(x.date || '')));
  const artikel = tayang[0];
  if (!artikel) { console.log('Belum ada artikel tayang.'); return; }
  const pelanggan = await ambil('/rest/v1/langganan_artikel?select=email,bahasa,status&status=eq.aktif');
  const sudah = await ambil(`/rest/v1/langganan_kirim?select=artikel_slug,email&artikel_slug=eq.${encodeURIComponent(artikel.slug)}`);
  const rencana = [...new Map(rencanaKirim(artikel, pelanggan, sudah).map((r) => [r.email, r])).values()];
  console.log(`Artikel "${artikel.slug}": ${rencana.length} pelanggan belum menerima.`);
  if (!KIRIM) {
    console.log('DRY-RUN: tidak mengirim. Tambah --kirim hanya atas ijin Amin + provider terpasang.');
    return;
  }
  const providerUrl = process.env.EMAIL_PROVIDER_URL || '';
  const providerKey = process.env.EMAIL_PROVIDER_API_KEY || '';
  const dari = process.env.EMAIL_FROM || '';
  if (!providerUrl || !providerKey || !dari) {
    console.error('Provider email belum dipilih/dipasang (EMAIL_PROVIDER_URL/EMAIL_PROVIDER_API_KEY/EMAIL_FROM kosong). Tidak mengirim.');
    process.exit(2);
  }
  for (const r of rencana) {
    const token = randomBytes(24).toString('base64url');
    const rpc = await fetch(`${url}/rest/v1/rpc/langganan_buat_token`, {
      method: 'POST', headers: kepala,
      body: JSON.stringify({ p_email: r.email, p_token: token }),
    });
    if (!rpc.ok) { console.error('token gagal', r.email, rpc.status); continue; }
    const email = susunEmail(artikel, token, r.bahasa);
    const kirim = await fetch(providerUrl, {
      method: 'POST',
      headers: { authorization: `Bearer ${providerKey}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from: dari, to: r.email, subject: email.subject, text: email.text }),
    });
    if (!kirim.ok) { console.error('kirim gagal', r.email, kirim.status); continue; }
    await fetch(`${url}/rest/v1/langganan_kirim`, {
      method: 'POST', headers: { ...kepala, prefer: 'return=minimal' },
      body: JSON.stringify({ artikel_slug: artikel.slug, email: r.email }),
    });
    console.log('terkirim', r.email);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => { console.error(e.message); process.exit(1); });
}
