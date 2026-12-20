/**
 * layanan-jasa-digital.ts — lapisan DATA sub-layanan Jasa Digital.
 *
 * Sumber kebenaran: Supabase `site_content` key `layananJasaDigital`
 * (dikelola Control), dibaca + divalidasi di portfolio.ts. Isi di
 * bawah ini hanya cadangan editorial bila key itu belum ada /
 * bentuknya tidak valid — pola yang sama dengan layananWebapp.
 * Visual: components/HalamanLayanan.astro (pola Company Profile);
 * pemilihan bukti + alamat halaman: logic/layanan-jasa-digital.ts.
 *
 * Bentuk yang diterima dari Supabase (semua field opsional, yang
 * kosong jatuh ke cadangan per field):
 * {
 *   optimasiSeoWebsite: {
 *     ...field yang sama dengan layananWebapp.companyProfile
 *     (heroBadge, heroTitle, heroSub, heroPrimary, heroSecondary,
 *     heroProof, slotChip, panelLabel, panelTitle, panelItems,
 *     bandingKicker/Title/Sub, tanpaTitle/Items, denganTitle/Items,
 *     dapatKicker/Title/Sub, dapat, buktiKicker/Title/Sub,
 *     caraKicker/Title/Sub, cara, kenapaKicker/Title, kenapa,
 *     ctaTitle, ctaSub, ctaButton, ctaNote, waMessage),
 *     terpisahLabel, terpisahTitle, terpisahDesc,
 *     terpisahItems: [string], terpisahButton, terpisahWaMessage
 *   }
 * }
 * Google Bisnis (Google Business Profile) DIJUAL TERPISAH dari
 * optimasi SEO website — field terpisah* yang menyebutnya di
 * halaman. Sub-layanan berikutnya (Google Bisnis, foto produk,
 * dst.) menambah field saudara di key yang sama, bukan key baru.
 */
import type { CompanyProfile } from './layanan-webapp';

export interface OptimasiSeoWebsite extends CompanyProfile {
  /** Panel "dijual terpisah" Google Bisnis di tengah halaman. */
  terpisahLabel: string;
  terpisahTitle: string;
  terpisahDesc: string;
  terpisahItems: string[];
  terpisahButton: string;
  terpisahWaMessage: string;
}

export const optimasiSeoWebsiteCadangan: OptimasiSeoWebsite = {
  heroBadge: 'Jasa Digital',
  heroTitle: 'Website kamu dicari di Google. <span class="hl">Yang muncul jangan pesaing.</span>',
  heroSub:
    'Pelanggan nyari jasa dan produk dari HP, lalu klik yang tampil duluan. Kami rapikan website kamu — judul, isi, struktur, kecepatan — supaya Google paham usahamu dan pelanggan gampang menemukan kamu.',
  heroPrimary: 'Ngobrol sama Gue',
  heroSecondary: 'Lihat Bukti',
  heroProof: ['Audit dulu, baru eksekusi', 'Tanpa janji manis peringkat', 'Dibalas founder langsung'],
  slotChip: 'Slot audit terbatas — dikerjakan founder langsung',
  panelLabel: 'Yang langsung beres',
  panelTitle: 'Website yang gampang ditemukan, gampang diklik.',
  panelItems: [
    'Judul dan deskripsi halaman sesuai kata kunci pelanggan',
    'Struktur isi rapi, Google gampang membaca',
    'Halaman ringan dan enak dibuka dari HP',
    'Tautan internal dan sitemap beres',
  ],
  bandingKicker: 'Jangan Kalah Start',
  bandingTitle: 'Pesaingmu sudah muncul di Google. <span class="hl">Pelangganmu klik siapa duluan?</span>',
  bandingSub:
    'Orang nyari jasa dari HP, lihat hasil teratas, lalu chat yang paling meyakinkan. Website bagus tapi tidak ketemu sama saja toko bagus di gang sepi — yang lewat tidak tahu kamu ada.',
  tanpaTitle: 'Website tanpa optimasi SEO',
  tanpaItems: [
    'Dicari kata kunci layanan dan kota, yang muncul pesaing',
    'Judul halaman tidak nyambung sama yang dicari pelanggan',
    'Isi tipis, Google tidak paham usahamu jual apa',
    'Halaman berat di HP, pengunjung kabur sebelum sempat baca',
  ],
  denganTitle: 'Dengan optimasi SEO Kasir Solo',
  denganItems: [
    'Halaman disusun mengikuti kata kunci yang benar-benar dicari',
    'Judul dan deskripsi mengundang klik, bukan asal ada',
    'Struktur isi jelas: layanan, bukti kerja, kontak',
    'Ringan di HP, pengunjung betah sampai klik WhatsApp',
  ],
  dapatKicker: 'Yang Didapat',
  dapatTitle: 'Bukan sulap peringkat. <span class="hl">Fondasi yang benar.</span>',
  dapatSub:
    'SEO yang awet itu hasil website yang rapi dan relevan, bukan trik sesaat. Ini yang kami bereskan di website kamu.',
  dapat: [
    {
      title: 'Audit website dan kata kunci',
      desc: 'Kami cek kondisi website kamu sekarang dan kata kunci yang benar-benar dipakai pelanggan nyari layanan di kotamu.',
    },
    {
      title: 'Judul dan deskripsi yang mengundang klik',
      desc: 'Judul halaman dan deskripsi hasil pencarian ditulis ulang supaya relevan dan bikin orang mau klik punyamu, bukan sebelah.',
    },
    {
      title: 'Struktur halaman per layanan dan kota',
      desc: 'Tiap layanan dan area jangkauan punya halaman yang jelas, supaya Google tahu halaman mana yang ditampilkan buat pencarian apa.',
    },
    {
      title: 'Isi yang menjawab pertanyaan pembeli',
      desc: 'Isi halaman disusun dari pertanyaan yang biasa ditanyakan calon pelanggan sebelum chat — harga, cara kerja, bukti, kontak.',
    },
    {
      title: 'Kecepatan dan tampilan HP',
      desc: 'Halaman dibuat ringan dan enak dibuka dari HP, karena di situlah pelangganmu nyari dan memutuskan.',
    },
    {
      title: 'Sitemap dan tautan internal',
      desc: 'Peta situs dan tautan antarhalaman dirapikan supaya Google gampang menjelajahi dan mengindeks seluruh website kamu.',
    },
  ],
  terpisahLabel: 'Dijual Terpisah',
  terpisahTitle: 'Google Bisnis itu layanan sendiri.',
  terpisahDesc:
    'Optimasi SEO website fokus ke website kamu. Profil usaha yang tampil di Google Maps dan pencarian — jam buka, foto, ulasan, tombol telepon — itu layanan Google Bisnis (Google Business Profile), kami jual terpisah supaya kamu bisa ambil sesuai kebutuhan. Mau sekalian dibahas? Tinggal bilang saat konsultasi.',
  terpisahItems: [
    'Profil usaha tampil di Google Maps',
    'Jam buka, foto, dan kontak rapi',
    'Ulasan pelanggan terkelola',
    'Tombol telepon dan rute sekali klik',
  ],
  terpisahButton: 'Chat Gue',
  terpisahWaMessage: 'Halo founder, saya mau tanya layanan Google Bisnis buat usaha saya.',
  buktiKicker: 'Bukti',
  buktiTitle: 'Website usaha yang <span class="hl">sudah kami kerjakan.</span>',
  buktiSub:
    'Website dan company profile yang sudah jalan dan disiapkan buat ditemukan di Google. Klik kartunya buat lihat detail proyeknya.',
  caraKicker: 'Cara Kerja',
  caraTitle: 'Empat langkah, <span class="hl">tanpa ribet.</span>',
  caraSub: 'Kamu cukup kasih alamat website dan ceritakan pelanggan yang mau kamu sasar. Urusan teknis biar kami yang bereskan.',
  cara: [
    {
      title: 'Audit',
      desc: 'Website kamu dicek: judul, isi, struktur, kecepatan, dan kata kunci yang sekarang kamu menangi atau kalahkan.',
    },
    {
      title: 'Rancang kata kunci',
      desc: 'Kami susun daftar kata kunci layanan dan kota yang realistis dikejar, lalu petakan ke halaman yang tepat.',
    },
    {
      title: 'Optimasi',
      desc: 'Judul, deskripsi, isi, tautan internal, dan sitemap dirapikan. Kamu tetap bisa cek perubahan sebelum tayang.',
    },
    {
      title: 'Pantau dan sesuaikan',
      desc: 'Hasil pencarian dipantau berkala dan halamannya disesuaikan. SEO itu proses, bukan sekali jadi lalu ditinggal.',
    },
  ],
  kenapaKicker: 'Kenapa di Sini',
  kenapaTitle: 'Dikerjakan founder, <span class="hl">bukan dilempar ke orang lain.</span>',
  kenapa: [
    {
      title: 'Ngobrol langsung sama yang ngerjain',
      desc: 'Yang kamu chat adalah founder yang mengoptimasi website kamu. Tidak ada makelar, tidak ada laporan asal jadi.',
    },
    {
      title: 'Paham usaha, bukan cuma paham Google',
      desc: 'Kami bangun aplikasi kasir dan website buat UMKM tiap hari. Kata kunci dan isi halamanmu disusun dari cara pelanggan usaha memutuskan.',
    },
    {
      title: 'Jujur soal hasil',
      desc: 'Kami tidak janji peringkat satu semalam — siapa pun yang janji begitu patut dicurigai. Yang kami bereskan fondasinya, hasilnya dibangun bertahap.',
    },
  ],
  ctaTitle: 'Mau website kamu yang ketemu duluan?',
  ctaSub:
    'Konsultasi gratis langsung dengan founder. Ceritakan websitemu, kami cek apa yang bikin dia susah ditemukan. Harga paketnya jelas di atas, tinggal pilih yang cocok.',
  ctaButton: 'Ngobrol sama Gue',
  ctaNote:
    'Slot audit tiap pekan terbatas karena dikerjakan founder langsung. Setiap hari website kamu tidak ketemu, calon pelanggan yang nyari di Google klik pesaing duluan.',
  waMessage: 'Halo founder, saya mau konsultasi optimasi SEO website buat usaha saya.',
};
