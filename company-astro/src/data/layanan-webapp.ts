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
  heroPrimary: 'Ngobrol sama Gue',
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
  ctaButton: 'Ngobrol sama Gue',
  ctaNote:
    'Slot konsultasi tiap pekan terbatas karena yang mengerjakan founder langsung. Setiap hari tanpa halaman profil, calon pelanggan yang mencari di Google ketemu pesaing duluan.',
  waMessage: 'Halo founder, saya mau konsultasi pembuatan company profile buat usaha saya.',
};

/** Toko Online — saudara companyProfile di key layananWebapp yang
 *  sama (site_content.layananWebapp.tokoOnline, dikelola Control);
 *  ini cadangan editorial + Inggrisnya bila key belum diisi. */
export const tokoOnlineCadangan: CompanyProfile = {
  heroBadge: 'Layanan Webapp',
  heroTitle: 'Katalog rapi. <span class="hl">Order masuk rapi.</span>',
  heroSub:
    'Pelanggan pilih produk sendiri dari katalog, masuk keranjang, lalu order masuk WhatsApp kamu sudah berformat — atau sekalian checkout QRIS/transfer. Kamu tinggal proses.',
  heroPrimary: 'Ngobrol sama Gue',
  heroSecondary: 'Lihat Bukti',
  heroProof: ['Konsultasi gratis', 'Tanpa makelar', 'Dibalas founder langsung'],
  slotChip: 'Slot konsultasi terbatas — dikerjakan founder langsung',
  panelLabel: 'Yang langsung beres',
  panelTitle: 'Satu alamat toko, semua siap jualan.',
  panelItems: [
    'Katalog produk per kategori dengan halaman detail',
    'Keranjang dan order WhatsApp berformat rapi',
    'Halaman promo buat dorong penjualan',
    'Ringan dan enak dibuka dari HP pelanggan',
  ],
  bandingKicker: 'Jangan Kalah Start',
  bandingTitle: 'Pesaingmu sudah jualan online. <span class="hl">Pelangganmu checkout di mana?</span>',
  bandingSub:
    'Pelanggan membandingkan produk dari HP sebelum chat. Toko yang katalognya rapi dan ordernya gampang, itu yang kebagian pesanan — bukan selalu yang paling murah.',
  tanpaTitle: 'Tanpa toko online',
  tanpaItems: [
    'Harga dan stok ditanya ulang satu-satu di chat',
    'Foto produk tenggelam di galeri dan status WhatsApp',
    'Order masuk tidak berformat, rawan salah catat',
    'Pelanggan pindah ke toko yang checkout-nya lebih gampang',
  ],
  denganTitle: 'Dengan toko online Kasir Solo',
  denganItems: [
    'Katalog dan harga tampil rapi, pelanggan pilih sendiri',
    'Order masuk WhatsApp sudah berformat: produk, jumlah, alamat',
    'Bisa naik ke checkout QRIS/transfer tanpa ganti alamat',
    'Promo dan produk unggulan gampang ditonjolkan',
  ],
  dapatKicker: 'Yang Didapat',
  dapatTitle: 'Fitur mengikuti <span class="hl">tahap jualanmu.</span>',
  dapatSub: 'Mulai dari etalase dan order WhatsApp, naik ke checkout dan dashboard, sampai akun pelanggan dan laporan — tanpa ganti alamat toko.',
  dapat: [
    { title: 'Katalog per kategori', desc: 'Produk dikelompokkan rapi dengan foto, harga, dan halaman detail — pelanggan menemukan yang dicari tanpa scroll tanpa ujung.' },
    { title: 'Keranjang dan order WhatsApp', desc: 'Pelanggan kumpulkan belanjaan, sekali klik order masuk WhatsApp kamu sudah berformat rapi. Tidak ada lagi salah catat.' },
    { title: 'Checkout pembayaran online', desc: 'Di paket Standard ke atas: QRIS/transfer lewat payment gateway akunmu sendiri, uang langsung masuk ke rekeningmu.' },
    { title: 'Dashboard admin toko', desc: 'Kelola produk, stok sederhana, dan pesanan dari satu dashboard — tanpa utak-atik kode.' },
    { title: 'Halaman promo', desc: 'Diskon, bundling, dan produk unggulan punya panggung sendiri buat dibagikan ke pelanggan.' },
    { title: 'Bisa tumbuh bareng usahamu', desc: 'Mulai dari katalog WhatsApp, naik ke checkout, akun pelanggan, sampai laporan penjualan — satu alamat, tanpa pindah-pindah.' },
  ],
  buktiKicker: 'Bukti',
  buktiTitle: 'Sudah dikerjakan, <span class="hl">bukan contoh karangan.</span>',
  buktiSub: 'Website dan sistem usaha yang sudah kami kerjakan. Klik kartunya buat lihat detail proyeknya.',
  caraKicker: 'Cara Kerja',
  caraTitle: 'Empat langkah, <span class="hl">tanpa ribet.</span>',
  caraSub: 'Kamu siapkan data produknya, kami susun tokonya sampai order pertamamu masuk dengan rapi.',
  cara: [
    { title: 'Ceritakan produkmu', desc: 'Produk apa saja, kategorinya bagaimana, dan pelangganmu biasa order lewat mana. Gratis, tanpa kewajiban.' },
    { title: 'Susun katalog', desc: 'Kategori, foto, dan harga produk dirapikan jadi etalase. Kamu cek sebelum tokonya dibangun.' },
    { title: 'Uji order', desc: 'Keranjang sampai order WhatsApp/checkout diuji dari HP, persis seperti pelangganmu belanja.' },
    { title: 'Tayang, mulai jualan', desc: 'Toko tayang di alamatmu sendiri, siap dibagikan ke pelanggan. Sesudahnya tetap didampingi founder.' },
  ],
  kenapaKicker: 'Kenapa di Sini',
  kenapaTitle: 'Dibangun founder, <span class="hl">bukan dilempar ke orang lain.</span>',
  kenapa: [
    { title: 'Ngobrol langsung sama yang bangun', desc: 'Yang kamu chat adalah founder yang mengerjakan tokonya. Tidak ada makelar, tidak ada pesan berantai.' },
    { title: 'Paham jualan, bukan cuma paham web', desc: 'Kami bangun aplikasi kasir dan sistem operasional buat UMKM tiap hari. Alur tokomu disusun dari sudut pandang pembeli.' },
    { title: 'Toko dan data milikmu', desc: 'Domain, katalog, dan data pelanggan atas nama usahamu. Nanti mau dikembangkan atau dipindah, itu hakmu.' },
  ],
  ctaTitle: 'Ceritakan produkmu, kami bantu susun tokonya.',
  ctaSub: 'Konsultasi gratis langsung dengan founder. Harga paketnya jelas di atas — tinggal pilih yang pas buat tahap usahamu.',
  ctaButton: 'Ngobrol sama Gue',
  ctaNote:
    'Slot konsultasi tiap pekan terbatas karena yang mengerjakan founder langsung. Setiap hari tanpa toko online, calon pelanggan yang siap beli checkout di tempat lain.',
  waMessage: 'Halo founder, saya mau konsultasi pembuatan toko online buat usaha saya.',
  en: {
    heroBadge: 'Webapp Service',
    heroTitle: 'A tidy catalogue. <span class="hl">Tidy orders in.</span>',
    heroSub:
      'Customers pick products from the catalogue themselves, add them to the cart, and the order lands in your WhatsApp already formatted — or they check out with QRIS/transfer. You just fulfil it.',
    heroPrimary: 'Talk to Me',
    heroSecondary: 'See the Proof',
    heroProof: ['Free consultation', 'No middlemen', 'Answered by the founder'],
    slotChip: 'Limited consultation slots — handled directly by the founder',
    panelLabel: 'Sorted right away',
    panelTitle: 'One store address, ready to sell.',
    panelItems: [
      'Product catalogue by category with detail pages',
      'Cart and neatly formatted WhatsApp orders',
      'Promo page to push sales',
      'Light and pleasant on your customers’ phones',
    ],
    bandingKicker: 'Do Not Lose the Start',
    bandingTitle: 'Your competitors already sell online. <span class="hl">Where do your customers check out?</span>',
    bandingSub:
      'Customers compare products on their phones before chatting. The store with a tidy catalogue and easy ordering gets the order — not always the cheapest one.',
    dapatKicker: 'What You Get',
    dapatTitle: 'Features that follow <span class="hl">your selling stage.</span>',
    dapatSub: 'Start with a storefront and WhatsApp orders, grow to checkout and a dashboard, then customer accounts and reports — without changing your store address.',
    dapat: [
      { title: 'Catalogue by category', desc: 'Products grouped neatly with photos, prices, and detail pages — customers find what they need without endless scrolling.' },
      { title: 'Cart and WhatsApp orders', desc: 'Customers gather their items and one tap sends a neatly formatted order to your WhatsApp. No more mis-recorded orders.' },
      { title: 'Online payment checkout', desc: 'From the Standard package up: QRIS/transfer through your own payment gateway account, money straight into your account.' },
      { title: 'Store admin dashboard', desc: 'Manage products, simple stock, and orders from one dashboard — no touching code.' },
      { title: 'Promo page', desc: 'Discounts, bundles, and featured products get their own stage to share with customers.' },
      { title: 'Grows with your business', desc: 'Start with a WhatsApp catalogue, grow to checkout, customer accounts, and sales reports — one address, no moving around.' },
    ],
    buktiKicker: 'Proof',
    buktiTitle: 'Already built, <span class="hl">not made-up examples.</span>',
    buktiSub: 'Websites and business systems we have already built. Tap a card to see the project details.',
    caraKicker: 'How It Works',
    caraTitle: 'Four steps, <span class="hl">no hassle.</span>',
    caraSub: 'You prepare the product data, we arrange the store until your first order lands neatly.',
    cara: [
      { title: 'Tell us your products', desc: 'What you sell, how it is categorised, and how customers usually order. Free, no obligation.' },
      { title: 'Arrange the catalogue', desc: 'Categories, photos, and prices are tidied into a storefront. You review before the store is built.' },
      { title: 'Test an order', desc: 'Cart through WhatsApp order/checkout is tested from a phone, exactly how your customers shop.' },
      { title: 'Launch and sell', desc: 'Your store goes live at your own address, ready to share with customers. The founder keeps supporting you afterwards.' },
    ],
    ctaTitle: 'Tell us about your products, we will help arrange your store.',
    ctaSub: 'Free consultation directly with the founder. Package prices are clear above — just pick the one that fits your stage.',
    ctaButton: 'Talk to Me',
    ctaNote:
      'Weekly consultation slots are limited because the founder does the work directly. Every day without an online store, ready-to-buy customers check out elsewhere.',
  },
};

/** Sistem Kasir, Stok, dan Dashboard — saudara companyProfile di
 *  key layananWebapp yang sama (site_content.layananWebapp.
 *  sistemKasir, dikelola Control); cadangan editorial + Inggris. */
export const sistemKasirCadangan: CompanyProfile = {
  heroBadge: 'Layanan Webapp',
  heroTitle: 'Kasir jalan. Stok beres. <span class="hl">Owner tinggal lihat dashboard.</span>',
  heroSub:
    'Transaksi di kasir langsung tercatat, stok ikut berkurang sendiri, dan ringkasan penjualan tampil di dashboard pemilik. Tidak ada lagi rekap manual tengah malam.',
  heroPrimary: 'Ngobrol sama Gue',
  heroSecondary: 'Lihat Bukti',
  heroProof: ['Konsultasi gratis', 'Tanpa makelar', 'Dibalas founder langsung'],
  slotChip: 'Slot konsultasi terbatas — dikerjakan founder langsung',
  panelLabel: 'Yang langsung beres',
  panelTitle: 'Satu sistem, kasir sampai laporan.',
  panelItems: [
    'Kasir web 1 outlet dengan struk dan riwayat transaksi',
    'Stok dan mutasi tercatat tiap barang keluar-masuk',
    'Dashboard ringkasan penjualan buat pemilik',
    'Multi-akun dengan hak akses per peran',
  ],
  bandingKicker: 'Jangan Kalah Start',
  bandingTitle: 'Usaha sebelah sudah pakai sistem. <span class="hl">Kamu masih rekap di buku?</span>',
  bandingSub:
    'Selisih kas dan stok yang tidak ketahuan sumbernya itu biaya yang tidak kelihatan. Sistem mencatat tiap transaksi sejak awal, jadi yang bocor kelihatan.',
  tanpaTitle: 'Tanpa sistem kasir',
  tanpaItems: [
    'Rekap penjualan manual, rawan salah dan makan waktu',
    'Stok di catatan beda dengan stok di rak',
    'Selisih uang kas tidak ketahuan dari transaksi mana',
    'Owner harus datang ke outlet buat tahu penjualan hari ini',
  ],
  denganTitle: 'Dengan sistem kasir Kasir Solo',
  denganItems: [
    'Tiap transaksi tercatat lengkap dengan riwayatnya',
    'Stok berkurang otomatis, mutasi keluar-masuk jelas',
    'Hak akses kasir dan owner terpisah, tidak campur',
    'Dashboard penjualan bisa dicek pemilik dari mana saja',
  ],
  dapatKicker: 'Yang Didapat',
  dapatTitle: 'Tiga peran, <span class="hl">satu alur yang nyambung.</span>',
  dapatSub: 'Kasir mencatat transaksi, stok mengikuti sendiri, pemilik membaca ringkasannya. Fitur naik per paket, tanpa ganti sistem.',
  dapat: [
    { title: 'Kasir yang cepat dipakai', desc: 'Data produk/layanan, transaksi, dan struk dalam satu layar — antrean tidak menunggu kasir utak-atik catatan.' },
    { title: 'Stok dan mutasi', desc: 'Di paket Standard ke atas: stok berkurang tiap penjualan, barang masuk dan keluar tercatat mutasinya.' },
    { title: 'Dashboard pemilik', desc: 'Ringkasan penjualan harian, mingguan, dan bulanan tampil rapi — owner tidak perlu minta rekap ke kasir.' },
    { title: 'Multi-akun hak akses', desc: 'Kasir, admin, dan owner punya akses berbeda. Yang tidak perlu lihat laporan, tidak bisa membukanya.' },
    { title: 'Data pelanggan', desc: 'Pelanggan langganan tercatat, riwayat belanjanya gampang ditelusuri saat ada komplain atau retur.' },
    { title: 'Siap naik multi-outlet', desc: 'Di paket Premium: multi-outlet, transfer stok antar outlet, shift kasir, dan laporan laba sederhana.' },
  ],
  buktiKicker: 'Bukti',
  buktiTitle: 'Sudah dikerjakan, <span class="hl">bukan contoh karangan.</span>',
  buktiSub: 'Sistem kasir dan operasional usaha yang sudah kami kerjakan. Klik kartunya buat lihat detail proyeknya.',
  caraKicker: 'Cara Kerja',
  caraTitle: 'Empat langkah, <span class="hl">tanpa ribet.</span>',
  caraSub: 'Ceritakan alur usahamu sekarang, kami sesuaikan sistemnya — bukan usahamu yang dipaksa ikut template.',
  cara: [
    { title: 'Ceritakan alur usahamu', desc: 'Jual apa, berapa outlet, siapa yang pegang kasir, dan laporan apa yang kamu butuhkan. Gratis, tanpa kewajiban.' },
    { title: 'Susun data awal', desc: 'Produk/layanan, harga, dan stok awal dirapikan jadi data sistem. Kamu cek sebelum dibangun.' },
    { title: 'Uji transaksi', desc: 'Transaksi, struk, stok, sampai laporan diuji bareng persis seperti hari operasional biasa.' },
    { title: 'Tayang dan dampingi', desc: 'Sistem dipakai di outletmu, tim dilatih seperlunya, sesudahnya tetap didampingi founder.' },
  ],
  kenapaKicker: 'Kenapa di Sini',
  kenapaTitle: 'Dibangun founder, <span class="hl">bukan dilempar ke orang lain.</span>',
  kenapa: [
    { title: 'Ngobrol langsung sama yang bangun', desc: 'Yang kamu chat adalah founder yang mengerjakan sistemnya. Tidak ada makelar, tidak ada pesan berantai.' },
    { title: 'Pembeda Kasol', desc: 'Kasir, stok, dan dashboard adalah dapur Kasol sendiri — dibangun dari sistem yang dipakai usaha nyata tiap hari.' },
    { title: 'Sistem dan data milikmu', desc: 'Data transaksi, stok, dan pelanggan atas nama usahamu. Nanti mau dikembangkan atau dipindah, itu hakmu.' },
  ],
  ctaTitle: 'Ceritakan usahamu, kami bantu susun sistem kasirnya.',
  ctaSub: 'Konsultasi gratis langsung dengan founder. Harga paketnya jelas di atas — tinggal pilih yang pas buat tahap usahamu.',
  ctaButton: 'Ngobrol sama Gue',
  ctaNote:
    'Slot konsultasi tiap pekan terbatas karena yang mengerjakan founder langsung. Setiap hari tanpa sistem, selisih kas dan stok makin susah dilacak sumbernya.',
  waMessage: 'Halo founder, saya mau konsultasi pembuatan sistem kasir, stok, dan dashboard buat usaha saya.',
  en: {
    heroBadge: 'Webapp Service',
    heroTitle: 'POS running. Stock sorted. <span class="hl">Owners just watch the dashboard.</span>',
    heroSub:
      'Transactions at the till are recorded instantly, stock decreases by itself, and sales summaries appear on the owner dashboard. No more midnight manual recaps.',
    heroPrimary: 'Talk to Me',
    heroSecondary: 'See the Proof',
    heroProof: ['Free consultation', 'No middlemen', 'Answered by the founder'],
    slotChip: 'Limited consultation slots — handled directly by the founder',
    panelLabel: 'Sorted right away',
    panelTitle: 'One system, from till to reports.',
    panelItems: [
      'Web POS for 1 outlet with receipts and transaction history',
      'Stock and movements recorded for every item in and out',
      'Sales summary dashboard for the owner',
      'Multi-account with role-based access',
    ],
    bandingKicker: 'Do Not Lose the Start',
    bandingTitle: 'The business next door already runs a system. <span class="hl">Still recapping in a notebook?</span>',
    bandingSub:
      'Cash and stock discrepancies with no known source are an invisible cost. A system records every transaction from the start, so leaks become visible.',
    dapatKicker: 'What You Get',
    dapatTitle: 'Three roles, <span class="hl">one connected flow.</span>',
    dapatSub: 'The till records transactions, stock follows by itself, the owner reads the summary. Features grow per package, without switching systems.',
    dapat: [
      { title: 'A till that is fast to use', desc: 'Product/service data, transactions, and receipts on one screen — queues never wait while the cashier fiddles with notes.' },
      { title: 'Stock and movements', desc: 'From the Standard package up: stock decreases with every sale, and items in and out are recorded as movements.' },
      { title: 'Owner dashboard', desc: 'Daily, weekly, and monthly sales summaries shown neatly — owners never need to ask the cashier for a recap.' },
      { title: 'Multi-account access rights', desc: 'Cashier, admin, and owner get different access. Whoever does not need the reports cannot open them.' },
      { title: 'Customer data', desc: 'Regular customers are recorded, and their purchase history is easy to trace when complaints or returns come in.' },
      { title: 'Ready for multi-outlet', desc: 'In the Premium package: multi-outlet, inter-outlet stock transfers, cashier shifts, and simple profit reports.' },
    ],
    buktiKicker: 'Proof',
    buktiTitle: 'Already built, <span class="hl">not made-up examples.</span>',
    buktiSub: 'POS and business operations systems we have already built. Tap a card to see the project details.',
    caraKicker: 'How It Works',
    caraTitle: 'Four steps, <span class="hl">no hassle.</span>',
    caraSub: 'Tell us how your business flows today and we adapt the system — your business is never forced into a template.',
    cara: [
      { title: 'Tell us your business flow', desc: 'What you sell, how many outlets, who runs the till, and which reports you need. Free, no obligation.' },
      { title: 'Arrange the initial data', desc: 'Products/services, prices, and opening stock are tidied into system data. You review before it is built.' },
      { title: 'Test transactions', desc: 'Transactions, receipts, stock, and reports are tested together exactly like a normal operating day.' },
      { title: 'Launch with support', desc: 'The system runs at your outlet, your team is trained as needed, and the founder keeps supporting you afterwards.' },
    ],
    ctaTitle: 'Tell us about your business, we will help arrange your POS system.',
    ctaSub: 'Free consultation directly with the founder. Package prices are clear above — just pick the one that fits your stage.',
    ctaButton: 'Talk to Me',
    ctaNote:
      'Weekly consultation slots are limited because the founder does the work directly. Every day without a system, cash and stock discrepancies get harder to trace.',
  },
};

/** Sistem Booking / Reservasi — saudara companyProfile di key
 *  layananWebapp yang sama (site_content.layananWebapp.
 *  sistemBooking, dikelola Control); cadangan editorial + Inggris.
 *  Fitur disebut jujur sesuai tier paketanJasa: dashboard admin,
 *  pengingat, DP online mulai Standard; multi-staf/ruangan,
 *  laporan, promo di Premium. */
export const sistemBookingCadangan: CompanyProfile = {
  heroBadge: 'Layanan Webapp',
  heroTitle: 'Jadwal rapi. <span class="hl">Booking tidak bentrok.</span>',
  heroSub:
    'Pelanggan pilih layanan dan jam sendiri, booking tercatat otomatis, konfirmasi masuk WhatsApp. Kamu tinggal layani yang datang — bukan balas chat satu-satu.',
  heroPrimary: 'Ngobrol sama Gue',
  heroSecondary: 'Lihat Bukti',
  heroProof: ['Konsultasi gratis', 'Tanpa makelar', 'Dibalas founder langsung'],
  slotChip: 'Slot konsultasi terbatas — dikerjakan founder langsung',
  panelLabel: 'Yang langsung beres',
  panelTitle: 'Satu alamat booking, jadwal terkendali.',
  panelItems: [
    'Halaman layanan dan jadwal yang jelas',
    'Formulir booking dengan konfirmasi WhatsApp',
    'Pencatatan booking rapi, tidak tercecer di chat',
    'Ringan dan enak dibuka dari HP pelanggan',
  ],
  bandingKicker: 'Jangan Kalah Start',
  bandingTitle: 'Pesaingmu sudah booking online. <span class="hl">Pelangganmu antre di chat?</span>',
  bandingSub:
    'Pelanggan memilih yang paling gampang dipesan. Jadwal yang bisa dicek dan dibooking sendiri menang dari chat yang dibalas berjam-jam kemudian.',
  tanpaTitle: 'Tanpa sistem booking',
  tanpaItems: [
    'Jadwal kosong ditanya ulang satu-satu di chat',
    'Dua pelanggan bisa kebooking di jam yang sama',
    'Catatan booking tercecer, rawan lupa dan salah jam',
    'Pelanggan batal diam-diam, slot kosong tidak ketahuan',
  ],
  denganTitle: 'Dengan sistem booking Kasir Solo',
  denganItems: [
    'Pelanggan lihat jadwal dan booking sendiri',
    'Slot yang sudah terisi tidak bisa diambil orang lain',
    'Konfirmasi booking masuk WhatsApp otomatis',
    'Semua booking tercatat rapi dalam satu tempat',
  ],
  dapatKicker: 'Yang Didapat',
  dapatTitle: 'Dari pilih jam <span class="hl">sampai pelanggan datang.</span>',
  dapatSub: 'Jadwal tampil jelas, booking tercatat, pengingat jalan — fitur naik per paket tanpa ganti alamat.',
  dapat: [
    { title: 'Halaman layanan dan jadwal', desc: 'Layanan, durasi, dan jam tersedia tampil rapi — pelanggan langsung tahu bisa booking kapan.' },
    { title: 'Formulir booking', desc: 'Nama, layanan, dan jam terisi sekali jalan, lalu konfirmasi masuk WhatsApp kamu dan pelanggan.' },
    { title: 'Dashboard admin jadwal', desc: 'Di paket Standard ke atas: kelola jadwal dan data pelanggan dari satu dashboard, tanpa utak-atik kode.' },
    { title: 'Pengingat booking', desc: 'Pelanggan diingatkan sebelum jadwalnya, jadi slot tidak kosong karena lupa.' },
    { title: 'Pembayaran DP online', desc: 'Di paket Standard ke atas: DP lewat payment gateway akunmu sendiri, booking serius yang masuk.' },
    { title: 'Multi-staf dan ruangan', desc: 'Di paket Premium: jadwal per staf/ruangan, laporan booking dan pendapatan, halaman promo dan paket layanan.' },
  ],
  buktiKicker: 'Bukti',
  buktiTitle: 'Sudah dikerjakan, <span class="hl">bukan contoh karangan.</span>',
  buktiSub: 'Sistem dan website usaha yang sudah kami kerjakan. Klik kartunya buat lihat detail proyeknya.',
  caraKicker: 'Cara Kerja',
  caraTitle: 'Empat langkah, <span class="hl">tanpa ribet.</span>',
  caraSub: 'Ceritakan layanan dan jam operasionalmu, kami susun jadwal bookingnya sampai siap dipakai pelanggan.',
  cara: [
    { title: 'Ceritakan layananmu', desc: 'Layanan apa saja, durasinya berapa, jam buka kapan, dan berapa staf/ruangan yang melayani. Gratis, tanpa kewajiban.' },
    { title: 'Susun jadwal', desc: 'Slot, durasi, dan aturan booking dirapikan. Kamu cek sebelum sistemnya dibangun.' },
    { title: 'Uji booking', desc: 'Booking dari HP sampai konfirmasi WhatsApp diuji persis seperti pelangganmu memesan.' },
    { title: 'Tayang, mulai terima booking', desc: 'Alamat booking siap dibagikan ke pelanggan. Sesudahnya tetap didampingi founder.' },
  ],
  kenapaKicker: 'Kenapa di Sini',
  kenapaTitle: 'Dibangun founder, <span class="hl">bukan dilempar ke orang lain.</span>',
  kenapa: [
    { title: 'Ngobrol langsung sama yang bangun', desc: 'Yang kamu chat adalah founder yang mengerjakan sistemnya. Tidak ada makelar, tidak ada pesan berantai.' },
    { title: 'Paham operasional usaha', desc: 'Kami bangun aplikasi kasir dan sistem operasional buat UMKM tiap hari. Alur bookingmu disusun dari cara usaha terjadwal berjalan.' },
    { title: 'Sistem dan data milikmu', desc: 'Data booking dan pelanggan atas nama usahamu. Nanti mau dikembangkan atau dipindah, itu hakmu.' },
  ],
  ctaTitle: 'Ceritakan layananmu, kami bantu susun sistem bookingnya.',
  ctaSub: 'Konsultasi gratis langsung dengan founder. Harga paketnya jelas di atas — tinggal pilih yang pas buat tahap usahamu.',
  ctaButton: 'Ngobrol sama Gue',
  ctaNote:
    'Slot konsultasi tiap pekan terbatas karena yang mengerjakan founder langsung. Setiap hari tanpa sistem booking, jadwal bentrok dan slot kosong terus berulang.',
  waMessage: 'Halo founder, saya mau konsultasi pembuatan sistem booking buat usaha saya.',
  en: {
    heroBadge: 'Webapp Service',
    heroTitle: 'A tidy schedule. <span class="hl">No double bookings.</span>',
    heroSub:
      'Customers pick a service and time themselves, the booking is recorded automatically, and confirmation lands in WhatsApp. You just serve whoever arrives — not reply to chats one by one.',
    heroPrimary: 'Talk to Me',
    heroSecondary: 'See the Proof',
    heroProof: ['Free consultation', 'No middlemen', 'Answered by the founder'],
    slotChip: 'Limited consultation slots — handled directly by the founder',
    panelLabel: 'Sorted right away',
    panelTitle: 'One booking address, schedule under control.',
    panelItems: [
      'Clear service and schedule pages',
      'Booking form with WhatsApp confirmation',
      'Tidy booking records, never scattered in chats',
      'Light and pleasant on your customers’ phones',
    ],
    bandingKicker: 'Do Not Lose the Start',
    bandingTitle: 'Your competitors already take bookings online. <span class="hl">Are your customers queuing in chat?</span>',
    bandingSub:
      'Customers pick whoever is easiest to book. A schedule they can check and book themselves beats a chat answered hours later.',
    dapatKicker: 'What You Get',
    dapatTitle: 'From picking a time <span class="hl">to the customer arriving.</span>',
    dapatSub: 'Schedules shown clearly, bookings recorded, reminders running — features grow per package without changing your address.',
    dapat: [
      { title: 'Service and schedule pages', desc: 'Services, durations, and available times shown neatly — customers immediately know when they can book.' },
      { title: 'Booking form', desc: 'Name, service, and time filled in one go, then confirmation lands in WhatsApp for you and the customer.' },
      { title: 'Schedule admin dashboard', desc: 'From the Standard package up: manage schedules and customer data from one dashboard, no touching code.' },
      { title: 'Booking reminders', desc: 'Customers are reminded before their slot, so appointments do not sit empty because someone forgot.' },
      { title: 'Online down-payment', desc: 'From the Standard package up: down-payments through your own payment gateway account, so serious bookings come in.' },
      { title: 'Multi-staff and rooms', desc: 'In the Premium package: schedules per staff/room, booking and revenue reports, promo and service package pages.' },
    ],
    buktiKicker: 'Proof',
    buktiTitle: 'Already built, <span class="hl">not made-up examples.</span>',
    buktiSub: 'Business systems and websites we have already built. Tap a card to see the project details.',
    caraKicker: 'How It Works',
    caraTitle: 'Four steps, <span class="hl">no hassle.</span>',
    caraSub: 'Tell us your services and operating hours, we arrange the booking schedule until customers can use it.',
    cara: [
      { title: 'Tell us your services', desc: 'Which services, how long each takes, opening hours, and how many staff/rooms serve customers. Free, no obligation.' },
      { title: 'Arrange the schedule', desc: 'Slots, durations, and booking rules are tidied up. You review before the system is built.' },
      { title: 'Test a booking', desc: 'Booking from a phone through WhatsApp confirmation is tested exactly how your customers order.' },
      { title: 'Launch and take bookings', desc: 'Your booking address is ready to share with customers. The founder keeps supporting you afterwards.' },
    ],
    ctaTitle: 'Tell us about your services, we will help arrange your booking system.',
    ctaSub: 'Free consultation directly with the founder. Package prices are clear above — just pick the one that fits your stage.',
    ctaButton: 'Talk to Me',
    ctaNote:
      'Weekly consultation slots are limited because the founder does the work directly. Every day without a booking system, clashing schedules and empty slots keep repeating.',
  },
};
