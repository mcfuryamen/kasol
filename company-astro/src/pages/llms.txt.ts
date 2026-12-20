import type { APIRoute } from 'astro';
import { artikel as artikelBuild, katalogProduk, site } from '../data/portfolio';
import { ambilArtikelSegar, CACHE_ARTIKEL } from '../data/artikel-live';
import { pathArtikel } from '../logic/artikel';
import { PENULIS } from '../data/penulis';
import { pathPenulis } from '../logic/penulis';
import { pathProduk } from '../logic/inovasi';

// llms.txt dinamis (ISR): ringkasan situs buat crawler AI,
// artikel terbaru ikut tanpa deploy. Pola sitemap/rss.
export const prerender = false;

export const GET: APIRoute = async ({ site: situs }) => {
  const base = situs ?? 'https://www.kasirsolo.com';
  const u = (path: string) => new URL(path, base).toString();
  const segar = await ambilArtikelSegar();
  const artikel = segar?.artikel ?? artikelBuild;
  const baris = [
    `# ${site.legalName} (${site.brand})`,
    '',
    `> ${site.heroSubtitle}`,
    '',
    'PT Mesin Kasir Solo adalah mitra teknologi UMKM Indonesia: mesin kasir Android/PC, aplikasi kasir dan usaha (Kaki Lima, Rosok, Laundry, Ide Bisnis), serta jasa pembuatan website dan sistem usaha. Konten utama berbahasa Indonesia, tersedia versi Inggris lewat parameter ?lang=en.',
    '',
    '## Halaman utama',
    `- [Beranda](${u('/')}): etalase aplikasi, mesin kasir, dan jasa.`,
    `- [Mesin Kasir](${u('/hardware')}): katalog hardware + harga + stok.`,
    `- [Bandingkan Mesin Kasir](${u('/bandingkan-mesin-kasir')}): tabel banding produk.`,
    `- [Artikel & Wawasan](${u('/artikel')}): panduan praktis usaha. Feed RSS: ${u('/rss.xml')}`,
    `- [Pusat Bantuan](${u('/bantuan')}): indeks tutorial per aplikasi + panduan lintas aplikasi.`,
    `- [Profil Perusahaan](${u('/about')}): sejarah dan visi misi.`,
    `- [Jangkauan](${u('/jangkauan')}): kota layanan instalasi dan pengiriman.`,
    `- [Download Center](${u('/download')}): aplikasi, driver, manual.`,
    `- [Kalkulator HPP & Modal](${u('/kalkulator-hpp')}): hitung HPP per porsi dan modal awal.`,
    `- [Booking Demo](${u('/booking-demo')}): jadwal demo/konsultasi.`,
    '',
    '## Aplikasi',
    ...katalogProduk.map(
      (p) => `- [${p.name}](${u(pathProduk(p))})${p.tagline ? `: ${p.tagline}` : ''}`,
    ),
    '',
    '## Penulis artikel',
    ...PENULIS.map((p) => `- [${p.nama}](${u(pathPenulis(p))}): ${p.peran}.`),
    '',
    '## Artikel terbaru',
    ...artikel.slice(0, 20).map(
      (a) => `- [${a.title}](${u(pathArtikel(a))})${a.excerpt ? `: ${a.excerpt}` : ''}`,
    ),
    '',
    '## Kontak',
    `- WhatsApp: https://wa.me/${site.whatsapp}`,
    ...(site.email ? [`- Email: ${site.email}`] : []),
    `- Alamat: ${site.address.legal.street}, ${site.address.legal.city}`,
    '',
  ];
  return new Response(baris.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': CACHE_ARTIKEL },
  });
};
