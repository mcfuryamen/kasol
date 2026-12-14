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

export const ES_TEH_JUMBO_CHAPTERS: FullChapter[] = [
  {
    "title": "Riset & Titik Jualan",
    "subtitle": "Lokasi menentukan volume, volume menentukan hasil",
    "summary": "Es teh jumbo adalah usaha volume: sisa per cup kecil, jadi titik jualan yang ramai di jam haus jauh lebih penting daripada gerobak yang bagus. Bab ini membantumu membuktikan ada arus pembeli nyata dan izin lapak yang jelas sebelum membeli alat apa pun.",
    "sections": [
      {
        "heading": "Yang sebenarnya kamu jual",
        "paragraphs": [
          "Pembeli es teh jumbo membeli pelepas haus yang murah, besar, dan cepat — cup 22 oz sekitar 650 ml di kisaran contoh Rp3.000–Rp5.000. Mereka tidak menunggu lama dan tidak bernegosiasi; kalau antrean lambat atau rasa berubah-ubah, mereka pindah ke gerobak sebelah yang jaraknya sering hanya beberapa meter.",
          "Karena itu keunggulanmu bukan resep rahasia, melainkan tiga hal yang terasa setiap hari: titik yang dilewati orang haus, rasa manis-sepat yang sama dari pagi sampai sore, dan saji di bawah satu menit saat jam ramai."
        ]
      },
      {
        "heading": "Petakan titik ramai dalam radius dekat",
        "bullets": [
          "Sekolah, kampus, dan tempat kursus — ramai saat istirahat dan pulang; cek apakah jualan di depan gerbang diizinkan.",
          "Pasar, terminal, pangkalan ojek, dan parkiran — arus orang menunggu dan bergerak sepanjang hari.",
          "Perkantoran, pabrik, dan proyek bangunan — jam istirahat pendek, pembeli butuh cepat dan bisa pesan rombongan.",
          "Teras minimarket dan ruko pinggir jalan — sewa contoh ratusan ribu per bulan, aturan produk dan jam buka mengikuti pengelola.",
          "Lapangan, alun-alun, dan jalur olahraga sore — ramai musiman dan akhir pekan, sepi di hari biasa."
        ]
      },
      {
        "heading": "Hitung arus, jangan hanya merasa ramai",
        "paragraphs": [
          "Datang ke calon titik pada tiga jam berbeda: pagi, tengah hari, dan sore. Hitung orang lewat dan pembeli minuman pesaing selama 30 menit tiap sesi, lalu catat cuaca dan hari. Angka hitunganmu sendiri ini yang jadi dasar target cup per hari di Bab 3 — bukan angka contoh blueprint.",
          "Tanyakan juga ke penjual sekitar: jam paling ramai, hari paling sepi, dan apakah ada iuran kebersihan atau keamanan. Jawaban mereka sering lebih jujur daripada kesan pertama lokasi."
        ]
      },
      {
        "heading": "Audit pesaing dan izin lapak",
        "bullets": [
          "Catat 5 pesaing terdekat: ukuran cup, harga, varian rasa, jam buka, dan antrean saat jam ramai.",
          "Perhatikan celah: harga yang sama tetapi cup lebih rapi, varian lemon/leci yang belum ada, atau jam buka lebih pagi/sore.",
          "Pastikan izin lapak tertulis: siapa pemilik lahan, sewa berapa, listrik dan air dari mana, boleh pasang banner atau tidak.",
          "Cek jarak ke penjual es teh lain dan aturan pengelola soal produk sejenis sebelum membayar sewa di muka."
        ],
        "note": "Tanda lanjut yang sehat: hitungan arus menunjukkan pembeli minuman nyata di jam haus, dan izin lapak jelas tertulis. Kalau titik hanya ramai saat acara tertentu, target harianmu harus dihitung dari hari biasa, bukan hari acara."
      }
    ],
    "documents": [
      "sop-titik-jualan-esteh"
    ],
    "checklist": [
      "Daftar 5 pesaing es teh terdekat beserta ukuran cup dan harganya",
      "Hitung arus orang dan pembeli minuman di 3 calon titik pada jam berbeda",
      "Catat jam ramai, hari sepi, dan iuran di tiap calon titik",
      "Pastikan izin lapak, sewa, listrik, dan air secara tertulis",
      "Pilih satu titik utama dan satu titik cadangan"
    ]
  },
  {
    "title": "Menu, Ukuran & Harga",
    "subtitle": "Satu cup andalan, varian secukupnya",
    "summary": "Menu ramping membuat rasa konsisten dan stok sederhana. Bab ini menyusun cup andalan 22 oz, varian rasa pendamping, tingkat manis, dan harga yang masuk akal terhadap HPP — tanpa perang harga yang memakan sisa per cup.",
    "sections": [
      {
        "heading": "Cup andalan 22 oz",
        "paragraphs": [
          "Contoh susunan blueprint ini: es teh manis original cup 22 oz (sekitar 650 ml) sebagai andalan, disajikan dengan es kristal penuh, biang teh pekat, dan sirup gula terukur. Ukuran ini yang dipakai di seluruh contoh hitungan Bab 3.",
          "Jangan mulai dengan banyak ukuran. Satu ukuran membuat stok cup, takaran, dan harga gampang dihafal penjaga maupun pembeli. Ukuran kecil hanya ditambah bila data penjualan menunjukkan pembeli memintanya."
        ]
      },
      {
        "heading": "Varian pendamping, maksimal dua dulu",
        "bullets": [
          "Lemon tea dan leci tea adalah pendamping yang umum; contoh harga pasarnya di atas original karena bahan tambahannya nyata.",
          "Varian susu/cokelat mengubah HPP dan cara simpan bahan — hitung HPP-nya sendiri, jangan disamakan dengan original.",
          "Setiap varian baru wajib punya takaran tertulis dan stok bahan sendiri; varian tanpa takaran adalah sumber rasa berubah dan stok bocor.",
          "Menu yang terlalu banyak memperlambat antrean jam ramai, padahal kecepatan adalah keunggulan utama gerobak."
        ]
      },
      {
        "heading": "Tingkat manis dan es yang bisa dipilih",
        "paragraphs": [
          "Tawarkan pilihan sederhana: manis normal, kurang manis, dan tanpa gula; es normal atau es sedikit. Pilihan ini dicatat sebagai takaran sirup yang berbeda, bukan kira-kira tuang. Pembeli yang mengurangi gula juga membantumu menghemat bahan, tetapi jangan mengurangi takaran diam-diam pada pesanan normal.",
          "Tulis pilihan manis/es di daftar menu supaya pembeli tidak perlu bertanya satu-satu saat antrean panjang."
        ]
      },
      {
        "heading": "Harga mengikuti HPP dan pasar titikmu",
        "paragraphs": [
          "Contoh harga blueprint ini Rp4.000 per cup original, di tengah kisaran pasar contoh Rp3.000–Rp5.000. Di titik yang pesaingnya Rp3.000, harga Rp4.000 harus dibuktikan lewat rasa, ukuran yang jujur, kebersihan, dan kecepatan — atau sesuaikan harga dan terima sisa yang lebih tipis dengan sadar.",
          "Jangan meniru harga pesaing sebelum menghitung HPP-mu di Bab 3. Harga murah yang sisanya habis oleh gula dan cup hanya membuatmu sibuk tanpa sisa."
        ],
        "note": "Foto dan tulisan menu harus sama dengan isi cup sebenarnya: ukuran, isi es, dan varian. Cup yang terlihat penuh di foto tetapi setengah es kosong di tangan pembeli adalah komplain yang paling mudah dicegah."
      }
    ],
    "documents": [
      "sop-saji-sealer-esteh"
    ],
    "checklist": [
      "Tetapkan cup andalan dan maksimal dua varian pendamping",
      "Tulis takaran tiap varian dan pilihan tingkat manis/es",
      "Catat harga pesaing untuk ukuran cup yang sama",
      "Tetapkan harga contoh original dan varian dari HPP Bab 3",
      "Buat daftar menu singkat yang terbaca dari jarak antrean"
    ]
  },
  {
    "title": "Angka: Modal, HPP & Titik Impas",
    "subtitle": "Hitungan contoh yang bisa kamu ganti dengan angkamu",
    "summary": "Semua angka bab ini contoh estimasi bersyarat dari preset kalkulator, bukan janji hasil. Ganti tiap angka dengan harga bahan, sewa, dan volume di titikmu, lalu hitung ulang dengan urutan yang sama sebelum memutuskan lanjut.",
    "sections": [],
    "documents": [
      "sop-buka-tutup-kas-esteh"
    ],
    "checklist": [],
    "checklistCount": 5
  },
  {
    "title": "Belanja & Stok Bahan",
    "subtitle": "Stok cukup untuk jam ramai, tidak menumpuk basi",
    "summary": "Bahan es teh sederhana tetapi perputarannya cepat: gula, teh, cup, dan es habis dalam hitungan hari. Bab ini mengatur daftar belanja, stok minimum, dan pencatatan supaya gerobak tidak kehabisan cup di jam ramai atau membuang biang basi.",
    "sections": [],
    "documents": [
      "sop-stok-belanja-esteh"
    ],
    "checklist": [],
    "checklistCount": 5
  },
  {
    "title": "Seduh Biang & Sirup Gula",
    "subtitle": "Rasa sama setiap cup, aman diminum",
    "summary": "Rasa es teh ditentukan biang dan sirup yang terukur, bukan tuangan kira-kira. Bab ini menetapkan takaran seduh, batas simpan, dan kebersihan air serta gula supaya cup pertama dan cup terakhir hari itu rasanya sama.",
    "sections": [],
    "documents": [
      "sop-seduh-biang-esteh",
      "sop-sirup-gula-esteh",
      "sop-kebersihan-air-es-esteh"
    ],
    "checklist": [],
    "checklistCount": 5
  },
  {
    "title": "Saji, Sealer & Kebersihan Gerobak",
    "subtitle": "Cepat di jam ramai, bersih terlihat pembeli",
    "summary": "Pembeli menilai kebersihan gerobak dalam hitungan detik. Bab ini mengatur urutan saji satu cup, pemakaian mesin sealer, dan kebersihan harian supaya antrean bergerak cepat tanpa mengorbankan rasa dan higienitas.",
    "sections": [],
    "documents": [
      "sop-saji-sealer-esteh",
      "sop-kebersihan-air-es-esteh"
    ],
    "checklist": [],
    "checklistCount": 5
  },
  {
    "title": "Jualan Harian & Pesanan WhatsApp",
    "subtitle": "Dari cup satuan sampai pesanan rombongan",
    "summary": "Penjualan harian adalah mesin utama usaha ini, dan pesanan rombongan lewat WhatsApp adalah tambahan yang mengisi jam sepi. Bab ini mengatur ritme buka-tutup, pencatatan kas, dan cara menerima pesanan cup dalam jumlah besar tanpa mengacaukan antrean.",
    "sections": [],
    "documents": [
      "script-wa-esteh",
      "sop-buka-tutup-kas-esteh"
    ],
    "checklist": [],
    "checklistCount": 5
  },
  {
    "title": "SDM: Penjaga Gerobak",
    "subtitle": "Orang yang menjaga rasa, kas, dan kebersihan",
    "summary": "Satu penjaga yang terlatih menentukan apakah takaran, kas, dan kebersihan berjalan saat pemilik tidak di gerobak. Bab ini menyusun uraian tugas, jadwal dan upah, serta pelatihan dan penilaian penjaga es teh secara sederhana dan tertulis.",
    "sections": [],
    "documents": [
      "sdm-uraian-tugas-esteh",
      "sdm-jadwal-upah-esteh",
      "sdm-latihan-nilai-serah-esteh"
    ],
    "checklist": [],
    "checklistCount": 5
  },
  {
    "title": "Catatan, Izin & Naik Kelas",
    "subtitle": "Data harian, legalitas dasar, dan langkah berikutnya",
    "summary": "Usaha gerobak naik kelas dari catatan, bukan dari perasaan. Bab terakhir ini merangkum evaluasi mingguan, izin dasar yang perlu diurus, dan pilihan pengembangan yang dihitung dulu sebelum dijalankan.",
    "sections": [],
    "documents": [
      "sop-buka-tutup-kas-esteh",
      "sop-titik-jualan-esteh"
    ],
    "checklist": [],
    "checklistCount": 5
  }
];

export const ES_TEH_JUMBO_WORKSHEET: Record<number, WsGroup[]> = {
  "0": [
    {
      "checklistIndex": 0,
      "fields": [
        {
          "key": "pesaing_esteh",
          "label": "5 pesaing: nama, cup, harga",
          "type": "textarea",
          "placeholder": "mis. Es Teh Bu Ani — 22 oz Rp3.000",
          "required": true
        },
        {
          "key": "celah_titik",
          "label": "Celah yang kamu ambil",
          "type": "text",
          "placeholder": "mis. varian lemon belum ada di titik ini",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 1,
      "fields": [
        {
          "key": "arus_titik",
          "label": "Hitungan arus 3 calon titik",
          "type": "textarea",
          "placeholder": "mis. Depan sekolah: 120 orang/30 mnt jam pulang",
          "required": true
        },
        {
          "key": "pembeli_minuman",
          "label": "Pembeli minuman pesaing per 30 menit",
          "type": "number",
          "placeholder": "25",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 2,
      "fields": [
        {
          "key": "jam_ramai",
          "label": "Jam ramai dan hari sepi",
          "type": "textarea",
          "placeholder": "mis. Ramai 11.00-13.00, sepi Minggu pagi",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 3,
      "fields": [
        {
          "key": "izin_lapak",
          "label": "Izin lapak, sewa, listrik, air",
          "type": "textarea",
          "placeholder": "mis. Teras ruko, sewa Rp600rb/bln, listrik ikut pemilik",
          "required": true
        },
        {
          "key": "sewa_bulan",
          "label": "Sewa lapak per bulan",
          "type": "number",
          "placeholder": "600000",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 4,
      "fields": [
        {
          "key": "titik_utama",
          "label": "Titik utama dan cadangan",
          "type": "textarea",
          "placeholder": "mis. Utama depan pasar, cadangan teras minimarket",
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
          "key": "menu_inti",
          "label": "Cup andalan dan varian pendamping",
          "type": "textarea",
          "placeholder": "mis. Original 22 oz, lemon, leci",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 1,
      "fields": [
        {
          "key": "takaran_varian",
          "label": "Takaran tiap varian",
          "type": "textarea",
          "placeholder": "mis. Lemon: sirup lemon 15 ml + biang 200 ml",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 2,
      "fields": [
        {
          "key": "harga_pesaing_cup",
          "label": "Harga pesaing cup yang sama",
          "type": "number",
          "placeholder": "3000",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 3,
      "fields": [
        {
          "key": "harga_original",
          "label": "Harga contoh original",
          "type": "number",
          "placeholder": "4000",
          "required": true
        },
        {
          "key": "harga_varian",
          "label": "Harga contoh varian",
          "type": "number",
          "placeholder": "7000"
        }
      ]
    },
    {
      "checklistIndex": 4,
      "fields": [
        {
          "key": "daftar_menu",
          "label": "Daftar menu yang akan dipasang",
          "type": "textarea",
          "placeholder": "mis. Original Rp4.000, Lemon Rp7.000, manis bisa dipilih",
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

export const ES_TEH_JUMBO_SOP_DOCUMENTS: TemplateDocument[] = [
  {
    "id": "sop-titik-jualan-esteh",
    "category": "SOP lokasi",
    "title": "SOP Survei Titik & Izin Lapak Es Teh",
    "purpose": "Memastikan titik jualan dipilih dari hitungan arus pembeli dan izin lapak tertulis, bukan perasaan ramai.",
    "useWhen": "Dipakai saat memilih titik pertama, pindah titik, atau menambah titik baru.",
    "sections": [
      {
        "heading": "Survei arus pembeli",
        "items": [
          "Datang ke calon titik pada pagi, tengah hari, dan sore; hitung orang lewat dan pembeli minuman selama 30 menit tiap sesi.",
          "Catat hari, cuaca, jam ramai, dan hari sepi dari keterangan penjual sekitar.",
          "Daftarkan pesaing minuman terdekat: ukuran cup, harga, varian, dan antrean jam ramai."
        ]
      },
      {
        "heading": "Izin lapak tertulis",
        "items": [
          "Tulis nama pemilik lahan/pengelola, sewa Rp____ per bulan, masa sewa, dan cara bayar.",
          "Pastikan sumber listrik dan air, izin banner, jam buka, dan iuran kebersihan/keamanan.",
          "Simpan izin tertulis atas nama {{nama_usaha}} dan foto cadangannya; alamat titik: {{alamat}}."
        ]
      },
      {
        "heading": "Keputusan titik",
        "items": [
          "Bandingkan target cup per hari dari hitungan arus dengan titik impas usahamu.",
          "Pilih satu titik utama dan satu titik cadangan; jangan membayar sewa di muka sebelum izin jelas.",
          "Jam operasional yang disepakati: {{jam_operasional}}; kontak usaha: {{wa}}."
        ]
      }
    ]
  },
  {
    "id": "sop-seduh-biang-esteh",
    "category": "SOP produksi",
    "title": "SOP Seduh Biang Teh",
    "purpose": "Menjaga kepekatan dan rasa biang teh sama setiap batch dan setiap penjaga.",
    "useWhen": "Dipakai setiap membuat biang, pagi hari dan saat biang habis di tengah hari.",
    "sections": []
  },
  {
    "id": "sop-sirup-gula-esteh",
    "category": "SOP produksi",
    "title": "SOP Sirup Gula & Takaran Manis",
    "purpose": "Menjaga manis tiap cup terukur dan biaya gula terkendali.",
    "useWhen": "Dipakai saat membuat sirup gula dan menyaji cup dengan pilihan tingkat manis.",
    "sections": []
  },
  {
    "id": "sop-stok-belanja-esteh",
    "category": "SOP stok",
    "title": "SOP Stok Minimum & Belanja Bahan",
    "purpose": "Mencegah kehabisan cup/gula di jam ramai dan stok menumpuk sampai rusak.",
    "useWhen": "Dipakai saat belanja berkala, menerima barang, dan tutup hari.",
    "sections": []
  },
  {
    "id": "sop-saji-sealer-esteh",
    "category": "SOP penyajian",
    "title": "SOP Saji Cup & Mesin Sealer",
    "purpose": "Menyajikan cup yang takarannya sama, terseal rapi, dan cepat saat antrean.",
    "useWhen": "Dipakai setiap menyaji cup original maupun varian.",
    "sections": []
  },
  {
    "id": "sop-kebersihan-air-es-esteh",
    "category": "SOP kebersihan",
    "title": "SOP Air, Es & Kebersihan Gerobak",
    "purpose": "Menjaga air, es, wadah, dan gerobak higienis supaya minuman aman dan pembeli percaya.",
    "useWhen": "Dipakai setiap hari buka, saat menerima es, dan saat tutup.",
    "sections": []
  },
  {
    "id": "sop-buka-tutup-kas-esteh",
    "category": "SOP kas",
    "title": "SOP Buka, Tutup & Catatan Kas Harian",
    "purpose": "Memastikan cup, uang, dan stok tercatat sama setiap hari.",
    "useWhen": "Dipakai saat membuka gerobak, serah terima, dan menutup hari.",
    "sections": []
  },
  {
    "id": "script-wa-esteh",
    "category": "Script WhatsApp",
    "title": "Script WhatsApp Pesanan Rombongan & Komplain Es Teh",
    "purpose": "Menjawab pesanan cup rombongan dan komplain dengan cepat, jelas, dan tercatat.",
    "useWhen": "Dipakai untuk pesanan lewat WhatsApp, pesanan acara, dan komplain pembeli.",
    "sections": []
  },
  {
    "id": "sdm-uraian-tugas-esteh",
    "category": "SDM",
    "title": "Uraian Tugas Penjaga Gerobak Es Teh",
    "purpose": "Menjelaskan tugas dan batas wewenang penjaga supaya rasa, kas, dan kebersihan terjaga.",
    "useWhen": "Dipakai saat merekrut, hari pertama kerja, dan evaluasi penjaga.",
    "sections": []
  },
  {
    "id": "sdm-jadwal-upah-esteh",
    "category": "SDM",
    "title": "Jadwal Shift & Upah Penjaga Es Teh",
    "purpose": "Mengatur jam kerja mengikuti jam ramai dan upah tertulis yang jelas.",
    "useWhen": "Dipakai saat menyusun jadwal mingguan dan membayar upah.",
    "sections": []
  },
  {
    "id": "sdm-latihan-nilai-serah-esteh",
    "category": "SDM",
    "title": "Pelatihan, Penilaian & Serah Terima Penjaga Es Teh",
    "purpose": "Melatih penjaga sampai takaran dan kasnya konsisten, lalu menilai dari catatan.",
    "useWhen": "Dipakai selama masa latihan, penilaian berkala, dan serah terima shift.",
    "sections": []
  }
];
