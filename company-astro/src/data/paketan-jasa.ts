/**
 * Paketan jasa — SATU SUMBER: koleksi Supabase
 * site_content.paketanJasa, diedit di Control (Konten Web →
 * Paketan Jasa), dibaca Company /layanan/paketan-jasa dan
 * katalog Mitra. Ubah harga/isi di Control tayang tanpa deploy
 * (ISR 300 detik Company).
 *
 * Skema koleksi:
 * { paket: [{ slug, judul, judulEn, ringkas, ringkasEn, cocok?,
 *     cocokEn?, belumTermasuk?, belumTermasukEn?, tayang?, urutan?,
 *     periode? kanonis Control: 'per-bulan' | 'per-tahun' |
 *     'per-proyek' | 'sekali-bayar' (alias lama 'bulan' dll dibaca),
 *     linkFastwork?, linkFreelancer?, gambarUrl?, platform?,
 * platform: penanda ketersediaan per paket dari Control
 * (editor z79), nilai string persis: "" (kosong/belum
 * ditandai), "fastwork", "freelancer", atau "keduanya".
 * Kosong = ketersediaan tidak dikarang dan perilaku tombol
 * platform existing tetap.
 *     tiers: [{ nama, harga, hari, revisi, isi, isiEn, cocok?, cocokEn?,
 *       hargaKesepakatan? }] }],
 * Tier Custom (keputusan Amin 24 Des 2026, semua 9 kategori):
 * nama 'Custom', harga null + hargaKesepakatan true = harga
 * menyesuaikan kesepakatan, bukan angka; hari/revisi null = pill
 * jadwal/revisi disembunyikan (bukan 0). Harga Basic/Standard
 * tetap angka seperti biasa.
 *   ketentuan: [{ id, en }], linkFreelancer, linkFastwork }
 * linkFastwork root = link BYOB Fastwork (komisi 0%, satu link umum
 * akun dari agent Freelancer 20 Des 2026); tombol Fastwork semua
 * kategori ke situ. linkFastwork per paket kosong = ikut BYOB global,
 * diisi hanya bila Amin mau override per paket. linkFreelancer per
 * paket kosong = profil global.
 *
 * Daftar di file ini hanya cadangan awal (seed) dari draf paket
 * Fastwork 20 Des 2026 bila koleksi belum ada/gagal dibaca —
 * bukan sumber harga berjalan.
 */

import { validasiPaketan, GalatValidasiKatalog } from '../logic/validasi-katalog';

export interface TierPaket {
  nama: string;
  /** Angka rupiah; null khusus tier harga kesepakatan (Custom). */
  harga: number | null;
  /** true = harga menyesuaikan kesepakatan, jangan tampilkan angka. */
  hargaKesepakatan?: boolean;
  /** null = belum ditetapkan, pill disembunyikan. */
  hari: number | null;
  revisi: number | null;
  /** Penanda platform per tier; kosong ikut paket. */
  platform?: PlatformPaket;
  isi: string;
  isiEn: string;
  /** Baris "cocok buat…" per tier; kosong = tidak ditampilkan. */
  cocok?: string;
  cocokEn?: string;
}

export type PlatformPaket = 'fastwork' | 'freelancer' | 'keduanya';
export type PeriodePaket = 'per-bulan' | 'per-tahun' | 'per-proyek' | 'sekali-bayar';

export interface PaketJasa {
  slug: string;
  judul: string;
  judulEn: string;
  ringkas: string;
  ringkasEn: string;
  cocok?: string;
  cocokEn?: string;
  belumTermasuk?: string;
  belumTermasukEn?: string;
  /** Override Fastwork paket ini; kosong = link BYOB global. */
  linkFastwork?: string;
  /** Halaman paket ini di Freelancer; kosong = profil global. */
  linkFreelancer?: string;
  /** Foto kartu paket dari Control (sama dengan kartu Mitra). */
  gambarUrl?: string;
  /** Penanda platform: hanya terisi bila ditandai di Control. */
  platform?: PlatformPaket;
  /** Periode harga kanonis Control; kosong = tidak ditampilkan. */
  periode?: PeriodePaket;
  tiers: TierPaket[];
}

export const LINK_FREELANCER = 'https://www.freelancer.com/u/mesinkasirsolo';
/** Link BYOB Fastwork @mesinkasirsolo, komisi 0% (agent Freelancer, 20 Des 2026). */
export const LINK_FASTWORK = 'https://fastwork.id/byob/J3HllT7OWy';

export const paketanJasa: PaketJasa[] = [
  {
    slug: 'company-profile',
    gambarUrl: 'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_800/company/paketan-jasa-realistis/company-profile.webp',
    judul: 'Website Company Profile',
    judulEn: 'Company Profile Website',
    ringkas: 'Website profil usaha profesional: layanan rapi, galeri bukti, tombol WhatsApp dan peta sekali klik.',
    ringkasEn: 'A professional business profile website: tidy services, proof gallery, one-tap WhatsApp and maps.',
    belumTermasuk: 'Belum termasuk domain, hosting, logo, penulisan konten, dan foto produk. Materi dari klien: logo, teks profil/layanan, foto.',
    belumTermasukEn: 'Excludes domain, hosting, logo, copywriting, and product photos. Client provides logo, profile/service text, and photos.',
    tiers: [
      { nama: 'Basic', harga: 2500000, hari: 5, revisi: 2, isi: 'Landing page atau company profile 1–3 halaman, responsif HP, tombol WhatsApp dan formulir kontak, peta lokasi, SEO dasar, bantuan pasang domain.', isiEn: 'Landing page or 1–3 page company profile, mobile responsive, WhatsApp button and contact form, location map, basic SEO, domain setup help.' },
      { nama: 'Standard', harga: 4500000, hari: 7, revisi: 3, isi: 'Hingga 7 halaman (beranda, tentang, layanan, galeri, testimoni, kontak), katalog layanan/produk sederhana, blog/artikel, SEO dasar + Google Maps.', isiEn: 'Up to 7 pages (home, about, services, gallery, testimonials, contact), simple service/product catalogue, blog/articles, basic SEO + Google Maps.' },
      { nama: 'Custom', harga: null, hargaKesepakatan: true, hari: null, revisi: null, cocok: 'Cocok buat usaha yang kebutuhannya tidak muat di paket standar: banyak halaman layanan atau kota, isi sering berubah, atau mau tampilan yang benar-benar khas usahamu.', cocokEn: 'Fits businesses whose needs outgrow the standard packages: many service or city pages, content that changes often, or a look that is truly your own.', isi: 'Semua isi Standard sebagai titik awal, halaman dan struktur disusun mengikuti layanan serta kota sasarannya, CMS supaya isi bisa diubah sendiri tanpa coding, katalog dan halaman promo sesuai alur jualanmu, analitik kunjungan dan panduan pengelolaan, ruang lingkup jadwal revisi dan harga disepakati tertulis sebelum mulai', isiEn: 'Everything in Standard as the starting point, pages and structure shaped around your services and target cities, a CMS so you can edit content yourself without coding, catalogue and promo pages matched to how you sell, visit analytics and a management guide, scope schedule revisions and price agreed in writing before starting' },
    ],
  },
  {
    slug: 'toko-online',
    gambarUrl: 'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_800/company/paketan-jasa-realistis/toko-online.webp',
    judul: 'Toko Online / Katalog Produk',
    judulEn: 'Online Store / Product Catalogue',
    ringkas: 'Toko online dan katalog produk siap jualan, dari order WhatsApp rapi sampai checkout pembayaran online.',
    ringkasEn: 'An online store and product catalogue ready to sell, from tidy WhatsApp orders to online checkout payments.',
    belumTermasuk: 'Belum termasuk domain, hosting, biaya payment gateway, foto dan data produk (data awal dibantu input dari file klien, batas wajar disepakati di chat).',
    belumTermasukEn: 'Excludes domain, hosting, payment gateway fees, product photos and data (initial data entry from client files, reasonable limits agreed in chat).',
    tiers: [
      { nama: 'Basic', harga: 4500000, hari: 7, revisi: 2, isi: 'Katalog produk per kategori, halaman detail, keranjang, order masuk WhatsApp dengan format rapi, halaman promo, responsif HP.', isiEn: 'Product catalogue by category, detail pages, cart, WhatsApp orders in a tidy format, promo page, mobile responsive.' },
      { nama: 'Standard', harga: 7500000, hari: 14, revisi: 3, isi: 'Semua Basic + checkout dan pembayaran online (QRIS/transfer via payment gateway akun klien), dashboard admin produk dan pesanan, stok sederhana.', isiEn: 'Everything in Basic + checkout and online payments (QRIS/transfer via the client payment gateway account), product and order admin dashboard, simple stock.' },
      { nama: 'Custom', harga: null, hargaKesepakatan: true, hari: null, revisi: null, cocok: 'Cocok buat toko yang alur jualnya khusus: pelanggan langganan, promo berkala, lebih dari satu cabang, atau aturan stok dan pengiriman yang tidak standar.', cocokEn: 'Fits stores with a particular way of selling: repeat customers, regular promos, more than one branch, or stock and shipping rules that are not standard.', isi: 'Semua isi Standard sebagai titik awal, akun pelanggan dan kupon promo disesuaikan cara jualanmu, laporan penjualan sesuai angka yang benar-benar kamu pantau, notifikasi pesanan ke tim yang menangani, panduan pengelolaan toko untuk adminmu, ruang lingkup jadwal revisi dan harga disepakati tertulis sebelum mulai', isiEn: 'Everything in Standard as the starting point, customer accounts and promo coupons matched to how you sell, sales reports built around the numbers you actually watch, order notifications to the team handling them, a store management guide for your admin, scope schedule revisions and price agreed in writing before starting' },
    ],
  },
  {
    slug: 'sistem-kasir',
    gambarUrl: 'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_800/company/paketan-jasa-realistis/sistem-kasir.webp',
    judul: 'Sistem Kasir, Stok, dan Dashboard',
    judulEn: 'POS, Stock, and Owner Dashboard System',
    ringkas: 'Sistem kasir POS, stok, dan dashboard pemilik — pembeda Kasol, dibangun dari sistem yang dipakai usaha nyata.',
    ringkasEn: 'POS, stock, and owner dashboard system — the Kasol differentiator, built from systems real businesses use.',
    cocok: 'Cocok untuk toko, cafe, laundry, salon, bengkel, dan usaha jasa.',
    cocokEn: 'Fits shops, cafes, laundries, salons, workshops, and service businesses.',
    belumTermasuk: 'Belum termasuk perangkat kasir/printer, domain/hosting, dan migrasi data besar.',
    belumTermasukEn: 'Excludes POS devices/printers, domain/hosting, and large data migration.',
    tiers: [
      { nama: 'Basic', harga: 5000000, hari: 10, revisi: 2, isi: 'Kasir web untuk 1 outlet: data produk/layanan, transaksi, struk, riwayat dan laporan harian, 1 akun pengguna.', isiEn: 'Web POS for 1 outlet: product/service data, transactions, receipts, history and daily reports, 1 user account.' },
      { nama: 'Standard', harga: 9500000, hari: 21, revisi: 3, isi: 'Semua Basic + stok dan mutasi, data pelanggan, multi-akun dengan hak akses, dashboard ringkasan penjualan, laporan mingguan/bulanan.', isiEn: 'Everything in Basic + stock and movements, customer data, multi-account with access rights, sales summary dashboard, weekly/monthly reports.' },
      { nama: 'Custom', harga: null, hargaKesepakatan: true, hari: null, revisi: null, cocok: 'Cocok buat usaha yang sudah jalan dan mulai mentok: lebih dari satu outlet, shift kasir bergantian, atau laporan yang harus mengikuti cara owner membaca angka.', cocokEn: 'Fits businesses already running and starting to hit limits: more than one outlet, rotating cashier shifts, or reports that must match how the owner reads the numbers.', isi: 'Semua isi Standard sebagai titik awal, multi-outlet dan transfer stok antar outlet bila memang dibutuhkan, shift kasir dan hak akses mengikuti pembagian tugas timmu, laporan laba sederhana dalam format yang gampang kamu baca, sesi pelatihan online untuk kasir dan admin, ruang lingkup jadwal revisi dan harga disepakati tertulis sebelum mulai', isiEn: 'Everything in Standard as the starting point, multi-outlet and inter-outlet stock transfers if you truly need them, cashier shifts and access rights matched to how your team divides work, simple profit reports in a format you can read at a glance, an online training session for cashiers and admins, scope schedule revisions and price agreed in writing before starting' },
    ],
  },
  {
    slug: 'sistem-booking',
    gambarUrl: 'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_800/company/paketan-jasa-realistis/sistem-booking.webp',
    judul: 'Sistem Booking / Reservasi',
    judulEn: 'Booking / Reservation System',
    ringkas: 'Sistem booking dan reservasi online: jadwal rapi, konfirmasi WhatsApp, pembayaran DP online.',
    ringkasEn: 'Online booking and reservation system: tidy schedules, WhatsApp confirmation, online down-payment.',
    cocok: 'Cocok untuk klinik, salon, rental, kelas/TPA, studio, dan jasa terjadwal.',
    cocokEn: 'Fits clinics, salons, rentals, classes, studios, and scheduled services.',
    tiers: [
      { nama: 'Basic', harga: 2000000, hari: 7, revisi: 2, isi: 'Halaman layanan dan jadwal, formulir booking, konfirmasi WhatsApp, pencatatan booking sederhana.', isiEn: 'Service and schedule pages, booking form, WhatsApp confirmation, simple booking records.' },
      { nama: 'Standard', harga: 3500000, hari: 14, revisi: 3, isi: 'Semua Basic + dashboard admin jadwal dan pelanggan, pengingat booking, pembayaran DP online (akun payment gateway klien).', isiEn: 'Everything in Basic + schedule and customer admin dashboard, booking reminders, online down-payment (client payment gateway account).' },
      { nama: 'Custom', harga: null, hargaKesepakatan: true, hari: null, revisi: null, cocok: 'Cocok buat layanan terjadwal yang aturannya rumit: banyak staf atau ruangan, paket sesi, atau DP dan pembatalan dengan ketentuan sendiri.', cocokEn: 'Fits scheduled services with intricate rules: many staff or rooms, session packages, or down-payment and cancellation terms of your own.', isi: 'Semua isi Standard sebagai titik awal, jadwal multi-staf dan multi-ruangan tanpa bentrok, aturan DP dan pembatalan mengikuti kebijakan usahamu, laporan booking dan pendapatan per layanan, halaman promo dan paket layanan untuk pelanggan langganan, ruang lingkup jadwal revisi dan harga disepakati tertulis sebelum mulai', isiEn: 'Everything in Standard as the starting point, multi-staff and multi-room schedules without clashes, down-payment and cancellation rules following your own policy, booking and revenue reports per service, promo and service package pages for regular customers, scope schedule revisions and price agreed in writing before starting' },
    ],
  },
  {
    slug: 'perbaikan-bug',
    gambarUrl: 'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_800/company/paketan-jasa-realistis/perbaikan-bug.webp',
    judul: 'Perbaikan Bug dan Pengembangan Website',
    judulEn: 'Website Bug Fixes and Development',
    ringkas: 'Perbaikan bug website, error, dan tambah fitur. Wajib chat dulu dengan tangkapan layar error dan alamat website.',
    ringkasEn: 'Website bug fixes, errors, and new features. Chat first with a screenshot of the error and your website address.',
    cocok: 'Tidak mengerjakan judi, penipuan, atau akses ilegal ke sistem orang lain.',
    cocokEn: 'No gambling, fraud, or illegal access to other people systems.',
    tiers: [
      { nama: 'Audit + 1 Bug', harga: 500000, hari: 3, revisi: 1, isi: 'Pemeriksaan penyebab error dan perbaikan 1 bug yang jelas lingkupnya (tampilan rusak, form tidak jalan, halaman error, tombol mati).', isiEn: 'Root-cause check and fix for 1 clearly scoped bug (broken layout, dead form, error page, dead button).' },
      { nama: 'Perbaikan Menengah', harga: 1000000, hari: 5, revisi: 2, isi: 'Beberapa bug terkait atau 1 fitur kecil: tambah halaman, ubah alur form, integrasi WhatsApp/payment sederhana.', isiEn: 'Several related bugs or 1 small feature: new page, form flow changes, simple WhatsApp/payment integration.' },
      { nama: 'Custom', harga: null, hargaKesepakatan: true, hari: null, revisi: null, cocok: 'Cocok buat website yang butuh fitur baru atau perbaikan besar yang lingkupnya belum bisa ditebak dari luar — dibedah dulu, baru dihargai.', cocokEn: 'Fits websites needing a new feature or a major fix whose scope cannot be guessed from the outside — examined first, priced after.', isi: 'Pemeriksaan kondisi website dan sumber masalahnya sebelum penawaran, fitur baru seperti dashboard katalog laporan atau integrasi API sesuai kebutuhan, lingkup pekerjaan dikunci tertulis supaya tidak melebar di tengah jalan, jadwal dan jumlah revisi mengikuti besar kecilnya pekerjaan, harga disepakati di awal sebelum satu baris pun diubah, laporan hasil dan catatan perawatan setelah serah terima', isiEn: 'An examination of your website condition and the root of the problem before any offer, a new feature such as a dashboard catalogue reports or API integration as needed, the work scope locked in writing so it does not sprawl midway, schedule and revision count matched to the size of the job, the price agreed upfront before a single line is changed, a results report and maintenance notes after handover' },
    ],
  },
  {
    slug: 'katalog-whatsapp',
    gambarUrl: 'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_800/company/paketan-jasa-realistis/katalog-whatsapp.webp',
    judul: 'Katalog + Order WhatsApp (Pemula)',
    judulEn: 'Catalogue + WhatsApp Orders (Starter)',
    ringkas: 'Katalog online dan order WhatsApp rapi untuk UMKM yang baru mulai jualan online.',
    ringkasEn: 'Online catalogue and tidy WhatsApp orders for small businesses just starting to sell online.',
    cocok: 'Paket pemula; kasir, stok, dan dashboard penuh ada di paket Sistem Kasir.',
    cocokEn: 'Starter package; full POS, stock, and dashboard are in the POS System package.',
    tiers: [
      { nama: 'Basic', harga: 750000, hari: 4, revisi: 2, isi: 'Katalog online 1 halaman, produk per kategori dan harga, tombol order WhatsApp dengan format pesan terisi otomatis.', isiEn: 'One-page online catalogue, products by category with prices, WhatsApp order button with a pre-filled message format.' },
      { nama: 'Standard', harga: 1500000, hari: 7, revisi: 2, isi: 'Semua Basic + halaman promo, template chat balasan, pencatatan order dan penjualan sederhana.', isiEn: 'Everything in Basic + promo page, reply chat templates, simple order and sales records.' },
      { nama: 'Custom', harga: null, hargaKesepakatan: true, hari: null, revisi: null, cocok: 'Cocok buat UMKM yang katalognya sudah ramai: produk banyak, harga sering berubah, atau order WhatsApp perlu dicatat lebih rapi dari sekadar chat.', cocokEn: 'Fits small businesses whose catalogue has outgrown a chat thread: many products, prices that change often, or WhatsApp orders that need tidier records.', isi: 'Semua isi Standard sebagai titik awal, dashboard admin supaya katalog bisa kamu ubah sendiri, pencatatan order dan penjualan mengikuti format laporanmu, halaman testimoni dan FAQ yang menjawab keraguan pembeli, rencana promosi 30 hari yang realistis dikerjakan sendiri, ruang lingkup jadwal revisi dan harga disepakati tertulis sebelum mulai', isiEn: 'Everything in Standard as the starting point, an admin dashboard so you can update the catalogue yourself, order and sales records in your own report format, testimonials and FAQ pages that answer buyer doubts, a 30-day promotion plan realistic to run yourself, scope schedule revisions and price agreed in writing before starting' },
    ],
  },
  {
    slug: 'jasa-ai',
    gambarUrl: 'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_800/company/paketan-jasa-realistis/jasa-ai.webp',
    judul: 'Jasa AI untuk Usaha',
    judulEn: 'AI Services for Business',
    ringkas: 'Chatbot AI dan otomasi AI untuk usaha, dibuktikan asisten AI Ide Bisnis dan Mesin Artikel AI Kasol.',
    ringkasEn: 'AI chatbot and AI automation for business, proven by the Ide Bisnis AI assistant and Kasol AI Article Engine.',
    belumTermasuk: 'Belum termasuk biaya API AI pihak ketiga (akun dan kuota atas nama klien, dijelaskan sebelum mulai). AI tidak dijanjikan selalu benar; jawaban penting tetap diarahkan ke manusia. Tidak mengerjakan deepfake, penipuan, atau konten menyesatkan.',
    belumTermasukEn: 'Excludes third-party AI API costs (account and quota in the client name, explained before starting). AI is not promised to always be right; important answers are routed to a human. No deepfakes, fraud, or misleading content.',
    tiers: [
      { nama: 'Basic', harga: 1500000, hari: 7, revisi: 2, isi: 'Asisten AI di website yang menjawab pertanyaan pelanggan dari data usaha Anda (layanan, harga, jam buka, lokasi), tombol lanjut ke WhatsApp.', isiEn: 'An AI assistant on your website answering customer questions from your business data (services, prices, hours, location), with a continue-to-WhatsApp button.' },
      { nama: 'Standard', harga: 3000000, hari: 14, revisi: 3, isi: 'Semua Basic + katalog produk yang bisa ditanya pelanggan, rekomendasi produk, pencatatan pertanyaan dan prospek untuk ditindaklanjuti.', isiEn: 'Everything in Basic + a product catalogue customers can ask about, product recommendations, question and lead records for follow-up.' },
      { nama: 'Custom', harga: null, hargaKesepakatan: true, hari: null, revisi: null, cocok: 'Cocok buat usaha yang pertanyaan pelanggannya berulang dan datanya banyak, atau mau otomasi konten yang tetap dijaga manusia.', cocokEn: 'Fits businesses with repetitive customer questions and plenty of data, or those wanting content automation that stays under human guard.', isi: 'Semua isi Standard sebagai titik awal, data usaha dan katalog disiapkan supaya jawaban AI tidak mengarang, otomasi konten atau artikel AI dengan peninjauan manusia sebelum tayang, dashboard pertanyaan pelanggan untuk melihat yang paling sering ditanyakan, panduan mengelola data AI dan batas jawaban yang diteruskan ke manusia, ruang lingkup jadwal revisi dan harga disepakati tertulis sebelum mulai', isiEn: 'Everything in Standard as the starting point, business data and catalogue prepared so the AI answers without making things up, AI content or article automation with human review before publishing, a customer question dashboard showing what gets asked most, a guide to managing AI data and the limits where answers pass to a human, scope schedule revisions and price agreed in writing before starting' },
    ],
  },
  {
    slug: 'optimasi-seo',
    periode: 'per-bulan',
    gambarUrl: 'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_800/company/paketan-jasa-realistis/optimasi-seo.webp',
    judul: 'Optimasi SEO Website',
    judulEn: 'Website SEO Optimization',
    ringkas: 'Optimasi SEO website supaya layanan dan kota yang kamu sasar lebih gampang ditemukan pelanggan di Google, tanpa janji peringkat.',
    ringkasEn: 'Website SEO optimization so customers can find your services and target cities more easily on Google, with no ranking promises.',
    cocok: 'Cocok untuk website usaha yang sudah tayang dan ingin ditemukan pelanggan dari pencarian Google.',
    cocokEn: 'Fits live business websites that want customers to find them through Google search.',
    belumTermasuk: 'Belum termasuk iklan berbayar, layanan Google Bisnis/Google Business Profile, pembuatan website baru, dan penulisan artikel massal. Peringkat Google tidak dijanjikan; yang dibereskan fondasi teknis, kata kunci, dan isi halamannya.',
    belumTermasukEn: 'Excludes paid ads, Google Business Profile services, building a new website, and bulk article writing. Google rankings are not promised; the work covers technical foundations, keywords, and page content.',
    tiers: [
      { nama: 'Basic', harga: 1500000, hari: 7, revisi: 2, cocok: 'Cocok buat fondasi SEO website kecil yang baru mulai dirapikan.', cocokEn: 'Fits the SEO foundation of a small website just getting tidied up.', isi: 'Audit teknis dan kata kunci utama, optimasi judul dan meta hingga 5 halaman, struktur heading dan tautan internal dasar, cek sitemap, robots, dan pengindeksan, laporan prioritas perbaikan', isiEn: 'Technical and primary keyword audit, title and meta optimization for up to 5 pages, basic heading structure and internal links, sitemap, robots, and indexing checks, prioritized fix report' },
      { nama: 'Standard', harga: 3500000, hari: 14, revisi: 3, cocok: 'Cocok buat usaha yang menyasar beberapa layanan atau kota.', cocokEn: 'Fits businesses targeting several services or cities.', isi: 'Semua Basic, pemetaan kata kunci layanan dan kota, optimasi hingga 12 halaman, perbaikan struktur halaman layanan dan kota, tautan internal dan schema dasar, laporan hasil dan rekomendasi konten', isiEn: 'Everything in Basic, service and city keyword mapping, optimization for up to 12 pages, service and city page structure fixes, internal linking and basic schema, results report and content recommendations' },
      { nama: 'Custom', harga: null, hargaKesepakatan: true, hari: null, revisi: null, cocok: 'Cocok buat website yang sasarannya luas: banyak layanan dan kota, katalog besar, atau mau dibangun jadi aset pencarian jangka panjang — bukan sekadar beres teknis.', cocokEn: 'Fits websites with wide targets: many services and cities, a large catalogue, or the ambition to become a long-term search asset — not just technically tidy.', isi: 'Semua isi Standard sebagai titik awal, arsitektur konten layanan dan kota disusun dari peta kata kuncimu, optimasi halaman prioritas dengan jumlah disepakati per periode, audit kecepatan dan pengalaman HP beserta perbaikan prioritasnya, rencana konten 90 hari dan laporan yang gampang dibaca owner, ruang lingkup jadwal revisi dan harga per periode disepakati tertulis sebelum mulai', isiEn: 'Everything in Standard as the starting point, service and city content architecture built from your keyword map, priority page optimization with the count agreed per period, speed and mobile experience audit with its priority fixes, a 90-day content plan and reports an owner can actually read, scope schedule revisions and per-period price agreed in writing before starting' },
    ],
  },
  {
    slug: 'google-bisnis',
    gambarUrl: 'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_800/company/paketan-jasa-realistis/google-bisnis.webp',
    judul: 'Google Bisnis (Google Business Profile)',
    judulEn: 'Google Business Profile',
    ringkas: 'Profil usaha di Google Maps dan pencarian dirapikan: kategori, jam buka, kontak, foto, layanan, dan ulasan pelanggan.',
    ringkasEn: 'Your business profile on Google Maps and Search tidied up: category, opening hours, contact, photos, services, and customer reviews.',
    cocok: 'Cocok untuk toko, klinik, salon, bengkel, laundry, dan usaha lokal yang dicari pelanggan dari HP.',
    cocokEn: 'Fits shops, clinics, salons, workshops, laundries, and local businesses customers search for from their phones.',
    belumTermasuk: 'Belum termasuk iklan Google Ads dan ulasan palsu (dilarang). Verifikasi yang membutuhkan dokumen atau video pemilik dibantu prosesnya, keputusan akhir tetap di Google.',
    belumTermasukEn: 'Excludes Google Ads and fake reviews (not allowed). Verification needing owner documents or video is assisted, the final decision stays with Google.',
    tiers: [
      { nama: 'Basic', harga: 1000000, hari: 5, revisi: 2, cocok: 'Cocok buat profil baru atau yang belum pernah dirapikan.', cocokEn: 'Fits a new profile or one that has never been tidied.', isi: 'Audit profil yang sudah ada, bantuan buat atau klaim profil bersama pemilik, kategori utama dan jam buka, kontak dan tombol telepon/rute, deskripsi dan foto awal, panduan minta ulasan jujur', isiEn: 'Audit of the existing profile, help creating or claiming the profile with the owner, primary category and opening hours, contact and call/directions buttons, description and starter photos, honest review request guide' },
      { nama: 'Standard', harga: 1500000, hari: 10, revisi: 3, cocok: 'Cocok buat usaha yang mau profilnya aktif dan meyakinkan.', cocokEn: 'Fits businesses that want an active, convincing profile.', isi: 'Semua Basic, layanan dan produk unggulan, foto dan deskripsi lebih lengkap, tombol WhatsApp dan tautan website, 4 posting atau update profil, template balas ulasan, laporan ringkas', isiEn: 'Everything in Basic, featured services and products, fuller photos and description, WhatsApp button and website link, 4 profile posts or updates, review reply templates, summary report' },
      { nama: 'Custom', harga: null, hargaKesepakatan: true, hari: null, revisi: null, cocok: 'Cocok buat usaha lokal yang profil Googlenya mau dirawat serius: lebih dari satu lokasi, layanan banyak, atau ulasan pelanggan perlu ditangani rapi.', cocokEn: 'Fits local businesses that want their Google profile looked after seriously: more than one location, many services, or customer reviews that need tidy handling.', isi: 'Semua isi Standard sebagai titik awal, optimasi kategori dan layanan lanjutan mengikuti pencarian pelanggan di areamu, posting dan update profil berkala dengan jumlah disepakati, pengelolaan tanya-jawab serta panduan balas ulasan dan keluhan, laporan berkala dan rekomendasi langkah berikutnya, ruang lingkup jadwal revisi dan harga disepakati tertulis sebelum mulai', isiEn: 'Everything in Standard as the starting point, advanced category and service optimization following how customers search in your area, regular profile posts and updates with the count agreed upfront, Q&A management plus a guide for replying to reviews and complaints, periodic reports and recommended next steps, scope schedule revisions and price agreed in writing before starting' },
    ],
  },
];

export const ketentuanPaket: { id: string; en: string }[] = [
  { id: 'Chat dulu sebelum pesan supaya lingkup dan paketnya tepat.', en: 'Chat first before ordering so the scope and package fit.' },
  { id: 'Harga belum termasuk domain, hosting, dan layanan pihak ketiga, kecuali tertulis di paket. Akun domain/hosting/payment atas nama klien.', en: 'Prices exclude domain, hosting, and third-party services unless written in the package. Domain/hosting/payment accounts are in the client name.' },
  { id: 'Waktu pengerjaan dihitung sejak materi dan data lengkap diterima.', en: 'Turnaround counts from when complete materials and data are received.' },
  { id: 'Revisi di luar lingkup paket dibahas sebagai penawaran tambahan.', en: 'Revisions outside the package scope are discussed as an additional offer.' },
  { id: 'Garansi perbaikan bug dari hasil pekerjaan selama 14 hari setelah serah terima, selama tidak diubah pihak lain.', en: '14-day bug-fix warranty on the delivered work after handover, as long as no third party modifies it.' },
];

export const formatRupiah = (n: number) => 'Rp' + n.toLocaleString('id-ID');

/** Label harga tier Custom — bukan angka, disepakati di awal. */
export const LABEL_HARGA_KESEPAKATAN = {
  id: 'Harga menyesuaikan kesepakatan',
  en: 'Price by agreement',
} as const;

/** Harga tier termurah yang berangka (Custom dilewati); 0 bila tak ada. */
export const hargaTermurah = (p: Pick<PaketJasa, 'tiers'>): number => {
  const berangka = p.tiers.map((t) => t.harga).filter((h): h is number => h != null && h > 0);
  return berangka.length ? Math.min(...berangka) : 0;
};

/** Akhiran periode harga kanonis; kosong bila tak dikenal. */
export const akhiranPeriode = (p: Pick<PaketJasa, 'periode'>, en = false): string => {
  switch (p.periode) {
    case 'per-bulan': return en ? '/month' : '/bulan';
    case 'per-tahun': return en ? '/year' : '/tahun';
    case 'per-proyek': return en ? '/project' : '/proyek';
    case 'sekali-bayar': return en ? ' one-time' : ' sekali bayar';
    default: return '';
  }
};

export interface KoleksiPaketan {
  paket: PaketJasa[];
  ketentuan: { id: string; en: string }[];
  linkFreelancer: string;
  linkFastwork: string;
}

const teksPj = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');
const angkaPj = (v: unknown): number => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
};
/** Angka >0 dari number/string numerik; null bila kosong/tak dikenal. */
const angkaNullablePj = (v: unknown): number | null => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
};
/** Revisi 0/null/tak dikenal = pill sembunyi (data lama Custom 0). */
const revisiNullablePj = angkaNullablePj;
/** Boolean toleran: true/1/'true'/'ya'/'yes'. */
const boolPj = (v: unknown): boolean =>
  v === true || v === 1 || (typeof v === 'string' && ['true','ya','yes','1'].includes(v.trim().toLowerCase()));
const urlPj = (v: unknown, cadangan: string): string => {
  const u = teksPj(v);
  return /^https:\/\//.test(u) ? u : cadangan;
};

/** Normalisasi penanda platform Control; tak dikenal = kosong. */
export function normalisasiPlatform(v: unknown): PlatformPaket | undefined {
  const k = teksPj(v).toLowerCase().replace(/\s*([+/])\s*/g, '$1').replace(/[\s_]+/g, '-');
  if (k === 'fastwork' || k === 'freelancer') return k;
  if (['keduanya','both','fastwork+freelancer','freelancer+fastwork','fastwork/freelancer','freelancer/fastwork','semua'].includes(k)) return 'keduanya';
  return undefined;
}

/** Normalisasi periode kanonis Control + alias lama; tak dikenal = kosong. */
export function normalisasiPeriode(v: unknown): PeriodePaket | undefined {
  const k = teksPj(v).toLowerCase().replace(/[\s_]+/g, '-').replace(/^\//, '');
  if (['per-bulan','bulan','monthly','month','bln'].includes(k)) return 'per-bulan';
  if (['per-tahun','tahun','yearly','annual','year','thn'].includes(k)) return 'per-tahun';
  if (['per-proyek','proyek','per-project','project'].includes(k)) return 'per-proyek';
  if (['sekali-bayar','sekali','one-time','onetime','one-off'].includes(k)) return 'sekali-bayar';
  return undefined;
}

/** Label badge penanda; kosong = tidak ada badge. */
export function labelPlatform(platform?: PlatformPaket): { id: string; en: string } | null {
  if (!platform) return null;
  const nama = platform === 'keduanya' ? 'Fastwork + Freelancer'
    : platform === 'fastwork' ? 'Fastwork' : 'Freelancer';
  return { id: `Tersedia di ${nama}`, en: `Available on ${nama}` };
}

/** Normalisasi nilai site_content.paketanJasa; null bila tak ada paket valid. */
export function normalisasiPaketan(nilai: unknown): KoleksiPaketan | null {
  // Gerbang struktural: koleksi terbaca tapi rusak = gagal spesifik,
  // bukan diam-diam jatuh ke seed lokal.
  validasiPaketan(nilai);
  const root = (nilai && typeof nilai === 'object' ? nilai : {}) as Record<string, any>;
  const daftar = Array.isArray(root.paket) ? root.paket : Array.isArray(nilai) ? nilai : null;
  if (!daftar) return null;
  const paket: (PaketJasa & { urutan: number })[] = [];
  for (const mentah of daftar) {
    if (!mentah || typeof mentah !== 'object') continue;
    const r = mentah as Record<string, any>;
    if (r.tayang === false) continue;
    const judul = teksPj(r.judul);
    const tiersMentah = Array.isArray(r.tiers) ? r.tiers : [];
    const tiers: TierPaket[] = [];
    for (const tm of tiersMentah) {
      if (!tm || typeof tm !== 'object') continue;
      const t = tm as Record<string, any>;
      const nama = teksPj(t.nama);
      // Tier Custom: penanda eksplisit hargaKesepakatan, harga
      // dinormalisasi null berapa pun angka mentahnya supaya
      // tidak ada Rp lama yang bocor ke tampilan/JSON-LD.
      // harga null (dengan/tanpa flag) = Custom kesepakatan,
      // tier tidak dibuang. Harga sampah non-null tanpa flag
      // digagalkan gerbang validasi struktural sebelum sini.
      const kesepakatan = boolPj(t.hargaKesepakatan) || t.harga === null || t.harga === undefined;
      const harga = kesepakatan ? null : angkaNullablePj(t.harga);
      if (!nama || (!kesepakatan && !harga)) continue;
      tiers.push({
        nama, harga, ...(kesepakatan ? { hargaKesepakatan: true } : {}),
        hari: angkaNullablePj(t.hari), revisi: revisiNullablePj(t.revisi),
        platform: normalisasiPlatform(t.platform),
        isi: teksPj(t.isi), isiEn: teksPj(t.isiEn) || teksPj(t.isi),
        cocok: teksPj(t.cocok) || undefined,
        // cocokEn tanpa cocok ID = EN basi; jangan tampilkan.
        cocokEn: teksPj(t.cocok) ? teksPj(t.cocokEn) || teksPj(t.cocok) : undefined,
      });
    }
    if (!judul || !tiers.length) continue;
    paket.push({
      slug: teksPj(r.slug) || judul.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
      judul, judulEn: teksPj(r.judulEn) || judul,
      ringkas: teksPj(r.ringkas), ringkasEn: teksPj(r.ringkasEn) || teksPj(r.ringkas),
      cocok: teksPj(r.cocok) || undefined,
      cocokEn: teksPj(r.cocok) ? teksPj(r.cocokEn) || teksPj(r.cocok) : undefined,
      belumTermasuk: teksPj(r.belumTermasuk) || undefined,
      belumTermasukEn: teksPj(r.belumTermasuk) ? teksPj(r.belumTermasukEn) || teksPj(r.belumTermasuk) : undefined,
      linkFastwork: urlPj(r.linkFastwork, '') || undefined,
      linkFreelancer: urlPj(r.linkFreelancer, '') || undefined,
      gambarUrl: [r.gambarUrl, r.gambar, r.imageUrl, r.image_url].map(teksPj).find((u) => /^https:\/\//.test(u)) || undefined,
      platform: normalisasiPlatform(r.platform),
      periode: normalisasiPeriode(r.periode),
      tiers,
      urutan: Number.isFinite(Number(r.urutan)) ? Number(r.urutan) : 999,
    });
  }
  if (!paket.length) return null;
  paket.sort((a, b) => a.urutan - b.urutan);
  const ketentuanMentah = Array.isArray(root.ketentuan) ? root.ketentuan : [];
  const ketentuan = ketentuanMentah
    .map((k: any) => ({ id: teksPj(k?.id), en: teksPj(k?.en) || teksPj(k?.id) }))
    .filter((k: { id: string }) => k.id);
  return {
    paket: paket.map(({ urutan: _u, ...p }) => p),
    ketentuan: ketentuan.length ? ketentuan : ketentuanPaket,
    linkFreelancer: urlPj(root.linkFreelancer, LINK_FREELANCER),
    linkFastwork: urlPj(root.linkFastwork, LINK_FASTWORK),
  };
}

declare const __MKS_SUPABASE_URL__: string;
declare const __MKS_SUPABASE_ANON_KEY__: string;

const envPj = (nama: string): string =>
  (typeof process !== 'undefined' ? process.env?.[nama] : '') || '';
const urlPjSupabase = (
  (typeof __MKS_SUPABASE_URL__ === 'undefined' ? '' : __MKS_SUPABASE_URL__) ||
  (import.meta.env.PUBLIC_SUPABASE_URL as string | undefined) ||
  envPj('PUBLIC_SUPABASE_URL') || envPj('SUPABASE_URL') || ''
).replace(/\/$/, '');
const anonPj =
  (typeof __MKS_SUPABASE_ANON_KEY__ === 'undefined' ? '' : __MKS_SUPABASE_ANON_KEY__) ||
  (import.meta.env.PUBLIC_SUPABASE_ANON_KEY as string | undefined) ||
  envPj('PUBLIC_SUPABASE_ANON_KEY') || envPj('SUPABASE_ANON_KEY') ||
  envPj('SUPABASE_PUBLISHABLE_KEY') || '';

/** Baca paketan segar dari sumber tunggal; cadangan seed lokal bila gagal. */
let cachePaketan: { nilai: KoleksiPaketan; sampai: number } | null = null;
let prosesPaketan: Promise<KoleksiPaketan> | null = null;

/**
 * Satu tarikan bersama: layout + halaman layanan sama-sama
 * memanggil ini, regenerasi bersamaan tidak menarik dobel
 * (hemat egress); hasil di-cache in-memory 120 detik (sejalan TTL grup portfolio, di bawah ISR 300).
 */
export function ambilPaketan(): Promise<KoleksiPaketan> {
  if (cachePaketan && Date.now() < cachePaketan.sampai)
    return Promise.resolve(cachePaketan.nilai);
  if (prosesPaketan) return prosesPaketan;
  prosesPaketan = ambilPaketanSekali().finally(() => {
    prosesPaketan = null;
  });
  return prosesPaketan;
}

async function ambilPaketanSekali(): Promise<KoleksiPaketan> {
  const cadangan: KoleksiPaketan = {
    paket: paketanJasa, ketentuan: ketentuanPaket,
    linkFreelancer: LINK_FREELANCER, linkFastwork: LINK_FASTWORK,
  };
  const simpan = (nilai: KoleksiPaketan) => {
    cachePaketan = { nilai, sampai: Date.now() + 120000 };
    return nilai;
  };
  if (!urlPjSupabase || !anonPj) return simpan(cadangan);
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 8000);
    const res = await fetch(
      `${urlPjSupabase}/rest/v1/site_content?select=value&key=eq.paketanJasa`,
      { headers: { apikey: anonPj, Authorization: `Bearer ${anonPj}` }, signal: ctrl.signal, cache: 'no-store' },
    );
    clearTimeout(t);
    if (!res.ok) return simpan(cadangan);
    const rows = await res.json();
    const nilai = Array.isArray(rows) ? rows[0]?.value : null;
    return simpan((nilai == null ? null : normalisasiPaketan(nilai)) ?? cadangan);
  } catch (e) {
    if (e instanceof GalatValidasiKatalog) throw e;
    return simpan(cadangan);
  }
}
