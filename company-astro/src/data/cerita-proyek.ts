/**
 * cerita-proyek.ts — cadangan editorial narasi detail proyek
 * (Tantangan / Yang Dikerjakan / Hasil) per slug.
 *
 * Data utama tetap site_content.projects di Supabase: bila proyek
 * di Control sudah punya field `cerita` (atau `story`), field itu
 * yang menang dan cadangan di sini tidak dipakai. Cadangan hanya
 * untuk proyek yang narasinya sudah diverifikasi dari sumber live
 * tetapi field ceritanya belum diisi di Control — pola yang sama
 * dengan cadangan EN artikel (data/artikel-en.ts).
 *
 * Dinara Skincare: fakta dicek langsung dari website live
 * https://www.dinaraskincare.my.id pada 24 Des 2026 — katalog
 * layanan/paket/produk, tim profesional, FAQ, rating Google 4,9
 * dari 19 ulasan, jam praktik Senin–Sabtu 09.00–17.00 WIB,
 * konsultasi WhatsApp. Nilai proyek Rp65.000.000 dan 6 capture
 * halaman publik dari site_content.projects. Tidak ada klaim
 * kunjungan/penjualan karena belum ada data hasil dari klien.
 */
import type { CeritaProyek, SpekProyek } from './local';

export interface CeritaCadangan {
  cerita: CeritaProyek;
  en: CeritaProyek;
  /** Cadangan seksi spek detail; field `spek` di Control menang. */
  spek?: SpekProyek[];
  enSpek?: SpekProyek[];
}

export const ceritaProyekCadangan: Record<string, CeritaCadangan> = {
  'dinara-skincare-sukoharjo': {
    cerita: {
      tantangan:
        'Calon pasien Klinik Pratama Dinara di Gentan, Baki, Sukoharjo butuh satu alamat resmi untuk memeriksa pilihan perawatan sebelum bertanya. Layanan, paket, produk, tim profesional, jam praktik, dan ulasan pasien harus terlihat rapi di satu tempat — bukan tercecer dan harus ditanyakan satu-satu lewat chat.',
      dikerjakan:
        'Website live di dinaraskincare.my.id: katalog layanan perawatan, paket perawatan, dan produk skincare, halaman tim profesional dan profil klinik, FAQ, rating Google 4,9 dari 19 ulasan, jam praktik Senin–Sabtu 09.00–17.00 WIB, dan jalur konsultasi WhatsApp. Galeri bawah ini menampilkan lima halaman publiknya — beranda, produk, paket, reservasi, dan tim — plus capture dashboard Ringkasan Owner dengan data contoh dan dua bukti skor PageSpeed resmi.',
      hasil:
        'Klinik sekarang punya etalase digital resmi senilai proyek Rp65.000.000 yang bisa dibuka calon pasien kapan saja: pilihan perawatan dan produk terlihat dulu, lalu konsultasi lanjut lewat WhatsApp pada jam praktik. Angka kunjungan atau penjualan tidak diklaim di halaman ini karena belum ada data hasil yang diterbitkan klien — yang bisa diperiksa langsung adalah website live-nya lewat tombol di atas.',
    },
    en: {
      tantangan:
        'Prospective patients of Klinik Pratama Dinara in Gentan, Baki, Sukoharjo need one official address to review treatment options before asking. Services, packages, products, the professional team, practice hours, and patient reviews should be visible in one place — not scattered and asked about one by one over chat.',
      dikerjakan:
        'A live website at dinaraskincare.my.id: treatment, package, and skincare product catalogues, professional team and clinic profile pages, FAQ, a Google rating of 4.9 from 19 reviews, Mon–Sat 09:00–17:00 WIB practice hours, and a WhatsApp consultation path. The gallery below shows five of its public pages — home, products, packages, reservation, and team — plus a capture of the Owner Summary dashboard with sample data and two official PageSpeed score proofs.',
      hasil:
        'The clinic now has an official digital storefront from this Rp65,000,000 project that prospective patients can open anytime: treatment and product options first, then consultation over WhatsApp during practice hours. No traffic or sales figures are claimed here because the client has not published outcome data — what can be checked directly is the live website via the button above.',
    },
    // Seksi spek detail (template web/webapp) — dikembalikan
    // 24 Des 2026 atas protes Amin speknya hilang dari halaman.
    spek: [
      {
        grup: 'Teknologi',
        item: [
          'Astro — website & webapp cepat, PageSpeed resmi 100',
          'Supabase — database & autentikasi',
          'Cloudinary — foto produk, paket & tim teroptimasi',
          'Vercel — hosting & deploy',
          'RajaOngkir — cek ongkir pengiriman produk',
        ],
      },
      {
        grup: 'Sistem Klinik',
        item: [
          'Dashboard admin multi-role',
          'POS kasir',
          'Reservasi perawatan',
          'Sistem reseller',
          'Katalog layanan, paket & produk + checkout WhatsApp',
        ],
      },
      {
        grup: 'SEO, Legal & Mobile',
        item: [
          'SEO teknis, sitemap & data terstruktur',
          'Halaman legal & kebijakan',
          'Tampilan mobile responsif',
          'Rating Google 4,9 dari 19 ulasan di beranda',
        ],
      },
    ],
    enSpek: [
      {
        grup: 'Technology',
        item: [
          'Astro — fast website & webapp, official PageSpeed 100',
          'Supabase — database & authentication',
          'Cloudinary — optimised product, package & team photos',
          'Vercel — hosting & deployment',
          'RajaOngkir — product shipping cost check',
        ],
      },
      {
        grup: 'Clinic System',
        item: [
          'Multi-role admin dashboard',
          'POS cashier',
          'Treatment reservations',
          'Reseller system',
          'Services, packages & product catalogue + WhatsApp checkout',
        ],
      },
      {
        grup: 'SEO, Legal & Mobile',
        item: [
          'Technical SEO, sitemap & structured data',
          'Legal & policy pages',
          'Responsive mobile layout',
          'Google rating 4.9 from 19 reviews on the homepage',
        ],
      },
    ],
  },
};
