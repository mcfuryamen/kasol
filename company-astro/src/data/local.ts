// Konten portofolio Kasir Solo — konteks diadopsi dari kasol-v1 (PT Mesin Kasir Solo)

export const site = {
  brand: 'KASIRSOLO',
  legalName: 'PT Mesin Kasir Solo',
  tagline: 'Pusat Mesin Kasir Terbesar di Solo',
  heroSubtitle:
    'Aset Digital & sistem POS yang bikin ruko lo kerja otomatis — tanpa perlu lo tongkrongin tiap hari.',
  established: 'ESTABLISHED 2015 // SURAKARTA',
  whatsapp: '628816566935',
  email: '',
  phoneDisplay: '+62 881-6566-935',
  address: {
    legal: {
      label: 'Markas Legal',
      street: 'Perum Graha Tiara 2 B1, Kartasura',
      city: 'Sukoharjo, Jawa Tengah 57557',
      mapsQuery: '',
    },
    operational: {
      label: 'Markas Operasional',
      street: 'Gumiring 04/04, Sidomulyo, Banjarejo',
      city: 'Kab. Blora, Jawa Tengah 58253',
      mapsQuery: '',
    },
  },
  stats: [
    { value: '500+', label: 'Klien Mesin Kasir' },
    { value: 'Se-Indonesia', label: 'Kirim' },
    { value: '99%', label: 'Uptime Server' },
    { value: 'Jam Kerja', label: 'Support Teknis' },
  ],
};

export const apps = [
  {
    id: 'rosok',
    name: 'Rosok',
    type: 'Aplikasi Kasir',
    desc: 'POS flagship untuk warung & toko — offline-first, jalan penuh di HP. Transaksi, stok, laporan, dan buka-tutup kas dalam satu app.',
    tags: ['Offline-first', 'PWA', 'Laporan Otomatis'],
  },
  {
    id: 'kaki5',
    name: 'Kaki Lima',
    type: 'Aplikasi Kasir',
    desc: 'Kasir untuk pedagang keliling & gerobak. Ringan di HP spek rendah, tahan pesanan, grafik penjualan, dan lisensi seumur hidup.',
    tags: ['Mobile', 'Tahan Pesanan', 'Kuota Transaksi'],
  },
  {
    id: 'shop',
    name: 'Shop',
    type: 'Web Katalog',
    desc: 'Katalog & funnel pemasaran seluruh aplikasi — produk, harga, dan kontak terpusat, tersambung Supabase.',
    tags: ['Katalog', 'Funnel', 'Supabase'],
  },
];

// Shape adopsi dari kasol-v2 (packages/types/product.ts ProductCatalogue) —
// dikelola via Control Center > Konten Web > tab "hardware" (JSON).
export interface HardwareItem {
  id: number;
  name: string;
  price: number;
  image: string;
  gallery: string[];
  desc: string;
  review: string;
  specs: string[];
  inBox: string[];
  weight: string;
  dimensions: string;
  tag?: string;
  category: 'ANDROID' | 'PC' | 'PERIPHERALS';
  /** Versi Inggris dari Supabase (field `en`); kosong = fallback ID. */
  en?: {
    name?: string; desc?: string; review?: string;
    specs?: string[]; inBox?: string[]; tag?: string;
  };
}

export const hwCategoryLabel: Record<HardwareItem['category'], string> = {
  ANDROID: 'POS Android',
  PC: 'Desktop PC',
  PERIPHERALS: 'Aksesoris',
};

export const hardware: HardwareItem[] = [
  {
    id: 1,
    name: 'MKS Fighter V1',
    price: 3500000,
    image: 'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_400/company/portofolio/batik-solo-modern-surakarta.webp',
    gallery: [
      'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_800/company/portofolio/batik-solo-modern-surakarta.webp',
      'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_800/company/hardware/mks-fighter-v1-galeri-2.webp',
      'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_800/company/hardware/mks-fighter-v1-galeri-3.webp',
    ],
    desc: 'Paket Kasir Android lengkap + Printer Thermal 58mm. Siap tempur untuk warung & cafe.',
    review:
      'Ini bukan tablet mainan. Gue rakit MKS Fighter V1 khusus buat lo yang butuh kecepatan. Layar responsif, gak pake lag pas jam sibuk. Printer thermal-nya ngebut, struk keluar sebelum pelanggan sempet kedip. Cocok banget buat Warung Makan, Cafe, atau Booth Minuman yang transaksinya ratusan per hari.',
    specs: ['Layar 10.1 Inch IPS', 'Printer Thermal 58mm Built-in', 'Android 11 OS', 'RAM 4GB / ROM 32GB', 'Battery 5000mAh'],
    inBox: ['Unit Utama MKS Fighter', 'Adaptor Power', 'Roll Kertas Thermal (Starter)', 'Manual Book', 'Kartu Garansi'],
    weight: '2.5 Kg',
    dimensions: '30 x 25 x 15 cm',
    tag: 'BEST SELLER',
    category: 'ANDROID',
  },
  {
    id: 2,
    name: 'Thermal Savage 80mm',
    price: 1250000,
    image: 'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_400/company/hardware/thermal-savage-80mm.webp',
    gallery: [
      'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_800/company/hardware/thermal-savage-80mm.webp',
      'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_800/company/hardware/thermal-savage-80mm-galeri-2.webp',
    ],
    desc: 'Printer dapur heavy duty. Auto cutter. Koneksi LAN + USB. Anti macet saat rush hour.',
    review:
      'Printer ini badak. Lo geber cetak 1000 struk sehari juga dia ketawa doang. Fitur Auto-Cutter nya tajem, gak bikin kertas nyangkut (paper jam) yang bikin emosi koki. Wajib punya buat dapur restoran yang hectic.',
    specs: ['Paper Width 80mm', 'Speed 260mm/sec', 'Interface: USB + LAN + Serial', 'Auto Cutter: 1.5 Million Cuts', 'Wall Mountable'],
    inBox: ['Printer Unit', 'Kabel USB & Power', 'CD Driver', 'Sample Paper 80mm'],
    weight: '1.8 Kg',
    dimensions: '19 x 14 x 14 cm',
    tag: 'HEAVY DUTY',
    category: 'PERIPHERALS',
  },
  {
    id: 3,
    name: 'Scanner Laser Gun',
    price: 450000,
    image: 'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_400/company/hardware/scanner-laser-gun.webp',
    gallery: [
      'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_800/company/hardware/scanner-laser-gun.webp',
      'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_800/company/portofolio/logistik-maju-bersama-semarang.webp',
    ],
    desc: 'Barcode scanner 1D/2D. Baca barcode lecek? Bisa. Respon milidetik.',
    review:
      "Scanner ini matanya tajem. Barcode lecek, basah, atau kepotong dikit masih bisa kebaca. Gak perlu ngeker-ngeker lama yang bikin antrian kasir panjang. Trigger-nya empuk, enak buat scan barang grosiran yang banyak.",
    specs: ['Sensor: CMOS', 'Scan Speed: 300 scans/sec', 'Drop Test: 1.5 Meter', 'Cable Length: 2M', 'Mode: Manual & Continuous'],
    inBox: ['Scanner Gun', 'Stand/Holder', 'Kabel USB', 'Manual Config'],
    weight: '0.5 Kg',
    dimensions: '17 x 10 x 7 cm',
    category: 'PERIPHERALS',
  },
  {
    id: 4,
    name: 'MKS Pro Tablet',
    price: 2800000,
    image: 'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_400/company/hardware/mks-pro-tablet.webp',
    gallery: [
      'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_800/company/hardware/mks-pro-tablet.webp',
      'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_800/company/hardware/mks-pro-tablet-galeri-2.webp',
    ],
    desc: 'Tablet khusus POS. Baterai badak 8000mAh. Layar IPS jernih. Sudah include stand metal.',
    review:
      'Bukan tablet cina murahan yang dipake sebulan jebol. Ini Industrial Grade. Baterai 8000mAh kuat seharian tanpa colok charger. Stand metalnya kokoh, gak goyang pas ditutul-tul pelanggan.',
    specs: ['Screen: 10.1 FHD IPS', 'CPU: Octa Core 2.0GHz', 'RAM 4GB / Storage 64GB', 'Battery: 8000mAh', '4G LTE Support'],
    inBox: ['Tablet Unit', 'Metal Stand', 'Charger Fast Charging', 'Sim Ejector'],
    weight: '1.2 Kg',
    dimensions: '24 x 17 x 0.9 cm',
    category: 'ANDROID',
  },
  {
    id: 5,
    name: 'PC All-in-One Commander',
    price: 8500000,
    image: 'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_400/company/hardware/pc-all-in-one-commander.webp',
    gallery: [
      'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_800/company/hardware/pc-all-in-one-commander.webp',
      'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_800/company/hardware/pc-all-in-one-commander-galeri-2.webp',
    ],
    desc: 'PC Touchscreen Industrial Grade. Core i5, RAM 8GB, SSD 256GB. Tahan nyala 24 jam nonstop.',
    review:
      'Ini mesin perang sesungguhnya buat Minimarket atau Resto besar. Fanless design (gak berisik & gak nyedot debu). Touchscreen kapasitif responsif banget. Dinyalain 24 jam non-stop aman sentosa.',
    specs: ['Intel Core i5 Gen 11', 'RAM 8GB DDR4 (Upgradable)', 'SSD 256GB NVMe', 'Screen: 15.6 Inch True Flat', 'Win 10 IoT Enterprise'],
    inBox: ['AIO PC Unit', 'Power Adapter', 'Keyboard & Mouse Wireless', 'Driver'],
    weight: '5.5 Kg',
    dimensions: '40 x 35 x 25 cm',
    tag: 'PREMIUM',
    category: 'PC',
  },
  {
    id: 6,
    name: 'Cash Drawer Baja',
    price: 650000,
    image: 'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_400/company/hardware/cash-drawer-baja.webp',
    gallery: [
      'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_800/company/hardware/cash-drawer-baja.webp',
    ],
    desc: 'Laci uang full metal. Koneksi RJ11 ke printer. Penjepit uang besi, bukan plastik murahan.',
    review:
      "Laci uang yang bunyinya 'Cring' nya mantep. Full metal body, ditendang maling gak bakal penyok. Penjepit uangnya besi, bukan plastik yang gampang patah. Koneksi RJ11 otomatis kebuka pas struk keluar.",
    specs: ['Material: Heavy Duty Steel', 'Interface: RJ11', 'Tray: 5 Bills / 8 Coins', 'Lock: 3-Position Key Lock', 'Cycle: 1 Million Opens'],
    inBox: ['Cash Drawer Unit', 'Kunci (2 Pcs)', 'Kabel RJ11'],
    weight: '4.2 Kg',
    dimensions: '41 x 42 x 10 cm',
    category: 'PERIPHERALS',
  },
];

export const portal = [
  {
    id: 'dapur',
    name: 'Dapur SPPG',
    tagline: 'Manajemen Dapur MBG',
    desc: 'Audit stok, distribusi QR Code, dan laporan kepatuhan Juknis BGN untuk dapur umum & katering Makan Bergizi Gratis.',
  },
];

export const problems = [
  {
    title: 'Duit Bocor Alus',
    desc: "Kembalian salah, nota ilang, atau 'mark-up' harga sama karyawan nakal. Dikit sih, tapi tiap hari. Boncos, Bos!",
  },
  {
    title: 'Stok Barang Ghaib',
    desc: 'Di catetan ada, di rak kosong. Lo bingung duitnya lari kemana, padahal barang abis. Capek hati.',
  },
  {
    title: 'Lo Jadi Tahanan Toko',
    desc: 'Gak berani ninggalin toko karena takut dikadalin. Bisnis jalan, tapi hidup lo gak tenang.',
  },
];

export const solutions = [
  {
    title: 'Sistem Anti-Tuyul (Fraud)',
    desc: 'Setiap sen kecatet di mesin kasir. Void/batal transaksi butuh password lo. Karyawan gak bisa macem-macem.',
  },
  {
    title: 'Stok Opname Otomatis',
    desc: 'Sistem bakal teriak kalau stok tipis. Belanja barang jadi terukur, gak pake feeling doang.',
  },
  {
    title: 'Asisten Digital 24 Jam',
    desc: 'Mesin ini gak pernah sakit, gak pernah cuti, dan gak bakal resign. Hemat gaji admin, profit naik.',
  },
];

export const cities = [
  { slug: 'solo', name: 'Solo (Surakarta)', type: 'Kandang' },
  { slug: 'sukoharjo', name: 'Sukoharjo', type: 'Kandang' },
  { slug: 'klaten', name: 'Klaten', type: 'Kandang' },
  { slug: 'boyolali', name: 'Boyolali', type: 'Kandang' },
  { slug: 'sragen', name: 'Sragen', type: 'Kandang' },
  { slug: 'karanganyar', name: 'Karanganyar', type: 'Kandang' },
  { slug: 'wonogiri', name: 'Wonogiri', type: 'Kandang' },
  { slug: 'semarang', name: 'Semarang', type: 'Ekspansi' },
  { slug: 'jogja', name: 'Yogyakarta', type: 'Ekspansi' },
  { slug: 'surabaya', name: 'Surabaya', type: 'Ekspansi' },
  { slug: 'madiun', name: 'Madiun', type: 'Ekspansi' },
  { slug: 'ngawi', name: 'Ngawi', type: 'Ekspansi' },
];

export const formatRupiah = (n: number) =>
  'Rp ' + new Intl.NumberFormat('id-ID').format(n);

// ---------- PORTOFOLIO PROYEK (klien riil, sumber: kasol-v2) ----------

export type ProjectCategory = 'PHYSICAL' | 'DIGITAL';

/** Satu foto galeri proyek: thumbnail grid + versi besar modal. */
export interface FotoProyek {
  url: string;
  besar: string;
  alt: string;
  altEn?: string;
}

/** Narasi detail proyek: tiga kartu cerita di halaman detail.
 *  Diisi dari field `cerita`/`story` site_content.projects
 *  (Control) atau cadangan editorial data/cerita-proyek.ts. */
export interface CeritaProyek {
  tantangan?: string;
  dikerjakan?: string;
  hasil?: string;
}

/** Seksi spek detail proyek: grup spek (mis. Teknologi / Sistem /
 *  SEO-Legal-Mobile) berisi daftar item. Diisi dari field `spek`
 *  site_content.projects (Control) atau cadangan editorial
 *  data/cerita-proyek.ts; kosong = seksi tidak tampil. */
export interface SpekProyek {
  grup: string;
  item: string[];
}

export interface Project {
  slug: string;
  title: string;
  client: string;
  city: string;
  category: ProjectCategory;
  tag: string;
  desc: string;
  image: string;
  /** Galeri foto dari database (field gallery/images/photos); diisi loader. */
  gallery?: FotoProyek[];
  value?: string;
  duration?: string;
  /** Tautan website/proyek live (opsional, dari Control/Supabase).
   *  Hanya URL http(s) valid yang lolos loader; kosong = tanpa
   *  tombol tautan proyek (tidak dikarang). */
  url?: string;
  /** Portofolio utama/unggulan (hero portofolio). */
  unggulan?: boolean;
  /** Narasi Tantangan/Yang Dikerjakan/Hasil; kosong = fallback
   *  generik per kategori di logic/portofolio.ts. */
  cerita?: CeritaProyek;
  /** Seksi spek detail (template web/webapp); kosong = tak tampil. */
  spek?: SpekProyek[];
  /** Versi Inggris dari Supabase (field `en`); kosong = fallback ID. */
  en?: {
    title?: string; desc?: string; tag?: string; categoryLabel?: string;
    city?: string; client?: string; duration?: string;
    cerita?: CeritaProyek;
    spek?: SpekProyek[];
  };
}

export const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/* Cadangan editorial saja; daftar proyek tayang selalu dari
   Supabase site_content.projects (loader data/portfolio.ts,
   hanyaRemote). Nilai proyek TIDAK ditanam di sini: satu-satunya
   sumbernya field value yang diisi di Control, supaya ganti
   nilai di Control tidak pernah kalah oleh angka di kode. */
const RAW_PROJECTS: Omit<Project, 'slug'>[] = [
  {
    title: 'Instalasi & Training Mesin Kasir Android Desktop — Fauzan Net',
    client: 'Fauzan Net',
    city: 'Sragen',
    category: 'PHYSICAL',
    tag: 'Hardware & Instalasi',
    desc: 'Penyusunan struktur kategori produk yang sistematis dan optimalisasi manajemen database, plus training operasional kasir sampai tim toko mandiri.',
    image: 'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_800/company/portofolio/fauzan-net-sragen.webp',
    duration: '3 Hari',
  },
  {
    title: 'Mesin Kasir Android Desktop Touchscreen — Short Coffee',
    client: 'Short Coffee',
    city: 'Surakarta',
    category: 'PHYSICAL',
    tag: 'Hardware & Instalasi',
    desc: 'Tantangan: menghadirkan area kasir yang selaras estetika interior kedai. Solusinya mesin kasir touchscreen Android yang ramping dan senyap.',
    image: 'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_800/company/portofolio/short-coffee-surakarta.webp',
  },
  {
    title: 'Instalasi & Training Mesin Kasir Komputer — Orinawa',
    client: 'Orinawa',
    city: 'BTC Solo',
    category: 'PHYSICAL',
    tag: 'Hardware & Instalasi',
    desc: 'Volume transaksi harian tinggi menuntut mesin kasir komputer full-setup: scanner cepat, printer kasir, dan alur kasir yang dipangkas langkahnya.',
    image: 'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_800/company/portofolio/orinawa-btc-solo.webp',
  },
  {
    title: 'Cafe POS System Dual Screen — Kopi Kenangan Mantan',
    client: 'Kopi Kenangan Mantan',
    city: 'Wonogiri',
    category: 'PHYSICAL',
    tag: 'Hardware & Instalasi',
    desc: 'Instalasi sistem Point of Sales dual screen: kasir depan menerima pesanan, dapur menerima antrian real-time. Tidak ada nota yang tercecer.',
    image: 'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_800/company/portofolio/kopi-kenangan-mantan-wonogiri.webp',
  },
  {
    title: 'Retail Management System — Toko Kelontong Berkah',
    client: 'Toko Kelontong Berkah',
    city: 'Solo Raya',
    category: 'PHYSICAL',
    tag: 'Hardware & Instalasi',
    desc: 'Implementasi barcode scanner omni-directional untuk percepatan transaksi di jam sibuk, lengkap dengan manajemen stok grosir-eceran.',
    image: 'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_800/company/portofolio/toko-kelontong-berkah-solo-raya.webp',
  },
  {
    title: 'Restaurant Management — Steak House',
    client: 'Steak House',
    city: 'Surakarta',
    category: 'PHYSICAL',
    tag: 'Hardware & Instalasi',
    desc: 'Setup full kitchen display system (KDS) menggantikan printer kertas — dapur jadi kering, rapi, dan efisien.',
    image: 'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_800/company/portofolio/steak-house-surakarta.webp',
  },
  {
    title: 'Website Company Profile — Pasirmas Barkah',
    client: 'Pasirmas Barkah',
    city: 'Rembang',
    category: 'DIGITAL',
    tag: 'Solusi Bisnis',
    desc: 'Pengembangan website profil perusahaan komprehensif yang mengintegrasikan seluruh lini bisnis strategis untuk memvalidasi kredibilitas.',
    image: 'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_800/company/portofolio/pasirmas-barkah-rembang.webp',
    duration: '21 Hari',
  },
  {
    title: 'Website Klinik — Dinara Skincare',
    client: 'Dinara Skincare',
    city: 'Sukoharjo',
    category: 'DIGITAL',
    tag: 'Solusi Bisnis',
    desc: 'Website live Klinik Pratama Dinara, Gentan Baki Sukoharjo: katalog perawatan, paket, produk, tim, FAQ, rating Google 4,9/19 ulasan, konsultasi WhatsApp, plus dashboard multi-role, POS, reservasi, dan reseller. PageSpeed resmi 24 Desember 2026: mobile & desktop Performance 100, Accessibility 95, Best Practices 100, SEO 100 — capture skornya di galeri bawah.',
    image: 'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_800/company/portofolio/dinara-skincare-sukoharjo.webp',
    url: 'https://www.dinaraskincare.my.id',
    unggulan: true,
  },
  {
    title: 'Digital Marketing Executive — KPF Semarang',
    client: 'KPF Semarang (Broker Trading Emas)',
    city: 'Semarang',
    category: 'DIGITAL',
    tag: 'Solusi Bisnis',
    desc: 'Strategi pemasaran digital: analisis mendalam perilaku pasar dan eksekusi kampanye terukur untuk broker komoditi emas.',
    image: 'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_800/company/portofolio/kpf-semarang-broker-trading-emas-semarang.webp',
  },
  {
    title: 'E-Commerce Integration — Batik Solo Modern',
    client: 'Batik Solo Modern',
    city: 'Surakarta',
    category: 'DIGITAL',
    tag: 'Solusi Bisnis',
    desc: 'Pembangunan platform e-commerce terintegrasi payment gateway dan perhitungan ongkir otomatis — batik jualan ke seluruh Indonesia.',
    image: 'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_800/company/portofolio/batik-solo-modern-surakarta.webp',
  },
  {
    title: 'Company Profile — Konstruksi Jaya Abadi',
    client: 'Konstruksi Jaya Abadi',
    city: 'Solo Raya',
    category: 'DIGITAL',
    tag: 'Solusi Bisnis',
    desc: 'Desain website korporat dengan portofolio proyek interaktif dan sistem tender online.',
    image: 'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_800/company/portofolio/konstruksi-jaya-abadi-solo-raya.webp',
  },
  {
    title: 'SEO Optimization — Klinik Kecantikan Glowing',
    client: 'Klinik Kecantikan Glowing',
    city: 'Solo Raya',
    category: 'DIGITAL',
    tag: 'Solusi Bisnis',
    desc: 'Optimasi SEO lokal untuk mendominasi kata kunci pencarian klinik kecantikan di area Solo Raya.',
    image: 'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_800/company/portofolio/klinik-kecantikan-glowing-solo-raya.webp',
  },
  {
    title: 'Web Company Profile — Logistik Maju Bersama',
    client: 'Logistik Maju Bersama',
    city: 'Semarang',
    category: 'DIGITAL',
    tag: 'Solusi Bisnis',
    desc: 'Transformasi digital perusahaan logistik dengan fitur tracking armada dan integrasi sistem inventaris real-time.',
    image: 'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_800/company/portofolio/logistik-maju-bersama-semarang.webp',
    duration: '25 Hari',
  },
  {
    title: 'Sistem Manajemen Franchise — Ayam Geprek Juara',
    client: 'Ayam Geprek Juara',
    city: 'Se-Indonesia',
    category: 'DIGITAL',
    tag: 'Solusi Bisnis',
    desc: 'Dashboard monitoring royalti dan supply chain terpusat untuk 50+ cabang di seluruh Indonesia.',
    image: 'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_800/company/portofolio/ayam-geprek-juara-se-indonesia.webp',
  },
  {
    title: 'Smart School System — SMA Negeri 1 Solo',
    client: 'SMA Negeri 1 Solo',
    city: 'Surakarta',
    category: 'DIGITAL',
    tag: 'Solusi Bisnis',
    desc: 'Digitalisasi administrasi sekolah, pembayaran SPP online, dan sistem raport digital terintegrasi.',
    image: 'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_800/company/portofolio/sma-negeri-1-solo-surakarta.webp',
  },
  {
    title: 'Sistem Informasi Desa (SID) — Desa Wisata',
    client: 'Desa Wisata',
    city: 'Karanganyar',
    category: 'DIGITAL',
    tag: 'Solusi Bisnis',
    desc: 'Portal pelayanan publik desa mandiri untuk pengurusan surat menyurat dan transparansi dana desa.',
    image: 'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_800/company/portofolio/desa-wisata-karanganyar.webp',
  },
  {
    title: 'Inventory Control System — Pabrik Tekstil',
    client: 'Pabrik Tekstil',
    city: 'Surakarta',
    category: 'DIGITAL',
    tag: 'Solusi Bisnis',
    desc: 'Otomatisasi pencatatan bahan baku dan barang jadi menggunakan sistem barcode industrial.',
    image: 'https://res.cloudinary.com/khljyz4o/image/upload/f_auto,q_auto,w_800/company/portofolio/pabrik-tekstil-surakarta.webp',
  },
];

export const projects: Project[] = RAW_PROJECTS.map((p) => ({
  ...p,
  slug: slugify(`${p.client}-${p.city}`),
}));

export const getProject = (slug: string) =>
  projects.find((p) => p.slug === slug);

export const categoryLabel: Record<ProjectCategory, string> = {
  PHYSICAL: 'Mesin Kasir (Fisik)',
  DIGITAL: 'Software & Web (Digital)',
};

// ---------- JASA DIGITAL (porting dari kasol-v1 ServicesGrid) ----------

export const services = [
  {
    id: 'web',
    title: 'Web Konversi Tinggi',
    subtitle: 'Landing Page / Company Profile',
    desc: 'Bukan website cantik doang — mesin penangkap lead: cepat di HP, jelas harganya, langsung nyambung ke WhatsApp lo.',
  },
  {
    id: 'erp',
    title: 'Sistem ERP Custom',
    subtitle: 'Web App / Internal System',
    desc: 'Sistem internal untuk back-office dan operasional — dirakit sesuai alur kerja, bukan memaksa alur kerja ikut sistem.',
  },
  {
    id: 'seo',
    title: 'Jajah Google (SEO)',
    subtitle: 'SEO & Local Search',
    desc: 'Bikin website usaha lo ketemu pas orang nyari jasanya di kota lo: kata kunci, halaman layanan dan kota, konten yang jawab pertanyaan pembeli. Profil Google Bisnis dijual terpisah.',
  },
];

// ---------- SOCIAL PROOF ----------
// ⚠️ MOCK DATA — semua entri di bawah ini FIKTIF untuk demo visual.
// ⚠️ Ganti dengan data riil (orders/leads/testimoni asli dari Supabase/control)
// ⚠️ SEBELUM situs dipasarkan ke publik. Jangan launch dengan blok ini aktif.

export const testimonials = [
  {
    quote:
      'Dulu tutup toko 2 jam buat rekap nota. Sekarang laporan tinggal buka HP. Mesinnya gak pernah rewel, kalaupun ada tinggal WA — dijawab founder langsung.',
    name: 'Pak Budi',
    business: 'Kopi Senja — Surakarta',
    since: 'Pakai sejak 2024',
  },
  {
    quote:
      'Stok 800 SKU kelar opname 10 menit. Yang bikin tenang: tiap transaksi kecatet, gak bisa ada duit hilang tanpa jejak.',
    name: 'Bu Ani',
    business: 'Toko Kelontong Berkah — Solo',
    since: 'Pakai sejak 2025',
  },
  {
    quote:
      'Franchise saya 12 cabang. Royalti dan stokpus sekarang keliatan dari satu dashboard. Tim support-nya beneran orang, bukan bot.',
    name: 'Om Fajar',
    business: 'Ayam Geprek Juara — Se-Indonesia',
    since: 'Pakai sejak 2023',
  },
];

// ---------- HALAMAN TENTANG (adopsi penuh dari kasol-v1 components/about) ----------

export const about = {
  founder: {
    name: 'Amin Maghfuri',
    role: 'Founder & Survivor',
    kicker: 'Commanding Officer',
    tagline: 'The Architect of Kasir Solo Ecosystem',
    battleTested: 'Battle-Tested Since 2015',
    quote:
      'Developer lain bikin fitur di ruangan ber-AC. Gue bikin fitur di lapangan panas, sambil ngadepin komplain pelanggan dan selisih stok nyata. Gue tau rasanya boncos.',
    // ⚠️ MOCK — ganti dengan foto founder asli (portrait 3:4) sebelum launch.
    portrait: null as string | null,
  },
  story: {
    quoteHeading: '"Cerita di balik Kasir Solo"',
    body:
      'Tahun 2022, gue pernah \'mati suri\'. Aset digital ilang, domain diambil orang, profil Google Bisnis disuspend. Pernah juga dikadalin sama karyawan. Sistem berantakan gara-gara gue terlalu percaya sama \'manusia\' tanpa sistem kontrol.',
    lesson: 'Gue belajar satu hal mahal: Bisnis tanpa sistem yang kuat cuma nunggu waktu buat meledak.',
    turnTitle: 'Titik Balik (The Turn)',
    turn: [
      'Dari kehancuran itu, gue bangun ulang semuanya sendirian. Bukan buat bales dendam, tapi buat mastiin <strong>lo gak perlu ngerasain sakit yang gue rasain.</strong>',
      '<strong>Kasir Solo Ecosystem</strong> yang gue rakit sekarang lahir dari trauma itu. Ini bukan sekadar alat jualan, ini adalah <strong>asuransi</strong> buat bisnis lo. Gue desain fitur-fiturnya berdasarkan apa yang <em>nyelametin duit</em>, bukan cuma apa yang <em>keliatan canggih</em>.',
    ],
  },
  timeline: [
    {
      chapter: 'Chapter 1', year: '2015', title: 'Sales Jalanan', tone: 'orange', icon: 'history',
      text: 'Tanpa tim, tanpa investor. Gue jalan kaki <em>door-to-door</em> nawarin mesin kasir di Solo Raya. Diusir satpam, diketawain owner toko, itu sarapan pagi gue. Di fase ini gue belajar satu hal: <strong>Pedagang butuh solusi praktis, bukan teori teknis ribet.</strong>',
    },
    {
      chapter: 'Chapter 2', year: '2019', title: 'Raja Kecil', tone: 'blue', icon: 'rocket',
      text: 'Kerja keras gue kebayar. 500+ outlet pake alat gue. Gue ngerasa di atas angin. Tim makin gede, omzet naik. Tapi gue lengah. Gue lupa kalau <strong>Sistem Kontrol Internal</strong> itu lebih penting daripada omzet.',
    },
    {
      chapter: 'Chapter 3', year: '2022', title: 'Kiamat Kecil', tone: 'red', icon: 'skull',
      text: 'Cashflow macet, infrastruktur digital runtuh. Domain legendaris hangus dan diambil orang karena keteledoran manajemen aset. Reputasi nasional lenyap sekejap. Gue balik ke titik nol. Sendirian lagi.',
    },
    {
      chapter: 'Chapter 4', year: '2025', title: 'Mode Perang', tone: 'orange', icon: 'sunrise',
      quote: '"Gue balik bukan buat main-main. Gue balik buat ngasih lo senjata biar bisnis lo gak ancur kayak gue dulu."',
      text: 'Dengan pondasi Kasir Solo Ecosystem yang jauh lebih kuat. Gue bukan lagi sekadar vendor mesin kasir. Gue partner yang jagain benteng pertahanan bisnis lo.',
    },
  ],
  office: {
    title: 'Markas Mesin Kasir Solo',
    sub: 'Tempat di mana ide liar dieksekusi jadi solusi nyata. Dari garasi kecil gue sulap jadi markas Mesin Kasir Solo.',
    // ⚠️ MOCK — ganti foto kantor asli sebelum launch.
    image: null as string | null,
  },
};

// ---------- PROYEK PER KOTA ( utk halaman /kota/[slug] ) ----------
export const CITY_ALIASES: Record<string, string[]> = {
  solo: ['Surakarta', 'BTC Solo', 'Solo Raya', 'Solo'],
  sukoharjo: ['Sukoharjo'],
  klaten: ['Klaten'],
  boyolali: ['Boyolali'],
  sragen: ['Sragen'],
  karanganyar: ['Karanganyar'],
  wonogiri: ['Wonogiri'],
  semarang: ['Semarang'],
  jogja: ['Yogyakarta', 'Jogja'],
  surabaya: ['Surabaya'],
  madiun: ['Madiun'],
  ngawi: ['Ngawi'],
};

export const projectsForCity = (slug: string): Project[] => {
  const aliases = CITY_ALIASES[slug] ?? [];
  return projects.filter((p) => aliases.includes(p.city));
};

// ---------- COPY PER KOTA (halaman /kota/[slug]) ----------
// ⚠️ Sebagian detail lokal (landmark, jam pasar, sentra) perlu diselaraskan
// ⚠️ dengan pengetahuan lapangan owner sebelum launch.
export const cityInfo: Record<string, { intro: string; landmark: string }> = {
  solo: {
    intro: 'Kota pusat dagang dan kuliner — dari angkringan Jebres sampai toko oleh-oleh pinggir Slamet Riyadi. Kami pasang, training, dan support langsung di lokasi.',
    landmark: 'Area Solo kota, Laweyan, Jebres, Banjarsari, dan Panularan.',
  },
  sukoharjo: {
    intro: 'Sukoharjo dan Kartasura adalah kandang kami — kantor kami di Perum Graha Tiara Kartasura. Respons on-site paling cepat justru di sini.',
    landmark: 'Kartasura, Gumpang, Solo Baru, dan pasar-pasar tradisional Sukoharjo.',
  },
  klaten: {
    intro: 'Toko bangunan, grosir sembako, dan depot di sepanjang jalur Solo–Yogyakarta: pelanggan di Klaten kami layani on-site terjadwal.',
    landmark: 'Kota Klaten, Delanggu, dan Ceper sepanjang jalur utama.',
  },
  boyolali: {
    intro: 'Boyolali dengan sentra susu dan dagangernya di jalur utara Solo–Semarang butuh pencatatan yang cepat dan jujur. Kami support on-site.',
    landmark: 'Ampel, Babadan, dan kota Boyolali.',
  },
  sragen: {
    intro: 'Sragen: pasar ikan, toko kelontong, dan warung-warung pinggir jalur Solo–Ngawi. Sudah ada instalasi kami berjalan di sini (Fauzan Net).',
    landmark: 'Kota Sragen, Gemolong, dan Masaran.',
  },
  karanganyar: {
    intro: 'Karanganyar — dari desa wisata sampai pertokoan kota — sudah kami kerjakan sistem informasi dan mesin kasirnya. On-site penuh.',
    landmark: 'Kota Karanganyar, Tasikmadu, dan Mojogedang.',
  },
  wonogiri: {
    intro: 'Wonogiri dengan kafe-kafe mudanya dan sentra kerajinan: instalasi kami berjalan di sini (Kopi Kenangan Mantan). Support on-site terjadwal.',
    landmark: 'Kota Wonogiri dan jalur Wuryantoro–Giriwoyo.',
  },
  semarang: {
    intro: 'Ekspansi kami ke Semarang sudah jalan — company profile dan sistem digital klien (KPF, Logistik Maju Bersama) dikerjakan tim kami. Mesin kasir dikirim + support remote, kunjungan terjadwal.',
    landmark: 'Semarang kota, Ungaran, dan Kendal.',
  },
  jogja: {
    intro: 'Jogja: kafe, kos, dan UMKM kreatif yang meledak. Pengiriman paket + support remote, instalasi on-site terjadwal untuk proyek di atas nilai tertentu.',
    landmark: 'Kota Jogja, Sleman, dan Bantul.',
  },
  surabaya: {
    intro: 'Surabaya dan Jawa Timur kami layani dengan pengiriman paket tersegel, instalasi terpandu video, dan support remote prioritas.',
    landmark: 'Surabaya kota, Sidoarjo, dan Gresik.',
  },
  madiun: {
    intro: 'Madiun di jalur Solo–Surabaya: pengiriman paket + support remote, dengan kunjungan on-site terjadwal per kloter.',
    landmark: 'Kota Madiun dan Nganjuk.',
  },
  ngawi: {
    intro: 'Ngawi dan sekitarnya: pengiriman paket + support remote, on-site terjadwal mengikuti rute ekspansi kami.',
    landmark: 'Kota Ngawi dan Mantingan.',
  },
};
