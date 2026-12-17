/**
 * layanan-webapp.ts — lapisan DATA sub-layanan Webapp.
 *
 * Sumber kebenaran: Supabase `site_content` key `layananWebapp`
 * (dikelola Control), dibaca + divalidasi di portfolio.ts. Isi di
 * bawah ini hanya cadangan editorial bila key itu belum ada /
 * bentuknya tidak valid — pola yang sama dengan visiMisi/rekrutmen.
 * Visual ada di pages/layanan/webapp/company-profile.astro;
 * pemilihan bukti portofolio + tautan WA di logic/layanan-webapp.ts.
 *
 * Bentuk yang diterima dari Supabase (semua field opsional, yang
 * kosong jatuh ke cadangan per field):
 * {
 *   companyProfile: {
 *     heroBadge, heroTitle (boleh <span class="hl">), heroSub,
 *     heroPrimary, heroSecondary, heroProof: [string], slotChip,
 *     panelLabel, panelTitle, panelItems: [string],
 *     bandingKicker, bandingTitle (boleh <span class="hl">), bandingSub,
 *     tanpaTitle, tanpaItems: [string], denganTitle, denganItems: [string],
 *     dapatKicker, dapatTitle (boleh <span class="hl">), dapatSub,
 *     dapat: [{ title, desc }],
 *     buktiKicker, buktiTitle (boleh <span class="hl">), buktiSub,
 *     caraKicker, caraTitle (boleh <span class="hl">), caraSub,
 *     cara: [{ title, desc }],
 *     kenapaKicker, kenapaTitle (boleh <span class="hl">),
 *     kenapa: [{ title, desc }],
 *     ctaTitle, ctaSub, ctaButton, ctaNote, waMessage
 *   }
 * }
 * Sub-layanan berikutnya (toko online, dashboard, dst.) menambah
 * field saudara di key yang sama, bukan key baru.
 */
export interface LayananItem {
  title: string;
  desc: string;
}
export interface CompanyProfile {
  heroBadge: string;
  heroTitle: string;
  heroSub: string;
  heroPrimary: string;
  heroSecondary: string;
  heroProof: string[];
  slotChip: string;
  panelLabel: string;
  panelTitle: string;
  panelItems: string[];
  bandingKicker: string;
  bandingTitle: string;
  bandingSub: string;
  tanpaTitle: string;
  tanpaItems: string[];
  denganTitle: string;
  denganItems: string[];
  dapatKicker: string;
  dapatTitle: string;
  dapatSub: string;
  dapat: LayananItem[];
  buktiKicker: string;
  buktiTitle: string;
  buktiSub: string;
  caraKicker: string;
  caraTitle: string;
  caraSub: string;
  cara: LayananItem[];
  kenapaKicker: string;
  kenapaTitle: string;
  kenapa: LayananItem[];
  ctaTitle: string;
  ctaSub: string;
  ctaButton: string;
  ctaNote: string;
  waMessage: string;
  /** Versi Inggris dari Supabase (field `en`); kosong = fallback ID. */
  en?: Partial<Omit<CompanyProfile, 'en'>>;
}

export const companyProfileCadangan: CompanyProfile = {
  heroBadge: 'Layanan Webapp',
  heroTitle: 'Company profile yang bikin usaha <span class="hl">kelihatan serius.</span>',
  heroSub:
    'Calon pelanggan ngecek usaha kamu dari HP. Kami bangun halaman profil yang cepat dibuka, jelas layanannya, dan langsung nyambung ke WhatsApp — dibangun founder langsung, tanpa makelar.',
  heroPrimary: 'Konsultasi WhatsApp',
  heroSecondary: 'Lihat Bukti',
  heroProof: ['Konsultasi gratis', 'Tanpa makelar', 'Dibalas founder langsung'],
  slotChip: 'Slot konsultasi terbatas — dikerjakan founder langsung',
  panelLabel: 'Yang langsung beres',
  panelTitle: 'Satu halaman, semua alasan buat percaya.',
  panelItems: [
    'Profil usaha, layanan, dan keunggulan dalam satu alamat',
    'Tombol WhatsApp dan peta lokasi siap diklik',
    'Judul dan deskripsi rapi buat hasil pencarian Google',
    'Ringan dan enak dibuka dari HP pelanggan',
  ],
  bandingKicker: 'Jangan Kalah Start',
  bandingTitle: 'Pesaingmu sudah online. <span class="hl">Pelangganmu ketemu siapa duluan?</span>',
  bandingSub:
    'Calon pelanggan hampir selalu ngecek usaha dari HP sebelum chat. Yang tampil duluan dan kelihatan serius, itu yang dihubungi — bukan selalu yang paling bagus.',
  tanpaTitle: 'Tanpa company profile',
  tanpaItems: [
    'Dicari di Google, yang muncul pesaing — bukan usahamu',
    'Pelanggan ragu: ini usaha beneran jalan atau tidak?',
    'Layanan dan harga harus dijelaskan ulang satu-satu di chat',
    'Kontak dan alamat susah ditemukan, pelanggan pindah ke sebelah',
  ],
  denganTitle: 'Dengan company profile Kasir Solo',
  denganItems: [
    'Satu alamat resmi yang siap ditemukan di Google',
    'Profil, layanan, dan bukti kerja tampil meyakinkan dari HP',
    'Pelanggan datang sudah paham, tinggal klik WhatsApp',
    'Peta lokasi sekali klik, tidak ada lagi tanya alamat berulang',
  ],
  dapatKicker: 'Yang Didapat',
  dapatTitle: 'Bukan brosur digital. <span class="hl">Mesin penangkap pelanggan.</span>',
  dapatSub: 'Isi halamannya disusun dari cara pelanggan memutuskan: ini usaha apa, bisa apa, buktinya mana, hubungi ke mana.',
  dapat: [
    {
      title: 'Profil usaha yang jelas',
      desc: 'Nama usaha, cerita singkat, dan keunggulan ditulis padat — pelanggan langsung paham kamu jual apa dan kenapa harus pilih kamu.',
    },
    {
      title: 'Layanan dan harga yang gampang dibaca',
      desc: 'Daftar layanan disusun rapi per kebutuhan pelanggan, bukan per struktur internal perusahaan.',
    },
    {
      title: 'Galeri dan portofolio',
      desc: 'Foto pekerjaan dan proyek yang sudah jalan ditampilkan sebagai bukti, bukan janji.',
    },
    {
      title: 'WhatsApp dan peta sekali klik',
      desc: 'Tombol chat dan alamat lokasi selalu dekat. Pelanggan yang sudah yakin tidak perlu nyari-nyari kontak.',
    },
    {
      title: 'Siap ditemukan di Google',
      desc: 'Judul halaman, deskripsi, dan struktur isi disiapkan buat kata kunci layanan dan kotamu, plus sitemap buat mesin pencari.',
    },
    {
      title: 'Bisa tumbuh jadi webapp',
      desc: 'Mulai dari company profile, nanti bisa dilanjut ke katalog, toko online, atau dashboard operasional tanpa ganti alamat.',
    },
  ],
  buktiKicker: 'Bukti',
  buktiTitle: 'Sudah dikerjakan, <span class="hl">bukan contoh karangan.</span>',
  buktiSub: 'Company profile dan website usaha yang sudah kami kerjakan. Klik kartunya buat lihat detail proyeknya.',
  caraKicker: 'Cara Kerja',
  caraTitle: 'Empat langkah, <span class="hl">tanpa ribet.</span>',
  caraSub: 'Kamu cukup ceritakan usahamu. Urusan teknis biar kami yang bereskan.',
  cara: [
    {
      title: 'Konsultasi',
      desc: 'Ceritakan usaha, layanan, dan pelanggan yang mau kamu sasar lewat WhatsApp. Gratis, tanpa kewajiban.',
    },
    {
      title: 'Rancang',
      desc: 'Kami susun isi dan tampilan halamannya. Kamu cek dan koreksi sampai pas, sebelum dibangun.',
    },
    {
      title: 'Bangun dan uji',
      desc: 'Halaman dibangun, diuji di HP dan desktop, tombol WhatsApp dan petanya dipastikan jalan.',
    },
    {
      title: 'Tayang dan dampingi',
      desc: 'Halaman tayang di alamatmu sendiri. Sesudahnya tetap bisa tanya dan minta penyesuaian ke founder.',
    },
  ],
  kenapaKicker: 'Kenapa di Sini',
  kenapaTitle: 'Dibangun founder, <span class="hl">bukan dilempar ke orang lain.</span>',
  kenapa: [
    {
      title: 'Ngobrol langsung sama yang bangun',
      desc: 'Yang kamu chat adalah founder yang mengerjakan halamannya. Tidak ada makelar, tidak ada pesan berantai.',
    },
    {
      title: 'Paham usaha, bukan cuma paham web',
      desc: 'Kami bangun aplikasi kasir dan sistem operasional buat UMKM tiap hari. Isi halamanmu disusun dari sudut pandang pelanggan usaha.',
    },
    {
      title: 'Alamat dan isi milikmu',
      desc: 'Domain dan konten halaman atas nama usahamu. Nanti mau dikembangkan atau dipindah, itu hakmu.',
    },
  ],
  ctaTitle: 'Ceritakan usahamu, kami bantu susun halamannya.',
  ctaSub: 'Konsultasi gratis langsung dengan founder. Harga dibahas sesudah kebutuhanmu jelas — tiap usaha beda isinya.',
  ctaButton: 'Chat Founder',
  ctaNote:
    'Slot konsultasi tiap pekan terbatas karena yang mengerjakan founder langsung. Setiap hari tanpa halaman profil, calon pelanggan yang mencari di Google ketemu pesaing duluan.',
  waMessage: 'Halo founder, saya mau konsultasi pembuatan company profile buat usaha saya.',
};
