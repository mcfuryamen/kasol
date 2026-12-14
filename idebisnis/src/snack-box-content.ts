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

export interface ChapterSection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
  note?: string;
}

export interface FullChapter {
  title: string;
  subtitle: string;
  summary: string;
  sections: ChapterSection[];
  /* Id dokumen Template SOP yang dirujuk bab ini. */
  documents: string[];
  /* Checklist hanya terisi Bab 1-2 preview / isi lengkap dari
     server; bab terkunci checklist-nya kosong dan jumlahnya ada
     di checklistCount. */
  checklist: string[];
  checklistCount?: number;
}

export const SNACK_BOX_CHAPTERS: FullChapter[] = [
  {
    "title": "Riset & Peluang",
    "subtitle": "Pasar lokal, pesaing, dan kenapa ide ini relevan sekarang",
    "summary": "Snack box menang bukan karena kuenya paling enak, tapi karena pesanan datang per paket dengan jumlah yang sudah pasti. Bab ini membantumu membuktikan ada pembeli nyata di sekitarmu sebelum mengeluarkan modal sepeser pun.",
    "sections": [
      {
        "heading": "Yang sebenarnya kamu jual",
        "paragraphs": [
          "Panitia rapat, pengajian, dan acara kantor tidak membeli kue — mereka membeli kepastian: jumlah pas, datang tepat waktu, rasa konsisten, dan tidak merepotkan. Satu pesanan 50 box yang beres lebih berharga daripada 50 pembeli satuan yang datang tidak menentu.",
          "Karena produksi mengikuti pesanan, sisa stok hampir nol. Risiko utamamu bukan kue tidak laku, melainkan pesanan batal mendadak dan harga bahan yang naik — dua hal yang diatur lewat DP dan hitungan HPP di bab berikutnya."
        ]
      },
      {
        "heading": "Petakan pembeli dalam radius 3–5 km",
        "paragraphs": [
          "Mulai dari yang paling dekat dengan rumah. Ongkir dan waktu antar adalah musuh margin snack box, jadi pasar pertamamu adalah lingkungan sendiri."
        ],
        "bullets": [
          "Kantor & instansi — rapat rutin, pelatihan, kunjungan tamu. Pesanan berulang, bayar kadang tempo: tanyakan cara bayarnya sejak awal.",
          "Sekolah & kampus — rapat guru, ujian, kegiatan OSIS/UKM, wisuda. Musiman tapi jumlahnya besar.",
          "Masjid, gereja, dan majelis — pengajian rutin, buka bersama, acara bakti sosial. Sering pesan tiap minggu di hari yang sama.",
          "RT/RW & arisan — pertemuan warga, posyandu, hajatan kecil. Jumlah kecil, tapi pintu masuk reputasi di lingkungan.",
          "Klinik, bengkel, toko besar — acara internal dan jamuan tamu yang sering luput dari pesaing."
        ]
      },
      {
        "heading": "Audit 5 pesaing terdekat",
        "paragraphs": [
          "Cari penjual snack box di sekitarmu lewat Google Maps, Instagram, dan tanya tetangga. Catat untuk tiap pesaing:"
        ],
        "bullets": [
          "Isi paket dan harga per box di tiap tingkat paketnya",
          "Minimal order, apakah ada ongkir, dan radius antarnya",
          "Berapa hari sebelumnya pesanan harus masuk",
          "Kelebihan yang sering disebut pembeli (rasa, ketepatan, kemasan)",
          "Keluhan yang pernah muncul — di situlah celahmu"
        ],
        "note": "Celah yang paling sering kosong: pesanan kecil (20–30 box) yang ditolak penjual besar, antar pagi-pagi sekali, dan paket yang isinya bisa dipilih. Satu celah yang jelas lebih baik daripada meniru semua pesaing."
      },
      {
        "heading": "Validasi sebelum belanja alat",
        "bullets": [
          "Tanya 10 calon pembeli: acara apa yang paling sering mereka adakan, berapa box biasanya, budget per box, dan apa yang membuat mereka kapok dengan penjual sebelumnya.",
          "Buat 10 box tester dari dapur yang ada, bagi ke 3–4 calon pembeli paling potensial, lalu minta pendapat jujur soal rasa, porsi, dan harga.",
          "Catat siapa yang bertanya harga dan jadwal — itu sinyal beli yang lebih kuat daripada sekadar bilang enak."
        ],
        "note": "Tanda lanjut yang sehat: ada minimal 2–3 calon pembeli yang menyebut acara konkret berikutnya, atau satu pesanan uji berbayar. Kalau semua jawaban masih 'nanti ya', perbaiki paket/harga dulu sebelum beli alat."
      }
    ],
    "documents": [
      "script-wa-snack-box"
    ],
    "checklist": [
      "Daftar 5 pesaing terdekat beserta isi paket & harganya",
      "Petakan 10 calon pembeli dalam radius 5 km",
      "Tanya 10 calon pelanggan soal acara, jumlah, & budget",
      "Bagikan tester dan catat tanggapan + sinyal belinya"
    ]
  },
  {
    "title": "Model Bisnis",
    "subtitle": "Siapa pembelinya, dari mana uang masuknya",
    "summary": "Modelnya sederhana: tiga tingkat paket, minimal order yang masuk akal, DP sebelum produksi, dan pelanggan acara rutin yang pesan berulang. Bab ini menyusun paket dan aturan mainnya.",
    "sections": [
      {
        "heading": "Tiga tingkat paket (contoh awal)",
        "paragraphs": [
          "Tiga pilihan cukup. Terlalu banyak varian membuat belanja bahan dan produksi berantakan. Contoh susunan yang seimbang rasa dan biayanya:"
        ],
        "bullets": [
          "Paket Hemat (contoh Rp10–13 ribu/box): 1 kue asin (pastel/risoles), 1 kue manis, air mineral cup.",
          "Paket Standar (contoh Rp15–18 ribu/box): kue asin, kue manis, puding cup/agar, air mineral cup. Ini paket andalan yang didorong ke pembeli.",
          "Paket Premium (contoh Rp20–25 ribu/box): 2 kue asin/manis pilihan, buah potong atau puding, air mineral botol, kemasan lebih rapi."
        ],
        "note": "Kisaran di atas contoh patokan pasar, bukan harga final. Harga jualmu ditentukan HPP di Bab 3 — kalau HPP tidak masuk, ubah isi paketnya, jangan memaksa harga pesaing."
      },
      {
        "heading": "Aturan order yang melindungi margin",
        "bullets": [
          "Minimal order contoh 20 box per paket — di bawah itu biaya produksi per box membengkak. Pesanan kecil boleh diterima dengan harga satuan berbeda.",
          "DP 50% saat pesanan dikunci, pelunasan saat pengantaran. Tanpa DP, pesanan belum masuk jadwal produksi.",
          "Perubahan jumlah/isi terakhir H-1 sebelum jam yang kamu tentukan; sesudah itu jumlah terkunci.",
          "Ongkir: gratis dalam radius dekat dengan minimal order tertentu, selebihnya tarif tetap per jarak — tulis di katalog supaya tidak nego satu-satu.",
          "Pembatalan setelah bahan dibeli: DP menutup biaya bahan yang sudah keluar. Sampaikan di awal dengan bahasa sopan."
        ]
      },
      {
        "heading": "Dari mana uang tambahannya",
        "bullets": [
          "Add-on per box: buah, susu kotak, kopi/teh botol, kue tambahan — margin add-on biasanya lebih tebal dari paket dasar.",
          "Pelanggan rutin: pengajian mingguan dan rapat bulanan adalah penghasilan yang bisa diramalkan. Jaga mereka lebih dulu daripada berburu pelanggan baru.",
          "Musim ramai: Ramadan, musim wisuda, akhir tahun anggaran kantor. Siapkan kapasitas dan stok kemasan sebelum musimnya datang."
        ]
      },
      {
        "heading": "Kapan ide ini tidak cocok",
        "paragraphs": [
          "Snack box menuntut produksi pagi-pagi dan ketepatan jam antar. Kalau kamu tidak bisa bangun lebih awal saat ada pesanan, tidak punya ruang dapur yang cukup bersih untuk produksi massal, atau tidak ada yang membantu saat pesanan di atas 100 box, tunda dulu atau mulai dari minimal order yang lebih kecil. Lebih baik menolak pesanan daripada mengantar terlambat — reputasi adalah modal utama bisnis ini."
        ]
      }
    ],
    "documents": [
      "sop-terima-pesanan-dp"
    ],
    "checklist": [
      "Susun 3 tingkat paket beserta isi contohnya",
      "Tetapkan minimal order, DP, dan aturan ongkir",
      "Tulis alasan pelanggan akan beli berulang",
      "Putuskan lanjut / tunda berdasarkan riset Bab 1"
    ]
  },
  {
    "title": "Modal & Peralatan",
    "subtitle": "Rincian belanja awal, mana yang wajib mana yang nanti",
    "summary": "Modal awal snack box rumahan berkisar Rp1,5–4 juta karena dapur rumah yang sudah ada adalah aset utamanya. Bab ini merinci belanjanya dan menghitung HPP supaya harga jualmu berdiri di atas angka, bukan tebakan.",
    "sections": [],
    "documents": [
      "daftar-belanja-per-pesanan",
      "kartu-stok-snack-box"
    ],
    "checklist": [],
    "checklistCount": 4
  },
  {
    "title": "Bahan & Supplier",
    "subtitle": "Sumber bahan, harga patokan, cara nego",
    "summary": "Bahan snack box itu murah dan mudah didapat — yang membedakan untung dan bocor adalah konsistensi takaran, stok yang tidak kedaluwarsa, dan supplier cadangan saat harga naik atau stok kosong.",
    "sections": [],
    "documents": [
      "daftar-belanja-per-pesanan",
      "kartu-stok-snack-box"
    ],
    "checklist": [],
    "checklistCount": 4
  },
  {
    "title": "SOP Produksi / Layanan",
    "subtitle": "Urutan kerja menghasilkan produk yang konsisten",
    "summary": "Pembeli acara menilai dari konsistensi: box ke-1 dan box ke-100 harus sama. SOP ini menjaga rasa, porsi, dan waktu antar tetap sama siapa pun yang membantu produksi.",
    "sections": [],
    "documents": [
      "sop-produksi-batch-snack-box",
      "sop-keamanan-pangan-dapur"
    ],
    "checklist": [],
    "checklistCount": 4
  },
  {
    "title": "SOP Operasional Harian",
    "subtitle": "Jadwal harian, stok, dan pencatatan sederhana",
    "summary": "Operasional snack box berputar pada satu alur: chat masuk, pesanan terkunci, produksi, antar, catat. Bab ini membuat alur itu rapi supaya tidak ada pesanan tertukar atau pembayaran terlupa.",
    "sections": [],
    "documents": [
      "formulir-pesanan-snack-box",
      "sop-pengemasan-pengantaran",
      "catatan-komplain-snack-box"
    ],
    "checklist": [],
    "checklistCount": 4
  },
  {
    "title": "Marketing & Order Pertama",
    "subtitle": "Script WA, cara dapat 10 pelanggan pertama",
    "summary": "Pelanggan snack box tidak datang dari iklan besar, tapi dari katalog yang jelas, tester yang tepat sasaran, dan tindak lanjut yang sopan. Bab ini berisi script dan jalur 10 pelanggan pertamamu.",
    "sections": [],
    "documents": [
      "script-wa-snack-box"
    ],
    "checklist": [],
    "checklistCount": 4
  },
  {
    "title": "Sistem Manajemen & SDM",
    "subtitle": "Keuangan, stok, pelanggan, KPI mingguan, dan mengelola helper",
    "summary": "Usaha rumahan bocor bukan karena tidak laku, tapi karena uang usaha dan uang dapur tercampur — dan berantakan bukan karena resepnya, tapi karena orangnya tidak diatur. Bab ini memasang sistem sederhana: pisah uang, catat di kaki5, review angka tiap minggu, lalu manajemen SDM skala dapur rumahan: kapan mulai memakai helper, pembagian tugasnya, upahnya, pelatihannya, sampai serah terima bila helper berhenti. Tiga dokumen SDM yang dirujuk bab ini — Uraian Tugas & Pembagian Peran, Jadwal Kerja, Upah & Bonus, dan Checklist Pelatihan, Penilaian & Serah Terima Snack Box Rumahan — adalah alat kerjanya.",
    "sections": [],
    "documents": [
      "uraian-tugas-snack-box",
      "jadwal-upah-snack-box",
      "pelatihan-penilaian-serah-terima-snack-box"
    ],
    "checklist": [],
    "checklistCount": 5
  },
  {
    "title": "Target 30/60/90 Hari",
    "subtitle": "Milestone dan risiko yang harus diantisipasi",
    "summary": "Tiga bulan pertama adalah masa membuktikan pasar dan merapikan sistem, bukan masa mengejar semua pesanan. Bab ini memberi milestone bertahap dan pasangan risiko–pencegahannya.",
    "sections": [],
    "documents": [
      "catatan-komplain-snack-box"
    ],
    "checklist": [],
    "checklistCount": 4
  },
  {
    "title": "Checklist 30 Hari & Format Dasar",
    "subtitle": "Eksekusi sebulan pertama + format dasar siap salin",
    "summary": "Rangkuman eksekusi sebulan pertama minggu demi minggu, plus format dasar yang tinggal kamu salin: form pesanan, tabel HPP, daftar supplier, dan rekap mingguan.",
    "sections": [],
    "documents": [
      "formulir-pesanan-snack-box",
      "daftar-belanja-per-pesanan",
      "script-wa-snack-box"
    ],
    "checklist": [],
    "checklistCount": 4
  }
];
