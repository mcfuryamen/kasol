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

export const LAUNDRY_CHAPTERS: FullChapter[] = [
  {
    "title": "Pasar & Radius Layanan",
    "subtitle": "Kos, kontrakan, dan keluarga sibuk dalam radius 1–2 km",
    "summary": "Laundry kiloan hidup dari pelanggan berulang di radius dekat: penghuni kos dan kontrakan, keluarga sibuk, dan usaha kecil yang butuh cucian bersih tepat waktu. Bab ini memetakan kepadatan calon pelanggan, harga pesaing per kilo, dan celah layanan seperti antar-jemput atau ekspres.",
    "sections": [
      {
        "heading": "Yang sebenarnya kamu jual: waktu dan kepastian",
        "paragraphs": [
          "Pelanggan laundry kiloan jarang membeli 'cucian bersih' saja. Penghuni kos membeli waktu: tidak perlu antre mesin, menjemur, dan menyetrika di kamar sempit. Keluarga sibuk membeli kepastian: pakaian kerja dan seragam anak siap pada hari yang dijanjikan. Karena itu hasil bersih saja belum cukup; yang membuat pelanggan yang cocok biasanya kembali tiap minggu adalah tiga hal sekaligus: bersih dan wangi yang konsisten, selesai tepat waktu, dan tidak ada pakaian tertukar.",
          "Sifat berulangnya ini kekuatan sekaligus jebakan. Kekuatan, karena satu pelanggan rutin bisa memberi order tiap minggu tanpa kamu iklankan lagi. Jebakan, karena satu kali pakaian hilang atau telat di hari penting bisa membuat pelanggan itu pindah dan bercerita ke tetangga kosnya. Bab-bab berikutnya menjaga tiga hal itu dengan urutan kerja yang tertulis, bukan mengandalkan ingatan petugas."
        ],
        "bullets": [
          "Pelanggan inti contoh: penghuni kos/kontrakan, keluarga dengan dua orang bekerja, dan usaha kecil (warung, salon, penginapan kecil) di radius 1–2 km.",
          "Order satuan (bed cover, jas, gaun) biasanya lebih jarang tetapi nilainya per potong lebih besar; jangan sampai mengorbankan janji kiloan reguler.",
          "Ekspres menjual kecepatan, bukan cucian yang berbeda. Harganya harus menutup antrean yang kamu dahulukan."
        ]
      },
      {
        "heading": "Petakan radius 2 km sebelum memilih tempat",
        "paragraphs": [
          "Laundry kiloan adalah bisnis radius dekat. Pelanggan enggan membawa kantong cucian jauh-jauh, dan antar-jemput yang terlalu jauh memakan bensin dan jam kerja. Sebelum bicara sewa, kelilingi calon lokasi dan catat sumber cucian yang nyata, bukan sekadar 'daerahnya ramai'."
        ],
        "bullets": [
          "Hitung kos dan kontrakan: berapa pintu, perkiraan penghuni, dan apakah kosnya menyediakan mesin cuci bersama (kalau ada, kebutuhan laundry luar biasanya lebih kecil).",
          "Catat perumahan dan gang padat: keluarga muda dan pekerja biasanya pelanggan cuci-setrika paling rutin.",
          "Tandai titik berkumpul: kampus, sekolah, kantor, pasar, terminal, dan tempat ibadah — sumber pelanggan sekaligus tempat spanduk dan brosur bekerja.",
          "Perhatikan jalan yang dilewati orang pulang kerja. Laundry yang terlihat dari jalur pulang lebih mudah dicoba daripada yang masuk gang sempit tanpa penanda.",
          "Tulis perkiraan kasar: dari titik-titik itu, berapa kilo per hari yang masuk akal dikejar di bulan pertama? Angka ini dibandingkan dengan titik impas di Bab 4, bukan dijadikan janji."
        ],
        "note": "Radius di peta tidak sama dengan radius jalan. Sungai, jalan raya besar, dan rel bisa memotong pasar yang terlihat dekat. Ukur dengan rute yang benar-benar dilewati pelanggan."
      },
      {
        "heading": "Survei pesaing: harga saja tidak cukup",
        "paragraphs": [
          "Datangi atau hubungi laundry di radiusmu dan catat daftar harganya seperti pelanggan. Contoh patokan dari data outlet Indonesia November 2026: tarif tengah cuci-setrika reguler sekitar Rp7.500/kg, dengan separuh outlet di kisaran Rp7.000–8.500; ekspres umumnya sekitar 40% di atas reguler. Angka itu hanya pembanding awal — tarif di daerahmu bisa di bawah atau di atasnya, dan harga contoh di blueprint ini memakai Rp7.000/kg."
        ],
        "bullets": [
          "Harga reguler, ekspres, cuci-lipat, setrika saja, dan satuan; minimal kilo per order (contoh umum 3 kg).",
          "Janji selesai: reguler berapa hari, ekspres berapa jam, dan apakah janji itu ditepati menurut ulasan pelanggan.",
          "Antar-jemput: gratis atau berbayar, radiusnya, dan minimal kilo untuk gratis antar.",
          "Keluhan yang berulang di ulasan: telat, tertukar, kurang wangi, setrika kurang rapi, atau timbangan terasa tidak jujur. Di situlah celahmu.",
          "Jam buka dan hari libur pesaing. Buka lebih pagi atau tetap buka di hari mereka tutup bisa jadi alasan pelanggan mencoba tempatmu."
        ]
      },
      {
        "heading": "Tanya 10 calon pelanggan, lalu tentukan celahmu",
        "bullets": [
          "Tanya penghuni kos dan keluarga dekat lokasi: berapa kilo cucian per minggu, sekarang laundry di mana, bayar berapa per kilo, dan apa yang membuat mereka kapok.",
          "Tanya soal kecepatan: seberapa sering mereka butuh ekspres, dan berapa mereka rela membayar lebih untuk selesai besok.",
          "Tanya soal antar-jemput: apakah mereka mau membayar ongkos antar, atau hanya mau kalau gratis dengan minimal kilo tertentu.",
          "Catat jawaban apa adanya di worksheet. 'Katanya ramai' bukan data; nama kos, jumlah pintu, dan keluhan konkret adalah data.",
          "Tentukan satu celah pembuka yang jelas, misalnya antar-jemput terjadwal untuk kos, ekspres yang benar-benar tepat waktu, atau setrika rapi untuk pakaian kerja. Satu celah yang dijaga lebih baik daripada meniru semua layanan pesaing."
        ],
        "note": "Tanda lanjut yang sehat: ada sumber cucian nyata di radius dekat dan celah yang disebut calon pelanggan sendiri. Kalau radiusmu sepi kos dan keluarga, atau pesaing sudah sangat murah dengan kualitas bagus, hitung ulang sebelum tanda tangan sewa — Bab 2 dan Bab 4 membantumu memutuskan dengan angka."
      }
    ],
    "documents": [
      "formulir-pelanggan-member-laundry",
      "script-wa-laundry"
    ],
    "checklist": [
      "Petakan kos, kontrakan, dan perumahan dalam radius 2 km",
      "Daftar pesaing laundry beserta harga kiloan dan ekspresnya",
      "Tanya 10 calon pelanggan soal frekuensi dan keluhan laundry lama",
      "Tentukan celah layanan pembuka dan target kilo bulan pertama"
    ]
  },
  {
    "title": "Lokasi, Air & Listrik",
    "subtitle": "Sewa tempat, debit air, daya listrik, dan pembuangan",
    "summary": "Laundry gagal sering bukan karena sepi, tapi karena air kecil, listrik tidak kuat, atau biaya sewa memakan margin. Bab ini mengecek kelayakan lokasi sebelum tanda tangan sewa: debit dan kualitas air, daya listrik untuk mesin dan pengering, drainase, serta aturan lingkungan setempat.",
    "sections": [
      {
        "heading": "Cek air dulu, baru bicara harga sewa",
        "paragraphs": [
          "Mesin cuci yang kekurangan air mencuci tidak bersih dan siklusnya molor. Sebelum menyewa, uji air di jam sibuk pagi dan sore: buka keran, ukur berapa menit mengisi ember 20 liter, dan lihat warna serta endapannya. Air yang keruh atau berkarat meninggalkan noda dan membuat pelanggan menyalahkan cucianmu."
        ],
        "bullets": [
          "Debit kecil tetapi stabil bisa ditolong tandon dan pompa; debit yang sering mati berjam-jam adalah masalah yang lebih mahal.",
          "Tandon menyimpan air untuk jam ramai; filter membantu air keruh. Keduanya masuk modal awal di Bab 4, bukan belanja menyusul yang terlupakan.",
          "Tanyakan sumber airnya: PDAM golongan apa, sumur, atau campuran. Tarif PDAM golongan niaga berbeda jauh antar kota, jadi cek tarif kota sendiri sebelum menghitung biaya per kilo.",
          "Siapkan rencana saat air mati: stok tandon untuk berapa muatan, dan kalimat apa yang disampaikan ke pelanggan bila janji selesai bergeser."
        ]
      },
      {
        "heading": "Listrik: hitung daya sebelum mesin datang",
        "paragraphs": [
          "Mesin cuci, pengering, setrika uap, pompa air, lampu, dan kipas bisa menyala bersamaan di jam ramai. Jumlahkan daya (watt) dari label tiap alat yang akan menyala bersamaan, lalu bandingkan dengan daya sambungan tempat itu. Sambungan yang kurang membuat listrik jeglek di tengah siklus dan cucian pelanggan tertahan basah."
        ],
        "bullets": [
          "Pengering gas memakai listrik kecil untuk motornya tetapi butuh gas nonsubsidi; pengering listrik penuh memakan daya jauh lebih besar. Pilihan ini mengubah kebutuhan daya dan biaya per kilo sekaligus (Bab 4).",
          "Tanyakan golongan tarif listrik tempat itu dan lihat rekening atau struk token terakhir. Tarif per kWh berbeda menurut golongan dan daya; jangan menghitung dari tarif rumah tetangga.",
          "Kabel dan stopkontak area basah harus aman: tidak ada kabel terkelupas, sambungan tidak di lantai yang tergenang, dan ada pemutus arus yang jelas.",
          "Kalau perlu tambah daya atau pindah golongan, tanyakan biaya dan waktunya ke PLN sebelum sewa berjalan, bukan sesudah mesin terpasang."
        ]
      },
      {
        "heading": "Pembuangan, ventilasi, dan tetangga",
        "bullets": [
          "Air bekas cucian mengandung deterjen. Pastikan salurannya mengalir lancar, tidak menggenang, dan tidak membuang ke lahan tetangga. Bak kontrol atau penyaring sederhana sebelum saluran umum membantu mengurangi busa dan keluhan.",
          "Tanyakan aturan lingkungan setempat (RT/RW, kelurahan, dinas lingkungan) soal usaha laundry dan air limbahnya. Aturan tiap daerah berbeda; urus izin usaha lewat OSS dan periksa kode bidang usaha yang tampil saat mendaftar, jangan menghafal kode dari internet.",
          "Pengering dan boiler membuat ruangan panas dan lembap. Ventilasi yang baik menjaga pakaian selesai tidak bau apek dan petugas tidak kepanasan sepanjang shift.",
          "Tabung gas disimpan tegak, jauh dari sumber api, dengan selang dan regulator yang dicek berkala. Usaha laundry tidak boleh memakai LPG 3 kg bersubsidi; hitunganmu wajib memakai gas nonsubsidi.",
          "Bicarakan jam operasional dan suara mesin dengan tetangga terdekat sebelum buka. Keluhan tetangga adalah risiko usaha yang nyata, bukan sekadar urusan sopan santun."
        ]
      },
      {
        "heading": "Bandingkan total biaya lokasi, bukan sewa saja",
        "paragraphs": [
          "Tempat yang sewanya murah bisa jadi paling mahal kalau airnya harus dibeli, listriknya harus ditambah dayanya, atau lokasinya jauh dari kos sehingga antar-jemputmu panjang. Bandingkan 2–3 calon lokasi dengan total biaya yang sama: sewa per bulan, perkiraan air dan listrik, biaya perbaikan awal, dan jarak ke sumber pelanggan Bab 1."
        ],
        "bullets": [
          "Tulis masa sewa, cara bayar (bulanan/tahunan di muka), deposit, dan siapa menanggung perbaikan air/listrik. Sewa tahunan di muka mengubah kebutuhan modal awal secara besar.",
          "Pastikan izin memasang tandon, papan nama, dan saluran pembuangan disebut jelas, supaya tidak jadi sengketa di tengah jalan.",
          "Contoh hitungan blueprint ini memakai sewa Rp2,5 juta/bulan di dalam biaya tetap Rp3,5 juta. Kalau sewamu jauh di atas itu, titik impasmu naik — hitung ulang di Bab 4 sebelum memutuskan.",
          "Jangan tanda tangan karena takut tempat diambil orang. Satu minggu survei tambahan lebih murah daripada setahun sewa di lokasi yang airnya tidak cukup."
        ]
      }
    ],
    "documents": [
      "perawatan-mesin-utilitas-laundry"
    ],
    "checklist": [
      "Ukur debit air dan cek kebutuhan tandon serta filter",
      "Hitung total daya mesin cuci, pengering, dan setrika uap",
      "Cek drainase, ventilasi, dan aturan lingkungan untuk usaha laundry",
      "Bandingkan total biaya sewa + utilitas 2–3 lokasi calon"
    ]
  },
  {
    "title": "Paket Layanan & Harga",
    "subtitle": "Reguler, ekspres, satuan, minimal kilo, dan antar-jemput",
    "summary": "Harga per kilo saja tidak cukup: pelanggan membandingkan kecepatan, hasil setrika, dan kemudahan antar-jemput. Bab ini menyusun paket reguler dan ekspres, harga satuan untuk bed cover dan jas, minimal order, serta aturan garansi cucian yang jelas sejak awal.",
    "sections": [],
    "documents": [
      "formulir-pelanggan-member-laundry",
      "script-wa-laundry"
    ],
    "checklist": [],
    "checklistCount": 4
  },
  {
    "title": "Mesin, Modal & Biaya per Kilo",
    "subtitle": "Kapasitas cuci-kering dan HPP utilitas yang sering bocor",
    "summary": "Modal laundry terkonsentrasi di mesin cuci, pengering, dan setrika uap, sementara biaya jalanannya habis di air, listrik, deterjen, dan gas. Bab ini menghitung kapasitas kilo per hari dari mesin yang dipilih dan biaya per kilo supaya harga jual tidak sekadar meniru pesaing.",
    "sections": [],
    "documents": [
      "perawatan-mesin-utilitas-laundry"
    ],
    "checklist": [],
    "checklistCount": 4
  },
  {
    "title": "Penerimaan & Penandaan",
    "subtitle": "Timbang di depan pelanggan, tag pakaian, dan nota yang jelas",
    "summary": "Sengketa laundry hampir selalu mulai di meja penerimaan: berat dipersoalkan, pakaian tertukar, atau noda lama diklaim baru. Bab ini menyusun cara menimbang di depan pelanggan, memberi tag tiap pakaian, mencatat kondisi khusus, dan menerbitkan nota dari aplikasi Laundry.",
    "sections": [],
    "documents": [
      "sop-terima-timbang-laundry",
      "catatan-pakaian-bermasalah"
    ],
    "checklist": [],
    "checklistCount": 4
  },
  {
    "title": "Alur Cuci, Kering & Setrika",
    "subtitle": "Sortir, dosis deterjen, antrean mesin, dan cek kualitas",
    "summary": "Kualitas laundry ditentukan urutan kerja yang tidak dilompati: sortir warna dan bahan, dosis deterjen sesuai beban, pengeringan tuntas, setrika, lalu cek akhir. Bab ini menyusun alur per batch cucian supaya hasil konsisten dan pakaian tidak tertukar antar pelanggan.",
    "sections": [],
    "documents": [
      "sop-sortir-laundry",
      "sop-cuci-kering-setrika"
    ],
    "checklist": [],
    "checklistCount": 4
  },
  {
    "title": "Packing, Rak & Serah Terima",
    "subtitle": "Label nama, rak per tanggal selesai, dan cek jumlah potong",
    "summary": "Cucian bersih yang salah rak sama buruknya dengan cucian kotor. Bab ini mengatur packing dan parfum, pelabelan nama dan tanggal, susunan rak supaya mudah ditemukan, serta cek jumlah potong dan pembayaran saat serah terima ke pelanggan.",
    "sections": [],
    "documents": [
      "sop-packing-rak-siap-ambil",
      "catatan-pakaian-bermasalah"
    ],
    "checklist": [],
    "checklistCount": 4
  },
  {
    "title": "Antar-Jemput & Pelanggan Berulang",
    "subtitle": "Rute jemput, jadwal WhatsApp, dan langganan kos",
    "summary": "Antar-jemput memperluas radius tanpa membuka cabang, asal rutenya terjadwal dan tidak memakan jam produksi. Bab ini mengatur jadwal jemput per area, format order WhatsApp, penawaran langganan untuk kos dan keluarga, serta cara menjaga pelanggan tetap kembali tiap minggu.",
    "sections": [],
    "documents": [
      "sop-antar-jemput-laundry",
      "script-wa-laundry"
    ],
    "checklist": [],
    "checklistCount": 4
  },
  {
    "title": "Manajemen SDM: Karyawan, Shift & Standar Kerja",
    "subtitle": "Pembagian tugas, target kilo per shift, upah, pelatihan, dan serah terima",
    "summary": "Begitu order melewati kemampuan satu orang, laundry butuh pembagian tugas yang jelas antara penerimaan, produksi, setrika-packing, dan antar-jemput. Bab ini menyusun kebutuhan karyawan per volume kilo, standar kerja tiap posisi, jadwal shift dan upah/bonus per kilo, pelatihan karyawan baru dari SOP alur pakaian, penilaian dari ketepatan waktu dan komplain, pengendalian kas serta nota, sampai serah terima cucian dan kas bila karyawan berhenti. Alat kerjanya tiga dokumen SDM yang dirujuk bab ini: Uraian Tugas & Pembagian Peran, Jadwal Kerja, Upah & Bonus, dan Checklist Pelatihan, Penilaian & Serah Terima Laundry Kiloan.",
    "sections": [],
    "documents": [
      "uraian-tugas-laundry",
      "jadwal-upah-laundry",
      "pelatihan-penilaian-serah-terima-laundry"
    ],
    "checklist": [],
    "checklistCount": 4
  },
  {
    "title": "Perawatan Mesin & Pengendalian Biaya",
    "subtitle": "Filter, servis berkala, dan utilitas per kilo yang terpantau",
    "summary": "Mesin yang berhenti di hari ramai menghapus keuntungan seminggu. Bab ini menyusun perawatan berkala mesin cuci, pengering, dan setrika uap, pemantauan biaya air dan listrik per kilo, serta dana cadangan perbaikan supaya kerusakan tidak dibayar dari modal bahan.",
    "sections": [],
    "documents": [
      "perawatan-mesin-utilitas-laundry"
    ],
    "checklist": [],
    "checklistCount": 4
  },
  {
    "title": "Target 90 Hari & Ekspansi Kapasitas",
    "subtitle": "BEP kilo per hari, KPI layanan, dan kapan tambah mesin",
    "summary": "Tiga bulan pertama membuktikan apakah volume kilo dan ketepatan waktu cukup menutup sewa dan utilitas. Bab penutup ini menyusun target bertahap, KPI mingguan seperti kilo per hari dan komplain, serta patokan data untuk menambah mesin, karyawan, atau jam operasional.",
    "sections": [],
    "documents": [
      "catatan-pakaian-bermasalah"
    ],
    "checklist": [],
    "checklistCount": 4
  }
];
