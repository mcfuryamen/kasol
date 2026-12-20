/**
 * layanan-webapp.ts — lapisan LOGIC sub-layanan Webapp.
 * Data editorial dari site_content.layananWebapp (data/layanan-webapp.ts
 * + portfolio.ts), bukti dari site_content.projects. Di sini hanya
 * pemilihan bukti + tautan; tidak ada markup/visual.
 */
import type { FotoProyek, Project } from '../data/local';

/** Alamat halaman contoh sub-layanan Webapp pertama. */
export const PATH_COMPANY_PROFILE = '/layanan/webapp/company-profile';
export const PATH_TOKO_ONLINE = '/layanan/webapp/toko-online';
export const PATH_SISTEM_KASIR = '/layanan/webapp/sistem-kasir';
export const PATH_SISTEM_BOOKING = '/layanan/webapp/sistem-booking';
export const PATH_OPTIMASI_SEO_PAKET = '/layanan/jasa-digital/optimasi-seo-website';
export const PATH_GOOGLE_BISNIS_PAKET = '/layanan/jasa-digital/google-bisnis';

/**
 * Alamat halaman satu kategori paketan jasa. Kategori yang sudah
 * punya halaman kaya sendiri menunjuk ke sana; sisanya halaman
 * kategori /layanan/paketan-jasa/<slug>. Satu pemetaan supaya
 * menu, direktori, dan nav kategori lain tidak beda alamat.
 */
export function hrefKategoriPaket(slug: string): string {
  if (slug === 'company-profile') return PATH_COMPANY_PROFILE;
  if (slug === 'toko-online') return PATH_TOKO_ONLINE;
  if (slug === 'sistem-kasir') return PATH_SISTEM_KASIR;
  if (slug === 'sistem-booking') return PATH_SISTEM_BOOKING;
  if (slug === 'optimasi-seo') return PATH_OPTIMASI_SEO_PAKET;
  if (slug === 'google-bisnis') return PATH_GOOGLE_BISNIS_PAKET;
  return `/layanan/paketan-jasa/${slug}`;
}

const KATA_BUKTI = ['company profile', 'website', 'web company', 'web profile'];
const KATA_BUKTI_KASIR = ['kasir', 'pos', 'stok', 'dashboard', 'laundry', 'rosok', 'kaki5'];
const KATA_BUKTI_BOOKING = ['booking', 'reservasi', 'jadwal', 'klinik', 'salon', 'rental', 'kelas', 'studio', 'tpa'];
const KATA_BUKTI_TOKO = ['toko online', 'katalog', 'ecommerce', 'e-commerce', 'online shop', 'toko'];

/**
 * Bukti portofolio halaman Company Profile: proyek digital yang
 * judul/tag/deskripsinya menyebut company profile / website dulu,
 * dilengkapi proyek digital lain sampai `maks`. Kosong jujur bila
 * database belum punya proyek digital.
 */
export function buktiCompanyProfile(projects: Project[], maks = 4): Project[] {
  const digital = projects.filter((p) => p.category === 'DIGITAL');
  const relevan = digital.filter((p) => {
    const teks = `${p.title} ${p.tag} ${p.desc}`.toLowerCase();
    return KATA_BUKTI.some((kata) => teks.includes(kata));
  });
  const sisa = digital.filter((p) => !relevan.includes(p));
  return [...relevan, ...sisa].slice(0, maks);
}

/**
 * Galeri capture halaman Company Profile: semua foto galeri proyek
 * bukti (site_content.projects gallery/image dari database),
 * didedupe per URL besar, dibatasi `maks`. Kosong jujur bila proyek
 * bukti belum punya foto.
 */
export function galeriCapture(bukti: Project[], maks = 8): FotoProyek[] {
  const foto: FotoProyek[] = [];
  const terlihat = new Set<string>();
  for (const proyek of bukti) {
    for (const item of proyek.gallery ?? []) {
      if (!item.besar || terlihat.has(item.besar)) continue;
      terlihat.add(item.besar);
      foto.push(item);
      if (foto.length >= maks) return foto;
    }
  }
  return foto;
}

/** Tautan konsultasi WhatsApp dengan pesan terisi. */
export function tautanKonsultasi(whatsapp: string, pesan: string): string {
  return `https://wa.me/${whatsapp}?text=${encodeURIComponent(pesan)}`;
}

/**
 * CTA nempel HP halaman Company Profile: muncul sesudah hero
 * terlewat, sembunyi lagi saat banner CTA akhir / footer terlihat
 * supaya tidak menutupi isi. Visualnya di halaman (kelas
 * .lw-sticky + .tampil); di sini hanya kapan tampilnya.
 */
export function pasangCtaNempel(): void {
  const bar = document.querySelector<HTMLElement>('.lw-sticky, .to-sticky, .sk-sticky, .bk-sticky, .ky-sticky');
  const hero = document.querySelector<HTMLElement>('.lw-hero, .to-hero, .sk-hero, .bk-hero, .ky-hero');
  if (!bar || !hero || !('IntersectionObserver' in window)) return;
  let lewatHero = false;
  let diAkhir = false;
  const segarkan = () => bar.classList.toggle('tampil', lewatHero && !diAkhir);
  new IntersectionObserver(
    (entries) => {
      for (const e of entries) lewatHero = !e.isIntersecting && e.boundingClientRect.top < 0;
      segarkan();
    },
    { threshold: 0 },
  ).observe(hero);
  const akhir = document.querySelectorAll<HTMLElement>('.lw-cta, .site-footer');
  if (akhir.length) {
    const terlihat = new Set<Element>();
    new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) terlihat.add(e.target);
          else terlihat.delete(e.target);
        }
        diAkhir = terlihat.size > 0;
        segarkan();
      },
      { threshold: 0.15 },
    ).observe(akhir[0] as HTMLElement);
    akhir.forEach((el, i) => {
      if (i > 0) {
        new IntersectionObserver(
          (entries) => {
            for (const e of entries) {
              if (e.isIntersecting) terlihat.add(e.target);
              else terlihat.delete(e.target);
            }
            diAkhir = terlihat.size > 0;
            segarkan();
          },
          { threshold: 0.15 },
        ).observe(el);
      }
    });
  }
}

/** Bukti portofolio halaman Toko Online: proyek digital yang
 *  menyebut toko/katalog dulu, dilengkapi digital lain. */
export function buktiTokoOnline(projects: Project[], maks = 4): Project[] {
  const digital = projects.filter((p) => p.category === 'DIGITAL');
  const relevan = digital.filter((p) => {
    const teks = `${p.title} ${p.tag} ${p.desc}`.toLowerCase();
    return KATA_BUKTI_TOKO.some((kata) => teks.includes(kata));
  });
  const sisa = digital.filter((p) => !relevan.includes(p));
  return [...relevan, ...sisa].slice(0, maks);
}

/** Bukti portofolio halaman Sistem Kasir: proyek digital yang
 *  menyebut kasir/stok/dashboard dulu, dilengkapi digital lain. */
export function buktiSistemKasir(projects: Project[], maks = 4): Project[] {
  const digital = projects.filter((p) => p.category === 'DIGITAL');
  const relevan = digital.filter((p) => {
    const teks = `${p.title} ${p.tag} ${p.desc}`.toLowerCase();
    return KATA_BUKTI_KASIR.some((kata) => teks.includes(kata));
  });
  const sisa = digital.filter((p) => !relevan.includes(p));
  return [...relevan, ...sisa].slice(0, maks);
}

/** Bukti portofolio halaman Sistem Booking: proyek digital yang
 *  menyebut booking/jadwal dulu, dilengkapi digital lain. */
export function buktiSistemBooking(projects: Project[], maks = 4): Project[] {
  const digital = projects.filter((p) => p.category === 'DIGITAL');
  const relevan = digital.filter((p) => {
    const teks = `${p.title} ${p.tag} ${p.desc}`.toLowerCase();
    return KATA_BUKTI_BOOKING.some((kata) => teks.includes(kata));
  });
  const sisa = digital.filter((p) => !relevan.includes(p));
  return [...relevan, ...sisa].slice(0, maks);
}

const KATA_BUKTI_BUG = ['website', 'web company', 'company profile', 'sistem', 'dashboard'];
const KATA_BUKTI_KATALOG_WA = ['e-commerce', 'ecommerce', 'toko online', 'katalog', 'online shop'];

/** Bukti portofolio halaman Perbaikan Bug: proyek digital
 *  website/sistem dulu (founder yang sama yang membangunnya),
 *  dilengkapi digital lain. Bukan klaim proyek itu perbaikan bug. */
export function buktiPerbaikanBug(projects: Project[], maks = 4): Project[] {
  const digital = projects.filter((p) => p.category === 'DIGITAL');
  const relevan = digital.filter((p) => {
    const teks = `${p.title} ${p.tag} ${p.desc}`.toLowerCase();
    return KATA_BUKTI_BUG.some((kata) => teks.includes(kata));
  });
  const sisa = digital.filter((p) => !relevan.includes(p));
  return [...relevan, ...sisa].slice(0, maks);
}

/** Bukti portofolio halaman Katalog + Order WhatsApp: proyek
 *  digital e-commerce/katalog dulu, dilengkapi digital lain. */
export function buktiKatalogWhatsapp(projects: Project[], maks = 4): Project[] {
  const digital = projects.filter((p) => p.category === 'DIGITAL');
  const relevan = digital.filter((p) => {
    const teks = `${p.title} ${p.tag} ${p.desc}`.toLowerCase();
    return KATA_BUKTI_KATALOG_WA.some((kata) => teks.includes(kata));
  });
  const sisa = digital.filter((p) => !relevan.includes(p));
  return [...relevan, ...sisa].slice(0, maks);
}
