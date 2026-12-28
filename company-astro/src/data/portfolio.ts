/**
 * portfolio.ts — loader konten Company dari Supabase produksi.
 * Katalog aplikasi: tabel products, hanya Tayang + Tampil + Aktif.
 * Konten situs & hardware: site_content dari Control. Hardware/proyek
 * tidak jatuh ke daftar lama bila server gagal — tampil kosong jujur.
 * Teks editorial perusahaan memakai cadangan lokal.
 *
 * DINAMIS ISR: halaman Company prerender=false; middleware
 * memanggil segarkanKonten() sebelum render regenerasi, jadi
 * site_content/settings Control (termasuk owner_photo dan
 * about.founder.portrait) tayang tanpa deploy (jendela ISR
 * Vercel 300 detik). Snapshot awal hanya cadangan cold-start/
 * build; fetch segar gagal = data terakhir dipertahankan.
 */
import * as LOCAL from './local';
import { visiMisiCadangan, type VisiMisi } from './visi-misi';
import { rekrutmenCadangan, type Rekrutmen, type Lowongan } from './rekrutmen';
export type { Lowongan } from './rekrutmen';
import { companyProfileCadangan, tokoOnlineCadangan, sistemKasirCadangan, sistemBookingCadangan, type CompanyProfile } from './layanan-webapp';
import { optimasiSeoWebsiteCadangan, type OptimasiSeoWebsite } from './layanan-jasa-digital';
import {
  artikelEditorialCadangan,
  type Artikel,
  type ArtikelEditorial,
  type ArtikelEn,
  type BlokArtikel,
  type ItemBlokArtikel,
  type TipeBlokArtikel,
} from './artikel';
import { artikelEnCadangan } from './artikel-en';
import { daftarBlueprintTayang, type BlueprintSidebar } from './blueprint';
import { petaInfoKota, type InfoKota } from '../logic/jangkauan';
import { labelHargaProduk, labelDariAngka } from '../logic/harga';
import { validasiProduk, validasiSiteContent, validasiBlueprint } from '../logic/validasi-katalog';
export type { InfoKota };
export type { BlueprintSidebar } from './blueprint';
export type { Artikel, ArtikelEditorial, ArtikelEn } from './artikel';
export type { Project, ProjectCategory, HardwareItem, FotoProyek, CeritaProyek, SpekProyek } from './local';
import { ceritaProyekCadangan } from './cerita-proyek';
import { ambilNilaiArtikelRingan } from './artikel-rpc';

declare const __MKS_SUPABASE_URL__: string;
declare const __MKS_SUPABASE_ANON_KEY__: string;
const buildUrl = typeof __MKS_SUPABASE_URL__ === 'undefined' ? '' : __MKS_SUPABASE_URL__;
const buildAnon = typeof __MKS_SUPABASE_ANON_KEY__ === 'undefined' ? '' : __MKS_SUPABASE_ANON_KEY__;
const url = (buildUrl || (import.meta.env.PUBLIC_SUPABASE_URL as string | undefined) || '').replace(/\/$/, '');
const anon = buildAnon || (import.meta.env.PUBLIC_SUPABASE_ANON_KEY as string | undefined) || '';
// 'artikel' sengaja di luar KEYS: blob utuh ±813 kB tidak ditarik
// snapshot cold-start; ambilSemua mengambil versi ringan RPC
// (data/artikel-rpc.ts), blob utuh hanya cadangan RPC gagal.
const KEYS = ['projects','services','about','site','hardware','portal','problems','solutions','cities','cityInfo','visiMisi','rekrutmen','layananWebapp','layananJasaDigital','testimonials','productsEn','blueprintEn'];

/**
 * Hemat egress (25 Des 2026): refresh runtime TIDAK lagi menarik
 * semua key untuk semua URL. Key dipisah per kebutuhan halaman:
 * - 'umum': layout Base (site/hardware/cities/productsEn) +
 *   products + settings — semua halaman HTML.
 * - grup halaman: hanya key yang benar-benar dibaca halaman itu.
 * 'artikel' keluar dari bundle: satu-satunya pembaca segarnya
 * data/artikel-live.ts (halaman artikel/beranda/kota/cari/rss/
 * sitemap/llms), jadi tidak ada tarikan artikel ganda.
 * 'ide_bisnis_catalog' hanya untuk sidebar blueprint detail
 * artikel. portal/problems/solutions tidak dibaca halaman mana
 * pun: hanya snapshot awal, tidak di-refresh.
 * Snapshot awal (cold-start/build) tetap lengkap sebagai
 * cadangan bila refresh gagal.
 */
type GrupKonten =
  | 'umum' | 'beranda' | 'kota' | 'about' | 'projects'
  | 'layananWebapp' | 'layananJasaDigital' | 'rekrutmen'
  | 'sidebarBlueprint';
const KEY_GRUP: Record<GrupKonten, string[]> = {
  umum: ['site', 'hardware', 'cities', 'productsEn'],
  beranda: ['services', 'cityInfo', 'projects', 'testimonials'],
  kota: ['cityInfo', 'projects'],
  about: ['about', 'visiMisi'],
  projects: ['projects'],
  layananWebapp: ['layananWebapp', 'projects'],
  layananJasaDigital: ['layananJasaDigital', 'projects'],
  rekrutmen: ['about', 'rekrutmen'],
  sidebarBlueprint: ['blueprintEn'],
};
/** Grup yang dibutuhkan satu pathname (di luar 'umum'). */
function grupHalaman(pathname: string): GrupKonten[] {
  const p = pathname.replace(/\/+$/, '') || '/';
  if (p === '/') return ['beranda'];
  if (p === '/about' || p.startsWith('/penulis/')) return ['about'];
  if (p === '/jangkauan' || p.startsWith('/kota/')) return ['kota'];
  if (p === '/rekrutmen' || p.startsWith('/rekrutmen/')) return ['rekrutmen'];
  if (/^\/layanan\/webapp\//.test(p)) return ['layananWebapp'];
  if (p === '/layanan/jasa-digital/optimasi-seo-website') return ['layananJasaDigital'];
  if (/^\/artikel\/[^/]+$/.test(p) && !p.startsWith('/artikel/kategori') && !p.startsWith('/artikel/tag'))
    return ['projects', 'sidebarBlueprint'];
  if (
    p === '/portfolio' || p.startsWith('/portfolio/') ||
    p === '/hardware' || p.startsWith('/layanan/')
  ) return ['projects'];
  return [];
}

async function ambil(path: string, segar = false): Promise<any | null> {
  if (!url || !anon) { console.warn('[company] Supabase belum diset — katalog tampil kosong'); return null; }
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 10000);
    const res = await fetch(`${url}${path}`, { headers: { apikey: anon, Authorization: `Bearer ${anon}` }, signal: ctrl.signal, ...(segar ? { cache: 'no-store' as const } : {}) });
    clearTimeout(t);
    if (!res.ok) { console.warn(`[company] HTTP ${res.status}`); return null; }
    return await res.json();
  } catch (e: any) { console.warn('[company] gagal ambil data —', e?.message || e); return null; }
}


type DataMentah = [any, any, any, any, any?];
const QUERY_PRODUCTS = '/rest/v1/products?select=id,app_type,name,tagline,description,license_price_annual,license_price_lifetime,price_amount,price_before_amount,price_status_label,features,icon,color,order_index,store_url,vercel_url,status,kode_produk,image_url,card_template&visible=eq.true&active=eq.true&status=eq.live&order=order_index.asc';
const QUERY_SETTINGS = '/rest/v1/settings?select=key,value&key=in.(app_links,owner_photo,hero_photo,rekrutmen_photo,biz_info,biz_logo,company_contact)';
const QUERY_CATALOG = '/rest/v1/site_content?select=value&key=eq.ide_bisnis_catalog';
// Lowongan tayang Control via REST RLS status=tayang; belum ada = null, BUKAN kegagalan
// segarkan konten (cadangan site_content.rekrutmen.lowongan).
const QUERY_LOWONGAN = '/rest/v1/job_openings?select=id,title,location,employment_type,description,requirements,quota,opens_at,closes_at,status&status=eq.tayang&order=created_at.desc';
const querySiteContent = (keys: string[]) =>
  `/rest/v1/site_content?select=key,value&key=in.(${keys.join(',')})`;

async function ambilSemua(segar = false): Promise<DataMentah> {
  const [rows, productRows, settingRows, blueprintRows, lowonganRows, artikelRingan] =
    await Promise.all([
      ambil(querySiteContent(KEYS), segar),
      ambil(QUERY_PRODUCTS, segar),
      ambil(QUERY_SETTINGS, segar),
      ambil(QUERY_CATALOG, segar),
      ambil(QUERY_LOWONGAN, segar),
      ambilNilaiArtikelRingan(),
    ]);
  // Snapshot artikel ringan; RPC gagal -> blob utuh lama supaya
  // cadangan cold-start tetap ada (egress hanya saat RPC rusak).
  let baris = Array.isArray(rows) ? rows : rows;
  if (Array.isArray(baris)) {
    const nilaiArtikel =
      artikelRingan ??
      (await ambil(querySiteContent(['artikel']), segar))?.[0]?.value;
    if (nilaiArtikel != null)
      baris = [...baris, { key: 'artikel', value: nilaiArtikel }];
  }
  return [baris, productRows, settingRows, blueprintRows, lowonganRows] as DataMentah;
}

/** Query satu grup refresh; null = grup itu gagal dibaca. */
async function ambilGrup(grup: GrupKonten): Promise<Partial<{
  rows: any[]; productRows: any[]; settingRows: any[];
  blueprintRows: any[]; lowonganRows: any;
}> | null> {
  const keys = KEY_GRUP[grup];
  if (grup === 'umum') {
    const [rows, productRows, settingRows] = await Promise.all([
      ambil(querySiteContent(keys), true),
      ambil(QUERY_PRODUCTS, true),
      ambil(QUERY_SETTINGS, true),
    ]);
    if (![rows, productRows, settingRows].every(Array.isArray)) return null;
    return { rows, productRows, settingRows };
  }
  if (grup === 'sidebarBlueprint') {
    const [rows, blueprintRows] = await Promise.all([
      ambil(querySiteContent(keys), true),
      ambil(QUERY_CATALOG, true),
    ]);
    if (!Array.isArray(rows) || !Array.isArray(blueprintRows)) return null;
    return { rows, blueprintRows };
  }
  if (grup === 'rekrutmen') {
    const [rows, lowonganRows] = await Promise.all([
      ambil(querySiteContent(keys), true),
      ambil(QUERY_LOWONGAN, true),
    ]);
    // lowongan null = belum ada/belum terbaca, bukan kegagalan grup.
    if (!Array.isArray(rows)) return null;
    return { rows, lowonganRows };
  }
  const rows = await ambil(querySiteContent(keys), true);
  return Array.isArray(rows) ? { rows } : null;
}

/** Versi Inggris produk dari site_content.productsEn (tabel products
 *  tidak punya kolom en); field kosong = fallback teks Indonesia. */
export interface ProdukEn {
  name?: string; tagline?: string; description?: string;
  features?: string[]; priceLabel?: string | null;
  priceBeforeLabel?: string | null; priceStatusLabel?: string | null;
}
export interface ProdukKatalog { id:string; appType:string; name:string; tagline:string; description:string; priceLabel:string|null; priceBeforeLabel:string|null; priceStatusLabel:string|null; features:string[]; icon:string|null; color:string|null; imageUrl:string|null; url:string|null; en?: ProdukEn; }
const urlAman = (v: unknown): string | null => typeof v === 'string' && /^https?:\/\//.test(v) ? v : null;
const teks = (v: unknown): string => typeof v === 'string' ? v.trim() : '';
const varianFoto = (url: string, lebar: number): string => {
  if (/^https:\/\/res\.cloudinary\.com\/khljyz4o\/image\/upload\//.test(url)) {
    return url.replace(
      /\/image\/upload\/(f_auto,q_auto,w_\d+\/)?/,
      `/image/upload/f_auto,q_auto,w_${lebar}/`,
    );
  }
  if (/^https:\/\/images\.unsplash\.com\//.test(url)) {
    return /[?&]w=\d+/.test(url)
      ? url.replace(/([?&]w=)\d+/, `$1${lebar}`)
      : `${url}${url.includes('?') ? '&' : '?'}w=${lebar}`;
  }
  return url;
};
const teksIsi = (v: unknown): string => typeof v === 'string' && v.trim() ? v : '';
// Label tombol/tautan WhatsApp ke owner/founder bahasa ke gue.
// Label lama di data Control dinormalisasi supaya tidak menimpa balik.
const LABEL_WA_GUE: Record<string, string> = {
  'chat founder': 'Ngobrol sama Gue',
  'chat with the founder': 'Talk to Me',
  'chat the founder': 'Talk to Me',
  'tanya founder': 'Chat Gue',
  'tanya gue': 'Chat Gue',
  'tanya gue dulu': 'Chat Gue',
  'tanya owner': 'Chat Gue',
  'ask the founder': 'Chat with Me',
  'ask the owner': 'Chat with Me',
  'hubungi kami': 'Ngobrol sama Gue',
  'contact us': 'Talk to Me',
  'konsultasi whatsapp': 'Ngobrol sama Gue',
  'konsultasi sama gue': 'Ngobrol sama Gue',
  'whatsapp consultation': 'Talk to Me',
  'consult with me': 'Talk to Me',
  'tanya google bisnis': 'Chat Gue',
  'ask about google business': 'Chat with Me',
};
const labelChatGue = (v: unknown, konteks?: string): string => {
  const s = teksIsi(v);
  const k = s.toLowerCase();
  // Frasa kontekstual, bukan satu pola kaku: artikel = Chat Gue,
  // layanan/CTA penutup = Ngobrol sama Gue (bawaan peta di atas).
  if (konteks && ['chat founder', 'chat gue', 'hubungi kami'].includes(k)) return konteks;
  if (konteks === 'Chat Gue' && ['chat with the founder', 'chat the founder', 'chat with me', 'contact us'].includes(k)) return 'Chat with Me';
  return LABEL_WA_GUE[k] || s;
};
const daftarIsi = (v: unknown) => Array.isArray(v)
  ? v.filter((x: any) => teksIsi(x?.title) && teksIsi(x?.desc))
      .map((x: any) => ({ icon: teksIsi(x.icon) || 'shield', title: x.title, desc: x.desc }))
  : [];
const daftarTeks = (v: unknown): string[] => Array.isArray(v)
  ? v.map((x) => teksIsi(x)).filter(Boolean)
  : [];
/** Editorial halaman sub-layanan (bentuk CompanyProfile) dari
 *  Supabase; cadangan per field bila key belum ada / bentuknya
 *  tidak valid. Dipakai layananWebapp + layananJasaDigital. */
const gabungLayanan = (
  remoteLayanan: Record<string, any>,
  cadangan: CompanyProfile,
): CompanyProfile => ({
  heroBadge: teksIsi(remoteLayanan.heroBadge) || cadangan.heroBadge,
  heroTitle: teksIsi(remoteLayanan.heroTitle) || cadangan.heroTitle,
  heroSub: teksIsi(remoteLayanan.heroSub) || cadangan.heroSub,
  heroPrimary: labelChatGue(remoteLayanan.heroPrimary) || cadangan.heroPrimary,
  heroSecondary: teksIsi(remoteLayanan.heroSecondary) || cadangan.heroSecondary,
  heroProof: daftarTeks(remoteLayanan.heroProof).length ? daftarTeks(remoteLayanan.heroProof) : cadangan.heroProof,
  slotChip: teksIsi(remoteLayanan.slotChip) || cadangan.slotChip,
  panelLabel: teksIsi(remoteLayanan.panelLabel) || cadangan.panelLabel,
  panelTitle: teksIsi(remoteLayanan.panelTitle) || cadangan.panelTitle,
  panelItems: daftarTeks(remoteLayanan.panelItems).length ? daftarTeks(remoteLayanan.panelItems) : cadangan.panelItems,
  bandingKicker: teksIsi(remoteLayanan.bandingKicker) || cadangan.bandingKicker,
  bandingTitle: teksIsi(remoteLayanan.bandingTitle) || cadangan.bandingTitle,
  bandingSub: teksIsi(remoteLayanan.bandingSub) || cadangan.bandingSub,
  tanpaTitle: teksIsi(remoteLayanan.tanpaTitle) || cadangan.tanpaTitle,
  tanpaItems: daftarTeks(remoteLayanan.tanpaItems).length ? daftarTeks(remoteLayanan.tanpaItems) : cadangan.tanpaItems,
  denganTitle: teksIsi(remoteLayanan.denganTitle) || cadangan.denganTitle,
  denganItems: daftarTeks(remoteLayanan.denganItems).length ? daftarTeks(remoteLayanan.denganItems) : cadangan.denganItems,
  dapatKicker: teksIsi(remoteLayanan.dapatKicker) || cadangan.dapatKicker,
  dapatTitle: teksIsi(remoteLayanan.dapatTitle) || cadangan.dapatTitle,
  dapatSub: teksIsi(remoteLayanan.dapatSub) || cadangan.dapatSub,
  dapat: daftarIsi(remoteLayanan.dapat).length ? daftarIsi(remoteLayanan.dapat) : cadangan.dapat,
  buktiKicker: teksIsi(remoteLayanan.buktiKicker) || cadangan.buktiKicker,
  buktiTitle: teksIsi(remoteLayanan.buktiTitle) || cadangan.buktiTitle,
  buktiSub: teksIsi(remoteLayanan.buktiSub) || cadangan.buktiSub,
  caraKicker: teksIsi(remoteLayanan.caraKicker) || cadangan.caraKicker,
  caraTitle: teksIsi(remoteLayanan.caraTitle) || cadangan.caraTitle,
  caraSub: teksIsi(remoteLayanan.caraSub) || cadangan.caraSub,
  cara: daftarIsi(remoteLayanan.cara).length ? daftarIsi(remoteLayanan.cara) : cadangan.cara,
  kenapaKicker: teksIsi(remoteLayanan.kenapaKicker) || cadangan.kenapaKicker,
  kenapaTitle: teksIsi(remoteLayanan.kenapaTitle) || cadangan.kenapaTitle,
  kenapa: daftarIsi(remoteLayanan.kenapa).length ? daftarIsi(remoteLayanan.kenapa) : cadangan.kenapa,
  ctaTitle: teksIsi(remoteLayanan.ctaTitle) || cadangan.ctaTitle,
  ctaSub: teksIsi(remoteLayanan.ctaSub) || cadangan.ctaSub,
  ctaButton: labelChatGue(remoteLayanan.ctaButton) || cadangan.ctaButton,
  ctaNote: teksIsi(remoteLayanan.ctaNote) || cadangan.ctaNote,
  waMessage: teksIsi(remoteLayanan.waMessage) || cadangan.waMessage,
  en: remoteLayanan.en && typeof remoteLayanan.en === 'object'
    ? { ...remoteLayanan.en, heroPrimary: labelChatGue(remoteLayanan.en.heroPrimary) || remoteLayanan.en.heroPrimary, ctaButton: labelChatGue(remoteLayanan.en.ctaButton) || remoteLayanan.en.ctaButton }
    : cadangan.en,
});
const blokBaru = (
  type: TipeBlokArtikel,
  sebagian: Partial<BlokArtikel> = {},
): BlokArtikel => ({
  id: '',
  type,
  text: '',
  level: 2,
  items: [],
  src: '',
  alt: '',
  caption: '',
  ref: '',
  mode: 'auto',
  ...sebagian,
});
const itemBlok = (items: string[]): ItemBlokArtikel[] =>
  items.map((text) => ({ text, checked: false }));
const blokDariTeks = (teksMentah: string): BlokArtikel[] => {
  const blok: BlokArtikel[] = [];
  let heading = '';
  let paragraf: string[] = [];
  let daftar: string[] = [];
  const dorong = () => {
    if (heading) blok.push(blokBaru('heading', { text: heading }));
    for (const p of paragraf) blok.push(blokBaru('paragraph', { text: p }));
    if (daftar.length) blok.push(blokBaru('bullet', { items: itemBlok(daftar) }));
    heading = '';
    paragraf = [];
    daftar = [];
  };
  for (const barisMentah of teksMentah.split(/\n{2,}/)) {
    const baris = barisMentah.trim();
    if (!baris) continue;
    if (baris.startsWith('## ')) {
      dorong();
      heading = baris.slice(3).trim();
    } else if (baris.split('\n').every((b) => b.trim().startsWith('- '))) {
      daftar.push(...baris.split('\n').map((b) => b.trim().slice(2).trim()).filter(Boolean));
    } else {
      paragraf.push(baris.replace(/\n/g, ' '));
    }
  }
  dorong();
  return blok;
};
const TIPE_BLOK: TipeBlokArtikel[] = [
  'paragraph', 'heading', 'bullet', 'numbered',
  'checklist', 'quote', 'callout', 'image', 'divider',
  'product', 'portfolio', 'hardware', 'blueprint',
];
/** Satu blok v1 mentah dari editor Control -> ternormalisasi;
 *  null bila type tak dikenal / isinya kosong. */
const blokV1 = (item: any): BlokArtikel | null => {
  if (!item || typeof item !== 'object' || !TIPE_BLOK.includes(item.type)) return null;
  const type = item.type as TipeBlokArtikel;
  const text = teksIsi(item.text);
  const items: ItemBlokArtikel[] = (Array.isArray(item.items) ? item.items : [])
    .map((x: any) =>
      typeof x === 'string'
        ? { text: teksIsi(x), checked: false }
        : { text: teksIsi(x?.text), checked: x?.checked === true },
    )
    .filter((x: ItemBlokArtikel) => x.text);
  const src = urlAman(item.src) ?? '';
  const blok = blokBaru(type, {
    id: teksIsi(item.id),
    text,
    level: item.level === 3 ? 3 : 2,
    items,
    // Gambar blok dioptimasi ukuran kolom artikel (760px, retina 2x).
    src: src ? varianFoto(src, 1200) : '',
    alt: teksIsi(item.alt),
    caption: teksIsi(item.caption),
    ref: teksIsi(item.ref),
    mode:
      item.mode === 'manual' || item.mode === 'auto'
        ? item.mode
        : teksIsi(item.ref)
          ? 'manual'
          : 'auto',
  });
  const berisi =
    type === 'divider' ||
    type === 'product' ||
    type === 'portfolio' ||
    type === 'hardware' ||
    type === 'blueprint' ||
    (type === 'image' ? Boolean(blok.src) : items.length > 0 || Boolean(text));
  return berisi ? blok : null;
};
/** Id blok unik per artikel: id editor dipertahankan, yang kosong/
 *  dobel diberi id turutan stabil (blok-1, blok-2, ...). */
const beriIdBlok = (blok: BlokArtikel[]): BlokArtikel[] => {
  const terpakai = new Set<string>();
  return blok.map((b, i) => {
    let id = b.id && !terpakai.has(b.id) ? b.id : `blok-${i + 1}`;
    let n = 2;
    while (terpakai.has(id)) id = `blok-${i + 1}-${n++}`;
    terpakai.add(id);
    return { ...b, id };
  });
};
/**
 * Isi artikel -> blok v1. `blocks` (editor Control) menang bila
 * berisi blok valid; selain itu format lama content/body/isi:
 * string, atau array { heading?, body|text, list|items|daftar }.
 */
const blokArtikel = (mentah: any): BlokArtikel[] => {
  const dariBlocks = Array.isArray(mentah?.blocks)
    ? mentah.blocks.map(blokV1).filter(Boolean) as BlokArtikel[]
    : [];
  if (dariBlocks.length) return beriIdBlok(dariBlocks);
  const isi = mentah?.content ?? mentah?.body ?? mentah?.isi;
  if (typeof isi === 'string') return beriIdBlok(blokDariTeks(isi));
  if (!Array.isArray(isi)) return [];
  const blok: BlokArtikel[] = [];
  for (const item of isi) {
    if (typeof item === 'string') blok.push(...blokDariTeks(item));
    else if (item && typeof item === 'object') {
      const heading = teksIsi(item.heading ?? item.title ?? item.judul);
      const badan = teksIsi(item.body ?? item.text ?? item.isi ?? item.desc);
      const daftar = daftarTeks(item.list ?? item.items ?? item.daftar);
      if (heading) blok.push(blokBaru('heading', { text: heading }));
      if (badan) blok.push(blokBaru('paragraph', { text: badan }));
      if (daftar.length) blok.push(blokBaru('bullet', { items: itemBlok(daftar) }));
    }
  }
  return beriIdBlok(blok);
};
const kataBlok = (blok: BlokArtikel[]) =>
  blok.reduce(
    (n, b) =>
      n + [b.text, b.caption, ...b.items.map((i) => i.text)]
        .join(' ').split(/\s+/).filter(Boolean).length,
    0,
  );
/**
 * Normalisasi nilai site_content.artikel -> daftar artikel tayang
 * + editorial halaman. Dipakai loader build DAN pembaca segar
 * runtime (data/artikel-live.ts) agar artikel baru/update tampil
 * tanpa deploy dengan aturan yang persis sama.
 */
export function normalisasiArtikel(nilaiArtikel: any): {
  artikel: Artikel[];
  artikelEditorial: ArtikelEditorial;
  artikelDariSupabase: boolean;
} {
  // WAJIB dari nilaiArtikel (nilai segar pemanggil, mis. runtime
  // artikel-live), BUKAN remote.artikel (snapshot saat build) —
  // kalau dari snapshot, artikel/editorial baru tidak pernah tampil.
  const artRemote: Record<string, any> =
    nilaiArtikel && typeof nilaiArtikel === 'object' && !Array.isArray(nilaiArtikel)
      ? nilaiArtikel
      : {};
  const artMentah: any[] = Array.isArray(nilaiArtikel)
    ? nilaiArtikel
    : [artRemote.items, artRemote.articles, artRemote.list].find(Array.isArray) ?? [];
  const artikelDariSupabase = artMentah.length > 0;
  const artikelEditorial: ArtikelEditorial = {
    heroBadge: teksIsi(artRemote.heroBadge) || artikelEditorialCadangan.heroBadge,
    heroTitle: teksIsi(artRemote.heroTitle) || artikelEditorialCadangan.heroTitle,
    heroSub: teksIsi(artRemote.heroSub) || artikelEditorialCadangan.heroSub,
    kosongTitle: teksIsi(artRemote.kosongTitle) || artikelEditorialCadangan.kosongTitle,
    kosongDesc: teksIsi(artRemote.kosongDesc) || artikelEditorialCadangan.kosongDesc,
    ctaTitle: teksIsi(artRemote.ctaTitle) || artikelEditorialCadangan.ctaTitle,
    ctaSub: teksIsi(artRemote.ctaSub) || artikelEditorialCadangan.ctaSub,
    ctaButton: labelChatGue(artRemote.ctaButton, 'Chat Gue') || artikelEditorialCadangan.ctaButton,
  };
  const slugTerpakai = new Set<string>();
  const artikel: Artikel[] = artMentah
    .filter((a: any) => a && typeof a === 'object' && teksIsi(a.title ?? a.judul))
    .filter((a: any) => a.published !== false && teks(a.status).toLowerCase() !== 'draft')
    .map((a: any) => {
      const title = teksIsi(a.title ?? a.judul);
      let slug = LOCAL.slugify(teksIsi(a.slug) || title) || 'artikel';
      if (slugTerpakai.has(slug)) slug = `${slug}-${slugTerpakai.size + 1}`;
      slugTerpakai.add(slug);
      const blok = blokArtikel(a);
      // Daftar ringan (RPC artikel-rpc) tanpa blok: _kata dihitung
      // server persis kataBlok, menit baca/pilar tidak berubah.
      const kata =
        kataBlok(blok) || (typeof a._kata === 'number' ? a._kata : 0);
      // Versi Inggris: field `en` database menang; belum diisi di
      // Control, cadangan src/data/artikel-en.ts per slug yang tampil.
      const enMentah =
        a.en && typeof a.en === 'object' && teksIsi(a.en.title)
          ? a.en
          : artikelEnCadangan[slug];
      let en: ArtikelEn | null = null;
      if (enMentah) {
        const blokEn = blokArtikel(enMentah);
        const kataEn =
          kataBlok(blokEn) ||
          (enMentah === a.en && typeof a._kataEn === 'number'
            ? a._kataEn
            : 0);
        // EN judul saja tanpa isi = basi/kosong: jatuh jujur ke ID,
        // bukan halaman Inggris berjudul Inggris tapi badan kosong.
        // Daftar ringan: blok EN tidak ditarik, _kataEn > 0 bukti
        // isi EN ada (kartu butuh judul + menit baca EN saja).
        if (blokEn.length || kataEn > 0) en = {
          title: teksIsi(enMentah.title),
          excerpt: teksIsi(enMentah.excerpt ?? enMentah.desc ?? enMentah.description),
          category: teksIsi(enMentah.category ?? enMentah.kategori),
          tags: daftarTeks(enMentah.tags),
          imageAlt: teksIsi(enMentah.imageAlt ?? enMentah.image_alt) || undefined,
          blok: blokEn,
          menitBaca: kataEn ? Math.max(1, Math.round(kataEn / 180)) : 0,
        };
      }
      const gambar = urlAman(a.image ?? a.cover ?? a.foto ?? a.thumbnail);
      const tanggalMentah = teksIsi(a.date ?? a.publishedAt ?? a.published_at ?? a.tanggal);
      const diperbaruiMentah = teksIsi(a.updatedAt ?? a.updated_at ?? a.dateModified ?? a.diperbarui);
      return {
        slug,
        title,
        excerpt: teksIsi(a.excerpt ?? a.desc ?? a.description ?? a.ringkasan),
        category: teksIsi(a.category ?? a.kategori ?? a.tag),
        // Ukuran pas tampilan: kartu ~400px (800 = retina 2x),
        // hero/OG 1200. Dulu 900/1600 bikin foto artikel berat.
        image: gambar ? varianFoto(gambar, 800) : null,
        imageBesar: gambar ? varianFoto(gambar, 1200) : null,
        author: teksIsi(a.author ?? a.penulis),
        date: /^\d{4}-\d{2}-\d{2}/.test(tanggalMentah) ? tanggalMentah.slice(0, 10) : '',
        dateModified: /^\d{4}-\d{2}-\d{2}/.test(diperbaruiMentah) ? diperbaruiMentah.slice(0, 10) : '',
        imageAlt: teksIsi(a.image_alt ?? a.imageAlt ?? a.alt ?? a.fotoAlt) || title,
        autoCards: a.autoCards !== false,
        kata,
        tags: daftarTeks(a.tags),
        blok,
        menitBaca: kata ? Math.max(1, Math.round(kata / 180)) : 0,
        en,
      };
    })
    .sort((x, y) => (y.date || '').localeCompare(x.date || ''));
  return { artikel, artikelEditorial, artikelDariSupabase };
}
function bangunKonten([rows, productRows, settingRows, blueprintRows, lowonganRows]: DataMentah) {
  /** Blueprint Ide Bisnis tayang (sidebar artikel); kosong jujur bila
   *  katalog gagal dibaca — tidak ada daftar cadangan karangan. */
  const blueprintTayang: BlueprintSidebar[] = daftarBlueprintTayang(
    Array.isArray(blueprintRows) ? blueprintRows[0]?.value : null,
    Array.isArray(rows)
      ? rows.find((r: any) => r.key === 'blueprintEn')?.value
      : null,
  );
  const remote: Record<string, any> = {};
  if (Array.isArray(rows)) for (const r of rows) remote[r.key] = r.value;
  // Gerbang struktural: data terbaca tapi rusak = build gagal spesifik
  // (segarkanKonten runtime menangkapnya dan mempertahankan data terakhir).
  validasiProduk(productRows);
  validasiSiteContent(remote);
  validasiBlueprint(Array.isArray(blueprintRows) ? blueprintRows[0]?.value : null);
  console.log(`[company] site_content ${Object.keys(remote).length} koleksi, katalog ${Array.isArray(productRows) ? productRows.length : 0} produk tayang`);
  const pick = <K extends keyof typeof LOCAL>(key: K) => remote[key] !== undefined ? remote[key] : LOCAL[key];
  const hanyaRemote = (key: string) => Array.isArray(remote[key]) ? remote[key] : [];

  const appLinks: Record<string,string> = {};
  const settingMap: Record<string, any> = {};
  if (Array.isArray(settingRows)) for (const r of settingRows) settingMap[r.key] = r.value;
  const linksValue = settingMap.app_links ?? null;
  /** Foto owner dari Pengaturan Profil Control (settings.owner_photo / biz_info). */
  const logoUrl: string | null =
    urlAman(settingMap.biz_logo?.url) || urlAman(settingMap.biz_info?.logoUrl) || urlAman(settingMap.biz_info?.logo) || null;
  /** Varian ukuran logo Kasol dari database (favicon/apple-touch/
   *  manifest/OG): transformasi Cloudinary diganti lebarnya, URL
   *  lain dipakai apa adanya. Logo kosong: null (fallback ikon
   *  lokal hasil turunan logo yang sama di public/). */
  const logoVarian = (lebar: number): string | null => {
    if (!logoUrl) return null;
    if (/^https:\/\/res\.cloudinary\.com\/khljyz4o\/image\/upload\//.test(logoUrl)) {
      return logoUrl.replace(
        /\/image\/upload\/(f_auto,q_auto,w_\d+\/)?/,
        `/image/upload/f_auto,q_auto,w_${lebar}/`,
      );
    }
    return logoUrl;
  };
  // SLOT FOTO data-driven (Amin 18 Des) — ganti URL di Supabase/
  // Control tayang via ISR, tanpa deploy:
  //   hero beranda      : settings.hero_photo {url}
  //   About + avatar    : settings.owner_photo {url}
  //                       (cadangan biz_info.ownerPhotoUrl,
  //                        lalu about.founder.portrait di halaman)
  //   rekrutmen         : site_content.rekrutmen.foto (URL string
  //                       atau {url}) -> settings.rekrutmen_photo
  //                       {url} -> fallback hero_photo.
  const urlSlot = (v: unknown): string | null =>
    urlAman(v) || urlAman((v as any)?.url) || urlAman((v as any)?.src) || null;
  const heroPhoto: string | null = urlSlot(settingMap.hero_photo);
  const ownerPhoto: string | null =
    urlSlot(settingMap.owner_photo) || urlAman(settingMap.biz_info?.ownerPhotoUrl) || null;
  const rekrutmenPhotoSetting: string | null = urlSlot(settingMap.rekrutmen_photo);
  if (linksValue && typeof linksValue === 'object') for (const [k,v] of Object.entries(linksValue)) { const u = urlAman(v); if (u) appLinks[k] = u; }

  const productsEn: Record<string, any> =
    remote.productsEn && typeof remote.productsEn === 'object' ? remote.productsEn : {};
  const enProduk = (r: Record<string, unknown>): ProdukEn | undefined => {
    const mentah =
      productsEn[String(r.app_type || '')] ??
      Object.values(productsEn).find(
        (v: any) => v && (v.id === r.id || (r.kode_produk && v.kodeProduk === r.kode_produk)),
      );
    if (!mentah || typeof mentah !== 'object') return undefined;
    const fiturId = Array.isArray(r.features) ? r.features : [];
    return {
      name: teks(mentah.name) || undefined,
      tagline: teks(mentah.tagline) || undefined,
      description: teks(mentah.description) || undefined,
      // Fitur EN beda jumlah dari ID = basi; jatuh ke fitur ID.
      features: Array.isArray(mentah.features) && mentah.features.length === fiturId.length
        ? mentah.features.map(String) : undefined,
      // Harga EN tidak disimpan teks: selalu diturunkan dari angka
      // database yang sama dengan ID, jadi tidak bisa basi.
      priceLabel: labelHargaProduk(r),
      priceBeforeLabel: labelDariAngka(r.price_before_amount),
      priceStatusLabel: teks(r.price_status_label) ? teks(mentah.priceStatusLabel) || null : null,
    };
  };
  const katalogProduk: ProdukKatalog[] = (Array.isArray(productRows) ? productRows : []).map((r: Record<string,unknown>) => ({
    id: String(r.id || ''), appType: String(r.app_type || ''), name: String(r.name || ''),
    tagline: String(r.tagline || ''), description: String(r.description || ''),
    priceLabel: labelHargaProduk(r), priceBeforeLabel: labelDariAngka(r.price_before_amount),
    priceStatusLabel: (r.price_status_label as string) || null,
    features: Array.isArray(r.features) ? r.features.map(String) : [],
    icon: (r.icon as string) || null, color: (r.color as string) || null,
    imageUrl: urlAman(r.image_url),
    url: urlAman(r.store_url) || appLinks[String(r.app_type || '')] || urlAman(r.vercel_url),
    en: enProduk(r),
  }));

  /**
   * Galeri foto proyek dari database: field `gallery` (atau `images`/
   * `photos`) di site_content.projects, isinya URL string atau objek
   * {url|src, alt|caption|title} — foto Cloudinary dari Control masuk
   * lewat field ini. Belum ada field-nya: galeri = foto utama proyek
   * (`image`) saja, jujur satu foto. Thumbnail grid + versi besar modal
   * diturunkan dari URL yang sama (transformasi Cloudinary/Unsplash).
   */
  const galeriProyek = (p: any): LOCAL.FotoProyek[] => {
    const mentah = [p.gallery, p.images, p.photos].find(Array.isArray) ?? [];
    const foto: LOCAL.FotoProyek[] = [];
    const terlihat = new Set<string>();
    for (const item of mentah) {
      const url = urlAman(typeof item === 'string' ? item : item?.url ?? item?.src);
      if (!url || terlihat.has(url)) continue;
      terlihat.add(url);
      const alt =
        teks(typeof item === 'string' ? '' : item?.alt ?? item?.caption ?? item?.title) ||
        `${p.title} — foto ${foto.length + 1}`;
      foto.push({
        url: varianFoto(url, 800),
        besar: varianFoto(url, 1200),
        alt,
        altEn: p.en?.title
          ? alt === p.title
            ? p.en.title
            : `${p.en.title} — photo ${foto.length + 1}`
          : undefined,
      });
    }
    if (!foto.length && urlAman(p.image)) {
      foto.push({
        url: varianFoto(p.image, 800),
        besar: varianFoto(p.image, 1200),
        alt: p.title,
        altEn: p.en?.title,
      });
    }
    return foto;
  };

  /** Narasi cerita proyek: field `cerita`/`story` Control menang
   *  per kartu; yang kosong diisi cadangan editorial terverifikasi
   *  (data/cerita-proyek.ts), lalu fallback kategori di logic. */
  const ceritaDari = (mentah: any): LOCAL.CeritaProyek => ({
    tantangan: teksIsi(mentah?.tantangan ?? mentah?.challenge) || undefined,
    dikerjakan: teksIsi(mentah?.dikerjakan ?? mentah?.delivered ?? mentah?.work) || undefined,
    hasil: teksIsi(mentah?.hasil ?? mentah?.result) || undefined,
  });
  /** Seksi spek detail proyek: field `spek`/`specs` Control
   *  [{grup|group|judul|title, item|items:[teks]}]; grup/item
   *  kosong dibuang, hasil kosong = cadangan editorial. */
  const spekDari = (mentah: any): LOCAL.SpekProyek[] | undefined => {
    // Bentuk kanonis Control: {teknologi:[{nama,guna}], fitur:[…]}
    if (mentah && !Array.isArray(mentah) && typeof mentah === 'object') {
      const keItem = (daftar: any): string[] =>
        (Array.isArray(daftar) ? daftar : [])
          .map((i: any) =>
            typeof i === 'string'
              ? teks(i)
              : [teks(i?.nama ?? i?.name), teks(i?.guna ?? i?.desc)].filter(Boolean).join(' — '),
          )
          .filter(Boolean);
      const grup = [
        { grup: 'Teknologi', item: keItem(mentah.teknologi ?? mentah.tech ?? mentah.stack) },
        { grup: 'Sistem & Fitur', item: keItem(mentah.fitur ?? mentah.features) },
      ].filter((g) => g.item.length);
      return grup.length ? grup : undefined;
    }
    if (!Array.isArray(mentah)) return undefined;
    const grup = mentah
      .map((g: any) => ({
        grup: teks(g?.grup ?? g?.group ?? g?.judul ?? g?.title),
        item: (Array.isArray(g?.item ?? g?.items) ? (g.item ?? g.items) : [])
          .map((i: any) => teks(i))
          .filter(Boolean),
      }))
      .filter((g: LOCAL.SpekProyek) => g.grup && g.item.length);
    return grup.length ? grup : undefined;
  };
  const projects = hanyaRemote('projects').map((p: any) => {
    const slug = LOCAL.slugify(`${p.client}-${p.city}`);
    const cadangan = ceritaProyekCadangan[slug];
    const ceritaDb = ceritaDari(p.cerita ?? p.story);
    const ceritaEnDb = ceritaDari(p.en?.cerita ?? p.en?.story);
    return {
      ...p,
      slug,
      // Nilai proyek satu-satunya dari field value Control/
      // Supabase; kosong/spasi = tidak tampil, tidak diganti
      // angka cadangan dari kode.
      value: teks(p.value) || undefined,
      // Tombol tautan proyek hanya untuk URL http(s) valid dari
      // data; proyek tanpa url tidak dikarang tombolnya.
      url: urlAman(p.url) ?? undefined,
      cerita: {
        tantangan: ceritaDb.tantangan || cadangan?.cerita.tantangan,
        dikerjakan: ceritaDb.dikerjakan || cadangan?.cerita.dikerjakan,
        hasil: ceritaDb.hasil || cadangan?.cerita.hasil,
      },
      spek: spekDari(p.spek ?? p.specs) ?? cadangan?.spek,
      en: p.en
        ? {
            ...p.en,
            // Nilai proyek hanya satu field; en.value basi di
            // data tidak boleh hidup sebagai sumber kedua.
            value: undefined,
            cerita: {
              tantangan: ceritaEnDb.tantangan || cadangan?.en.tantangan,
              dikerjakan: ceritaEnDb.dikerjakan || cadangan?.en.dikerjakan,
              hasil: ceritaEnDb.hasil || cadangan?.en.hasil,
            },
            spek: spekDari(p.en.spek ?? p.en.specs) ?? cadangan?.enSpek,
          }
        : cadangan
          ? { cerita: cadangan.en, spek: cadangan.enSpek }
          : p.en,
      gallery: galeriProyek(p),
    };
  });
  const getProject = (slug: string) => projects.find((p: any) => p.slug === slug);
  const projectsForCity = (citySlug: string) => { const a = LOCAL.CITY_ALIASES[citySlug] ?? []; return projects.filter((p: any) => a.includes(p.city)); };

  /** Kontak & markas publik dari Pengaturan Control (settings.company_contact).
   *  site_content.site dan data lokal hanya cadangan bila key belum ada. */
  const normalWa = (v: unknown): string => {
    const digits = teks(v).replace(/\D/g, '');
    return digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  };
  /** Email publik pemilik: tampilkan alamat domain, bukan gmail di
   *  belakang routing Cloudflare (keputusan Amin 21 Des 2026). */
  const emailPublik = (v: unknown): string => {
    const email = teks(v).trim();
    return email.toLowerCase() === 'owner.kasirsolo@gmail.com' ? 'owner@kasirsolo.com' : email;
  };
  const alamatCompany = (raw: any, fallback: any, label: string) => ({
    label,
    street: teks(raw?.street) || teks(fallback?.street),
    city: teks(raw?.city) || teks(fallback?.city),
    mapsQuery: teks(raw?.maps_query) || teks(raw?.mapsQuery) || teks(fallback?.maps_query) || teks(fallback?.mapsQuery),
  });
  const siteDasarMentah = pick('site');
  /** Klaim dukungan disamakan ke jam kerja (keputusan pemilik): statistik
   *  lama '24/7' dari Control tidak ditampilkan lagi apa adanya. */
  const samakanStatDukungan = (stats: any, nilaiJamKerja: string) =>
    Array.isArray(stats)
      ? stats.map((st: any) =>
          st && typeof st === 'object' && teks(st.value) === '24/7'
            ? { ...st, value: nilaiJamKerja }
            : st,
        )
      : stats;
  const siteDasar = {
    ...siteDasarMentah,
    stats: samakanStatDukungan(siteDasarMentah?.stats, 'Jam Kerja'),
    en: siteDasarMentah?.en
      ? { ...siteDasarMentah.en, stats: samakanStatDukungan(siteDasarMentah.en.stats, 'Working Hours') }
      : siteDasarMentah?.en,
  };
  const kontakCompany = settingMap.company_contact ?? {};
  const whatsappCompany = normalWa(kontakCompany.whatsapp) || normalWa(siteDasar.whatsapp);
  /** Sosmed footer: satu sumber site_content.site.sosmed
   *  {whatsapp,instagram,tiktok,facebook,x,threads,linkedin,youtube} —
   *  diisi Control nanti tanpa deploy. Kunci belum ada = fallback
   *  handle terverifikasi; kunci ada tapi kosong = ikon disembunyikan
   *  sengaja. Nilai boleh handle (@nama),
   *  nama polos, atau URL penuh — href dirakit di Base.astro. */
  const sosmedMentah: Record<string, unknown> =
    siteDasar.sosmed && typeof siteDasar.sosmed === 'object' ? siteDasar.sosmed : {};
  const sosmedField = (kunci: string, fallback: string): string =>
    kunci in sosmedMentah ? teks(sosmedMentah[kunci]) : fallback;
  const sosmed = {
    whatsapp: normalWa(sosmedField('whatsapp', whatsappCompany)),
    instagram: sosmedField('instagram', 'ptmesinkasirsolo'),
    tiktok: sosmedField('tiktok', 'ptmesinkasirsolo'),
    facebook: sosmedField('facebook', 'https://www.facebook.com/100064095252250'),
    x: sosmedField('x', 'mesinkasirsolo'),
    threads: sosmedField('threads', 'ptmesinkasirsolo'),
    linkedin: sosmedField('linkedin', 'https://www.linkedin.com/company/mesin-kasir-solo'),
    youtube: sosmedField('youtube', 'https://www.youtube.com/@PTMesinKasirSolo'),
    freelancer: sosmedField('freelancer', 'https://www.freelancer.com/u/mesinkasirsolo'),
    fastwork: sosmedField('fastwork', 'https://fastwork.id/byob/J3HllT7OWy'),
    projects: sosmedField('projects', 'https://projects.co.id/public/browse_users/view/aminmaghfuri'),
    fiverr: sosmedField('fiverr', 'https://www.fiverr.com/mesinkasirsolo'),
    upwork: sosmedField('upwork', 'https://www.upwork.com/freelancers/~010d595c2993dbbda8'),
  };
  const site = {
    ...siteDasar,
    sosmed,
    email: emailPublik(kontakCompany.email) || emailPublik(siteDasar.email),
    whatsapp: whatsappCompany,
    phoneDisplay: teks(kontakCompany.phone_display) || teks(siteDasar.phoneDisplay) || (whatsappCompany ? `+${whatsappCompany}` : ''),
    address: {
      legal: alamatCompany(kontakCompany.addresses?.legal, siteDasar.address?.legal, 'Markas Legal'),
      operational: alamatCompany(kontakCompany.addresses?.operational, siteDasar.address?.operational, 'Markas Operasional'),
    },
  };
  /** Hardware dari site_content; foto dinaikkan ke varian lebar 800
   *  (thumbnail landscape kartu + galeri modal) dari URL database
   *  yang sama — ganti foto cukup di Control, tanpa rebuild. */
  const hardware = (hanyaRemote('hardware') as LOCAL.HardwareItem[])
    .filter((h) => (h as Record<string, any>).tayangToko === true)
    .map(
    (h) => ({
      ...h,
      // Spek/isi-box EN beda jumlah dari ID = basi; jatuh ke ID.
      en: h.en ? {
        ...h.en,
        specs: Array.isArray(h.en.specs) && h.en.specs.length === (h.specs?.length ?? 0) ? h.en.specs : undefined,
        inBox: Array.isArray(h.en.inBox) && h.en.inBox.length === (h.inBox?.length ?? 0) ? h.en.inBox : undefined,
      } : h.en,
      image: h.image ? varianFoto(h.image, 800) : h.image,
      gallery: Array.isArray(h.gallery)
        ? h.gallery.map((g) => varianFoto(g, 800))
        : h.gallery,
    }),
  );
  const portal = pick('portal');
  const problems = pick('problems');
  const solutions = pick('solutions');
  const cities = pick('cities');
  const services = pick('services');
  const about = pick('about');
  const testimonialsDariSupabase = Array.isArray(remote.testimonials) && remote.testimonials.length > 0;
  const testimonials = (pick('testimonials') as any[]).map((t: any) => ({
    ...t,
    en: t?.en && typeof t.en === 'object' ? {
      quote: teksIsi(t.en.quote) || undefined,
      business: teksIsi(t.en.business) || undefined,
      since: teksIsi(t.en.since) || undefined,
    } : undefined,
  }));
  /** cityInfo ternormalkan: intro/landmark + districts/businessTypes/faq/indexable. */
  const cityInfo: Record<string, InfoKota> = petaInfoKota(pick('cityInfo'));

  /** Visi & misi dari site_content.visiMisi (Control); cadangan editorial
   *  per field bila key belum ada / bentuknya tidak valid. */
  const vmRemote: Record<string, any> = remote.visiMisi && typeof remote.visiMisi === 'object' ? remote.visiMisi : {};
  const visiMisiDariSupabase = Object.keys(vmRemote).length > 0;
  const visiMisi: VisiMisi = {
    heroBadge: teksIsi(vmRemote.heroBadge) || visiMisiCadangan.heroBadge,
    heroTitle: teksIsi(vmRemote.heroTitle) || visiMisiCadangan.heroTitle,
    heroSub: teksIsi(vmRemote.heroSub) || visiMisiCadangan.heroSub,
    visiLabel: teksIsi(vmRemote.visiLabel) || visiMisiCadangan.visiLabel,
    visiQuote: teksIsi(vmRemote.visiQuote) || visiMisiCadangan.visiQuote,
    misiKicker: teksIsi(vmRemote.misiKicker) || visiMisiCadangan.misiKicker,
    misiTitle: teksIsi(vmRemote.misiTitle) || visiMisiCadangan.misiTitle,
    misiSub: teksIsi(vmRemote.misiSub) || visiMisiCadangan.misiSub,
    misi: daftarIsi(vmRemote.misi).length ? daftarIsi(vmRemote.misi) : visiMisiCadangan.misi,
    dnaKicker: teksIsi(vmRemote.dnaKicker) || visiMisiCadangan.dnaKicker,
    dnaTitle: teksIsi(vmRemote.dnaTitle) || visiMisiCadangan.dnaTitle,
    dnaSub: teksIsi(vmRemote.dnaSub) || visiMisiCadangan.dnaSub,
    dna: daftarIsi(vmRemote.dna).length ? daftarIsi(vmRemote.dna) : visiMisiCadangan.dna,
    quoteBig: teksIsi(vmRemote.quoteBig) || visiMisiCadangan.quoteBig,
    quoteCard: teksIsi(vmRemote.quoteCard) || visiMisiCadangan.quoteCard,
    en: vmRemote.en && typeof vmRemote.en === 'object' ? vmRemote.en : undefined,
  };

  /** Rekrutmen dari site_content.rekrutmen (Control); cadangan editorial
   *  per field bila key belum ada / bentuknya tidak valid. */
  const rkRemote: Record<string, any> = remote.rekrutmen && typeof remote.rekrutmen === 'object' ? remote.rekrutmen : {};
  const rekrutmenDariSupabase = Object.keys(rkRemote).length > 0;
  const rekrutmen: Rekrutmen = {
    heroBadge: teksIsi(rkRemote.heroBadge) || rekrutmenCadangan.heroBadge,
    heroTitle: teksIsi(rkRemote.heroTitle) || rekrutmenCadangan.heroTitle,
    heroSub: teksIsi(rkRemote.heroSub) || rekrutmenCadangan.heroSub,
    heroPrimary: teksIsi(rkRemote.heroPrimary) || rekrutmenCadangan.heroPrimary,
    heroSecondary: teksIsi(rkRemote.heroSecondary) || rekrutmenCadangan.heroSecondary,
    panelLabel: teksIsi(rkRemote.panelLabel) || rekrutmenCadangan.panelLabel,
    panelTitle: teksIsi(rkRemote.panelTitle) || rekrutmenCadangan.panelTitle,
    dnaKicker: teksIsi(rkRemote.dnaKicker) || rekrutmenCadangan.dnaKicker,
    dnaTitle: teksIsi(rkRemote.dnaTitle) || rekrutmenCadangan.dnaTitle,
    dnaSub: teksIsi(rkRemote.dnaSub) || rekrutmenCadangan.dnaSub,
    dna: daftarIsi(rkRemote.dna).length ? daftarIsi(rkRemote.dna) : rekrutmenCadangan.dna,
    warnKicker: teksIsi(rkRemote.warnKicker) || rekrutmenCadangan.warnKicker,
    warnTitle: teksIsi(rkRemote.warnTitle) || rekrutmenCadangan.warnTitle,
    larangan: daftarTeks(rkRemote.larangan).length ? daftarTeks(rkRemote.larangan) : rekrutmenCadangan.larangan,
    posisiKicker: teksIsi(rkRemote.posisiKicker) || rekrutmenCadangan.posisiKicker,
    posisiTitle: teksIsi(rkRemote.posisiTitle) || rekrutmenCadangan.posisiTitle,
    posisiSub: teksIsi(rkRemote.posisiSub) || rekrutmenCadangan.posisiSub,
    emptyTitle: teksIsi(rkRemote.emptyTitle) || rekrutmenCadangan.emptyTitle,
    emptyDesc: teksIsi(rkRemote.emptyDesc) || rekrutmenCadangan.emptyDesc,
    detailButton: teksIsi(rkRemote.detailButton) || rekrutmenCadangan.detailButton,
    lamarButton: teksIsi(rkRemote.lamarButton) || rekrutmenCadangan.lamarButton,
    kosongLowongan: teksIsi(rkRemote.kosongLowongan) || rekrutmenCadangan.kosongLowongan,
    posisiAdaTitle: teksIsi(rkRemote.posisiAdaTitle) || rekrutmenCadangan.posisiAdaTitle,
    posisiAdaDesc: teksIsi(rkRemote.posisiAdaDesc) || rekrutmenCadangan.posisiAdaDesc,
    cekButton: teksIsi(rkRemote.cekButton) || rekrutmenCadangan.cekButton,
    cekKicker: teksIsi(rkRemote.cekKicker) || rekrutmenCadangan.cekKicker,
    cekKodeLabel: teksIsi(rkRemote.cekKodeLabel) || rekrutmenCadangan.cekKodeLabel,
    cekKodePlaceholder: teksIsi(rkRemote.cekKodePlaceholder) || rekrutmenCadangan.cekKodePlaceholder,
    cekNote: teksIsi(rkRemote.cekNote) || rekrutmenCadangan.cekNote,
    en: rkRemote.en && typeof rkRemote.en === 'object' ? rkRemote.en : undefined,
  };
  // Lowongan: RPC job_openings tayang menang; cadangan array
  // site_content.rekrutmen.lowongan. Draf/ditutup/kedaluwarsa disaring.
  const sumberLowongan: any[] = Array.isArray(lowonganRows) && lowonganRows.length
    ? lowonganRows
    : Array.isArray(rkRemote.lowongan) ? rkRemote.lowongan : [];
  const sekarang = Date.now();
  const lowongan: Lowongan[] = sumberLowongan
    .filter((r: any) => r && typeof r === 'object' && teksIsi(r.title ?? r.judul))
    .filter((r: any) => ['tayang','dibuka',''].includes(teks(r.status).toLowerCase()))
    .filter((r: any) => {
      const buka = Date.parse(r.opens_at ?? r.dibuka ?? '');
      const tutup = Date.parse(r.closes_at ?? r.ditutup ?? '');
      return (Number.isNaN(buka) || buka <= sekarang) && (Number.isNaN(tutup) || tutup >= sekarang);
    })
    .map((r: any) => {
      const judul = teksIsi(r.title ?? r.judul);
      return {
        id: teks(r.id), slug: teksIsi(r.slug) || LOCAL.slugify(judul),
        judul, departemen: teksIsi(r.department ?? r.departemen),
        lokasi: teksIsi(r.location ?? r.lokasi),
        tipe: teks(r.employment_type ?? r.tipe),
        deskripsi: teksIsi(r.description ?? r.deskripsi),
        syarat: teksIsi(r.requirements ?? r.syarat),
        kuota: Number.isFinite(Number(r.quota ?? r.kuota)) && Number(r.quota ?? r.kuota) > 0 ? Number(r.quota ?? r.kuota) : null,
        dibuka: teks(r.opens_at ?? r.dibuka), ditutup: teks(r.closes_at ?? r.ditutup),
      };
    });
  const getLowongan = (slug: string) => lowongan.find((l) => l.slug === slug);
  const rekrutmenPhoto: string | null =
    urlSlot(rkRemote.foto ?? rkRemote.photoUrl ?? rkRemote.fotoUrl ?? rkRemote.photo) ||
    rekrutmenPhotoSetting || heroPhoto;

  const subLayananRemote = (key: string, sub: string): Record<string, any> =>
    remote[key] && typeof remote[key] === 'object' &&
    remote[key][sub] && typeof remote[key][sub] === 'object'
      ? remote[key][sub]
      : {};

  /** Company Profile (sub-layanan Webapp) dari
   *  site_content.layananWebapp.companyProfile (Control). */
  const lwRemote = subLayananRemote('layananWebapp', 'companyProfile');
  const companyProfileDariSupabase = Object.keys(lwRemote).length > 0;
  const companyProfile: CompanyProfile = gabungLayanan(lwRemote, companyProfileCadangan);

  /** Toko Online (sub-layanan Webapp) dari
   *  site_content.layananWebapp.tokoOnline (Control). */
  const toRemote = subLayananRemote('layananWebapp', 'tokoOnline');
  const tokoOnlineDariSupabase = Object.keys(toRemote).length > 0;
  const tokoOnline: CompanyProfile = gabungLayanan(toRemote, tokoOnlineCadangan);

  /** Sistem Kasir (sub-layanan Webapp) dari
   *  site_content.layananWebapp.sistemKasir (Control). */
  const skRemote = subLayananRemote('layananWebapp', 'sistemKasir');
  const sistemKasirDariSupabase = Object.keys(skRemote).length > 0;
  const sistemKasir: CompanyProfile = gabungLayanan(skRemote, sistemKasirCadangan);

  /** Sistem Booking (sub-layanan Webapp) dari
   *  site_content.layananWebapp.sistemBooking (Control). */
  const bkRemote = subLayananRemote('layananWebapp', 'sistemBooking');
  const sistemBookingDariSupabase = Object.keys(bkRemote).length > 0;
  const sistemBooking: CompanyProfile = gabungLayanan(bkRemote, sistemBookingCadangan);

  /** Optimasi SEO Website (sub-layanan Jasa Digital) dari
   *  site_content.layananJasaDigital.optimasiSeoWebsite (Control);
   *  Google Bisnis dijual terpisah, field terpisah* menyebutnya. */
  const jdRemote = subLayananRemote('layananJasaDigital', 'optimasiSeoWebsite');
  const optimasiSeoWebsiteDariSupabase = Object.keys(jdRemote).length > 0;
  const optimasiSeoWebsite: OptimasiSeoWebsite = {
    ...gabungLayanan(jdRemote, optimasiSeoWebsiteCadangan),
    terpisahLabel: teksIsi(jdRemote.terpisahLabel) || optimasiSeoWebsiteCadangan.terpisahLabel,
    terpisahTitle: teksIsi(jdRemote.terpisahTitle) || optimasiSeoWebsiteCadangan.terpisahTitle,
    terpisahDesc: teksIsi(jdRemote.terpisahDesc) || optimasiSeoWebsiteCadangan.terpisahDesc,
    terpisahItems: daftarTeks(jdRemote.terpisahItems).length ? daftarTeks(jdRemote.terpisahItems) : optimasiSeoWebsiteCadangan.terpisahItems,
    terpisahButton: labelChatGue(jdRemote.terpisahButton) || optimasiSeoWebsiteCadangan.terpisahButton,
    terpisahWaMessage: teksIsi(jdRemote.terpisahWaMessage) || optimasiSeoWebsiteCadangan.terpisahWaMessage,
  };

  /** Artikel/Wawasan dari site_content.artikel (Control). Belum ada
   *  key-nya: daftar kosong jujur (tanpa artikel cadangan karangan),
   *  editorial halaman memakai cadangan src/data/artikel.ts.
   *  Bentuk diterima: array langsung atau objek { items|articles|list,
   *  ...editorial }. Artikel draft (status draft / published false)
   *  tidak ditayangkan. */
  /**
   * Blok v1 ternormalisasi (skema kanonik di data/artikel.ts).
   * Format lama dikonversi ke blok yang sama dengan urutan tampil
   * persis seperti render lama: heading, lalu paragraf-paragrafnya,
   * lalu daftarnya — artikel lama tampil identik.
   */
  const artikelBuild = normalisasiArtikel(remote.artikel);
  const artikelDariSupabase = artikelBuild.artikelDariSupabase;
  const artikelEditorial = artikelBuild.artikelEditorial;
  const artikel = artikelBuild.artikel;
  const getArtikel = (slug: string) => artikel.find((a) => a.slug === slug);
  return {
    blueprintTayang, logoUrl, logoVarian, heroPhoto, ownerPhoto, rekrutmenPhoto, katalogProduk,
    projects, getProject, projectsForCity, site, hardware, portal,
    problems, solutions, cities, services, about, testimonials, testimonialsDariSupabase,
    cityInfo, visiMisiDariSupabase, visiMisi, rekrutmenDariSupabase,
    rekrutmen, lowongan, getLowongan, companyProfileDariSupabase, companyProfile,
    tokoOnlineDariSupabase, tokoOnline,
    sistemKasirDariSupabase, sistemKasir,
    sistemBookingDariSupabase, sistemBooking,
    optimasiSeoWebsiteDariSupabase, optimasiSeoWebsite,
    artikelDariSupabase, artikelEditorial, artikel, getArtikel,
  };
}

const dataMentahAwal = await ambilSemua();
/** Data mentah terakhir per bagian; refresh grup mengganti
 *  hanya bagiannya, sisanya dipertahankan apa adanya. */
let dataMentah: DataMentah = dataMentahAwal;
const kontenAwal = bangunKonten(dataMentahAwal);
console.log(`[company] konten awal dimuat (snapshot cold-start/build)`);

// Live bindings: middleware menyegarkan sebelum render ISR,
// halaman/komponen membaca nilai terbaru tanpa ubah import.
export let blueprintTayang = kontenAwal.blueprintTayang;
export let logoUrl = kontenAwal.logoUrl;
export let logoVarian = kontenAwal.logoVarian;
export let heroPhoto = kontenAwal.heroPhoto;
export let ownerPhoto = kontenAwal.ownerPhoto;
export let rekrutmenPhoto = kontenAwal.rekrutmenPhoto;
export let katalogProduk = kontenAwal.katalogProduk;
export let projects = kontenAwal.projects;
export let getProject = kontenAwal.getProject;
export let projectsForCity = kontenAwal.projectsForCity;
export let site = kontenAwal.site;
export let hardware = kontenAwal.hardware;
export const hwCategoryLabel = LOCAL.hwCategoryLabel;
export let portal = kontenAwal.portal;
export let problems = kontenAwal.problems;
export let solutions = kontenAwal.solutions;
export let cities = kontenAwal.cities;
export let services = kontenAwal.services;
export let about = kontenAwal.about;
export let testimonials = kontenAwal.testimonials;
export let testimonialsDariSupabase = kontenAwal.testimonialsDariSupabase;
export let cityInfo = kontenAwal.cityInfo;
export const formatRupiah = LOCAL.formatRupiah;
export const categoryLabel = LOCAL.categoryLabel;
export const CITY_ALIASES = LOCAL.CITY_ALIASES;
export let visiMisiDariSupabase = kontenAwal.visiMisiDariSupabase;
export let visiMisi = kontenAwal.visiMisi;
export let rekrutmenDariSupabase = kontenAwal.rekrutmenDariSupabase;
export let rekrutmen = kontenAwal.rekrutmen;
export let lowongan = kontenAwal.lowongan;
export let getLowongan = kontenAwal.getLowongan;
export let companyProfileDariSupabase = kontenAwal.companyProfileDariSupabase;
export let companyProfile = kontenAwal.companyProfile;
export let tokoOnlineDariSupabase = kontenAwal.tokoOnlineDariSupabase;
export let tokoOnline = kontenAwal.tokoOnline;
export let sistemKasirDariSupabase = kontenAwal.sistemKasirDariSupabase;
export let sistemKasir = kontenAwal.sistemKasir;
export let sistemBookingDariSupabase = kontenAwal.sistemBookingDariSupabase;
export let sistemBooking = kontenAwal.sistemBooking;
export let optimasiSeoWebsiteDariSupabase = kontenAwal.optimasiSeoWebsiteDariSupabase;
export let optimasiSeoWebsite = kontenAwal.optimasiSeoWebsite;
export let artikelDariSupabase = kontenAwal.artikelDariSupabase;
export let artikelEditorial = kontenAwal.artikelEditorial;
export let artikel = kontenAwal.artikel;
export let getArtikel = kontenAwal.getArtikel;

const segarPerGrup = new Map<GrupKonten, number>();
let antreSegar: Promise<boolean> = Promise.resolve(false);

/**
 * Segarkan hanya grup yang dibutuhkan pathname ini dari
 * Supabase. Dipanggil middleware sebelum render halaman
 * dinamis/ISR. TTL in-memory 120 detik per grup (27 Des 2026,
 * dari 10 detik): CDN ISR 300 detik yang mengatur jendela
 * publik, jadi TTL lebih pendek dari ISR memastikan regenerasi
 * sesudah jendela ISR membaca data berumur maks ±120 detik
 * (bukan 300+300), sementara tarikan Supabase turun 12x.
 * Grup yang gagal
 * dibaca mempertahankan data terakhirnya (halaman tidak
 * kosong karena satu fetch gagal) dan dicoba lagi request
 * berikutnya. Refresh diantre supaya dua halaman beda grup
 * yang regenerasi bersamaan tidak saling menimpa data mentah.
 */
export function segarkanKonten(pathname = '/', maxUmurMs = 120_000): Promise<boolean> {
  const jalan = async (): Promise<boolean> => {
    const grupDibutuhkan: GrupKonten[] = ['umum', ...grupHalaman(pathname)];
    const grupBasi = grupDibutuhkan.filter(
      (g) => Date.now() - (segarPerGrup.get(g) ?? 0) >= maxUmurMs,
    );
    if (!grupBasi.length) return false;
    try {
      const hasil = await Promise.all(
        grupBasi.map(async (g) => [g, await ambilGrup(g)] as const),
      );
      const berhasil = hasil.filter(([, h]) => h !== null);
      if (!berhasil.length) {
        console.warn('[company] segarkan konten gagal — data terakhir dipertahankan');
        return false;
      }
      // Gabung ke salinan data mentah: baris site_content diganti
      // per key grupnya saja, key lain tetap nilai terakhir.
      const [rowsLama, productLama, settingLama, blueprintLama, lowonganLama] = dataMentah;
      let rows = Array.isArray(rowsLama) ? [...rowsLama] : [];
      let productRows = productLama;
      let settingRows = settingLama;
      let blueprintRows = blueprintLama;
      let lowonganRows = lowonganLama;
      for (const [grup, h] of berhasil) {
        if (h!.rows) {
          const keys = new Set(KEY_GRUP[grup]);
          rows = [...rows.filter((r: any) => !keys.has(r.key)), ...h!.rows];
        }
        if (h!.productRows) productRows = h!.productRows;
        if (h!.settingRows) settingRows = h!.settingRows;
        if (h!.blueprintRows) blueprintRows = h!.blueprintRows;
        if ('lowonganRows' in h!) lowonganRows = h!.lowonganRows;
      }
      const dataBaru: DataMentah = [rows, productRows, settingRows, blueprintRows, lowonganRows];
      // Validasi struktural di bangunKonten: data rusak = lempar,
      // data terakhir utuh dipertahankan (catch di bawah).
      const k = bangunKonten(dataBaru);
      dataMentah = dataBaru;
      blueprintTayang = k.blueprintTayang;
      logoUrl = k.logoUrl;
      logoVarian = k.logoVarian;
      heroPhoto = k.heroPhoto;
      ownerPhoto = k.ownerPhoto;
      rekrutmenPhoto = k.rekrutmenPhoto;
      katalogProduk = k.katalogProduk;
      projects = k.projects;
      getProject = k.getProject;
      projectsForCity = k.projectsForCity;
      site = k.site;
      hardware = k.hardware;
      portal = k.portal;
      problems = k.problems;
      solutions = k.solutions;
      cities = k.cities;
      services = k.services;
      about = k.about;
      testimonials = k.testimonials;
      testimonialsDariSupabase = k.testimonialsDariSupabase;
      cityInfo = k.cityInfo;
      visiMisiDariSupabase = k.visiMisiDariSupabase;
      visiMisi = k.visiMisi;
      rekrutmenDariSupabase = k.rekrutmenDariSupabase;
      rekrutmen = k.rekrutmen;
      lowongan = k.lowongan;
      getLowongan = k.getLowongan;
      companyProfileDariSupabase = k.companyProfileDariSupabase;
      companyProfile = k.companyProfile;
      tokoOnlineDariSupabase = k.tokoOnlineDariSupabase;
      tokoOnline = k.tokoOnline;
      sistemKasirDariSupabase = k.sistemKasirDariSupabase;
      sistemKasir = k.sistemKasir;
      sistemBookingDariSupabase = k.sistemBookingDariSupabase;
      sistemBooking = k.sistemBooking;
      optimasiSeoWebsiteDariSupabase = k.optimasiSeoWebsiteDariSupabase;
      optimasiSeoWebsite = k.optimasiSeoWebsite;
      artikelDariSupabase = k.artikelDariSupabase;
      artikelEditorial = k.artikelEditorial;
      artikel = k.artikel;
      getArtikel = k.getArtikel;
      const sekarang = Date.now();
      for (const [grup] of berhasil) segarPerGrup.set(grup, sekarang);
      return true;
    } catch (e: any) {
      console.warn('[company] segarkan konten gagal —', e?.message || e);
      return false;
    }
  };
  antreSegar = antreSegar.then(jalan, jalan);
  return antreSegar;
}
