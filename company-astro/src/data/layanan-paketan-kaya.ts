/**
 * layanan-paketan-kaya.ts — lapisan DATA editorial halaman kaya
 * kategori paketan jasa yang alamatnya tetap
 * /layanan/paketan-jasa/<slug> (perbaikan-bug, katalog-whatsapp,
 * jasa-ai). Satu komponen visual (HalamanPaketanKaya.astro)
 * merender ketiganya dari config di sini; harga/tier/isi/foto/
 * link platform TIDAK di sini — sumber tunggal paketanJasa
 * (data/paketan-jasa.ts). Fitur yang disebut mengikuti isi tier
 * paketanJasa apa adanya; naik tier disebut jujur.
 */
export interface Dwi { id: string; en: string }

export interface BuktiKhusus {
  label: Dwi;
  judul: Dwi;
  desc: Dwi;
  href: string;
  cta: Dwi;
  eksternal?: boolean;
}

export interface KonfigPaketanKaya {
  slug: string;
  seoTitle: Dwi;
  seoDesc: Dwi;
  tag: Dwi;
  heroTitle: Dwi;
  heroSub: Dwi;
  heroPrimary: Dwi;
  heroProof: Dwi[];
  fotoChips: Dwi[];
  fotoCaption: Dwi;
  beresTitle: Dwi;
  beres: { masalah: Dwi; solusi: Dwi }[];
  dapatKicker: Dwi;
  dapatTitle: Dwi;
  dapatSub: Dwi;
  tahap: { nama: Dwi; tier: Dwi; items: Dwi[] }[];
  caraKicker: Dwi;
  caraTitle: Dwi;
  caraSub: Dwi;
  cara: { title: Dwi; desc: Dwi }[];
  slotChip: Dwi;
  ctaTitle: Dwi;
  ctaSub: Dwi;
  ctaNote: Dwi;
  ctaButton: Dwi;
  buktiKicker: Dwi;
  buktiTitle: Dwi;
  buktiSub: Dwi;
  /** Bukti produk sendiri (jasa-ai); kosong = bukti portofolio. */
  buktiKhusus?: BuktiKhusus[];
  waMessage: string;
}

const d = (id: string, en: string): Dwi => ({ id, en });
const slotChip = d(
  'Slot konsultasi terbatas — dikerjakan founder langsung',
  'Limited consultation slots — handled directly by the founder',
);
const caraKicker = d('Cara Kerja', 'How It Works');
const caraTitle = d('Empat langkah, <span class="hl">tanpa ribet.</span>', 'Four steps, <span class="hl">no fuss.</span>');

export const konfigPaketanKaya: Record<string, KonfigPaketanKaya> = {
  'perbaikan-bug': {
    slug: 'perbaikan-bug',
    seoTitle: d('Jasa Perbaikan Bug dan Pengembangan Website', 'Website Bug Fix and Development Service'),
    seoDesc: d(
      'Website error, form macet, tampilan rusak di HP — penyebabnya dicari dan diperbaiki tanpa bongkar total. Chat dulu pakai tangkapan layar error.',
      'Website errors, dead forms, broken mobile layouts — root cause found and fixed without a total rebuild. Chat first with a screenshot of the error.',
    ),
    tag: d('Perbaikan Bug & Pengembangan', 'Bug Fixes & Development'),
    heroTitle: d('Website error? <span class="hl">Dibereskan tanpa bongkar total.</span>', 'Website broken? <span class="hl">Fixed without a total rebuild.</span>'),
    heroSub: d(
      'Form macet, halaman error, tampilan rusak di HP — dicari penyebabnya, diperbaiki seperlunya, diuji lagi. Chat dulu pakai tangkapan layar error dan alamat websitemu.',
      'Dead forms, error pages, broken mobile layouts — we find the cause, fix what is needed, and test again. Chat first with a screenshot of the error and your website address.',
    ),
    heroPrimary: d('Chat Gue', 'Chat with Me'),
    heroProof: [
      d('Konsultasi gratis', 'Free consultation'),
      d('Lingkup dikunci tertulis', 'Scope locked in writing'),
      d('Garansi 14 hari hasil perbaikan', '14-day warranty on the fix'),
    ],
    fotoChips: [d('Penyebab dicari dulu', 'Root cause first'), d('Diuji sebelum serah terima', 'Tested before handover')],
    fotoCaption: d('Satu bug yang jelas lingkupnya bisa beres tanpa ganti website.', 'One clearly scoped bug can be sorted without replacing your website.'),
    beresTitle: d('Error kecil, <span class="hl">jualan ikut macet.</span>', 'Small error, <span class="hl">sales stall too.</span>'),
    beres: [
      { masalah: d('Tombol order mati, pelanggan pergi diam-diam', 'Dead order button, customers quietly leave'), solusi: d('Penyebabnya dilacak dan diperbaiki, tombol jalan lagi.', 'The cause is traced and fixed, the button works again.') },
      { masalah: d('Formulir tidak terkirim, leads hilang', 'Forms never arrive, leads are lost'), solusi: d('Alur form dibereskan dan diuji kirim sampai masuk.', 'The form flow is fixed and test-sent until it lands.') },
      { masalah: d('Tampilan berantakan di HP pelanggan', 'Layout falls apart on customer phones'), solusi: d('Layout dirapikan responsif, dicek di layar kecil.', 'Layout tidied responsively, checked on small screens.') },
    ],
    dapatKicker: d('Yang Dibereskan', 'What Gets Fixed'),
    dapatTitle: d('Dari satu bug <span class="hl">sampai fitur baru.</span>', 'From one bug <span class="hl">to a new feature.</span>'),
    dapatSub: d('Mulai dari yang paling mengganggu jualan. Naik paket hanya kalau lingkupnya memang lebih besar.', 'Start with whatever hurts sales most. Move up a package only if the scope really is bigger.'),
    tahap: [
      {
        nama: d('Audit + 1 Bug', 'Audit + 1 Bug'), tier: d('Paket awal', 'Starter package'),
        items: [
          d('Pemeriksaan penyebab error', 'Root-cause check'),
          d('Perbaikan 1 bug jelas lingkupnya', 'Fix for 1 clearly scoped bug'),
          d('Tampilan rusak / form macet', 'Broken layout / dead form'),
          d('Halaman error / tombol mati', 'Error page / dead button'),
        ],
      },
      {
        nama: d('Perbaikan Menengah', 'Mid-Level Fixes'), tier: d('Beberapa bug / fitur kecil', 'Several bugs / small feature'),
        items: [
          d('Beberapa bug yang terkait', 'Several related bugs'),
          d('Tambah halaman baru', 'Add a new page'),
          d('Ubah alur formulir', 'Change the form flow'),
          d('Integrasi WhatsApp/payment sederhana', 'Simple WhatsApp/payment integration'),
        ],
      },
      {
        nama: d('Pengembangan', 'Development'), tier: d('Fitur lebih besar', 'Larger feature'),
        items: [
          d('Dashboard admin sederhana', 'Simple admin dashboard'),
          d('Katalog / laporan baru', 'New catalogue / reports'),
          d('Integrasi API', 'API integration'),
          d('Lingkup dikunci tertulis dulu', 'Scope locked in writing first'),
        ],
      },
    ],
    caraKicker, caraTitle,
    caraSub: d('Kirim tangkapan layar error dan alamat websitemu. Dari situ kelihatan ini bug kecil atau perlu pengembangan.', 'Send a screenshot of the error and your website address. That shows whether it is a small bug or needs development.'),
    cara: [
      { title: d('Kirim errornya', 'Send the error'), desc: d('Tangkapan layar + alamat website + ceritakan kapan errornya muncul. Gratis, tanpa kewajiban.', 'Screenshot + website address + when the error shows up. Free, no obligation.') },
      { title: d('Cek penyebab', 'Check the cause'), desc: d('Gue periksa sumber masalahnya, lalu lingkup dan paketnya disepakati tertulis sebelum mulai.', 'I check the source of the problem, then scope and package are agreed in writing before starting.') },
      { title: d('Perbaiki + uji', 'Fix + test'), desc: d('Perbaikan dikerjakan dan diuji persis seperti pelangganmu memakai websitenya.', 'The fix is done and tested exactly the way your customers use the website.') },
      { title: d('Serah terima', 'Handover'), desc: d('Hasil dicek bareng. Garansi perbaikan 14 hari untuk hasil pekerjaan ini.', 'We check the result together. 14-day fix warranty on this work.') },
    ],
    slotChip,
    ctaTitle: d('Kirim tangkapan layar errornya, gue cek dulu.', 'Send the error screenshot, I will check it first.'),
    ctaSub: d('Ceritakan errornya apa dan sejak kapan. Kalau ternyata cukup satu bug, tidak akan gue jual paket yang lebih besar.', 'Tell me what the error is and since when. If one bug fix is enough, I will not sell you a bigger package.'),
    ctaNote: d('Tidak mengerjakan judi, penipuan, atau akses ilegal ke sistem orang lain.', 'No gambling, fraud, or illegal access to other people systems.'),
    ctaButton: d('Chat Gue', 'Chat with Me'),
    buktiKicker: d('Bukti', 'Proof'),
    buktiTitle: d('Website & sistem <span class="hl">yang sudah kami kerjakan.</span>', 'Websites & systems <span class="hl">we have already built.</span>'),
    buktiSub: d('Pekerjaan perbaikan dikerjakan founder yang sama yang membangun website dan sistem ini. Klik kartunya buat lihat detail proyeknya.', 'Fixes are done by the same founder who built these websites and systems. Tap a card for the project details.'),
    waMessage: 'Halo, website gue error. Ini tangkapan layarnya dan alamat websitenya: ',
  },

  'katalog-whatsapp': {
    slug: 'katalog-whatsapp',
    seoTitle: d('Jasa Katalog Online dan Order WhatsApp untuk UMKM', 'Online Catalogue and WhatsApp Order Service for Small Businesses'),
    seoDesc: d(
      'Katalog online rapi per kategori, tombol order WhatsApp dengan format pesan terisi otomatis. Paket pemula buat UMKM yang baru mulai jualan online.',
      'A tidy online catalogue by category, WhatsApp order button with a pre-filled message format. Starter package for small businesses new to selling online.',
    ),
    tag: d('Katalog + Order WhatsApp', 'Catalogue + WhatsApp Orders'),
    heroTitle: d('Katalog rapi. <span class="hl">Order masuk WhatsApp.</span>', 'Tidy catalogue. <span class="hl">Orders land in WhatsApp.</span>'),
    heroSub: d(
      'Pelanggan lihat produk dan harga, klik order, pesan WhatsApp terisi otomatis — nama produk, jumlah, tinggal kirim. Kamu tinggal proses, bukan tanya-tanya ulang.',
      'Customers see products and prices, tap order, and the WhatsApp message fills itself in — product name, quantity, just send. You just fulfil it, no repeated questions.',
    ),
    heroPrimary: d('Ngobrol sama Gue', 'Talk to Me'),
    heroProof: [
      d('Konsultasi gratis', 'Free consultation'),
      d('Siap buat pemula', 'Beginner friendly'),
      d('Dibalas founder langsung', 'Answered by the founder'),
    ],
    fotoChips: [d('Order berformat otomatis', 'Auto-formatted orders'), d('Harga tampil jelas', 'Prices shown clearly')],
    fotoCaption: d('Satu link katalog buat dibagikan ke pelanggan dan media sosial.', 'One catalogue link to share with customers and on social media.'),
    beresTitle: d('Jualan di chat itu capek. <span class="hl">Katalognya yang kerja.</span>', 'Selling over chat is exhausting. <span class="hl">Let the catalogue work.</span>'),
    beres: [
      { masalah: d('Foto produk tercecer, harga ditanya ulang terus', 'Product photos scattered, prices asked again and again'), solusi: d('Produk dan harga tampil rapi per kategori, pelanggan cek sendiri.', 'Products and prices shown tidily by category, customers check themselves.') },
      { masalah: d('Order masuk acak, formatnya beda-beda', 'Orders arrive messy, every format different'), solusi: d('Pesan WhatsApp terisi otomatis: produk, jumlah, nama — tinggal proses.', 'WhatsApp message pre-filled: product, quantity, name — just fulfil it.') },
      { masalah: d('Catatan penjualan tercecer di chat', 'Sales records scattered across chats'), solusi: d('Pencatatan order dan penjualan sederhana (Standard).', 'Simple order and sales records (Standard).') },
    ],
    dapatKicker: d('Yang Didapat', 'What You Get'),
    dapatTitle: d('Dari katalog <span class="hl">sampai order tercatat.</span>', 'From catalogue <span class="hl">to recorded orders.</span>'),
    dapatSub: d('Paket pemula buat yang baru mulai jualan online. Kasir dan stok penuh ada di paket Sistem Kasir.', 'Starter package for selling online. Full POS and stock live in the POS System package.'),
    tahap: [
      {
        nama: d('Katalog', 'Catalogue'), tier: d('Semua paket', 'All packages'),
        items: [
          d('Katalog online 1 halaman', 'One-page online catalogue'),
          d('Produk per kategori + harga', 'Products by category + prices'),
          d('Tombol order WhatsApp', 'WhatsApp order button'),
          d('Format pesan terisi otomatis', 'Pre-filled message format'),
        ],
      },
      {
        nama: d('Jualan', 'Selling'), tier: d('Mulai Standard', 'From Standard'),
        items: [
          d('Halaman promo', 'Promo page'),
          d('Template chat balasan', 'Reply chat templates'),
          d('Pencatatan order sederhana', 'Simple order records'),
          d('Pencatatan penjualan sederhana', 'Simple sales records'),
        ],
      },
      {
        nama: d('Kelola', 'Manage'), tier: d('Premium', 'Premium'),
        items: [
          d('Dashboard admin katalog', 'Catalogue admin dashboard'),
          d('Halaman testimoni', 'Testimonials page'),
          d('Halaman FAQ', 'FAQ page'),
          d('Rencana promosi 30 hari', '30-day promotion plan'),
        ],
      },
    ],
    caraKicker, caraTitle,
    caraSub: d('Kirim daftar produk dan harganya, katalognya disusun sampai siap dibagikan.', 'Send your product list and prices, the catalogue is put together until it is ready to share.'),
    cara: [
      { title: d('Kirim produkmu', 'Send your products'), desc: d('Daftar produk, harga, dan foto yang ada. Belum rapi tidak apa-apa, dibantu susun.', 'Product list, prices, and whatever photos you have. Messy is fine, we help tidy it.') },
      { title: d('Susun katalog', 'Build the catalogue'), desc: d('Kategori, harga, dan format order WhatsApp dirapikan. Kamu cek sebelum tayang.', 'Categories, prices, and the WhatsApp order format are tidied. You check before it goes live.') },
      { title: d('Uji order', 'Test an order'), desc: d('Order dari HP sampai pesan masuk WhatsApp diuji seperti pelangganmu memesan.', 'Ordering from a phone until the message lands in WhatsApp is tested like your customers order.') },
      { title: d('Bagikan linknya', 'Share the link'), desc: d('Satu link katalog siap dibagikan. Sesudahnya tetap didampingi founder.', 'One catalogue link ready to share. The founder keeps assisting afterwards.') },
    ],
    slotChip,
    ctaTitle: d('Mulai jualan online tanpa ribet.', 'Start selling online without the fuss.'),
    ctaSub: d('Ceritakan produkmu apa saja. Kalau katalog pemula sudah cukup, tidak perlu ambil paket yang lebih besar.', 'Tell me what you sell. If the starter catalogue is enough, no need for a bigger package.'),
    ctaNote: d('Paket pemula — kasir, stok, dan dashboard penuh ada di paket Sistem Kasir.', 'Starter package — full POS, stock, and dashboard are in the POS System package.'),
    ctaButton: d('Ngobrol sama Gue', 'Talk to Me'),
    buktiKicker: d('Bukti', 'Proof'),
    buktiTitle: d('Sudah dikerjakan, <span class="hl">bukan contoh karangan.</span>', 'Already built, <span class="hl">not made-up examples.</span>'),
    buktiSub: d('Toko online dan website usaha yang sudah kami kerjakan. Klik kartunya buat lihat detail proyeknya.', 'Online stores and business websites we have already built. Tap a card for the project details.'),
    waMessage: 'Halo, gue mau katalog + order WhatsApp buat usaha gue. Produk gue: ',
  },

  'jasa-ai': {
    slug: 'jasa-ai',
    seoTitle: d('Jasa Chatbot AI dan Otomasi AI untuk Usaha', 'AI Chatbot and AI Automation Service for Business'),
    seoDesc: d(
      'Asisten AI di website menjawab pelanggan dari data usahamu, katalog yang bisa ditanya, otomasi konten dengan peninjauan manusia. Dibuktikan produk Kasol sendiri.',
      'An AI assistant on your website answering customers from your business data, an askable catalogue, content automation with human review. Proven by Kasol own products.',
    ),
    tag: d('Jasa AI untuk Usaha', 'AI Services for Business'),
    heroTitle: d('Pelanggan bertanya, <span class="hl">AI yang jawab duluan.</span>', 'Customers ask, <span class="hl">AI answers first.</span>'),
    heroSub: d(
      'Asisten AI di websitemu menjawab pertanyaan pelanggan dari data usahamu — layanan, harga, jam buka, lokasi. Yang penting tetap diteruskan ke manusia lewat WhatsApp.',
      'An AI assistant on your website answers customer questions from your business data — services, prices, hours, location. Anything important is still passed to a human on WhatsApp.',
    ),
    heroPrimary: d('Ngobrol sama Gue', 'Talk to Me'),
    heroProof: [
      d('Konsultasi gratis', 'Free consultation'),
      d('Dibuktikan produk Kasol sendiri', 'Proven by Kasol own products'),
      d('Dibalas founder langsung', 'Answered by the founder'),
    ],
    fotoChips: [d('Jawab dari data usahamu', 'Answers from your data'), d('Lanjut ke WhatsApp', 'Continue to WhatsApp')],
    fotoCaption: d('Jenis asisten yang sama dengan asisten AI Ide Bisnis Kasol.', 'The same kind of assistant as the Kasol Ide Bisnis AI assistant.'),
    beresTitle: d('Chat pelanggan numpuk. <span class="hl">Yang berulang, biar AI.</span>', 'Customer chats pile up. <span class="hl">Let AI take the repeats.</span>'),
    beres: [
      { masalah: d('Pertanyaan sama dijawab ulang tiap hari', 'The same questions answered every day'), solusi: d('AI menjawab dari data usahamu: harga, jam buka, lokasi, layanan.', 'AI answers from your business data: prices, hours, location, services.') },
      { masalah: d('Chat malam hari tidak ada yang balas', 'Night chats go unanswered'), solusi: d('Pelanggan tetap dapat jawaban, yang penting diteruskan ke WhatsApp kamu.', 'Customers still get an answer, important ones are passed to your WhatsApp.') },
      { masalah: d('Konten promosi macet, tidak sempat menulis', 'Promo content stalls, no time to write'), solusi: d('Otomasi konten/artikel AI dengan peninjauan manusia (Premium).', 'AI content/article automation with human review (Premium).') },
    ],
    dapatKicker: d('Yang Didapat', 'What You Get'),
    dapatTitle: d('Dari chatbot <span class="hl">sampai otomasi konten.</span>', 'From chatbot <span class="hl">to content automation.</span>'),
    dapatSub: d('AI menjawab dari data yang kamu setujui. Jawaban penting tetap diarahkan ke manusia — AI tidak dijanjikan selalu benar.', 'AI answers from data you approve. Important answers are routed to a human — AI is not promised to always be right.'),
    tahap: [
      {
        nama: d('Asisten AI', 'AI Assistant'), tier: d('Semua paket', 'All packages'),
        items: [
          d('Asisten AI di website', 'AI assistant on your website'),
          d('Jawab dari data usaha', 'Answers from business data'),
          d('Layanan, harga, jam, lokasi', 'Services, prices, hours, location'),
          d('Tombol lanjut ke WhatsApp', 'Continue-to-WhatsApp button'),
        ],
      },
      {
        nama: d('Katalog Ditanya', 'Askable Catalogue'), tier: d('Mulai Standard', 'From Standard'),
        items: [
          d('Katalog produk bisa ditanya', 'Product catalogue customers can ask about'),
          d('Rekomendasi produk', 'Product recommendations'),
          d('Pencatatan pertanyaan', 'Question records'),
          d('Prospek buat ditindaklanjuti', 'Leads for follow-up'),
        ],
      },
      {
        nama: d('Otomasi', 'Automation'), tier: d('Premium', 'Premium'),
        items: [
          d('Otomasi konten/artikel AI', 'AI content/article automation'),
          d('Peninjauan manusia', 'Human review'),
          d('Dashboard pertanyaan pelanggan', 'Customer question dashboard'),
          d('Panduan kelola data AI', 'AI data management guide'),
        ],
      },
    ],
    caraKicker, caraTitle,
    caraSub: d('Ceritakan pertanyaan pelanggan yang paling sering masuk. Dari situ data AI-nya disusun.', 'Tell me the questions customers ask most. The AI data is built from there.'),
    cara: [
      { title: d('Ceritakan usahamu', 'Tell me about your business'), desc: d('Layanan, harga, jam buka, dan pertanyaan yang paling sering ditanyakan pelanggan.', 'Services, prices, opening hours, and the questions customers ask most.') },
      { title: d('Susun data AI', 'Build the AI data'), desc: d('Data usaha dirapikan jadi sumber jawaban. Kamu setujui isinya sebelum AI tayang.', 'Business data is tidied into the answer source. You approve the contents before the AI goes live.') },
      { title: d('Uji tanya-jawab', 'Test the Q&A'), desc: d('AI diuji pakai pertanyaan pelanggan sungguhan, jawaban yang meleset diperbaiki.', 'The AI is tested with real customer questions, off-target answers are fixed.') },
      { title: d('Tayang + dampingi', 'Launch + support'), desc: d('Asisten AI siap di website. Biaya API pihak ketiga atas nama klien, dijelaskan sebelum mulai.', 'The AI assistant is ready on your website. Third-party API costs are in the client name, explained before starting.') },
    ],
    slotChip,
    ctaTitle: d('Coba tanya AI-nya dulu, baru putuskan.', 'Ask the AI first, then decide.'),
    ctaSub: d('Buka asisten AI Ide Bisnis dan rasakan sendiri jawabannya. Kalau cocok buat usahamu, ngobrol sama gue.', 'Open the Ide Bisnis AI assistant and feel the answers yourself. If it fits your business, talk to me.'),
    ctaNote: d('Biaya API AI pihak ketiga belum termasuk. Tidak mengerjakan deepfake, penipuan, atau konten menyesatkan.', 'Third-party AI API costs excluded. No deepfakes, fraud, or misleading content.'),
    ctaButton: d('Ngobrol sama Gue', 'Talk to Me'),
    buktiKicker: d('Bukti Produk Sendiri', 'Our Own Products'),
    buktiTitle: d('AI yang kami pakai <span class="hl">di produk Kasol sendiri.</span>', 'AI we run <span class="hl">in Kasol own products.</span>'),
    buktiSub: d('Bukan contoh karangan: dua sistem AI ini jalan di produk Kasol dan hasilnya bisa kamu lihat sendiri.', 'Not made-up examples: these two AI systems run in Kasol products and you can see the results yourself.'),
    buktiKhusus: [
      {
        label: d('Produk Kasol — bisa dicoba', 'Kasol product — try it'),
        judul: d('Asisten AI Ide Bisnis', 'Ide Bisnis AI Assistant'),
        desc: d('Menjawab pengunjung idebisnis.kasirsolo.com dari data blueprint dan katalog, materi berbayar tetap terkunci.', 'Answers visitors at idebisnis.kasirsolo.com from blueprint and catalogue data, paid material stays locked.'),
        href: 'https://idebisnis.kasirsolo.com',
        cta: d('Coba asistennya →', 'Try the assistant →'),
        eksternal: true,
      },
      {
        label: d('Produk Kasol — hasil nyata', 'Kasol product — real output'),
        judul: d('Mesin Artikel AI', 'AI Article Engine'),
        desc: d('Menulis artikel dwibahasa Indonesia–Inggris buat situs Kasol, ditinjau manusia sebelum tayang.', 'Writes Indonesian–English articles for Kasol sites, human-reviewed before publishing.'),
        href: '/artikel',
        cta: d('Lihat artikelnya →', 'See the articles →'),
      },
    ],
    waMessage: 'Halo, gue mau tanya jasa AI chatbot buat usaha gue. Usaha gue: ',
  },
  'google-bisnis': {
    slug: 'google-bisnis',
    seoTitle: d('Jasa Google Bisnis (Google Business Profile) untuk Usaha Lokal', 'Google Business Profile Service for Local Businesses'),
    seoDesc: d(
      'Profil usaha di Google Maps dan pencarian dirapikan: kategori, jam buka, kontak, foto, layanan, posting, dan ulasan. Paket mulai Rp1.000.000.',
      'Your business profile on Google Maps and Search tidied up: category, hours, contact, photos, services, posts, and reviews. Packages from Rp1,000,000.',
    ),
    tag: d('Google Bisnis', 'Google Business Profile'),
    heroTitle: d('Dicari di Maps. <span class="hl">Ketemu usaha kamu.</span>', 'Searched on Maps. <span class="hl">Your business shows up.</span>'),
    heroSub: d(
      'Pelanggan nyari usaha terdekat dari HP, lalu telepon, chat, atau minta rute. Profil Google Bisnis kamu kami rapikan supaya info yang tampil benar, lengkap, dan meyakinkan.',
      'Customers search for nearby businesses from their phones, then call, chat, or ask for directions. We tidy your Google Business Profile so what shows is correct, complete, and convincing.',
    ),
    heroPrimary: d('Ngobrol sama Gue', 'Talk to Me'),
    heroProof: [
      d('Konsultasi gratis', 'Free consultation'),
      d('Tanpa ulasan palsu', 'No fake reviews'),
      d('Dibalas founder langsung', 'Answered by the founder'),
    ],
    fotoChips: [d('Tombol telepon & rute', 'Call & directions buttons'), d('Jam buka akurat', 'Accurate opening hours')],
    fotoCaption: d('Profil yang rapi bikin pelanggan berani datang, bukan cuma lihat.', 'A tidy profile makes customers confident to visit, not just look.'),
    beresTitle: d('Profil berantakan, <span class="hl">pelanggan ragu datang.</span>', 'Messy profile, <span class="hl">customers hesitate to visit.</span>'),
    beres: [
      { masalah: d('Jam buka salah, pelanggan datang pas tutup', 'Wrong opening hours, customers arrive when closed'), solusi: d('Jam buka, kategori, dan kontak dicek dan dirapikan sesuai usaha aslinya.', 'Hours, category, and contact checked and tidied to match the real business.') },
      { masalah: d('Foto seadanya, profil kalah meyakinkan dari pesaing', 'Weak photos, profile less convincing than competitors'), solusi: d('Foto dan deskripsi disusun rapi, layanan unggulan ditampilkan jelas.', 'Photos and description arranged tidily, featured services shown clearly.') },
      { masalah: d('Ulasan tidak dibalas, calon pelanggan ikut ragu', 'Reviews unanswered, prospects hesitate too'), solusi: d('Panduan dan template balas ulasan jujur, tanpa ulasan palsu.', 'Honest review guides and reply templates, no fake reviews.') },
    ],
    dapatKicker: d('Yang Didapat', 'What You Get'),
    dapatTitle: d('Dari profil dasar <span class="hl">sampai dirawat berkala.</span>', 'From a basic profile <span class="hl">to regular upkeep.</span>'),
    dapatSub: d('Verifikasi yang butuh dokumen atau video pemilik tetap dibantu prosesnya; keputusan akhir di Google, bukan dijanjikan lolos.', 'Verification needing owner documents or video is assisted; the final decision is Google, approval is not promised.'),
    tahap: [
      {
        nama: d('Profil', 'Profile'), tier: d('Semua paket', 'All packages'),
        items: [
          d('Audit / buat / klaim profil', 'Audit / create / claim profile'),
          d('Kategori utama + jam buka', 'Primary category + hours'),
          d('Kontak, telepon, rute', 'Contact, call, directions'),
          d('Deskripsi + foto awal', 'Description + starter photos'),
        ],
      },
      {
        nama: d('Konten', 'Content'), tier: d('Mulai Standard', 'From Standard'),
        items: [
          d('Layanan & produk unggulan', 'Featured services & products'),
          d('Tombol WhatsApp + website', 'WhatsApp button + website'),
          d('Posting / update profil', 'Profile posts / updates'),
          d('Template balas ulasan', 'Review reply templates'),
        ],
      },
      {
        nama: d('Kelola', 'Manage'), tier: d('Premium', 'Premium'),
        items: [
          d('12 posting berkala', '12 regular posts'),
          d('Tanya-jawab profil', 'Profile Q&A'),
          d('Panduan keluhan pelanggan', 'Customer complaint guide'),
          d('Laporan bulanan', 'Monthly report'),
        ],
      },
    ],
    caraKicker, caraTitle,
    caraSub: d('Ceritakan usahamu dan kirim tautan profil yang sudah ada kalau punya. Sisanya kami bereskan bareng pemiliknya.', 'Tell me about your business and send your existing profile link if you have one. The rest is sorted together with the owner.'),
    cara: [
      { title: d('Cek profilmu', 'Check your profile'), desc: d('Profil yang sudah ada diaudit: kategori, jam, kontak, foto, ulasan. Belum punya, dibantu buat dari awal.', 'Your existing profile is audited: category, hours, contact, photos, reviews. None yet, we help create it from scratch.') },
      { title: d('Klaim + verifikasi', 'Claim + verification'), desc: d('Kepemilikan profil diamankan atas nama pemilik. Verifikasi dokumen/video dibantu, keputusan di Google.', 'Profile ownership is secured in the owner name. Document/video verification is assisted, the decision is Google.') },
      { title: d('Rapikan isi', 'Tidy the contents'), desc: d('Kategori, layanan, foto, deskripsi, dan tombol kontak disusun sampai profil siap tampil meyakinkan.', 'Category, services, photos, description, and contact buttons are arranged until the profile looks convincing.') },
      { title: d('Rawat + laporan', 'Maintain + report'), desc: d('Posting, ulasan, dan tanya-jawab dikelola sesuai paket, hasilnya dilaporkan ringkas.', 'Posts, reviews, and Q&A are managed per package, results reported in summary.') },
    ],
    slotChip,
    ctaTitle: d('Profil usahamu sudah meyakinkan belum?', 'Is your business profile convincing yet?'),
    ctaSub: d('Kirim tautan profil Google Bisnis usahamu, gue cek gratis apa yang perlu dirapikan. Harga paketnya jelas di atas.', 'Send your Google Business Profile link, I will check for free what needs tidying. Package prices are clear above.'),
    ctaNote: d('Belum termasuk iklan Google Ads. Ulasan palsu tidak dikerjakan.', 'Google Ads excluded. Fake reviews are not done.'),
    ctaButton: d('Ngobrol sama Gue', 'Talk to Me'),
    buktiKicker: d('Bukti', 'Proof'),
    buktiTitle: d('Website & sistem usaha <span class="hl">yang sudah kami kerjakan.</span>', 'Business websites & systems <span class="hl">we have already built.</span>'),
    buktiSub: d('Portofolio umum pekerjaan kami buat usaha lokal. Klik kartunya buat lihat detail proyeknya.', 'General portfolio of our work for local businesses. Tap a card for the project details.'),
    waMessage: 'Halo, gue mau tanya jasa Google Bisnis buat usaha gue. Profil gue: ',
  },
};
