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

export const KOPI_CHAPTERS: FullChapter[] = [
  {
    "title": "Titik Mangkal & Jam Ramai",
    "subtitle": "Lokasi dan jam menentukan jualan kopi gerobak lebih dari menu",
    "summary": "Kopi gerobakan menang di titik dan jam yang tepat: gerbang sekolah pagi hari, area kantor saat istirahat, lapangan olahraga sore hari. Bab ini membantumu mengamati arus orang di beberapa titik calon mangkal, mengecek izin dan retribusi setempat, dan memilih jadwal mangkal yang realistis.",
    "sections": [
      {
        "heading": "Yang sebenarnya kamu jual: cup di jalur orang lewat",
        "paragraphs": [
          "Pembeli gerobak jarang sengaja datang jauh-jauh. Mereka membeli karena gerobakmu ada di jalur yang memang mereka lewati, pada jam mereka memang haus atau butuh kopi: sebelum masuk sekolah/kantor, jam istirahat, sesudah olahraga. Menu enak di titik yang arusnya tidak ada tetap sepi.",
          "Karena itu urutan kerjanya dibalik dari kafe: buktikan dulu titik dan jamnya, baru kunci menu dan belanja gerobak. Bab ini dikerjakan dengan mata dan catatan, belum perlu keluar modal besar."
        ]
      },
      {
        "heading": "Amati 3 titik, di jam yang berbeda",
        "paragraphs": [
          "Pilih 3 titik calon yang masuk akal dari rumahmu, lalu datangi tiap titik pada jam pagi, siang, dan sore di hari biasa — bukan saat ada acara, karena acara membuat arus terlihat lebih ramai dari biasanya. Catat di dokumen Catatan Titik Mangkal, Jam Ramai & Cuaca yang dirujuk bab ini:"
        ],
        "bullets": [
          "Siapa yang lewat: pelajar, pekerja, pengunjung olahraga, warga — dan mereka berhenti membeli minuman di mana.",
          "Jam mulai ramai dan jam mulai sepi. Jam ramai gerobak biasanya pendek; yang penting bukan ramai sesaat, tapi berapa lama arus itu bertahan.",
          "Apakah ada tempat berhenti yang aman dan tidak menutup jalan masuk, trotoar pejalan, atau lapak orang lain.",
          "Hari mati titik itu: libur sekolah, akhir pekan, atau hari hujan — titik bagus di hari kerja bisa kosong total di hari libur.",
          "Penjual minuman yang sudah ada di titik itu beserta harga cup-nya. Pesaing di titik yang sama lebih penting daripada pesaing di internet."
        ],
        "note": "Satu kali pengamatan bisa menipu. Titik yang terlihat ramai sekali belum tentu ramai tiap hari; amati minimal dua hari biasa yang berbeda sebelum memutuskan."
      },
      {
        "heading": "Izin, retribusi, dan aturan titik — tanya sebelum mangkal",
        "bullets": [
          "Tanya siapa pengelola lahannya (sekolah, kantor, pengelola lapangan, RT/RW, atau dinas terkait) dan apakah gerobak boleh mangkal di posisi dan jam yang kamu incar.",
          "Catat biaya retribusi, parkir, dan iuran titik per hari/bulan, dibayar ke siapa. Angka ini masuk biaya tetap di Bab 3 — retribusi yang terlihat kecil per hari bisa besar sebulan.",
          "Tanyakan aturan kebersihan dan sampahnya. Titik yang ditinggalkan kotor adalah alasan izin mangkal dicabut.",
          "Untuk usaha minuman siap saji, mulai dari NIB (nomor induk berusaha) lewat OSS, lalu cek kewajiban higiene sanitasi/SLHS dan aturan lapak di daerahmu ke dinas kesehatan/DPMPTSP setempat. Jangan otomatis menyebut PIRT: itu jalur produk kemasan tertentu, bukan secup kopi yang diracik dan langsung diminum.",
          "Sertifikasi halal produk makanan/minuman UMK penahapannya sampai 17 Oktober 2028 menurut BPJPH; jalur self declare hanya bila produk dan bahanmu memenuhi kriteria. Cek di SIHALAL, jangan menjanjikan ke pembeli sebelum sertifikatnya benar ada."
        ]
      },
      {
        "heading": "Nilai titik dengan skor sederhana, bukan perasaan",
        "paragraphs": [
          "Beri tiap titik skor 1–5 untuk empat hal: arus orang di jam ramai, lama jam ramainya, kejelasan izin, dan sedikitnya pesaing sejenis. Titik dengan total tertinggi belum tentu menang kalau izinnya tidak jelas — izin yang tidak jelas adalah penolak, bukan pengurang skor.",
          "Pilih 2 titik utama yang jam ramainya tidak bentrok (misalnya pagi di gerbang sekolah, sore di lapangan) dan 1 titik cadangan yang izinnya sudah jelas untuk hujan atau titik utama ditutup. Jadwal awal ditulis, lalu diuji di 30 hari pertama (Bab 8) — bukan dikunci selamanya dari pengamatan seminggu."
        ]
      },
      {
        "heading": "Tanda titik layak diuji, tanda berhenti dulu",
        "bullets": [
          "Layak diuji: arus orang berhenti membeli minuman terlihat nyata, izin dan retribusi jelas, ada jam ramai yang bisa kamu pegang tiap hari, dan pesaing yang ada tidak menutup semua celah (misalnya belum ada menu non-kopi atau antreannya lama).",
          "Berhenti dulu: izin tidak jelas, retribusi memakan sisa per cup sebelum jualan mulai, jam ramai hanya ada saat acara, atau kamu harus pindah-pindah titik tiap hari sehingga pembeli tidak pernah hafal jadwalmu.",
          "Kalau tiga titik pertama tidak ada yang layak, cari titik lain sebelum belanja gerobak. Mengganti titik di kertas itu gratis; mengganti sesudah gerobak terbeli itu mahal."
        ],
        "note": "Dokumen yang dipakai di bab ini: Catatan Titik Mangkal, Jam Ramai & Cuaca dan SOP Buka Gerobak & Setup Titik Mangkal. Isian bab ini (titik, jam, pesaing, retribusi, skor) dipakai lagi di Bab 3 dan Bab 7."
      }
    ],
    "documents": [
      "catatan-titik-jam-ramai",
      "sop-buka-gerobak"
    ],
    "checklist": [
      "Amati 3 titik calon mangkal pada jam pagi, siang, dan sore",
      "Catat pesaing minuman di tiap titik beserta harganya",
      "Cek izin mangkal dan biaya retribusi di titik pilihan",
      "Pilih 2 titik utama dan 1 titik cadangan",
      "Beri skor tiap titik (arus, jam ramai, izin, pesaing) dan tulis alasan pilihanmu"
    ]
  },
  {
    "title": "Menu Ramping & Harga Cup",
    "subtitle": "Satu menu andalan, sedikit varian, harga kaki lima",
    "summary": "Gerobak kecil tidak sanggup membawa menu kafe. Es kopi susu jadi andalan, ditemani kopi hitam dan dua–tiga varian non-kopi untuk pembeli yang tidak minum kopi. Bab ini menyusun menu, ukuran cup, dan harga yang tetap terjangkau pelajar dan pekerja tanpa mengorbankan margin.",
    "sections": [
      {
        "heading": "Satu andalan, maksimal empat pendamping",
        "paragraphs": [
          "Gerobak kecil menang karena cepat dan rasanya sama, bukan karena menunya banyak. Setiap menu tambahan menambah bahan yang harus dibawa, stok yang bisa terbuang, dan waktu racik di jam ramai yang pendek."
        ],
        "bullets": [
          "Andalan: es kopi susu (gula aren atau sesuai selera titikmu). Ini menu yang diuji rasanya, dihitung modal per cup-nya, dan didorong ke pembeli pertama.",
          "Pendamping kopi: kopi hitam untuk pembeli yang tidak mau susu/manis, memakai base kopi yang sama.",
          "Pendamping non-kopi 2–3 varian (misalnya cokelat susu, matcha, teh susu) untuk pembeli yang tidak minum kopi — pilih yang bahannya berbagi susu/pemanis dengan andalan.",
          "Menu yang bahannya khusus sendiri dan jarang dipesan adalah calon waste. Tambah menu hanya sesudah ada permintaan berulang yang tercatat, bukan karena terlihat menarik."
        ]
      },
      {
        "heading": "Ukuran cup dan harga: contoh Rp10.000, bukan harga wajib",
        "paragraphs": [
          "Harga contoh di panduan ini Rp10.000 per cup. Pada pengamatan pasar 12 Desember 2026, kopi gerobakan modern teramati sekitar Rp8.000–Rp14.000 per cup, jadi Rp10.000 berada di dalam rentang itu — tetapi harga yang benar untuk titikmu ditentukan modal per cup-mu di Bab 3 dan harga pesaing di titikmu di Bab 1, bukan angka contoh ini.",
          "Tetapkan satu ukuran cup andalan dan tulis isinya (oz/ml). Ukuran cup yang berubah-ubah membuat takaran dan modal per cup ikut berubah tanpa terasa. Harga tiap menu ditulis di papan gerobak supaya terbaca sebelum pembeli antre; harga yang harus ditanyakan satu-satu memperlambat antrean dan mengundang tawar-menawar."
        ],
        "bullets": [
          "Bandingkan harga andalanmu dengan harga pesaing terdekat di titik yang sama (isian Bab 1). Lebih murah tanpa alasan hanya memotong sisa per cup-mu.",
          "Jangan membandingkan harga dan modalmu dengan kopi sachet keliling tradisional — produk, bahan, dan pembelinya berbeda.",
          "Kalau modal per cup-mu ternyata tinggi, pilihan jujurnya: naikkan harga, ubah resep/ukuran, atau ganti titik/pembeli. Memaksa harga pesaing dengan modal yang tidak masuk membuat tiap cup terjual justru menambah rugi."
        ]
      },
      {
        "heading": "Level gula dan aturan ganti menu",
        "bullets": [
          "Sediakan pilihan level gula yang sederhana, misalnya normal / kurang manis / tanpa gula, dengan pengurangan pemanis yang tertulis di standar racik (Bab 4). Pilihan yang terlalu banyak memperlambat racik dan membuat rasa tidak konsisten.",
          "Tulis aturan menambah/menghentikan menu: menu baru diuji terbatas dulu dan dicatat cup terjualnya; menu yang seminggu hampir tidak dipesan dihentikan supaya stoknya tidak jadi waste.",
          "Perubahan harga diumumkan di gerobak dan WhatsApp sebelum berlaku. Pembeli rutin yang kaget di kasir adalah pembeli yang tidak kembali."
        ]
      },
      {
        "heading": "Promo pembuka yang tidak membakar sisa per cup",
        "paragraphs": [
          "Promo pembuka gunanya membuat orang di titik baru berani mencoba sekali, bukan membuat harga murah jadi harga tetap. Tentukan bentuknya, batas biayanya dalam rupiah, dan tanggal berhentinya sebelum mulai — misalnya hanya di hari pertama titik baru, atau cup gratis terbatas untuk rombongan pertama.",
          "Cup promo tetap dicatat sebagai cup gratis di rekap (Bab 5), supaya angka penjualanmu jujur. Promo yang tidak dicatat terlihat seperti kas selisih dan membuatmu salah membaca titik mana yang sebenarnya ramai."
        ],
        "note": "Dokumen yang dipakai di bab ini: Standar Racik Menu Inti Kopi Gerobakan. Harga yang kamu kunci di bab ini dicek ulang dengan hitungan modal per cup di Bab 3 sebelum gerobak belanja besar."
      }
    ],
    "documents": [
      "standar-racik-kopi-gerobak"
    ],
    "checklist": [
      "Kunci menu andalan dan maksimal 4 varian pendamping",
      "Tetapkan ukuran cup dan harga tiap menu",
      "Tentukan promo pembuka yang tidak membakar margin",
      "Tulis pilihan level gula dan aturan menambah/menghentikan menu",
      "Bandingkan harga andalanmu dengan harga pesaing di titik pilihan Bab 1"
    ]
  },
  {
    "title": "Gerobak, Modal & HPP per Cup",
    "subtitle": "Booth lipat, cooler box, sealer, dan titik impas harian",
    "summary": "Modal kopi gerobakan habis di gerobak atau booth lipat, dispenser, cooler box, dan cup sealer — bukan di mesin espresso mahal. Bab ini merinci belanja awal, menghitung HPP per cup termasuk es dan cup, lalu menerjemahkannya jadi target cup per hari supaya titik mangkalmu terbukti layak.",
    "sections": [],
    "documents": [
      "checklist-stok-sesi-mangkal"
    ],
    "checklist": [],
    "checklistCount": 5
  },
  {
    "title": "Bahan & Standar Rasa",
    "subtitle": "Base kopi, susu, gula aren, dan takaran yang tidak berubah-ubah",
    "summary": "Pembeli kembali karena rasa cup hari ini sama dengan kemarin. Bab ini membahas pilihan base kopi, susu dan krimer, gula aren cair, kualitas es batu, serta takaran standar per cup yang ditulis dan ditempel di gerobak supaya siapa pun yang meracik hasilnya sama.",
    "sections": [],
    "documents": [
      "standar-racik-kopi-gerobak",
      "sop-kebersihan-es-susu"
    ],
    "checklist": [],
    "checklistCount": 4
  },
  {
    "title": "SOP Buka, Seduh & Tutup",
    "subtitle": "Setup cepat, antrean rapi, stok es dan cup terkendali",
    "summary": "Jam ramai kopi gerobakan pendek, jadi kecepatan setup dan meracik menentukan berapa cup terjual. Bab ini menyusun urutan buka gerobak, standar kebersihan, cara menangani antrean, pencatatan penjualan di kaki5, sampai rekap kas dan sisa bahan saat tutup.",
    "sections": [],
    "documents": [
      "sop-buka-gerobak",
      "sop-kebersihan-es-susu",
      "checklist-stok-sesi-mangkal",
      "rekap-kas-waste-kopi"
    ],
    "checklist": [],
    "checklistCount": 4
  },
  {
    "title": "Jualan di Titik & Pesanan Kantor",
    "subtitle": "Jadwal mangkal yang dikenal pembeli dan preorder WhatsApp",
    "summary": "Pembeli gerobak datang karena tahu kamu mangkal di mana dan jam berapa. Bab ini mengatur jadwal mangkal yang konsisten, penanda gerobak yang mudah dikenali, serta pesanan WhatsApp untuk kantor dan rombongan olahraga yang mengisi jam sepi tanpa menambah titik.",
    "sections": [],
    "documents": [
      "sop-antrean-preorder-kantor",
      "script-wa-kopi-gerobak"
    ],
    "checklist": [],
    "checklistCount": 4
  },
  {
    "title": "Catatan Titik, KPI & SDM",
    "subtitle": "Cup per titik, waste susu-es, dan mengelola penjaga gerobak",
    "summary": "Titik yang ramai belum tentu menguntungkan kalau waste susu dan esnya besar atau jam ramainya terlalu pendek. Bab ini membaca penjualan per titik dan per jam dari kaki5, menghitung waste, memberi patokan kapan bertahan, pindah jam, atau pindah titik, serta manajemen SDM gerobak: kapan memakai penjaga gerobak per sesi, pembagian tugasnya, upah per sesi dan bonus cup, pelatihan takaran standar, sampai serah terima kas dan stok bila penjaga berhenti. Alat kerjanya dokumen Rekap Kas, QRIS & Waste Harian Gerobak dan tiga dokumen SDM yang dirujuk bab ini.",
    "sections": [],
    "documents": [
      "rekap-kas-waste-kopi",
      "uraian-tugas-kopi-gerobak",
      "jadwal-upah-kopi-gerobak",
      "pelatihan-penilaian-serah-terima-kopi-gerobak"
    ],
    "checklist": [],
    "checklistCount": 5
  },
  {
    "title": "30 Hari Pertama & Rencana Hujan",
    "subtitle": "Uji titik, target cup, dan cadangan saat cuaca buruk",
    "summary": "Sebulan pertama adalah masa uji titik, bukan masa membuktikan menu. Bab penutup ini menyusun target cup bertahap, rencana cadangan saat hujan berkepanjangan atau titik ditutup, dan batas waktu evaluasi sebelum modal tambahan dikeluarkan untuk gerobak kedua.",
    "sections": [],
    "documents": [
      "catatan-titik-jam-ramai"
    ],
    "checklist": [],
    "checklistCount": 4
  }
];
