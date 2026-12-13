/* DRAF LENGKAP Agen Rosok & Bank Sampah — siap builder (2026-12-12).
   Belum terpasang ke preview/App/repo; tidak ada publikasi/push/deploy.
   Saat builder memasang sebagai src/rosok-content.ts, import di bawah
   tetap "./snack-box-content" bila sejajar.
   Title/subtitle/summary/documents persis outline blueprint-chapters.ts
   entri "rosok-lapak". Checklist: 27 item lama dipertahankan urutannya,
   item baru DITAMBAH DI AKHIR bab (kunci progress lama tidak bergeser)
   menjadi 36 item, counts [5,5,4,5,4,4,5,4]. Builder WAJIB menyinkronkan
   CHECKLIST_COUNTS server + allowlist worksheet sebelum tayang.
   Bab 7 mempertahankan + memperdalam 2 section SDM outline, ditambah
   2 section kas/risiko. Total 8 bab x 4 section = 32 section.

   ANGKA — KONSISTENSI KATALOG–MATERI–KALKULATOR (tanpa janji hasil):
   Kartu katalog data.ts: modal Rp5–15 jt, margin 20–40%,
   BEP ±150 kg/hari, balik modal 4–8 bulan.
   Preset Kalkulator Untung data.ts: harga beli rata-rata contoh
   Rp3.200/kg + karung/tali Rp100 + angkut/jemput/pilah Rp500
   = biaya Rp3.800/kg; harga jual rata-rata contoh Rp5.000/kg;
   sisa Rp1.200/kg (margin 24%, di dalam rentang kartu 20–40%);
   target 200 kg/hari, biaya tetap Rp1.500.000/bulan, modal Rp10 jt.
   "Rata-rata" = rata-rata tertimbang campuran jenis contoh (termasuk
   logam bernilai), BUKAN harga tiap jenis. Lapak yang isinya dominan
   kardus/plastik rata-ratanya jauh di bawah Rp5.000/kg.
   BEP DUA LABEL (definisi ditulis apa adanya di materi):
   - BEP biaya tetap saja: 1.500.000 / 1.200 = 1.250 kg/bulan
     = ±42 kg/hari (30 hari, cara kalkulator) atau ±48 kg/hari
     (26 hari buka). Belum ada gaji pemilik di dalamnya.
   - BEP + gaji pemilik contoh Rp3 jt: 4.500.000 / 1.200
     = 3.750 kg/bulan = 125 kg/hari (30 hari) atau ±144 kg/hari
     (26 hari buka). Angka kartu ±150 kg/hari adalah pembulatan
     aman dari label kedua ini, menyisakan ruang selisih timbang
     dan susut — bukan angka ketiga yang berdiri sendiri.
   Balik modal kartu 4–8 bulan = rentang skenario naik bertahap
   (Bab 8), bukan hasil preset kalkulator: kalkulator pada target
   penuh 200 kg/hari sejak hari pertama memberi laba Rp5,7 jt/bulan
   sebelum gaji pemilik (balik ±1,8 bulan) — itu skenario kertas,
   bukan janji, dan materi menyebut bedanya terang-terangan.
   Harga per jenis di Bab 1 adalah rentang daftar harga beli
   bank sampah/lapak yang teramati dari beberapa daerah saat
   register disusun (12 Des 2026), bukan harga daerah pembaca dan
   bukan harga jual ke pengepul. Harga pengepul bergerak mengikuti
   pabrik; pembaca wajib menanyakan harga hari itu ke minimal
   2 pengepul sebelum menetapkan harga beli. */

import type { FullChapter } from "./snack-box-content";

export const ROSOK_CHAPTERS: FullChapter[] = [
  {
    title: "Peta Barang & Harga Pengepul",
    subtitle: "Jenis barang bernilai dan selisih harga beli–jualnya",
    summary:
      "Usaha rosok untung dari selisih harga beli di lapak dan harga jual ke pengepul besar, per jenis barang. Bab ini memetakan jenis yang bernilai di daerahmu — besi, kardus, plastik, botol, logam campuran — dan harga pengepul terbaru sebagai patokan harga beli ke warga.",
    sections: [
      {
        heading: "Uangnya ada di selisih, bukan di kilo saja",
        paragraphs: [
          "Lapak rosok membeli barang bekas per kilo dari warga, memilahnya per jenis, lalu menjualnya ke pengepul besar dengan harga per kilo yang lebih tinggi. Selisih harga beli dan harga jual itulah penghasilan lapak — sesudah dipotong ongkos angkut, karung, bensin jemput, dan upah memilah.",
          "Artinya kilo banyak belum tentu untung. Seratus kilo kardus yang dibeli terlalu mahal bisa kalah dari lima puluh kilo besi yang dibeli dengan selisih sehat. Karena itu urutan kerjanya dibalik dari yang biasa dibayangkan orang: tanya dulu harga jual ke pengepul, baru tetapkan harga beli ke warga. Harga beli yang ditetapkan tanpa tahu harga pengepul adalah tebakan.",
        ],
        bullets: [
          "Harga jual ke pengepul berubah mengikuti kebutuhan pabrik daur ulang dan peleburan; minggu ini dan bulan depan bisa beda.",
          "Harga beli ke warga harus selalu di bawah harga pengepul, dengan jarak cukup untuk ongkos dan risiko harga turun saat stok belum terjual.",
          "Jenis barang menentukan selisih: logam bernilai tinggi selisih rupiahnya besar per kilo, kardus dan plastik campur selisihnya tipis dan butuh volume.",
        ],
      },
      {
        heading: "Jenis barang yang biasanya bernilai",
        paragraphs: [
          "Tidak semua barang bekas laku. Yang hampir selalu dicari pengepul: besi dan logam, kardus dan kertas, botol plastik bening, plastik keras, dan botol kaca utuh. Di luar itu, tiap pengepul punya daftarnya sendiri — ada yang menerima minyak jelantah, aki bekas, atau elektronik rusak, ada yang tidak.",
          "Sebagai gambaran awal saja, daftar harga beli bank sampah dan lapak yang teramati dari beberapa daerah saat panduan ini disusun berkisar: kardus ±Rp700–1.800/kg, botol plastik bening terpilah ±Rp1.500–3.500/kg, besi campur ±Rp1.500–4.700/kg tergantung tebal-tipisnya, dan aluminium jauh di atas itu. Rentangnya lebar karena daerah, grade, dan kebersihan barang memang membuat harga beda jauh. Angka ini bukan harga daerahmu — pakai hanya untuk tahu urutan nilainya, lalu survei sendiri.",
        ],
        bullets: [
          "Besi tebal/padat dihargai lebih tinggi dari besi tipis, seng, dan kaleng — ketebalan dan karat menentukan grade.",
          "Botol plastik bening bersih tanpa tutup dan label dihargai lebih tinggi dari botol campur kotor.",
          "Kardus kering terlipat dihargai lebih tinggi dari kardus basah; air menambah berat sesaat tapi menurunkan harga dan merusak stok lain.",
          "Tembaga, kuningan, dan aluminium nilainya per kilo berkali lipat besi — simpan terpisah dan terkunci sejak hari pertama.",
        ],
        note: "Jangan menempel harga contoh dari internet di papan lapakmu. Papan harga hanya boleh berisi harga yang sanggup kamu bayar hari itu, dihitung dari harga pengepulmu sendiri.",
      },
      {
        heading: "Survei dua pengepul sebelum buka",
        paragraphs: [
          "Datangi minimal dua pengepul besar terdekat — bukan lewat chat saja kalau bisa, karena kamu perlu melihat timbangannya, cara mereka menilai grade, dan syarat minimal muatan. Tanyakan harga per jenis hari itu, apakah harga beda untuk muatan besar, siapa yang menanggung ongkos angkut, dan bagaimana pembayaran dilakukan: tunai saat bongkar, atau tempo beberapa hari.",
          "Catat tanggal setiap harga yang kamu terima. Harga pengepul yang tidak bertanggal akan menyesatkanmu sebulan kemudian, saat harga sudah bergerak tapi kamu masih memakai patokan lama untuk membeli dari warga.",
        ],
        bullets: [
          "Tanya jenis apa saja yang diterima dan yang ditolak, termasuk batas kotor/basah yang masih diterima.",
          "Tanya minimal kilo per pengiriman dan apakah mereka mau menjemput, atau kamu yang mengantar.",
          "Tanya potongan yang biasa dikenakan: karat, tanah menempel, campuran jenis lain, atau selisih timbangan.",
          "Simpan nomor WA penanggung jawab harga di tiap pengepul; harga dicek ulang sebelum setiap penjualan besar.",
        ],
      },
      {
        heading: "Menghitung selisih bersih per kilo (contoh)",
        paragraphs: [
          "Contoh hitungan panduan ini memakai rata-rata campuran: harga beli rata-rata Rp3.200/kg, ditambah karung/tali Rp100 dan ongkos jemput-angkut-pilah Rp500, jadi biaya total Rp3.800/kg. Bila rata-rata harga jual ke pengepul Rp5.000/kg, sisanya Rp1.200/kg atau margin 24% — di dalam rentang kartu katalog 20–40%. Ini contoh campuran yang di dalamnya ada logam bernilai; lapak yang isinya kebanyakan kardus dan plastik campur rata-ratanya akan lebih rendah, dan itu normal, bukan tanda usaha gagal.",
          "Yang wajib kamu hitung sendiri adalah selisih bersih per jenis: harga pengepul jenis itu, dikurangi harga belimu, dikurangi ongkos per kilo. Jenis yang selisih bersihnya negatif atau sangat tipis jangan dibeli dulu, seberapa pun banyak warga yang menawarkannya — kecuali kamu punya alasan jelas, misalnya menarik pemasok yang juga membawa jenis bernilai.",
        ],
        bullets: [
          "Selisih bersih = harga jual pengepul − harga beli warga − ongkos per kilo (angkut, karung, bensin, pilah).",
          "Sisakan jarak aman untuk harga turun: stok yang kamu beli hari ini dijual beberapa hari lagi dengan harga yang belum tentu sama.",
          "Perbarui hitungan tiap harga pengepul berubah; papan harga beli ikut berubah hari yang sama (dokumen Papan Harga Beli Harian).",
        ],
        note: "Dokumen bab ini: Papan Harga Beli Harian Rosok dan Formulir Jual ke Pengepul & Selisih Timbangan. Isi worksheet bab ini dari hasil survei dua pengepulmu, bukan dari contoh di atas.",
      },
    ],
    documents: ["papan-harga-beli-rosok", "formulir-jual-pengepul"],
    checklist: [
      "Daftar jenis barang yang diterima pengepul besar terdekat",
      "Catat harga jual ke pengepul per jenis barang",
      "Tetapkan harga beli awal per jenis dengan selisih yang aman",
      "Bandingkan harga 2 pengepul besar dan catat tanggal harga berlaku",
      "Hitung selisih bersih per kilo sesudah ongkos angkut untuk 5 jenis utama",
    ],
  },
  {
    title: "Lapak, Timbangan & Modal Tunai",
    subtitle: "Lokasi, bak pilah, keamanan stok, dan uang beli harian",
    summary:
      "Lapak rosok butuh tempat yang mudah dijangkau penjual, ruang memilah dan menyimpan per jenis, timbangan yang akurat, dan modal tunai yang siap setiap hari. Bab ini menyusun kebutuhan lapak awal dan besarnya modal berputar supaya kamu tidak kehabisan uang saat barang bagus datang.",
    sections: [
      {
        heading: "Lahan: cukup, bisa dimasuki kendaraan, tidak mengganggu tetangga",
        paragraphs: [
          "Lapak awal tidak harus besar, tapi harus punya empat area yang tidak saling menabrak: area terima dan timbang di depan, area pilah, area simpan per jenis, dan jalan kendaraan angkut masuk-keluar. Kardus dan kertas butuh atap atau terpal; besi dan logam bernilai butuh tempat terkunci. Patokan kasar lapak awal yang masih nyaman bekerja adalah lahan puluhan sampai ±200 m² — di bawah itu, stok cepat menumpuk dan memilah jadi sulit; jauh di atas itu, sewanya biasanya memakan selisih harga.",
          "Harga sewa lahan sangat tergantung daerah dan posisi jalan, jadi panduan ini tidak memberi angka sewa patokan. Yang bisa kamu pegang: bandingkan minimal tiga calon lahan, dan hitung sewa per bulan terhadap biaya tetapmu. Pada contoh hitungan panduan ini biaya tetap Rp1.500.000/bulan — sewa yang jauh di atas separuh angka itu membuat titik impas naik tajam, kecuali volume kilomu memang besar.",
        ],
        bullets: [
          "Akses pikap/truk kecil sampai dekat area simpan; menggotong barang jauh setiap hari memakan tenaga dan waktu.",
          "Tidak banjir dan tidak becek berkepanjangan: kardus, kertas, dan plastik rusak nilainya kena air.",
          "Jauh dari sumber api dan punya jarak aman dari rumah tetangga; tumpukan kardus-plastik mudah terbakar dan baunya bisa memicu protes.",
          "Tanyakan izin lingkungan/RT-RW dan aturan daerah setempat sebelum sewa ditandatangani, bukan sesudah barang menumpuk.",
          "Perjanjian sewa tertulis: lama sewa, kenaikan harga, siapa memperbaiki atap/pagar, dan berapa lama waktu kosongkan lahan bila tidak diperpanjang.",
        ],
      },
      {
        heading: "Alat awal yang wajib, yang bisa menyusul",
        paragraphs: [
          "Alat penentu kepercayaan adalah timbangan. Timbangan duduk atau gantung yang akurat dan bisa dilihat penjual lebih penting daripada kendaraan sendiri. Sesudah itu: bak dan karung pilah berlabel, terpal, magnet untuk memisahkan besi dari logam lain, alat potong dasar, sarung tangan dan sepatu kerja, serta papan harga.",
          "Kendaraan jemput bisa mulai dari gerobak, motor roda tiga, atau pikap sewaan per trip. Membeli kendaraan di awal sering mengunci modal yang seharusnya berputar untuk membeli barang — padahal baranglah yang menghasilkan selisih harga.",
        ],
        bullets: [
          "Wajib awal: timbangan akurat, bak/karung pilah, terpal, magnet, alat potong dasar, APD, papan harga, nota beli.",
          "Menyusul sesuai volume: timbangan kedua, alat pres/pemadat kardus-plastik, kendaraan sendiri, gudang tertutup penuh.",
          "Setiap alat yang dibeli dari modal awal dicatat harganya; alat bukan stok, jangan dicampur ke modal beli barang.",
        ],
      },
      {
        heading: "Modal awal dan modal berputar itu beda kantong",
        paragraphs: [
          "Kartu katalog menyebut modal Rp5–15 juta, dengan contoh hitungan Rp10 juta. Contoh alokasi Rp10 juta itu bisa terlihat seperti ini: modal tunai untuk membeli barang Rp5 juta, timbangan ±Rp1,2 juta, bak/karung/terpal ±Rp800 ribu, alat potong, magnet, dan APD ±Rp700 ribu, papan harga, nota, dan rak ±Rp500 ribu, uang muka/deposit lahan ±Rp1,3 juta, dan cadangan ±Rp500 ribu. Ini alokasi contoh supaya totalnya terlihat, bukan daftar harga pasar — harga alat dan lahan di daerahmu bisa beda, susun ulang dari surveimu.",
          "Kantong terpenting adalah modal tunai berputar: uang yang keluar hari ini untuk membeli barang, kembali beberapa hari lagi sesudah stok dijual ke pengepul. Kalau kantong ini habis untuk sewa tahunan atau kendaraan, lapak berhenti membeli justru saat warga datang membawa barang — dan pemasok yang sekali ditolak karena tidak ada uang sering tidak kembali.",
        ],
        bullets: [
          "Pisahkan tiga kantong: modal alat/lahan, modal tunai beli barang, dan uang pribadi. Jangan saling pinjam tanpa catatan.",
          "Besar modal tunai harian dihitung dari target kilo masuk x harga beli rata-rata; contoh target 200 kg x Rp3.200 = Rp640 ribu keluar per hari sebelum stok terjual.",
          "Jadwal jual ke pengepul menentukan berapa hari modal tertahan di stok; makin lama stok menunggu, makin besar modal berputar yang dibutuhkan.",
        ],
      },
      {
        heading: "Biaya tetap dan dua label titik impas",
        paragraphs: [
          "Biaya tetap adalah biaya yang tetap keluar walau lapak sepi: contoh panduan ini Rp1.500.000/bulan, misalnya sewa lapak kecil, listrik/air/internet, perawatan timbangan dan alat, iuran keamanan/kebersihan, dan cadangan. Upah pekerja tetap belum termasuk di contoh ini — kalau kamu memakai pekerja tetap, tambahkan upahnya ke biaya tetap dan hitung ulang, jangan memakai angka contoh apa adanya.",
          "Dengan sisa contoh Rp1.200/kg, ada dua angka titik impas yang harus dibedakan labelnya. Pertama, BEP biaya tetap saja: Rp1.500.000 dibagi Rp1.200 = 1.250 kg/bulan, atau ±42 kg/hari bila dihitung 30 hari seperti Kalkulator Untung, dan ±48 kg/hari bila lapak buka 26 hari. Di titik ini lapak menutup biaya tetapnya, tapi pemilik belum dapat penghasilan. Kedua, BEP + gaji pemilik contoh Rp3 juta: Rp4.500.000 dibagi Rp1.200 = 3.750 kg/bulan, atau 125 kg/hari pada 30 hari dan ±144 kg/hari pada 26 hari buka. Angka BEP di kartu katalog, ±150 kg/hari, adalah pembulatan aman dari label kedua ini.",
        ],
        bullets: [
          "BEP biaya tetap saja menjawab: berapa kilo supaya lapak tidak rugi operasional.",
          "BEP + gaji pemilik menjawab: berapa kilo supaya lapak menghidupi pemiliknya pada target gaji contoh.",
          "Kalau sisa per kilomu lebih tipis, titik impas naik cepat: sisa Rp800/kg membuat BEP + gaji contoh menjadi ±216 kg/hari (26 hari); sisa Rp1.600/kg menurunkannya ke ±108 kg/hari.",
          "Ganti gaji contoh Rp3 juta dengan kebutuhanmu sendiri di worksheet; titik impasmu mengikuti angka itu.",
        ],
        note: "Dokumen bab ini: Catatan Modal Tunai & Pembelian Harian dan SOP Simpan Barang & Keselamatan Lapak. Dua label BEP ini dipakai konsisten sampai Bab 8.",
      },
    ],
    documents: ["catatan-modal-tunai-rosok", "sop-simpan-keselamatan-lapak"],
    checklist: [
      "Pilih lokasi lapak yang mudah dijangkau warga dan kendaraan angkut",
      "Siapkan timbangan, bak pilah, karung, dan alat potong dasar",
      "Hitung modal tunai harian untuk membeli barang",
      "Bandingkan 3 calon lahan: luas, akses kendaraan, sewa, dan izin lingkungan sekitar",
      "Susun rincian modal awal dalam rentang kartu dan pisahkan modal tunai berputar",
    ],
  },
  {
    title: "Sumber Barang & Jemput Bola",
    subtitle: "Warga, bengkel, warung, dan rute jemput yang terjadwal",
    summary:
      "Barang tidak datang sendiri: pemasok tetap seperti bengkel, warung, kantor, dan warga yang rutin bersih-bersih adalah sumber volume. Bab ini memetakan sumber barang di sekitar lapak, menyusun rute dan jadwal jemput, serta cara menjaga pemasok tetap menjual ke lapakmu.",
    sections: [
      {
        heading: "Siapa pemasokmu sebenarnya",
        paragraphs: [
          "Pemasok lapak rosok bukan satu jenis orang. Warga menjual hasil bersih-bersih rumah: kardus belanja online, botol, kertas, barang rusak. Bengkel menghasilkan besi, aki, dan logam secara rutin. Warung, toko, dan kantor menghasilkan kardus dan botol dalam jumlah steadier. Pemulung dan pengepul keliling menjual hasil kumpulannya bila harga dan timbanganmu dipercaya.",
          "Tiap kelompok butuh pendekatan beda. Warga peduli kemudahan dan harga yang terasa adil. Bengkel peduli kepastian jemput dan pembayaran cepat. Pemulung peduli timbangan jujur dan tidak ditolak barang campurnya tanpa penjelasan. Petakan mereka per kelompok, bukan satu daftar campur.",
        ],
        bullets: [
          "Dalam radius ±3–5 km dari lapak, daftar bengkel, warung/toko besar, kantor, sekolah, dan tempat ibadah.",
          "Catat jenis barang utama dan perkiraan volume tiap pemasok: harian, mingguan, atau musiman.",
          "Tandai pemasok yang sudah punya lapak langganan; mereka berpindah karena harga, jemput, atau kepercayaan — cari tahu yang mana.",
        ],
      },
      {
        heading: "Jemput bola dengan rute, bukan asal keliling",
        paragraphs: [
          "Menjemput barang menaikkan volume, tapi bensin dan waktu adalah biaya per kilo. Rute yang terjadwal per area — misalnya area A Senin dan Kamis, area B Selasa dan Jumat — membuat satu trip mengambil dari banyak titik sekaligus, dan pemasok tahu kapan harus menyiapkan barangnya.",
          "Harga jemput boleh beda dari harga antar ke lapak, asal disampaikan sebelum berangkat. Yang merusak kepercayaan adalah harga berubah sesudah barang naik ke kendaraan. Untuk muatan kecil yang jauh, sampaikan minimal kilo jemput dengan sopan, atau gabungkan dengan rute berikutnya.",
        ],
        bullets: [
          "Satu rute satu arah: urutkan titik jemput supaya tidak bolak-balik; catat kilo dan bensin tiap trip untuk tahu ongkos per kilonya.",
          "Konfirmasi WA sebelum berangkat: perkiraan jenis dan jumlah barang, jam tiba, dan harga yang berlaku hari itu.",
          "Bawa timbangan gantung dan nota saat jemput; menimbang di lokasi di depan penjual adalah separuh kepercayaanmu.",
          "Trip yang ongkos per kilonya memakan selisih harga harus diubah: gabung titik, naikkan minimal muatan, atau berhenti dijemput.",
        ],
      },
      {
        heading: "Bank sampah: jalur warga yang menabung, bukan menjual putus",
        paragraphs: [
          "Sebagian warga lebih suka menabung sampahnya: disetor berkala, ditimbang, dicatat saldonya, lalu ditarik sebagai uang atau kebutuhan pada waktu tertentu. Itulah model bank sampah, dan lapakmu bisa menjadi tempat setornya — atau menjadi pembeli tetap dari bank sampah unit di RT/RW sekitar.",
          "Kuncinya pencatatan yang bisa dicek nasabah: buku/kartu nasabah, harga per jenis mengikuti papan harga tanggal setor, dan saldo yang dibacakan atau difoto ke WA nasabah sesudah penimbangan. Selisih harga jual ke pengepul adalah sumber biaya operasional bank sampah; sampaikan pembagiannya terbuka sejak awal supaya tidak jadi sangkaan.",
        ],
        bullets: [
          "Jadwal setor tetap, misalnya seminggu sekali di hari dan jam yang sama; warga menyiapkan barang terpilah dari rumah.",
          "Harga setor mengikuti papan harga beli hari itu — bukan harga minggu lalu yang sudah berubah.",
          "Nasabah boleh menarik saldo sesuai aturan yang ditulis di awal; jangan menahan saldo tanpa kesepakatan.",
          "Bila bekerja sama dengan bank sampah unit atau induk dan jaringan seperti ASOBSI/DLH setempat, sepakati tertulis siapa menimbang, siapa mengangkut, dan harga patokannya.",
        ],
      },
      {
        heading: "Menjaga pemasok tetap kembali",
        paragraphs: [
          "Pemasok kembali karena tiga hal: timbangan terasa jujur, harga jelas sebelum timbang, dan bayar tidak ditunda. Harga tertinggi sesekali kalah dari tiga hal itu yang konsisten. Sebaliknya, satu kali timbangan terasa dicurangi bisa menghilangkan satu kampung pemasok, karena cerita menyebar lebih cepat dari papan harga.",
          "Catat pemasok tetap beserta jenis dan volume biasanya, lalu kunjungi ulang yang berhenti menjual. Alasan berhenti — harga kalah, jemput telat, pernah kecewa timbangan — adalah data perbaikan paling murah yang bisa kamu dapat.",
        ],
        bullets: [
          "Bayar tunai/transfer saat transaksi selesai; tempo hanya bila disepakati tertulis dan dicatat.",
          "Umumkan perubahan harga beli di papan dan status WA pada hari yang sama, sebelum pemasok datang.",
          "Ucapkan terima kasih dan sebutkan jadwal jemput berikutnya; hal kecil ini menjaga rute tetap penuh.",
        ],
        note: "Dokumen bab ini: Script WhatsApp Jemput Rosok, Harga & Komplain Timbangan dan Formulir Nasabah Bank Sampah.",
      },
    ],
    documents: ["script-wa-rosok", "formulir-nasabah-bank-sampah"],
    checklist: [
      "Petakan bengkel, warung, dan usaha penghasil barang bekas sekitar",
      "Buat rute dan jadwal jemput barang per area",
      "Catat pemasok tetap beserta jenis dan volume biasanya",
      "Jadwalkan kunjungan ulang pemasok dan catat yang berhenti menjual beserta alasannya",
    ],
  },
  {
    title: "Pilah & Nilai per Jenis",
    subtitle: "Grade besi, plastik, kardus, dan logam yang menentukan harga",
    summary:
      "Barang campuran dihargai murah; barang terpilah bersih dihargai jauh lebih baik. Bab ini membahas cara memilah dan menilai tiap jenis — termasuk kontaminasi yang menurunkan harga, barang yang harus ditolak, dan pemadatan sederhana yang menghemat ongkos angkut.",
    sections: [
      {
        heading: "Kenapa pilahan adalah pekerjaan utama lapak",
        paragraphs: [
          "Pengepul membayar berdasarkan jenis dan grade. Karung plastik yang tercampur botol bening, gelas, dan kresek akan dihargai sebagai campuran termurah, atau dipotong. Memilah adalah cara lapak menaikkan nilai barang yang sama tanpa membeli barang baru — selisih harga antara campur dan terpilah bersih itulah upah pekerjaan memilah.",
          "Karena itu area pilah bukan tempat sisa. Barang yang masuk hari ini dipilah hari ini juga, masuk ke bak/karung berlabel jenis dan tanggal. Barang yang menumpuk belum terpilah akan tercampur lagi, basah, dan akhirnya dijual murah karena lapak kehabisan tempat.",
        ],
        bullets: [
          "Pilah kasar saat terima, pilah halus sebelum simpan: besi/logam, kardus/kertas, plastik per jenis, botol kaca, residu.",
          "Label tiap bak/karung: jenis, grade, tanggal mulai diisi. Tanpa label, stok lama dan baru tercampur dan tidak bisa dihitung.",
          "Residu hasil pilah dibuang ke tempatnya, tidak dibakar di lapak dan tidak dicampur kembali ke karung jual.",
        ],
      },
      {
        heading: "Grade yang menentukan harga tiap jenis",
        paragraphs: [
          "Besi dinilai dari ketebalan dan kebersihan: besi tebal/padat dan potongan bersih di atas, besi tipis, seng, dan kaleng di bawah, serbuk/gram paling bawah. Karat tebal, tanah, dan oli menempel menurunkan nilai karena pabrik peleburan menanggung susutnya. Magnet membantu memisahkan besi dari aluminium, tembaga, dan kuningan yang nilainya jauh lebih tinggi — logam non-besi yang ikut terjual sebagai besi adalah kerugian diam-diam.",
          "Plastik dinilai dari jenis dan kebersihannya: botol PET bening bersih di atas botol warna dan campur; gelas PP bening, plastik keras, jerigen, dan tutup botol punya harganya sendiri; kresek dan plastik lembaran kotor paling rendah atau tidak diterima. Kardus dan kertas dinilai dari kering dan bersihnya: kardus coklat kering terlipat di atas kertas campur, duplek, dan kertas basah.",
        ],
        bullets: [
          "Foto contoh grade tiap jenis dari barang lapakmu sendiri dan tempel di area pilah; pekerja baru belajar dari foto itu, bukan dari hafalan.",
          "Tulis patokan potongan terbuka: barang basah, kotor, atau tercampur dihargai grade bawah atau ditiriskan/dibersihkan dulu — sampaikan sebelum timbang.",
          "Logam bernilai tinggi (tembaga, kuningan, aluminium, aki) dipisah sejak terima dan disimpan terkunci, tidak menunggu pilah akhir.",
        ],
      },
      {
        heading: "Barang yang ditolak atau dihargai sangat rendah",
        paragraphs: [
          "Menolak barang adalah bagian dari pekerjaan, bukan kegagalan melayani. Barang yang asal-usulnya mencurigakan — fasilitas umum, kabel, besi proyek, barang yang penjualnya tidak bisa menjelaskan dari mana — ditolak dengan sopan, karena membeli barang curian bisa menyeret lapak ke masalah hukum dan menghilangkan izin lingkungan yang susah didapat.",
          "Limbah berbahaya juga bukan dagangan lapak umum: bahan kimia, oli bekas dalam jumlah besar tanpa jalur resmi, baterai dan aki rusak bocor, serta barang berbau menyengat atau terkontaminasi. Bila pengepulmu menerima kategori khusus seperti aki utuh atau jelantah, ikuti syarat penyimpanannya; bila tidak ada jalurnya, tolak.",
        ],
        bullets: [
          "Tolak: barang diduga curian/fasilitas umum, limbah B3 dan bahan kimia, barang terkontaminasi berat.",
          "Hargai rendah atau minta dibersihkan dulu: kardus basah, botol berisi sisa minuman/tanah, besi penuh tanah dan beton menempel.",
          "Sampaikan alasan penolakan singkat dan sopan; penjual yang ditolak baik-baik hari ini bisa kembali membawa barang yang benar besok.",
        ],
      },
      {
        heading: "Padatkan supaya ongkos angkut tidak memakan selisih",
        paragraphs: [
          "Kardus dan botol plastik itu ringan tapi makan tempat: kendaraan penuh sebelum beratnya tercapai, sehingga ongkos angkut per kilo jadi mahal. Melipat dan mengikat kardus, memipihkan botol, dan mengarungkan plastik per jenis menaikkan kilo per trip — ongkos yang sama dibagi kilo yang lebih banyak.",
          "Uji satu muatan campuran: timbang sebelum pilah, pilah dan padatkan, lalu hitung nilai akhirnya per jenis sesudah ongkos. Uji sederhana ini menunjukkan jenis mana yang layak dibeli di lapakmu dan mana yang selisihnya habis di ongkos, jauh lebih jujur daripada perkiraan.",
        ],
        bullets: [
          "Kardus dilipat rata dan diikat per bundel; botol dipipihkan dan dikarungkan per warna/jenis sesuai permintaan pengepul.",
          "Susun muatan kendaraan dari yang berat di bawah, ringan di atas; barang tajam tidak menghadap keluar.",
          "Catat kilo per trip dan ongkos tripnya; ongkos per kilo adalah angka yang masuk hitungan selisih bersih Bab 1.",
        ],
        note: "Dokumen bab ini: Standar Pilah Rosok per Kategori — tempel di area pilah dan pakai melatih pekerja baru.",
      },
    ],
    documents: ["standar-pilah-rosok"],
    checklist: [
      "Buat patokan grade dan harga untuk tiap jenis barang",
      "Tulis daftar barang yang ditolak atau dihargai rendah",
      "Susun area pilah per jenis supaya tidak tercampur lagi",
      "Uji pilah satu muatan campuran dan hitung nilai akhirnya",
      "Foto contoh grade tiap jenis dan tempel di area pilah sebagai patokan pekerja",
    ],
  },

  {
    title: "Timbang Transparan & Catatan Masuk",
    subtitle: "Kalibrasi timbangan, nota beli, dan asal barang",
    summary:
      "Kepercayaan penjual dibangun di timbangan: berat yang terlihat, harga per kilo yang jelas, dan nota yang rapi. Bab ini mengatur cara menimbang di depan penjual, mencatat barang masuk di aplikasi Rosok, dan menanyakan asal barang yang mencurigakan sebelum dibeli.",
    sections: [
      {
        heading: "Timbang di depan penjual, sebutkan angkanya",
        paragraphs: [
          "Urutan terima yang benar: sapa penjual, tanyakan jenis barangnya, pilah kasar per kategori, lalu timbang per kategori di depan penjual. Sebutkan berat dan harga per kilo hari ini sebelum menghitung total, dan tunjukkan papan harga bila penjual ragu. Harga yang sudah disepakati sebelum timbang tidak diubah sesudah barang tertimbang.",
          "Potongan karena kotoran, air, atau tanah menempel disampaikan terbuka sebelum total dihitung, bukan diam-diam dikurangkan dari berat. Penjual yang merasa potongannya dijelaskan akan kembali; penjual yang merasa ditipu akan bercerita ke tetangganya.",
        ],
        bullets: [
          "Area timbang bebas tumpukan; barang yang sudah ditimbang langsung masuk bak kategorinya.",
          "Berat karung/wadah dikurangkan terbuka (tara) dan disebutkan, bukan dianggap berat barang.",
          "Total dihitung di depan penjual: kilo x harga per kilo per kategori, lalu dijumlah.",
          "Bayar tunai/transfer saat itu juga dan beri nota; tempo hanya bila disepakati dan dicatat.",
        ],
      },
      {
        heading: "Kalibrasi: timbangan yang meleset memakan dua arah",
        paragraphs: [
          "Timbangan yang membaca terlalu berat membuatmu membayar barang yang tidak ada; terlalu ringan membuat penjual merasa dicurangi dan pengepul menemukan selisih saat kamu menjual. Uji timbangan secara berkala dengan beban patokan yang beratnya diketahui — misalnya jerigen air terukur atau beban besi yang sudah ditimbang di tempat lain — dan catat hasilnya.",
          "Timbangan yang sering dikomplain, jarumnya tidak kembali ke nol, atau hasil ujinya meleset jauh harus diperbaiki atau diganti, bukan diakali. Biaya timbangan baru lebih murah daripada kehilangan pemasok satu lingkungan.",
        ],
        bullets: [
          "Cek nol sebelum tiap sesi timbang dan sesudah timbangan dipindah/dijatuhkan.",
          "Uji beban patokan minimal seminggu sekali; tulis tanggal, beban uji, dan hasil bacaan.",
          "Letakkan timbangan di permukaan rata dan keras; tanah miring mengubah bacaan.",
          "Komplain timbangan dicatat: tanggal, penjual, kategori, penyelesaian. Pola komplain adalah tanda kalibrasi ulang.",
        ],
      },
      {
        heading: "Nota beli dan catatan masuk di aplikasi Rosok",
        paragraphs: [
          "Setiap pembelian dicatat: tanggal, penjual, kategori, berat, harga per kilo, dan total bayar. Nota untuk penjual dan catatan lapak isinya sama. Di aplikasi Rosok, harga beli per jenis diisi mengikuti papan harga hari itu, sehingga timbangan masuk-keluar dan stok lapak terbaca dari satu tempat, bukan dari ingatan.",
          "Catatan masuk yang rapi menjawab tiga pertanyaan penting kapan pun: berapa kilo masuk hari ini, berapa modal tunai yang sudah keluar, dan jenis apa yang stoknya menumpuk. Tanpa catatan, ketiga jawaban itu tebakan — dan keputusan membeli berikutnya ikut menebak.",
        ],
        bullets: [
          "Format nota tetap: jenis, berat, harga per kilo, total, tanggal, nama lapak dan WA.",
          "Harga beli di aplikasi diperbarui pada hari yang sama saat papan harga berubah.",
          "Akhir hari cocokkan: total kilo masuk, total uang keluar, dan sisa modal tunai harus nyambung dengan catatan.",
          "Uji alur ini pada lima transaksi pertama; perbaiki formatnya sebelum volume besar datang.",
        ],
      },
      {
        heading: "Menanyakan asal barang yang mencurigakan",
        paragraphs: [
          "Barang bernilai yang datang tanpa cerita jelas — kabel tembaga potongan baru, besi proyek, tutup gorong-gorong, rambu, atau barang fasilitas umum — wajib ditanyakan asal-usulnya sebelum ditimbang. Penjual yang sah biasanya bisa menjelaskan dengan tenang: bongkaran rumahnya, sisa proyeknya, atau barang bengkelnya.",
          "Bila jawabannya berputar-putar atau barangnya jelas milik umum, tolak dengan sopan dan jangan ditawar. Harga murah dari barang bermasalah tidak sebanding dengan risiko hukum, penyitaan stok, dan hilangnya kepercayaan lingkungan serta aparat setempat pada lapakmu.",
        ],
        bullets: [
          "Tanya asal barang untuk kategori bernilai dan barang yang tidak wajar dibawa warga biasa.",
          "Catat identitas penjual untuk transaksi bernilai besar sesuai aturan lapakmu; sampaikan alasannya dengan sopan.",
          "Pekerja tidak boleh menerima barang mencurigakan di luar sepengetahuan pemilik — aturan ini ditulis, bukan sekadar diucapkan.",
          "Bila ragu, tunda keputusan dan hubungi pemilik lapak; barang yang ditunda sehari lebih baik daripada masalah bertahun-tahun.",
        ],
        note: "Dokumen bab ini: SOP Terima & Timbang Barang Rosok dan Papan Harga Beli Harian Rosok.",
      },
    ],
    documents: ["sop-terima-timbang-rosok", "papan-harga-beli-rosok"],
    checklist: [
      "Kalibrasi dan uji timbangan dengan beban patokan",
      "Buat format nota beli: jenis, berat, harga per kilo, total",
      "Aktifkan aplikasi Rosok dan isi harga beli per jenis",
      "Uji nota dan catatan aplikasi Rosok pada 5 transaksi pertama lalu cocokkan kasnya",
    ],
  },
  {
    title: "Simpan, Padatkan & Jual ke Pengepul",
    subtitle: "Stok maksimum, ongkos angkut, dan timing harga",
    summary:
      "Stok yang menumpuk terlalu lama mengunci modal dan berisiko turun harga. Bab ini mengatur batas stok per jenis sebelum diangkut, cara memadatkan dan memuat barang, negosiasi dengan pengepul, serta membaca kapan menjual sekarang lebih baik daripada menunggu harga naik.",
    sections: [
      {
        heading: "Stok maksimum per jenis, bukan menunggu lapak penuh",
        paragraphs: [
          "Tiap jenis punya batas stok sebelum dijual: cukup untuk memenuhi minimal muatan pengepul dan mengisi kendaraan secara efisien, tapi tidak lebih lama dari modal tunaimu sanggup menunggu. Kardus dan plastik mencapai batas tempat lebih dulu; besi dan logam mencapai batas nilai modal lebih dulu.",
          "Stok yang melewati batas menimbulkan tiga masalah sekaligus: modal terkunci sehingga tidak bisa membeli barang baru, risiko harga pengepul turun saat barang belum terjual, dan lapak penuh sehingga memilah dan menimbang jadi kacau. Batas stok ditulis per jenis dalam kilo dan ditempel di area simpan.",
        ],
        bullets: [
          "Tetapkan stok maksimum dan target hari jual per jenis; jenis yang mencapai batas dijadwalkan angkut minggu itu.",
          "Kardus/kertas disimpan beratap dan tidak menyentuh tanah basah; logam bernilai terkunci; barang berat ditumpuk stabil.",
          "Jalan masuk, area timbang, dan akses kendaraan selalu bebas tumpukan, termasuk saat stok sedang banyak.",
          "Bila satu jenis menumpuk tanpa jadwal jual, perlambat pembelian jenis itu sampai stok berkurang — sampaikan ke pemasok dengan jujur.",
        ],
      },
      {
        heading: "Menjual ke pengepul: harga, timbangan, dan ongkos dibaca bersama",
        paragraphs: [
          "Harga tertinggi belum tentu hasil bersih tertinggi. Bandingkan dua pengepul dari empat hal: harga per jenis hari itu, siapa menanggung ongkos angkut, selisih timbangan yang biasa terjadi, dan kecepatan pembayaran. Pengepul yang harganya sedikit lebih rendah tapi menjemput dan membayar tunai saat bongkar bisa memberi hasil bersih dan perputaran modal yang lebih baik.",
          "Sebelum berangkat, timbang stok per kategori di lapak dan catat di Formulir Jual ke Pengepul. Sesudah bongkar, catat berat versi pengepul dan harga yang dipakai. Selisih berat per kategori dicatat persennya; selisih besar yang berulang ditanyakan penyebabnya baik-baik, dan menjadi bahan memilih pengepul berikutnya.",
        ],
        bullets: [
          "Konfirmasi harga dan jadwal bongkar lewat WA sebelum muatan berangkat; harga yang disepakati dicatat tanggalnya.",
          "Muat per kategori terpisah supaya penimbangan di pengepul tidak dicampur dan dipotong.",
          "Catat total penjualan, biaya angkut, dan diterima bersih; angka bersih inilah yang kembali ke modal tunai.",
          "Harga pengepul terakhir per kategori menjadi dasar papan harga beli berikutnya di lapakmu.",
        ],
      },
      {
        heading: "Kapan menjual sekarang, kapan menunggu",
        paragraphs: [
          "Menunggu harga naik adalah spekulasi dengan modal berputar. Ia hanya masuk akal bila stokmu belum mencapai batas, modal tunai masih cukup untuk tetap membeli, dan ada tanda harga memang bergerak naik dari pengepul — bukan sekadar harapan. Di luar itu, menjual pada jadwal menjaga uang berputar dan lapak tetap bisa membeli.",
          "Sebaliknya saat harga sedang turun, aturan yang ditulis sebelumnya menolongmu mengambil keputusan tanpa panik: batas hari simpan maksimum dan batas rugi per kilo yang masih diterima. Stok yang dibeli pada harga lama kadang harus dijual rugi kecil supaya modal kembali berputar, daripada ditahan sampai ruginya membesar dan lapak berhenti membeli.",
        ],
        bullets: [
          "Tulis aturan jual saat harga turun sebelum kejadian: batas hari simpan dan batas rugi per kilo per jenis utama.",
          "Jangan menaikkan harga beli ke warga hanya karena berharap harga pengepul naik; harga beli mengikuti harga pengepul yang sudah terkonfirmasi.",
          "Turunkan papan harga beli pada hari yang sama saat harga pengepul turun, dan umumkan alasannya singkat di status WA.",
          "Catat selisih harga beli–jual tiap penjualan; kategori yang marginnya tipis sesudah angkut dievaluasi: naikkan pilahan, cari pengepul lain, atau kurangi pembelian.",
        ],
      },
      {
        heading: "Keselamatan simpan dan muat",
        paragraphs: [
          "Tumpukan kardus dan plastik adalah bahan bakar: jauhkan dari kompor, rokok, dan percikan alat potong, dan sediakan alat pemadam sederhana yang diketahui semua pekerja. Barang tajam seperti seng dan kaca pecah disimpan tidak menghalangi jalan dan ditangani dengan sarung tangan.",
          "Memuat barang berat dikerjakan berpasangan dengan teknik angkat yang benar; besi panjang diikat supaya tidak bergeser di jalan. Anak kecil tidak bermain di area tumpukan dan timbangan. Lapak yang aman adalah syarat izin lingkunganmu bertahan, bukan sekadar urusan kerapian.",
        ],
        bullets: [
          "Periksa tumpukan miring, karung robek, dan genangan air setiap tutup lapak.",
          "Alat potong dan magnet disimpan di tempat tetap, tidak berserakan di tumpukan.",
          "Bersihkan paku, kaca pecah, dan tumpahan oli dari area kerja setiap hari.",
          "Kunci logam bernilai, timbangan, dan modal tunai saat lapak tutup; catat siapa pemegang kuncinya.",
        ],
        note: "Dokumen bab ini: SOP Simpan Barang & Keselamatan Lapak dan Formulir Jual ke Pengepul & Selisih Timbangan.",
      },
    ],
    documents: ["sop-simpan-keselamatan-lapak", "formulir-jual-pengepul"],
    checklist: [
      "Tetapkan stok maksimum per jenis sebelum dijual ke pengepul",
      "Bandingkan harga dan syarat angkut 2 pengepul besar",
      "Catat selisih harga beli–jual tiap penjualan ke pengepul",
      "Tulis aturan jual saat harga turun: batas hari simpan dan batas rugi per kilo yang diterima",
    ],
  },
  {
    title: "Kas, Risiko, Keamanan & SDM Lapak",
    subtitle: "Modal berputar, barang curian, APD, dan mengelola pekerja lapak",
    summary:
      "Risiko rosok bukan cuma harga turun: barang curian yang ikut terbeli, kecelakaan kerja saat memotong besi, dan tumpukan kardus-plastik yang mudah terbakar. Bab ini mengatur pengendalian kas harian, penolakan barang mencurigakan, alat pelindung diri, dan keamanan lapak, sekaligus manajemen SDM-nya: pembagian peran penimbang–pekerja pilah–pekerja angkut/jemput, upah per hari atau per kilo pilah bersih, pelatihan grade dan keselamatan, penilaian dari kilo terpilah dan selisih timbangan, sampai serah terima stok dan modal tunai bila pekerja berhenti. Alat kerjanya dokumen Catatan Modal Tunai & Pembelian Harian dan tiga dokumen SDM yang dirujuk bab ini.",
    sections: [
      {
        heading: "Kas harian: modal berputar harus bisa dihitung tiap tutup lapak",
        paragraphs: [
          "Setiap akhir hari, tiga angka harus nyambung: modal tunai awal, total keluar untuk membeli barang dan ongkos, dan sisa modal tunai akhir. Penjualan ke pengepul yang masuk hari itu dicatat terpisah sebagai modal yang kembali, bukan dicampur ke uang pribadi pemilik.",
          "Kekurangan modal karena stok belum terjual adalah hal biasa dalam usaha ini; yang berbahaya adalah kekurangan yang tidak tercatat. Suntikan uang pribadi dicatat sebagai suntikan, pengambilan pemilik dicatat sebagai gaji/prive, dan pembelian besar di atas batas yang kamu tetapkan hanya dilakukan bila harga pengepul dan jadwal jualnya sudah jelas.",
        ],
        bullets: [
          "Rekap harian: kilo masuk, uang keluar beli, ongkos jemput/angkut, upah, sisa modal tunai.",
          "Modal beli, kas operasional, dan uang pribadi dipisah tempat dan catatannya.",
          "Selisih kas yang tidak ketemu penyebabnya dicatat apa adanya hari itu juga, bukan ditutup diam-diam.",
          "Batas stok saat harga pengepul turun (Bab 6) adalah alat pengendali kas, bukan hanya aturan gudang.",
        ],
      },
      {
        heading: "Risiko utama lapak dan pengendalinya",
        paragraphs: [
          "Empat risiko yang paling sering menghabiskan lapak kecil: harga pengepul turun saat stok menumpuk, barang curian ikut terbeli, kecelakaan kerja, dan kebakaran tumpukan. Keempatnya dikendalikan dengan aturan tertulis yang sederhana, bukan dengan keberanian.",
          "Harga turun dikendalikan batas stok dan papan harga yang cepat diperbarui. Barang curian dikendalikan pertanyaan asal barang dan keberanian menolak. Kecelakaan dikendalikan APD, kerja berpasangan untuk potong besi dan angkut berat, serta area kerja yang bersih. Kebakaran dikendalikan jarak tumpukan dari sumber api dan alat pemadam yang siap.",
        ],
        bullets: [
          "APD dasar selalu tersedia dan dipakai: sarung tangan kerja, sepatu tertutup/boots, masker debu saat pilah kering.",
          "Luka kecil langsung dibersihkan dan ditutup; kotak P3K diketahui tempatnya oleh semua pekerja.",
          "Aturan menolak barang mencurigakan berlaku juga saat pemilik tidak di lapak; pekerja berhak menolak tanpa dimarahi.",
          "Legalitas dasar diurus sejak awal: NIB lewat OSS dengan KBLI yang sesuai kegiatan nyata (perdagangan besar barang bekas/scrap atau pemulihan material — cek kode yang berlaku di OSS saat mendaftar), izin lingkungan setempat, dan aturan daerah soal lapak/TPS. Kode dan syarat bisa berubah; yang ditampilkan OSS dan dinas setempat adalah patokannya.",
        ],
      },
      {
        heading: "Manajemen SDM: orang lapak menentukan grade dan keselamatan",
        paragraphs: [
          "Nilai barang rosok ditentukan tangan yang memilah dan kejujuran yang menimbang. Pembagian perannya ditulis memakai dokumen Uraian Tugas & Pembagian Peran Agen Rosok & Bank Sampah:",
        ],
        bullets: [
          "Pemilik/penimbang utama menentukan harga beli dari harga pengepul, memegang modal tunai, menimbang dan membayar penjual, dan memutuskan kapan menjual ke pengepul.",
          "Pekerja pilah memilah per kategori dan grade, memisahkan kontaminasi, memadatkan kardus/plastik, dan menjaga stok per jenis tidak tercampur lagi.",
          "Pekerja angkut & jemput menjalankan rute ke bengkel/warung/warga dan bongkar muat penjualan ke pengepul; admin bank sampah mencatat setoran dan saldo nasabah bila ada.",
          "Pekerja tidak membeli di luar harga papan dan tidak menerima barang yang asal-usulnya mencurigakan — aturan ini melindungi lapak dari barang curian.",
        ],
      },
      {
        heading: "Upah, pelatihan, penilaian & serah terima",
        bullets: [
          "Upah ditulis di dokumen Jadwal Kerja, Upah & Bonus Agen Rosok & Bank Sampah: harian atau per kilo terpilah bersih, supaya kecepatan memilah tidak menurunkan grade dan harga jual ke pengepul. Upah pekerja tetap dimasukkan ke biaya tetap pada hitungan BEP Bab 2; upah per kilo pilah masuk ongkos per kilo pada selisih bersih Bab 1 — jangan dihitung dua kali dan jangan hilang dari keduanya.",
          "Bonus dari ukuran yang bisa dicek: kilo terpilah bersih mencapai target, selisih timbangan dengan pengepul kecil, tidak ada kecelakaan kerja, dan tidak ada komplain timbangan dari penjual.",
          "Pekerja baru dilatih memakai Checklist Pelatihan, Penilaian & Serah Terima Agen Rosok & Bank Sampah: standar pilah per kategori, SOP terima dan timbang, keselamatan lapak dan APD, papan harga beli, dan formulir nasabah bank sampah.",
          "Pekerjaan potong besi dan angkut berat tidak dikerjakan sendirian; penilaian mencakup kilo terpilah, kontaminasi yang ditemukan pengepul, kepatuhan APD, dan komplain penjual.",
          "Bila pekerja berhenti, stok per jenis dan titipan nasabah dihitung bersama, modal tunai direkap, kunci dan alat dikembalikan, dan upah terakhir dicatat tanda terimanya.",
        ],
        note: "Dokumen yang dipakai di bab ini: Catatan Modal Tunai & Pembelian Harian, Uraian Tugas & Pembagian Peran Agen Rosok & Bank Sampah, Jadwal Kerja, Upah & Bonus Agen Rosok & Bank Sampah, dan Checklist Pelatihan, Penilaian & Serah Terima Agen Rosok & Bank Sampah.",
      },
    ],
    documents: ["catatan-modal-tunai-rosok", "uraian-tugas-rosok", "jadwal-upah-rosok", "pelatihan-penilaian-serah-terima-rosok"],
    checklist: [
      "Buat rekap kas beli–jual harian dan pisahkan modal tunai",
      "Tulis aturan menolak barang yang asal-usulnya mencurigakan",
      "Siapkan APD dasar dan penataan stok yang aman dari api",
      "Tentukan batas stok saat harga pengepul sedang turun",
      "Susun pembagian peran, jadwal & upah pekerja memakai dokumen SDM bab ini",
    ],
  },
  {
    title: "Target 90 Hari & Naik Kelas",
    subtitle: "Kilo per hari, margin per kilo, dan pemasok tetap",
    summary:
      "Tiga bulan pertama membuktikan volume dan selisih harga cukup menghidupi lapak. Bab penutup ini menyusun target kilo per hari, membaca margin per kilo per jenis, dan patokan data untuk naik kelas: kendaraan sendiri, lapak lebih besar, atau langsung menjual ke pabrik.",
    sections: [
      {
        heading: "Target 30/60/90 hari yang diukur dari catatan, bukan perasaan",
        paragraphs: [
          "Tiga puluh hari pertama membuktikan alur: timbangan dipercaya, pilahan rapi, stok terjual ke pengepul, dan kas harian nyambung. Target kilonya boleh di bawah titik impas — yang dinilai adalah alurnya jalan dan pemasok mulai kembali.",
          "Hari ke-60 volume seharusnya mendekati BEP biaya tetap saja dari hitunganmu sendiri, dan hari ke-90 mendekati BEP + gaji pemilik. Pada contoh panduan ini dua label itu ±48 kg/hari dan ±144 kg/hari (26 hari buka, sisa Rp1.200/kg); angka kartu ±150 kg/hari adalah target aman label kedua. Targetmu mengikuti sisa per kilo dan biaya tetapmu sendiri, bukan meniru contoh.",
        ],
        bullets: [
          "Tulis target kilo masuk per hari untuk 30/60/90 hari, beserta target pemasok tetapnya.",
          "Nilai tiap tahap dari catatan: kilo masuk, selisih bersih per kilo, selisih timbangan pengepul, komplain penjual.",
          "Bila volume naik tapi selisih per kilo menipis, yang diperbaiki harga beli dan pilahan dulu, bukan menambah lahan.",
          "Bila selisih sehat tapi volume kurang, yang diperbaiki rute jemput dan pemasok tetap, bukan menurunkan harga beli membabi buta.",
        ],
      },
      {
        heading: "Membaca margin per jenis dan memilih fokus",
        paragraphs: [
          "Sesudah beberapa kali penjualan ke pengepul, kamu punya data margin per jenis yang nyata: jenis mana selisih bersihnya paling tebal, mana yang habis di ongkos, dan mana yang paling sering dipotong pengepul karena kontaminasi. Fokus pembelian dan jemput digeser ke jenis yang sehat di daerahmu — bisa jadi besi di kawasan bengkel, kardus di kawasan toko, atau botol di kawasan kos dan warung makan.",
          "Jenis yang marginnya tipis tidak selalu harus dibuang: ia bisa menjadi penarik pemasok yang juga membawa jenis bernilai, atau pengisi muatan kendaraan yang tetap berangkat. Keputusan itu diambil dari angka gabungan per pemasok dan per trip, bukan dari satu jenis saja.",
        ],
        bullets: [
          "Urutkan jenis dari selisih bersih per kilo dan total selisih per bulan; dua urutan itu bisa beda pemenangnya.",
          "Jenis bervolume besar berselisih tipis tetap berguna bila ongkos angkut per kilonya rendah dan perputarannya cepat.",
          "Hentikan atau batasi jenis yang berulang kali rugi sesudah ongkos, dan sampaikan ke pemasok sebelum mereka datang membawa barangnya.",
        ],
      },
      {
        heading: "Balik modal: rentang skenario, bukan tanggal yang dijanjikan",
        paragraphs: [
          "Kartu katalog menyebut balik modal 4–8 bulan. Angka itu rentang skenario naik bertahap, bukan janji dan bukan hasil langsung preset kalkulator. Preset kalkulator pada target penuh 200 kg/hari sejak hari pertama, 30 hari sebulan, memberi laba Rp5,7 juta/bulan sebelum gaji pemilik — membagi modal contoh Rp10 juta dengan angka itu menghasilkan ±1,8 bulan, tapi skenario itu mengandaikan volume penuh dan harga stabil sejak hari pertama, yang jarang terjadi di lapak baru.",
          "Skenario yang lebih membumi dengan contoh yang sama (26 hari buka, sisa Rp1.200/kg): bulan pertama ±120 kg/hari dengan gaji pemilik contoh diambil Rp1,5 juta menyisakan ±Rp744 ribu untuk balik modal; bulan ke-2–3 ±160 kg/hari dengan gaji contoh Rp2,5 juta menyisakan ±Rp992 ribu/bulan; mulai bulan ke-4 ±200 kg/hari dengan gaji contoh penuh Rp3 juta menyisakan ±Rp1,74 juta/bulan. Dengan laju itu modal contoh Rp10 juta kembali sekitar bulan ke-7 — di dalam rentang kartu. Modal awal lebih kecil, sisa per kilo lebih tebal, atau volume lebih cepat naik menggesernya ke ujung awal rentang; harga turun, stok menumpuk, atau volume lambat menggesernya keluar rentang. Hitung skenariomu sendiri di worksheet dari angka lapakmu.",
        ],
        bullets: [
          "Balik modal dihitung dari sisa sesudah biaya tetap dan gaji pemilik yang benar-benar diambil, bukan dari omzet.",
          "Kenaikan volume bertahap dan gaji pemilik bertahap adalah asumsi skenario; tulis asumsimu supaya bisa dievaluasi.",
          "Uang balik modal yang terkumpul dipisah dari modal berputar; jangan habis untuk stok spekulasi menunggu harga naik.",
        ],
      },
      {
        heading: "Naik kelas berdasarkan patokan data",
        paragraphs: [
          "Naik kelas yang sehat urutannya: perbanyak pemasok tetap dan rute jemput, rapikan pilahan sampai selisih timbangan pengepul kecil, baru kendaraan sendiri, lahan lebih besar, atau menjual lebih dekat ke pabrik. Melompat ke kendaraan dan lahan besar sebelum volume terbukti hanya menaikkan biaya tetap dan titik impasmu.",
          "Patokan data sebelum investasi besar: volume kilo per hari bertahan di atas BEP + gaji pemilik selama beberapa bulan, selisih bersih per kilo stabil, dan modal berputar tidak pernah kosong saat pemasok datang. Bila tiga hal itu belum terbukti, investasi berikutnya adalah waktu untuk rute dan pilahan, bukan aset.",
        ],
        bullets: [
          "Kendaraan sendiri layak dipertimbangkan bila ongkos sewa/jemput per bulan mendekati cicilan + operasionalnya dan tripnya terjadwal penuh.",
          "Lahan lebih besar layak bila stok maksimum tercapai terus dan penjualan ke pengepul tertahan tempat, bukan tertahan modal.",
          "Menjual langsung ke pabrik/agregator besar butuh volume tonase, grade konsisten, dan dokumen usaha yang rapi; siapkan ketiganya sebelum mengejar harganya.",
          "Bank sampah nasabah yang bertumbuh adalah aset kepercayaan: jaga saldo dan jadwal setornya seketat kas lapak.",
        ],
        note: "Dokumen bab ini: Formulir Jual ke Pengepul & Selisih Timbangan dan Formulir Nasabah Bank Sampah. Rekomendasi final worksheet bab ini merangkum BEP dua label dan skenario balik modal dari angkamu sendiri.",
      },
    ],
    documents: ["formulir-jual-pengepul", "formulir-nasabah-bank-sampah"],
    checklist: [
      "Tulis target kilo masuk per hari 30/60/90 hari",
      "Review margin per kilo dan jenis barang paling menguntungkan",
      "Tentukan patokan data sebelum investasi kendaraan atau lapak baru",
      "Hitung ulang BEP dua label dan balik modal dari angka worksheet-mu sendiri",
    ],
  },
];
