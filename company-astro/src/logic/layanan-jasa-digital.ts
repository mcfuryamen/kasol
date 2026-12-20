/**
 * layanan-jasa-digital.ts — lapisan LOGIC sub-layanan Jasa Digital.
 * Data editorial dari site_content.layananJasaDigital
 * (data/layanan-jasa-digital.ts + portfolio.ts), bukti dari
 * site_content.projects. Di sini hanya alamat halaman + pemilihan
 * bukti; tidak ada markup/visual. Tautan konsultasi dan CTA
 * nempel memakai ulang logic/layanan-webapp.ts.
 */
import type { Project } from '../data/local';

/** Alamat halaman sub-layanan Jasa Digital pertama. */
export const PATH_OPTIMASI_SEO = '/layanan/jasa-digital/optimasi-seo-website';
export const PATH_GOOGLE_BISNIS = '/layanan/jasa-digital/google-bisnis';

const KATA_BUKTI = ['seo', 'google', 'company profile', 'website', 'web company', 'web profile'];

/**
 * Bukti portofolio halaman Optimasi SEO Website: proyek digital
 * yang judul/tag/deskripsinya menyebut SEO / Google / website dulu,
 * dilengkapi proyek digital lain sampai `maks`. Kosong jujur bila
 * database belum punya proyek digital.
 */
export function buktiSeoWebsite(projects: Project[], maks = 6): Project[] {
  const digital = projects.filter((p) => p.category === 'DIGITAL');
  const relevan = digital.filter((p) => {
    const teks = `${p.title} ${p.tag} ${p.desc}`.toLowerCase();
    return KATA_BUKTI.some((kata) => teks.includes(kata));
  });
  const sisa = digital.filter((p) => !relevan.includes(p));
  return [...relevan, ...sisa].slice(0, maks);
}
