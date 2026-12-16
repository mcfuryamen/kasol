/**
 * layanan-webapp.ts — lapisan LOGIC sub-layanan Webapp.
 * Data editorial dari site_content.layananWebapp (data/layanan-webapp.ts
 * + portfolio.ts), bukti dari site_content.projects. Di sini hanya
 * pemilihan bukti + tautan; tidak ada markup/visual.
 */
import type { FotoProyek, Project } from '../data/local';

/** Alamat halaman contoh sub-layanan Webapp pertama. */
export const PATH_COMPANY_PROFILE = '/layanan/webapp/company-profile';

const KATA_BUKTI = ['company profile', 'website', 'web company', 'web profile'];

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
  const bar = document.querySelector<HTMLElement>('.lw-sticky');
  const hero = document.querySelector<HTMLElement>('.lw-hero');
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
