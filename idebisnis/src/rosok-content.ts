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

export const ROSOK_CHAPTERS: FullChapter[] = [
  {
    "title": "Peta Barang & Harga Pengepul",
    "subtitle": "Jenis barang bernilai dan selisih harga beli–jualnya",
    "summary": "Usaha rosok untung dari selisih harga beli di lapak dan harga jual ke pengepul besar, per jenis barang. Bab ini memetakan jenis yang bernilai di daerahmu — besi, kardus, plastik, botol, logam campuran — dan harga pengepul terbaru sebagai patokan harga beli ke warga.",
    "sections": [
      {
        "heading": "Uangnya ada di selisih, bukan di kilo saja",
        "paragraphs": [
          "Lapak rosok membeli barang bekas per kilo dari warga, memilahnya per jenis, lalu menjualnya ke pengepul besar dengan harga per kilo yang lebih tinggi. Selisih harga beli dan harga jual itulah penghasilan lapak — sesudah dipotong ongkos angkut, karung, bensin jemput, dan upah memilah.",
          "Artinya kilo banyak belum tentu untung. Seratus kilo kardus yang dibeli terlalu mahal bisa kalah dari lima puluh kilo besi yang dibeli dengan selisih sehat. Karena itu urutan kerjanya dibalik dari yang biasa dibayangkan orang: tanya dulu harga jual ke pengepul, baru tetapkan harga beli ke warga. Harga beli yang ditetapkan tanpa tahu harga pengepul adalah tebakan."
        ],
        "bullets": [
          "Harga jual ke pengepul berubah mengikuti kebutuhan pabrik daur ulang dan peleburan; minggu ini dan bulan depan bisa beda.",
          "Harga beli ke warga harus selalu di bawah harga pengepul, dengan jarak cukup untuk ongkos dan risiko harga turun saat stok belum terjual.",
          "Jenis barang menentukan selisih: logam bernilai tinggi selisih rupiahnya besar per kilo, kardus dan plastik campur selisihnya tipis dan butuh volume."
        ]
      },
      {
        "heading": "Jenis barang yang biasanya bernilai",
        "paragraphs": [
          "Tidak semua barang bekas laku. Yang hampir selalu dicari pengepul: besi dan logam, kardus dan kertas, botol plastik bening, plastik keras, dan botol kaca utuh. Di luar itu, tiap pengepul punya daftarnya sendiri — ada yang menerima minyak jelantah, aki bekas, atau elektronik rusak, ada yang tidak.",
          "Sebagai gambaran awal saja, daftar harga beli bank sampah dan lapak yang teramati dari beberapa daerah saat panduan ini disusun berkisar: kardus ±Rp700–1.800/kg, botol plastik bening terpilah ±Rp1.500–3.500/kg, besi campur ±Rp1.500–4.700/kg tergantung tebal-tipisnya, dan aluminium jauh di atas itu. Rentangnya lebar karena daerah, grade, dan kebersihan barang memang membuat harga beda jauh. Angka ini bukan harga daerahmu — pakai hanya untuk tahu urutan nilainya, lalu survei sendiri."
        ],
        "bullets": [
          "Besi tebal/padat dihargai lebih tinggi dari besi tipis, seng, dan kaleng — ketebalan dan karat menentukan grade.",
          "Botol plastik bening bersih tanpa tutup dan label dihargai lebih tinggi dari botol campur kotor.",
          "Kardus kering terlipat dihargai lebih tinggi dari kardus basah; air menambah berat sesaat tapi menurunkan harga dan merusak stok lain.",
          "Tembaga, kuningan, dan aluminium nilainya per kilo berkali lipat besi — simpan terpisah dan terkunci sejak hari pertama."
        ],
        "note": "Jangan menempel harga contoh dari internet di papan lapakmu. Papan harga hanya boleh berisi harga yang sanggup kamu bayar hari itu, dihitung dari harga pengepulmu sendiri."
      },
      {
        "heading": "Survei dua pengepul sebelum buka",
        "paragraphs": [
          "Datangi minimal dua pengepul besar terdekat — bukan lewat chat saja kalau bisa, karena kamu perlu melihat timbangannya, cara mereka menilai grade, dan syarat minimal muatan. Tanyakan harga per jenis hari itu, apakah harga beda untuk muatan besar, siapa yang menanggung ongkos angkut, dan bagaimana pembayaran dilakukan: tunai saat bongkar, atau tempo beberapa hari.",
          "Catat tanggal setiap harga yang kamu terima. Harga pengepul yang tidak bertanggal akan menyesatkanmu sebulan kemudian, saat harga sudah bergerak tapi kamu masih memakai patokan lama untuk membeli dari warga."
        ],
        "bullets": [
          "Tanya jenis apa saja yang diterima dan yang ditolak, termasuk batas kotor/basah yang masih diterima.",
          "Tanya minimal kilo per pengiriman dan apakah mereka mau menjemput, atau kamu yang mengantar.",
          "Tanya potongan yang biasa dikenakan: karat, tanah menempel, campuran jenis lain, atau selisih timbangan.",
          "Simpan nomor WA penanggung jawab harga di tiap pengepul; harga dicek ulang sebelum setiap penjualan besar."
        ]
      },
      {
        "heading": "Menghitung selisih bersih per kilo (contoh)",
        "paragraphs": [
          "Contoh hitungan panduan ini memakai rata-rata campuran: harga beli rata-rata Rp3.200/kg, ditambah karung/tali Rp100 dan ongkos jemput-angkut-pilah Rp500, jadi biaya total Rp3.800/kg. Bila rata-rata harga jual ke pengepul Rp5.000/kg, sisanya Rp1.200/kg atau margin 24% — di dalam rentang kartu katalog 20–40%. Ini contoh campuran yang di dalamnya ada logam bernilai; lapak yang isinya kebanyakan kardus dan plastik campur rata-ratanya akan lebih rendah, dan itu normal, bukan tanda usaha gagal.",
          "Yang wajib kamu hitung sendiri adalah selisih bersih per jenis: harga pengepul jenis itu, dikurangi harga belimu, dikurangi ongkos per kilo. Jenis yang selisih bersihnya negatif atau sangat tipis jangan dibeli dulu, seberapa pun banyak warga yang menawarkannya — kecuali kamu punya alasan jelas, misalnya menarik pemasok yang juga membawa jenis bernilai."
        ],
        "bullets": [
          "Selisih bersih = harga jual pengepul − harga beli warga − ongkos per kilo (angkut, karung, bensin, pilah).",
          "Sisakan jarak aman untuk harga turun: stok yang kamu beli hari ini dijual beberapa hari lagi dengan harga yang belum tentu sama.",
          "Perbarui hitungan tiap harga pengepul berubah; papan harga beli ikut berubah hari yang sama (dokumen Papan Harga Beli Harian)."
        ],
        "note": "Dokumen bab ini: Papan Harga Beli Harian Rosok dan Formulir Jual ke Pengepul & Selisih Timbangan. Isi worksheet bab ini dari hasil survei dua pengepulmu, bukan dari contoh di atas."
      }
    ],
    "documents": [
      "papan-harga-beli-rosok",
      "formulir-jual-pengepul"
    ],
    "checklist": [
      "Daftar jenis barang yang diterima pengepul besar terdekat",
      "Catat harga jual ke pengepul per jenis barang",
      "Tetapkan harga beli awal per jenis dengan selisih yang aman",
      "Bandingkan harga 2 pengepul besar dan catat tanggal harga berlaku",
      "Hitung selisih bersih per kilo sesudah ongkos angkut untuk 5 jenis utama"
    ]
  },
  {
    "title": "Lapak, Timbangan & Modal Tunai",
    "subtitle": "Lokasi, bak pilah, keamanan stok, dan uang beli harian",
    "summary": "Lapak rosok butuh tempat yang mudah dijangkau penjual, ruang memilah dan menyimpan per jenis, timbangan yang akurat, dan modal tunai yang siap setiap hari. Bab ini menyusun kebutuhan lapak awal dan besarnya modal berputar supaya kamu tidak kehabisan uang saat barang bagus datang.",
    "sections": [
      {
        "heading": "Lahan: cukup, bisa dimasuki kendaraan, tidak mengganggu tetangga",
        "paragraphs": [
          "Lapak awal tidak harus besar, tapi harus punya empat area yang tidak saling menabrak: area terima dan timbang di depan, area pilah, area simpan per jenis, dan jalan kendaraan angkut masuk-keluar. Kardus dan kertas butuh atap atau terpal; besi dan logam bernilai butuh tempat terkunci. Patokan kasar lapak awal yang masih nyaman bekerja adalah lahan puluhan sampai ±200 m² — di bawah itu, stok cepat menumpuk dan memilah jadi sulit; jauh di atas itu, sewanya biasanya memakan selisih harga.",
          "Harga sewa lahan sangat tergantung daerah dan posisi jalan, jadi panduan ini tidak memberi angka sewa patokan. Yang bisa kamu pegang: bandingkan minimal tiga calon lahan, dan hitung sewa per bulan terhadap biaya tetapmu. Pada contoh hitungan panduan ini biaya tetap Rp1.500.000/bulan — sewa yang jauh di atas separuh angka itu membuat titik impas naik tajam, kecuali volume kilomu memang besar."
        ],
        "bullets": [
          "Akses pikap/truk kecil sampai dekat area simpan; menggotong barang jauh setiap hari memakan tenaga dan waktu.",
          "Tidak banjir dan tidak becek berkepanjangan: kardus, kertas, dan plastik rusak nilainya kena air.",
          "Jauh dari sumber api dan punya jarak aman dari rumah tetangga; tumpukan kardus-plastik mudah terbakar dan baunya bisa memicu protes.",
          "Tanyakan izin lingkungan/RT-RW dan aturan daerah setempat sebelum sewa ditandatangani, bukan sesudah barang menumpuk.",
          "Perjanjian sewa tertulis: lama sewa, kenaikan harga, siapa memperbaiki atap/pagar, dan berapa lama waktu kosongkan lahan bila tidak diperpanjang."
        ]
      },
      {
        "heading": "Alat awal yang wajib, yang bisa menyusul",
        "paragraphs": [
          "Alat penentu kepercayaan adalah timbangan. Timbangan duduk atau gantung yang akurat dan bisa dilihat penjual lebih penting daripada kendaraan sendiri. Sesudah itu: bak dan karung pilah berlabel, terpal, magnet untuk memisahkan besi dari logam lain, alat potong dasar, sarung tangan dan sepatu kerja, serta papan harga.",
          "Kendaraan jemput bisa mulai dari gerobak, motor roda tiga, atau pikap sewaan per trip. Membeli kendaraan di awal sering mengunci modal yang seharusnya berputar untuk membeli barang — padahal baranglah yang menghasilkan selisih harga."
        ],
        "bullets": [
          "Wajib awal: timbangan akurat, bak/karung pilah, terpal, magnet, alat potong dasar, APD, papan harga, nota beli.",
          "Menyusul sesuai volume: timbangan kedua, alat pres/pemadat kardus-plastik, kendaraan sendiri, gudang tertutup penuh.",
          "Setiap alat yang dibeli dari modal awal dicatat harganya; alat bukan stok, jangan dicampur ke modal beli barang."
        ]
      },
      {
        "heading": "Modal awal dan modal berputar itu beda kantong",
        "paragraphs": [
          "Kartu katalog menyebut modal Rp5–15 juta, dengan contoh hitungan Rp10 juta. Contoh alokasi Rp10 juta itu bisa terlihat seperti ini: modal tunai untuk membeli barang Rp5 juta, timbangan ±Rp1,2 juta, bak/karung/terpal ±Rp800 ribu, alat potong, magnet, dan APD ±Rp700 ribu, papan harga, nota, dan rak ±Rp500 ribu, uang muka/deposit lahan ±Rp1,3 juta, dan cadangan ±Rp500 ribu. Ini alokasi contoh supaya totalnya terlihat, bukan daftar harga pasar — harga alat dan lahan di daerahmu bisa beda, susun ulang dari surveimu.",
          "Kantong terpenting adalah modal tunai berputar: uang yang keluar hari ini untuk membeli barang, kembali beberapa hari lagi sesudah stok dijual ke pengepul. Kalau kantong ini habis untuk sewa tahunan atau kendaraan, lapak berhenti membeli justru saat warga datang membawa barang — dan pemasok yang sekali ditolak karena tidak ada uang sering tidak kembali."
        ],
        "bullets": [
          "Pisahkan tiga kantong: modal alat/lahan, modal tunai beli barang, dan uang pribadi. Jangan saling pinjam tanpa catatan.",
          "Besar modal tunai harian dihitung dari target kilo masuk x harga beli rata-rata; contoh target 200 kg x Rp3.200 = Rp640 ribu keluar per hari sebelum stok terjual.",
          "Jadwal jual ke pengepul menentukan berapa hari modal tertahan di stok; makin lama stok menunggu, makin besar modal berputar yang dibutuhkan."
        ]
      },
      {
        "heading": "Biaya tetap dan dua label titik impas",
        "paragraphs": [
          "Biaya tetap adalah biaya yang tetap keluar walau lapak sepi: contoh panduan ini Rp1.500.000/bulan, misalnya sewa lapak kecil, listrik/air/internet, perawatan timbangan dan alat, iuran keamanan/kebersihan, dan cadangan. Upah pekerja tetap belum termasuk di contoh ini — kalau kamu memakai pekerja tetap, tambahkan upahnya ke biaya tetap dan hitung ulang, jangan memakai angka contoh apa adanya.",
          "Dengan sisa contoh Rp1.200/kg, ada dua angka titik impas yang harus dibedakan labelnya. Pertama, BEP biaya tetap saja: Rp1.500.000 dibagi Rp1.200 = 1.250 kg/bulan, atau ±42 kg/hari bila dihitung 30 hari seperti Kalkulator Untung, dan ±48 kg/hari bila lapak buka 26 hari. Di titik ini lapak menutup biaya tetapnya, tapi pemilik belum dapat penghasilan. Kedua, BEP + gaji pemilik contoh Rp3 juta: Rp4.500.000 dibagi Rp1.200 = 3.750 kg/bulan, atau 125 kg/hari pada 30 hari dan ±144 kg/hari pada 26 hari buka. Angka BEP di kartu katalog, ±150 kg/hari, adalah pembulatan aman dari label kedua ini."
        ],
        "bullets": [
          "BEP biaya tetap saja menjawab: berapa kilo supaya lapak tidak rugi operasional.",
          "BEP + gaji pemilik menjawab: berapa kilo supaya lapak menghidupi pemiliknya pada target gaji contoh.",
          "Kalau sisa per kilomu lebih tipis, titik impas naik cepat: sisa Rp800/kg membuat BEP + gaji contoh menjadi ±216 kg/hari (26 hari); sisa Rp1.600/kg menurunkannya ke ±108 kg/hari.",
          "Ganti gaji contoh Rp3 juta dengan kebutuhanmu sendiri di worksheet; titik impasmu mengikuti angka itu."
        ],
        "note": "Dokumen bab ini: Catatan Modal Tunai & Pembelian Harian dan SOP Simpan Barang & Keselamatan Lapak. Dua label BEP ini dipakai konsisten sampai Bab 8."
      }
    ],
    "documents": [
      "catatan-modal-tunai-rosok",
      "sop-simpan-keselamatan-lapak"
    ],
    "checklist": [
      "Pilih lokasi lapak yang mudah dijangkau warga dan kendaraan angkut",
      "Siapkan timbangan, bak pilah, karung, dan alat potong dasar",
      "Hitung modal tunai harian untuk membeli barang",
      "Bandingkan 3 calon lahan: luas, akses kendaraan, sewa, dan izin lingkungan sekitar",
      "Susun rincian modal awal dalam rentang kartu dan pisahkan modal tunai berputar"
    ]
  },
  {
    "title": "Sumber Barang & Jemput Bola",
    "subtitle": "Warga, bengkel, warung, dan rute jemput yang terjadwal",
    "summary": "Barang tidak datang sendiri: pemasok tetap seperti bengkel, warung, kantor, dan warga yang rutin bersih-bersih adalah sumber volume. Bab ini memetakan sumber barang di sekitar lapak, menyusun rute dan jadwal jemput, serta cara menjaga pemasok tetap menjual ke lapakmu.",
    "sections": [],
    "documents": [
      "script-wa-rosok",
      "formulir-nasabah-bank-sampah"
    ],
    "checklist": [],
    "checklistCount": 4
  },
  {
    "title": "Pilah & Nilai per Jenis",
    "subtitle": "Grade besi, plastik, kardus, dan logam yang menentukan harga",
    "summary": "Barang campuran dihargai murah; barang terpilah bersih dihargai jauh lebih baik. Bab ini membahas cara memilah dan menilai tiap jenis — termasuk kontaminasi yang menurunkan harga, barang yang harus ditolak, dan pemadatan sederhana yang menghemat ongkos angkut.",
    "sections": [],
    "documents": [
      "standar-pilah-rosok"
    ],
    "checklist": [],
    "checklistCount": 5
  },
  {
    "title": "Timbang Transparan & Catatan Masuk",
    "subtitle": "Kalibrasi timbangan, nota beli, dan asal barang",
    "summary": "Kepercayaan penjual dibangun di timbangan: berat yang terlihat, harga per kilo yang jelas, dan nota yang rapi. Bab ini mengatur cara menimbang di depan penjual, mencatat barang masuk di aplikasi Rosok, dan menanyakan asal barang yang mencurigakan sebelum dibeli.",
    "sections": [],
    "documents": [
      "sop-terima-timbang-rosok",
      "papan-harga-beli-rosok"
    ],
    "checklist": [],
    "checklistCount": 4
  },
  {
    "title": "Simpan, Padatkan & Jual ke Pengepul",
    "subtitle": "Stok maksimum, ongkos angkut, dan timing harga",
    "summary": "Stok yang menumpuk terlalu lama mengunci modal dan berisiko turun harga. Bab ini mengatur batas stok per jenis sebelum diangkut, cara memadatkan dan memuat barang, negosiasi dengan pengepul, serta membaca kapan menjual sekarang lebih baik daripada menunggu harga naik.",
    "sections": [],
    "documents": [
      "sop-simpan-keselamatan-lapak",
      "formulir-jual-pengepul"
    ],
    "checklist": [],
    "checklistCount": 4
  },
  {
    "title": "Kas, Risiko, Keamanan & SDM Lapak",
    "subtitle": "Modal berputar, barang curian, APD, dan mengelola pekerja lapak",
    "summary": "Risiko rosok bukan cuma harga turun: barang curian yang ikut terbeli, kecelakaan kerja saat memotong besi, dan tumpukan kardus-plastik yang mudah terbakar. Bab ini mengatur pengendalian kas harian, penolakan barang mencurigakan, alat pelindung diri, dan keamanan lapak, sekaligus manajemen SDM-nya: pembagian peran penimbang–pekerja pilah–pekerja angkut/jemput, upah per hari atau per kilo pilah bersih, pelatihan grade dan keselamatan, penilaian dari kilo terpilah dan selisih timbangan, sampai serah terima stok dan modal tunai bila pekerja berhenti. Alat kerjanya dokumen Catatan Modal Tunai & Pembelian Harian dan tiga dokumen SDM yang dirujuk bab ini.",
    "sections": [],
    "documents": [
      "catatan-modal-tunai-rosok",
      "uraian-tugas-rosok",
      "jadwal-upah-rosok",
      "pelatihan-penilaian-serah-terima-rosok"
    ],
    "checklist": [],
    "checklistCount": 5
  },
  {
    "title": "Target 90 Hari & Naik Kelas",
    "subtitle": "Kilo per hari, margin per kilo, dan pemasok tetap",
    "summary": "Tiga bulan pertama membuktikan volume dan selisih harga cukup menghidupi lapak. Bab penutup ini menyusun target kilo per hari, membaca margin per kilo per jenis, dan patokan data untuk naik kelas: kendaraan sendiri, lapak lebih besar, atau langsung menjual ke pabrik.",
    "sections": [],
    "documents": [
      "formulir-jual-pengepul",
      "formulir-nasabah-bank-sampah"
    ],
    "checklist": [],
    "checklistCount": 4
  }
];
