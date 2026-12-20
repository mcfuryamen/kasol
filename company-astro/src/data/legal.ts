/**
 * legal.ts — DATA halaman Legal PT Mesin Kasir Solo.
 * Isi ditulis bahasa manusia sederhana, dwibahasa penuh (id kanonik,
 * en lewat data-art-en). Hanya fakta Kasol yang sudah berjalan:
 * tanpa alamat lengkap/NPWP/janji yang belum diputuskan pemilik.
 * Tanggal berlaku = versi teks ini; ubah di sini saja bila direvisi.
 */
export type Teks = { id: string; en: string };

export interface BabLegal {
  id: string;
  judul: Teks;
  isi: Teks[];
  poin?: Teks[];
}
export interface TanyaLegal { q: Teks; a: Teks }
export interface GrupFaq { id: string; judul: Teks; items: TanyaLegal[] }

export interface HalamanLegal {
  slug: string;
  ikon: 'perisai' | 'dokumen' | 'layanan' | 'tanya' | 'refund' | 'hakcipta' | 'garansi';
  aksen: 'oranye' | 'biru' | 'hijau' | 'ungu' | 'merah';
  nama: Teks;          // label pendek (kartu hub, tautan antar legal)
  ringkas: Teks;       // satu kalimat di kartu hub
  judul: Teks;         // H1 (boleh <span class="hl">)
  sub: Teks;           // paragraf hero
  metaJudul: Teks;
  metaDeskripsi: Teks;
  intinya: Teks[];     // sorotan ringkas di atas isi
  bab: BabLegal[];
  faq?: GrupFaq[];     // khusus /legal/faq
}

export const LEGAL_BERLAKU: Teks = {
  id: 'Berlaku sejak 17 Desember 2026',
  en: 'Effective 17 December 2026',
};
export const PATH_LEGAL = '/legal';

export const HALAMAN_LEGAL: HalamanLegal[] = [
  {
    slug: 'privasi', ikon: 'perisai', aksen: 'oranye',
    nama: { id: 'Privasi', en: 'Privacy' },
    ringkas: {
      id: 'Data apa yang kami simpan, kenapa, dan hakmu atas data itu.',
      en: 'What data we keep, why we keep it, and your rights over it.',
    },
    judul: { id: 'Datamu, <span class="hl">tetap milikmu.</span>', en: 'Your data <span class="hl">stays yours.</span>' },
    sub: {
      id: 'Kebijakan privasi PT Mesin Kasir Solo untuk situs ini, Akun Kasol, dan aplikasi kami. Kami kumpulkan seperlunya saja — yang memang dibutuhkan supaya akun, lisensi, dan pesananmu jalan.',
      en: 'The privacy policy of PT Mesin Kasir Solo for this site, Kasol Accounts, and our apps. We collect only what is needed — whatever it takes for your account, licence, and orders to work.',
    },
    metaJudul: { id: 'Kebijakan Privasi | KASIRSOLO', en: 'Privacy Policy | KASIRSOLO' },
    metaDeskripsi: {
      id: 'Kebijakan privasi PT Mesin Kasir Solo: data yang dikumpulkan seperlunya untuk Akun Kasol (WhatsApp + PIN), lisensi, pesanan, dan komentar artikel — beserta hakmu atas data itu.',
      en: 'Privacy policy of PT Mesin Kasir Solo: data collected only as needed for Kasol Accounts (WhatsApp + PIN), licences, orders, and article comments — and your rights over it.',
    },
    intinya: [
      { id: 'Kami hanya minta data yang memang perlu: nomor WhatsApp, nama, dan data pesanan/lisensi.', en: 'We only ask for data that is truly needed: your WhatsApp number, name, and order/licence details.' },
      { id: 'Data tidak dijual. Tidak dibagikan ke pihak lain untuk iklan.', en: 'Your data is never sold, and never shared with others for advertising.' },
      { id: 'PIN akunmu tidak kami lihat sebagai teks biasa — jangan pernah bagikan PIN ke siapa pun, termasuk yang mengaku dari kami.', en: 'Your account PIN is never visible to us in plain text — never share it with anyone, including people claiming to be us.' },
      { id: 'Kamu boleh minta data diperbaiki atau dihapus lewat WhatsApp founder.', en: 'You may ask us to correct or delete your data via the founder’s WhatsApp.' },
    ],
    bab: [
      {
        id: 'siapa-kami',
        judul: { id: 'Siapa kami', en: 'Who we are' },
        isi: [
          { id: 'PT Mesin Kasir Solo adalah perusahaan di balik KASIRSOLO: mesin kasir (hardware), aplikasi kasir seperti Kaki5 dan Rosok, katalog blueprint Ide Bisnis, program Mitra, dan situs ini.', en: 'PT Mesin Kasir Solo is the company behind KASIRSOLO: cash-register hardware, POS apps such as Kaki5 and Rosok, the Ide Bisnis blueprint catalogue, the Mitra partner program, and this site.' },
          { id: 'Kebijakan ini berlaku untuk semua layanan itu. Kalau satu aplikasi punya aturan data tambahan, aturan itu ditulis di aplikasinya dan tidak mengurangi hakmu di sini.', en: 'This policy covers all of those services. If an app has extra data rules, they are written inside that app and never reduce your rights here.' },
        ],
      },
      {
        id: 'data-yang-kami-kumpulkan',
        judul: { id: 'Data yang kami kumpulkan', en: 'Data we collect' },
        isi: [
          { id: 'Kami mengumpulkan seperlunya. Rinciannya:', en: 'We collect only what is needed. In detail:' },
        ],
        poin: [
          { id: 'Akun Kasol: nomor WhatsApp dan nama. Akun dipakai bersama di produk Kasol dengan masuk memakai WhatsApp + PIN.', en: 'Kasol Account: your WhatsApp number and name. One account works across Kasol products, signing in with WhatsApp + PIN.' },
          { id: 'Pesanan dan lisensi: produk yang dibeli, status pembayaran, dan bukti pembayaran yang kamu unggah untuk diverifikasi admin.', en: 'Orders and licences: what you bought, payment status, and the payment proof you upload for admin verification.' },
          { id: 'Data usaha yang kamu masukkan ke aplikasi (mis. produk, transaksi, stok) — itu data usahamu, kami simpan supaya aplikasi bisa bekerja dan tersinkron.', en: 'Business data you enter into an app (products, transactions, stock) — that is your business data; we store it so the app works and stays in sync.' },
          { id: 'Komentar artikel: nama yang kamu tulis, isi komentar, dan alamat situs bila kamu mengisinya. Komentar tampil setelah disetujui moderator.', en: 'Article comments: the name you write, the comment itself, and a website address if you add one. Comments appear after moderator approval.' },
          { id: 'Data teknis seperlunya: jenis perangkat dan catatan kesalahan, supaya kami bisa memperbaiki layanan. Situs ini juga menyimpan pilihan bahasa dan tema di perangkatmu sendiri.', en: 'Minimal technical data: device type and error logs, so we can fix the service. This site also stores your language and theme choice on your own device.' },
        ],
      },
      {
        id: 'untuk-apa',
        judul: { id: 'Untuk apa data itu dipakai', en: 'What the data is used for' },
        isi: [
          { id: 'Data dipakai untuk menjalankan layanan: membuat dan mengamankan akun, mengaktifkan lisensi, memproses pesanan, mengirim pemberitahuan penting lewat WhatsApp, dan menjawab pertanyaanmu.', en: 'Data is used to run the service: creating and securing your account, activating licences, processing orders, sending important notices via WhatsApp, and answering your questions.' },
          { id: 'Kami tidak menjual data, tidak menyewakannya, dan tidak memakainya untuk iklan pihak ketiga. Kalau kami mengirim info promo produk kami sendiri, kamu bisa minta berhenti kapan saja.', en: 'We do not sell or rent data, and we do not use it for third-party advertising. If we send news about our own products, you can ask us to stop at any time.' },
        ],
      },
      {
        id: 'berbagi-data',
        judul: { id: 'Kapan data dibagikan', en: 'When data is shared' },
        isi: [
          { id: 'Data hanya dibagikan ke penyedia yang memang menjalankan layanan bersama kami — misalnya penyimpanan cloud/database dan pengiriman pesan — sebatas yang mereka butuhkan untuk bekerja. Mereka tidak boleh memakai datamu untuk keperluan lain.', en: 'Data is shared only with providers who actually run the service with us — for example cloud/database storage and message delivery — limited to what they need to do their job. They may not use your data for anything else.' },
          { id: 'Selain itu, data hanya dibuka bila hukum mewajibkan, atau untuk melindungi keamanan akun dan layanan dari penyalahgunaan.', en: 'Beyond that, data is disclosed only when the law requires it, or to protect accounts and the service from abuse.' },
        ],
      },
      {
        id: 'keamanan',
        judul: { id: 'Keamanan dan PIN', en: 'Security and your PIN' },
        isi: [
          { id: 'Akses data dibatasi hanya untuk tim yang membutuhkannya. PIN Akun Kasol disimpan dalam bentuk teracak (hash), bukan teks biasa, jadi tim kami pun tidak bisa membacanya.', en: 'Access to data is limited to team members who need it. Your Kasol Account PIN is stored hashed, not in plain text, so even our team cannot read it.' },
          { id: 'Jangan pernah membagikan PIN atau kode verifikasi ke siapa pun. Kami tidak akan pernah memintanya lewat chat, telepon, atau tautan.', en: 'Never share your PIN or verification codes with anyone. We will never ask for them by chat, phone, or link.' },
        ],
      },
      {
        id: 'hakmu',
        judul: { id: 'Hakmu atas datamu', en: 'Your rights over your data' },
        isi: [
          { id: 'Kamu berhak tahu data apa yang kami simpan tentangmu, meminta perbaikan bila ada yang salah, dan meminta penghapusan data yang tidak lagi wajib kami simpan (mis. catatan transaksi yang harus disimpan untuk pembukuan).', en: 'You have the right to know what data we hold about you, to ask for corrections, and to ask for deletion of data we are not required to keep (for example, transaction records needed for bookkeeping).' },
          { id: 'Caranya sederhana: chat WhatsApp founder dari nomor yang terdaftar, sebutkan permintaanmu. Kami verifikasi dulu kepemilikan akunnya, lalu proses dan kabari hasilnya.', en: 'The way is simple: message the founder on WhatsApp from your registered number and state your request. We verify account ownership first, then process it and tell you the result.' },
        ],
      },
      {
        id: 'perubahan',
        judul: { id: 'Perubahan kebijakan ini', en: 'Changes to this policy' },
        isi: [
          { id: 'Kalau kebijakan ini berubah, tanggal berlaku di atas ikut diperbarui. Perubahan besar yang memengaruhi hakmu akan kami umumkan lewat situs atau WhatsApp sebelum berlaku.', en: 'If this policy changes, the effective date above is updated with it. Major changes affecting your rights will be announced on the site or via WhatsApp before they take effect.' },
        ],
      },
    ],
  },
  {
    slug: 'syarat', ikon: 'dokumen', aksen: 'biru',
    nama: { id: 'Syarat & Ketentuan', en: 'Terms & Conditions' },
    ringkas: {
      id: 'Aturan main memakai situs, akun, aplikasi, dan membeli produk Kasol.',
      en: 'The ground rules for using the site, accounts, apps, and buying Kasol products.',
    },
    judul: { id: 'Aturan main yang <span class="hl">jelas & adil.</span>', en: 'Ground rules that are <span class="hl">clear & fair.</span>' },
    sub: {
      id: 'Syarat & ketentuan PT Mesin Kasir Solo. Dengan memakai situs, Akun Kasol, aplikasi, atau membeli produk kami, kamu setuju dengan aturan di halaman ini.',
      en: 'The terms & conditions of PT Mesin Kasir Solo. By using the site, a Kasol Account, our apps, or buying our products, you agree to the rules on this page.',
    },
    metaJudul: { id: 'Syarat & Ketentuan | KASIRSOLO', en: 'Terms & Conditions | KASIRSOLO' },
    metaDeskripsi: {
      id: 'Syarat & ketentuan PT Mesin Kasir Solo: Akun Kasol WhatsApp + PIN, lisensi tidak terikat perangkat, pembayaran QRIS/transfer terverifikasi admin, dan aturan pemakaian yang adil.',
      en: 'Terms & conditions of PT Mesin Kasir Solo: Kasol Accounts with WhatsApp + PIN, licences not tied to a device, QRIS/transfer payments verified by an admin, and fair-use rules.',
    },
    intinya: [
      { id: 'Satu Akun Kasol (WhatsApp + PIN) untuk produk-produk Kasol. Jaga PIN-mu sendiri.', en: 'One Kasol Account (WhatsApp + PIN) across Kasol products. Keep your PIN to yourself.' },
      { id: 'Lisensi aplikasi tidak terikat perangkat — ganti HP tidak menghilangkan lisensimu.', en: 'App licences are not tied to a device — changing phones does not lose your licence.' },
      { id: 'Pembayaran lewat QRIS/transfer, diaktifkan setelah admin memverifikasi bukti bayar.', en: 'Payment is via QRIS or bank transfer, activated after an admin verifies your payment proof.' },
      { id: 'Refund dan garansi mengikuti ketentuan produk terkait — software, hardware, dan blueprint masing-masing punya ketentuannya sendiri.', en: 'Refunds and warranty follow the terms of the product concerned — software, hardware, and blueprints each have their own terms.' },
      { id: 'Pakai layanan untuk usaha yang sah; jangan menyalahgunakan atau merugikan pengguna lain.', en: 'Use the service for a lawful business; do not abuse it or harm other users.' },
    ],
    bab: [
      {
        id: 'layanan-kami',
        judul: { id: 'Layanan kami', en: 'Our services' },
        isi: [
          { id: 'PT Mesin Kasir Solo menyediakan: mesin kasir dan perangkat pendukung (hardware), aplikasi kasir dan aplikasi usaha (mis. Kaki5, Rosok), katalog blueprint usaha Ide Bisnis, program Mitra, jasa pembuatan website/SEO, dan konten artikel di situs ini.', en: 'PT Mesin Kasir Solo provides: cash registers and supporting hardware, POS and business apps (such as Kaki5 and Rosok), the Ide Bisnis business-blueprint catalogue, the Mitra partner program, website/SEO services, and articles on this site.' },
          { id: 'Ketersediaan, harga, dan fitur produk mengikuti katalog yang tampil saat kamu membeli. Kami bisa menambah, mengubah, atau menghentikan fitur; perubahan besar kami umumkan lebih dulu.', en: 'Product availability, prices, and features follow the catalogue shown when you buy. We may add, change, or retire features; major changes are announced in advance.' },
        ],
      },
      {
        id: 'akun-kasol',
        judul: { id: 'Akun Kasol', en: 'Kasol Account' },
        isi: [
          { id: 'Akun Kasol memakai nomor WhatsApp aktif dan PIN yang kamu buat sendiri. Satu akun bisa dipakai di produk-produk Kasol yang terhubung.', en: 'A Kasol Account uses an active WhatsApp number and a PIN you create yourself. One account works across connected Kasol products.' },
          { id: 'Kamu bertanggung jawab atas aktivitas di akunmu. Bila nomor WhatsApp-mu berganti atau akunmu terasa diambil alih, segera hubungi kami lewat WhatsApp founder supaya bisa diamankan.', en: 'You are responsible for activity on your account. If your WhatsApp number changes or your account seems taken over, contact us right away via the founder’s WhatsApp so we can secure it.' },
        ],
      },
      {
        id: 'lisensi',
        judul: { id: 'Lisensi aplikasi', en: 'App licences' },
        isi: [
          { id: 'Membeli aplikasi berarti kamu mendapat hak pakai (lisensi), bukan kepemilikan atas kode atau mereknya. Lisensi melekat pada akunmu dan tidak terikat perangkat, jadi bisa dipakai di perangkat lain dengan akun yang sama.', en: 'Buying an app gives you a right to use it (a licence), not ownership of its code or brand. The licence belongs to your account and is not tied to a device, so you can use it on another device with the same account.' },
          { id: 'Lisensi tidak boleh dijual ulang, disewakan, atau dibagikan ke pihak lain di luar usahamu tanpa izin tertulis. Kuota gratis (bila ada) adalah batas pemakaian gratis, bukan aplikasi gratis selamanya.', en: 'A licence may not be resold, rented out, or shared outside your own business without written permission. A free quota (where offered) is a free-usage limit, not a free app forever.' },
        ],
      },
      {
        id: 'pembelian-pembayaran',
        judul: { id: 'Pembelian & pembayaran', en: 'Purchases & payment' },
        isi: [
          { id: 'Pembayaran dilakukan lewat QRIS atau transfer sesuai petunjuk saat checkout, termasuk kode unik bila ditampilkan supaya pembayaranmu mudah dikenali. Unggah bukti pembayaran yang jelas; admin memverifikasi, lalu lisensi/akses diaktifkan ke akunmu.', en: 'Payment is made via QRIS or bank transfer following the checkout instructions, including the unique code when shown so your payment is easy to recognise. Upload a clear payment proof; an admin verifies it, then the licence/access is activated on your account.' },
          { id: 'Pastikan nominal dan tujuan pembayaran benar sebelum mengirim. Pembayaran ke rekening/nomor di luar yang ditampilkan resmi oleh kami bukan tanggung jawab kami — ragu sedikit saja, tanya dulu lewat WhatsApp founder.', en: 'Make sure the amount and destination are correct before sending. Payments to accounts/numbers other than those we officially show are not our responsibility — if in any doubt, ask first via the founder’s WhatsApp.' },
          { id: 'Untuk hardware dan jasa, rincian paket, pengiriman, instalasi, dan training mengikuti penawaran yang disepakati sebelum pembayaran.', en: 'For hardware and services, package details, delivery, installation, and training follow the offer agreed before payment.' },
          { id: 'Ketentuan refund dan garansi mengikuti produk terkait: tiap produk — software, hardware, maupun blueprint — punya ketentuan refund dan garansinya sendiri sesuai keterangan produk saat pembelian. Baca keterangan produknya sebelum membayar; bila ada kendala, kasusmu dinilai sesuai ketentuan produk itu.', en: 'Refund and warranty terms follow the product concerned: each product — software, hardware, or blueprint — has its own refund and warranty terms as stated in the product description at purchase. Read the product description before paying; if a problem arises, your case is judged under that product’s terms.' },
        ],
      },
      {
        id: 'blueprint',
        judul: { id: 'Blueprint Ide Bisnis', en: 'Ide Bisnis blueprints' },
        isi: [
          { id: 'Blueprint adalah panduan usaha siap pelajari: langkah, perkiraan modal, dan operasional. Isinya bahan belajar dan perencanaan — hasil usaha tetap bergantung pada pelaksanaanmu, lokasi, dan kondisi pasar. Kami tidak menjanjikan keuntungan tertentu.', en: 'A blueprint is a ready-to-study business guide: steps, estimated capital, and operations. It is learning and planning material — results still depend on your execution, location, and market conditions. We do not promise any particular profit.' },
          { id: 'Akses blueprint melekat pada akun pembeli untuk dipakai sendiri, tidak untuk disebarluaskan atau dijual ulang.', en: 'Blueprint access belongs to the buyer’s account for personal use, not for redistribution or resale.' },
        ],
      },
      {
        id: 'mitra',
        judul: { id: 'Program Mitra', en: 'Mitra partner program' },
        isi: [
          { id: 'Mitra merekomendasikan produk Kasol dan berhak atas komisi sesuai aturan program yang tampil di portal Mitra saat rekomendasi tercatat. Komisi hanya untuk transaksi sah yang terverifikasi; rekomendasi fiktif atau manipulasi membatalkan hak komisi.', en: 'Partners recommend Kasol products and earn commission under the program rules shown in the Mitra portal when the referral is recorded. Commission applies only to legitimate, verified transactions; fake referrals or manipulation void commission rights.' },
        ],
      },
      {
        id: 'pemakaian-wajar',
        judul: { id: 'Pemakaian yang wajar', en: 'Fair use' },
        isi: [
          { id: 'Dilarang memakai layanan untuk kegiatan melanggar hukum, menipu, menyebarkan spam/malware, mencoba membobol sistem, atau mengganggu pengguna lain. Komentar artikel dimoderasi; komentar berisi spam, ujaran kebencian, atau data pribadi orang lain tidak akan ditampilkan.', en: 'You may not use the service for unlawful activity, fraud, spam/malware, attempts to break into systems, or disturbing other users. Article comments are moderated; spam, hate speech, or other people’s personal data will not be published.' },
          { id: 'Bila aturan ini dilanggar berat, kami bisa membatasi atau menutup akun setelah memberi tahu alasannya, kecuali keadaan darurat keamanan.', en: 'For serious violations we may limit or close an account after explaining why, except in a security emergency.' },
        ],
      },
      {
        id: 'tanggung-jawab',
        judul: { id: 'Batas tanggung jawab', en: 'Limits of liability' },
        isi: [
          { id: 'Kami berusaha layanan selalu jalan dan data aman, termasuk aplikasi yang dirancang tetap bisa dipakai saat internet mati. Namun gangguan bisa terjadi; kami perbaiki secepat yang kami bisa dan beri tahu bila berdampak besar.', en: 'We work to keep the service running and data safe, including apps designed to keep working when the internet is down. Disruptions can still happen; we fix them as fast as we can and let you know when the impact is significant.' },
          { id: 'Keputusan usaha yang kamu ambil berdasarkan aplikasi, artikel, atau blueprint adalah keputusanmu. Cadangkan data penting usahamu secara berkala.', en: 'Business decisions you make based on the apps, articles, or blueprints are your own. Back up your important business data regularly.' },
        ],
      },
      {
        id: 'perubahan-hukum',
        judul: { id: 'Perubahan & hukum yang berlaku', en: 'Changes & governing law' },
        isi: [
          { id: 'Syarat ini bisa diperbarui; tanggal berlaku di atas menunjukkan versi terbaru. Memakai layanan setelah perubahan berarti menyetujui versi baru. Perselisihan kami selesaikan dulu dengan musyawarah; bila tidak tercapai, mengikuti hukum Republik Indonesia.', en: 'These terms may be updated; the effective date above marks the latest version. Using the service after a change means accepting the new version. Disputes are settled by discussion first; failing that, under the laws of the Republic of Indonesia.' },
        ],
      },
    ],
  },
  {
    slug: 'layanan', ikon: 'layanan', aksen: 'hijau',
    nama: { id: 'Layanan & Dukungan', en: 'Services & Support' },
    ringkas: {
      id: 'Cara kami melayani: instalasi, training, area Kandang/Ekspansi, dan dukungan.',
      en: 'How we serve you: installation, training, Kandang/Ekspansi areas, and support.',
    },
    judul: { id: 'Dilayani manusia, <span class="hl">bukan robot.</span>', en: 'Served by humans, <span class="hl">not robots.</span>' },
    sub: {
      id: 'Ketentuan layanan PT Mesin Kasir Solo: apa yang kamu dapat saat membeli mesin, aplikasi, atau jasa — dan bagaimana cara minta bantuan.',
      en: 'Service terms of PT Mesin Kasir Solo: what you get when buying machines, apps, or services — and how to get help.',
    },
    metaJudul: { id: 'Layanan & Dukungan | KASIRSOLO', en: 'Services & Support | KASIRSOLO' },
    metaDeskripsi: {
      id: 'Ketentuan layanan PT Mesin Kasir Solo: instalasi & training, area Kandang on-site penuh dan Ekspansi kirim + remote, dukungan WhatsApp founder, dan garansi servis.',
      en: 'Service terms of PT Mesin Kasir Solo: installation & training, full on-site Kandang areas and shipping + remote Ekspansi areas, founder WhatsApp support, and service warranty.',
    },
    intinya: [
      { id: 'Kota Kandang: instalasi & training langsung di lokasimu. Kota Ekspansi: kirim + dampingi remote, on-site terjadwal untuk proyek besar.', en: 'Kandang cities: installation & training right at your location. Ekspansi cities: shipping + remote guidance, scheduled on-site for larger projects.' },
      { id: 'Dukungan utama lewat WhatsApp founder pada jam kerja — chat langsung, tanpa antre tiket.', en: 'Main support is via the founder’s WhatsApp during working hours — chat directly, no ticket queue.' },
      { id: 'Garansi dan refund mengikuti ketentuan produk terkait; tiap produk punya ketentuannya sendiri.', en: 'Warranty and refunds follow the terms of the product concerned; each product has its own terms.' },
      { id: 'Aplikasi dirancang offline-first: kasir tetap jalan saat internet mati.', en: 'Apps are offline-first by design: the register keeps running when the internet is down.' },
    ],
    bab: [
      {
        id: 'area-layanan',
        judul: { id: 'Area layanan: Kandang & Ekspansi', en: 'Service areas: Kandang & Ekspansi' },
        isi: [
          { id: 'Kami melayani dari Solo Raya ke kota-kota lain dengan dua mode. Kota Kandang mendapat instalasi dan training on-site penuh oleh tim kami. Kota Ekspansi mendapat pengiriman paket, pendampingan remote (video call/chat) sampai kasir mandiri, dan instalasi on-site terjadwal untuk proyek yang lebih besar.', en: 'We serve from Solo Raya to other cities in two modes. Kandang cities get full on-site installation and training by our team. Ekspansi cities get package shipping, remote guidance (video call/chat) until cashiers are independent, and scheduled on-site installation for larger projects.' },
          { id: 'Mode tiap kota bisa dilihat di halaman Jangkauan. Di luar daftar pun, tanyakan saja — jalur kirim biasanya tetap bisa diatur.', en: 'Each city’s mode is listed on the Coverage page. Outside the list, just ask — a shipping route can usually still be arranged.' },
        ],
      },
      {
        id: 'instalasi-training',
        judul: { id: 'Instalasi & training', en: 'Installation & training' },
        isi: [
          { id: 'Paket mesin kasir dipasang dan diuji sampai siap dipakai, termasuk penyiapan awal software kasir. Training diberikan sampai tim kasirmu bisa jalan sendiri, bukan sekadar demo sekali lewat.', en: 'Cash-register packages are installed and tested until ready to use, including initial POS software setup. Training continues until your cashier team can run on their own — not just a one-off demo.' },
          { id: 'Jadwal instalasi disepakati bersama. Bila ada perubahan jadwal dari pihak kami, kami kabari dan atur ulang tanpa biaya tambahan.', en: 'Installation schedules are agreed together. If we must reschedule, we let you know and rearrange at no extra cost.' },
        ],
      },
      {
        id: 'dukungan',
        judul: { id: 'Dukungan & cara minta bantuan', en: 'Support & how to get help' },
        isi: [
          { id: 'Jalur dukungan utama adalah WhatsApp founder yang tertera di situs ini. Ceritakan kendalanya, sertakan foto/video layar bila bisa — itu mempercepat diagnosis jauh lebih baik daripada tebakan.', en: 'The main support channel is the founder’s WhatsApp shown on this site. Describe the problem and include a photo/video of the screen if you can — that speeds up diagnosis far better than guessing.' },
          { id: 'Dukungan dilayani pada jam kerja. Pesan di luar jam kerja tetap boleh dikirim kapan saja dan dibalas pada jam kerja berikutnya. Kendala yang menghentikan kasir beroperasi kami dahulukan.', en: 'Support is available during working hours. Messages outside working hours can be sent any time and are answered in the next working hours. Problems that stop your register from operating come first.' },
        ],
      },
      {
        id: 'garansi-servis',
        judul: { id: 'Garansi & servis hardware', en: 'Hardware warranty & service' },
        isi: [
          { id: 'Garansi mengikuti produk terkait: tiap produk — hardware, software, maupun blueprint — punya ketentuan garansi dan refund-nya sendiri sesuai keterangan produk saat pembelian. Hardware yang kami jual mendapat garansi servis sesuai ketentuan paket saat pembelian. Kerusakan karena jatuh, terkena cairan, tegangan listrik tidak stabil, atau bongkar sendiri di luar petunjuk tidak termasuk garansi — tapi tetap kami bantu carikan jalan keluarnya, termasuk estimasi biaya sebelum pengerjaan.', en: 'Warranty follows the product concerned: each product — hardware, software, or blueprint — has its own warranty and refund terms as stated in the product description at purchase. Hardware we sell carries a service warranty under the package terms at purchase. Damage from drops, liquids, unstable power, or self-disassembly outside our guidance is not covered — but we still help find a way out, including a cost estimate before any work.' },
          { id: 'Simpan bukti pembelianmu; itu yang mempercepat klaim garansi dan servis.', en: 'Keep your proof of purchase; it speeds up warranty claims and service.' },
        ],
      },
      {
        id: 'jasa-digital',
        judul: { id: 'Jasa website & SEO', en: 'Website & SEO services' },
        isi: [
          { id: 'Untuk jasa pembuatan website dan optimasi SEO, ruang lingkup, jadwal, dan hasil yang diserahkan mengikuti penawaran yang disepakati sebelum pengerjaan. Materi (teks, foto, logo) dari klien kami anggap milik klien dan hanya dipakai untuk proyek itu.', en: 'For website and SEO services, scope, schedule, and deliverables follow the offer agreed before work begins. Client materials (text, photos, logos) remain the client’s property and are used only for that project.' },
          { id: 'Hasil SEO adalah proses bertahap; kami melaporkan pekerjaan dan perkembangannya apa adanya, tanpa menjanjikan posisi tertentu di mesin pencari.', en: 'SEO results are gradual; we report the work and its progress honestly, without promising any particular search-engine position.' },
        ],
      },
      {
        id: 'ketersediaan',
        judul: { id: 'Ketersediaan layanan online', en: 'Online service availability' },
        isi: [
          { id: 'Aplikasi kasir kami dirancang offline-first supaya penjualan tidak berhenti saat internet mati, lalu tersinkron saat koneksi kembali. Layanan online (akun, lisensi, katalog) bisa sesekali menjalani perawatan; perawatan yang berdampak kami umumkan sebelumnya bila memungkinkan.', en: 'Our POS apps are offline-first so sales do not stop when the internet dies, then sync when the connection returns. Online services (accounts, licences, catalogue) may occasionally undergo maintenance; impactful maintenance is announced in advance where possible.' },
        ],
      },
    ],
  },
  {
    slug: 'faq', ikon: 'tanya', aksen: 'ungu',
    nama: { id: 'Tanya Jawab (FAQ)', en: 'Questions (FAQ)' },
    ringkas: {
      id: 'Pertanyaan yang paling sering masuk, dijawab singkat dan jujur.',
      en: 'The questions we hear most, answered briefly and honestly.',
    },
    judul: { id: 'Sering ditanya, <span class="hl">dijawab jujur.</span>', en: 'Often asked, <span class="hl">honestly answered.</span>' },
    sub: {
      id: 'Kumpulan tanya jawab seputar Akun Kasol, lisensi, pembayaran, mesin kasir, blueprint, dan Mitra. Belum ketemu jawabanmu? Chat WhatsApp founder.',
      en: 'Questions and answers about Kasol Accounts, licences, payment, cash registers, blueprints, and Mitra. Not finding your answer? Chat with the founder on WhatsApp.',
    },
    metaJudul: { id: 'Tanya Jawab (FAQ) | KASIRSOLO', en: 'Questions (FAQ) | KASIRSOLO' },
    metaDeskripsi: {
      id: 'FAQ PT Mesin Kasir Solo: Akun Kasol WhatsApp + PIN, lisensi tidak terikat perangkat, pembayaran QRIS/transfer, instalasi Kandang/Ekspansi, blueprint Ide Bisnis, dan Mitra.',
      en: 'FAQ of PT Mesin Kasir Solo: Kasol Accounts with WhatsApp + PIN, device-free licences, QRIS/transfer payment, Kandang/Ekspansi installation, Ide Bisnis blueprints, and Mitra.',
    },
    intinya: [
      { id: 'Masuk akun cukup WhatsApp + PIN — tidak perlu email dan kata sandi ribet.', en: 'Signing in takes just WhatsApp + PIN — no complicated email and password.' },
      { id: 'Lisensi tidak terikat perangkat; aplikasi tetap jalan saat internet mati.', en: 'Licences are not tied to a device; apps keep running when the internet is down.' },
      { id: 'Bayar QRIS/transfer, unggah bukti, admin verifikasi, akses aktif.', en: 'Pay by QRIS/transfer, upload proof, an admin verifies, access activates.' },
    ],
    bab: [],
    faq: [
      {
        id: 'produk-aplikasi',
        judul: { id: 'Produk & aplikasi', en: 'Products & apps' },
        items: [
          { q: { id: 'Produk Kasol itu apa saja?', en: 'What products does Kasol offer?' }, a: { id: 'Ada tiga keluarga besar: aplikasi kasir dan usaha (mis. Kaki5 dan Rosok), mesin kasir beserta perangkat pendukungnya (hardware), dan katalog blueprint usaha Ide Bisnis. Di luar itu ada program Mitra dan jasa website/SEO. Yang sedang dijual dan harganya selalu mengikuti katalog yang tampil di situs ini.', en: 'Three big families: POS and business apps (such as Kaki5 and Rosok), cash registers and supporting hardware, and the Ide Bisnis business-blueprint catalogue. Beyond those, there is the Mitra partner program and website/SEO services. What is on sale and its price always follow the catalogue shown on this site.' } },
          { q: { id: 'Bedanya Kaki5 dan Rosok apa?', en: 'What is the difference between Kaki5 and Rosok?' }, a: { id: 'Kaki5 dibuat untuk usaha kuliner dan kaki lima: menu, pesanan, dan kasir harian yang ringkas. Rosok dibuat untuk usaha rosok/rongsokan: timbang, harga per jenis barang, dan catatan setor. Ragu pilih yang mana, ceritakan usahamu lewat WhatsApp founder, kami arahkan yang paling pas — bukan yang paling mahal.', en: 'Kaki5 is built for food stalls and street vendors: menus, orders, and a lean daily register. Rosok is built for scrap/recycling businesses: weighing, prices per material type, and deposit records. Unsure which fits, describe your business on the founder’s WhatsApp and we will point you to the best fit — not the most expensive one.' } },
          { q: { id: 'Internet mati, aplikasi masih bisa dipakai?', en: 'The internet is down — can the app still be used?' }, a: { id: 'Bisa. Aplikasi kasir kami offline-first: transaksi tetap tercatat di perangkat dan tersinkron saat koneksi kembali. Jadi antrean pembeli tidak berhenti hanya karena internet putus.', en: 'Yes. Our POS apps are offline-first: transactions keep recording on the device and sync when the connection returns. So your customer queue does not stop just because the internet dropped.' } },
          { q: { id: 'Ada kuota gratisnya?', en: 'Is there a free quota?' }, a: { id: 'Sebagian produk menyediakan kuota pemakaian gratis supaya kamu bisa mencoba dulu. Kuota gratis adalah batas pemakaian gratis, bukan aplikasi gratis selamanya — batas dan ketentuannya tertulis di keterangan produk di katalog.', en: 'Some products offer a free-usage quota so you can try first. A free quota is a free-usage limit, not a free app forever — its limits and terms are written in the product description in the catalogue.' } },
          { q: { id: 'Data usahaku aman dan milik siapa?', en: 'Is my business data safe, and who owns it?' }, a: { id: 'Data yang kamu masukkan (produk, transaksi, stok) adalah data usahamu. Kami menyimpannya supaya aplikasi bekerja dan tersinkron, tidak menjualnya, dan tidak memakainya untuk iklan pihak ketiga. Rinciannya di halaman Privasi.', en: 'Data you enter (products, transactions, stock) is your business data. We store it so the app works and stays in sync, never sell it, and never use it for third-party advertising. Details are on the Privacy page.' } },
          { q: { id: 'Aplikasinya dapat pembaruan?', en: 'Do the apps get updates?' }, a: { id: 'Ya, aplikasi diperbaiki dan dikembangkan berkala. Perubahan besar yang memengaruhi cara pakai kami umumkan lebih dulu. Fitur dan harga yang berlaku untukmu mengikuti keterangan produk saat kamu membeli dan katalog terbaru.', en: 'Yes, apps are fixed and improved regularly. Major changes affecting how you use them are announced in advance. Features and prices applying to you follow the product description at purchase and the latest catalogue.' } },
        ],
      },
      {
        id: 'mesin-hardware',
        judul: { id: 'Mesin & hardware', en: 'Machines & hardware' },
        items: [
          { q: { id: 'Paket mesin kasir isinya apa saja?', en: 'What is included in a cash-register package?' }, a: { id: 'Tergantung paket yang kamu pilih di katalog hardware: unit mesin/POS dan perangkat pendukung seperti printer struk, laci kasir, atau pemindai, plus penyiapan awal software. Rincian persisnya tertulis di keterangan paket sebelum kamu membayar — baca itu, bukan asumsi.', en: 'It depends on the package you choose in the hardware catalogue: the register/POS unit and supporting devices such as a receipt printer, cash drawer, or scanner, plus initial software setup. Exact details are written in the package description before you pay — read that, not assumptions.' } },
          { q: { id: 'Beli hardware saja atau software saja bisa?', en: 'Can I buy hardware only, or software only?' }, a: { id: 'Bisa. Aplikasi bisa dibeli tanpa mesin dari kami, dan paket hardware bisa dipilih sesuai kebutuhan. Yang penting perangkat dan aplikasinya cocok — tanyakan dulu lewat WhatsApp founder sebelum membeli supaya tidak salah pasangan.', en: 'Yes. Apps can be bought without our machines, and hardware packages can be chosen to fit your needs. What matters is that device and app match — ask first on the founder’s WhatsApp before buying so you do not end up with a mismatched pair.' } },
          { q: { id: 'Mesinnya butuh internet dan listrik terus?', en: 'Does the machine need constant internet and power?' }, a: { id: 'Kasir tetap jalan tanpa internet berkat mode offline. Listrik tetap dibutuhkan perangkat seperti biasa; tegangan yang tidak stabil adalah penyebab kerusakan yang sering — pakai penstabil bila listrik di tempatmu naik-turun.', en: 'The register keeps running without internet thanks to offline mode. Devices still need power as usual; unstable voltage is a common cause of damage — use a stabiliser if your power fluctuates.' } },
          { q: { id: 'Mesin rusak, bagaimana garansi dan servisnya?', en: 'My machine broke — how do warranty and service work?' }, a: { id: 'Garansi mengikuti produk terkait: tiap produk hardware punya ketentuan garansinya sendiri sesuai keterangan paket saat pembelian. Chat WhatsApp founder dengan bukti pembelian dan video kendalanya. Kerusakan di luar garansi (jatuh, cairan, tegangan, bongkar sendiri) tetap kami bantu dengan estimasi biaya sebelum pengerjaan.', en: 'Warranty follows the product concerned: each hardware product has its own warranty terms as stated in the package description at purchase. Message the founder on WhatsApp with proof of purchase and a video of the problem. Out-of-warranty damage (drops, liquids, voltage, self-disassembly) is still helped, with a cost estimate before any work.' } },
          { q: { id: 'Hardware datang dalam keadaan rusak?', en: 'Hardware arrived damaged?' }, a: { id: 'Laporkan segera dengan foto/video saat unboxing. Kerusakan atau cacat dari pengiriman yang terbukti jelas kami bantu selesaikan sesuai ketentuan produk terkait — jangan dibongkar sendiri dulu.', en: 'Report it promptly with photo/video from unboxing. Clearly proven shipping damage or defects are helped and resolved under the terms of the product concerned — do not disassemble it yourself first.' } },
        ],
      },
      {
        id: 'blueprint',
        judul: { id: 'Blueprint Ide Bisnis', en: 'Ide Bisnis blueprints' },
        items: [
          { q: { id: 'Blueprint Ide Bisnis itu apa?', en: 'What is an Ide Bisnis blueprint?' }, a: { id: 'Panduan usaha siap pelajari: langkah memulai, perkiraan modal, dan operasional usaha tertentu. Isinya bahan belajar dan perencanaan supaya kamu tidak mulai dari nol dan tidak mengulang kesalahan pemula yang mahal.', en: 'A ready-to-study business guide: how to start, estimated capital, and operations for a specific business. It is learning and planning material so you do not start from zero or repeat expensive beginner mistakes.' } },
          { q: { id: 'Bagaimana cara mengakses blueprint setelah beli?', en: 'How do I access a blueprint after buying?' }, a: { id: 'Akses melekat pada Akun Kasol pembeli setelah pembayaran terverifikasi admin. Masuk dengan akun yang sama, blueprint yang kamu beli terbuka di sana.', en: 'Access belongs to the buyer’s Kasol Account after an admin verifies payment. Sign in with the same account and your purchased blueprint opens there.' } },
          { q: { id: 'Angka modal di blueprint itu pasti?', en: 'Are the capital figures in a blueprint exact?' }, a: { id: 'Itu perkiraan untuk perencanaan, bukan janji angka pasti. Modal nyata bergantung kota, sewa tempat, harga bahan, dan pilihan peralatanmu. Pakai angkanya sebagai titik awal hitungan, lalu sesuaikan dengan kondisi lapanganmu.', en: 'They are planning estimates, not exact promises. Real capital depends on your city, rent, ingredient prices, and equipment choices. Use the figures as a starting point, then adjust to your own conditions.' } },
          { q: { id: 'Blueprint menjamin usaha saya untung?', en: 'Does a blueprint guarantee my business will profit?' }, a: { id: 'Tidak, dan kami tidak akan menulis janji seperti itu. Blueprint memberi peta dan hitungan; hasil tetap bergantung pelaksanaanmu, lokasi, dan pasar. Yang kami jamin: isinya bahan perencanaan yang jujur, bukan mimpi.', en: 'No, and we will not write such a promise. A blueprint gives you a map and the maths; results still depend on your execution, location, and market. What we guarantee: honest planning material, not dreams.' } },
          { q: { id: 'Blueprint boleh dibagikan atau dijual lagi?', en: 'May I share or resell a blueprint?' }, a: { id: 'Tidak. Akses blueprint untuk dipakai sendiri oleh akun pembeli, bukan untuk disebarluaskan atau dijual ulang. Kalau temanmu butuh, arahkan membeli lewat katalog — harganya mengikuti katalog yang tampil.', en: 'No. Blueprint access is for the buyer’s own use, not for redistribution or resale. If a friend needs one, point them to the catalogue — prices follow the catalogue shown.' } },
        ],
      },
      {
        id: 'pembelian-pembayaran',
        judul: { id: 'Pembelian & pembayaran', en: 'Purchases & payment' },
        items: [
          { q: { id: 'Cara bayarnya bagaimana?', en: 'How do I pay?' }, a: { id: 'Lewat QRIS atau transfer mengikuti petunjuk checkout, termasuk kode unik bila ditampilkan supaya pembayaranmu mudah dikenali. Setelah itu unggah bukti pembayaran yang jelas supaya admin bisa memverifikasi dan mengaktifkan aksesmu.', en: 'Via QRIS or bank transfer following the checkout instructions, including the unique code when shown so your payment is easy to recognise. Then upload a clear payment proof so an admin can verify it and activate your access.' } },
          { q: { id: 'Kode unik di total pembayaran itu apa?', en: 'What is the unique code in the payment total?' }, a: { id: 'Angka kecil yang ditambahkan ke total supaya pembayaranmu mudah dikenali admin di antara pembayaran lain. Bayar persis sejumlah total yang ditampilkan, termasuk kode uniknya.', en: 'A small number added to the total so an admin can recognise your payment among others. Pay exactly the total shown, including the unique code.' } },
          { q: { id: 'Sudah bayar tapi akses belum aktif?', en: 'I paid but access is not active yet?' }, a: { id: 'Aktivasi menunggu verifikasi admin atas bukti pembayaranmu pada jam kerja. Pastikan bukti yang diunggah terbaca (nominal, tujuan, waktu). Kalau sudah lama dan belum aktif, chat WhatsApp founder dengan bukti bayarnya.', en: 'Activation waits for an admin to verify your payment proof during working hours. Make sure the uploaded proof is readable (amount, destination, time). If it has been a while, message the founder on WhatsApp with the proof.' } },
          { q: { id: 'Salah nominal atau salah transfer?', en: 'Wrong amount or wrong transfer?' }, a: { id: 'Jangan bayar ulang dulu. Chat WhatsApp founder, ceritakan kejadiannya dan sertakan buktinya — kami cek dan carikan penyelesaian yang adil sesuai ketentuan refund produk terkait.', en: 'Do not pay again yet. Message the founder on WhatsApp, explain what happened, and attach the proof — we will check and find a fair resolution under the refund terms of the product concerned.' } },
          { q: { id: 'Harga bisa berubah?', en: 'Can prices change?' }, a: { id: 'Harga mengikuti katalog yang tampil saat kamu membeli. Katalog bisa berubah mengikuti kondisi; harga yang sudah kamu bayar untuk pesanan itu tidak ditagih ulang selisihnya.', en: 'Prices follow the catalogue shown when you buy. The catalogue may change with conditions; a price you already paid for that order is never re-billed for the difference.' } },
          { q: { id: 'Bayar ke rekening lain yang mengaku Kasol?', en: 'Paying another account claiming to be Kasol?' }, a: { id: 'Jangan. Pembayaran hanya ke tujuan resmi yang ditampilkan saat checkout. Pembayaran ke rekening/nomor di luar itu bukan tanggung jawab kami — ragu sedikit saja, tanya dulu lewat WhatsApp founder.', en: 'Do not. Pay only to the official destination shown at checkout. Payments to other accounts/numbers are not our responsibility — if in any doubt, ask first via the founder’s WhatsApp.' } },
        ],
      },
      {
        id: 'akun-lisensi',
        judul: { id: 'Akun & lisensi', en: 'Account & licence' },
        items: [
          { q: { id: 'Bagaimana cara masuk Akun Kasol?', en: 'How do I sign in to my Kasol Account?' }, a: { id: 'Pakai nomor WhatsApp aktif dan PIN yang kamu buat saat daftar. Satu akun yang sama dipakai di produk Kasol yang terhubung, jadi tidak perlu daftar berkali-kali.', en: 'Use your active WhatsApp number and the PIN you created when registering. The same account works across connected Kasol products, so you never register twice.' } },
          { q: { id: 'Lupa PIN, bagaimana?', en: 'I forgot my PIN — what now?' }, a: { id: 'Ikuti alur pemulihan di halaman akun, atau chat WhatsApp founder dari nomor yang terdaftar. Kami verifikasi dulu kepemilikan nomornya sebelum membantu mengatur ulang PIN. Kami tidak akan pernah meminta PIN lamamu.', en: 'Follow the recovery flow on the account page, or message the founder on WhatsApp from your registered number. We verify number ownership before helping reset the PIN. We will never ask for your old PIN.' } },
          { q: { id: 'Ganti HP, lisensiku hilang tidak?', en: 'If I change phones, do I lose my licence?' }, a: { id: 'Tidak. Lisensi melekat pada akunmu, bukan perangkat. Masuk dengan akun yang sama di HP baru dan lisensimu ikut.', en: 'No. The licence belongs to your account, not the device. Sign in with the same account on the new phone and your licence comes with you.' } },
          { q: { id: 'Bisa dipakai di lebih dari satu perangkat?', en: 'Can I use it on more than one device?' }, a: { id: 'Lisensi tidak terikat perangkat. Selama memakai akunmu sendiri untuk usahamu, perangkat boleh berganti dan bertambah sesuai kebutuhan kasir.', en: 'Licences are not tied to a device. As long as it is your own account for your own business, devices can change and grow with your register needs.' } },
          { q: { id: 'Nomor WhatsApp saya berganti?', en: 'My WhatsApp number changed?' }, a: { id: 'Segera hubungi WhatsApp founder supaya akunmu diamankan dan dipindahkan dengan verifikasi kepemilikan. Jangan menunggu sampai nomor lama tidak bisa diakses sama sekali.', en: 'Contact the founder on WhatsApp right away so your account can be secured and moved with ownership verification. Do not wait until the old number is completely unreachable.' } },
          { q: { id: 'Lisensi boleh dijual atau dipinjamkan?', en: 'May I sell or lend my licence?' }, a: { id: 'Tidak. Lisensi adalah hak pakai untuk akun dan usahamu sendiri, bukan untuk dijual ulang, disewakan, atau dibagikan ke pihak lain di luar usahamu tanpa izin tertulis.', en: 'No. A licence is a right to use for your own account and business, not to resell, rent out, or share outside your business without written permission.' } },
        ],
      },
      {
        id: 'layanan-jangkauan',
        judul: { id: 'Layanan & jangkauan', en: 'Services & coverage' },
        items: [
          { q: { id: 'Kotaku dilayani instalasi langsung?', en: 'Is my city served with on-site installation?' }, a: { id: 'Kota Kandang mendapat instalasi & training on-site penuh. Kota Ekspansi mendapat kirim paket + pendampingan remote sampai mandiri, dengan on-site terjadwal untuk proyek besar. Cek mode kotamu di halaman Jangkauan.', en: 'Kandang cities get full on-site installation & training. Ekspansi cities get shipping + remote guidance until independent, with scheduled on-site for larger projects. Check your city’s mode on the Coverage page.' } },
          { q: { id: 'Kotaku tidak ada di daftar jangkauan?', en: 'My city is not on the coverage list?' }, a: { id: 'Tanyakan saja lewat WhatsApp founder. Jalur kirim biasanya tetap bisa diatur, dan pendampingan remote berjalan dari mana pun kamu berada.', en: 'Just ask via the founder’s WhatsApp. A shipping route can usually still be arranged, and remote guidance works wherever you are.' } },
          { q: { id: 'Ada training untuk kasir baru?', en: 'Is there training for new cashiers?' }, a: { id: 'Training awal termasuk dalam paket sampai timmu mandiri. Kasir baru berikutnya bisa belajar dari tim yang sudah dilatih, dan pertanyaan tetap bisa diajukan lewat WhatsApp founder pada jam kerja.', en: 'Initial training is included in the package until your team is independent. Later cashiers can learn from the trained team, and questions can always go to the founder’s WhatsApp during working hours.' } },
          { q: { id: 'Jadwal instalasi bisa berubah?', en: 'Can the installation schedule change?' }, a: { id: 'Jadwal disepakati bersama. Bila ada perubahan dari pihak kami, kami kabari dan atur ulang tanpa biaya tambahan. Bila dari pihakmu, kabari secepatnya supaya slotnya bisa digeser dengan enak.', en: 'Schedules are agreed together. If we must reschedule, we let you know and rearrange at no extra cost. If it is from your side, tell us as early as possible so the slot can move smoothly.' } },
          { q: { id: 'Jasa website dan SEO hasilnya dijamin?', en: 'Are website and SEO service results guaranteed?' }, a: { id: 'Ruang lingkup dan hasil yang diserahkan mengikuti penawaran yang disepakati sebelum pengerjaan. SEO adalah proses bertahap; kami melaporkan pekerjaan dan perkembangannya apa adanya, tanpa menjanjikan posisi tertentu di mesin pencari.', en: 'Scope and deliverables follow the offer agreed before work begins. SEO is gradual; we report the work and its progress honestly, without promising any particular search-engine position.' } },
        ],
      },
      {
        id: 'mitra',
        judul: { id: 'Mitra', en: 'Mitra partners' },
        items: [
          { q: { id: 'Bagaimana cara jadi Mitra?', en: 'How do I become a Mitra partner?' }, a: { id: 'Daftar lewat portal Mitra, lalu rekomendasikan produk Kasol memakai tautan/kodemu. Komisi berlaku untuk transaksi sah yang terverifikasi, mengikuti aturan program yang tampil di portal.', en: 'Register through the Mitra portal, then recommend Kasol products with your link/code. Commission applies to legitimate, verified transactions, under the program rules shown in the portal.' } },
          { q: { id: 'Komisi Mitra dihitung dari apa?', en: 'How is Mitra commission calculated?' }, a: { id: 'Dari transaksi sah yang tercatat lewat rekomendasimu dan terverifikasi, mengikuti aturan program yang tampil di portal Mitra saat rekomendasi tercatat. Rincian tarifnya ada di portal, bukan karangan di halaman ini.', en: 'From legitimate transactions recorded through your referral and verified, under the program rules shown in the Mitra portal when the referral is recorded. Rate details live in the portal, not invented on this page.' } },
          { q: { id: 'Rekomendasi ke diri sendiri dapat komisi?', en: 'Does referring myself earn commission?' }, a: { id: 'Rekomendasi fiktif atau manipulasi — termasuk mengakal-akali transaksi sendiri — membatalkan hak komisi. Program Mitra untuk rekomendasi nyata ke usaha lain yang memang butuh.', en: 'Fake referrals or manipulation — including gaming your own transactions — void commission rights. The Mitra program is for real referrals to other businesses that genuinely need it.' } },
          { q: { id: 'Mitra harus stok barang atau modal dulu?', en: 'Must partners stock goods or put up capital first?' }, a: { id: 'Peran Mitra adalah merekomendasikan; urusan produk, pembayaran, dan layanan tetap ditangani Kasol. Ketentuan program yang berlaku selalu yang tampil di portal Mitra.', en: 'A partner’s role is to recommend; products, payment, and service stay handled by Kasol. The program terms that apply are always those shown in the Mitra portal.' } },
        ],
      },
      {
        id: 'dukungan-refund',
        judul: { id: 'Dukungan, refund & garansi', en: 'Support, refunds & warranty' },
        items: [
          { q: { id: 'Dukungan dilayani jam berapa?', en: 'When is support available?' }, a: { id: 'Dukungan dilayani pada jam kerja lewat WhatsApp founder. Pesan di luar jam kerja tetap boleh dikirim kapan saja dan dibalas pada jam kerja berikutnya; kendala yang menghentikan kasir beroperasi kami dahulukan.', en: 'Support is available during working hours via the founder’s WhatsApp. Messages outside working hours can be sent any time and are answered in the next working hours; problems that stop your register from operating come first.' } },
          { q: { id: 'Cara minta bantuan paling cepat bagaimana?', en: 'What is the fastest way to get help?' }, a: { id: 'Chat WhatsApp founder, ceritakan kendalanya, dan sertakan foto/video layar bila bisa. Itu mempercepat diagnosis jauh lebih baik daripada tebakan bolak-balik.', en: 'Message the founder on WhatsApp, describe the problem, and include a photo/video of the screen if you can. That speeds up diagnosis far better than back-and-forth guessing.' } },
          { q: { id: 'Kebijakan refund-nya bagaimana?', en: 'What is the refund policy?' }, a: { id: 'Refund dan garansi tergantung produk terkait: tiap produk software, hardware, dan blueprint punya ketentuannya sendiri mengikuti keterangan produk saat pembelian. Di luar itu dinilai kasus per kasus dengan prinsip adil — kamu tidak boleh rugi karena kesalahan kami atau kesalahan pembayaran yang jelas.', en: 'Refunds and warranty depend on the product concerned: each software, hardware, and blueprint product has its own terms following the product description at purchase. Beyond that, cases are judged fairly one by one — you should not lose out because of our mistake or a clear payment error.' } },
          { q: { id: 'Bayar ganda atau akses tidak pernah aktif?', en: 'Double payment, or access never activated?' }, a: { id: 'Itu kasus yang jelas kami bantu. Ajukan lewat WhatsApp founder dengan bukti pembayaran; setelah terverifikasi, penyelesaiannya bisa pengembalian dana, pengalihan, atau pengaktifan akses — mana yang paling adil untuk kasusmu.', en: 'Those are cases we clearly help with. Apply via the founder’s WhatsApp with payment proof; once verified, the resolution may be a refund, a reallocation, or access activation — whichever is fairest for your case.' } },
          { q: { id: 'Produk digital sudah terakses, bisa refund?', en: 'Digital product already accessed — can I get a refund?' }, a: { id: 'Produk digital yang sudah terakses pada dasarnya tidak bisa dikembalikan seperti barang fisik. Tapi bila produk tidak sesuai deskripsi katalog atau tidak bisa dipakai dan tidak ada solusi teknis, ajukan saja — kami nilai dengan jujur sesuai ketentuan produk terkait.', en: 'Digital products already accessed cannot really be returned like physical goods. But if the product does not match its catalogue description or cannot be used with no technical fix, go ahead and apply — we judge it honestly under the terms of the product concerned.' } },
          { q: { id: 'Komentar artikelku kenapa belum tampil?', en: 'Why is my article comment not showing yet?' }, a: { id: 'Komentar tampil setelah disetujui moderator, supaya tetap enak dibaca semua orang. Spam dan data pribadi orang lain tidak ditampilkan.', en: 'Comments appear after moderator approval, so they stay pleasant for everyone. Spam and other people’s personal data are not published.' } },
        ],
      },
    ],
  },
  {
    slug: 'refund', ikon: 'refund', aksen: 'merah',
    nama: { id: 'Refund', en: 'Refunds' },
    ringkas: {
      id: 'Refund mengikuti ketentuan produk terkait — software, hardware, dan blueprint masing-masing punya ketentuannya sendiri.',
      en: 'Refunds follow the terms of the product concerned — software, hardware, and blueprints each have their own terms.',
    },
    judul: { id: 'Kalau ada yang salah, <span class="hl">kami bereskan.</span>', en: 'If something goes wrong, <span class="hl">we sort it out.</span>' },
    sub: {
      id: 'Kebijakan refund PT Mesin Kasir Solo. Kami tidak menulis janji manis yang tidak bisa kami tepati — yang kami tulis adalah prinsip adil dan proses pengajuan yang jelas.',
      en: 'The refund policy of PT Mesin Kasir Solo. We do not write sweet promises we cannot keep — what we write is fair principles and a clear request process.',
    },
    metaJudul: { id: 'Kebijakan Refund | KASIRSOLO', en: 'Refund Policy | KASIRSOLO' },
    metaDeskripsi: {
      id: 'Kebijakan refund PT Mesin Kasir Solo: prinsip adil kasus per kasus untuk pembayaran ganda/salah, produk digital, hardware, dan jasa — beserta cara mengajukan lewat WhatsApp founder.',
      en: 'Refund policy of PT Mesin Kasir Solo: fair, case-by-case principles for duplicate/wrong payments, digital products, hardware, and services — and how to apply via the founder’s WhatsApp.',
    },
    intinya: [
      { id: 'Kebijakan refund dan garansi tergantung produk terkait: tiap produk software, hardware, dan blueprint punya ketentuannya sendiri mengikuti keterangan produk saat pembelian.', en: 'Refund and warranty policy depends on the product concerned: each software, hardware, and blueprint product has its own terms, following the product description at purchase.' },
      { id: 'Salah bayar, bayar ganda, atau akses tidak pernah aktif padahal pembayaran sah: ajukan, kami periksa dan selesaikan secara adil.', en: 'Wrong payment, double payment, or access never activated despite a valid payment: apply, and we will check and resolve it fairly.' },
      { id: 'Produk digital yang sudah terakses dan hardware yang sudah dipakai dinilai kasus per kasus — ceritakan apa adanya.', en: 'Digital products already accessed and hardware already used are judged case by case — tell us honestly what happened.' },
      { id: 'Pengajuan cukup lewat WhatsApp founder dengan bukti pembayaran.', en: 'Applying takes one WhatsApp message to the founder with your payment proof.' },
    ],
    bab: [
      {
        id: 'prinsip',
        judul: { id: 'Prinsip kami', en: 'Our principles' },
        isi: [
          { id: 'Refund dan garansi tergantung produk terkait. Tiap produk — software, hardware, dan blueprint — punya ketentuan refund dan garansinya sendiri mengikuti keterangan produk saat pembelian, dan kasusmu dinilai sesuai ketentuan produk itu. Di luar ketentuan produknya, refund dinilai kasus per kasus dengan prinsip sederhana: kamu tidak boleh rugi karena kesalahan kami atau kesalahan pembayaran yang jelas, dan kami juga menjaga supaya kebijakan ini tidak disalahgunakan.', en: 'Refund and warranty depend on the product concerned. Each product — software, hardware, and blueprint — has its own refund and warranty terms following the product description at purchase, and your case is judged under that product’s terms. Beyond the product terms, refunds are judged case by case on a simple principle: you should not lose out because of our mistake or a clear payment error, and we also guard against this policy being abused.' },
          { id: 'Hasilnya bisa berupa pengembalian dana, pengalihan ke produk/lisensi lain, perpanjangan akses, atau perbaikan layanan — mana yang paling adil untuk kasusmu, kami diskusikan denganmu, bukan diputuskan sepihak diam-diam.', en: 'The outcome may be a refund, a switch to another product/licence, extended access, or a service fix — whichever is fairest for your case, discussed with you rather than decided silently on our own.' },
        ],
      },
      {
        id: 'yang-jelas-dibantu',
        judul: { id: 'Kasus yang jelas kami bantu', en: 'Cases we clearly help with' },
        isi: [
          { id: 'Kasus-kasus berikut hampir selalu berujung pengembalian atau pengalihan dana setelah terverifikasi:', en: 'The following cases almost always end in a refund or reallocation once verified:' },
        ],
        poin: [
          { id: 'Pembayaran ganda untuk pesanan yang sama.', en: 'Duplicate payment for the same order.' },
          { id: 'Nominal salah kirim yang jelas terbukti dari bukti pembayaran.', en: 'A clearly proven wrong amount, shown by the payment proof.' },
          { id: 'Pembayaran sah dan terverifikasi, tetapi lisensi/akses tidak pernah aktif dan tidak bisa kami aktifkan.', en: 'A valid, verified payment where the licence/access never activated and we cannot activate it.' },
          { id: 'Hardware yang diterima dalam keadaan rusak/cacat dari pengiriman, dilaporkan segera dengan bukti foto/video saat unboxing.', en: 'Hardware received damaged/defective from shipping, reported promptly with photo/video proof from unboxing.' },
        ],
      },
      {
        id: 'kasus-per-kasus',
        judul: { id: 'Dinilai kasus per kasus', en: 'Judged case by case' },
        isi: [
          { id: 'Produk digital (lisensi aplikasi, blueprint) yang sudah terakses pada dasarnya tidak bisa “dikembalikan” seperti barang fisik, karena isinya sudah terbaca. Meski begitu, bila ada kendala nyata — misalnya produk tidak sesuai deskripsi katalog atau tidak bisa dipakai di perangkatmu dan tidak ada solusi teknis — ajukan saja; kami nilai dengan jujur.', en: 'Digital products (app licences, blueprints) that have been accessed cannot really be “returned” like physical goods, because the content has been read. Still, if there is a real problem — for example the product does not match its catalogue description, or cannot run on your device with no technical fix — go ahead and apply; we will judge it honestly.' },
          { id: 'Hardware yang sudah dipakai dan jasa yang sudah berjalan sebagian juga dinilai dari kondisi dan porsi pekerjaan yang sudah dilakukan. Berubah pikiran tanpa kendala apa pun biasanya tidak menjadi dasar refund, tapi tetap boleh dibicarakan — siapa tahu ada jalan tengah.', en: 'Hardware already used and services partly delivered are judged by condition and the portion of work done. A change of mind with no actual problem is usually not grounds for a refund, but it can still be discussed — there may be a middle way.' },
        ],
      },
      {
        id: 'cara-mengajukan',
        judul: { id: 'Cara mengajukan', en: 'How to apply' },
        isi: [
          { id: 'Chat WhatsApp founder dari nomor yang terdaftar di akunmu. Sertakan: nama akun/nomor WhatsApp, produk yang dibeli, tanggal dan bukti pembayaran, serta cerita kendalanya apa adanya.', en: 'Message the founder on WhatsApp from the number registered on your account. Include: account name/WhatsApp number, the product bought, payment date and proof, and an honest account of the problem.' },
          { id: 'Kami periksa catatan pesanan dan pembayaran, lalu kabari keputusan beserta alasannya. Bila refund disetujui, dana dikembalikan ke rekening/e-wallet atas nama pembeli sebisa mungkin, supaya tidak disalahgunakan pihak lain.', en: 'We check the order and payment records, then tell you the decision with its reasons. If a refund is approved, funds return to a bank/e-wallet account in the buyer’s name wherever possible, so they cannot be misused by others.' },
        ],
      },
      {
        id: 'yang-tidak-termasuk',
        judul: { id: 'Yang tidak termasuk', en: 'What is not covered' },
        isi: [
          { id: 'Pembayaran ke rekening/nomor di luar yang resmi kami tampilkan, pembelian dari pihak lain yang mengaku menjual produk kami, dan kerusakan hardware karena pemakaian di luar petunjuk tidak termasuk kebijakan refund ini — meski begitu, ceritakan saja, kami bantu arahkan sebisa kami.', en: 'Payments to accounts/numbers other than those we officially show, purchases from third parties claiming to sell our products, and hardware damage from use outside our guidance are not covered by this refund policy — even so, tell us anyway and we will point you in the right direction where we can.' },
        ],
      },
    ],
  },
  {
    slug: 'dmca', ikon: 'hakcipta', aksen: 'ungu',
    nama: { id: 'DMCA & Hak Cipta', en: 'DMCA & Copyright' },
    ringkas: {
      id: 'Cara melaporkan pelanggaran hak cipta dan mengajukan keberatan (counter-notice).',
      en: 'How to report copyright infringement and file a counter-notice.',
    },
    judul: { id: 'Karya orang lain, <span class="hl">kami hormati.</span>', en: 'Other people’s work, <span class="hl">we respect it.</span>' },
    sub: {
      id: 'PT Mesin Kasir Solo menghormati hak cipta. Bila kamu merasa konten di situs atau layanan kami melanggar hak ciptamu, laporkan lewat jalur di bawah ini — kami periksa dan tindaklanjuti dengan jujur.',
      en: 'PT Mesin Kasir Solo respects copyright. If you believe content on our site or services infringes your copyright, report it through the channel below — we will review and follow up honestly.',
    },
    metaJudul: { id: 'DMCA & Hak Cipta | KASIRSOLO', en: 'DMCA & Copyright | KASIRSOLO' },
    metaDeskripsi: {
      id: 'Kebijakan DMCA PT Mesin Kasir Solo: cara melaporkan pelanggaran hak cipta, isi laporan yang dibutuhkan, dan jalur keberatan (counter-notice).',
      en: 'DMCA policy of PT Mesin Kasir Solo: how to report copyright infringement, what a notice must contain, and the counter-notice process.',
    },
    intinya: [
      { id: 'Laporan dikirim ke email resmi kami dengan subjek “Laporan DMCA”.', en: 'Send reports to our official email with the subject “DMCA Report”.' },
      { id: 'Sertakan tautan konten yang dilanggar dan tautan karya aslimu.', en: 'Include the link to the infringing content and a link to your original work.' },
      { id: 'Konten yang terbukti melanggar kami turunkan atau batasi aksesnya.', en: 'Content proven to infringe will be removed or access-restricted.' },
      { id: 'Pihak yang kontennya diturunkan boleh mengajukan keberatan (counter-notice).', en: 'Anyone whose content is removed may file a counter-notice.' },
    ],
    bab: [
      {
        id: 'cara-melaporkan',
        judul: { id: 'Cara melaporkan pelanggaran', en: 'How to report infringement' },
        isi: [
          { id: 'Kirim email ke alamat resmi yang tercantum di halaman ini dengan subjek “Laporan DMCA”. Laporan yang lengkap kami proses lebih cepat karena tidak perlu bolak-balik meminta data.', en: 'Email the official address shown on this page with the subject “DMCA Report”. A complete notice is processed faster because we do not need to ask for missing details.' },
        ],
        poin: [
          { id: 'Nama lengkap dan kontakmu (email aktif), serta keterangan bahwa kamu pemilik hak cipta atau kuasa resminya.', en: 'Your full name and contact details (active email), and a statement that you are the copyright owner or their authorised agent.' },
          { id: 'Identifikasi karya asli yang dilanggar: judul, tautan, atau bukti kepemilikan.', en: 'Identification of the original work: title, link, or proof of ownership.' },
          { id: 'Tautan persis (URL) konten di situs/layanan kami yang kamu anggap melanggar.', en: 'The exact URL of the content on our site/services you believe infringes.' },
          { id: 'Pernyataan bahwa kamu beritikad baik meyakini penggunaan itu tidak diizinkan pemilik hak, kuasanya, atau hukum.', en: 'A statement that you have a good-faith belief the use is not authorised by the owner, their agent, or the law.' },
          { id: 'Pernyataan bahwa isi laporan benar, beserta tanda tangan elektronik/nama terangmu.', en: 'A statement that the notice is accurate, with your electronic signature/full name.' },
        ],
      },
      {
        id: 'tindak-lanjut',
        judul: { id: 'Apa yang kami lakukan', en: 'What we do next' },
        isi: [
          { id: 'Kami periksa laporan dan konten yang ditunjuk. Bila terbukti melanggar, konten kami turunkan atau batasi aksesnya, dan pengunggahnya kami kabari alasannya. Bila laporan belum lengkap atau belum jelas, kami balas meminta kelengkapannya.', en: 'We review the notice and the content in question. If infringement is established, we remove the content or restrict access, and notify the uploader of the reason. If the notice is incomplete or unclear, we reply asking for the missing details.' },
          { id: 'Pelanggaran berulang oleh pengguna yang sama bisa berujung pembatasan atau penutupan akun/layanan terkait.', en: 'Repeat infringement by the same user may lead to restriction or closure of the related account/service.' },
        ],
      },
      {
        id: 'counter-notice',
        judul: { id: 'Keberatan (counter-notice)', en: 'Counter-notice' },
        isi: [
          { id: 'Bila kontenmu diturunkan dan kamu yakin itu keliru — misalnya konten itu karyamu sendiri atau kamu punya izin — kirim keberatan ke email resmi yang sama dengan subjek “Counter-Notice DMCA”, berisi:', en: 'If your content was removed and you believe that was a mistake — for example it is your own work or you hold a licence — send a counter-notice to the same official email with the subject “DMCA Counter-Notice”, containing:' },
        ],
        poin: [
          { id: 'Nama, kontak, dan tautan konten yang diturunkan.', en: 'Your name, contact details, and the link to the removed content.' },
          { id: 'Pernyataan bahwa kamu beritikad baik meyakini konten diturunkan karena kekeliruan atau salah identifikasi, beserta alasannya (mis. bukti kepemilikan/izin).', en: 'A statement of good-faith belief that the content was removed by mistake or misidentification, with your reasons (e.g. proof of ownership/licence).' },
          { id: 'Pernyataan kesediaan menyelesaikan sengketa lewat jalur hukum yang berlaku bila pelapor melanjutkan klaimnya.', en: 'A statement that you agree to resolve the dispute through applicable legal channels if the reporter pursues the claim.' },
        ],
      },
      {
        id: 'catatan',
        judul: { id: 'Catatan penting', en: 'Important notes' },
        isi: [
          { id: 'Laporan palsu atau menyesatkan bisa berakibat hukum bagi pelapornya. Halaman ini adalah jalur pelaporan kami dan bukan nasihat hukum; untuk sengketa besar, konsultasikan ke penasihat hukummu.', en: 'False or misleading notices may carry legal consequences for the reporter. This page is our reporting channel, not legal advice; for major disputes, consult your own legal adviser.' },
          { id: 'Merek, logo, dan materi PT Mesin Kasir Solo juga dilindungi — penggunaan tanpa izin tertulis dari kami tidak diperkenankan.', en: 'PT Mesin Kasir Solo trademarks, logos, and materials are likewise protected — use without our written permission is not allowed.' },
        ],
      },
    ],
  },

  {
    slug: 'garansi', ikon: 'garansi', aksen: 'hijau',
    nama: { id: 'Garansi', en: 'Warranty' },
    ringkas: {
      id: 'Masa garansi ikut tiap produk, cakupan, pengecualian, dan cara klaimnya.',
      en: 'Warranty period per product, coverage, exclusions, and how to claim.',
    },
    judul: { id: 'Garansi jelas, <span class="hl">klaimnya gampang.</span>', en: 'Clear warranty, <span class="hl">easy claims.</span>' },
    sub: {
      id: 'Masa garansi mengikuti produk terkait — tiap perangkat punya masa garansinya sendiri sesuai keterangan produk saat pembelian, tercatat per unit dari tanggal pembelian unit itu.',
      en: 'The warranty period follows the product concerned — each device has its own warranty period as stated at purchase, recorded per unit from that unit’s purchase date.',
    },
    metaJudul: { id: 'Kebijakan Garansi | KASIRSOLO', en: 'Warranty Policy | KASIRSOLO' },
    metaDeskripsi: {
      id: 'Kebijakan garansi PT Mesin Kasir Solo: masa garansi per produk, cakupan cacat produksi, pengecualian, dan langkah klaim garansi hardware.',
      en: 'PT Mesin Kasir Solo warranty policy: warranty period per product, manufacturing-defect coverage, exclusions, and hardware warranty claim steps.',
    },
    intinya: [
      { id: 'Masa garansi ikut produk, berjalan per unit dari tanggal pembelian.', en: 'Warranty follows the product, running per unit from the purchase date.' },
      { id: 'Cacat produksi dan kerusakan pemakaian normal kami tanggung.', en: 'Manufacturing defects and normal-use failures are covered.' },
      { id: 'Jatuh, cairan, tegangan tidak stabil, bongkar sendiri tidak termasuk.', en: 'Drops, liquids, unstable power, and self-disassembly are excluded.' },
      { id: 'Klaim lewat form klaim garansi, dukungan pada jam kerja.', en: 'Claim via the warranty claim form; support during working hours.' },
    ],
    bab: [],
  },
];

export const legalBySlug = (slug: string) => HALAMAN_LEGAL.find((h) => h.slug === slug)!;
export const pathLegal = (slug: string) => `${PATH_LEGAL}/${slug}`;