/**
 * GET/POST /api/kirim-pengingat-stok — pemicu kirim email
 * pengingat stok/harga hardware ke pendaftar aktif
 * public.pengingat_hardware via Resend
 * (EMAIL_PROVIDER_URL/API_KEY/EMAIL_FROM env server).
 * Pola auth sama persis /api/kirim-artikel-terbaru.
 *
 * Terlindungi: wajib Authorization: Bearer <CRON_SECRET> (Vercel
 * Cron) atau header x-mesin-key <EMAIL_KIRIM_KEY|MESIN_ARTIKEL_KEY>.
 * Tanpa secret terpasang -> 503, tidak pernah terbuka publik.
 * Tanpa secret yang cocok -> 401. Provider email belum
 * terpasang -> 503 (kecuali ?dry=1, rencana saja tetap jalan).
 *
 * Rencana dari logic murni src/logic/pengingat-stok.ts:
 * hanya produk tayangToko, kirim bila harga kini beda dari
 * harga_tercatat atau stok 0 -> ada. Baseline null diisi
 * diam-diam (pendaftar lama tidak di-spam). Dedupe: klaim
 * update status aktif -> terkirim per id sebelum kirim
 * (gagal klaim = sudah terkirim/berhenti, dilewati); kirim
 * gagal -> status balik aktif supaya cron berikutnya mencoba
 * lagi. Token berhenti acak disimpan sebagai token_hash
 * sha256 hex (pola RPC berhenti_pengingat_hardware), tautan
 * berhenti /ingatkan-stok?berhenti=<token>. Maks 50 email
 * per jalan (kuota Resend gratis 100/hari).
 *
 * Kolom stok_tercatat/terkirim_at (docs/sql/
 * pengingat-hardware-kirim.sql) BELUM tentu ada di produksi:
 * select dicoba dengan kolom stok, gagal 400/PGRST204 diulangi
 * tanpa kolom itu dan endpoint jalan harga-saja.
 */
import type { APIRoute } from 'astro';
import { hargaTampil, normalisasiProdukToko } from '../../data/toko-hardware';
import { ambilPetaStokHardware } from '../../logic/stok-hardware';
import {
  produkKiniDariToko,
  rencanaPengingatStok,
  type RencanaPengingat,
} from '../../logic/pengingat-stok';
export const prerender = false;
const env = (n: string) => (typeof process !== 'undefined' ? process.env?.[n] : '') || '';
const SITUS = 'https://www.kasirsolo.com';
const MAKS_PER_JALAN = 50;
const MAKS_BASELINE_PER_JALAN = 200;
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

const rupiah = (n: number) => 'Rp' + new Intl.NumberFormat('id-ID').format(n);

function susunEmail(r: RencanaPengingat, token: string) {
  const produk = r.produk!;
  const nama = produk.nama || r.pendaftar.produk_nama || r.pendaftar.produk_slug;
  const link = `${SITUS}/hardware/${produk.slug}`;
  const berhenti = `${SITUS}/ingatkan-stok?berhenti=${token}`;
  const adaHarga = r.alasan.includes('harga_berubah');
  const adaStok = r.alasan.includes('stok_tersedia');
  const subject = adaHarga && adaStok
    ? `Stok & harga ${nama} berubah`
    : adaStok
      ? `Stok ${nama} sudah tersedia`
      : `Harga ${nama} berubah`;
  const baris: string[] = [`Halo,`, ``, `Kamu minta diingatkan soal ${nama}. Kabar terbarunya:`];
  if (produk.hargaKini != null) {
    const label = produk.mulaiDari ? 'Harga kini mulai dari' : 'Harga kini';
    const lama = r.pendaftar.harga_tercatat;
    baris.push(adaHarga && lama != null
      ? `- ${label}: ${rupiah(produk.hargaKini)} (sebelumnya tercatat ${rupiah(lama)})`
      : `- ${label}: ${rupiah(produk.hargaKini)}`);
  }
  if (produk.stokKini != null && produk.stokKini > 0) {
    baris.push(`- Stok tersedia saat ini: ${produk.stokKini} unit`);
  } else if (produk.stokKini === 0) {
    baris.push(`- Stok saat ini habis`);
  }
  baris.push(
    ``,
    `Lihat produknya: ${link}`,
    ``,
    `— PT Mesin Kasir Solo`,
    `Kamu menerima email ini karena mendaftar pengingat stok/harga produk ini. Pengingat ini dikirim sekali; daftar lagi di ${SITUS}/ingatkan-stok kalau mau diingatkan lagi.`,
    `Berhenti menerima pengingat: ${berhenti}`,
  );
  return { subject, text: baris.join('\n'), berhenti };
}

async function sha256Hex(teks: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(teks));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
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
    // Pendaftar aktif; toleran kolom stok_tercatat belum ada.
    let kolomStokAda = true;
    let pendaftar: any[];
    const pathDasar = '/rest/v1/pengingat_hardware?status=eq.aktif&order=created_at.asc&limit=1000';
    const coba = await fetch(
      `${sb}${pathDasar}&select=id,email,produk_slug,produk_nama,harga_tercatat,stok_tercatat`,
      { headers: kepala },
    ).catch(() => null);
    if (coba?.ok) {
      pendaftar = await coba.json();
    } else {
      const teks = coba ? await coba.text().catch(() => '') : '';
      const kolomHilang = coba?.status === 400 || teks.includes('PGRST204') || teks.includes('stok_tercatat');
      if (!kolomHilang) throw new Error(`pengingat_hardware HTTP ${coba?.status ?? 'jaringan'}`);
      kolomStokAda = false;
      pendaftar = await ambil(`${pathDasar}&select=id,email,produk_slug,produk_nama,harga_tercatat`);
    }

    const konten = await ambil('/rest/v1/site_content?select=value&key=eq.hardware');
    const nilai = konten?.[0]?.value;
    const katalog: any[] = Array.isArray(nilai) ? nilai : Array.isArray(nilai?.items) ? nilai.items : [];

    // Stok satu sumber lewat jalur tunggal logic/stok-hardware
    // (RPC publik -> fallback tabel, di sini dengan service key).
    // Gagal baca stok = stok null (tidak dikarang), harga jalan.
    const ambilStok = async (path: string, init?: { method?: string; body?: string }) => {
      const r = await fetch(sb + path, {
        method: init?.method || 'GET',
        headers: kepala,
        body: init?.body,
      }).catch(() => null);
      return r?.ok ? r.json().catch(() => null) : null;
    };
    const petaStokMentah = await ambilPetaStokHardware(ambilStok);
    const stokTerbaca = petaStokMentah != null;
    const petaStok = petaStokMentah ?? new Map();

    const produkKini = katalog
      .filter((item) => item && typeof item === 'object' && item.name)
      .map((item) => {
        const p = normalisasiProdukToko(item, petaStok);
        return produkKiniDariToko(p, hargaTampil(p));
      });

    const rencana = rencanaPengingatStok(pendaftar, produkKini);
    const rencanaKirim = rencana.filter((r) => r.aksi === 'kirim');
    const rencanaBaseline = rencana.filter((r) => r.aksi === 'baseline');
    const batch = rencanaKirim.slice(0, MAKS_PER_JALAN);
    const ringkas = {
      pendaftarAktif: pendaftar.length,
      rencanaKirim: rencanaKirim.length,
      batch: batch.length,
      perluBaseline: rencanaBaseline.length,
      dilewati: rencana.filter((r) => r.aksi === 'lewati').length,
      alasan: {
        harga_berubah: rencanaKirim.filter((r) => r.alasan.includes('harga_berubah')).length,
        stok_tersedia: rencanaKirim.filter((r) => r.alasan.includes('stok_tersedia')).length,
      },
      produk: [...new Set(batch.map((r) => r.produk!.slug))],
      kolomStokAda,
      stokTerbaca,
    };
    if (dry) return json(200, { ok: true, dry, ...ringkas, terkirim: 0 });

    // Baseline diam-diam: hanya kolom yang masih null diisi
    // nilai kini; baseline tercatat tidak pernah ditimpa.
    let baselineTerisi = 0, baselineGagal = 0;
    for (const r of rencanaBaseline.slice(0, MAKS_BASELINE_PER_JALAN)) {
      const isi: Record<string, unknown> = {};
      if (r.pendaftar.harga_tercatat == null && r.produk!.hargaKini != null) {
        isi.harga_tercatat = r.produk!.hargaKini;
      }
      if (kolomStokAda && r.pendaftar.stok_tercatat == null && r.produk!.stokKini != null) {
        isi.stok_tercatat = r.produk!.stokKini;
      }
      if (!Object.keys(isi).length) continue;
      const patch = await fetch(
        `${sb}/rest/v1/pengingat_hardware?id=eq.${encodeURIComponent(r.pendaftar.id || '')}&status=eq.aktif`,
        { method: 'PATCH', headers: { ...kepala, prefer: 'return=minimal' }, body: JSON.stringify(isi) },
      ).catch(() => null);
      if (patch?.ok) baselineTerisi++; else baselineGagal++;
    }

    let terkirim = 0, gagal = 0, dilewatiKlaim = 0;
    for (const r of batch) {
      const token = crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '');
      const tokenHash = await sha256Hex(token);
      // Klaim dedupe dulu: aktif -> terkirim + token_hash.
      // terkirim_at hanya bila kolomnya ada (SQL kirim sudah jalan).
      const patchKlaim = (isi: Record<string, unknown>) => fetch(
        `${sb}/rest/v1/pengingat_hardware?id=eq.${encodeURIComponent(r.pendaftar.id || '')}&status=eq.aktif`,
        {
          method: 'PATCH',
          headers: { ...kepala, prefer: 'return=representation' },
          body: JSON.stringify(isi),
        },
      ).catch(() => null);
      let klaim = await patchKlaim({
        status: 'terkirim',
        token_hash: tokenHash,
        ...(kolomStokAda ? { terkirim_at: new Date().toISOString() } : {}),
      });
      if (klaim && !klaim.ok && kolomStokAda) {
        // stok_tercatat ada tapi terkirim_at belum (SQL jalan
        // sebagian): ulangi klaim tanpa terkirim_at.
        const teks = await klaim.text().catch(() => '');
        if (klaim.status === 400 || teks.includes('PGRST204') || teks.includes('terkirim_at')) {
          kolomStokAda = false;
          klaim = await patchKlaim({ status: 'terkirim', token_hash: tokenHash });
        }
      }
      const barisKlaim = klaim?.ok ? await klaim.json().catch(() => []) : [];
      if (!Array.isArray(barisKlaim) || barisKlaim.length !== 1) { dilewatiKlaim++; continue; }

      const lepasKlaim = () => fetch(
        `${sb}/rest/v1/pengingat_hardware?id=eq.${encodeURIComponent(r.pendaftar.id || '')}&status=eq.terkirim`,
        {
          method: 'PATCH',
          headers: { ...kepala, prefer: 'return=minimal' },
          body: JSON.stringify({
            status: 'aktif',
            token_hash: null,
            ...(kolomStokAda ? { terkirim_at: null } : {}),
          }),
        },
      ).catch(() => null);

      const email = susunEmail(r, token);
      const kirim = await fetch(providerUrl, {
        method: 'POST',
        headers: { authorization: `Bearer ${providerKey}`, 'content-type': 'application/json' },
        body: JSON.stringify({
          from: dari, to: [r.pendaftar.email], subject: email.subject, text: email.text,
          headers: { 'List-Unsubscribe': `<${email.berhenti}>` },
        }),
      }).catch(() => null);
      if (!kirim?.ok) { await lepasKlaim(); gagal++; continue; }
      terkirim++;
    }
    return json(200, {
      ok: true, dry, ...ringkas,
      baselineTerisi, baselineGagal, terkirim, gagal, dilewatiKlaim,
    });
  } catch (e: any) {
    return json(502, { ok: false, error: 'gagal', message: String(e?.message || e).slice(0, 200) });
  }
};

export const GET = jalan;
export const POST = jalan;
