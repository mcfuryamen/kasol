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

export const DIMSUM_CHAPTERS: FullChapter[] = [
  {
    "title": "Pasar Dua Jalur",
    "subtitle": "Pembeli kukus siap makan dan reseller frozen itu beda kebutuhan",
    "summary": "Dimsum frozen hidup dari dua jalur sekaligus: pembeli yang mau langsung makan dan reseller yang butuh stok tahan simpan. Bab ini memetakan keduanya di sekitarmu — siapa yang beli per porsi, siapa yang sanggup ambil per pack secara rutin, dan harga pesaing di tiap jalur sebelum kamu produksi batch pertama.",
    "sections": [
      {
        "heading": "Satu adonan, dua pembeli yang beda",
        "paragraphs": [
          "Jalur kukus menjual makanan siap makan: pembeli lapar, pesan per porsi, makan hari itu juga. Jalur frozen menjual stok: reseller dan pembeli rumahan butuh pack yang bisa disimpan di freezer lalu dikukus kapan perlu.",
          "Cara menilai harganya juga beda. Pembeli kukus membandingkan porsimu dengan jajanan siap makan di sekitarnya. Reseller membandingkan harga pack-mu dengan produsen frozen lain, lalu menghitung sisa untuk dirinya. Kalau dua jalur ini dipaksa satu harga, biasanya salah satu bocor: porsi kukus kemurahan, atau pack reseller kemahalan sampai tidak ada yang mau ambil. Karena itu harga, kemasan, dan cara menawarkan dua jalur ini dipisah sejak awal — dibahas di Bab 2 dan Bab 7."
        ],
        "bullets": [
          "Kukus: sisa per porsi lebih tebal, tapi penjualan berhenti saat kamu berhenti mengukus hari itu.",
          "Frozen/reseller: sisa per pack lebih tipis, tapi satu order bisa mengambil banyak pack sekaligus dan produksi bisa dijadwalkan per batch.",
          "Kombinasi keduanya yang membuat usaha ini menarik: kukus untuk uang harian dan tester rasa, frozen untuk volume."
        ]
      },
      {
        "heading": "Petakan pembeli kukus di sekitarmu",
        "paragraphs": [
          "Mulai dari radius dekat rumah, karena dimsum kukus paling enak dimakan hangat dan ongkir jauh memakan sisa per porsi. Kelilingi lingkunganmu dan catat titik orang lapar berkumpul:"
        ],
        "bullets": [
          "Kos, kontrakan, dan perumahan — pembeli sore–malam yang pesan lewat WhatsApp.",
          "Kantor, sekolah, dan kampus — jam istirahat dan pesanan rombongan.",
          "Pengajian, arisan, dan acara RT — pesanan jumlah sedang yang berulang di hari yang sama.",
          "Warung kopi dan kedai minuman — dimsum kukus jadi pendamping tanpa dapur besar.",
          "Catat jam ramainya: pembeli kukus datang di jam lapar, bukan sepanjang hari. Jadwal kukusmu mengikuti jam itu (Bab 8)."
        ]
      },
      {
        "heading": "Petakan calon reseller yang sanggup rutin",
        "bullets": [
          "Toko frozen food dan agen nugget/es krim — sudah punya freezer dan pembeli frozen, tinggal menambah varian.",
          "Kantin sekolah, kampus, dan kantor — butuh stok yang tinggal kukus saat jam istirahat.",
          "Penjual online dan grup WhatsApp perumahan — biasanya mulai dari pack sedikit untuk dijual lagi ke tetangga.",
          "Untuk tiap calon catat: punya freezer atau tidak, dimsum apa yang sekarang dijual, harga pack-nya, berapa pack kira-kira habis seminggu, dan siapa yang memutuskan belanja.",
          "Bedakan reseller coba-coba dan reseller rutin. Yang rutin menyebut jumlah pack dan jadwal ambil yang konkret; yang coba-coba hanya bertanya harga lalu hilang. Kejar yang pertama, layani yang kedua tanpa mengunci stokmu."
        ]
      },
      {
        "heading": "Catat harga pesaing, lalu uji dengan tester",
        "paragraphs": [
          "Sebelum produksi batch pertama, buat satu tabel sederhana: pesaing kukus (harga per porsi, isi berapa pcs, saus apa) dan pesaing frozen (harga per pack, isi berapa pcs, merek/produsennya). Angka di tabelmu sendiri inilah patokan daerahmu — blueprint ini hanya memberi contoh hitungan dari preset kalkulator, bukan harga pasar daerahmu.",
          "Sesudah itu bagi tester kukus ke calon pembeli dan calon reseller, dengan pertanyaan yang berbeda: pembeli kukus ditanya harga porsi yang wajar menurut mereka, calon reseller ditanya harga pack dan minimal order yang sanggup mereka ambil. Catat juga keluhan mereka soal dimsum yang sekarang dijual — kulit keras setelah beku, isi menyusut, saus tidak enak, stok sering kosong. Di situlah celahmu. Cara menawarkan dan menindaklanjuti tester memakai dokumen Script WhatsApp Eceran, Reseller & Komplain yang dirujuk bab ini."
        ],
        "note": "Tanda lanjut yang sehat: ada calon reseller yang menyebut jumlah pack konkret untuk uji jual, dan pembeli kukus yang mau pesan lagi. Kalau semua jawaban masih 'nanti ya', perbaiki rasa, ukuran, atau harga dulu sebelum membeli freezer besar."
      }
    ],
    "documents": [
      "script-wa-dimsum"
    ],
    "checklist": [
      "Daftar pesaing dimsum kukus dan frozen terdekat beserta harganya",
      "Petakan calon reseller: toko frozen, kantin, dan penjual online sekitar",
      "Bagikan tester kukus dan catat siapa yang bertanya harga pack frozen",
      "Pisahkan daftar calon pembeli kukus dan calon reseller, tandai 5 target pertama tiap jalur",
      "Catat harga pesaing per porsi kukus dan per pack frozen dalam satu tabel"
    ]
  },
  {
    "title": "Menu, Kemasan & Harga Dua Jalur",
    "subtitle": "Varian inti, isi pack, harga eceran vs harga reseller",
    "summary": "Menu ramping lebih mudah konsisten: siomay ayam-udang sebagai andalan, hakau dan lumpia kulit tahu sebagai pelengkap. Bab ini menyusun isi pack frozen, saus pendamping, minimal order reseller, dan selisih harga eceran–reseller yang tetap menyisakan margin untukmu.",
    "sections": [
      {
        "heading": "Tiga varian inti, jangan lebih dulu",
        "bullets": [
          "Siomay ayam-udang — andalan utama. Bahan dan adonannya jadi patokan semua hitungan contoh di blueprint ini.",
          "Hakau udang — varian yang udangnya lebih terasa, untuk pembeli yang mau bayar lebih. Harganya memang di atas siomay karena bahannya lebih mahal; hitung HPP-nya sendiri, jangan disamakan.",
          "Lumpia kulit tahu — pelengkap tekstur untuk pembeli yang bosan siomay, dan adonannya bisa berbagi bahan dengan siomay.",
          "Saus pendamping: saus sambal dimsum dan/atau chili oil dalam sachet atau cup kecil. Saus yang enak sering jadi alasan pembeli kembali, jadi takaran dan biayanya ikut distandarkan, bukan asal tuang."
        ],
        "paragraphs": [
          "Tiga varian cukup untuk mulai. Setiap varian tambahan membagi ruang freezer, menambah label, dan menambah risiko stok sepi menumpuk sampai kedaluwarsa. Varian baru ditambah dari data penjualan di Bab 8, bukan karena bosan dengan menu sendiri."
        ]
      },
      {
        "heading": "Isi porsi, isi pack, dan kemasannya",
        "paragraphs": [
          "Contoh susunan yang dipakai di seluruh hitungan blueprint ini: satu porsi kukus isi 5 pcs + saus, dan satu pack frozen isi 10 pcs + saus. Pack isi 10 berarti dua porsi — susunan ini dipilih supaya harga dua jalur gampang dibandingkan. Kamu boleh memakai isi lain (mis. pack isi 20), asal HPP dan harganya dihitung ulang dengan cara yang sama di Bab 3."
        ],
        "bullets": [
          "Pack frozen: plastik vacuum khusus makanan yang tersegel rapat, label berisi varian, isi, berat bersih, tanggal produksi, dan tanggal baik digunakan (format label di Bab 5).",
          "Porsi kukus: wadah tahan panas yang tidak membuat dimsum lembap, saus dipisah supaya kulit tidak basah di perjalanan.",
          "Foto katalog harus sama dengan isi aslinya: jumlah pcs, ukuran, dan saus yang didapat. Foto yang melebih-lebihkan adalah sumber komplain yang paling mudah dicegah."
        ]
      },
      {
        "heading": "Harga dua jalur (contoh turunan preset)",
        "paragraphs": [
          "Contoh ini diturunkan dari preset Kalkulator Untung, bukan harga pasar: porsi kukus Rp22.000 dengan HPP Rp12.500 menyisakan Rp9.500 per porsi. Pack frozen isi 10 HPP contohnya ±Rp23.500 (hitungannya di Bab 3), lalu contoh harganya:"
        ],
        "bullets": [
          "Pack eceran contoh Rp42.000 — sedikit di bawah dua porsi kukus (2 × Rp22.000), sisa ±Rp18.500 per pack (margin kotor 44%).",
          "Pack reseller contoh Rp36.000 — reseller bisa menjualnya lagi sebagai pack eceran di atas harga itu, atau mengukusnya jadi dua porsi. Sisamu ±Rp12.500 per pack (margin kotor 35%), lebih tipis dari jalur kukus. Itu wajar: selisih harga itulah bayaran untuk reseller yang menjualkan stokmu dalam jumlah besar. Margin 40–55% di kartu blueprint terbaca untuk jalur kukus/ecer; jangan memaksa jalur reseller masuk rentang yang sama dengan menaikkan harga pack sampai reseller tidak punya sisa.",
          "Selisih eceran–reseller contoh Rp6.000 per pack. Selisih ini harus cukup membuat reseller semangat, tapi tidak memakan seluruh sisamu. Kalau sisamu habis demi reseller, kamu hanya memindahkan kerja tanpa dibayar."
        ],
        "note": "Kalau harga pesaing di tabel Bab 1 jauh di bawah contoh ini, jangan diam-diam mengecilkan isi atau mengurangi ayam. Pilih dengan sadar: sesuaikan spesifikasi secara jujur (dan tulis isinya apa adanya), atau buktikan lewat tester kenapa produkmu pantas lebih mahal."
      },
      {
        "heading": "Minimal order, ongkir, tempo, dan retur reseller",
        "bullets": [
          "Minimal order contoh: 10 pack isi 10 untuk harga reseller. Di bawah itu pakai harga eceran atau harga tengah — tulis di daftar harga supaya tidak nego satu-satu setiap order.",
          "Ongkir: gratis dalam radius dekat dengan minimal order tertentu, selebihnya tarif tetap per jarak. Pack frozen butuh cooler box dan ice gel, jadi ongkir jauh bukan cuma bensin.",
          "Reseller baru bayar tunai/transfer dulu. Tempo hanya untuk yang sudah terbukti rutin dan bayarnya bersih, dengan jatuh tempo tertulis di dokumen Formulir Pesanan Reseller & Tempo Pembayaran yang dirujuk bab ini.",
          "Retur hanya untuk pack rusak/mencair karena pengiriman atau cacat produksi yang terbukti dari label batch — bukan pack yang tidak laku di toko reseller. Sampaikan sejak order pertama, dengan bahasa sopan."
        ]
      }
    ],
    "documents": [
      "formulir-reseller-dimsum"
    ],
    "checklist": [
      "Kunci 3 varian inti dan isi tiap pack frozen",
      "Tetapkan harga eceran per porsi dan harga reseller per pack",
      "Tulis minimal order dan aturan ongkir untuk reseller",
      "Hitung margin yang diterima reseller per pack dan pastikan masih layak jual"
    ]
  },
  {
    "title": "Modal, Freezer & HPP",
    "subtitle": "Kapasitas simpan menentukan berapa banyak yang bisa kamu produksi",
    "summary": "Freezer adalah pabrik sekaligus gudangmu: kapasitasnya menentukan ukuran batch dan berapa lama stok bisa menunggu pembeli. Bab ini menghitung modal alat, biaya listrik freezer, dan HPP per pcs, per porsi kukus, dan per pack frozen supaya dua jalur harganya sama-sama masuk akal.",
    "sections": [],
    "documents": [
      "kartu-stok-freezer-fifo"
    ],
    "checklist": [],
    "checklistCount": 5
  },
  {
    "title": "Bahan & Konsistensi Adonan",
    "subtitle": "Ayam, udang, dan kulit yang hasilnya sama di tiap batch",
    "summary": "Rasa dimsum runtuh kalau kualitas ayam dan udang berubah-ubah atau takaran adonan mengandalkan perasaan. Bab ini membahas patokan memilih bahan, supplier cadangan, dan standar timbangan adonan serta isian per pcs supaya batch kesepuluh rasanya sama dengan batch pertama.",
    "sections": [],
    "documents": [
      "standar-adonan-qc-dimsum"
    ],
    "checklist": [],
    "checklistCount": 4
  },
  {
    "title": "Produksi Batch & Pembekuan",
    "subtitle": "Dari adonan, kukus, dinginkan, sampai vacuum dan label tanggal",
    "summary": "Produksi dimsum berjalan per batch, bukan per pesanan. Urutannya menentukan keamanan dan tekstur: bentuk, kukus, dinginkan dengan benar, bekukan, vacuum, lalu labeli tanggal produksi. Bab ini menyusun alur batch yang bisa dikerjakan sendiri tanpa stok menumpuk di suhu ruang.",
    "sections": [],
    "documents": [
      "sop-produksi-batch-dimsum",
      "sop-kukus-dinginkan-bekukan",
      "label-batch-kedaluwarsa-dimsum"
    ],
    "checklist": [],
    "checklistCount": 5
  },
  {
    "title": "Stok Frozen & Rantai Dingin",
    "subtitle": "Rotasi FIFO, stok pengaman, dan rencana kalau freezer bermasalah",
    "summary": "Stok frozen hanya bernilai selama rantai dinginnya tidak putus. Bab ini mengatur rotasi first-in-first-out, stok pengaman per varian, cara mengantar tanpa mencairkan isi pack, dan rencana cadangan bila listrik padam atau freezer rusak saat stok sedang penuh.",
    "sections": [],
    "documents": [
      "kartu-stok-freezer-fifo",
      "sop-antar-rantai-dingin-dimsum"
    ],
    "checklist": [],
    "checklistCount": 4
  },
  {
    "title": "Jualan Kukus & Reseller",
    "subtitle": "WhatsApp, marketplace, titip toko frozen, dan script penawaran",
    "summary": "Jalur kukus menangkap pembeli harian, jalur reseller menghabiskan stok dalam jumlah besar. Bab ini berisi cara menawarkan pack ke toko frozen dan kantin, script WhatsApp untuk dua jenis pembeli itu, serta aturan tempo pembayaran yang tidak mengunci modal bahanmu.",
    "sections": [],
    "documents": [
      "formulir-reseller-dimsum",
      "script-wa-dimsum"
    ],
    "checklist": [],
    "checklistCount": 5
  },
  {
    "title": "Operasional, KPI & SDM",
    "subtitle": "Jadwal produksi, stok di kaki5, margin per jalur, dan mengelola helper batch",
    "summary": "Dua jalur penjualan harus dibaca terpisah: margin kukus bisa sehat sementara margin reseller bocor, atau sebaliknya. Bab ini mengatur jadwal produksi mengikuti stok, pencatatan varian dan stok frozen di kaki5, KPI mingguan per jalur termasuk retur dan komplain, serta manajemen SDM produksi batch: kapan memakai helper bentuk/packing, pembagian tugasnya, upah per batch, pelatihan dari standar adonan, sampai serah terima stok freezer bila helper berhenti. Alat kerjanya tiga dokumen SDM yang dirujuk bab ini: Uraian Tugas & Pembagian Peran, Jadwal Kerja, Upah & Bonus, dan Checklist Pelatihan, Penilaian & Serah Terima Dimsum Frozen.",
    "sections": [],
    "documents": [
      "uraian-tugas-dimsum",
      "jadwal-upah-dimsum",
      "pelatihan-penilaian-serah-terima-dimsum"
    ],
    "checklist": [],
    "checklistCount": 5
  },
  {
    "title": "Target 90 Hari & Checklist Jalan",
    "subtitle": "Milestone reseller, risiko rantai dingin, dan keputusan varian",
    "summary": "Tiga bulan pertama dipakai membuktikan jalur mana yang benar-benar menghidupi usaha: kukus harian, reseller, atau kombinasi keduanya. Bab penutup ini menyusun target bertahap, pencegahan risiko utama, dan checklist eksekusi sampai keputusan menambah freezer atau varian diambil dari data.",
    "sections": [],
    "documents": [
      "kartu-stok-freezer-fifo"
    ],
    "checklist": [],
    "checklistCount": 4
  }
];
