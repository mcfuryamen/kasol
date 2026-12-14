/* PREVIEW PUBLIK saja (keamanan isi berbayar, 2026-12-14): file ini
   hanya memuat metadata + Bab 1-2 + worksheet Bab 1-2 + 1 dokumen
   contoh. Isi lengkap Bab 3+, checklist/worksheet penuh, dan set
   Template SOP lengkap TIDAK ada di bundle publik; server
   (Edge Function ide-bisnis-learning aksi get_paid_content) yang
   melayani isi lengkap sesudah JWT valid + pesanan terverifikasi
   paket yang sesuai, atau blueprint gratis katalog tampil.
   Sumber kebenaran isi lengkap: CMS privat
   ide_bisnis_cms_documents (+ salinan server bundled-content.ts
   di Edge Function untuk blueprint bawaan). Jangan tempel isi
   berbayar ke file ini lagi. */

import type { FullChapter } from "./snack-box-content";

export const KELONTONG_CHAPTERS: FullChapter[] = [
  {
    "title": "Pasar Sekitar & Kebutuhan Harian",
    "subtitle": "Warga sekitar, jam belanja, dan celah dari minimarket",
    "summary": "Toko kelontong menjual kedekatan: kebutuhan harian yang dicari warga tanpa mau jauh-jauh ke minimarket. Bab ini memetakan warga dan jam belanja di sekitar lokasi, barang yang paling sering dicari, serta celah layanan seperti antar sekitar, gas, dan galon.",
    "sections": [
      {
        "heading": "Yang kamu jual itu kedekatan, bukan sekadar barang",
        "paragraphs": [
          "Barang di tokomu sama dengan barang di minimarket. Yang beda: jarak, jam buka, kenal orangnya, bisa antar, dan bisa dicatat dulu untuk tetangga yang kamu kenal. Dua jaringan minimarket terbesar saja punya gabungan sekitar 43 ribu gerai di Indonesia (data 2024), jadi melawan mereka di harga dan kelengkapan rak biasanya kalah. Menangmu di kebutuhan mendadak warga sekitar."
        ],
        "bullets": [
          "Kebutuhan mendadak: gas habis malam hari, telur kurang saat masak, sabun habis pagi hari.",
          "Belanja kecil tapi sering: warga lebih suka jalan kaki 3 menit daripada naik motor untuk barang Rp20 ribu.",
          "Layanan yang minimarket tidak beri: antar ke rumah sekitar, titipan, dan catatan piutang terbatas untuk tetangga dikenal (aturannya di Bab 6)."
        ]
      },
      {
        "heading": "Petakan siapa yang tinggal dan lewat di sekitarmu",
        "bullets": [
          "Rumah tangga: kebutuhan dapur dan mandi harian, belanja pagi dan sore.",
          "Kos dan kontrakan: mie, telur, kopi sachet, sabun sachet, galon — belanja malam lebih sering.",
          "Usaha kecil sekitar (warung makan, laundry, bengkel): belanja bahan dalam jumlah lebih besar dan berulang.",
          "Jalur lewat: jalan ke sekolah, masjid, pasar, atau halte membuat orang mampir sekalian.",
          "Catat perkiraan jumlah rumah/kos dalam radius jalan kaki ±500 meter. Angka ini perkiraanmu sendiri untuk menakar ukuran toko, bukan janji jumlah pembeli."
        ]
      },
      {
        "heading": "Catat jam belanja dan barang yang dicari mendadak",
        "paragraphs": [
          "Selama beberapa hari, amati warung/toko yang sudah ada dan tanya warga langsung: barang apa yang paling sering dicari saat mendadak, dan jam berapa mereka belanja. Jawaban warga lebih berguna daripada menebak isi rak dari daftar barang umum."
        ],
        "bullets": [
          "Pagi: bahan sarapan dan bekal — telur, roti, susu, kopi.",
          "Siang–sore: bahan masak dan kebutuhan rumah yang habis.",
          "Malam: gas, galon, mie, jajanan, rokok, obat warung sederhana.",
          "Tulis 20 barang yang paling sering disebut warga. Daftar ini jadi calon barang andalan di Bab 2."
        ]
      },
      {
        "heading": "Daftar pesaing apa adanya, termasuk minimarket",
        "bullets": [
          "Untuk tiap pesaing catat: jarak dari lokasimu, jam buka, barang andalannya, dan keluhan warga tentang mereka (antre, jauh, tidak bisa antar, harga barang tertentu mahal).",
          "Cek harga 10 barang yang harganya dihafal warga (beras, minyak, gula, telur, mie, gas, galon) di pesaing terdekat. Harga ini patokan daerahmu.",
          "Jangan menyimpulkan lokasi bagus hanya karena ramai. Ramai lewat belum tentu berhenti belanja; yang menentukan adalah warga yang tinggal dan kebutuhan berulangnya."
        ],
        "note": "Tanda lanjut yang sehat: ada kebutuhan mendadak yang jelas dan belum terlayani dekat situ — misalnya tidak ada yang antar gas/galon malam hari. Kalau semua sudah terlayani rapat, pertimbangkan lokasi lain sebelum modal keluar."
      },
      {
        "heading": "Tentukan celah layananmu sejak awal",
        "bullets": [
          "Antar sekitar dengan minimal belanja tertentu (diatur di Bab 7).",
          "Gas dan galon sebagai penarik pembeli, walau sisa per tabung/galonnya tipis.",
          "Jam buka mengikuti jam belanja warga hasil pengamatanmu, bukan meniru jam minimarket.",
          "Order lewat WhatsApp untuk warga sekitar, memakai dokumen Script WhatsApp Promo, Antar Sekitar & Piutang yang dirujuk bab ini."
        ]
      }
    ],
    "documents": [
      "script-wa-kelontong"
    ],
    "checklist": [
      "Petakan rumah, kos, dan usaha kecil di sekitar lokasi toko",
      "Daftar pesaing warung dan minimarket beserta jam bukanya",
      "Tanya warga barang apa yang paling sering mereka cari mendadak",
      "Catat jam ramai belanja warga pagi, sore, dan malam",
      "Tulis celah layanan yang akan kamu ambil (antar, gas/galon, jam buka)"
    ]
  },
  {
    "title": "Susunan Barang & Rak",
    "subtitle": "Kategori cepat berputar, barang pancingan, dan layout toko",
    "summary": "Rak yang penuh belum tentu menghasilkan: yang penting barang cepat berputar mudah ditemukan dan barang lambat tidak mengunci modal. Bab ini menyusun kategori awal, barang pancingan yang menarik orang masuk, dan layout rak serta etalase untuk toko kecil.",
    "sections": [
      {
        "heading": "Mulai dari kategori, bukan dari daftar barang panjang",
        "paragraphs": [
          "Modal toko habis di stok. Kalau semua barang dibeli sedikit-sedikit, rak terlihat penuh tapi barang andalan cepat habis dan barang lambat menumpuk. Susun dulu kategorinya, lalu isi tiap kategori dengan barang andalan hasil survei Bab 1."
        ],
        "bullets": [
          "Sembako pokok: beras, minyak, gula, telur, tepung.",
          "Dapur cepat: mie instan, kecap, saus, bumbu sachet, kopi dan teh sachet.",
          "Minuman: air mineral, teh kemasan, minuman dingin di kulkas, susu.",
          "Jajanan: keripik, biskuit, permen, jajanan anak.",
          "Rumah tangga: sabun, sampo sachet, deterjen, pasta gigi, tisu.",
          "Penarik pembeli: gas, galon, dan rokok bila kamu menjualnya — omzetnya besar, sisa per barangnya tipis (Bab 3)."
        ]
      },
      {
        "heading": "Barang pancingan dan barang penyumbang sisa itu beda",
        "bullets": [
          "Barang pancingan (beras, minyak, gula, telur, gas): harganya dihafal warga dan menarik orang masuk. Sisanya tipis, jadi stoknya harus selalu ada tapi harganya jangan sampai terlihat mahal.",
          "Barang penyumbang sisa (minuman dingin, jajanan, bumbu sachet, sabun): sisanya lebih tebal dan biasanya ikut terbeli bersama barang pancingan.",
          "Tandai di daftar barangmu mana yang pancingan dan mana yang penyumbang sisa. Keputusan harga dan kulakan dua kelompok ini beda (Bab 3 dan Bab 4)."
        ]
      },
      {
        "heading": "Layout rak untuk toko kecil",
        "bullets": [
          "Barang harian di jalur yang mudah dijangkau dan terlihat dari pintu; barang berat (beras, minyak jeriken, galon) di bawah atau dekat pintu supaya tidak menghalangi jalan.",
          "Kelompokkan per kebutuhan, bukan per merek: semua sabun berdekatan, semua bumbu berdekatan. Pembeli menemukan barang tanpa bertanya.",
          "Etalase/kasir untuk barang kecil bernilai dan rokok; kulkas minuman dekat kasir supaya minuman dingin terlihat saat membayar.",
          "Sisakan ruang gerak dan ruang barang masuk. Toko yang sesak membuat stok lama tertimbun dan kedaluwarsa tidak ketahuan."
        ]
      },
      {
        "heading": "Label harga dan wajah rak",
        "paragraphs": [
          "Harga yang terbaca membuat pembeli berani mengambil barang dan petugas tidak salah menyebut harga. Aturan lengkapnya ada di dokumen Standar Display, Label Harga & FIFO Rak yang dirujuk bab ini."
        ],
        "bullets": [
          "Setiap barang punya label harga yang sama dengan harga di kasir/aplikasi Retail. Label lama dicabut hari itu juga saat harga berubah.",
          "Wajah kemasan menghadap depan; kemasan rusak tidak dipajang sebagai barang utama.",
          "Rak kosong sebagian lebih jujur daripada rak penuh barang lambat. Kekosongan barang andalan yang tercatat adalah data untuk kulakan berikutnya."
        ]
      },
      {
        "heading": "Jangan penuhi rak di hari pertama",
        "bullets": [
          "Isi awal cukup untuk barang andalan tiap kategori. Kategori baru ditambah dari data penjualan (Bab 8 dan Bab 9), bukan karena supplier menawarkan.",
          "Barang titipan tetangga boleh diterima bila aturannya jelas: harga, bagi hasil, dan siapa menanggung barang rusak/kedaluwarsa — tulis sebelum barang masuk rak.",
          "Catat barang yang ditanyakan pembeli tapi belum kamu jual. Itu daftar calon kategori berikutnya yang berbasis permintaan nyata."
        ]
      }
    ],
    "documents": [
      "standar-display-label-harga"
    ],
    "checklist": [
      "Tentukan kategori awal dan barang andalan tiap kategori",
      "Susun layout rak: barang harian di jalur yang mudah dijangkau",
      "Tandai barang pancingan dan barang margin tinggi",
      "Pasang label harga semua barang andalan, sama dengan harga kasir",
      "Catat barang yang ditanyakan pembeli tapi belum dijual"
    ]
  },
  {
    "title": "Modal Stok & Harga Jual",
    "subtitle": "Belanja stok bertahap dan margin berbeda per kategori",
    "summary": "Modal toko kelontong habis di stok, jadi belanja awal harus bertahap mengikuti perputaran, bukan memenuhi rak. Bab ini membagi modal per kategori, menetapkan margin berbeda untuk sembako dan barang lain, serta harga yang tetap bersaing tanpa perang harga.",
    "sections": [],
    "documents": [
      "kartu-stok-opname-kelontong",
      "rekap-kas-selisih-toko"
    ],
    "checklist": [],
    "checklistCount": 5
  },
  {
    "title": "Supplier, Tempo & Kulakan",
    "subtitle": "Grosir, distributor, jadwal kulakan, dan cek harga berkala",
    "summary": "Selisih harga kulakan menentukan untung toko yang marginnya tipis. Bab ini membandingkan grosir dan distributor, mengatur jadwal kulakan supaya ongkos transport tidak memakan selisih, memanfaatkan tempo pembayaran dengan hati-hati, dan mengecek harga secara berkala.",
    "sections": [],
    "documents": [
      "sop-terima-barang-supplier",
      "formulir-retur-supplier"
    ],
    "checklist": [],
    "checklistCount": 4
  },
  {
    "title": "Penerimaan & Stok Minimum",
    "subtitle": "Cek nota, FIFO barang kedaluwarsa, dan stok pengaman",
    "summary": "Kebocoran toko sering mulai dari barang masuk yang tidak dicek dan stok kedaluwarsa yang menumpuk di belakang rak. Bab ini menyusun cara menerima barang dari supplier, rotasi first-in-first-out, dan stok minimum barang andalan supaya rak tidak kosong di jam ramai.",
    "sections": [],
    "documents": [
      "sop-terima-barang-supplier",
      "standar-display-label-harga",
      "kartu-stok-opname-kelontong",
      "formulir-retur-supplier"
    ],
    "checklist": [],
    "checklistCount": 5
  },
  {
    "title": "Kasir, Piutang & Kebocoran",
    "subtitle": "Pencatatan kas, utang tetangga, retur, dan selisih stok",
    "summary": "Toko kelontong bocor lewat piutang yang tidak tercatat, kembalian yang keliru, dan stok yang hilang tanpa ketahuan. Bab ini mengatur kasir dan rekap kas di aplikasi Retail, batas dan catatan piutang tetangga, penanganan retur, serta stok opname berkala.",
    "sections": [],
    "documents": [
      "sop-buka-tutup-toko",
      "buku-piutang-pelanggan",
      "rekap-kas-selisih-toko",
      "script-wa-kelontong",
      "kartu-stok-opname-kelontong"
    ],
    "checklist": [],
    "checklistCount": 5
  },
  {
    "title": "Layanan Antar & Pelanggan Tetangga",
    "subtitle": "Order WhatsApp, titipan, jam buka, gas dan galon",
    "summary": "Kedekatan adalah keunggulan toko kelontong atas minimarket: antar ke rumah sekitar, menerima titipan, dan buka di jam warga butuh. Bab ini mengatur layanan antar dan order WhatsApp tanpa mengganggu kasir, serta peran gas dan galon sebagai penarik pelanggan.",
    "sections": [],
    "documents": [
      "script-wa-kelontong",
      "sop-buka-tutup-toko"
    ],
    "checklist": [],
    "checklistCount": 4
  },
  {
    "title": "Laporan Perputaran, KPI & SDM",
    "subtitle": "Barang laris, stok mati, kas mingguan, dan mengelola penjaga toko",
    "summary": "Data penjualan menunjukkan barang mana yang benar-benar berputar dan mana yang hanya memenuhi rak. Bab ini membaca laporan aplikasi Retail tiap minggu — barang terlaris, stok mati, margin per kategori, dan piutang berjalan — lalu mengubahnya jadi keputusan kulakan berikutnya. Di bab yang sama dibahas manajemen SDM toko: kapan memakai penjaga toko/kasir shift, pembagian tugas dan batas piutang yang boleh ia berikan, upah dan bonus ketepatan kas-stok, pelatihan kasir dan FIFO, sampai serah terima kas, piutang, dan stok bila penjaga berhenti. Alat kerjanya dokumen Rekap Kas & Selisih Harian Toko dan tiga dokumen SDM yang dirujuk bab ini.",
    "sections": [],
    "documents": [
      "rekap-kas-selisih-toko",
      "uraian-tugas-kelontong",
      "jadwal-upah-kelontong",
      "pelatihan-penilaian-serah-terima-kelontong"
    ],
    "checklist": [],
    "checklistCount": 4
  },
  {
    "title": "Target 90 Hari & Putaran Modal",
    "subtitle": "Milestone omzet, tambah kategori, dan batas stok mati",
    "summary": "Tiga bulan pertama dipakai membuktikan putaran modal: stok berubah jadi kas cukup cepat untuk kulakan berikutnya tanpa utang menumpuk. Bab penutup ini menyusun target omzet bertahap, syarat menambah kategori barang, dan batas stok mati yang memicu evaluasi.",
    "sections": [],
    "documents": [
      "kartu-stok-opname-kelontong",
      "rekap-kas-selisih-toko"
    ],
    "checklist": [],
    "checklistCount": 4
  }
];
