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
import type { WsGroup } from "./snack-box-worksheet";
import type { TemplateDocument } from "./blueprint-templates";
import type { CalcPreset } from "./data";

const AYAM_GEPREK_DRAFT_RAW = {
  "slug": "ayam-geprek-rumahan",
  "title": "Ayam Geprek & Ayam Crispy Rumahan",
  "category": "Kuliner",
  "tagline": "Ayam crispy digeprek sambal bawang dadakan, dijual dari dapur rumah untuk warga dan pekerja sekitar.",
  "desc": "Satu dapur, dua jualan: ayam geprek level pedas untuk yang suka sambal, ayam crispy polos untuk anak dan yang tidak pedas. Produksi per batch kecil mengikuti jam makan, jadi ayam tidak lama menunggu di etalase.",
  "modalMin": 2500000,
  "modalMax": 6000000,
  "margin": "30–40%",
  "bep": "±30 porsi/hari",
  "balikModal": "3–6 bulan",
  "tempat": "Dari rumah",
  "waktuMulai": "1–2 minggu",
  "appName": "kaki5",
  "appDesc": "Menu level pedas, modal per porsi, dan pesanan WhatsApp/online kamu catat sendiri di kaki5.",
  "pelanggan": "warga sekitar, pelajar, pekerja, dan penghuni kos dalam radius antar dekat",
  "produkInti": "nasi ayam geprek sambal bawang level 0–5 dan ayam crispy tanpa sambal",
  "kanal": "WhatsApp untuk warga sekitar, aplikasi pesan-antar, dan titip paket nasi ke kantin/warung",
  "risiko": "harga ayam, minyak, dan cabai naik-turun; ayam sisa batch yang tidak habis",
  "alat": [
    "wajan besar / deep fryer rumahan",
    "kompor + peniris minyak",
    "etalase / display warmer kecil",
    "rice cooker besar",
    "timbangan & cobek besar"
  ],
  "bahan": [
    "ayam potong segar",
    "tepung bumbu crispy & marinasi",
    "cabai rawit & bawang putih",
    "beras, minyak goreng, lalapan"
  ],
  "calc": {
    "bahan": 9000,
    "kemasan": 1300,
    "lain": 900,
    "harga": 17000,
    "targetHari": 45,
    "tetapBulan": 900000,
    "modal": 4500000,
    "satuan": "porsi"
  }
};
export const AYAM_GEPREK_DRAFT = AYAM_GEPREK_DRAFT_RAW as typeof AYAM_GEPREK_DRAFT_RAW & {
  calc: CalcPreset;
  tempat: "Dari rumah";
};

export const AYAM_GEPREK_CHAPTERS: FullChapter[] = [
  {
    "title": "Riset & Peluang",
    "subtitle": "Siapa pembelinya, jam makannya, dan pesaing geprek di sekitarmu",
    "summary": "Ayam geprek laku di mana-mana, tapi itu juga berarti pesaingnya di mana-mana. Bab ini membantumu membuktikan ada pembeli nyata di radius dekat rumahmu — dan celah apa yang belum diambil penjual lain — sebelum belanja alat.",
    "sections": [
      {
        "heading": "Yang sebenarnya kamu jual",
        "paragraphs": [
          "Pembeli ayam geprek membeli tiga hal: ayam yang masih renyah, sambal yang digeprek dadakan (bukan sambal stok lama), dan harga yang terasa masuk akal untuk makan siang atau malam. Level pedas yang bisa dipilih membuat satu menu melayani yang tidak pedas sampai yang doyan pedas.",
          "Keunggulan rumahanmu bukan harga termurah, tapi jarak dekat dan sambal segar. Tetangga, anak kos, dan pekerja sekitar lebih memilih yang bisa diantar cepat atau diambil jalan kaki daripada warung jauh yang sedikit lebih murah."
        ]
      },
      {
        "heading": "Petakan pembeli dalam radius 1–3 km",
        "bullets": [
          "Kos dan kontrakan — pembeli malam yang malas masak; porsi nasi + ayam adalah menu andalan mereka.",
          "Sekolah, kampus, dan tempat les — jam istirahat dan pulang sekolah adalah gelombang pembeli yang jamnya bisa diramalkan.",
          "Kantor kecil, bengkel, toko, dan gudang — pesanan rombongan makan siang lewat WhatsApp, sering 5–20 porsi sekaligus.",
          "Warga sekitar rumah — pembeli sore/malam dan pesanan keluarga di akhir pekan.",
          "Kantin dan warung yang tidak jual ayam — calon titip paket nasi (dibahas di bab jualan)."
        ],
        "note": "Catat jam ramai tiap titik: geprek rumahan hidup dari dua gelombang, makan siang dan makan malam. Di luar jam itu dapur dipakai persiapan, bukan menunggu pembeli."
      },
      {
        "heading": "Audit 5 pesaing terdekat",
        "paragraphs": [
          "Beli dan cicipi sendiri minimal 3 pesaing; sisanya catat dari menu dan aplikasi pesan-antar:"
        ],
        "bullets": [
          "Harga paket nasi ayam geprek dan ukuran potongan ayamnya (sayap, paha, dada — besar-kecilnya terasa)",
          "Level pedasnya bagaimana: jumlah cabai, atau sekadar label",
          "Ayam digoreng dadakan atau stok etalase yang sudah lama; sambal digeprek saat pesan atau sudah jadi",
          "Harga di aplikasi online dibanding harga di tempat — selisihnya menunjukkan komisi platform",
          "Keluhan pembeli yang sering muncul: ayam kecil, sambal tidak pedas, nasi sedikit, lama antar"
        ],
        "note": "Celah yang sering kosong: sambal benar-benar digeprek dadakan, level pedas yang jujur, dan antar cepat radius dekat tanpa minimal order besar. Satu celah yang jelas lebih baik daripada perang harga."
      },
      {
        "heading": "Validasi sebelum belanja alat",
        "bullets": [
          "Tanya 10 calon pembeli: biasanya beli geprek di mana, berapa harganya, level pedas apa, dan apa yang membuat mereka kapok.",
          "Masak 10–15 porsi tester dari dapur yang ada untuk tetangga/kos terdekat; minta pendapat soal renyah, sambal, dan ukuran porsi.",
          "Catat siapa yang bertanya 'besok jualan lagi tidak, berapa harganya' — itu sinyal beli, bukan sekadar bilang enak."
        ],
        "note": "Tanda lanjut yang sehat: ada calon pembeli yang menyebut hari/jam konkret akan pesan, atau pesanan uji berbayar. Kalau semua masih 'nanti ya', perbaiki rasa/porsi/harga dulu."
      }
    ],
    "documents": [
      "script-wa-ayam-geprek"
    ],
    "checklist": [
      "Daftar 5 pesaing terdekat beserta harga & ukuran porsinya",
      "Petakan pembeli radius 3 km beserta jam ramainya",
      "Tanya 10 calon pembeli soal harga, level pedas, & keluhannya",
      "Bagikan tester dan catat tanggapan + sinyal belinya"
    ]
  },
  {
    "title": "Menu, Level Pedas & Harga",
    "subtitle": "Menu ramping, level pedas yang jujur, harga yang berdiri di atas HPP",
    "summary": "Menu geprek yang sehat itu ramping: satu ayam crispy yang sama jadi geprek atau polos, level pedas dari jumlah cabai, dan add-on sederhana. Bab ini menyusun menu dan harga contohnya.",
    "sections": [
      {
        "heading": "Menu inti yang ramping (contoh awal)",
        "bullets": [
          "Nasi Ayam Geprek Standar (contoh Rp17 ribu/porsi): nasi, 1 potong ayam crispy digeprek sambal bawang, lalapan. Ini porsi andalan yang dihitung di bab modal.",
          "Nasi Ayam Crispy (contoh Rp16–17 ribu/porsi): ayam yang sama tanpa sambal geprek, untuk anak dan yang tidak pedas; saus sambal sachet terpisah.",
          "Ayam Geprek Tanpa Nasi (contoh Rp12–13 ribu/potong): untuk yang masak nasi sendiri di kos/rumah.",
          "Paket Hemat Sayap (contoh Rp13–14 ribu/porsi): potongan sayap lebih kecil, harga lebih ringan — hitung HPP-nya sendiri, jangan asal murah."
        ],
        "note": "Kisaran di atas contoh patokan pasar warung/rumahan, bukan harga final. Harga jualmu ditentukan HPP di Bab 3 dan harga ayam di daerahmu — kalau HPP tidak masuk, ubah ukuran potongan atau isi paketnya secara terbuka, jangan mengecilkan diam-diam."
      },
      {
        "heading": "Level pedas yang jujur dan terukur",
        "paragraphs": [
          "Level pedas bukan hiasan menu: ia janji rasa dan biaya cabai. Tetapkan dari jumlah cabai rawit per porsi, misalnya Level 0 tanpa cabai, Level 1 = 3 cabai, Level 2 = 5 cabai, Level 3 = 8 cabai, Level 5 = 15 cabai — sesuaikan dengan ukuran dan kepedasan cabai di daerahmu, lalu kunci angkanya."
        ],
        "bullets": [
          "Sambal digeprek dadakan per pesanan; level tinggi tidak dibuat dari sambal stok yang ditambah cabai mentah di atasnya.",
          "Harga cabai bisa melonjak berkali lipat. Level 4–5 boleh dikenai tambah biaya kecil yang tertulis di menu, supaya margin tidak habis oleh cabai.",
          "Tulis peringatan sopan untuk level tertinggi dan sediakan pilihan tidak pedas yang sama enaknya — pembeli yang kepedasan kapok tidak kembali."
        ]
      },
      {
        "heading": "Add-on yang marginnya sehat",
        "bullets": [
          "Tambah nasi, telur dadar/ceplok, tempe/tahu crispy, dan es teh — bahan murah, sering dibeli, tidak menambah kerumitan dapur.",
          "Keju leleh/mozzarella di atas geprek untuk segmen yang mau bayar lebih; uji dulu sebelum stok banyak.",
          "Sambal ekstra dalam cup kecil untuk pembeli yang suka sambal banyak."
        ]
      },
      {
        "heading": "Harga di tempat vs harga online",
        "paragraphs": [
          "Aplikasi pesan-antar memotong komisi dari harga yang kamu pasang di aplikasi — besarnya tergantung platform dan program yang kamu ikuti, cek ketentuannya saat mendaftar. Karena itu harga online umumnya dipasang lebih tinggi dari harga WhatsApp/ambil sendiri supaya sisa per porsinya sama. Contoh: porsi Rp17 ribu yang ingin kamu terima utuh perlu dipasang sekitar Rp21–22 ribu di aplikasi bila komisinya sekitar 20% — hitung dengan komisi nyatamu, jangan meniru angka contoh ini mentah-mentah.",
          "Jangan menaikkan harga WhatsApp mengikuti harga online: pembeli dekat yang pesan langsung adalah pelanggan termurahmu, jaga mereka dengan harga tempat."
        ]
      }
    ],
    "documents": [
      "formulir-pesanan-ayam-geprek",
      "script-wa-ayam-geprek"
    ],
    "checklist": [
      "Kunci menu inti: geprek standar, crispy polos, tanpa nasi",
      "Tetapkan level pedas dari jumlah cabai per porsi",
      "Tentukan add-on dan harga tambahannya",
      "Hitung harga online dari komisi platform yang akan dipakai"
    ]
  },
  {
    "title": "Modal & HPP",
    "subtitle": "Belanja awal dapur rumahan dan hitungan per porsi",
    "summary": "Modal ayam geprek rumahan berkisar Rp2,5–6 juta karena dapur rumah yang sudah ada adalah aset utamanya — gerobak dan etalase besar bisa menyusul. Bab ini merinci belanjanya dan menghitung HPP supaya harga jualmu berdiri di atas angka.",
    "sections": [],
    "documents": [
      "daftar-belanja-ayam-geprek",
      "kartu-stok-ayam-geprek"
    ],
    "checklist": [],
    "checklistCount": 4
  },
  {
    "title": "Bahan Ayam & Marinasi",
    "subtitle": "Memilih potongan, supplier, dan marinasi yang konsisten",
    "summary": "Rasa dan margin ayam geprek ditentukan sebelum ayam masuk minyak: potongan yang tepat, harga beli yang terkendali, dan marinasi yang sama setiap hari. Bab ini mengatur ketiganya.",
    "sections": [],
    "documents": [
      "sop-marinasi-ayam-geprek",
      "daftar-belanja-ayam-geprek"
    ],
    "checklist": [],
    "checklistCount": 4
  },
  {
    "title": "Produksi: Goreng & Sambal",
    "subtitle": "Batch kecil mengikuti jam makan, sambal digeprek dadakan",
    "summary": "Ayam crispy yang menunggu terlalu lama kehilangan renyahnya, dan sambal stok lama kehilangan segarnya. Bab ini mengatur produksi per batch kecil dan urutan geprek supaya porsi ke-1 dan ke-50 sama enaknya.",
    "sections": [],
    "documents": [
      "sop-goreng-sambal-ayam-geprek",
      "sop-keamanan-pangan-ayam-geprek"
    ],
    "checklist": [],
    "checklistCount": 4
  },
  {
    "title": "Stok & Keamanan Pangan",
    "subtitle": "Ayam mentah, suhu simpan, dan minyak goreng yang aman",
    "summary": "Ayam mentah adalah bahan berisiko tinggi: salah simpan, bakteri berkembang; salah pakai minyak, rasa dan kesehatan pembeli yang kena. Bab ini memasang pagar keamanan pangannya dengan bahasa sederhana.",
    "sections": [],
    "documents": [
      "sop-keamanan-pangan-ayam-geprek",
      "kartu-stok-ayam-geprek"
    ],
    "checklist": [],
    "checklistCount": 4
  },
  {
    "title": "Jualan: WhatsApp, Online & Titip",
    "subtitle": "Tiga jalur penjualan dari dapur rumah",
    "summary": "Dapur rumahan tidak punya etalase jalanan, jadi jalur jualannya harus aktif: WhatsApp untuk pembeli dekat, aplikasi pesan-antar untuk jangkauan, dan titip paket ke kantin/warung untuk gelombang yang sudah pasti.",
    "sections": [],
    "documents": [
      "script-wa-ayam-geprek",
      "formulir-pesanan-ayam-geprek"
    ],
    "checklist": [],
    "checklistCount": 4
  },
  {
    "title": "Operasional, KPI & SDM",
    "subtitle": "Kas rapi, angka mingguan, dan mengelola helper dapur",
    "summary": "Usaha geprek rumahan bocor bukan karena tidak laku, tapi karena uang usaha tercampur uang dapur, ayam sisa tidak tercatat, dan semua pekerjaan menumpuk di satu orang. Bab ini memasang sistem sederhananya, termasuk manajemen SDM skala dapur rumahan dengan tiga dokumen SDM yang dirujuk di bawah.",
    "sections": [],
    "documents": [
      "uraian-tugas-ayam-geprek",
      "jadwal-upah-ayam-geprek",
      "pelatihan-penilaian-serah-terima-ayam-geprek",
      "catatan-komplain-ayam-geprek"
    ],
    "checklist": [],
    "checklistCount": 4
  },
  {
    "title": "Target 90 Hari",
    "subtitle": "Milestone 30/60/90 hari dan risiko yang diantisipasi",
    "summary": "Tiga bulan pertama adalah masa membuktikan pasar dan merapikan dapur, bukan mengejar semua pesanan. Bab ini memberi milestone bertahap dan pasangan risiko–pencegahannya.",
    "sections": [],
    "documents": [
      "catatan-komplain-ayam-geprek"
    ],
    "checklist": [],
    "checklistCount": 4
  }
];

export const AYAM_GEPREK_WORKSHEET: Record<number, WsGroup[]> = {
  "0": [
    {
      "checklistIndex": 0,
      "hint": "Harga dan ukuran porsi pesaing jadi pembanding harga menumu di Bab 2.",
      "fields": [
        {
          "key": "geprek_pesaing",
          "label": "5 pesaing terdekat: nama, harga paket, ukuran ayam",
          "type": "textarea",
          "placeholder": "mis.\nGeprek Bu Sari — Rp15rb, paha kecil, sambal stok\nGeprek Kampus — Rp13rb sayap, level cabai jelas",
          "required": true
        },
        {
          "key": "geprek_celah_pasar",
          "label": "Celah pasar yang kamu ambil",
          "type": "textarea",
          "placeholder": "mis. Sambal digeprek dadakan + antar cepat radius 2 km belum ada",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 1,
      "fields": [
        {
          "key": "geprek_peta_pembeli",
          "label": "Pembeli radius 3 km + jam ramainya",
          "type": "textarea",
          "placeholder": "mis.\nKos Melati — ramai 18.00–21.00\nBengkel Jaya — makan siang 12.00, rombongan",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 2,
      "fields": [
        {
          "key": "geprek_budget_pembeli",
          "label": "Harga per porsi yang disebut pembeli",
          "type": "number",
          "placeholder": "17000",
          "unit": "Rp/porsi",
          "required": true
        },
        {
          "key": "geprek_catatan_wawancara",
          "label": "Catatan tanya 10 calon pembeli",
          "type": "textarea",
          "placeholder": "Beli di mana, level pedas, alasan kapok…",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 3,
      "fields": [
        {
          "key": "geprek_hasil_tester",
          "label": "Hasil tester & sinyal beli",
          "type": "textarea",
          "placeholder": "mis. Anak kos Melati: renyah pas, tanya harga untuk pesan tiap malam…",
          "required": true
        }
      ]
    }
  ],
  "1": [
    {
      "checklistIndex": 0,
      "fields": [
        {
          "key": "geprek_menu_standar_harga",
          "label": "Nasi Ayam Geprek Standar — harga",
          "type": "number",
          "placeholder": "17000",
          "unit": "Rp/porsi",
          "required": true
        },
        {
          "key": "geprek_menu_crispy_harga",
          "label": "Nasi Ayam Crispy — harga",
          "type": "number",
          "placeholder": "16000",
          "unit": "Rp/porsi",
          "required": true
        },
        {
          "key": "geprek_menu_tanpa_nasi_harga",
          "label": "Ayam Geprek Tanpa Nasi — harga",
          "type": "number",
          "placeholder": "12000",
          "unit": "Rp/potong",
          "required": true
        },
        {
          "key": "geprek_menu_hemat_harga",
          "label": "Paket Hemat Sayap — harga",
          "type": "number",
          "placeholder": "13000",
          "unit": "Rp/porsi"
        }
      ]
    },
    {
      "checklistIndex": 1,
      "fields": [
        {
          "key": "geprek_level_pedas",
          "label": "Level pedas: jumlah cabai per level",
          "type": "textarea",
          "placeholder": "mis. L0 tanpa cabai, L1 3, L2 5, L3 8, L5 15 cabai rawit",
          "required": true
        },
        {
          "key": "geprek_biaya_level_tinggi",
          "label": "Tambah biaya level tertinggi (bila ada)",
          "type": "number",
          "placeholder": "2000",
          "unit": "Rp/porsi"
        }
      ]
    },
    {
      "checklistIndex": 2,
      "fields": [
        {
          "key": "geprek_addon",
          "label": "Add-on + harga",
          "type": "textarea",
          "placeholder": "mis. Tambah nasi Rp4rb, telur Rp4rb, es teh Rp3rb, sambal ekstra Rp2rb",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 3,
      "fields": [
        {
          "key": "geprek_komisi_online",
          "label": "Komisi platform online yang akan dipakai",
          "type": "number",
          "placeholder": "20",
          "unit": "%",
          "required": true
        },
        {
          "key": "geprek_harga_online",
          "label": "Harga porsi standar di aplikasi online",
          "type": "number",
          "placeholder": "21500",
          "unit": "Rp/porsi",
          "required": true
        }
      ]
    }
  ],
  "2": [],
  "3": [],
  "4": [],
  "5": [],
  "6": [],
  "7": [],
  "8": []
};

export const AYAM_GEPREK_TEMPLATES: TemplateDocument[] = [
  {
    "id": "sop-marinasi-ayam-geprek",
    "category": "SOP produksi",
    "title": "SOP Marinasi & Penepungan Ayam Crispy",
    "purpose": "Memastikan ayam termarinasi merata dengan takaran yang sama setiap hari dan penepungan menghasilkan lapisan renyah yang konsisten.",
    "useWhen": "Dipakai setiap menyiapkan ayam sebelum gelombang goreng, pagi dan sore.",
    "sections": [
      {
        "heading": "Marinasi",
        "items": [
          "Ayam potong ________ kg ditimbang; potongan yang ukurannya jauh dari patokan dipisahkan untuk paket hemat.",
          "Bumbu marinasi per kilo ayam: garam ________, bawang putih ________, bumbu lain ________ — ditakar, bukan kira-kira.",
          "Lumuri merata, masukkan wadah tertutup, simpan di kulkas 0–4°C minimal ________ jam / semalam; jangan marinasi di suhu ruang.",
          "Sisa cairan marinasi yang menyentuh ayam mentah dibuang, tidak dipakai jadi saus kecuali dididihkan."
        ]
      },
      {
        "heading": "Penepungan",
        "items": [
          "Campuran tepung per kilo: tepung ________, bumbu ________, disimpan kering tertutup dan diberi tanggal buka.",
          "Ayam ditiriskan dari marinasi, ditepungi sambil ditekan ringan supaya lapisan menempel dan keritingnya terbentuk.",
          "Tepung sisa penepungan yang sudah kena ayam mentah tidak dipakai ulang untuk batch berikutnya.",
          "Ayam bertepung segera digoreng; jangan dibiarkan menunggu lama sampai tepung lembap."
        ]
      }
    ]
  },
  {
    "id": "sop-goreng-sambal-ayam-geprek",
    "category": "SOP produksi",
    "title": "SOP Goreng Batch & Sambal Geprek Dadakan",
    "purpose": "Mengatur penggorengan per batch mengikuti gelombang pembeli dan penggeprekan sambal per level pedas supaya ayam renyah dan sambal segar di setiap porsi.",
    "useWhen": "Dipakai di setiap gelombang makan siang dan malam.",
    "sections": []
  },
  {
    "id": "sop-keamanan-pangan-ayam-geprek",
    "category": "SOP kebersihan",
    "title": "SOP Keamanan Pangan Ayam & Minyak Goreng",
    "purpose": "Menjaga ayam mentah, makanan matang, dan minyak goreng tetap aman: suhu simpan benar, tidak ada kontaminasi silang, minyak diganti pada batasnya.",
    "useWhen": "Checklist harian sebelum produksi, selama jualan, dan sesudah tutup.",
    "sections": []
  },
  {
    "id": "kartu-stok-ayam-geprek",
    "category": "Kartu stok",
    "title": "Kartu Stok Ayam, Bahan & Kemasan Ayam Geprek",
    "purpose": "Mengendalikan stok ayam segar, cabai, bahan kering, dan kemasan supaya tidak kehabisan di jam ramai dan tidak terbuang karena kedaluwarsa.",
    "useWhen": "Diperbarui setiap belanja dan setiap tutup; dicek fisik seminggu sekali.",
    "sections": []
  },
  {
    "id": "daftar-belanja-ayam-geprek",
    "category": "Dokumen belanja",
    "title": "Daftar Belanja Bahan Ayam Geprek",
    "purpose": "Menerjemahkan target porsi menjadi kebutuhan belanja ayam, cabai, dan bahan lain supaya belanja pas: tidak kurang di jam ramai, tidak berlebih sampai terbuang.",
    "useWhen": "Diisi sebelum belanja ke pasar/supplier, berdasarkan target porsi dan sisa stok.",
    "sections": []
  },
  {
    "id": "formulir-pesanan-ayam-geprek",
    "category": "Formulir",
    "title": "Formulir Pesanan Ayam Geprek (WhatsApp, Online, Titip)",
    "purpose": "Satu format catatan untuk semua jalur pesanan supaya menu, level pedas, jam antar, dan pembayaran tidak tercecer di chat.",
    "useWhen": "Diisi untuk setiap pesanan masuk dan pesanan rombongan/titipan.",
    "sections": []
  },
  {
    "id": "script-wa-ayam-geprek",
    "category": "Script WhatsApp",
    "title": "Script WhatsApp Penawaran, Konfirmasi & Follow-up Ayam Geprek",
    "purpose": "Contoh pesan siap sesuaikan untuk menawarkan ke warga/kos/kantor sekitar, mengonfirmasi pesanan, dan menindaklanjuti pembeli.",
    "useWhen": "Dipakai saat penawaran pertama, konfirmasi pesanan, dan follow-up sesudah tester/pembelian.",
    "sections": []
  },
  {
    "id": "catatan-komplain-ayam-geprek",
    "category": "Dokumen komplain",
    "title": "Catatan Komplain & Pesanan Bermasalah Ayam Geprek",
    "purpose": "Mencatat setiap komplain beserta penyebab dan penyelesaiannya supaya kesalahan yang sama — terutama salah level pedas dan lama antar — tidak terulang.",
    "useWhen": "Diisi setiap ada komplain, pesanan batal, atau titipan tidak habis.",
    "sections": []
  },
  {
    "id": "uraian-tugas-ayam-geprek",
    "category": "Dokumen SDM",
    "title": "Uraian Tugas & Pembagian Peran Ayam Geprek Rumahan",
    "purpose": "Menuliskan siapa memegang apa di dapur geprek rumahan supaya jam ramai tidak bergantung pada ingatan dan tenaga satu orang.",
    "useWhen": "Diisi saat mulai memakai helper dan ditinjau bila pembagian kerja berubah.",
    "sections": []
  },
  {
    "id": "jadwal-upah-ayam-geprek",
    "category": "Dokumen SDM",
    "title": "Jadwal Kerja, Upah & Bonus Ayam Geprek Rumahan",
    "purpose": "Menetapkan jadwal gelombang kerja dan upah helper secara tertulis, dan memastikan upahnya masuk hitungan HPP per porsi.",
    "useWhen": "Diisi sebelum helper mulai bekerja dan dibaca ulang tiap perubahan jadwal/upah.",
    "sections": []
  },
  {
    "id": "pelatihan-penilaian-serah-terima-ayam-geprek",
    "category": "Dokumen SDM",
    "title": "Checklist Pelatihan, Penilaian & Serah Terima Ayam Geprek Rumahan",
    "purpose": "Melatih helper dari SOP tertulis, menilai kerjanya dengan ukuran sederhana, dan memastikan ilmu dapur tidak ikut hilang bila helper berhenti.",
    "useWhen": "Dipakai saat helper baru masuk, penilaian berkala, dan saat helper berhenti.",
    "sections": []
  }
];
