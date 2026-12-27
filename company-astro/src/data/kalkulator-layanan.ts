/**
 * Data modul kalkulator layanan (modal wizard) — daftar
 * spek/modul SANGAT LENGKAP per layanan (konsep rombak
 * Amin 24 Des 2026 malam): isi Basic + isi pembeda
 * Standard + modul tambahan relevan di luar paket.
 *
 * Sumber tayang: Supabase site_content.kalkulatorLayanan
 * (diatur Control, kontrak addons[] — lihat loader di
 * bawah); daftar di file ini cadangan persis bila koleksi
 * gagal/kosong/rusak.
 * Harga paket dasar SELALU dari paketanJasa dinamis
 * (Supabase); file ini hanya memuat HARGA IDEAL per modul
 * tambahan — harga modul itu sendiri menurut kompleksitas
 * modulnya (modul kompleks lebih mahal dari modul
 * sederhana), BUKAN bagi rata selisih tier dan bukan
 * harga paket. Modul tingkat 'basic' hargaIdeal 0 karena
 * selalu termasuk; modul 'standard' berbayar harga ideal
 * hanya bila paket dasarnya Basic (di Standard ia
 * termasuk + terkunci); modul 'tambahan' selalu bisa
 * dicentang berbayar di kedua paket dasar.
 * Daftar dibuat SANGAT LENGKAP (semua kemungkinan fitur
 * terkait layanan, dikelompokkan per kategori di langkah
 * modul wizard: Konten, Transaksi, Operasional,
 * Pemasaran, Integrasi, Keamanan, dst sesuai layanan).
 * Addons DI LUAR paket tetap lengkap per layanan yang
 * relevan (Amin 24 Des 2026 malam lanjutan): integrasi
 * antar cabang/multi-outlet, akuntansi, pajak/e-Faktur,
 * kurir/ongkir, payment gateway, marketplace, CRM,
 * HRD/absensi, dll — harga ideal per modul, tampil
 * berkategori rapi bersama kelompok "Paket layanan
 * lain" di langkah 3 (lihat MODUL_ADDONS_LUAR_PAKET).
 * Semua modul bisa dipilih, tidak ada label
 * "harga kesepakatan" tanpa angka di modul. Estimasi =
 * harga paket dasar dinamis + jumlah harga ideal modul
 * tambahan tercentang; harga final kesepakatan tertulis.
 */

export type TingkatModul = 'basic' | 'standard' | 'tambahan';

export interface ModulTambahan {
  id: string;
  label: string;
  labelEn: string;
  tingkat: TingkatModul;
  /** Kelompok kategori di langkah modul wizard. */
  kategori: string;
  kategoriEn: string;
  /** Harga ideal modul ini (rupiah); 0 khusus modul Basic yang selalu termasuk. */
  hargaIdeal: number;
  /** Deskripsi opsional dari Control (site_content.kalkulatorLayanan). */
  deskripsi?: string;
  deskripsiEn?: string;
  /** Akhiran periode harga modul, mis. '/bulan'; kosong = ikut layanan. */
  periode?: string;
  periodeEn?: string;
}

type Baris = [string, string, string, number];
const grup = (tingkat: TingkatModul, daftar: Baris[]): ModulTambahan[] =>
  daftar.map(([id, label, labelEn, hargaIdeal]) => ({
    id, label, labelEn, tingkat, hargaIdeal, kategori: '', kategoriEn: '',
  }));
const basic = (daftar: [string, string, string][]): ModulTambahan[] =>
  grup('basic', daftar.map(([id, l, e]) => [id, l, e, 0] as Baris));
const standard = (daftar: Baris[]) => grup('standard', daftar);
const tambahan = (daftar: Baris[]) => grup('tambahan', daftar);

export const modulKalkulatorPerSlug: Record<string, ModulTambahan[]> = {
  'company-profile': [
    ...basic([
      ['halaman-1-3', 'Landing page / company profile 1–3 halaman', 'Landing page / 1–3 page company profile'],
      ['responsif-hp', 'Tampilan responsif HP', 'Mobile-responsive layout'],
      ['wa-form-kontak', 'Tombol WhatsApp + formulir kontak', 'WhatsApp button + contact form'],
      ['peta-lokasi', 'Peta lokasi', 'Location map'],
      ['seo-dasar', 'SEO dasar', 'Basic SEO'],
      ['bantuan-domain', 'Bantuan pasang domain', 'Domain setup help'],
    ]),
    ...standard([
      ['halaman-7', 'Tambahan halaman hingga 7 halaman', 'Extra pages, up to 7 pages', 750000],
      ['katalog-sederhana', 'Katalog layanan/produk sederhana', 'Simple service/product catalogue', 600000],
      ['blog-artikel', 'Blog / artikel', 'Blog / articles', 500000],
      ['galeri-testimoni', 'Halaman galeri + testimoni', 'Gallery + testimonials pages', 500000],
    ]),
    ...tambahan([
      ['cms', 'CMS ubah isi sendiri tanpa coding', 'Self-edit CMS, no coding', 1500000],
      ['modul-rekrutmen', 'Modul rekrutmen: halaman karir + form lamaran + daftar pelamar', 'Recruitment module: careers page + application form + applicant list', 1750000],
      ['modul-booking', 'Modul booking / reservasi online', 'Online booking / reservation module', 1500000],
      ['pembayaran-online', 'Pembayaran online QRIS / transfer', 'Online QRIS / transfer payments', 1500000],
      ['multi-bahasa', 'Multi-bahasa Indonesia / Inggris', 'Indonesian / English multi-language', 1250000],
      ['halaman-layanan-kota', 'Halaman layanan / kota tambahan', 'Extra service / city pages', 1000000],
      ['katalog-order-wa', 'Katalog + order masuk WhatsApp', 'Catalogue + WhatsApp ordering', 1000000],
      ['halaman-promo', 'Halaman promo / landing campaign', 'Promo / campaign landing pages', 750000],
      ['asisten-ai', 'Asisten AI jawab pertanyaan pengunjung', 'AI assistant answering visitor questions', 750000],
      ['analitik-panduan', 'Analitik kunjungan + panduan pengelolaan', 'Visit analytics + management guide', 500000],
    ]),
  ],
  'toko-online': [
    ...basic([
      ['katalog-kategori', 'Katalog produk per kategori', 'Product catalogue by category'],
      ['detail-produk', 'Halaman detail produk', 'Product detail pages'],
      ['keranjang', 'Keranjang belanja', 'Shopping cart'],
      ['order-wa-rapi', 'Order masuk WhatsApp format rapi', 'WhatsApp orders in a tidy format'],
      ['halaman-promo', 'Halaman promo', 'Promo page'],
      ['responsif-hp', 'Tampilan responsif HP', 'Mobile-responsive layout'],
    ]),
    ...standard([
      ['checkout-qris', 'Checkout + pembayaran online QRIS/transfer', 'Checkout + online QRIS/transfer payments', 1500000],
      ['dashboard-admin', 'Dashboard admin produk + pesanan', 'Product + order admin dashboard', 1250000],
      ['stok-sederhana', 'Stok sederhana', 'Simple stock', 750000],
    ]),
    ...tambahan([
      ['integrasi-marketplace', 'Integrasi marketplace (sinkron stok + pesanan)', 'Marketplace integration (stock + order sync)', 2500000],
      ['multi-cabang-gudang', 'Multi-cabang / multi-gudang', 'Multi-branch / multi-warehouse', 2000000],
      ['akun-kupon', 'Akun pelanggan + kupon promo', 'Customer accounts + promo coupons', 1250000],
      ['multi-bahasa', 'Multi-bahasa Indonesia / Inggris', 'Indonesian / English multi-language', 1250000],
      ['ongkir-otomatis', 'Ongkir otomatis cek tarif ekspedisi', 'Automatic shipping-rate lookup', 1000000],
      ['laporan-penjualan', 'Laporan penjualan sesuai angka pantauanmu', 'Sales reports around the numbers you watch', 1000000],
      ['poin-loyalitas', 'Poin loyalitas pelanggan', 'Customer loyalty points', 1000000],
      ['chat-ai-produk', 'Chat AI rekomendasi produk', 'AI product-recommendation chat', 1000000],
      ['flash-sale', 'Flash sale / promo terjadwal', 'Flash sales / scheduled promos', 750000],
      ['blog-artikel', 'Blog / artikel toko', 'Store blog / articles', 500000],
      ['notifikasi-pesanan', 'Notifikasi pesanan ke tim', 'Order notifications to your team', 500000],
    ]),
  ],
  'sistem-kasir': [
    ...basic([
      ['kasir-1-outlet', 'Kasir web 1 outlet', 'Web POS for 1 outlet'],
      ['data-produk-layanan', 'Data produk / layanan', 'Product / service data'],
      ['transaksi-struk', 'Transaksi + struk', 'Transactions + receipts'],
      ['riwayat-laporan-harian', 'Riwayat + laporan harian', 'History + daily reports'],
      ['satu-akun', '1 akun pengguna', '1 user account'],
    ]),
    ...standard([
      ['stok-mutasi', 'Stok + mutasi', 'Stock + movements', 1750000],
      ['dashboard-laporan', 'Dashboard penjualan + laporan mingguan/bulanan', 'Sales dashboard + weekly/monthly reports', 1750000],
      ['pelanggan-multiakun', 'Data pelanggan + multi-akun hak akses', 'Customer data + multi-account access rights', 1250000],
    ]),
    ...tambahan([
      ['multi-outlet', 'Multi-outlet + transfer stok antar outlet', 'Multi-outlet + inter-outlet stock transfers', 2500000],
      ['offline-sinkron', 'Mode offline + sinkron saat online', 'Offline mode + sync when back online', 2000000],
      ['pembelian-supplier', 'Pembelian supplier + utang/piutang', 'Supplier purchasing + payables/receivables', 1750000],
      ['manajemen-meja', 'Manajemen meja (F&B)', 'Table management (F&B)', 1500000],
      ['layar-dapur', 'Layar dapur / display pesanan', 'Kitchen / order display screen', 1500000],
      ['laporan-laba', 'Laporan laba format khusus', 'Custom-format profit reports', 1250000],
      ['pembayaran-qris', 'Pembayaran QRIS di kasir', 'QRIS payments at the till', 1250000],
      ['shift-kasir', 'Shift kasir bergantian', 'Rotating cashier shifts', 1000000],
      ['member-poin', 'Member + poin loyalitas', 'Membership + loyalty points', 1000000],
      ['absensi-karyawan', 'Absensi karyawan', 'Employee attendance', 1000000],
      ['pelatihan', 'Sesi pelatihan kasir + admin', 'Cashier + admin training session', 750000],
      ['barcode-label', 'Barcode + cetak label harga', 'Barcodes + price-label printing', 500000],
    ]),
  ],
  'sistem-booking': [
    ...basic([
      ['halaman-layanan-jadwal', 'Halaman layanan + jadwal', 'Service + schedule pages'],
      ['form-booking', 'Formulir booking', 'Booking form'],
      ['konfirmasi-wa', 'Konfirmasi WhatsApp', 'WhatsApp confirmation'],
      ['pencatatan-booking', 'Pencatatan booking sederhana', 'Simple booking records'],
    ]),
    ...standard([
      ['dashboard-jadwal', 'Dashboard admin jadwal + pelanggan', 'Schedule + customer admin dashboard', 750000],
      ['dp-online', 'Pembayaran DP online', 'Online down-payment', 750000],
      ['pengingat', 'Pengingat booking otomatis', 'Automatic booking reminders', 500000],
    ]),
    ...tambahan([
      ['multi-cabang', 'Multi-cabang', 'Multi-branch', 1750000],
      ['multi-staf-ruangan', 'Jadwal multi-staf / multi-ruangan', 'Multi-staff / multi-room schedules', 1250000],
      ['member-paket-sesi', 'Member + paket sesi (saldo sesi)', 'Membership + session packages (session balance)', 1250000],
      ['pembayaran-lunas', 'Pembayaran lunas online', 'Full online payment', 1000000],
      ['aturan-dp-batal', 'Aturan DP + pembatalan khusus', 'Custom down-payment + cancellation rules', 750000],
      ['laporan-booking', 'Laporan booking + pendapatan per layanan', 'Booking + revenue reports per service', 750000],
      ['paket-promo', 'Halaman promo + paket pelanggan langganan', 'Promo pages + regular-customer packages', 750000],
      ['sinkron-kalender', 'Sinkron Google Calendar', 'Google Calendar sync', 500000],
      ['kupon-promo', 'Kupon promo', 'Promo coupons', 500000],
      ['profil-staf', 'Halaman profil staf / terapis', 'Staff / therapist profile pages', 500000],
      ['ulasan-pelanggan', 'Ulasan pelanggan', 'Customer reviews', 500000],
    ]),
  ],
  'perbaikan-bug': [
    ...basic([
      ['pemeriksaan-penyebab', 'Pemeriksaan penyebab error', 'Root-cause error check'],
      ['perbaikan-1-bug', 'Perbaikan 1 bug jelas lingkupnya', 'Fix for 1 clearly scoped bug'],
      ['uji-ulang', 'Uji ulang halaman terkait', 'Retest of the affected pages'],
    ]),
    ...standard([
      ['fitur-kecil', '1 fitur kecil / integrasi sederhana', '1 small feature / simple integration', 350000],
      ['bug-terkait', 'Beberapa bug terkait sekaligus', 'Several related bugs at once', 300000],
    ]),
    ...tambahan([
      ['fitur-dashboard', 'Fitur dashboard baru', 'New dashboard feature', 2000000],
      ['integrasi-api', 'Integrasi API', 'API integration', 1750000],
      ['fitur-katalog', 'Fitur katalog produk', 'Product catalogue feature', 1500000],
      ['pembayaran-online', 'Pembayaran online QRIS / transfer', 'Online QRIS / transfer payments', 1500000],
      ['cms', 'CMS ubah isi sendiri', 'Self-edit CMS', 1500000],
      ['redesign-utama', 'Redesign halaman utama', 'Homepage redesign', 1500000],
      ['fitur-laporan', 'Fitur laporan', 'Reporting feature', 1250000],
      ['multi-bahasa', 'Multi-bahasa Indonesia / Inggris', 'Indonesian / English multi-language', 1250000],
      ['form-database', 'Formulir + database + dashboard data masuk', 'Form + database + submissions dashboard', 1000000],
      ['optimasi-kecepatan', 'Optimasi kecepatan website', 'Website speed optimization', 750000],
      ['keamanan-backup', 'Keamanan dasar + backup berkala', 'Basic security + scheduled backups', 750000],
      ['migrasi-hosting', 'Migrasi hosting / domain', 'Hosting / domain migration', 750000],
    ]),
  ],
  'katalog-whatsapp': [
    ...basic([
      ['katalog-1-halaman', 'Katalog online 1 halaman', 'One-page online catalogue'],
      ['produk-kategori-harga', 'Produk per kategori + harga', 'Products by category with prices'],
      ['order-wa-otomatis', 'Tombol order WhatsApp format otomatis', 'WhatsApp order button with pre-filled format'],
    ]),
    ...standard([
      ['pencatatan-order', 'Pencatatan order + penjualan sederhana', 'Simple order + sales records', 400000],
      ['halaman-promo', 'Halaman promo', 'Promo page', 300000],
      ['template-chat', 'Template chat balasan', 'Reply chat templates', 200000],
    ]),
    ...tambahan([
      ['dashboard-katalog', 'Dashboard ubah katalog sendiri', 'Dashboard to edit the catalogue yourself', 750000],
      ['keranjang-multi', 'Keranjang multi-produk ke WhatsApp', 'Multi-product cart to WhatsApp', 600000],
      ['laporan-penjualan', 'Laporan penjualan', 'Sales reports', 600000],
      ['rencana-promosi', 'Rencana promosi 30 hari', '30-day promotion plan', 500000],
      ['stok-sederhana', 'Stok sederhana', 'Simple stock', 500000],
      ['notifikasi-order', 'Notifikasi order ke admin', 'Order notifications to admin', 500000],
      ['blog-artikel', 'Blog / artikel', 'Blog / articles', 500000],
      ['cari-filter', 'Pencarian + filter produk', 'Product search + filters', 400000],
      ['kupon-promo', 'Kupon promo', 'Promo coupons', 400000],
      ['testimoni-faq', 'Halaman testimoni + FAQ', 'Testimonials + FAQ pages', 300000],
      ['halaman-cabang', 'Halaman cabang / lokasi', 'Branch / location pages', 300000],
    ]),
  ],
  'jasa-ai': [
    ...basic([
      ['asisten-ai-data', 'Asisten AI jawab dari data usaha (layanan, harga, jam, lokasi)', 'AI assistant answering from your business data (services, prices, hours, location)'],
      ['penyiapan-data-dasar', 'Penyiapan data dasar usaha', 'Basic business-data setup'],
      ['lanjut-wa', 'Tombol lanjut ke WhatsApp', 'Continue-to-WhatsApp button'],
    ]),
    ...standard([
      ['katalog-ditanya', 'Katalog produk yang bisa ditanya pelanggan', 'Product catalogue customers can ask about', 700000],
      ['rekomendasi-produk', 'Rekomendasi produk', 'Product recommendations', 500000],
      ['pencatatan-prospek', 'Pencatatan pertanyaan + prospek', 'Question + lead records', 500000],
    ]),
    ...tambahan([
      ['ai-whatsapp', 'AI balas chat di WhatsApp', 'AI answering chats on WhatsApp', 1750000],
      ['order-via-ai', 'Order / transaksi katalog via AI', 'Catalogue ordering / transactions via AI', 1750000],
      ['booking-via-ai', 'Booking via AI', 'Booking via AI', 1500000],
      ['otomasi-konten', 'Otomasi konten / artikel AI (tinjauan manusia)', 'AI content / article automation (human review)', 1250000],
      ['voice-note', 'Jawab voice note pelanggan', 'Answering customer voice notes', 1250000],
      ['data-besar', 'Penyiapan data besar / sering berubah + panduan batas jawaban', 'Large / fast-changing data setup + answer-limit guide', 1000000],
      ['dashboard-pertanyaan', 'Dashboard pertanyaan pelanggan', 'Customer question dashboard', 750000],
      ['multi-bahasa', 'Jawaban multi-bahasa Indonesia / Inggris', 'Indonesian / English multi-language answers', 750000],
      ['integrasi-crm', 'Integrasi CRM / spreadsheet prospek', 'CRM / lead-spreadsheet integration', 750000],
      ['analitik-percakapan', 'Analitik percakapan pelanggan', 'Customer-conversation analytics', 500000],
    ]),
  ],
  // Harga ideal modul SEO per bulan, mengikuti periode paketnya.
  'optimasi-seo': [
    ...basic([
      ['audit-teknis', 'Audit teknis + kata kunci utama', 'Technical + primary keyword audit'],
      ['meta-5-halaman', 'Optimasi judul + meta hingga 5 halaman', 'Title + meta optimization for up to 5 pages'],
      ['heading-internal', 'Struktur heading + tautan internal dasar', 'Basic heading structure + internal links'],
      ['sitemap-robots', 'Cek sitemap, robots, pengindeksan', 'Sitemap, robots, indexing checks'],
      ['laporan-prioritas', 'Laporan prioritas perbaikan', 'Prioritized fix report'],
    ]),
    ...standard([
      ['halaman-12', 'Optimasi halaman ke-6 s.d. 12', 'Optimization for pages 6 to 12', 700000],
      ['peta-kata-kunci', 'Pemetaan kata kunci layanan + kota', 'Service + city keyword mapping', 600000],
      ['struktur-schema', 'Struktur halaman layanan/kota + schema dasar', 'Service/city page structure + basic schema', 500000],
      ['laporan-rekomendasi', 'Laporan hasil + rekomendasi konten', 'Results report + content recommendations', 500000],
    ]),
    ...tambahan([
      ['artikel-seo', 'Artikel SEO 4 per bulan', '4 SEO articles per month', 1000000],
      ['arsitektur-konten', 'Arsitektur konten layanan + kota', 'Service + city content architecture', 900000],
      ['halaman-kota', 'Halaman kota tambahan (per 5 halaman)', 'Extra city pages (per 5 pages)', 900000],
      ['rencana-konten-90', 'Rencana konten 90 hari', '90-day content plan', 750000],
      ['perbaikan-teknis', 'Perbaikan teknis lanjutan', 'Advanced technical fixes', 750000],
      ['audit-kecepatan', 'Audit kecepatan + pengalaman HP', 'Speed + mobile experience audit', 600000],
      ['audit-kompetitor', 'Audit kompetitor pencarian', 'Search competitor audit', 600000],
      ['penyebutan-lokal', 'Penyebutan lokal + direktori bisnis', 'Local mentions + business directories', 600000],
      ['optimasi-google-bisnis', 'Optimasi Google Business Profile', 'Google Business Profile optimization', 500000],
      ['schema-lanjutan', 'Schema lanjutan (FAQ / produk / ulasan)', 'Advanced schema (FAQ / product / reviews)', 500000],
    ]),
  ],
  'google-bisnis': [
    ...basic([
      ['audit-profil', 'Audit profil yang sudah ada', 'Audit of the existing profile'],
      ['buat-klaim-profil', 'Bantuan buat / klaim profil bersama pemilik', 'Help creating / claiming the profile with the owner'],
      ['kategori-jam', 'Kategori utama + jam buka', 'Primary category + opening hours'],
      ['kontak-telepon-rute', 'Kontak + tombol telepon/rute', 'Contact + call/directions buttons'],
      ['deskripsi-foto-awal', 'Deskripsi + foto awal', 'Description + starter photos'],
      ['panduan-ulasan', 'Panduan minta ulasan jujur', 'Honest review request guide'],
    ]),
    ...standard([
      ['posting-4', '4 posting / update profil', '4 profile posts / updates', 200000],
      ['layanan-unggulan', 'Layanan + produk unggulan', 'Featured services + products', 150000],
      ['template-ulasan', 'Template balas ulasan + laporan ringkas', 'Review reply templates + summary report', 150000],
      ['foto-deskripsi', 'Foto + deskripsi lebih lengkap', 'Fuller photos + description', 100000],
      ['wa-tautan', 'Tombol WhatsApp + tautan website', 'WhatsApp button + website link', 100000],
    ]),
    ...tambahan([
      ['foto-360', 'Penyiapan foto 360 / tur virtual dari foto klien', '360 photo / virtual tour setup from client photos', 750000],
      ['landing-lokal', 'Landing page lokal pendamping profil', 'Local landing page companion to the profile', 750000],
      ['multi-lokasi', 'Profil lokasi tambahan (per lokasi)', 'Extra location profile (per location)', 500000],
      ['posting-berkala', 'Posting berkala 8 per bulan', 'Regular posts, 8 per month', 400000],
      ['katalog-google', 'Katalog produk di Google', 'Product catalogue on Google', 400000],
      ['kampanye-ulasan-qr', 'Kampanye ulasan via QR di lokasi', 'In-store QR review campaign', 400000],
      ['kelola-ulasan', 'Kelola balas ulasan berkala', 'Ongoing review-reply management', 350000],
      ['kategori-lanjutan', 'Optimasi kategori + layanan lanjutan', 'Advanced category + service optimization', 300000],
      ['kelola-tanyajawab', 'Kelola tanya-jawab + keluhan', 'Manage Q&A + complaints', 300000],
      ['analitik-profil', 'Analitik panggilan + rute + pencarian', 'Call + direction + search analytics', 300000],
    ]),
  ],
};


/**
 * Perluasan daftar modul SANGAT LENGKAP (Amin 24 Des 2026
 * malam): semua kemungkinan fitur terkait layanan, bukan
 * daftar pendek. KATEGORI_PER_SLUG = kelompok kategori
 * langkah modul; PETA_KATEGORI menempatkan modul inti
 * (Basic/Standard/tambahan awal) ke kategorinya;
 * MODUL_LENGKAP = modul tambahan lanjutan per layanan
 * [id, label, labelEn, hargaIdeal, indeksKategori],
 * semuanya tingkat 'tambahan' berbayar harga idealnya.
 */
const KATEGORI_PER_SLUG: Record<string, [string, string][]> = {
  'company-profile': [
    ['Konten & Halaman', 'Content & Pages'],
    ['Transaksi & Pembayaran', 'Transactions & Payments'],
    ['Operasional & Dashboard', 'Operations & Dashboard'],
    ['Pemasaran', 'Marketing'],
    ['Integrasi', 'Integrations'],
    ['Keamanan & Perawatan', 'Security & Maintenance'],
  ],
  'toko-online': [
    ['Katalog & Produk', 'Catalogue & Products'],
    ['Transaksi & Pembayaran', 'Transactions & Payments'],
    ['Operasional & Stok', 'Operations & Stock'],
    ['Pelanggan & Loyalitas', 'Customers & Loyalty'],
    ['Pemasaran', 'Marketing'],
    ['Integrasi', 'Integrations'],
    ['Keamanan & Perawatan', 'Security & Maintenance'],
  ],
  'sistem-kasir': [
    ['Kasir & Transaksi', 'POS & Transactions'],
    ['Stok & Pembelian', 'Stock & Purchasing'],
    ['Operasional & Karyawan', 'Operations & Staff'],
    ['Pelanggan & Loyalitas', 'Customers & Loyalty'],
    ['Laporan & Dashboard', 'Reports & Dashboard'],
    ['Integrasi', 'Integrations'],
    ['Keamanan & Perawatan', 'Security & Maintenance'],
  ],
  'sistem-booking': [
    ['Jadwal & Reservasi', 'Schedule & Reservations'],
    ['Pembayaran', 'Payments'],
    ['Operasional & Admin', 'Operations & Admin'],
    ['Pelanggan & Member', 'Customers & Membership'],
    ['Pemasaran', 'Marketing'],
    ['Integrasi & Notifikasi', 'Integrations & Notifications'],
  ],
  'perbaikan-bug': [
    ['Perbaikan & Pemulihan', 'Fixes & Recovery'],
    ['Fitur Baru', 'New Features'],
    ['Transaksi & Formulir', 'Transactions & Forms'],
    ['Integrasi', 'Integrations'],
    ['Kecepatan & Keamanan', 'Speed & Security'],
    ['Konten & Pemasaran', 'Content & Marketing'],
  ],
  'katalog-whatsapp': [
    ['Katalog & Produk', 'Catalogue & Products'],
    ['Order & Transaksi', 'Orders & Transactions'],
    ['Operasional & Pencatatan', 'Operations & Records'],
    ['Pemasaran', 'Marketing'],
    ['Integrasi & Notifikasi', 'Integrations & Notifications'],
  ],
  'jasa-ai': [
    ['Asisten & Chat', 'Assistant & Chat'],
    ['Data & Pengetahuan', 'Data & Knowledge'],
    ['Transaksi & Booking', 'Transactions & Booking'],
    ['Konten & Pemasaran', 'Content & Marketing'],
    ['Analitik & Prospek', 'Analytics & Leads'],
    ['Integrasi', 'Integrations'],
  ],
  'optimasi-seo': [
    ['Teknis & Struktur', 'Technical & Structure'],
    ['Konten', 'Content'],
    ['Lokal & Kota', 'Local & Cities'],
    ['Analitik & Laporan', 'Analytics & Reports'],
    ['Pemasaran & Otoritas', 'Marketing & Authority'],
  ],
  'google-bisnis': [
    ['Profil & Informasi', 'Profile & Information'],
    ['Konten & Posting', 'Content & Posts'],
    ['Ulasan & Reputasi', 'Reviews & Reputation'],
    ['Lokal & Landing', 'Local & Landing'],
    ['Analitik & Iklan', 'Analytics & Ads'],
  ],
};

/** Indeks kategori modul inti per slug (id -> indeks KATEGORI_PER_SLUG). */
const PETA_KATEGORI: Record<string, Record<string, number>> = {
  'company-profile': {
    'halaman-1-3': 0, 'responsif-hp': 0, 'wa-form-kontak': 2, 'peta-lokasi': 0,
    'seo-dasar': 3, 'bantuan-domain': 5, 'halaman-7': 0, 'katalog-sederhana': 0,
    'blog-artikel': 0, 'galeri-testimoni': 0, 'cms': 2, 'modul-rekrutmen': 2,
    'modul-booking': 1, 'pembayaran-online': 1, 'multi-bahasa': 0,
    'halaman-layanan-kota': 0, 'katalog-order-wa': 1, 'halaman-promo': 3,
    'asisten-ai': 4, 'analitik-panduan': 3,
  },
  'toko-online': {
    'katalog-kategori': 0, 'detail-produk': 0, 'keranjang': 1, 'order-wa-rapi': 1,
    'halaman-promo': 4, 'responsif-hp': 0, 'checkout-qris': 1, 'dashboard-admin': 2,
    'stok-sederhana': 2, 'integrasi-marketplace': 5, 'multi-cabang-gudang': 2,
    'akun-kupon': 3, 'multi-bahasa': 0, 'ongkir-otomatis': 1,
    'laporan-penjualan': 2, 'poin-loyalitas': 3, 'chat-ai-produk': 5,
    'flash-sale': 4, 'blog-artikel': 4, 'notifikasi-pesanan': 2,
  },
  'sistem-kasir': {
    'kasir-1-outlet': 0, 'data-produk-layanan': 1, 'transaksi-struk': 0,
    'riwayat-laporan-harian': 4, 'satu-akun': 2, 'stok-mutasi': 1,
    'dashboard-laporan': 4, 'pelanggan-multiakun': 3, 'multi-outlet': 2,
    'offline-sinkron': 6, 'pembelian-supplier': 1, 'manajemen-meja': 0,
    'layar-dapur': 0, 'laporan-laba': 4, 'pembayaran-qris': 0, 'shift-kasir': 2,
    'member-poin': 3, 'absensi-karyawan': 2, 'pelatihan': 2, 'barcode-label': 1,
  },
  'sistem-booking': {
    'halaman-layanan-jadwal': 0, 'form-booking': 0, 'konfirmasi-wa': 5,
    'pencatatan-booking': 2, 'dashboard-jadwal': 2, 'dp-online': 1,
    'pengingat': 5, 'multi-cabang': 2, 'multi-staf-ruangan': 0,
    'member-paket-sesi': 3, 'pembayaran-lunas': 1, 'aturan-dp-batal': 0,
    'laporan-booking': 2, 'paket-promo': 4, 'sinkron-kalender': 5,
    'kupon-promo': 4, 'profil-staf': 3, 'ulasan-pelanggan': 3,
  },
  'perbaikan-bug': {
    'pemeriksaan-penyebab': 0, 'perbaikan-1-bug': 0, 'uji-ulang': 0,
    'fitur-kecil': 1, 'bug-terkait': 0, 'fitur-dashboard': 1, 'integrasi-api': 3,
    'fitur-katalog': 1, 'pembayaran-online': 2, 'cms': 1, 'redesign-utama': 5,
    'fitur-laporan': 1, 'multi-bahasa': 5, 'form-database': 2,
    'optimasi-kecepatan': 4, 'keamanan-backup': 4, 'migrasi-hosting': 0,
  },
  'katalog-whatsapp': {
    'katalog-1-halaman': 0, 'produk-kategori-harga': 0, 'order-wa-otomatis': 1,
    'pencatatan-order': 2, 'halaman-promo': 3, 'template-chat': 4,
    'dashboard-katalog': 2, 'keranjang-multi': 1, 'laporan-penjualan': 2,
    'rencana-promosi': 3, 'stok-sederhana': 2, 'notifikasi-order': 4,
    'blog-artikel': 3, 'cari-filter': 0, 'kupon-promo': 3,
    'testimoni-faq': 3, 'halaman-cabang': 0,
  },
  'jasa-ai': {
    'asisten-ai-data': 0, 'penyiapan-data-dasar': 1, 'lanjut-wa': 0,
    'katalog-ditanya': 2, 'rekomendasi-produk': 2, 'pencatatan-prospek': 4,
    'ai-whatsapp': 0, 'order-via-ai': 2, 'booking-via-ai': 2,
    'otomasi-konten': 3, 'voice-note': 0, 'data-besar': 1,
    'dashboard-pertanyaan': 4, 'multi-bahasa': 0, 'integrasi-crm': 5,
    'analitik-percakapan': 4,
  },
  'optimasi-seo': {
    'audit-teknis': 0, 'meta-5-halaman': 0, 'heading-internal': 0,
    'sitemap-robots': 0, 'laporan-prioritas': 3, 'halaman-12': 0,
    'peta-kata-kunci': 1, 'struktur-schema': 0, 'laporan-rekomendasi': 3,
    'artikel-seo': 1, 'arsitektur-konten': 1, 'halaman-kota': 2,
    'rencana-konten-90': 1, 'perbaikan-teknis': 0, 'audit-kecepatan': 0,
    'audit-kompetitor': 4, 'penyebutan-lokal': 2,
    'optimasi-google-bisnis': 2, 'schema-lanjutan': 0,
  },
  'google-bisnis': {
    'audit-profil': 0, 'buat-klaim-profil': 0, 'kategori-jam': 0,
    'kontak-telepon-rute': 0, 'deskripsi-foto-awal': 1, 'panduan-ulasan': 2,
    'posting-4': 1, 'layanan-unggulan': 0, 'template-ulasan': 2,
    'foto-deskripsi': 1, 'wa-tautan': 0, 'foto-360': 1, 'landing-lokal': 3,
    'multi-lokasi': 3, 'posting-berkala': 1, 'katalog-google': 0,
    'kampanye-ulasan-qr': 2, 'kelola-ulasan': 2, 'kategori-lanjutan': 0,
    'kelola-tanyajawab': 2, 'analitik-profil': 4,
  },
};

type BarisLengkap = [string, string, string, number, number];
const MODUL_LENGKAP: Record<string, BarisLengkap[]> = {
  'company-profile': [
    ['halaman-portofolio', 'Halaman portofolio / proyek + detail', 'Portfolio / project pages with details', 600000, 0],
    ['halaman-tim', 'Halaman tim / struktur organisasi', 'Team / organization pages', 500000, 0],
    ['faq-accordion', 'FAQ interaktif', 'Interactive FAQ', 400000, 0],
    ['unduhan-dokumen', 'Unduhan katalog / brosur PDF', 'Catalogue / brochure PDF downloads', 400000, 0],
    ['galeri-video', 'Galeri video / embed YouTube', 'Video gallery / YouTube embeds', 500000, 0],
    ['halaman-cabang', 'Halaman cabang / lokasi (per lokasi)', 'Branch / location pages (per location)', 600000, 0],
    ['form-penawaran', 'Formulir minta penawaran + estimasi', 'Quotation request form', 750000, 1],
    ['invoice-online', 'Invoice online + tautan bayar', 'Online invoices + payment links', 750000, 1],
    ['dp-cicilan', 'DP + cicilan pembayaran proyek', 'Down-payment + instalment payments', 1000000, 1],
    ['dashboard-leads', 'Dashboard leads / prospek masuk', 'Incoming leads dashboard', 1000000, 2],
    ['notifikasi-form', 'Notifikasi form ke WhatsApp + email', 'Form notifications to WhatsApp + email', 400000, 2],
    ['manajemen-dokumen', 'Manajemen dokumen / sertifikat', 'Document / certificate management', 500000, 2],
    ['testimoni-video', 'Testimoni video pelanggan', 'Customer video testimonials', 600000, 3],
    ['popup-promo', 'Pop-up promo / pengumuman', 'Promo / announcement pop-up', 400000, 3],
    ['pixel-analitik-iklan', 'Meta Pixel + Google Analytics', 'Meta Pixel + Google Analytics', 500000, 3],
    ['seo-lanjutan', 'SEO lanjutan halaman layanan', 'Advanced service-page SEO', 750000, 3],
    ['integrasi-crm', 'Integrasi CRM prospek', 'Lead CRM integration', 750000, 4],
    ['spreadsheet-leads', 'Leads otomatis ke spreadsheet', 'Leads auto-sent to a spreadsheet', 500000, 4],
    ['live-chat-wa', 'Live chat + tombol WhatsApp melayang', 'Live chat + floating WhatsApp button', 600000, 4],
    ['backup-otomatis', 'Backup otomatis berkala', 'Scheduled automatic backups', 500000, 5],
    ['keamanan-admin', 'Keamanan login admin (2FA)', 'Admin login security (2FA)', 600000, 5],
    ['perawatan-website', 'Perawatan website (setup + panduan)', 'Website maintenance (setup + guide)', 500000, 5],
  ],
  'toko-online': [
    ['varian-produk', 'Varian produk (ukuran / warna / rasa)', 'Product variants (size / colour / flavour)', 750000, 0],
    ['foto-360-produk', 'Foto produk 360 / zoom detail', '360 product photos / detail zoom', 600000, 0],
    ['bundling-produk', 'Bundling / paket produk', 'Product bundles / packages', 750000, 0],
    ['preorder', 'Pre-order produk', 'Product pre-orders', 600000, 0],
    ['harga-grosir', 'Harga grosir bertingkat', 'Tiered wholesale pricing', 750000, 0],
    ['cod', 'COD + verifikasi alamat', 'Cash on delivery + address verification', 600000, 1],
    ['cicilan-paylater', 'Cicilan / paylater', 'Instalments / pay-later', 1000000, 1],
    ['invoice-otomatis', 'Invoice + struk otomatis', 'Automatic invoices + receipts', 500000, 1],
    ['retur-refund', 'Retur + refund terkelola', 'Managed returns + refunds', 1000000, 2],
    ['label-pengiriman', 'Cetak label pengiriman + resi', 'Shipping labels + tracking numbers', 600000, 2],
    ['peringatan-stok', 'Peringatan stok menipis', 'Low-stock alerts', 400000, 2],
    ['multi-admin-hak-akses', 'Multi-admin + hak akses', 'Multi-admin + access rights', 750000, 2],
    ['wishlist', 'Wishlist pelanggan', 'Customer wishlists', 500000, 3],
    ['ulasan-produk', 'Ulasan + rating produk', 'Product reviews + ratings', 600000, 3],
    ['referral', 'Program referral pelanggan', 'Customer referral program', 750000, 3],
    ['email-promo', 'Email / broadcast promo pelanggan', 'Customer promo email / broadcasts', 750000, 4],
    ['landing-iklan', 'Landing page iklan produk', 'Product ad landing pages', 600000, 4],
    ['pixel-iklan', 'Meta Pixel + katalog iklan', 'Meta Pixel + ad catalogue', 600000, 4],
    ['integrasi-erp', 'Integrasi ERP / akuntansi', 'ERP / accounting integration', 2000000, 5],
    ['api-toko', 'API toko untuk aplikasi lain', 'Store API for other apps', 1500000, 5],
    ['backup-keamanan', 'Backup + keamanan toko', 'Store backup + security', 600000, 6],
    ['audit-kecepatan', 'Audit + optimasi kecepatan toko', 'Store speed audit + optimization', 600000, 6],
  ],
  'sistem-kasir': [
    ['split-bill', 'Split bill / gabung meja', 'Split bills / merge tables', 750000, 0],
    ['antrian-pesanan', 'Nomor antrian pesanan', 'Order queue numbers', 600000, 0],
    ['diskon-promo-kasir', 'Diskon + promo kasir terjadwal', 'Scheduled till discounts + promos', 600000, 0],
    ['harga-member-otomatis', 'Harga member otomatis', 'Automatic member pricing', 500000, 0],
    ['stok-opname', 'Stok opname + selisih', 'Stock-taking + variance', 750000, 1],
    ['resep-bahan', 'Resep / bahan baku per menu (HPP)', 'Recipes / ingredients per menu (COGS)', 1250000, 1],
    ['peringatan-kedaluwarsa', 'Peringatan kedaluwarsa stok', 'Stock expiry alerts', 500000, 1],
    ['jadwal-karyawan', 'Jadwal shift karyawan', 'Employee shift schedules', 750000, 2],
    ['komisi-penjualan', 'Komisi penjualan karyawan', 'Employee sales commissions', 750000, 2],
    ['kas-kecil', 'Kas kecil + pengeluaran operasional', 'Petty cash + operating expenses', 600000, 2],
    ['piutang-pelanggan', 'Piutang pelanggan / bon', 'Customer receivables / tabs', 750000, 3],
    ['voucher-kupon', 'Voucher + kupon belanja', 'Shopping vouchers + coupons', 600000, 3],
    ['laporan-pajak', 'Laporan pajak penjualan', 'Sales tax reports', 1000000, 4],
    ['dashboard-owner-hp', 'Dashboard owner di HP (real-time)', 'Owner dashboard on phone (real-time)', 1000000, 4],
    ['ekspor-akuntansi', 'Ekspor ke akuntansi / spreadsheet', 'Export to accounting / spreadsheets', 600000, 5],
    ['integrasi-toko-online', 'Integrasi toko online (stok sama)', 'Online store integration (shared stock)', 1750000, 5],
    ['printer-dapur', 'Printer dapur / bar terpisah', 'Separate kitchen / bar printers', 600000, 5],
    ['audit-log', 'Audit log aktivitas kasir', 'Cashier activity audit log', 600000, 6],
    ['backup-cloud', 'Backup cloud otomatis', 'Automatic cloud backups', 500000, 6],
    ['pin-otorisasi', 'PIN otorisasi void / diskon', 'Authorization PIN for voids / discounts', 500000, 6],
  ],
  'sistem-booking': [
    ['daftar-tunggu', 'Daftar tunggu (waiting list)', 'Waiting list', 600000, 0],
    ['jadwal-libur', 'Jadwal libur / tutup khusus', 'Holiday / special closure schedules', 400000, 0],
    ['kapasitas-kelas', 'Kapasitas kelas / grup', 'Class / group capacity', 750000, 0],
    ['booking-berulang', 'Booking berulang (mingguan)', 'Recurring bookings (weekly)', 750000, 0],
    ['reschedule-mandiri', 'Reschedule mandiri pelanggan', 'Customer self-rescheduling', 600000, 0],
    ['refund-dp', 'Refund DP terkelola', 'Managed down-payment refunds', 600000, 1],
    ['voucher-booking', 'Voucher / gift card booking', 'Booking vouchers / gift cards', 600000, 1],
    ['laporan-staf', 'Laporan kinerja staf', 'Staff performance reports', 600000, 2],
    ['komisi-staf', 'Komisi staf per layanan', 'Staff commission per service', 750000, 2],
    ['catatan-pelanggan', 'Catatan riwayat pelanggan', 'Customer history notes', 500000, 3],
    ['ulang-tahun-promo', 'Promo ulang tahun pelanggan', 'Customer birthday promos', 500000, 4],
    ['landing-promo-layanan', 'Landing promo layanan', 'Service promo landing pages', 600000, 4],
    ['pengingat-email', 'Pengingat email + kalender', 'Email + calendar reminders', 400000, 5],
    ['notifikasi-admin-wa', 'Notifikasi booking ke admin WhatsApp', 'Booking notifications to admin WhatsApp', 400000, 5],
    ['integrasi-crm', 'Integrasi CRM pelanggan', 'Customer CRM integration', 750000, 5],
    ['ulasan-otomatis', 'Minta ulasan otomatis selesai layanan', 'Automatic review requests after service', 500000, 5],
  ],
  'perbaikan-bug': [
    ['pemulihan-website', 'Pemulihan website rusak / terhack', 'Broken / hacked website recovery', 1250000, 0],
    ['perbaikan-mobile', 'Perbaikan tampilan HP menyeluruh', 'Full mobile-layout fixes', 750000, 0],
    ['perbaikan-form', 'Perbaikan formulir + email masuk', 'Form + incoming-email fixes', 500000, 0],
    ['modul-booking', 'Modul booking / reservasi', 'Booking / reservation module', 1500000, 1],
    ['modul-rekrutmen', 'Modul rekrutmen + lamaran', 'Recruitment + application module', 1750000, 1],
    ['akun-pengguna', 'Akun pengguna + login', 'User accounts + login', 1250000, 1],
    ['keranjang-checkout', 'Keranjang + checkout toko', 'Store cart + checkout', 1750000, 2],
    ['ongkir-otomatis', 'Ongkir otomatis ekspedisi', 'Automatic courier shipping rates', 1000000, 2],
    ['integrasi-wa', 'Integrasi WhatsApp notifikasi', 'WhatsApp notification integration', 750000, 3],
    ['integrasi-crm', 'Integrasi CRM / spreadsheet', 'CRM / spreadsheet integration', 750000, 3],
    ['sinkron-marketplace', 'Sinkron marketplace', 'Marketplace sync', 2000000, 3],
    ['ssl-keamanan', 'SSL + pengerasan keamanan', 'SSL + security hardening', 600000, 4],
    ['optimasi-gambar', 'Optimasi gambar + cache', 'Image optimization + caching', 500000, 4],
    ['audit-aksesibilitas', 'Audit aksesibilitas', 'Accessibility audit', 600000, 4],
    ['seo-teknis', 'Perbaikan SEO teknis', 'Technical SEO fixes', 750000, 5],
    ['blog-artikel', 'Blog / artikel', 'Blog / articles', 500000, 5],
    ['landing-iklan', 'Landing page iklan', 'Ad landing pages', 600000, 5],
    ['analitik-pixel', 'Google Analytics + Meta Pixel', 'Google Analytics + Meta Pixel', 500000, 5],
  ],
  'katalog-whatsapp': [
    ['varian-produk', 'Varian produk (ukuran / warna)', 'Product variants (size / colour)', 500000, 0],
    ['produk-unggulan', 'Produk unggulan / terlaris', 'Featured / best-selling products', 300000, 0],
    ['harga-grosir', 'Harga grosir per jumlah', 'Wholesale pricing by quantity', 400000, 0],
    ['preorder', 'Pre-order produk', 'Product pre-orders', 400000, 0],
    ['dp-qris', 'DP / pembayaran QRIS', 'Down-payment / QRIS payment', 750000, 1],
    ['ongkir-manual', 'Ongkir per zona pengiriman', 'Shipping by delivery zone', 400000, 1],
    ['invoice-wa', 'Invoice kirim ke WhatsApp', 'Invoices sent to WhatsApp', 400000, 1],
    ['label-pengiriman', 'Label pengiriman siap cetak', 'Print-ready shipping labels', 400000, 2],
    ['multi-admin', 'Multi-admin katalog', 'Multi-admin catalogue', 500000, 2],
    ['broadcast-promo', 'Broadcast promo pelanggan', 'Customer promo broadcasts', 600000, 3],
    ['landing-iklan', 'Landing page iklan produk', 'Product ad landing pages', 500000, 3],
    ['pixel-iklan', 'Meta Pixel katalog', 'Catalogue Meta Pixel', 400000, 3],
    ['chat-ai-katalog', 'Chat AI jawab katalog', 'AI chat answering the catalogue', 750000, 4],
    ['spreadsheet-order', 'Order otomatis ke spreadsheet', 'Orders auto-sent to a spreadsheet', 400000, 4],
    ['pengingat-keranjang', 'Pengingat keranjang belum order', 'Abandoned-cart reminders', 500000, 4],
  ],
  'jasa-ai': [
    ['ai-instagram', 'AI balas DM Instagram', 'AI answering Instagram DMs', 1500000, 0],
    ['ai-telegram', 'AI di Telegram', 'AI on Telegram', 1250000, 0],
    ['serah-terima-manusia', 'Serah-terima ke manusia mulus', 'Smooth handover to a human', 600000, 0],
    ['kepribadian-merek', 'Kepribadian / gaya bahasa merek', 'Brand personality / tone of voice', 500000, 0],
    ['sinkron-data-otomatis', 'Sinkron data katalog otomatis', 'Automatic catalogue data sync', 1000000, 1],
    ['dokumen-pengetahuan', 'Pengetahuan dari dokumen / PDF usaha', 'Knowledge from business documents / PDFs', 1000000, 1],
    ['cek-stok-ai', 'AI cek stok + harga real-time', 'AI checking stock + prices in real time', 1250000, 2],
    ['lacak-pesanan-ai', 'AI lacak status pesanan', 'AI order-status tracking', 1000000, 2],
    ['caption-sosmed', 'Otomasi caption sosmed AI', 'AI social-media caption automation', 750000, 3],
    ['balas-ulasan-ai', 'Draft balas ulasan AI (tinjauan manusia)', 'AI review-reply drafts (human review)', 600000, 3],
    ['skor-prospek', 'Skor prospek otomatis', 'Automatic lead scoring', 750000, 4],
    ['laporan-mingguan-ai', 'Laporan mingguan pertanyaan pelanggan', 'Weekly customer-question reports', 500000, 4],
    ['integrasi-kasir', 'Integrasi data kasir / stok', 'POS / stock data integration', 1500000, 5],
    ['integrasi-kalender', 'Integrasi kalender jadwal', 'Schedule calendar integration', 750000, 5],
    ['api-ai', 'API AI untuk aplikasi lain', 'AI API for other apps', 1500000, 5],
  ],
  'optimasi-seo': [
    ['core-web-vitals', 'Perbaikan Core Web Vitals', 'Core Web Vitals fixes', 750000, 0],
    ['indeks-massal', 'Perbaikan pengindeksan massal', 'Bulk indexing fixes', 600000, 0],
    ['hreflang', 'Hreflang multi-bahasa', 'Multi-language hreflang', 500000, 0],
    ['konten-pilar', 'Konten pilar topik utama', 'Pillar content for core topics', 900000, 1],
    ['penyegaran-konten', 'Penyegaran artikel lama', 'Refreshing old articles', 600000, 1],
    ['faq-schema-konten', 'Konten FAQ per layanan', 'FAQ content per service', 500000, 1],
    ['halaman-area-layanan', 'Halaman area layanan (per 5 area)', 'Service-area pages (per 5 areas)', 900000, 2],
    ['ulasan-lokal', 'Strategi ulasan lokal', 'Local review strategy', 500000, 2],
    ['dashboard-seo', 'Dashboard pantau peringkat kata kunci', 'Keyword-rank tracking dashboard', 600000, 3],
    ['analitik-konversi', 'Analitik konversi dari pencarian', 'Search conversion analytics', 600000, 3],
    ['digital-pr-lokal', 'Digital PR / liputan lokal', 'Digital PR / local coverage', 1000000, 4],
    ['tautan-mitra', 'Tautan mitra usaha relevan', 'Relevant business-partner links', 750000, 4],
    ['optimasi-youtube', 'Optimasi YouTube usaha', 'Business YouTube optimization', 750000, 4],
  ],
  'google-bisnis': [
    ['atribut-layanan', 'Atribut + fasilitas usaha lengkap', 'Complete business attributes + facilities', 200000, 0],
    ['jam-khusus-libur', 'Jam khusus hari libur', 'Special holiday hours', 150000, 0],
    ['menu-daftar-harga', 'Menu / daftar harga di profil', 'Menu / price list on the profile', 300000, 0],
    ['posting-penawaran', 'Posting penawaran / promo berkala', 'Regular offer / promo posts', 350000, 1],
    ['foto-profesional-arahan', 'Arahan + kurasi foto profesional', 'Professional photo direction + curation', 400000, 1],
    ['video-profil', 'Video profil usaha pendek', 'Short business profile video', 600000, 1],
    ['tanggap-keluhan', 'SOP tanggap keluhan ulasan', 'Review-complaint response SOP', 300000, 2],
    ['pantau-ulasan-pesaing', 'Pantau ulasan pesaing area', 'Monitoring area competitor reviews', 300000, 2],
    ['halaman-kota-lokal', 'Halaman kota lokal SEO', 'Local city SEO pages', 750000, 3],
    ['peta-semat-website', 'Peta + ulasan tersemat di website', 'Map + reviews embedded on the website', 400000, 3],
    ['iklan-lokal-google', 'Setup iklan lokal Google', 'Google local ads setup', 750000, 4],
    ['laporan-bulanan', 'Laporan bulanan performa profil', 'Monthly profile performance reports', 350000, 4],
    ['audit-pesaing-lokal', 'Audit pesaing lokal di Maps', 'Local Maps competitor audit', 500000, 4],
  ],
};

/**
 * Addons DI LUAR paket (Amin 24 Des 2026 malam lanjutan):
 * integrasi antar cabang/multi-outlet, akuntansi,
 * pajak/e-Faktur, kurir/ongkir, payment gateway,
 * marketplace, CRM, HRD/absensi, dll — dilengkapi per
 * layanan yang relevan (SEO/Google Bisnis hanya yang
 * nyambung dengan layanannya, tidak dipaksa pajak/
 * akuntansi), harga ideal per modul menurut
 * kompleksitasnya, berkategori sama dengan kategori
 * langkah 3 wizard. Semuanya tingkat 'tambahan':
 * berbayar harga idealnya di paket dasar mana pun,
 * tampil bersama kelompok "Paket layanan lain".
 * Format sama MODUL_LENGKAP:
 * [id, label, labelEn, hargaIdeal, indeksKategori].
 */
const MODUL_ADDONS_LUAR_PAKET: Record<string, BarisLengkap[]> = {
  'company-profile': [
    ['integrasi-antar-cabang', 'Integrasi antar cabang: data cabang, layanan & leads terpusat', 'Inter-branch integration: centralized branch, service & lead data', 1750000, 4],
    ['integrasi-akuntansi', 'Integrasi akuntansi (jurnal invoice & pembayaran)', 'Accounting integration (invoice & payment journals)', 1500000, 4],
    ['pajak-efaktur', 'Pajak + e-Faktur dari invoice website', 'Tax + e-invoicing (e-Faktur) from website invoices', 1250000, 1],
    ['integrasi-kurir-ongkir', 'Integrasi kurir + cek ongkir & lacak resi', 'Courier integration + shipping rates & parcel tracking', 1000000, 4],
    ['payment-gateway-multikanal', 'Payment gateway multi-kanal (QRIS, VA, e-wallet, kartu)', 'Multi-channel payment gateway (QRIS, VA, e-wallets, cards)', 1500000, 1],
    ['sinkron-marketplace', 'Sinkron katalog ke marketplace', 'Catalogue sync to marketplaces', 1750000, 4],
    ['crm-pipeline', 'CRM bawaan: pipeline penjualan + tindak lanjut prospek', 'Built-in CRM: sales pipeline + lead follow-up', 1250000, 4],
    ['hrd-absensi', 'HRD: absensi karyawan + data pegawai', 'HR: employee attendance + staff records', 1250000, 2],
  ],
  'toko-online': [
    ['transfer-antar-cabang', 'Transfer stok antar cabang / antar gudang', 'Stock transfers between branches / warehouses', 1500000, 2],
    ['akuntansi-sinkron', 'Sinkron akuntansi otomatis (penjualan, retur, biaya)', 'Automatic accounting sync (sales, returns, costs)', 1750000, 5],
    ['pajak-efaktur', 'Pajak + e-Faktur / e-Bupot penjualan', 'Tax + sales e-invoicing (e-Faktur / e-Bupot)', 1500000, 5],
    ['integrasi-kurir-lacak', 'Integrasi kurir: pickup, resi otomatis & lacak paket', 'Courier integration: pickup, automatic labels & parcel tracking', 1250000, 5],
    ['payment-gateway-multikanal', 'Payment gateway multi-kanal (QRIS, VA, e-wallet, kartu)', 'Multi-channel payment gateway (QRIS, VA, e-wallets, cards)', 1500000, 1],
    ['marketplace-chat-order', 'Chat & order marketplace terpusat', 'Centralized marketplace chat & orders', 1500000, 5],
    ['crm-pelanggan', 'CRM pelanggan + segmentasi & tindak lanjut', 'Customer CRM + segmentation & follow-up', 1250000, 3],
    ['hrd-absensi-gudang', 'HRD: absensi + jadwal staf toko/gudang', 'HR: attendance + store/warehouse staff schedules', 1000000, 2],
  ],
  'sistem-kasir': [
    ['integrasi-antar-cabang', 'Integrasi antar cabang: harga, stok & laporan terpusat', 'Inter-branch integration: centralized prices, stock & reports', 2000000, 5],
    ['akuntansi-sinkron-otomatis', 'Sinkron akuntansi otomatis per outlet', 'Automatic accounting sync per outlet', 1750000, 5],
    ['pajak-efaktur', 'Pajak + e-Faktur dari transaksi kasir', 'Tax + e-invoicing (e-Faktur) from POS transactions', 1500000, 4],
    ['integrasi-kurir-delivery', 'Integrasi kurir / delivery order + lacak pengiriman', 'Courier / delivery-order integration + delivery tracking', 1250000, 5],
    ['payment-gateway-multikanal', 'Payment gateway multi-kanal di kasir (QRIS, VA, e-wallet, kartu)', 'Multi-channel payment gateway at the till (QRIS, VA, e-wallets, cards)', 1500000, 0],
    ['sinkron-marketplace', 'Sinkron penjualan marketplace ke kasir & stok', 'Marketplace sales sync to POS & stock', 1750000, 5],
    ['crm-pelanggan', 'CRM pelanggan + riwayat belanja & tindak lanjut', 'Customer CRM + purchase history & follow-up', 1250000, 3],
    ['hrd-payroll', 'HRD: payroll + slip gaji dari absensi & komisi', 'HR: payroll + payslips from attendance & commissions', 1500000, 2],
  ],
  'sistem-booking': [
    ['integrasi-antar-cabang', 'Integrasi antar cabang: jadwal, staf & pelanggan terpusat', 'Inter-branch integration: centralized schedules, staff & customers', 1750000, 5],
    ['integrasi-akuntansi', 'Integrasi akuntansi (pendapatan booking & DP)', 'Accounting integration (booking revenue & down-payments)', 1250000, 5],
    ['pajak-efaktur', 'Pajak + e-Faktur layanan', 'Tax + service e-invoicing (e-Faktur)', 1000000, 1],
    ['payment-gateway-multikanal', 'Payment gateway multi-kanal (QRIS, VA, e-wallet, kartu)', 'Multi-channel payment gateway (QRIS, VA, e-wallets, cards)', 1250000, 1],
    ['sinkron-marketplace-booking', 'Sinkron kanal booking / marketplace layanan', 'Booking-channel / service-marketplace sync', 1500000, 5],
    ['crm-pelanggan-lanjutan', 'CRM pelanggan: riwayat, pengingat & tindak lanjut', 'Customer CRM: history, reminders & follow-up', 1000000, 3],
    ['hrd-absensi-staf', 'HRD: absensi + jadwal & cuti staf', 'HR: staff attendance + schedules & leave', 1000000, 2],
    ['integrasi-kurir-antarjemput', 'Integrasi kurir antar-jemput / pengiriman rental', 'Courier integration for pickup / rental delivery', 750000, 5],
  ],
  'perbaikan-bug': [
    ['integrasi-antar-cabang', 'Integrasi antar cabang / multi-outlet', 'Inter-branch / multi-outlet integration', 2000000, 3],
    ['dashboard-multi-cabang', 'Dashboard multi-cabang terpusat', 'Centralized multi-branch dashboard', 1750000, 1],
    ['integrasi-akuntansi', 'Integrasi akuntansi (jurnal penjualan & pembayaran)', 'Accounting integration (sales & payment journals)', 1500000, 3],
    ['pajak-efaktur', 'Pajak + e-Faktur dari transaksi', 'Tax + e-invoicing (e-Faktur) from transactions', 1500000, 2],
    ['integrasi-kurir', 'Integrasi kurir: ongkir, resi & lacak paket', 'Courier integration: shipping rates, labels & parcel tracking', 1250000, 3],
    ['payment-gateway-multikanal', 'Payment gateway multi-kanal (QRIS, VA, e-wallet, kartu)', 'Multi-channel payment gateway (QRIS, VA, e-wallets, cards)', 1500000, 2],
    ['crm-pipeline', 'Modul CRM pipeline pelanggan', 'Customer CRM pipeline module', 1500000, 1],
    ['hrd-absensi', 'Modul HRD: absensi + data karyawan', 'HR module: attendance + employee records', 1500000, 1],
  ],
  'katalog-whatsapp': [
    ['integrasi-antar-cabang', 'Integrasi antar cabang: katalog & stok per cabang', 'Inter-branch integration: catalogue & stock per branch', 1000000, 4],
    ['integrasi-akuntansi', 'Integrasi akuntansi dari order WhatsApp', 'Accounting integration from WhatsApp orders', 1000000, 4],
    ['pajak-efaktur', 'Pajak + e-Faktur dari order', 'Tax + e-invoicing (e-Faktur) from orders', 750000, 1],
    ['integrasi-kurir-lacak', 'Integrasi kurir: pickup, resi & lacak paket', 'Courier integration: pickup, labels & parcel tracking', 750000, 4],
    ['payment-gateway-multikanal', 'Payment gateway multi-kanal (QRIS, VA, e-wallet)', 'Multi-channel payment gateway (QRIS, VA, e-wallets)', 1000000, 1],
    ['sinkron-marketplace', 'Sinkron katalog & stok ke marketplace', 'Catalogue & stock sync to marketplaces', 1250000, 4],
    ['crm-pelanggan', 'CRM pelanggan WhatsApp + tindak lanjut', 'WhatsApp customer CRM + follow-up', 750000, 2],
    ['hrd-absensi', 'HRD: absensi admin / staf toko', 'HR: admin / store staff attendance', 600000, 2],
  ],
  'jasa-ai': [
    ['ai-antar-cabang', 'AI data antar cabang (stok, jadwal, layanan per cabang)', 'AI with inter-branch data (stock, schedules, services per branch)', 1500000, 5],
    ['ai-akuntansi', 'Integrasi akuntansi: AI tanya invoice, piutang & status pembayaran', 'Accounting integration: AI answering invoices, receivables & payment status', 1250000, 5],
    ['ai-pajak-efaktur', 'AI bantu cek status e-Faktur / dokumen pajak', 'AI helping check e-Faktur / tax document status', 1000000, 5],
    ['ai-kurir', 'AI lacak kurir & status pengiriman pelanggan', 'AI courier & customer delivery-status tracking', 1000000, 2],
    ['ai-payment-gateway', 'AI kirim tautan bayar payment gateway', 'AI sending payment-gateway payment links', 1250000, 2],
    ['ai-marketplace', 'AI balas chat marketplace', 'AI answering marketplace chats', 1500000, 0],
    ['ai-crm-tindak-lanjut', 'AI tindak lanjut CRM otomatis', 'Automatic AI CRM follow-up', 1000000, 4],
    ['ai-hrd-absensi', 'AI HRD: absensi, jadwal & cuti karyawan', 'AI HR: employee attendance, schedules & leave', 1250000, 5],
  ],
  // Harga ideal modul SEO per bulan, mengikuti periode paketnya.
  'optimasi-seo': [
    ['seo-multi-cabang', 'SEO multi-cabang / multi-lokasi terpusat', 'Centralized multi-branch / multi-location SEO', 900000, 2],
    ['crm-prospek-organik', 'Integrasi CRM prospek dari pencarian organik', 'CRM integration for organic-search leads', 600000, 3],
    ['optimasi-marketplace', 'Optimasi listing marketplace dari kata kunci pencarian', 'Marketplace listing optimization from search keywords', 750000, 4],
    ['analitik-pendapatan-organik', 'Analitik pendapatan organik per layanan/kota', 'Organic revenue analytics per service/city', 750000, 3],
    ['seo-booking-katalog', 'SEO halaman booking / katalog transaksi', 'SEO for booking / transactional catalogue pages', 750000, 0],
  ],
  'google-bisnis': [
    ['dashboard-multi-cabang', 'Dashboard multi-cabang: profil, ulasan & performa terpusat', 'Multi-branch dashboard: centralized profiles, reviews & performance', 750000, 4],
    ['crm-leads-maps', 'CRM leads dari Google Maps (telepon, rute, chat)', 'CRM for Google Maps leads (calls, directions, chats)', 600000, 4],
    ['integrasi-booking-katalog', 'Integrasi booking / katalog dari profil Google', 'Booking / catalogue integration from the Google profile', 600000, 3],
    ['sinkron-marketplace-lokal', 'Sinkron katalog ke marketplace lokal', 'Catalogue sync to local marketplaces', 600000, 3],
    ['tautan-bayar-landing', 'Tautan bayar / payment gateway di landing lokal', 'Payment link / payment gateway on the local landing page', 500000, 3],
  ],
};

for (const [slug, daftar] of Object.entries(modulKalkulatorPerSlug)) {
  const kategori = KATEGORI_PER_SLUG[slug] ?? [];
  const peta = PETA_KATEGORI[slug] ?? {};
  for (const md of daftar) {
    const [kat, katEn] = kategori[peta[md.id] ?? 0] ?? ['Lainnya', 'Other'];
    md.kategori = kat;
    md.kategoriEn = katEn;
  }
  for (const [id, label, labelEn, hargaIdeal, idxKat] of [
    ...(MODUL_LENGKAP[slug] ?? []),
    ...(MODUL_ADDONS_LUAR_PAKET[slug] ?? []),
  ]) {
    const [kat, katEn] = kategori[idxKat] ?? ['Lainnya', 'Other'];
    daftar.push({
      id, label, labelEn, tingkat: 'tambahan', hargaIdeal,
      kategori: kat, kategoriEn: katEn,
    });
  }
  // Urutan tampil langkah modul: per kategori, di dalam
  // kategori spek Basic dulu, lalu Standard, lalu tambahan.
  const urutTingkat = { basic: 0, standard: 1, tambahan: 2 } as const;
  const idxKategori = (md: ModulTambahan) =>
    Math.max(0, kategori.findIndex(([kat]) => kat === md.kategori));
  daftar.sort((a, b) =>
    idxKategori(a) - idxKategori(b) || urutTingkat[a.tingkat] - urutTingkat[b.tingkat]);
}



/**
 * Harga jasa bangun sistem hasil riset 25 Des 2026
 * (patokan agensi/freelancer Indonesia sekali jadi,
 * BUKAN SaaS; bulanan = jasa kelola) — diterapkan ke
 * daftar cadangan di atas supaya fallback kode sinkron
 * persis dengan site_content.kalkulatorLayanan.
 * UBAH_HARGA_JASA: [slug, harga|null, judul|null,
 * judulEn|null, akhiranPeriode|null, deskripsi,
 * deskripsiEn]. ADDON_BARU_HARGA_JASA: [slug, judul,
 * judulEn, harga, kategori, kategoriEn,
 * akhiranPeriode, deskripsi, deskripsiEn] — slug unik
 * global, semuanya tingkat 'tambahan'.
 */
type BarisUbahJasa = [string, number | null, string | null, string | null, string | null, string, string];
type BarisBaruJasa = [string, string, string, number, string, string, string, string, string];
const UBAH_HARGA_JASA: Record<string, BarisUbahJasa[]> = {
  "company-profile": [
    ["blog-artikel", 750000, null, null, null, "Blog + CMS sederhana sekali jadi.", "Simple blog + CMS, one-time build."],
    ["galeri-testimoni", 750000, null, null, null, "", ""],
    ["multi-bahasa", 1500000, null, null, null, "Multi-bahasa ID+EN hingga 10 halaman, terjemahan dari klien.", "Indonesian + English for up to 10 pages, translation supplied by client."],
    ["modul-booking", null, "Modul booking / reservasi online 1 lokasi (ringan)", "Online booking / reservation module, 1 location (light)", null, "Harga modul tambahan di fondasi sistem yang sudah ada, sekali jadi; bukan bangun sistem custom dari nol.", "Price for an add-on module on an existing system foundation, one-time build; not a from-scratch custom system."],
    ["modul-rekrutmen", null, null, null, null, "Halaman karir + form lamaran + daftar pelamar. AI screening CV terpisah.", "Careers page + application form + applicant list. AI CV screening is separate."],
    ["crm-pipeline", null, "Database pelanggan & leads (bukan CRM pipeline)", "Customer & lead database (not a CRM pipeline)", null, "Harga ini hanya database pelanggan & leads. CRM kontak/pipeline ada di addon terpisah.", "This price covers a customer & lead database only. Contact/pipeline CRM is a separate add-on."],
    ["integrasi-akuntansi", null, "Ekspor jurnal akuntansi / CSV dari invoice website", "Accounting journal / CSV export from website invoices", null, "Harga ini hanya ekspor jurnal/CSV. Integrasi akuntansi 1 arah ada di addon terpisah.", "This price covers journal/CSV export only. One-way accounting integration is a separate add-on."],
    ["pajak-efaktur", 2000000, "Ekspor pajak / e-Faktur format Coretax dari invoice website", "Tax / e-Faktur Coretax-format export from website invoices", null, "Ekspor format Coretax, bukan integrasi langsung. Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Coretax-format export, not direct integration. Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["sinkron-marketplace", 3000000, "Sinkron katalog ke marketplace via connector (1 kanal)", "Catalogue sync to a marketplace via connector (1 channel)", null, "Via connector 1 kanal. Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Via a connector, 1 channel. Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["asisten-ai", 1500000, "Setup AI ringan website (prompt/FAQ/template)", "Light website AI setup (prompts/FAQ/templates)", null, "Setup ringan, bukan chatbot WhatsApp knowledge lengkap. Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Light setup, not a full WhatsApp knowledge chatbot. Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["analitik-panduan", 500000, "Setup Google Analytics 4 + Search Console (dasar)", "Google Analytics 4 + Search Console setup (basic)", null, "", ""],
    ["perawatan-website", null, "Perawatan website: setup + panduan (sekali)", "Website maintenance: setup + guide (one-time)", null, "", ""],
  ],
  "toko-online": [
    ["blog-artikel", 750000, null, null, null, "", ""],
    ["multi-bahasa", 1500000, null, null, null, "Multi-bahasa ID+EN hingga 10 halaman, terjemahan dari klien.", "Indonesian + English for up to 10 pages, translation supplied by client."],
    ["cod", 500000, "COD manual + verifikasi alamat", "Manual COD + address verification", null, "", ""],
    ["preorder", null, "Pre-order sederhana", "Simple pre-orders", null, "", ""],
    ["akun-kupon", 1500000, "Akun pelanggan + membership dasar", "Customer accounts + basic membership", null, "Harga modul tambahan di fondasi sistem yang sudah ada, sekali jadi; bukan bangun sistem custom dari nol.", "Price for an add-on module on an existing system foundation, one-time build; not a from-scratch custom system."],
    ["poin-loyalitas", null, "Poin loyalitas sederhana", "Simple loyalty points", null, "", ""],
    ["multi-cabang-gudang", null, "Multi-cabang / multi-gudang sederhana", "Simple multi-branch / multi-warehouse", null, "", ""],
    ["integrasi-marketplace", 3000000, "Integrasi marketplace via connector (1 kanal: stok + pesanan)", "Marketplace integration via connector (1 channel: stock + orders)", null, "Via connector 1 kanal, bukan API langsung. Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Via a connector, 1 channel, not direct API. Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["akuntansi-sinkron", null, "Ekspor jurnal akuntansi / CSV (penjualan, retur, biaya)", "Accounting journal / CSV export (sales, returns, costs)", null, "Harga ini hanya ekspor jurnal/CSV. Integrasi 1 arah ada di addon terpisah.", "This price covers journal/CSV export only. One-way integration is a separate add-on."],
    ["integrasi-erp", null, "Ekspor data ke ERP / akuntansi (file terjadwal)", "Data export to ERP / accounting (scheduled files)", null, "", ""],
    ["pajak-efaktur", 2000000, "Ekspor pajak / e-Faktur format Coretax penjualan", "Sales tax / e-Faktur Coretax-format export", null, "Ekspor format Coretax, bukan integrasi langsung. Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Coretax-format export, not direct integration. Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["crm-pelanggan", null, "Database pelanggan & leads (bukan CRM pipeline)", "Customer & lead database (not a CRM pipeline)", null, "Harga ini hanya database pelanggan & leads.", "This price covers a customer & lead database only."],
    ["integrasi-kurir-lacak", 1500000, "Ongkir multi-kurir + resi & lacak paket", "Multi-courier shipping + labels & parcel tracking", null, "Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["chat-ai-produk", 1500000, "Setup AI ringan rekomendasi produk (prompt/FAQ/template)", "Light AI product-recommendation setup (prompts/FAQ/templates)", null, "Setup ringan, bukan chatbot WhatsApp knowledge lengkap. Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Light setup, not a full WhatsApp knowledge chatbot. Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["checkout-qris", null, null, null, null, "Payment gateway multi-metode. Fee gateway terpisah.", "Multi-method payment gateway. Gateway fees are separate."],
    ["ongkir-otomatis", null, null, null, null, "Cek tarif ongkir otomatis. Biaya provider terpisah bila ada.", "Automatic shipping-rate lookup. Provider costs are separate where applicable."],
  ],
  "sistem-kasir": [
    ["absensi-karyawan", 1500000, "Absensi karyawan GPS / selfie", "Employee attendance with GPS / selfie", null, "", ""],
    ["resep-bahan", 1500000, null, null, null, "", ""],
    ["crm-pelanggan", 1500000, "CRM pelanggan sederhana + riwayat belanja", "Simple customer CRM + purchase history", null, "Harga modul tambahan di fondasi sistem yang sudah ada, sekali jadi; bukan bangun sistem custom dari nol.", "Price for an add-on module on an existing system foundation, one-time build; not a from-scratch custom system."],
    ["offline-sinkron", 1750000, "Mode offline dasar + sinkron saat online", "Basic offline mode + sync when back online", null, "", ""],
    ["integrasi-antar-cabang", 2500000, null, null, null, "", ""],
    ["akuntansi-sinkron-otomatis", null, "Ekspor jurnal akuntansi / CSV per outlet", "Accounting journal / CSV export per outlet", null, "Harga ini hanya ekspor jurnal/CSV. Modul akuntansi ada di addon terpisah.", "This price covers journal/CSV export only. Accounting modules are separate add-ons."],
    ["sinkron-marketplace", 3000000, "Sinkron marketplace via connector ke kasir & stok (1 kanal)", "Marketplace sync via connector to POS & stock (1 channel)", null, "Via connector, bukan API langsung. Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Via a connector, not direct API. Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["pajak-efaktur", 2000000, "Ekspor pajak / e-Faktur format Coretax dari transaksi kasir", "Tax / e-Faktur Coretax-format export from POS transactions", null, "Ekspor format Coretax, bukan integrasi langsung. Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Coretax-format export, not direct integration. Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["hrd-payroll", null, "HRD: payroll sederhana + slip gaji dari absensi & komisi", "Simple payroll + payslips from attendance & commissions", null, "Payroll sederhana; BPJS/PPh 21/lembur kompleks terpisah.", "Simple payroll; complex BPJS/PPh 21/overtime is separate."],
    ["multi-outlet", null, null, null, null, "Modul multi-outlet di fondasi existing; cabang tambahan per cabang terpisah.", "Multi-outlet module on the existing foundation; extra branches are priced per branch."],
    ["barcode-label", null, null, null, null, "Barcode + cetak label harga.", "Barcodes + price-label printing."],
  ],
  "sistem-booking": [
    ["multi-staf-ruangan", 1500000, null, null, null, "", ""],
    ["member-paket-sesi", 1750000, null, null, null, "", ""],
    ["dp-online", 1000000, "Pembayaran DP online + aturan pelunasan", "Online down-payment + settlement rules", null, "Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["multi-cabang", 2500000, null, null, null, "Modul multi-cabang; cabang tambahan per cabang terpisah.", "Multi-branch module; extra branches are priced per branch."],
    ["integrasi-antar-cabang", 2500000, null, null, null, "", ""],
    ["integrasi-akuntansi", null, "Ekspor jurnal akuntansi / CSV (pendapatan booking & DP)", "Accounting journal / CSV export (booking revenue & down-payments)", null, "Harga ini hanya ekspor jurnal/CSV.", "This price covers journal/CSV export only."],
    ["pajak-efaktur", 2000000, "Ekspor pajak / e-Faktur format Coretax layanan", "Service tax / e-Faktur Coretax-format export", null, "Ekspor format Coretax, bukan integrasi langsung. Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Coretax-format export, not direct integration. Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["crm-pelanggan-lanjutan", 1500000, "Database pelanggan booking + riwayat & pengingat", "Booking customer database + history & reminders", null, "Database pelanggan, bukan CRM kontak penuh.", "Customer database, not a full contact CRM."],
    ["sinkron-kalender", 750000, "Sinkron kalender + pengingat WhatsApp", "Calendar sync + WhatsApp reminders", null, "Kuota/pesan WhatsApp terpisah.", "WhatsApp quota/messages are separate."],
    ["payment-gateway-multikanal", 1500000, null, null, null, "Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
  ],
  "perbaikan-bug": [
    ["blog-artikel", 750000, null, null, null, "", ""],
    ["multi-bahasa", 1500000, null, null, null, "Multi-bahasa ID+EN hingga 10 halaman, terjemahan dari klien.", "Indonesian + English for up to 10 pages, translation supplied by client."],
    ["perbaikan-mobile", 1000000, null, null, null, "", ""],
    ["ongkir-otomatis", 1500000, "Ongkir otomatis multi-kurir", "Multi-courier automatic shipping rates", null, "Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["pemulihan-website", null, "Pemulihan website rusak / terhack (ringan–sedang)", "Broken / hacked website recovery (light–medium)", null, "", ""],
    ["fitur-dashboard", 2500000, null, null, null, "", ""],
    ["modul-booking", 3000000, "Modul booking / reservasi lengkap", "Complete booking / reservation module", null, "Harga modul tambahan di fondasi sistem yang sudah ada, sekali jadi; bukan bangun sistem custom dari nol.", "Price for an add-on module on an existing system foundation, one-time build; not a from-scratch custom system."],
    ["modul-rekrutmen", 2500000, null, null, null, "", ""],
    ["keranjang-checkout", 2500000, null, null, null, "", ""],
    ["crm-pipeline", null, "Database pelanggan & leads (bukan CRM pipeline)", "Customer & lead database (not a CRM pipeline)", null, "Harga ini hanya database pelanggan & leads.", "This price covers a customer & lead database only."],
    ["hrd-absensi", 3500000, "Modul HRD lengkap: absensi, data karyawan & jadwal", "Full HR module: attendance, employee records & schedules", null, "Harga modul tambahan di fondasi sistem yang sudah ada, sekali jadi; bukan bangun sistem custom dari nol.", "Price for an add-on module on an existing system foundation, one-time build; not a from-scratch custom system."],
    ["integrasi-akuntansi", null, "Ekspor jurnal akuntansi / CSV (penjualan & pembayaran)", "Accounting journal / CSV export (sales & payments)", null, "Harga ini hanya ekspor jurnal/CSV.", "This price covers journal/CSV export only."],
    ["pajak-efaktur", 2000000, "Ekspor pajak / e-Faktur format Coretax dari transaksi", "Tax / e-Faktur Coretax-format export from transactions", null, "Ekspor format Coretax, bukan integrasi langsung. Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Coretax-format export, not direct integration. Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["sinkron-marketplace", 3000000, "Sinkron marketplace via connector (1 kanal)", "Marketplace sync via connector (1 channel)", null, "Via connector, bukan API langsung. Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Via a connector, not direct API. Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["landing-iklan", 1500000, "Landing page iklan bangun (ringan)", "Ad landing page build (light)", null, "", ""],
    ["analitik-pixel", null, "Setup Google Analytics 4 + Search Console / Meta Pixel (dasar)", "Google Analytics 4 + Search Console / Meta Pixel setup (basic)", null, "", ""],
  ],
  "katalog-whatsapp": [
    ["blog-artikel", 750000, null, null, null, "", ""],
    ["payment-gateway-multikanal", 1500000, null, null, null, "Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["broadcast-promo", null, "Broadcast promo manual ke pelanggan", "Manual promo broadcasts to customers", null, "Manual; broadcast WhatsApp API setup ada di addon terpisah.", "Manual; WhatsApp API broadcast setup is a separate add-on."],
    ["chat-ai-katalog", 1500000, "AI WhatsApp ringan bangun (FAQ katalog)", "Light WhatsApp AI build (catalogue FAQ)", null, "Bangun ringan sekali jadi; perawatan jasa + token/pesan terpisah. Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Light one-time build; managed care + tokens/messages are separate. Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["crm-pelanggan", null, "Database pelanggan WhatsApp (bukan CRM penuh)", "WhatsApp customer database (not a full CRM)", null, "", ""],
    ["integrasi-akuntansi", null, "Ekspor jurnal akuntansi / CSV dari order WhatsApp", "Accounting journal / CSV export from WhatsApp orders", null, "", ""],
    ["pajak-efaktur", 2000000, "Ekspor pajak / e-Faktur format Coretax dari order", "Tax / e-Faktur Coretax-format export from orders", null, "Ekspor format Coretax, bukan integrasi langsung. Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Coretax-format export, not direct integration. Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["sinkron-marketplace", 3000000, "Sinkron katalog & stok ke marketplace via connector (1 kanal)", "Catalogue & stock sync to a marketplace via connector (1 channel)", null, "Via connector, bukan API langsung. Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Via a connector, not direct API. Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["dashboard-katalog", null, "Website katalog dasar + dashboard ubah sendiri", "Basic catalogue website + self-edit dashboard", null, "", ""],
  ],
  "jasa-ai": [
    ["ai-whatsapp", 1500000, "Setup AI WhatsApp ringan (prompt/FAQ/template)", "Light WhatsApp AI setup (prompts/FAQ/templates)", null, "Setup ringan, bukan chatbot WhatsApp knowledge lengkap. Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Light setup, not a full WhatsApp knowledge chatbot. Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["order-via-ai", null, "Order via AI sederhana dari katalog", "Simple AI ordering from the catalogue", null, "Sederhana; chatbot order/booking terhubung sistem ada di addon terpisah.", "Simple; system-connected order/booking chatbot is a separate add-on."],
    ["booking-via-ai", null, "Booking via AI sederhana", "Simple AI booking", null, "Sederhana; chatbot booking terhubung sistem ada di addon terpisah.", "Simple; system-connected booking chatbot is a separate add-on."],
  ],
  "optimasi-seo": [
    ["digital-pr-lokal", 750000, "Digital PR / penempatan liputan lokal (per penempatan)", "Digital PR / local coverage placement (per placement)", " sekali bayar", "Tanpa garansi peringkat.", "No ranking guarantee."],
    ["artikel-seo", null, null, null, null, "Paket 4 artikel per bulan (Rp250rb/artikel).", "4 articles per month package (Rp250k/article)."],
  ],
  "google-bisnis": [
    ["posting-berkala", null, null, null, "/bulan", "Jasa posting bulanan.", "Monthly posting service."],
    ["posting-penawaran", null, null, null, "/bulan", "", ""],
    ["kelola-ulasan", null, null, null, "/bulan", "", ""],
    ["kelola-tanyajawab", null, null, null, "/bulan", "", ""],
    ["laporan-bulanan", null, null, null, "/bulan", "", ""],
    ["multi-lokasi", 500000, "Setup profil lokasi tambahan (sekali, per lokasi)", "Extra location profile setup (one-time, per location)", null, "", ""],
    ["landing-lokal", 1500000, "Landing page lokal bangun pendamping profil", "Local landing page build companion to the profile", null, "", ""],
  ],
};
const ADDON_BARU_HARGA_JASA: Record<string, BarisBaruJasa[]> = {
  "company-profile": [
    ["cp-halaman-tambahan", "Halaman tambahan (per halaman)", "Extra page (per page)", 300000, "Konten & Halaman", "Content & Pages", "", "", ""],
    ["cp-copywriting-sederhana", "Copywriting halaman sederhana (per halaman)", "Simple page copywriting (per page)", 250000, "Konten & Halaman", "Content & Pages", "", "", ""],
    ["cp-copywriting-utama", "Copywriting halaman utama / penjualan (per halaman)", "Main / sales page copywriting (per page)", 500000, "Konten & Halaman", "Content & Pages", "", "", ""],
    ["cp-logo-sederhana", "Logo sederhana", "Simple logo", 350000, "Pemasaran", "Marketing", "", "", ""],
    ["cp-logo-vektor", "Logo vektor + file sumber", "Vector logo + source files", 750000, "Pemasaran", "Marketing", "", "", ""],
    ["cp-form-booking-wa", "Form booking masuk WhatsApp", "Booking form into WhatsApp", 350000, "Transaksi & Pembayaran", "Transactions & Payments", "", "", ""],
    ["cp-booking-lengkap-sedang", "Modul booking lengkap 1 lokasi (sedang: jadwal + DP)", "Complete booking module, 1 location (medium: schedule + down-payment)", 3000000, "Transaksi & Pembayaran", "Transactions & Payments", "", "Harga modul tambahan di fondasi sistem yang sudah ada, sekali jadi; bukan bangun sistem custom dari nol.", "Price for an add-on module on an existing system foundation, one-time build; not a from-scratch custom system."],
    ["cp-booking-multi-cabang-dp", "Booking multi-staf / multi-cabang + DP (mulai)", "Multi-staff / multi-branch booking + down-payment (from)", 5000000, "Transaksi & Pembayaran", "Transactions & Payments", "", "Harga modul tambahan di fondasi sistem yang sudah ada, sekali jadi; bukan bangun sistem custom dari nol.", "Price for an add-on module on an existing system foundation, one-time build; not a from-scratch custom system."],
    ["cp-crm-kontak", "CRM kontak pelanggan + riwayat tindak lanjut", "Customer contact CRM + follow-up history", 2500000, "Integrasi", "Integrations", "", "Harga modul tambahan di fondasi sistem yang sudah ada, sekali jadi; bukan bangun sistem custom dari nol.", "Price for an add-on module on an existing system foundation, one-time build; not a from-scratch custom system."],
    ["cp-crm-pipeline-penjualan", "CRM pipeline penjualan lengkap", "Full sales-pipeline CRM", 5000000, "Integrasi", "Integrations", "", "Harga modul tambahan di fondasi sistem yang sudah ada, sekali jadi; bukan bangun sistem custom dari nol.", "Price for an add-on module on an existing system foundation, one-time build; not a from-scratch custom system."],
    ["cp-integrasi-api-ringan", "Integrasi API ringan (1 sistem, 1 arah)", "Light API integration (1 system, one-way)", 900000, "Integrasi", "Integrations", "", "Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["cp-integrasi-api-sedang", "Integrasi API sedang (1 sistem utama)", "Medium API integration (1 main system)", 1750000, "Integrasi", "Integrations", "", "Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["cp-integrasi-api-berat", "Integrasi API berat / sinkronisasi dua arah", "Heavy API integration / two-way sync", 3500000, "Integrasi", "Integrations", "", "Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["cp-akuntansi-integrasi-1-arah", "Integrasi akuntansi 1 arah (invoice & pembayaran)", "One-way accounting integration (invoices & payments)", 3500000, "Integrasi", "Integrations", "", "Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["cp-efaktur-integrasi-langsung", "Integrasi e-Faktur langsung + PJAP (mulai)", "Direct e-Faktur integration + PJAP (from)", 5000000, "Transaksi & Pembayaran", "Transactions & Payments", "", "Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["cp-landing-page-ringan", "Landing page bangun (ringan)", "Landing page build (light)", 1500000, "Pemasaran", "Marketing", "", "", ""],
    ["cp-landing-page-sedang", "Landing page bangun (sedang, custom)", "Landing page build (medium, custom)", 2500000, "Pemasaran", "Marketing", "", "", ""],
    ["cp-branding-starter", "Branding / identitas visual starter", "Branding / visual identity starter", 1500000, "Pemasaran", "Marketing", "", "", ""],
    ["cp-branding-standard", "Branding / identitas visual standard", "Branding / visual identity standard", 2500000, "Pemasaran", "Marketing", "", "", ""],
    ["cp-email-bisnis-setup", "Setup email bisnis (domain sendiri)", "Business email setup (own domain)", 750000, "Operasional & Dashboard", "Operations & Dashboard", "", "Jasa setup; biaya provider email terpisah.", "Setup service; email provider cost is separate."],
    ["cp-analytics-gtm-konversi", "Analytics lanjutan: GTM + pelacakan konversi", "Advanced analytics: GTM + conversion tracking", 1000000, "Pemasaran", "Marketing", "", "", ""],
    ["cp-training-online-2-jam", "Training online tim kecil (2 jam)", "Small-team online training (2 hours)", 750000, "Operasional & Dashboard", "Operations & Dashboard", "", "", ""],
    ["cp-training-setengah-hari", "Training tim setengah hari", "Half-day team training", 2500000, "Operasional & Dashboard", "Operations & Dashboard", "", "", ""],
    ["cp-maintenance-ringan", "Jasa maintenance website ringan", "Light website maintenance service", 500000, "Keamanan & Perawatan", "Security & Maintenance", "/bulan", "Jasa kelola bulanan: update, backup, cek keamanan, jatah perbaikan kecil jelas.", "Monthly managed service: updates, backups, security checks, a clear small-fix allowance."],
    ["cp-maintenance-sedang", "Jasa maintenance website sedang", "Medium website maintenance service", 1000000, "Keamanan & Perawatan", "Security & Maintenance", "/bulan", "Jasa kelola bulanan operasional.", "Monthly operational managed service."],
    ["cp-maintenance-berat", "Jasa maintenance website / sistem berat", "Heavy website / system maintenance service", 2000000, "Keamanan & Perawatan", "Security & Maintenance", "/bulan", "Jasa kelola bulanan aplikasi/sistem.", "Monthly application/system managed service."],
    ["cp-backup-terkelola", "Backup terkelola (jasa kelola)", "Managed backups (managed service)", 200000, "Keamanan & Perawatan", "Security & Maintenance", "/bulan", "", ""],
    ["cp-domain-hosting-ringan", "Domain + hosting terkelola ringan", "Managed domain + hosting, light", 750000, "Keamanan & Perawatan", "Security & Maintenance", "/tahun", "Domain atas nama klien; maintenance bulanan terpisah.", "Domain registered in the client name; monthly maintenance is separate."],
    ["cp-domain-hosting-bisnis", "Domain + hosting terkelola bisnis", "Managed domain + hosting, business", 1000000, "Keamanan & Perawatan", "Security & Maintenance", "/tahun", "Domain atas nama klien; maintenance bulanan terpisah.", "Domain registered in the client name; monthly maintenance is separate."],
  ],
  "toko-online": [
    ["toko-input-produk-sku", "Input produk (per SKU)", "Product entry (per SKU)", 5000, "Katalog & Produk", "Catalogue & Products", "", "", ""],
    ["toko-input-produk-rapi-sku", "Input produk rapi + deskripsi (per SKU)", "Tidy product entry + descriptions (per SKU)", 10000, "Katalog & Produk", "Catalogue & Products", "", "", ""],
    ["toko-edit-foto-batch", "Edit foto produk batch sederhana (per batch)", "Simple product-photo batch editing (per batch)", 25000, "Katalog & Produk", "Catalogue & Products", "", "", ""],
    ["toko-edit-foto-studio-batch", "Edit foto produk studio (per batch)", "Studio product-photo editing (per batch)", 50000, "Katalog & Produk", "Catalogue & Products", "", "", ""],
    ["toko-foto-produk-studio-sku", "Foto produk studio (per SKU)", "Studio product photography (per SKU)", 99000, "Katalog & Produk", "Catalogue & Products", "", "", ""],
    ["toko-kupon-promo", "Kupon promo / kode diskon", "Promo coupons / discount codes", 500000, "Pelanggan & Loyalitas", "Customers & Loyalty", "", "", ""],
    ["toko-membership-loyalty", "Membership + loyalty lengkap (level & poin)", "Full membership + loyalty (tiers & points)", 2500000, "Pelanggan & Loyalitas", "Customers & Loyalty", "", "Harga modul tambahan di fondasi sistem yang sudah ada, sekali jadi; bukan bangun sistem custom dari nol.", "Price for an add-on module on an existing system foundation, one-time build; not a from-scratch custom system."],
    ["toko-preorder-dp-lengkap", "Pre-order / DP lengkap (jadwal + pelunasan)", "Full pre-order / down-payment (schedule + settlement)", 2500000, "Transaksi & Pembayaran", "Transactions & Payments", "", "Harga modul tambahan di fondasi sistem yang sudah ada, sekali jadi; bukan bangun sistem custom dari nol.", "Price for an add-on module on an existing system foundation, one-time build; not a from-scratch custom system."],
    ["toko-gateway-qris-saja", "Payment gateway QRIS saja", "QRIS-only payment gateway", 750000, "Transaksi & Pembayaran", "Transactions & Payments", "", "Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["toko-gateway-rekonsiliasi", "Payment gateway multi-metode + rekonsiliasi", "Multi-method payment gateway + reconciliation", 3000000, "Transaksi & Pembayaran", "Transactions & Payments", "", "Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["toko-booking-kurir-resi-cod", "Booking kurir + resi otomatis + COD", "Courier booking + automatic labels + COD", 2500000, "Integrasi", "Integrations", "", "Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["toko-notifikasi-wa-api-setup", "Setup notifikasi WhatsApp API pesanan", "WhatsApp API order-notification setup", 1500000, "Integrasi", "Integrations", "", "Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["toko-broadcast-wa-api-setup", "Setup broadcast WhatsApp API + template", "WhatsApp API broadcast setup + templates", 1500000, "Pemasaran", "Marketing", "", "Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["toko-marketplace-multi-channel", "Marketplace multi-channel via connector", "Multi-channel marketplace via connector", 5500000, "Integrasi", "Integrations", "", "Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["toko-marketplace-api-langsung", "Integrasi marketplace API langsung (mulai)", "Direct marketplace API integration (from)", 8000000, "Integrasi", "Integrations", "", "Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["toko-akuntansi-integrasi-1-arah", "Integrasi akuntansi 1 arah otomatis", "Automatic one-way accounting integration", 3500000, "Integrasi", "Integrations", "", "Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["toko-efaktur-integrasi-langsung", "Integrasi e-Faktur langsung + PJAP (mulai)", "Direct e-Faktur integration + PJAP (from)", 5000000, "Integrasi", "Integrations", "", "Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["toko-crm-kontak", "CRM kontak pelanggan + tindak lanjut", "Customer contact CRM + follow-up", 2500000, "Pelanggan & Loyalitas", "Customers & Loyalty", "", "Harga modul tambahan di fondasi sistem yang sudah ada, sekali jadi; bukan bangun sistem custom dari nol.", "Price for an add-on module on an existing system foundation, one-time build; not a from-scratch custom system."],
    ["toko-crm-pipeline", "CRM pipeline penjualan lengkap", "Full sales-pipeline CRM", 5000000, "Pelanggan & Loyalitas", "Customers & Loyalty", "", "Harga modul tambahan di fondasi sistem yang sudah ada, sekali jadi; bukan bangun sistem custom dari nol.", "Price for an add-on module on an existing system foundation, one-time build; not a from-scratch custom system."],
    ["toko-b2b-grosir-multi-gudang", "B2B grosir / multi-gudang lanjutan (mulai)", "Advanced B2B wholesale / multi-warehouse (from)", 5000000, "Operasional & Stok", "Operations & Stock", "", "Harga modul tambahan di fondasi sistem yang sudah ada, sekali jadi; bukan bangun sistem custom dari nol.", "Price for an add-on module on an existing system foundation, one-time build; not a from-scratch custom system."],
    ["toko-analytics-gtm-konversi", "Analytics lanjutan: GTM + pelacakan konversi", "Advanced analytics: GTM + conversion tracking", 1000000, "Pemasaran", "Marketing", "", "", ""],
    ["toko-maintenance-ringan", "Jasa maintenance toko online ringan", "Light online-store maintenance service", 500000, "Keamanan & Perawatan", "Security & Maintenance", "/bulan", "", ""],
    ["toko-maintenance-sedang", "Jasa maintenance toko online sedang", "Medium online-store maintenance service", 1000000, "Keamanan & Perawatan", "Security & Maintenance", "/bulan", "", ""],
    ["toko-maintenance-berat", "Jasa maintenance toko / sistem berat", "Heavy store / system maintenance service", 2000000, "Keamanan & Perawatan", "Security & Maintenance", "/bulan", "", ""],
    ["toko-backup-terkelola", "Backup terkelola (jasa kelola)", "Managed backups (managed service)", 200000, "Keamanan & Perawatan", "Security & Maintenance", "/bulan", "", ""],
    ["toko-domain-hosting-bisnis", "Domain + hosting terkelola bisnis", "Managed domain + hosting, business", 1000000, "Keamanan & Perawatan", "Security & Maintenance", "/tahun", "Domain atas nama klien; maintenance bulanan terpisah.", "Domain registered in the client name; monthly maintenance is separate."],
  ],
  "sistem-kasir": [
    ["kasir-cabang-tambahan", "Cabang / outlet tambahan (per cabang)", "Extra branch / outlet (per branch)", 750000, "Operasional & Karyawan", "Operations & Staff", "", "", ""],
    ["kasir-akuntansi-sederhana", "Modul akuntansi sederhana", "Simple accounting module", 2000000, "Laporan & Dashboard", "Reports & Dashboard", "", "Harga modul tambahan di fondasi sistem yang sudah ada, sekali jadi; bukan bangun sistem custom dari nol.", "Price for an add-on module on an existing system foundation, one-time build; not a from-scratch custom system."],
    ["kasir-akuntansi-lengkap", "Modul akuntansi lengkap (jurnal + laporan keuangan)", "Full accounting module (journals + financial reports)", 3000000, "Laporan & Dashboard", "Reports & Dashboard", "", "Harga modul tambahan di fondasi sistem yang sudah ada, sekali jadi; bukan bangun sistem custom dari nol.", "Price for an add-on module on an existing system foundation, one-time build; not a from-scratch custom system."],
    ["kasir-marketplace-api-langsung", "Integrasi marketplace API langsung (mulai)", "Direct marketplace API integration (from)", 5000000, "Integrasi", "Integrations", "", "Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["kasir-efaktur-integrasi-langsung", "Integrasi e-Faktur langsung + PJAP (mulai)", "Direct e-Faktur integration + PJAP (from)", 5000000, "Laporan & Dashboard", "Reports & Dashboard", "", "Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["kasir-crm-pipeline", "CRM pipeline pelanggan lengkap", "Full customer-pipeline CRM", 2500000, "Pelanggan & Loyalitas", "Customers & Loyalty", "", "Harga modul tambahan di fondasi sistem yang sudah ada, sekali jadi; bukan bangun sistem custom dari nol.", "Price for an add-on module on an existing system foundation, one-time build; not a from-scratch custom system."],
    ["kasir-training-online-2-jam", "Training online tim kasir (2 jam)", "Cashier-team online training (2 hours)", 750000, "Operasional & Karyawan", "Operations & Staff", "", "", ""],
    ["kasir-maintenance-ringan", "Jasa maintenance sistem kasir ringan", "Light POS-system maintenance service", 500000, "Keamanan & Perawatan", "Security & Maintenance", "/bulan", "", ""],
    ["kasir-maintenance-sedang", "Jasa maintenance sistem kasir sedang", "Medium POS-system maintenance service", 1000000, "Keamanan & Perawatan", "Security & Maintenance", "/bulan", "", ""],
    ["kasir-maintenance-berat", "Jasa maintenance sistem berat", "Heavy system maintenance service", 2000000, "Keamanan & Perawatan", "Security & Maintenance", "/bulan", "", ""],
    ["kasir-backup-terkelola", "Backup terkelola (jasa kelola)", "Managed backups (managed service)", 200000, "Keamanan & Perawatan", "Security & Maintenance", "/bulan", "", ""],
  ],
  "sistem-booking": [
    ["booking-cabang-tambahan", "Cabang tambahan (per cabang)", "Extra branch (per branch)", 750000, "Operasional & Admin", "Operations & Admin", "", "", ""],
    ["booking-crm-kontak", "CRM kontak pelanggan booking", "Booking customer contact CRM", 2500000, "Pelanggan & Member", "Customers & Membership", "", "Harga modul tambahan di fondasi sistem yang sudah ada, sekali jadi; bukan bangun sistem custom dari nol.", "Price for an add-on module on an existing system foundation, one-time build; not a from-scratch custom system."],
    ["booking-akuntansi-integrasi", "Integrasi akuntansi booking 1 arah", "One-way booking accounting integration", 2500000, "Integrasi & Notifikasi", "Integrations & Notifications", "", "Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["booking-efaktur-integrasi-langsung", "Integrasi e-Faktur langsung + PJAP (mulai)", "Direct e-Faktur integration + PJAP (from)", 5000000, "Pembayaran", "Payments", "", "Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["booking-form-wa", "Form booking masuk WhatsApp", "Booking form into WhatsApp", 350000, "Jadwal & Reservasi", "Schedule & Reservations", "", "", ""],
    ["booking-maintenance-ringan", "Jasa maintenance sistem booking ringan", "Light booking-system maintenance service", 500000, "Operasional & Admin", "Operations & Admin", "/bulan", "", ""],
    ["booking-maintenance-sedang", "Jasa maintenance sistem booking sedang", "Medium booking-system maintenance service", 1000000, "Operasional & Admin", "Operations & Admin", "/bulan", "", ""],
    ["booking-maintenance-berat", "Jasa maintenance sistem berat", "Heavy system maintenance service", 2000000, "Operasional & Admin", "Operations & Admin", "/bulan", "", ""],
    ["booking-backup-terkelola", "Backup terkelola (jasa kelola)", "Managed backups (managed service)", 200000, "Operasional & Admin", "Operations & Admin", "/bulan", "", ""],
  ],
  "perbaikan-bug": [
    ["bug-berat-sedang", "Perbaikan bug berat (1 masalah kompleks)", "Heavy bug fix (1 complex issue)", 750000, "Perbaikan & Pemulihan", "Fixes & Recovery", "", "", ""],
    ["bug-berat-kompleks", "Perbaikan bug sangat kompleks / audit + perbaikan", "Very complex bug fix / audit + fix", 1500000, "Perbaikan & Pemulihan", "Fixes & Recovery", "", "", ""],
    ["bug-fitur-kecil-sedang", "Fitur kecil sedang / integrasi sederhana lanjutan", "Medium small feature / further simple integration", 500000, "Fitur Baru", "New Features", "", "", ""],
    ["bug-pemulihan-hack-berat", "Pemulihan hack berat (mulai)", "Heavy hack recovery (from)", 2500000, "Perbaikan & Pemulihan", "Fixes & Recovery", "", "", ""],
    ["bug-crm-kontak", "CRM kontak pelanggan", "Customer contact CRM", 2500000, "Fitur Baru", "New Features", "", "Harga modul tambahan di fondasi sistem yang sudah ada, sekali jadi; bukan bangun sistem custom dari nol.", "Price for an add-on module on an existing system foundation, one-time build; not a from-scratch custom system."],
    ["bug-crm-pipeline-lengkap", "CRM pipeline penjualan lengkap", "Full sales-pipeline CRM", 5000000, "Fitur Baru", "New Features", "", "Harga modul tambahan di fondasi sistem yang sudah ada, sekali jadi; bukan bangun sistem custom dari nol.", "Price for an add-on module on an existing system foundation, one-time build; not a from-scratch custom system."],
    ["bug-api-berat", "Integrasi API berat / sinkronisasi dua arah", "Heavy API integration / two-way sync", 3500000, "Integrasi", "Integrations", "", "Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["bug-akuntansi-integrasi", "Integrasi akuntansi 1 arah", "One-way accounting integration", 3500000, "Integrasi", "Integrations", "", "Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["bug-efaktur-integrasi-langsung", "Integrasi e-Faktur langsung + PJAP (mulai)", "Direct e-Faktur integration + PJAP (from)", 5000000, "Transaksi & Formulir", "Transactions & Forms", "", "Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["bug-marketplace-api", "Integrasi marketplace API langsung (mulai)", "Direct marketplace API integration (from)", 5000000, "Integrasi", "Integrations", "", "Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["bug-analytics-gtm-konversi", "Analytics lanjutan: GTM + pelacakan konversi", "Advanced analytics: GTM + conversion tracking", 1000000, "Konten & Pemasaran", "Content & Marketing", "", "", ""],
    ["bug-landing-page-sedang", "Landing page bangun (sedang, custom)", "Landing page build (medium, custom)", 2500000, "Konten & Pemasaran", "Content & Marketing", "", "", ""],
    ["bug-branding-starter", "Branding / identitas visual starter", "Branding / visual identity starter", 1500000, "Konten & Pemasaran", "Content & Marketing", "", "", ""],
    ["bug-logo-vektor", "Logo vektor + file sumber", "Vector logo + source files", 750000, "Konten & Pemasaran", "Content & Marketing", "", "", ""],
    ["bug-maintenance-ringan", "Jasa maintenance website ringan", "Light website maintenance service", 500000, "Kecepatan & Keamanan", "Speed & Security", "/bulan", "Jasa kelola bulanan: update, backup, cek keamanan, jatah perbaikan kecil jelas.", "Monthly managed service: updates, backups, security checks, a clear small-fix allowance."],
    ["bug-maintenance-sedang", "Jasa maintenance website / sistem sedang", "Medium website / system maintenance service", 1000000, "Kecepatan & Keamanan", "Speed & Security", "/bulan", "", ""],
    ["bug-maintenance-berat", "Jasa maintenance sistem berat", "Heavy system maintenance service", 2000000, "Kecepatan & Keamanan", "Speed & Security", "/bulan", "", ""],
    ["bug-backup-terkelola", "Backup terkelola (jasa kelola)", "Managed backups (managed service)", 200000, "Kecepatan & Keamanan", "Speed & Security", "/bulan", "", ""],
    ["bug-domain-hosting-ringan", "Domain + hosting terkelola ringan", "Managed domain + hosting, light", 750000, "Kecepatan & Keamanan", "Speed & Security", "/tahun", "Domain atas nama klien; maintenance bulanan terpisah.", "Domain registered in the client name; monthly maintenance is separate."],
  ],
  "katalog-whatsapp": [
    ["katalog-setup-wa-business", "Setup katalog WhatsApp Business", "WhatsApp Business catalogue setup", 300000, "Katalog & Produk", "Catalogue & Products", "", "", ""],
    ["katalog-form-order-wa", "Form order masuk WhatsApp (tambahan)", "Order form into WhatsApp (add-on)", 350000, "Order & Transaksi", "Orders & Transactions", "", "", ""],
    ["katalog-website-checkout-wa-lengkap", "Website katalog lengkap + checkout WhatsApp + admin", "Complete catalogue website + WhatsApp checkout + admin", 1500000, "Katalog & Produk", "Catalogue & Products", "", "Harga modul tambahan di fondasi sistem yang sudah ada, sekali jadi; bukan bangun sistem custom dari nol.", "Price for an add-on module on an existing system foundation, one-time build; not a from-scratch custom system."],
    ["katalog-stok-kupon-laporan", "Modul stok + kupon + laporan (bangun sekali jadi)", "Stock + coupons + reports module (one-time build)", 1500000, "Operasional & Pencatatan", "Operations & Records", "", "Harga modul tambahan di fondasi sistem yang sudah ada, sekali jadi; bukan bangun sistem custom dari nol.", "Price for an add-on module on an existing system foundation, one-time build; not a from-scratch custom system."],
    ["katalog-ongkir-otomatis", "Ongkir otomatis cek tarif ekspedisi", "Automatic courier shipping-rate lookup", 1500000, "Order & Transaksi", "Orders & Transactions", "", "Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["katalog-broadcast-wa-api-setup", "Setup broadcast WhatsApp API (dasar)", "WhatsApp API broadcast setup (basic)", 750000, "Pemasaran", "Marketing", "", "Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["katalog-broadcast-wa-api-lengkap", "Broadcast WhatsApp API: verifikasi Meta + template", "WhatsApp API broadcast: Meta verification + templates", 1500000, "Pemasaran", "Marketing", "", "Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["katalog-multi-admin-wa-api", "Setup multi-admin WhatsApp API", "WhatsApp API multi-admin setup", 1500000, "Integrasi & Notifikasi", "Integrations & Notifications", "", "Jasa setup; langganan provider + biaya pesan Meta terpisah.", "Setup service; provider subscription + Meta message costs are separate."],
    ["katalog-chatbot-wa-knowledge", "Chatbot WhatsApp FAQ knowledge + serah-terima manusia", "WhatsApp FAQ knowledge chatbot + human handover", 3500000, "Integrasi & Notifikasi", "Integrations & Notifications", "", "Bangun sekali jadi; perawatan jasa + token/pesan terpisah. Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "One-time build; managed care + tokens/messages are separate. Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["katalog-ai-integrasi-data", "AI WhatsApp integrasi data stok/order (mulai)", "WhatsApp AI with stock/order data integration (from)", 7500000, "Integrasi & Notifikasi", "Integrations & Notifications", "", "Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["katalog-crm-wa-sinkron-stok", "CRM WhatsApp / sinkron stok", "WhatsApp CRM / stock sync", 3500000, "Operasional & Pencatatan", "Operations & Records", "", "Harga modul tambahan di fondasi sistem yang sudah ada, sekali jadi; bukan bangun sistem custom dari nol.", "Price for an add-on module on an existing system foundation, one-time build; not a from-scratch custom system."],
    ["katalog-b2b-grosir", "Katalog B2B grosir (mulai)", "B2B wholesale catalogue (from)", 5000000, "Katalog & Produk", "Catalogue & Products", "", "Harga modul tambahan di fondasi sistem yang sudah ada, sekali jadi; bukan bangun sistem custom dari nol.", "Price for an add-on module on an existing system foundation, one-time build; not a from-scratch custom system."],
    ["katalog-foto-produk-studio-sku", "Foto produk studio (per SKU)", "Studio product photography (per SKU)", 99000, "Katalog & Produk", "Catalogue & Products", "", "", ""],
    ["katalog-maintenance-ringan", "Jasa maintenance katalog ringan", "Light catalogue maintenance service", 500000, "Operasional & Pencatatan", "Operations & Records", "/bulan", "", ""],
    ["katalog-maintenance-sedang", "Jasa maintenance katalog / sistem sedang", "Medium catalogue / system maintenance service", 1000000, "Operasional & Pencatatan", "Operations & Records", "/bulan", "", ""],
    ["katalog-backup-terkelola", "Backup terkelola (jasa kelola)", "Managed backups (managed service)", 200000, "Operasional & Pencatatan", "Operations & Records", "/bulan", "", ""],
    ["katalog-domain-hosting-ringan", "Domain + hosting terkelola ringan", "Managed domain + hosting, light", 750000, "Operasional & Pencatatan", "Operations & Records", "/tahun", "Domain atas nama klien; maintenance bulanan terpisah.", "Domain registered in the client name; monthly maintenance is separate."],
  ],
  "jasa-ai": [
    ["ai-chatbot-wa-knowledge", "Chatbot WhatsApp FAQ knowledge bangun", "WhatsApp FAQ knowledge chatbot build", 3500000, "Asisten & Chat", "Assistant & Chat", "", "Bangun sekali jadi per proyek; perawatan jasa + token/pesan Meta terpisah.", "One-time build per project; managed care + tokens/Meta messages are separate."],
    ["ai-chatbot-wa-integrasi-data", "Chatbot WhatsApp integrasi data stok/jadwal", "WhatsApp chatbot with stock/schedule data integration", 7500000, "Asisten & Chat", "Assistant & Chat", "", "Bangun sekali jadi per proyek. Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "One-time build per project. Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["ai-chatbot-wa-order-booking", "Chatbot WhatsApp order/booking ke sistem (mulai)", "WhatsApp order/booking chatbot connected to your system (from)", 15000000, "Transaksi & Booking", "Transactions & Booking", "", "Bangun sekali jadi per proyek. Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "One-time build per project. Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["ai-otomasi-1-alur", "Otomasi 1 alur bangun (sederhana)", "One automation flow build (simple)", 1500000, "Integrasi", "Integrations", "", "Per alur, sekali jadi. Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Per flow, one-time build. Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["ai-otomasi-alur-integrasi", "Otomasi alur AI / integrasi", "AI / integration automation flow", 2500000, "Integrasi", "Integrations", "", "Per alur, sekali jadi. Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Per flow, one-time build. Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["ai-otomasi-custom-kompleks", "Otomasi custom kompleks (mulai, per alur)", "Complex custom automation (from, per flow)", 5000000, "Integrasi", "Integrations", "", "Biaya pihak ketiga (fee gateway, pesan WhatsApp Meta, token AI, PJAP, langganan provider/connector) diteruskan terpisah apa adanya.", "Third-party costs (gateway fees, Meta WhatsApp messages, AI tokens, PJAP, provider/connector subscriptions) are passed through separately at cost."],
    ["ai-otomasi-alur-tambahan", "Alur otomasi tambahan sejenis (per alur)", "Extra similar automation flow (per flow)", 1000000, "Integrasi", "Integrations", "", "", ""],
    ["ai-perawatan-ringan", "Jasa perawatan AI / chatbot ringan", "Light AI / chatbot care service", 500000, "Asisten & Chat", "Assistant & Chat", "/bulan", "Jasa pendampingan bulanan; token/pesan Meta terpisah.", "Monthly care service; tokens/Meta messages are separate."],
    ["ai-perawatan-sedang", "Jasa perawatan AI / otomasi sedang", "Medium AI / automation care service", 750000, "Asisten & Chat", "Assistant & Chat", "/bulan", "Jasa pendampingan bulanan; token/pesan Meta terpisah.", "Monthly care service; tokens/Meta messages are separate."],
    ["ai-perawatan-berat", "Jasa perawatan AI / otomasi berat", "Heavy AI / automation care service", 1500000, "Asisten & Chat", "Assistant & Chat", "/bulan", "Jasa pendampingan bulanan; token/pesan Meta terpisah.", "Monthly care service; tokens/Meta messages are separate."],
  ],
  "optimasi-seo": [
    ["seo-audit-sekali-ringan", "Audit SEO sekali (ringan)", "One-time SEO audit (light)", 1000000, "Teknis & Struktur", "Technical & Structure", " sekali bayar", "", ""],
    ["seo-audit-sekali-sedang", "Audit SEO sekali (sedang)", "One-time SEO audit (medium)", 2500000, "Teknis & Struktur", "Technical & Structure", " sekali bayar", "", ""],
    ["seo-audit-sekali-berat", "Audit SEO sekali (berat, mulai)", "One-time SEO audit (heavy, from)", 5000000, "Teknis & Struktur", "Technical & Structure", " sekali bayar", "", ""],
    ["seo-kelola-berat", "Jasa kelola SEO berat / kompetitif (mulai)", "Heavy / competitive managed SEO service (from)", 5000000, "Teknis & Struktur", "Technical & Structure", "/bulan", "Jasa kelola bulanan; batas kata kunci/halaman/artikel disepakati tertulis.", "Monthly managed service; keyword/page/article limits agreed in writing."],
    ["seo-artikel-per-artikel", "Artikel SEO 1.000–1.500 kata (per artikel)", "SEO article 1,000–1,500 words (per article)", 250000, "Konten", "Content", " sekali bayar", "", ""],
    ["seo-artikel-spesialis", "Artikel spesialis (per artikel)", "Specialist article (per article)", 350000, "Konten", "Content", " sekali bayar", "", ""],
    ["seo-artikel-spesialis-berat", "Artikel spesialis berat / teknis (per artikel)", "Heavy / technical specialist article (per article)", 450000, "Konten", "Content", " sekali bayar", "", ""],
    ["seo-geo-setup-ringan", "GEO / AI Search setup + audit ringan", "GEO / AI Search light setup + audit", 2500000, "Pemasaran & Otoritas", "Marketing & Authority", " sekali bayar", "Tanpa garansi disebut/direkomendasikan AI.", "No guarantee of being mentioned/recommended by AI."],
    ["seo-geo-kelola-ringan", "Jasa kelola GEO / AI Search ringan", "Light GEO / AI Search managed service", 1000000, "Pemasaran & Otoritas", "Marketing & Authority", "/bulan", "Jasa kelola bulanan; tanpa garansi disebut AI.", "Monthly managed service; no guarantee of AI mentions."],
    ["seo-geo-kelola-sedang", "Jasa kelola GEO / AI Search sedang", "Medium GEO / AI Search managed service", 2500000, "Pemasaran & Otoritas", "Marketing & Authority", "/bulan", "Jasa kelola bulanan; tanpa garansi disebut AI.", "Monthly managed service; no guarantee of AI mentions."],
  ],
  "google-bisnis": [
    ["gbp-setup-profil-addon", "Setup profil Google Bisnis + verifikasi (addon sekali)", "Google Business Profile setup + verification (one-time add-on)", 750000, "Profil & Informasi", "Profile & Information", "", "", ""],
    ["gbp-setup-optimasi-lengkap", "Setup + optimasi profil lengkap (sekali)", "Complete profile setup + optimization (one-time)", 1500000, "Profil & Informasi", "Profile & Information", "", "Sekali bayar, bukan jasa kelola bulanan.", "One-time payment, not a monthly managed service."],
    ["gbp-audit-sekali", "Audit profil Google Bisnis sekali", "One-time Google Business Profile audit", 250000, "Profil & Informasi", "Profile & Information", "", "", ""],
    ["gbp-kelola-ringan", "Jasa kelola Google Bisnis ringan (4 posting + ulasan + laporan)", "Light Google Business management (4 posts + reviews + report)", 500000, "Konten & Posting", "Content & Posts", "/bulan", "", ""],
    ["gbp-kelola-sedang", "Jasa kelola Google Bisnis / local SEO 1 lokasi (sedang)", "Medium Google Business / local SEO management, 1 location", 1500000, "Konten & Posting", "Content & Posts", "/bulan", "", ""],
    ["gbp-kelola-multi-lokasi", "Jasa kelola multi-lokasi / kompetitif (mulai)", "Multi-location / competitive management (from)", 2000000, "Lokal & Landing", "Local & Landing", "/bulan", "", ""],
    ["gbp-tambah-lokasi-kelola", "Tambah lokasi kelola (per lokasi)", "Extra managed location (per location)", 300000, "Lokal & Landing", "Local & Landing", "/bulan", "", ""],
    ["gbp-pemulihan-suspend-ringan", "Pemulihan suspend profil ringan (per kasus)", "Light profile suspension recovery (per case)", 750000, "Profil & Informasi", "Profile & Information", "", "Tanpa garansi hasil; keputusan akhir Google.", "No outcome guarantee; Google decides."],
    ["gbp-pemulihan-suspend-sedang", "Pemulihan suspend profil sedang (per kasus)", "Medium profile suspension recovery (per case)", 1500000, "Profil & Informasi", "Profile & Information", "", "Tanpa garansi hasil; keputusan akhir Google.", "No outcome guarantee; Google decides."],
    ["gbp-pemulihan-suspend-berat", "Pemulihan suspend berat / duplikat / diretas (per kasus)", "Heavy suspension / duplicate / hacked recovery (per case)", 2500000, "Profil & Informasi", "Profile & Information", "", "Tanpa garansi hasil; keputusan akhir Google.", "No outcome guarantee; Google decides."],
  ],
};
for (const [slugLayanan, daftar] of Object.entries(modulKalkulatorPerSlug)) {
  for (const [id, harga, judul, judulEn, periode, deskripsi, deskripsiEn] of UBAH_HARGA_JASA[slugLayanan] ?? []) {
    const md = daftar.find((m) => m.id === id);
    if (!md) continue;
    if (harga != null) md.hargaIdeal = harga;
    if (judul) md.label = judul;
    if (judulEn) md.labelEn = judulEn;
    if (periode != null) {
      md.periode = periode;
      md.periodeEn = periode === '/bulan' ? '/month'
        : periode === '/tahun' ? '/year'
        : periode === ' sekali bayar' ? ' one-time' : '';
    }
    if (deskripsi) { md.deskripsi = deskripsi; md.deskripsiEn = deskripsiEn; }
  }
  for (const [id, label, labelEn, hargaIdeal, kategori, kategoriEn, periode, deskripsi, deskripsiEn]
    of ADDON_BARU_HARGA_JASA[slugLayanan] ?? []) {
    daftar.push({
      id, label, labelEn, tingkat: 'tambahan', hargaIdeal, kategori, kategoriEn,
      ...(periode ? { periode, periodeEn: periode === '/bulan' ? '/month' : periode === '/tahun' ? '/year' : ' one-time' } : {}),
      ...(deskripsi ? { deskripsi, deskripsiEn } : {}),
    });
  }
  const kategori = KATEGORI_PER_SLUG[slugLayanan] ?? [];
  const urutTingkat = { basic: 0, standard: 1, tambahan: 2 } as const;
  const idxKategori = (md: ModulTambahan) =>
    Math.max(0, kategori.findIndex(([kat]) => kat === md.kategori));
  daftar.sort((a, b) =>
    idxKategori(a) - idxKategori(b) || urutTingkat[a.tingkat] - urutTingkat[b.tingkat]);
}

/** Kategori baru dari Control yang belum punya daftar modul: jujur kosong. */
export const modulKalkulatorUntuk = (slug: string): ModulTambahan[] =>
  modulKalkulatorPerSlug[slug] ?? [];

/**
 * Koleksi dinamis site_content.kalkulatorLayanan (Amin
 * 25 Des 2026) — kontrak Control:
 * { judul, judulEn, deskripsi, deskripsiEn, addons: [{
 *   slug, judul, judulEn, deskripsi, deskripsiEn,
 *   harga: number|null, hargaKesepakatan?, periode,
 *   urutan, tayang, paketSlug,
 *   // field kompatibel wizard:
 *   tingkat: 'basic'|'standard'|'tambahan',
 *   kategori, kategoriEn }] }
 * paketSlug kosong = addon berlaku semua layanan.
 * Harga paket dasar/layanan lain TETAP paketanJasa —
 * koleksi ini hanya harga ideal per modul. Seed awal =
 * daftar cadangan di atas persis (koleksiKalkulatorSeed).
 * Normalisasi toleran: nilai tak dikenal tidak merusak
 * tampilan; modul berbayar tanpa harga valid TIDAK
 * ditampilkan (tidak ada Rp0 karangan), modul Basic
 * harga 0 karena selalu termasuk paket. Koleksi
 * gagal/kosong/rusak total = cadangan kode di atas.
 */
export interface AddonKalkulator {
  slug: string;
  judul: string;
  judulEn: string;
  deskripsi: string;
  deskripsiEn: string;
  harga: number | null;
  hargaKesepakatan?: boolean;
  periode: string;
  urutan: number;
  tayang: boolean;
  paketSlug: string;
  tingkat: TingkatModul;
  kategori: string;
  kategoriEn: string;
}

export interface KoleksiKalkulator {
  judul: string;
  judulEn: string;
  deskripsi: string;
  deskripsiEn: string;
  addons: AddonKalkulator[];
  /** Modul tayang per slug layanan (paketSlug kosong ikut semua). */
  perSlug: Record<string, ModulTambahan[]>;
}

const teksKk = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');
/** Slug aman: hanya [a-z0-9-]; teks bebas Control tidak
 *  boleh merusak selector handler / atribut wizard. */
export const slugAmanKalkulator = (v: unknown): string =>
  teksKk(v).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const boolKk = (v: unknown): boolean =>
  v === true || v === 1 ||
  (typeof v === 'string' && ['true', 'ya', 'yes', '1'].includes(v.trim().toLowerCase()));
const tingkatKk = (v: unknown): TingkatModul => {
  const k = teksKk(v).toLowerCase();
  if (k === 'basic' || k === 'dasar' || k === 'termasuk-basic') return 'basic';
  if (k === 'standard' || k === 'standar' || k === 'termasuk-standard') return 'standard';
  return 'tambahan';
};
/** Akhiran periode dari nilai kanonis Control/alias; tak dikenal = ''. */
export function akhiranPeriodeAddon(v: unknown, en = false): string {
  const k = teksKk(v).toLowerCase().replace(/[\s_]+/g, '-').replace(/^\//, '');
  if (['per-bulan', 'bulan', 'monthly', 'month', 'bln'].includes(k)) return en ? '/month' : '/bulan';
  if (['per-tahun', 'tahun', 'yearly', 'annual', 'year', 'thn'].includes(k)) return en ? '/year' : '/tahun';
  if (['per-proyek', 'proyek', 'per-project', 'project'].includes(k)) return en ? '/project' : '/proyek';
  if (['sekali-bayar', 'sekali', 'one-time', 'onetime', 'one-off'].includes(k)) return en ? ' one-time' : ' sekali bayar';
  return '';
}

/** Seed persis daftar cadangan di atas, bentuk kontrak Control. */
export function koleksiKalkulatorSeed(): Omit<KoleksiKalkulator, 'perSlug'> {
  const addons: AddonKalkulator[] = [];
  for (const [paketSlug, daftar] of Object.entries(modulKalkulatorPerSlug)) {
    daftar.forEach((md, i) => {
      addons.push({
        slug: md.id, judul: md.label, judulEn: md.labelEn,
        deskripsi: md.deskripsi ?? '', deskripsiEn: md.deskripsiEn ?? '',
        harga: md.hargaIdeal,
        // Akhiran periode modul -> nilai kanonis Control;
        // tanpa akhiran: SEO ikut paket /bulan, lain sekali.
        periode: md.periode === '/bulan' ? 'per-bulan'
          : md.periode === '/tahun' ? 'per-tahun'
          : md.periode === ' sekali bayar' ? 'sekali-bayar'
          : paketSlug === 'optimasi-seo' ? 'per-bulan' : '',
        urutan: i + 1, tayang: true, paketSlug,
        tingkat: md.tingkat, kategori: md.kategori, kategoriEn: md.kategoriEn,
      });
    });
  }
  return {
    judul: 'Addons Kalkulator Layanan',
    judulEn: 'Service Calculator Add-ons',
    deskripsi: 'Daftar modul/addons wizard kalkulator per layanan beserta harga idealnya. Harga paket dasar dan paket layanan lain tetap dari Paketan Jasa.',
    deskripsiEn: 'Calculator wizard modules/add-ons per service with their ideal prices. Base package and other service package prices still come from Service Packages.',
    addons,
  };
}

/**
 * Normalisasi nilai site_content.kalkulatorLayanan.
 * null bila koleksi bukan objek/addons bukan daftar/tidak
 * ada satu pun modul tayang valid (pemanggil memakai
 * cadangan kode). Koleksi valid sebagian dipakai apa
 * adanya: layanan tanpa modul = jujur kosong (keputusan
 * Control), bukan dihidupkan lagi dari cadangan.
 */
export function normalisasiKalkulator(nilai: unknown): KoleksiKalkulator | null {
  if (!nilai || typeof nilai !== 'object' || Array.isArray(nilai)) return null;
  const root = nilai as Record<string, unknown>;
  if (!Array.isArray(root.addons)) return null;
  const addons: AddonKalkulator[] = [];
  const perSlug: Record<string, ModulTambahan[]> = {};
  // Asal modul per layanan+id: spesifik layanan menang
  // atas global slug sama (P1 QA 25 Des 2026), diganti
  // di posisi yang sama supaya urutan tidak berubah.
  const asalPerSlug = new Map<string, { indeks: number; spesifik: boolean }>();
  const terlihat = new Set<string>();
  const mentah = root.addons
    .map((a, i) => ({ a, i }))
    .sort((x, y) => {
      const ux = Number((x.a as any)?.urutan); const uy = Number((y.a as any)?.urutan);
      return (Number.isFinite(ux) ? ux : 9999) - (Number.isFinite(uy) ? uy : 9999) || x.i - y.i;
    });
  for (const { a } of mentah) {
    if (!a || typeof a !== 'object') continue;
    const r = a as Record<string, unknown>;
    if (r.tayang === false || r.tayang === 0
      || ['false', 'tidak', 'no', '0', 'draf', 'draft'].includes(teksKk(r.tayang).toLowerCase())) continue;
    const judul = teksKk(r.judul) || teksKk(r.label) || teksKk(r.nama);
    if (!judul) continue;
    const tingkat = tingkatKk(r.tingkat ?? r.termasukPaket);
    const kesepakatan = boolKk(r.hargaKesepakatan);
    const hargaMentah = r.harga ?? r.hargaIdeal;
    // Harga hanya angka sungguhan / string digit polos;
    // "250.000" ambigu (ribuan vs desimal) ditolak, bukan
    // dibaca jadi Rp250.
    const hargaNum = typeof hargaMentah === 'number' ? hargaMentah
      : typeof hargaMentah === 'string' && /^\d+$/.test(hargaMentah.trim())
        ? Number(hargaMentah.trim()) : null;
    // Modul berbayar wajib harga valid >0; kesepakatan/rusak
    // tidak ditampilkan supaya estimasi tetap angka jujur.
    if (tingkat !== 'basic' && (kesepakatan || hargaNum == null || !Number.isFinite(hargaNum) || hargaNum <= 0)) continue;
    const paketSlug = slugAmanKalkulator(r.paketSlug) || slugAmanKalkulator(r.layananSlug)
      || slugAmanKalkulator(r.slugLayanan);
    const slug = slugAmanKalkulator(r.slug) || slugAmanKalkulator(r.id)
      || slugAmanKalkulator(judul);
    if (!slug) continue;
    const kunci = `${paketSlug}::${slug}`;
    if (terlihat.has(kunci)) continue;
    terlihat.add(kunci);
    const addon: AddonKalkulator = {
      slug, judul,
      judulEn: teksKk(r.judulEn) || teksKk(r.labelEn) || judul,
      deskripsi: teksKk(r.deskripsi),
      deskripsiEn: teksKk(r.deskripsiEn) || teksKk(r.deskripsi),
      harga: tingkat === 'basic' ? 0 : hargaNum,
      ...(kesepakatan && tingkat === 'basic' ? { hargaKesepakatan: true } : {}),
      periode: teksKk(r.periode),
      urutan: Number.isFinite(Number(r.urutan)) ? Number(r.urutan) : 9999,
      tayang: true, paketSlug, tingkat,
      kategori: teksKk(r.kategori) || 'Lainnya',
      kategoriEn: teksKk(r.kategoriEn) || teksKk(r.kategori) || 'Other',
    };
    addons.push(addon);
    const modul: ModulTambahan = {
      id: slug, label: judul, labelEn: addon.judulEn, tingkat,
      kategori: addon.kategori, kategoriEn: addon.kategoriEn,
      hargaIdeal: tingkat === 'basic' ? 0 : (hargaNum as number),
      ...(addon.deskripsi ? { deskripsi: addon.deskripsi, deskripsiEn: addon.deskripsiEn } : {}),
      ...(akhiranPeriodeAddon(addon.periode)
        ? { periode: akhiranPeriodeAddon(addon.periode), periodeEn: akhiranPeriodeAddon(addon.periode, true) }
        : {}),
    };
    const tujuan = paketSlug ? [paketSlug] : Object.keys(modulKalkulatorPerSlug);
    for (const s of tujuan) {
      const daftar = (perSlug[s] ??= []);
      const kunciAsal = `${s}::${slug}`;
      const asal = asalPerSlug.get(kunciAsal);
      if (!asal) {
        asalPerSlug.set(kunciAsal, { indeks: daftar.length, spesifik: !!paketSlug });
        daftar.push(modul);
      } else if (paketSlug && !asal.spesifik) {
        // Spesifik layanan menggantikan global slug sama:
        // satu modul, satu hitungan, harga spesifik.
        daftar[asal.indeks] = modul;
        asal.spesifik = true;
      }
      // Global sesudah spesifik (atau dobel sejenis yang
      // lolos kunci) dibuang: tidak dobel tampil/hitung.
    }
  }
  if (!addons.length) return null;
  return {
    judul: teksKk(root.judul), judulEn: teksKk(root.judulEn) || teksKk(root.judul),
    deskripsi: teksKk(root.deskripsi),
    deskripsiEn: teksKk(root.deskripsiEn) || teksKk(root.deskripsi),
    addons, perSlug,
  };
}

declare const __MKS_SUPABASE_URL__: string;
declare const __MKS_SUPABASE_ANON_KEY__: string;

const envKk = (nama: string): string =>
  (typeof process !== 'undefined' ? process.env?.[nama] : '') || '';
const urlKkSupabase = (
  (typeof __MKS_SUPABASE_URL__ === 'undefined' ? '' : __MKS_SUPABASE_URL__) ||
  (import.meta.env?.PUBLIC_SUPABASE_URL as string | undefined) ||
  envKk('PUBLIC_SUPABASE_URL') || envKk('SUPABASE_URL') || ''
).replace(/\/$/, '');
const anonKk =
  (typeof __MKS_SUPABASE_ANON_KEY__ === 'undefined' ? '' : __MKS_SUPABASE_ANON_KEY__) ||
  (import.meta.env?.PUBLIC_SUPABASE_ANON_KEY as string | undefined) ||
  envKk('PUBLIC_SUPABASE_ANON_KEY') || envKk('SUPABASE_ANON_KEY') ||
  envKk('SUPABASE_PUBLISHABLE_KEY') || '';

/**
 * Baca addons kalkulator segar dari Supabase (ISR ~300 dtk
 * sejalan paketanJasa); cadangan daftar kode bila koleksi
 * belum ada/gagal/kosong/rusak — tampilan tidak kosong.
 */
let cacheKalkulator: { nilai: Record<string, ModulTambahan[]>; sampai: number } | null = null;
let prosesKalkulator: Promise<Record<string, ModulTambahan[]>> | null = null;

/** Regenerasi bersamaan berbagi satu tarikan (hemat egress). */
export function ambilKalkulator(): Promise<Record<string, ModulTambahan[]>> {
  if (cacheKalkulator && Date.now() < cacheKalkulator.sampai)
    return Promise.resolve(cacheKalkulator.nilai);
  if (prosesKalkulator) return prosesKalkulator;
  prosesKalkulator = ambilKalkulatorSekali().finally(() => {
    prosesKalkulator = null;
  });
  return prosesKalkulator;
}

async function ambilKalkulatorSekali(): Promise<Record<string, ModulTambahan[]>> {
  const simpan = (nilai: Record<string, ModulTambahan[]>) => {
    cacheKalkulator = { nilai, sampai: Date.now() + 120000 };
    return nilai;
  };
  if (!urlKkSupabase || !anonKk) return simpan(modulKalkulatorPerSlug);
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 8000);
    const res = await fetch(
      `${urlKkSupabase}/rest/v1/site_content?select=value&key=eq.kalkulatorLayanan`,
      { headers: { apikey: anonKk, Authorization: `Bearer ${anonKk}` }, signal: ctrl.signal, cache: 'no-store' },
    );
    clearTimeout(t);
    if (!res.ok) return simpan(modulKalkulatorPerSlug);
    const rows = await res.json();
    const nilai = Array.isArray(rows) ? rows[0]?.value : null;
    const koleksi = nilai == null ? null : normalisasiKalkulator(nilai);
    return simpan(koleksi ? koleksi.perSlug : modulKalkulatorPerSlug);
  } catch {
    return simpan(modulKalkulatorPerSlug);
  }
}
