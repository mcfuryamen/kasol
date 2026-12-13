/* Konten awal CMS Kopi Gerobakan
   (perdalan 2026-12-12): 8 bab, worksheet, 11 dokumen SOP.
   Isi awal saja; sesudah disimpan dari CMS, versi site_content
   ide_bisnis_cms_kopi_gerobakan di Supabase Control yang berlaku.
   Harga/paket tidak ada di file ini dan tidak diubah CMS. */

/* Isi awal CMS Kopi Gerobakan: 8 bab, 39 section, checklist 36.
   Disalin apa adanya dari perdalan terbaru 2026-12-12
   (ide-bisnis-kasirsolo/client/src/kopi-content.ts). Ini bahan
   awal CMS; sesudah diedit di CMS, versi tersimpan di database yang berlaku.
   Angka contoh di materi adalah preset katalog/kalkulator,
   bukan janji hasil (penjelasan lengkap di file sumber). */


export const KOPI_CHAPTERS = [
  {
    title: "Titik Mangkal & Jam Ramai",
    subtitle: "Lokasi dan jam menentukan jualan kopi gerobak lebih dari menu",
    summary:
      "Kopi gerobakan menang di titik dan jam yang tepat: gerbang sekolah pagi hari, area kantor saat istirahat, lapangan olahraga sore hari. Bab ini membantumu mengamati arus orang di beberapa titik calon mangkal, mengecek izin dan retribusi setempat, dan memilih jadwal mangkal yang realistis.",
    sections: [
      {
        heading: "Yang sebenarnya kamu jual: cup di jalur orang lewat",
        paragraphs: [
          "Pembeli gerobak jarang sengaja datang jauh-jauh. Mereka membeli karena gerobakmu ada di jalur yang memang mereka lewati, pada jam mereka memang haus atau butuh kopi: sebelum masuk sekolah/kantor, jam istirahat, sesudah olahraga. Menu enak di titik yang arusnya tidak ada tetap sepi.",
          "Karena itu urutan kerjanya dibalik dari kafe: buktikan dulu titik dan jamnya, baru kunci menu dan belanja gerobak. Bab ini dikerjakan dengan mata dan catatan, belum perlu keluar modal besar.",
        ],
      },
      {
        heading: "Amati 3 titik, di jam yang berbeda",
        paragraphs: [
          "Pilih 3 titik calon yang masuk akal dari rumahmu, lalu datangi tiap titik pada jam pagi, siang, dan sore di hari biasa — bukan saat ada acara, karena acara membuat arus terlihat lebih ramai dari biasanya. Catat di dokumen Catatan Titik Mangkal, Jam Ramai & Cuaca yang dirujuk bab ini:",
        ],
        bullets: [
          "Siapa yang lewat: pelajar, pekerja, pengunjung olahraga, warga — dan mereka berhenti membeli minuman di mana.",
          "Jam mulai ramai dan jam mulai sepi. Jam ramai gerobak biasanya pendek; yang penting bukan ramai sesaat, tapi berapa lama arus itu bertahan.",
          "Apakah ada tempat berhenti yang aman dan tidak menutup jalan masuk, trotoar pejalan, atau lapak orang lain.",
          "Hari mati titik itu: libur sekolah, akhir pekan, atau hari hujan — titik bagus di hari kerja bisa kosong total di hari libur.",
          "Penjual minuman yang sudah ada di titik itu beserta harga cup-nya. Pesaing di titik yang sama lebih penting daripada pesaing di internet.",
        ],
        note: "Satu kali pengamatan bisa menipu. Titik yang terlihat ramai sekali belum tentu ramai tiap hari; amati minimal dua hari biasa yang berbeda sebelum memutuskan.",
      },
      {
        heading: "Izin, retribusi, dan aturan titik — tanya sebelum mangkal",
        bullets: [
          "Tanya siapa pengelola lahannya (sekolah, kantor, pengelola lapangan, RT/RW, atau dinas terkait) dan apakah gerobak boleh mangkal di posisi dan jam yang kamu incar.",
          "Catat biaya retribusi, parkir, dan iuran titik per hari/bulan, dibayar ke siapa. Angka ini masuk biaya tetap di Bab 3 — retribusi yang terlihat kecil per hari bisa besar sebulan.",
          "Tanyakan aturan kebersihan dan sampahnya. Titik yang ditinggalkan kotor adalah alasan izin mangkal dicabut.",
          "Untuk usaha minuman siap saji, mulai dari NIB (nomor induk berusaha) lewat OSS, lalu cek kewajiban higiene sanitasi/SLHS dan aturan lapak di daerahmu ke dinas kesehatan/DPMPTSP setempat. Jangan otomatis menyebut PIRT: itu jalur produk kemasan tertentu, bukan secup kopi yang diracik dan langsung diminum.",
          "Sertifikasi halal produk makanan/minuman UMK penahapannya sampai 17 Oktober 2028 menurut BPJPH; jalur self declare hanya bila produk dan bahanmu memenuhi kriteria. Cek di SIHALAL, jangan menjanjikan ke pembeli sebelum sertifikatnya benar ada.",
        ],
      },
      {
        heading: "Nilai titik dengan skor sederhana, bukan perasaan",
        paragraphs: [
          "Beri tiap titik skor 1–5 untuk empat hal: arus orang di jam ramai, lama jam ramainya, kejelasan izin, dan sedikitnya pesaing sejenis. Titik dengan total tertinggi belum tentu menang kalau izinnya tidak jelas — izin yang tidak jelas adalah penolak, bukan pengurang skor.",
          "Pilih 2 titik utama yang jam ramainya tidak bentrok (misalnya pagi di gerbang sekolah, sore di lapangan) dan 1 titik cadangan yang izinnya sudah jelas untuk hujan atau titik utama ditutup. Jadwal awal ditulis, lalu diuji di 30 hari pertama (Bab 8) — bukan dikunci selamanya dari pengamatan seminggu.",
        ],
      },
      {
        heading: "Tanda titik layak diuji, tanda berhenti dulu",
        bullets: [
          "Layak diuji: arus orang berhenti membeli minuman terlihat nyata, izin dan retribusi jelas, ada jam ramai yang bisa kamu pegang tiap hari, dan pesaing yang ada tidak menutup semua celah (misalnya belum ada menu non-kopi atau antreannya lama).",
          "Berhenti dulu: izin tidak jelas, retribusi memakan sisa per cup sebelum jualan mulai, jam ramai hanya ada saat acara, atau kamu harus pindah-pindah titik tiap hari sehingga pembeli tidak pernah hafal jadwalmu.",
          "Kalau tiga titik pertama tidak ada yang layak, cari titik lain sebelum belanja gerobak. Mengganti titik di kertas itu gratis; mengganti sesudah gerobak terbeli itu mahal.",
        ],
        note: "Dokumen yang dipakai di bab ini: Catatan Titik Mangkal, Jam Ramai & Cuaca dan SOP Buka Gerobak & Setup Titik Mangkal. Isian bab ini (titik, jam, pesaing, retribusi, skor) dipakai lagi di Bab 3 dan Bab 7.",
      },
    ],
    documents: ["catatan-titik-jam-ramai", "sop-buka-gerobak"],
    checklist: [
      "Amati 3 titik calon mangkal pada jam pagi, siang, dan sore",
      "Catat pesaing minuman di tiap titik beserta harganya",
      "Cek izin mangkal dan biaya retribusi di titik pilihan",
      "Pilih 2 titik utama dan 1 titik cadangan",
      "Beri skor tiap titik (arus, jam ramai, izin, pesaing) dan tulis alasan pilihanmu",
    ],
  },
  {
    title: "Menu Ramping & Harga Cup",
    subtitle: "Satu menu andalan, sedikit varian, harga kaki lima",
    summary:
      "Gerobak kecil tidak sanggup membawa menu kafe. Es kopi susu jadi andalan, ditemani kopi hitam dan dua–tiga varian non-kopi untuk pembeli yang tidak minum kopi. Bab ini menyusun menu, ukuran cup, dan harga yang tetap terjangkau pelajar dan pekerja tanpa mengorbankan margin.",
    sections: [
      {
        heading: "Satu andalan, maksimal empat pendamping",
        paragraphs: [
          "Gerobak kecil menang karena cepat dan rasanya sama, bukan karena menunya banyak. Setiap menu tambahan menambah bahan yang harus dibawa, stok yang bisa terbuang, dan waktu racik di jam ramai yang pendek.",
        ],
        bullets: [
          "Andalan: es kopi susu (gula aren atau sesuai selera titikmu). Ini menu yang diuji rasanya, dihitung modal per cup-nya, dan didorong ke pembeli pertama.",
          "Pendamping kopi: kopi hitam untuk pembeli yang tidak mau susu/manis, memakai base kopi yang sama.",
          "Pendamping non-kopi 2–3 varian (misalnya cokelat susu, matcha, teh susu) untuk pembeli yang tidak minum kopi — pilih yang bahannya berbagi susu/pemanis dengan andalan.",
          "Menu yang bahannya khusus sendiri dan jarang dipesan adalah calon waste. Tambah menu hanya sesudah ada permintaan berulang yang tercatat, bukan karena terlihat menarik.",
        ],
      },
      {
        heading: "Ukuran cup dan harga: contoh Rp10.000, bukan harga wajib",
        paragraphs: [
          "Harga contoh di panduan ini Rp10.000 per cup. Pada pengamatan pasar 12 Desember 2026, kopi gerobakan modern teramati sekitar Rp8.000–Rp14.000 per cup, jadi Rp10.000 berada di dalam rentang itu — tetapi harga yang benar untuk titikmu ditentukan modal per cup-mu di Bab 3 dan harga pesaing di titikmu di Bab 1, bukan angka contoh ini.",
          "Tetapkan satu ukuran cup andalan dan tulis isinya (oz/ml). Ukuran cup yang berubah-ubah membuat takaran dan modal per cup ikut berubah tanpa terasa. Harga tiap menu ditulis di papan gerobak supaya terbaca sebelum pembeli antre; harga yang harus ditanyakan satu-satu memperlambat antrean dan mengundang tawar-menawar.",
        ],
        bullets: [
          "Bandingkan harga andalanmu dengan harga pesaing terdekat di titik yang sama (isian Bab 1). Lebih murah tanpa alasan hanya memotong sisa per cup-mu.",
          "Jangan membandingkan harga dan modalmu dengan kopi sachet keliling tradisional — produk, bahan, dan pembelinya berbeda.",
          "Kalau modal per cup-mu ternyata tinggi, pilihan jujurnya: naikkan harga, ubah resep/ukuran, atau ganti titik/pembeli. Memaksa harga pesaing dengan modal yang tidak masuk membuat tiap cup terjual justru menambah rugi.",
        ],
      },
      {
        heading: "Level gula dan aturan ganti menu",
        bullets: [
          "Sediakan pilihan level gula yang sederhana, misalnya normal / kurang manis / tanpa gula, dengan pengurangan pemanis yang tertulis di standar racik (Bab 4). Pilihan yang terlalu banyak memperlambat racik dan membuat rasa tidak konsisten.",
          "Tulis aturan menambah/menghentikan menu: menu baru diuji terbatas dulu dan dicatat cup terjualnya; menu yang seminggu hampir tidak dipesan dihentikan supaya stoknya tidak jadi waste.",
          "Perubahan harga diumumkan di gerobak dan WhatsApp sebelum berlaku. Pembeli rutin yang kaget di kasir adalah pembeli yang tidak kembali.",
        ],
      },
      {
        heading: "Promo pembuka yang tidak membakar sisa per cup",
        paragraphs: [
          "Promo pembuka gunanya membuat orang di titik baru berani mencoba sekali, bukan membuat harga murah jadi harga tetap. Tentukan bentuknya, batas biayanya dalam rupiah, dan tanggal berhentinya sebelum mulai — misalnya hanya di hari pertama titik baru, atau cup gratis terbatas untuk rombongan pertama.",
          "Cup promo tetap dicatat sebagai cup gratis di rekap (Bab 5), supaya angka penjualanmu jujur. Promo yang tidak dicatat terlihat seperti kas selisih dan membuatmu salah membaca titik mana yang sebenarnya ramai.",
        ],
        note: "Dokumen yang dipakai di bab ini: Standar Racik Menu Inti Kopi Gerobakan. Harga yang kamu kunci di bab ini dicek ulang dengan hitungan modal per cup di Bab 3 sebelum gerobak belanja besar.",
      },
    ],
    documents: ["standar-racik-kopi-gerobak"],
    checklist: [
      "Kunci menu andalan dan maksimal 4 varian pendamping",
      "Tetapkan ukuran cup dan harga tiap menu",
      "Tentukan promo pembuka yang tidak membakar margin",
      "Tulis pilihan level gula dan aturan menambah/menghentikan menu",
      "Bandingkan harga andalanmu dengan harga pesaing di titik pilihan Bab 1",
    ],
  },
  {
    title: "Gerobak, Modal & HPP per Cup",
    subtitle: "Booth lipat, cooler box, sealer, dan titik impas harian",
    summary:
      "Modal kopi gerobakan habis di gerobak atau booth lipat, dispenser, cooler box, dan cup sealer — bukan di mesin espresso mahal. Bab ini merinci belanja awal, menghitung HPP per cup termasuk es dan cup, lalu menerjemahkannya jadi target cup per hari supaya titik mangkalmu terbukti layak.",
    sections: [
      {
        heading: "Belanja wajib dulu, yang menyusul dari keuntungan",
        paragraphs: [
          "Modal di kartu panduan ini Rp3–8 juta, dengan contoh hitungan Rp6 juta. Itu rentang dan contoh, bukan daftar harga yang berlaku di semua kota. Pisahkan belanja jadi dua daftar supaya modal tidak habis untuk alat yang belum tentu terpakai:",
        ],
        bullets: [
          "Wajib untuk mulai: gerobak/booth lipat dan penanda menu-harga, cooler box/termos es, dispenser/wadah base dan susu, alat takar dan timbangan kecil, cup sealer atau tutup cup yang rapat, alat kebersihan (penjepit es, lap, kantong sampah), bahan dan kemasan awal.",
          "Menyusul dari keuntungan: alat yang membuat lebih cepat atau rapi tetapi tidak menentukan bisa/tidak bisa jualan, misalnya sealer yang lebih bagus atau gerobak kedua. Gerobak kedua hanya sesudah titik pertama terbukti (Bab 8).",
          "Tulis harga belanja nyatamu di lembar isian bab ini. Total modalmu sendiri itulah yang dipakai menghitung balik modal, bukan contoh Rp6 juta.",
          "Sisihkan dana cadangan bahan dan es untuk 2 minggu pertama di luar belanja alat. Gerobak yang bagus tetapi tidak punya uang belanja susu minggu kedua tetap berhenti jualan.",
        ],
      },
      {
        heading: "Modal per cup (HPP): semua biaya satu cup siap jual",
        paragraphs: [
          "HPP di sini artinya modal per cup: bahan + kemasan + biaya lain untuk satu cup yang siap diserahkan ke pembeli. Contoh hitungan panduan ini: bahan Rp3.500 + kemasan Rp800 + lain-lain Rp700 = Rp5.000 per cup. Dijual Rp10.000, sisa kotornya Rp5.000 per cup, atau margin 50% dari harga jual. Margin kotor belum dikurangi biaya tetap, upah, dan penghasilan pemilik — itu bukan laba bersih.",
          "Contoh Rp5.000 itu resep ekonomis, bukan patokan semua gerobak. Es kopi susu dengan susu UHT dan gula aren bahan kelas menengah bisa bermodal di atas itu. Kalau modal per cup-mu Rp6.500 dan harga tetap Rp10.000, sisa kotornya Rp3.500 (margin 35%) — di bawah rentang margin kartu 50–65%, dan target cup sehatmu naik jauh. Karena itu hitung dari harga belanjamu sendiri:",
        ],
        bullets: [
          "Bahan per cup: kopi/base, susu, gula aren/pemanis, krimer — dari takaran tertulis Bab 4 dikali harga beli per gram/ml.",
          "Kemasan per cup: cup, tutup/segel, sedotan, kantong, stiker bila ada.",
          "Lain-lain per cup: es, air, gas/listrik untuk base, dan waste kecil yang wajar. Waste besar dicatat terpisah di Bab 7, bukan disembunyikan di sini.",
          "Harga beli yang dipakai adalah harga grosir tempat kamu benar-benar belanja, termasuk ongkir/transport belanja dibagi jumlah bahan. Harga promo sekali lewat jangan dijadikan patokan selamanya.",
        ],
      },
      {
        heading: "Dua angka yang tidak boleh dicampur: titik impas dan target sehat",
        paragraphs: [
          "Ada dua hitungan cup per hari di panduan ini, dan namanya sengaja dibedakan supaya tidak membingungkan:",
        ],
        bullets: [
          "Titik impas biaya tetap saja (BEP): biaya tetap sebulan dibagi sisa per cup, lalu dibagi hari jualan. Contoh: Rp800.000 / Rp5.000 / 24 hari = 6,7, dibulatkan 7 cup/hari. Kalkulator Untung memakai 30 hari, jadi contoh yang sama tampil 6 cup/hari. Impas segini artinya biaya tetap tertutup, tetapi kamu belum bergaji.",
          "Target jualan sehat (termasuk penghasilan pemilik): (biaya tetap + target penghasilan pemilik) dibagi sisa per cup, dibagi hari jualan, lalu ditambah 10% cadangan waste dan hari sepi. Contoh dengan target penghasilan Rp3.000.000: Rp3.800.000 / Rp5.000 / 24 = 31,7, dibulatkan 32 cup/hari; ditambah 10% menjadi 35 cup/hari. Angka ±35 cup/hari di kartu adalah target sehat ini, bukan titik impas biaya tetap saja.",
          "Target 60 cup/hari pada contoh kalkulator adalah target titik yang sudah ramai, bukan kewajiban minggu pertama dan bukan syarat impas.",
          "Kalau ada penjaga gerobak, upah per sesi sebulan ditambahkan ke biaya tetap sebelum menghitung target sehat (Bab 7). Target yang tidak memasukkan upah akan terlihat tercapai padahal uangnya kurang.",
        ],
        note: "Ganti semua angka contoh dengan milikmu: biaya tetap (retribusi Bab 1, transport, pulsa, perawatan), target penghasilanmu, dan hari jualanmu yang sebenarnya. Hari jualan 24 contoh ini bukan aturan; titik sekolah yang libur akhir pekan dan titik olahraga yang ramai akhir pekan hari jualannya berbeda.",
      },
      {
        heading: "Harga minimum dari margin yang kamu targetkan",
        paragraphs: [
          "Kalau kamu menargetkan margin kotor tertentu, harga minimumnya bisa dihitung mundur: harga minimum = modal per cup dibagi (1 − margin target). Contoh modal Rp5.000 dengan target margin 50%: Rp5.000 / 0,5 = Rp10.000. Contoh modal Rp6.500 dengan target yang sama: Rp13.000 — di atas harga contoh dan mungkin di atas kesanggupan pembeli titikmu.",
          "Di titik itu pilihannya bukan memaksa angka, melainkan mengubah salah satu tuasnya: resep/ukuran cup, harga beli bahan (Bab 4), harga jual, atau titik dan pembelinya. Lembar isian bab ini menghitung harga minimum itu dari isianmu supaya keputusanmu terlihat sebelum belanja besar.",
        ],
      },
      {
        heading: "Skenario sepi, biasa, dan ramai — dan arti balik modal kartu",
        paragraphs: [
          "Buat tiga skenario cup per hari dari pengamatan titikmu sendiri: hari sepi (hujan/libur), hari biasa, dan hari ramai. Contoh hitungan dengan sisa Rp5.000/cup, 24 hari jualan, biaya tetap Rp800.000, dan penghasilan pemilik Rp3.000.000 diambil penuh:",
        ],
        bullets: [
          "15 cup/hari: sisa sesudah biaya tetap dan penghasilan pemilik masih minus Rp2.000.000 sebulan. Titik seperti ini belum layak dipertahankan apa adanya.",
          "25 cup/hari: masih minus Rp800.000. Di atas titik impas biaya tetap, tetapi penghasilan pemilik belum tertutup penuh.",
          "35 cup/hari (target sehat contoh): sisa Rp400.000 sebulan. Sehat untuk berjalan, tetapi balik modalnya lama bila penghasilan pemilik diambil penuh sejak awal.",
          "40–50 cup/hari terus-menerus: sisa Rp1.000.000–Rp2.200.000 sebulan, sehingga modal contoh Rp6.000.000 kembali dalam sekitar 6 sampai 2,7 bulan. Di sinilah rentang balik modal kartu 3–6 bulan masuk akal — sebagai skenario volume tinggi yang bertahan, bukan janji.",
          "Kalkulator Untung menampilkan balik modal jauh lebih cepat pada contoh yang sama karena ia menghitung 60 cup × 30 hari tanpa mengurangi penghasilan pemilik. Definisi itu wajib kamu baca labelnya; jangan membandingkan angka kalkulator dan kartu tanpa menyamakan isinya.",
        ],
        note: "Semua skenario di atas contoh hitungan, bukan ramalan penjualan titikmu. Hujan berkepanjangan, titik ditutup, atau modal per cup di atas contoh bisa membuat hasilmu di bawah skenario sepi sekalipun.",
      },
      {
        heading: "Keputusan sebelum belanja besar",
        bullets: [
          "Lanjut bila: target sehat versimu terlihat sanggup dikejar arus titik pilihan Bab 1, harga minimum marginmu masih masuk akal untuk pembeli titik itu, dan dana cadangan 2 minggu tetap ada sesudah belanja wajib.",
          "Tunda/ubah bila: target sehatmu jauh di atas arus yang teramati, modal per cup memaksa harga yang tidak sanggup dibayar pembeli titik itu, atau modal habis untuk alat menyusul sampai tidak ada cadangan bahan.",
          "Tulis keputusan dan alasannya di lembar isian. Keputusan yang tertulis membuatmu tidak mengulang keraguan yang sama tiap melihat gerobak orang lain.",
        ],
      },
    ],
    documents: ["checklist-stok-sesi-mangkal"],
    checklist: [
      "Buat daftar belanja gerobak wajib vs menyusul",
      "Hitung HPP per cup dan BEP cup per hari pakai Kalkulator Untung",
      "Siapkan dana cadangan bahan dan es untuk 2 minggu pertama",
      "Hitung harga minimum dari margin targetmu dan bandingkan dengan harga Bab 2",
      "Tulis skenario cup hari sepi, biasa, dan ramai dari pengamatan titikmu",
    ],
  },
  {
    title: "Bahan & Standar Rasa",
    subtitle: "Base kopi, susu, gula aren, dan takaran yang tidak berubah-ubah",
    summary:
      "Pembeli kembali karena rasa cup hari ini sama dengan kemarin. Bab ini membahas pilihan base kopi, susu dan krimer, gula aren cair, kualitas es batu, serta takaran standar per cup yang ditulis dan ditempel di gerobak supaya siapa pun yang meracik hasilnya sama.",
    sections: [
      {
        heading: "Bahan yang menentukan rasa dan modal per cup",
        bullets: [
          "Base kopi: biji/bubuk sangrai atau base cair yang kamu buat sendiri. Yang penting takaran dan kekuatannya tetap; mengganti kopi tanpa uji rasa mengubah menu andalanmu diam-diam.",
          "Susu dan krimer: susu UHT memberi rasa yang lebih mudah sama tiap hari; krimer/SKM mengubah rasa dan modal. Pilih berdasarkan uji rasa dan hitungan Bab 3, bukan hanya yang termurah.",
          "Gula aren cair/pemanis: satuan jualnya beda-beda (liter vs kilogram), jadi bandingkan harga per ml yang benar-benar masuk cup, bukan harga per botol.",
          "Es batu: beli es kristal/food grade dari penjual yang jelas, simpan di termos/cooler tertutup, ambil dengan penjepit khusus. Es adalah bahan pangan, bukan sekadar pendingin.",
          "Cup dan tutup: ukuran sama dengan yang dikunci di Bab 2. Cup lebih besar tanpa harga berubah adalah modal per cup yang naik diam-diam.",
        ],
        paragraphs: [
          "Sebagai gambaran tanggal, pengamatan 12 Desember 2026 menemukan robusta sangrai sekitar Rp120.000–Rp230.000/kg, susu UHT full cream Rp22.000–Rp32.000/liter, gula aren cair Rp45.000–Rp80.000/liter, cup PP 16 oz + tutup Rp350–Rp793 per set, dan es kristal sekitar Rp850–Rp2.000/kg. Harga berubah menurut kota, ongkir, dan promo — pakai rentang ini hanya untuk memeriksa kewajaran harga suppliermu, lalu kunci hitunganmu dengan harga belanja nyatamu.",
        ],
      },
      {
        heading: "Bandingkan 2–3 supplier, siapkan cadangan bahan kritis",
        bullets: [
          "Catat untuk tiap supplier: harga patokan per kg/liter/set, minimal belanja, bisa antar atau tidak, dan ongkir/transportnya. Harga murah yang ongkirnya mahal bisa kalah dari harga sedikit lebih tinggi yang dekat.",
          "Beli grosir untuk bahan yang tahan simpan (cup, gula, kopi kering) secukupnya; bahan segar (susu terbuka, es) dibeli mengikuti target sesi supaya tidak jadi waste.",
          "Siapkan supplier cadangan untuk bahan kritis: susu, cup, dan es. Kehabisan satu bahan di jam ramai sama dengan tutup, walaupun bahan lain masih penuh.",
          "Setiap ganti supplier atau merek bahan, racik cup uji hari itu juga dan sesuaikan takaran bila rasa berubah. Catat perubahan di standar racik, jangan hanya di ingatan.",
        ],
      },
      {
        heading: "Takaran tertulis dalam ml dan gram, ditempel di area racik",
        paragraphs: [
          "Tulis takaran tiap menu dalam mililiter dan gram di dokumen Standar Racik Menu Inti Kopi Gerobakan yang dirujuk bab ini, lalu tempel di area racik. Takaran contoh untuk diuji — bukan resep wajib — misalnya base kopi, susu, gula aren, dan es dalam jumlah yang menghasilkan rasa andalanmu pada ukuran cup pilihanmu; angka pastinya kamu kunci dari uji rasamu sendiri.",
        ],
        bullets: [
          "Takaran yang sama dipakai siapa pun yang meracik, termasuk penjaga gerobak (Bab 7). Rasa yang bergantung pada tangan satu orang tidak bisa dititipkan.",
          "Level gula Bab 2 ditulis sebagai pengurangan pemanis yang jelas dari takaran normal, bukan kira-kira sendok.",
          "Cup uji dicicip sebelum buka tiap sesi (Bab 5). Kalau rasa meleset, yang diperbaiki takaran/bahannya sebelum pembeli pertama, bukan sesudah ada komplain.",
        ],
      },
      {
        heading: "Simpan susu dan base dengan batas yang jelas",
        bullets: [
          "Susu yang sudah dibuka ditutup rapat dan disimpan dingin di cooler box; patokan simpan dingin bahan pangan adalah di bawah 4°C. Susu yang berbau asam atau berubah rasa dibuang dan dicatat sebagai waste, tidak dicampur ke racikan berikutnya.",
          "Base kopi dan gula aren disimpan dalam wadah bersih tertutup, diberi tanda tanggal/jam buat. Tulis batas pakai versimu berdasarkan uji rasa dan kebersihan, lalu patuhi batas itu walaupun bahannya terlihat masih ada.",
          "Bahan kering dan cup disimpan tertutup dari debu, hujan, dan semut selama perjalanan dan di titik mangkal.",
          "Aturan buang yang jelas melindungi pembeli dan namamu. Menghemat waste dengan menjual bahan yang sudah berubah menukar sisa seminggu dengan pelanggan seterusnya.",
        ],
        note: "Dokumen yang dipakai di bab ini: Standar Racik Menu Inti Kopi Gerobakan dan SOP Kebersihan Es, Susu & Peralatan Gerobak.",
      },
      {
        heading: "Uji rasa ke calon pembeli di titikmu, bukan ke keluarga saja",
        bullets: [
          "Bagikan uji rasa menu andalan ke sekitar 10 calon pembeli di titik pilihan: rasa kopi, kemanisan, ukuran cup, dan apakah harga terasa sepadan.",
          "Catat siapa yang bertanya jadwal mangkal atau harga untuk rombongan. Itu sinyal beli yang lebih kuat daripada sekadar bilang enak.",
          "Kalau rasa diterima tetapi harga ditolak, kembali ke tuas Bab 3 (resep, ukuran, harga beli, titik) — jangan langsung memotong takaran susu/kopi sampai rasa andalanmu hilang.",
        ],
      },
    ],
    documents: ["standar-racik-kopi-gerobak", "sop-kebersihan-es-susu"],
    checklist: [
      "Bandingkan harga kopi, susu, dan gula aren dari 2–3 supplier",
      "Tulis takaran standar tiap menu dalam mililiter dan gram",
      "Uji rasa menu andalan ke 10 calon pembeli di titik mangkal",
      "Tulis batas simpan susu terbuka dan base kopi beserta aturan buangnya",
    ],
  },
  {
    title: "SOP Buka, Seduh & Tutup",
    subtitle: "Setup cepat, antrean rapi, stok es dan cup terkendali",
    summary:
      "Jam ramai kopi gerobakan pendek, jadi kecepatan setup dan meracik menentukan berapa cup terjual. Bab ini menyusun urutan buka gerobak, standar kebersihan, cara menangani antrean, pencatatan penjualan di kaki5, sampai rekap kas dan sisa bahan saat tutup.",
    sections: [
      {
        heading: "Datang sebelum ramai, siap sebelum antre",
        paragraphs: [
          "Jam ramai gerobak biasanya pendek. Kalau kamu baru memasang banner dan menyusun cup saat orang sudah lewat, cup yang hilang tidak bisa dikejar sesudah jam ramai lewat. Targetnya sederhana: gerobak sudah siap jualan sebelum arus orang mulai.",
          "Urutan lengkapnya ada di dokumen SOP Buka Gerobak & Setup Titik Mangkal yang dirujuk bab ini. Tulis urutan versimu sendiri, lalu kerjakan dengan urutan yang sama tiap sesi supaya tidak ada yang terlupa:",
        ],
        bullets: [
          "Parkir gerobak di posisi yang sudah diizinkan. Jangan menutup jalan masuk, trotoar pejalan, atau lapak orang lain.",
          "Pasang penanda menu dan harga. Harga harus terbaca sebelum pembeli sampai di depan gerobak, supaya tidak ada tawar-menawar di antrean.",
          "Susun alat searah urutan kerja: cup, es, susu dan gula aren, base kopi, alat segel, lalu serahkan ke pembeli. Tangan yang bolak-balik membuat antrean makin panjang.",
          "Cek stok sesi memakai Checklist Stok per Sesi Mangkal, siapkan uang kembalian, dan letakkan kode QRIS di tempat yang mudah dipindai.",
          "Racik satu cup menu andalan untuk kamu cicip sendiri. Kalau rasanya meleset, perbaiki sebelum pembeli pertama datang.",
        ],
      },
      {
        heading: "Stok berangkat dihitung dari target cup sesi itu",
        paragraphs: [
          "Bawa stok secukupnya untuk target cup sesi itu, bukan sebanyak-banyaknya karena takut kehabisan. Susu yang sudah dibuka dan es yang mencair adalah sisa terbuang (waste) yang memakan sisa Rp5.000 per cup dari contoh hitungan kita.",
          "Kehabisan menjelang akhir jam ramai biasanya lebih murah daripada membuang susu dan es setiap hari. Yang penting stok tidak habis di tengah jam ramai karena kamu salah hitung.",
        ],
        bullets: [
          "Tetapkan stok paling sedikit (minimum) per sesi untuk es, cup, susu, dan base kopi — dan juga batas paling banyak yang kamu bawa.",
          "Susu dan base kopi dibawa dalam wadah tertutup di cooler box. Cup dan sedotan disimpan tertutup supaya tidak kena debu dan hujan di perjalanan.",
          "Catat stok berangkat dan stok pulang. Selisihnya harus cocok dengan cup terjual ditambah waste yang kamu catat.",
          "Kalau stok pulang selalu banyak, kurangi bawaan sesi berikutnya. Kalau sering habis di tengah jam ramai, naikkan sedikit demi sedikit.",
        ],
      },
      {
        heading: "Melayani antrean tanpa mengorbankan rasa",
        bullets: [
          "Sapa pembeli dan catat pesanan berurutan. Kalau antrean panjang, sebutkan perkiraan waktu tunggu — pembeli yang tahu lebih sabar daripada yang dibiarkan menebak.",
          "Pesanan menu yang sama boleh diracik berurutan supaya cepat, tapi takaran tiap cup tetap sama seperti standar tertulis di Bab 4. Cepat tidak boleh dibayar dengan rasa yang berubah-ubah.",
          "Pembeli yang membayar QRIS diarahkan memindai sambil menunggu racikan. Untuk tunai, kembalian sudah kamu siapkan sejak awal sesi.",
          "Cup yang selesai dipanggil dengan nama atau menunya. Untuk pesanan rombongan, beri tanda di cup supaya tidak tertukar.",
          "Tangan yang habis memegang uang, sampah, atau HP dibersihkan dulu sebelum meracik lagi. Es diambil dengan penjepit atau sendok es khusus, bukan tangan dan bukan cup bekas.",
        ],
        note: "Standar kebersihannya mengikuti dokumen SOP Kebersihan Es, Susu & Peralatan Gerobak yang dirujuk bab ini: sebelum buka, selama jualan, dan saat tutup.",
      },
      {
        heading: "Catat penjualan di kaki5, jangan mengandalkan ingatan",
        paragraphs: [
          "Aktifkan aplikasi kaki5 dan isi menu serta harga cup sebelum jualan pertama. Catat penjualan tiap sesi, bukan digabung seminggu, supaya di Bab 7 kamu bisa membaca titik mana yang benar-benar menghasilkan cup.",
        ],
        bullets: [
          "Pisahkan catatan per titik dan per sesi: titik pagi dan titik sore dinilai sendiri-sendiri.",
          "Cup gratis dan cup promo tetap dicatat sebagai cup gratis, supaya angka penjualanmu jujur.",
          "Preorder kantor dicatat terpisah dari penjualan di titik, karena jam dan biayanya berbeda.",
        ],
      },
      {
        heading: "Tutup sesi: rekap kas, sisa bahan, dan titik yang bersih",
        paragraphs: [
          "Isi dokumen Rekap Kas, QRIS & Waste Harian Gerobak tiap selesai sesi, selagi ingatan masih segar. Isinya: cup terjual, uang tunai dan QRIS yang masuk, belanja hari ini (es, susu, retribusi, bensin), sisa bahan, dan waste.",
        ],
        bullets: [
          "Kalau kas selisih, cari sebabnya hari itu juga: cup promo yang lupa dicatat, salah kembalian, atau preorder yang belum masuk catatan.",
          "Susu atau base kopi yang sudah berubah bau/rasa dibuang dan dicatat sebagai waste. Jangan dicampur ke racikan sesi berikutnya.",
          "Cooler box dan alat racik dicuci dan dikeringkan. Alat yang dibiarkan kotor semalam membuat sesi besok mulai dengan masalah.",
          "Tinggalkan titik dalam keadaan bersih. Sampah cup dan sisa es dibawa pulang atau dibuang ke tempat sampah terdekat — titik yang kotor adalah alasan izin mangkal dicabut.",
        ],
      },
    ],
    documents: ["sop-buka-gerobak", "sop-kebersihan-es-susu", "checklist-stok-sesi-mangkal", "rekap-kas-waste-kopi"],
    checklist: [
      "Tulis urutan setup gerobak sampai siap jualan",
      "Tetapkan stok minimum es, cup, susu, dan base kopi per sesi",
      "Aktifkan kaki5 dan isi menu serta harga cup",
      "Biasakan rekap kas dan sisa bahan tiap tutup",
    ],
  },
  {
    title: "Jualan di Titik & Pesanan Kantor",
    subtitle: "Jadwal mangkal yang dikenal pembeli dan preorder WhatsApp",
    summary:
      "Pembeli gerobak datang karena tahu kamu mangkal di mana dan jam berapa. Bab ini mengatur jadwal mangkal yang konsisten, penanda gerobak yang mudah dikenali, serta pesanan WhatsApp untuk kantor dan rombongan olahraga yang mengisi jam sepi tanpa menambah titik.",
    sections: [
      {
        heading: "Jadwal tetap adalah iklan termurahmu",
        paragraphs: [
          "Pembeli gerobak adalah orang yang lewat di jalur yang sama tiap hari. Mereka kembali karena hafal: gerobakmu ada di titik itu, jam segitu. Jadwal yang berubah-ubah tanpa pengumuman memutus hafalan itu.",
        ],
        bullets: [
          "Umumkan jadwal mangkal tetap — titik dan jamnya — di gerobak dan di status/katalog WhatsApp.",
          "Penanda gerobak dibuat mudah dikenali dari jauh: nama dan warna yang sama tiap hari, daftar menu dan harga terbaca.",
          "Kalau terpaksa libur atau pindah titik (hujan deras, titik ditutup, ada acara), umumkan lewat status WA hari itu juga dan sebutkan kapan jadwal normal kembali.",
          "Datang dan buka pada jam yang sama. Sekali-dua kali terlambat di jam ramai, pembeli rutinmu sudah terlanjur membeli di tempat lain.",
        ],
      },
      {
        heading: "Preorder mengisi jam sepi tanpa titik baru",
        paragraphs: [
          "Pesanan rombongan adalah cup tambahan tanpa menambah titik: kantor yang pesan untuk rapat, tim olahraga sesudah latihan, panitia acara di sekitar titikmu. Aturan mainnya mengikuti dokumen SOP Antrean & Pesanan Kantor/Rombongan yang dirujuk bab ini.",
        ],
        bullets: [
          "Format preorder selalu lengkap: nama, kantor/rombongan, jumlah cup per menu, level gula, jam ambil atau antar, alamat, dan cara bayar.",
          "Untuk pesanan di atas jumlah yang kamu tentukan sendiri, minta DP atau transfer dulu sebelum diracik. Cup yang sudah diracik tidak bisa dijual ulang besok.",
          "Atur jam ambil/antar preorder di luar puncak antrean titik kalau bisa, supaya pembeli satuan tidak bubar karena menunggu.",
          "Hitung kemampuanmu jujur: berapa cup yang sanggup kamu racik dalam waktu yang dijanjikan, tanpa membuat antrean titik berhenti.",
          "Beri tanda nama/menu di cup rombongan. Satu cup tertukar bisa jadi komplain satu kantor.",
        ],
      },
      {
        heading: "Contoh kata-kata WhatsApp yang bisa kamu sesuaikan",
        paragraphs: [
          "Ganti nama usaha, titik, jam, dan harga dengan milikmu. Kumpulan lengkapnya — jadwal mangkal, preorder, pindah titik, dan komplain — ada di dokumen Script WhatsApp Jadwal Mangkal, Preorder & Komplain yang dirujuk bab ini:",
          "“Halo Kak, [nama usaha] mangkal hari ini di [titik] jam [jam mulai–jam selesai]. Es kopi susu Rp10.000, bisa pesan dulu lewat WA biar tinggal ambil. Untuk kantor/rombongan, preorder bisa kami antar ke area [alamat] — kirim format: nama, jumlah per menu, level gula, jam antar. Bayar bisa QRIS/transfer. Terima kasih Kak.”",
          "Balasan konfirmasi preorder: “Siap Kak, kami catat: [jumlah] es kopi susu ([level gula]), diambil/diantar jam [jam] ke [alamat]. Total Rp[total], pembayaran [QRIS/transfer/tunai]. Kalau jumlahnya berubah, kabari sebelum jam [batas] ya Kak.”",
        ],
        note: "Kirim penawaran hanya ke kontak yang memang kenal atau pernah membeli, dan berhenti kalau diminta. Mengirim pesan massal ke nomor asing merusak nama usaha yang sedang kamu bangun di titik itu.",
      },
      {
        heading: "Catat sumber penjualan, jaga pembeli yang berulang",
        bullets: [
          "Pisahkan catatan cup dari titik mangkal dan cup dari preorder. Mencampurnya membuat titik terlihat lebih ramai dari sebenarnya.",
          "Catat kantor/rombongan yang pesan berulang beserta hari dan jam biasanya. Mereka penghasilan yang bisa diramalkan — jaga lebih dulu daripada berburu pembeli baru.",
          "Komplain cup (bocor, rasa meleset) ditangani dengan ganti baru atau uang kembali, lalu dicatat di rekap harian.",
          "Kalau rasa dikomplain berulang, yang ditinjau adalah takaran standar dan bahanmu, bukan pembelinya yang dianggap rewel.",
        ],
      },
    ],
    documents: ["sop-antrean-preorder-kantor", "script-wa-kopi-gerobak"],
    checklist: [
      "Umumkan jadwal mangkal tetap di gerobak dan WhatsApp",
      "Siapkan format preorder untuk pesanan kantor/rombongan",
      "Catat sumber penjualan: titik mangkal atau preorder",
      "Tulis aturan menangani komplain cup: ganti baru atau uang kembali, lalu catat",
    ],
  },
  {
    title: "Catatan Titik, KPI & SDM",
    subtitle: "Cup per titik, waste susu-es, dan mengelola penjaga gerobak",
    summary:
      "Titik yang ramai belum tentu menguntungkan kalau waste susu dan esnya besar atau jam ramainya terlalu pendek. Bab ini membaca penjualan per titik dan per jam dari kaki5, menghitung waste, memberi patokan kapan bertahan, pindah jam, atau pindah titik, serta manajemen SDM gerobak: kapan memakai penjaga gerobak per sesi, pembagian tugasnya, upah per sesi dan bonus cup, pelatihan takaran standar, sampai serah terima kas dan stok bila penjaga berhenti. Alat kerjanya dokumen Rekap Kas, QRIS & Waste Harian Gerobak dan tiga dokumen SDM yang dirujuk bab ini.",
    sections: [
      {
        heading: "Baca angka per titik, bukan perasaan",
        paragraphs: [
          "Titik yang terasa ramai belum tentu menghasilkan. Yang menentukan adalah cup terjual, waste, dan kas yang cocok — dibaca per titik dan per sesi dari kaki5 dan rekap harianmu, bukan digabung jadi satu angka besar.",
        ],
        bullets: [
          "Tiap minggu baca: cup per titik, cup per sesi, jam tersibuk, dan menu terlaris di tiap titik. Titik pagi dan titik sore adalah dua usaha kecil yang berbeda; nilai sendiri-sendiri.",
          "Ingat dua label dari Bab 3. Titik impas biaya tetap saja (BEP) pada contoh kita hanya sekitar 7 cup/hari (biaya tetap Rp800 ribu dibagi sisa Rp5.000, lalu dibagi 24 hari jualan; kalkulator memakai 30 hari sehingga tampil 6) — impas segitu belum memberimu penghasilan. Angka ±35 cup/hari di kartu adalah target jualan sehat: termasuk target penghasilan pemilik contoh Rp3 juta/bulan ditambah 10% cadangan waste dan hari sepi. Target 60 cup/hari adalah target titik yang sudah ramai, bukan kewajiban minggu pertama.",
          "Kalau sesudah beberapa minggu cup harianmu tetap jauh di bawah target jualan sehat versimu, yang diuji dulu adalah pindah jam, baru pindah titik.",
          "Ubah satu hal dalam satu waktu — jam, atau titik, atau harga — lalu amati seminggu. Mengubah semuanya sekaligus membuatmu tidak tahu mana yang bekerja.",
          "Umumkan setiap pindah jam/titik ke pembeli. Data yang bagus tidak berguna kalau pelanggan rutinmu datang ke titik lama dan menemukan gerobak kosong.",
        ],
      },
      {
        heading: "Waste susu dan es: sisa yang bocor diam-diam",
        bullets: [
          "Hitung waste mingguan dari rekap: susu terbuka terbuang, base kopi sisa, es mencair, cup rusak. Ubah jadi rupiah, lalu bandingkan dengan sisa per cupmu. Pada contoh sisa Rp5.000/cup, waste Rp50 ribu seminggu sama dengan 10 cup yang terjual percuma.",
          "Waste besar dua hari berturut-turut artinya stok berangkat dikurangi atau target sesi diturunkan — bukan harga dinaikkan untuk menambal.",
          "Susu dan base yang ragu kualitasnya tetap dibuang. Menghemat waste dengan menjual bahan yang sudah berubah rasa menukar margin seminggu dengan pelanggan selamanya.",
          "Waste yang tidak dicatat terlihat seperti kas selisih. Catat waste di dokumen Rekap Kas, QRIS & Waste Harian Gerobak supaya sebabnya jelas.",
        ],
      },
      {
        heading: "Manajemen SDM: kapan memakai penjaga gerobak per sesi",
        paragraphs: [
          "Kopi gerobakan dijual per sesi mangkal, jadi orangnya pun diatur per sesi — bukan karyawan harian penuh sejak awal. Selama satu titik dan satu-dua sesi masih sanggup kamu pegang sendiri dengan rapi, kerjakan sendiri dulu dan buktikan titiknya.",
          "Sinyal waktunya memakai penjaga: dua titik/sesi tidak terpegang sendiri, preorder kantor sering kamu tolak karena tidak ada tangan, atau kamu kelelahan sampai setup sering terlambat dan rekap sering bolong. Pembagian perannya ditulis memakai dokumen Uraian Tugas & Pembagian Peran Kopi Gerobakan:",
        ],
        bullets: [
          "Pemilik memilih titik dan jadwal mangkal, belanja bahan, memegang kas/QRIS, dan menentukan menu, takaran, serta harga cup.",
          "Penjaga gerobak per sesi melakukan setup sebelum jam ramai, meracik sesuai takaran standar, melayani antrean, mencatat penjualan di kaki5, dan rekap kas–waste saat tutup sesi.",
          "Penjaga tidak mengubah takaran, harga, atau promo tanpa persetujuan pemilik. Rasa yang berubah-ubah adalah alasan pembeli tidak kembali.",
          "Tulis juga hal kecil yang sering jadi ribut: siapa membawa gerobak pulang, siapa mencuci cooler box, dan jam berapa penjaga harus sudah sampai di titik.",
        ],
      },
      {
        heading: "Upah per sesi masuk hitungan target sehat — hitung sebelum menjanjikan",
        paragraphs: [
          "Upah ditetapkan tertulis di dokumen Jadwal Kerja, Upah & Bonus Kopi Gerobakan: per sesi mangkal atau per hari dua sesi, kapan dibayar, dan apa syarat bonusnya. Besarnya kamu tentukan sendiri sesuai titik dan kemampuan usahamu — yang wajib adalah upah itu masuk hitungan, bukan dibayar dari sisa yang tidak pernah dihitung.",
          "Caranya: upah per sesi dikali jumlah sesi sebulan menjadi tambahan biaya tetap bulanan. Target jualan sehat versimu lalu dihitung ulang: (biaya tetap + upah sebulan + target penghasilan pemilik), ditambah 10% cadangan, dibagi sisa per cup, lalu dibagi hari jualan sebulan. Hasilnya adalah cup per hari yang harus tercapai supaya upah penjaga dan gajimu sama-sama tertutup.",
        ],
        bullets: [
          "Titik yang cup-nya tidak menutup upah dan bahan harus dievaluasi jam/titiknya. Menambah penjaga di titik yang belum terbukti hanya menambah biaya tetap.",
          "Bonus diambil dari ukuran yang bisa dicek: cup per sesi mencapai target titik itu, waste susu/es rendah, dan rekap kas–QRIS cocok tanpa selisih. Bonus yang syaratnya kabur akan jadi sumber ribut.",
          "Jangan menjanjikan bonus dari omzet kotor tanpa melihat waste dan selisih kas; cup bisa terlihat banyak sementara sisanya bocor.",
          "Upah dibayar pada waktu yang dijanjikan dan dicatat tanda terimanya, sekecil apa pun usahanya. Catatan itu melindungi kamu dan penjagamu.",
        ],
      },
      {
        heading: "Pelatihan dan penilaian penjaga baru",
        paragraphs: [
          "Penjaga baru dilatih memakai Checklist Pelatihan, Penilaian & Serah Terima Kopi Gerobakan, bukan disuruh menebak dari melihatmu bekerja. Urutan latihannya mengikuti pekerjaan nyatanya:",
        ],
        bullets: [
          "Standar racik tiap menu dari takaran tertulis, termasuk level gula dan cara mencicip cup uji sebelum buka.",
          "SOP buka–tutup gerobak: urutan setup, posisi gerobak yang diizinkan, dan cara meninggalkan titik dalam keadaan bersih.",
          "Kebersihan es dan susu: penjepit es khusus, susu terbuka disimpan dingin dan dibuang bila berubah, tangan dibersihkan sesudah memegang uang.",
          "Antrean dan preorder: mencatat pesanan berurutan, tanda cup rombongan, dan format preorder WhatsApp.",
          "Rekap kas harian: cup terjual, tunai dan QRIS, belanja sesi itu, sisa bahan, dan waste — diisi tiap tutup, bukan dirapel.",
          "Minggu pertama, dampingi atau cek hasil sesinya tiap hari. Penilaian per sesi dari angka: cup terjual, waste, selisih kas, ketepatan setup sebelum jam ramai, dan komplain rasa.",
          "Kalau ada yang meleset, betulkan caranya dulu dan latih ulang. Mengganti orang tanpa membetulkan cara kerja biasanya mengulang masalah yang sama.",
        ],
      },
      {
        heading: "Kalau penjaga berhenti: serah terima yang rapi",
        bullets: [
          "Kas dan stok direkap bersama pada sesi terakhir: uang tunai, QRIS, sisa cup, susu, base kopi, dan bahan lain dihitung berdua.",
          "Akses QRIS dan kaki5 diganti kata sandinya, dan nomor WA usaha tetap di tangan pemilik. Daftar pelanggan preorder adalah milik usaha.",
          "Upah sesi terakhir dan bonus yang sudah jadi haknya dibayar dan dicatat tanda terimanya.",
          "Siapkan satu orang cadangan yang sudah pernah dilatih dasar-dasarnya, supaya satu orang berhenti tidak membuat titikmu kosong seminggu.",
          "Dokumen yang dipakai di bab ini: Rekap Kas, QRIS & Waste Harian Gerobak, Uraian Tugas & Pembagian Peran Kopi Gerobakan, Jadwal Kerja, Upah & Bonus Kopi Gerobakan, dan Checklist Pelatihan, Penilaian & Serah Terima Kopi Gerobakan.",
        ],
        note: "Penjaga yang baik menjaga tiga hal sekaligus: rasa yang sama, kas yang cocok, dan titik yang bersih. Nilai ketiganya, bukan hanya cup yang terjual.",
      },
    ],
    documents: ["rekap-kas-waste-kopi", "uraian-tugas-kopi-gerobak", "jadwal-upah-kopi-gerobak", "pelatihan-penilaian-serah-terima-kopi-gerobak"],
    checklist: [
      "Catat cup terjual per titik dan per sesi mangkal",
      "Hitung waste susu, es, dan cup tiap minggu",
      "Review titik terlemah dan putuskan pindah jam atau pindah titik",
      "Susun pembagian peran, jadwal sesi & upah penjaga memakai dokumen SDM bab ini",
      "Latih penjaga baru dari SOP tertulis dan nilai hasil sesi pertamanya",
    ],
  },
  {
    title: "30 Hari Pertama & Rencana Hujan",
    subtitle: "Uji titik, target cup, dan cadangan saat cuaca buruk",
    summary:
      "Sebulan pertama adalah masa uji titik, bukan masa membuktikan menu. Bab penutup ini menyusun target cup bertahap, rencana cadangan saat hujan berkepanjangan atau titik ditutup, dan batas waktu evaluasi sebelum modal tambahan dikeluarkan untuk gerobak kedua.",
    sections: [
      {
        heading: "Bulan pertama adalah masa uji titik",
        paragraphs: [
          "Tiga puluh hari pertama dipakai menjawab satu pertanyaan: titik dan jam ini menghasilkan cup yang cukup atau tidak? Menu yang enak tidak menyelamatkan titik yang arusnya memang tidak ada, dan titik yang bagus bisa terlihat jelek kalau kamu sering terlambat buka.",
          "Karena itu yang dijaga ketat di bulan pertama adalah ketepatan jadwal, takaran yang sama, dan catatan yang lengkap. Tanpa catatan, akhir bulan kamu hanya punya perasaan, bukan bahan keputusan.",
        ],
      },
      {
        heading: "Target cup bertahap minggu 1–4",
        paragraphs: [
          "Tulis targetmu sebelum mulai, memakai patokan Bab 3 dan Bab 7: titik impas biaya tetap saja contohnya sekitar 7 cup/hari (belum berpenghasilan), ±35 cup/hari adalah target jualan sehat termasuk penghasilan pemilik contoh Rp3 juta dan cadangan 10%, dan 60 cup/hari adalah target titik yang sudah ramai. Contoh tangga perencanaan untuk titik baru:",
        ],
        bullets: [
          "Minggu 1: setup rapi dan tepat waktu, rata-rata sekitar 20–25 cup/hari. Yang diuji: jam ramai sebenarnya dan apakah takaranmu diterima pembeli.",
          "Minggu 2: sekitar 30 cup/hari. Yang diuji: pembeli minggu pertama kembali atau tidak, dan preorder pertama masuk atau belum.",
          "Minggu 3: sekitar 35–40 cup/hari, mendekati target jualan sehat. Yang diuji: titik mana yang menyumbang cup, titik mana yang hanya menghabiskan waktu dan es.",
          "Minggu 4: putuskan dari catatan — pertahankan jadwal, geser jam, ganti titik terlemah, atau uji harga lain di titik yang sanggup. Target 60 cup/hari dikejar sesudah titik terbukti.",
          "Buat juga dua skenario tertulis: hari sepi (hujan/libur) dan hari ramai. Skenario sepi menentukan stok berangkat paling sedikit; skenario ramai menentukan stok dan kemampuan racik paling banyak. Keduanya dari pengamatan titikmu, bukan dari angka orang lain.",
        ],
        note: "Tangga di atas contoh perencanaan, bukan janji hasil. Titik di gerbang sekolah besar bisa melewatinya cepat; titik yang salah bisa tidak mencapainya sama sekali — dan itu informasi yang memang dicari bulan pertama.",
      },
      {
        heading: "Rencana hujan, libur, dan titik ditutup",
        bullets: [
          "Siapkan titik cadangan beratap atau jadwal cadangan yang izinnya sudah jelas dari Bab 1. Titik cadangan yang belum dicek izinnya bukan cadangan, hanya harapan.",
          "Di hari hujan, kurangi stok berangkat — terutama susu terbuka dan es — dan dorong preorder kantor/rombongan yang tidak tergantung cuaca di titik.",
          "Hari libur sekolah/kantor adalah hari mati titik utama: geser ke titik olahraga, pasar, atau acara akhir pekan yang sudah kamu amati, atau pakai hari itu untuk belanja grosir dan perawatan gerobak.",
          "Umumkan setiap perpindahan lewat status WA hari itu juga, supaya pembeli rutin tidak datang ke titik kosong.",
          "Catat cuaca tiap sesi di dokumen Catatan Titik Mangkal, Jam Ramai & Cuaca. Sebulan catatan cuaca lebih berguna daripada ingatan soal titik mana yang sepi karena hujan.",
        ],
      },
      {
        heading: "Batas rugi dan keputusan akhir bulan pertama",
        bullets: [
          "Tentukan batas rugi sebelum mulai: berapa dana cadangan yang boleh habis untuk menguji titik, dan tanggal evaluasinya. Melewati batas tanpa data yang membaik berarti berhenti menguji titik itu, bukan menambah modal.",
          "Evaluasi dari catatan, bukan perasaan: cup per titik dan per sesi, waste, selisih kas, dan berapa hari benar-benar jualan. Titik yang ramai tapi waste-nya besar dan titik yang sepi tapi bersih bisa bertukar peringkat sesudah dihitung.",
          "Balik modal kartu 3–6 bulan hanya masuk akal bila cup harian jauh di atas target jualan sehat (contoh Bab 3: 40–50 cup/hari terus-menerus) atau penghasilan pemilik diambil bertahap. Hujan berkepanjangan, titik sepi, atau HPP nyatamu di atas contoh bisa membuat balik modal lebih lama atau tidak terjadi — itu sebabnya batas evaluasi ditulis di depan.",
          "Gerobak kedua hanya dipertimbangkan bila titik pertama stabil di atas target jualan sehat dan ada penjaga terlatih untuk menjalankannya. Dua gerobak di titik yang belum terbukti hanya menggandakan masalahnya.",
          "Kalau sesudah uji yang jujur titik-titik di sekitarmu tidak mencapai angka sehat, menjual kembali gerobak dan alat adalah keputusan bisnis yang sah — jauh lebih murah daripada memaksa usaha yang titiknya memang tidak ada.",
        ],
      },
    ],
    documents: ["catatan-titik-jam-ramai"],
    checklist: [
      "Tulis target cup per hari untuk minggu 1–4",
      "Siapkan titik dan jadwal cadangan untuk musim hujan",
      "Tentukan batas rugi sebelum titik dievaluasi ulang",
      "Tulis keputusan akhir bulan pertama dari catatan: lanjut, geser jam/titik, atau berhenti menguji",
    ],
  },
];

/* Isi awal worksheet CMS Kopi Gerobakan: 36 grup, 68 field.
   Disalin apa adanya dari perdalan terbaru 2026-12-12
   (ide-bisnis-kasirsolo/client/src/kopi-worksheet.ts),
   termasuk rumus rekomendasi buildKopiRecommendation. */


const f = (key, label, type, placeholder, extra) => ({ key, label, type, placeholder, ...(extra || {}) });

/** Kunci = indeks bab (0 = Bab 1). 36 grup, 68 field. */
export const KOPI_WORKSHEET = {
  0: [
    {
      checklistIndex: 0,
      hint: "Amati tiap titik di hari biasa, bukan saat ada acara. Catat jam mulai ramai dan jam mulai sepi.",
      fields: [
        f("kopi_titik1", "Titik calon 1 + siapa yang lewat", "text", "mis. Gerbang sekolah — pelajar & guru", { required: true }),
        f("kopi_titik2", "Titik calon 2 + siapa yang lewat", "text", "mis. Lapangan olahraga — pengunjung sore", { required: true }),
        f("kopi_titik3", "Titik calon 3 + siapa yang lewat", "text", "mis. Area kantor — pekerja istirahat siang", { required: true }),
        f("kopi_jam_ramai", "Jam ramai & jam sepi tiap titik", "textarea", "mis. Titik 1 ramai 06.30–08.00; titik 2 ramai 16.00–18.30", { required: true }),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Pesaing di titik itu, bukan pesaing di internet. Harganya pembanding harga cup-mu di Bab 2.",
      fields: [
        f("kopi_pesaing_titik", "Penjual minuman di tiap titik", "textarea", "mis. Titik 1: es teh & kopi keliling; titik 2: warung kopi", { required: true }),
        f("kopi_harga_pesaing", "Harga cup pesaing terdekat", "number", "10000", { unit: "Rp/cup", required: true }),
      ],
    },
    {
      checklistIndex: 2,
      hint: "Tanya pengelola lahan sebelum mangkal. Retribusi beda-beda tiap daerah dan lokasi; angka ini masuk biaya tetap Bab 3.",
      fields: [
        f("kopi_izin_mangkal", "Izin mangkal: dari siapa, posisi & jamnya", "textarea", "mis. Izin pengelola lapangan, sisi timur, sore hari", { required: true }),
        f("kopi_retribusi_bulan", "Retribusi + parkir + iuran titik", "number", "300000", { unit: "Rp/bln", required: true }),
      ],
    },
    {
      checklistIndex: 3,
      fields: [
        f("kopi_titik_utama", "2 titik utama pilihanmu", "textarea", "mis. Pagi di gerbang sekolah; sore di lapangan", { required: true }),
        f("kopi_titik_cadangan", "1 titik cadangan (izinnya sudah jelas)", "text", "mis. Area beratap dekat pasar", { required: true }),
      ],
    },
    {
      checklistIndex: 4,
      hint: "Skor 1–5 per titik: arus orang + lama jam ramai + kejelasan izin + sedikitnya pesaing. Izin tidak jelas = titik gugur, berapa pun skornya.",
      fields: [
        f("kopi_skor_titik_utama", "Skor titik utama (total 4 hal, maks. 20)", "number", "16", { unit: "poin", required: true }),
        f("kopi_skor_titik_cadangan", "Skor titik cadangan (total 4 hal, maks. 20)", "number", "12", { unit: "poin", required: true }),
      ],
    },
  ],
  1: [
    {
      checklistIndex: 0,
      hint: "Satu andalan, maksimal 4 pendamping yang bahannya berbagi dengan andalan.",
      fields: [
        f("kopi_menu_andalan", "Menu andalan", "text", "mis. Es kopi susu gula aren", { required: true }),
        f("kopi_menu_pendamping", "Menu pendamping (maks. 4)", "textarea", "mis. Kopi hitam, cokelat susu, matcha", { required: true }),
        f("kopi_ukuran_cup", "Ukuran cup andalan", "text", "mis. 16 oz / tulis ml-nya", { required: true }),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Contoh panduan: harga Rp10.000. Harga benarmu dicek dengan modal per cup di Bab 3.",
      fields: [
        f("kopi_harga_andalan", "Harga cup andalan", "number", "10000", { unit: "Rp/cup", required: true }),
        f("kopi_harga_pendamping", "Harga menu pendamping", "textarea", "mis. Kopi hitam Rp…; cokelat susu Rp…", { required: true }),
      ],
    },
    {
      checklistIndex: 2,
      fields: [
        f("kopi_promo_pembuka", "Promo pembuka + batas biaya + kapan berhenti", "textarea", "mis. Hari pertama titik baru saja, batas Rp100 ribu; sesudah itu harga normal", { required: true }),
      ],
    },
    {
      checklistIndex: 3,
      fields: [
        f("kopi_level_gula", "Pilihan level gula & aturan ganti menu", "textarea", "mis. Normal / kurang manis / tanpa gula; menu baru diuji seminggu", { required: true }),
      ],
    },
    {
      checklistIndex: 4,
      fields: [
        f("kopi_posisi_harga", "Harga andalanmu dibanding pesaing Bab 1 + alasannya", "textarea", "mis. Sama Rp10.000; celahku antrean lebih cepat & ada non-kopi", { required: true }),
      ],
    },
  ],
  2: [
    {
      checklistIndex: 0,
      hint: "Contoh modal panduan Rp6 juta (kartu Rp3–8 juta). Isi belanja nyatamu, pisahkan wajib dan menyusul.",
      fields: [
        f("kopi_modal_gerobak", "Gerobak/booth + penanda menu", "number", "2500000", { unit: "Rp", required: true }),
        f("kopi_modal_alat", "Sealer, cooler box, dispenser & alat kecil", "number", "2000000", { unit: "Rp", required: true }),
        f("kopi_modal_bahan_awal", "Bahan & kemasan awal", "number", "1000000", { unit: "Rp", required: true }),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Modal per cup (HPP) = bahan + kemasan + lain-lain. Contoh 3.500+800+700=5.000; harga 10.000; sisa 5.000/cup. Titik impas biaya tetap saja contoh 7 cup/hari (24 hari; kalkulator 30 hari tampil 6). Target jualan sehat termasuk penghasilan pemilik contoh Rp3 jt + cadangan 10% = 35 cup/hari.",
      fields: [
        f("kopi_hpp_bahan", "Bahan per cup (kopi, susu, gula aren, krimer)", "number", "3500", { unit: "Rp/cup", required: true }),
        f("kopi_hpp_kemasan", "Kemasan per cup (cup, segel, sedotan, kantong)", "number", "800", { unit: "Rp/cup", required: true }),
        f("kopi_hpp_lain", "Lain-lain per cup (es, air, gas/listrik, waste kecil)", "number", "700", { unit: "Rp/cup", required: true }),
        f("kopi_biaya_tetap", "Biaya tetap per bulan (retribusi, transport, pulsa, perawatan)", "number", "800000", { unit: "Rp/bln", required: true }),
        f("kopi_target_penghasilan", "Target penghasilan pemilik per bulan", "number", "3000000", { unit: "Rp/bln", required: true }),
        f("kopi_hari_jualan", "Hari jualan per bulan", "number", "24", { unit: "hari", required: true }),
      ],
    },
    {
      checklistIndex: 2,
      fields: [
        f("kopi_dana_cadangan", "Dana cadangan bahan & es 2 minggu pertama", "number", "500000", { unit: "Rp", required: true }),
      ],
    },
    {
      checklistIndex: 3,
      hint: "Harga minimum = modal per cup / (1 − margin target). Contoh modal 5.000, target 50% → harga minimum 10.000.",
      fields: [
        f("kopi_margin_target", "Margin kotor yang kamu targetkan", "number", "50", { unit: "%", required: true }),
      ],
    },
    {
      checklistIndex: 4,
      hint: "Dari pengamatan titikmu sendiri. Hari sepi menentukan stok paling sedikit; hari ramai menentukan stok dan kemampuan racik paling banyak.",
      fields: [
        f("kopi_cup_sepi", "Skenario sepi: cup per hari (hujan/libur)", "number", "15", { unit: "cup/hari", required: true }),
        f("kopi_cup_biasa", "Skenario biasa: cup per hari", "number", "35", { unit: "cup/hari", required: true }),
        f("kopi_cup_ramai", "Skenario ramai: cup per hari (titik sudah ramai)", "number", "60", { unit: "cup/hari", required: true }),
      ],
    },
  ],
  3: [
    {
      checklistIndex: 0,
      hint: "Catat harga per kg/liter/set dan apakah supplier bisa antar. Bandingkan harga per ml/gram yang masuk cup.",
      fields: [
        f("kopi_supplier_banding", "Perbandingan 2–3 supplier kopi, susu, gula aren", "textarea", "Nama toko — harga patokan — minimal belanja — bisa antar/tidak", { required: true }),
        f("kopi_supplier_cadangan", "Supplier cadangan bahan kritis (susu, cup, es)", "textarea", "mis. Cadangan susu: …; cadangan cup/es: …", { required: true }),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Takaran tertulis ditempel di area racik dan dipakai menghitung kebutuhan stok per sesi. Ganti bahan/supplier = uji rasa ulang hari itu juga.",
      fields: [
        f("kopi_takaran_base_ml", "Takaran base kopi menu andalan", "number", "60", { unit: "ml/cup", required: true }),
        f("kopi_takaran_susu_ml", "Takaran susu menu andalan", "number", "100", { unit: "ml/cup", required: true }),
        f("kopi_takaran_aren_ml", "Takaran gula aren/pemanis menu andalan", "number", "20", { unit: "ml/cup", required: true }),
        f("kopi_takaran_es_gram", "Takaran es menu andalan", "number", "120", { unit: "gram/cup", required: true }),
      ],
    },
    {
      checklistIndex: 2,
      fields: [
        f("kopi_uji_rasa", "Hasil uji rasa ke 10 calon pembeli + siapa bertanya jadwal", "textarea", "Rasa, kemanisan, harga sepadan atau tidak; nama/rombongan yang bertanya jadwal mangkal", { required: true }),
      ],
    },
    {
      checklistIndex: 3,
      fields: [
        f("kopi_batas_simpan", "Batas simpan susu terbuka & base kopi + aturan buang", "textarea", "mis. Susu terbuka disimpan dingin, dibuang bila berbau asam; base diberi tanda jam buat", { required: true }),
      ],
    },
  ],
  4: [
    {
      checklistIndex: 0,
      fields: [
        f("kopi_urutan_setup", "Urutan setup sampai siap jualan", "textarea", "mis. Parkir di posisi izin → banner & harga → susun area racik → cek stok → cup uji", { required: true }),
        f("kopi_jam_siap", "Jam gerobak harus sudah siap (sebelum ramai)", "text", "mis. Siap 30 menit sebelum jam ramai titik pagi", { required: true }),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Stok berangkat dihitung dari target cup sesi itu. Sisa susu/es yang terbuang memakan sisa per cup.",
      fields: [
        f("kopi_target_cup_sesi", "Target cup per sesi mangkal", "number", "35", { unit: "cup/sesi", required: true }),
        f("kopi_stok_minimum", "Stok minimum berangkat: es, cup, susu, base", "textarea", "mis. Es … kg; cup …; susu … liter; base … liter", { required: true }),
      ],
    },
    {
      checklistIndex: 2,
      fields: [
        f("kopi_status_kaki5", "Status aplikasi kaki5 + cara catat per titik/sesi", "textarea", "mis. Sudah aktif, menu & harga terisi; sesi pagi dan sore dicatat terpisah", { required: true }),
      ],
    },
    {
      checklistIndex: 3,
      fields: [
        f("kopi_rekap_tutup", "Rekap tiap tutup: kas, QRIS, belanja, sisa bahan", "textarea", "Format rekap harianmu + jam mengisinya", { required: true }),
        f("kopi_waste_catat", "Cara mencatat waste (susu, es, base, cup rusak)", "text", "mis. Ditulis di rekap yang sama, diubah jadi rupiah tiap minggu", { required: true }),
      ],
    },
  ],
  5: [
    {
      checklistIndex: 0,
      fields: [
        f("kopi_jadwal_tetap", "Jadwal mangkal tetap (titik + jam + hari) + diumumkan di mana", "textarea", "mis. Senin–Jumat 06.30–09.00 titik 1; tiap hari 16.00–18.30 titik 2; papan gerobak + status WA", { required: true }),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Cup yang sudah diracik tidak bisa dijual ulang besok — pesanan besar minta DP/transfer dulu, jumlah batasnya kamu tentukan.",
      fields: [
        f("kopi_format_preorder", "Format preorder WhatsApp-mu", "textarea", "Nama / kantor-rombongan / jumlah per menu / level gula / jam ambil-antar / alamat / cara bayar", { required: true }),
        f("kopi_batas_dp", "Preorder di atas berapa cup wajib DP", "number", "20", { unit: "cup", required: true }),
      ],
    },
    {
      checklistIndex: 2,
      fields: [
        f("kopi_sumber_penjualan", "Catatan sumber penjualan: titik vs preorder + pembeli berulang", "textarea", "mis. Tanggal — titik/preorder — cup; kantor/rombongan yang pesan berulang + hari/jam biasanya", { required: true }),
      ],
    },
    {
      checklistIndex: 3,
      fields: [
        f("kopi_aturan_komplain", "Aturan komplain cup (ganti/uang kembali) + cara mencatatnya", "textarea", "mis. Cup bocor/rasa meleset diganti baru atau refund; dicatat di rekap harian", { required: true }),
      ],
    },
  ],
  6: [
    {
      checklistIndex: 0,
      hint: "Bandingkan dengan target jualan sehat versimu di Bab 3, bukan dengan target titik ramai.",
      fields: [
        f("kopi_cup_per_titik", "Cup per titik & per sesi minggu ini", "textarea", "mis. Titik pagi … cup/sesi; titik sore … cup/sesi; preorder … cup", { required: true }),
        f("kopi_jam_tersibuk", "Jam tersibuk & menu terlaris per titik", "textarea", "Dari catatan kaki5 minggu ini", { required: true }),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Waste diubah jadi rupiah dan persen omzet. Pada contoh sisa Rp5.000/cup, waste Rp50 ribu = 10 cup terjual percuma.",
      fields: [
        f("kopi_waste_minggu", "Waste minggu ini (susu, es, base, cup)", "number", "50000", { unit: "Rp/minggu", required: true }),
        f("kopi_cup_terjual_minggu", "Cup terjual minggu ini (semua titik + preorder)", "number", "210", { unit: "cup/minggu", required: true }),
      ],
    },
    {
      checklistIndex: 2,
      hint: "Ubah satu hal dalam satu waktu — jam, atau titik, atau harga — lalu amati seminggu.",
      fields: [
        f("kopi_keputusan_titik", "Keputusan titik terlemah: bertahan / pindah jam / pindah titik + tanggal review", "textarea", "Keputusan + alasan dari angka cup dan waste; tanggal review berikutnya", { required: true }),
      ],
    },
    {
      checklistIndex: 3,
      hint: "Upah per sesi × sesi sebulan = tambahan biaya tetap. Hitung ulang target jualan sehat sebelum menjanjikan upah.",
      fields: [
        f("kopi_peran_penjaga", "Pembagian peran pemilik vs penjaga gerobak", "textarea", "Pemilik: titik, belanja, kas/QRIS, menu & harga. Penjaga: setup, racik standar, antrean, kaki5, rekap", { required: true }),
        f("kopi_upah_sesi", "Upah penjaga per sesi", "number", "50000", { unit: "Rp/sesi" }),
        f("kopi_sesi_sebulan", "Jumlah sesi penjaga per bulan", "number", "24", { unit: "sesi/bln" }),
      ],
    },
    {
      checklistIndex: 4,
      fields: [
        f("kopi_pelatihan_penjaga", "Pelatihan & penilaian penjaga baru + syarat bonus yang bisa dicek", "textarea", "Standar racik, SOP buka–tutup, kebersihan es-susu, antrean/preorder, rekap kas; bonus bila cup capai target + waste rendah + kas cocok", { required: true }),
      ],
    },
  ],
  7: [
    {
      checklistIndex: 0,
      hint: "Contoh tangga perencanaan, bukan janji: minggu 1 sekitar 20–25, minggu 3 mendekati target jualan sehat, 60 dikejar sesudah titik terbukti.",
      fields: [
        f("kopi_target_minggu1", "Target cup/hari minggu 1", "number", "25", { unit: "cup/hari", required: true }),
        f("kopi_target_minggu34", "Target cup/hari minggu 3–4", "number", "35", { unit: "cup/hari", required: true }),
      ],
    },
    {
      checklistIndex: 1,
      fields: [
        f("kopi_rencana_hujan", "Rencana hujan, hari mati & titik ditutup", "textarea", "Titik/jadwal cadangan berizin, stok dikurangi, preorder didorong, pengumuman WA", { required: true }),
      ],
    },
    {
      checklistIndex: 2,
      fields: [
        f("kopi_batas_rugi", "Batas rugi uji titik sebelum evaluasi ulang", "number", "1000000", { unit: "Rp", required: true }),
      ],
    },
    {
      checklistIndex: 3,
      fields: [
        f("kopi_keputusan_akhir_bulan", "Keputusan akhir bulan pertama dari catatanmu", "textarea", "Lanjut / geser jam / ganti titik terlemah / berhenti menguji + alasannya dari cup, waste, dan kas", { required: true }),
      ],
    },
  ],
};

/** Field inti per item: kunci "babIdx-itemIdx", pola Snack. */

/* Isi awal dokumen SOP CMS Kopi Gerobakan: 11 dokumen.
   Disalin apa adanya dari perdalan terbaru 2026-12-12
   (ide-bisnis-kasirsolo/client/src/kopi-sop.ts). */


export const KOPI_SOP_DOCUMENTS = [
  {
    id: "sop-buka-gerobak",
    category: "SOP mangkal",
    title: "SOP Buka Gerobak & Setup Titik Mangkal",
    purpose:
      "Gerobak {{nama_usaha}} siap jualan sebelum jam ramai di titik mana pun, tanpa melanggar aturan lokasi mangkal. Urutan ini yang dilatih ke penjaga gerobak (Bab Titik Mangkal dan Bab SOP Buka, Seduh & Tutup).",
    useWhen:
      "Dipakai setiap sampai di titik mangkal, pagi maupun sore. Isi jam siap dari worksheet Bab 5 (kopi_jam_siap) dan urutan setup versimu (kopi_urutan_setup).",
    sections: [
      {
        heading: "Sebelum berangkat",
        items: [
          "Cek stok berangkat memakai Checklist Stok per Sesi Mangkal: cup, es, susu, base kopi, gula aren, sedotan, kantong, uang kembalian, kantong sampah.",
          "Susu dan base kopi dibawa dalam wadah bersih tertutup di cooler box; cup dan bahan kering tertutup dari debu dan hujan selama perjalanan.",
          "Pastikan banner menu-harga, kode QRIS, lap, penjepit es, dan air bersih untuk bilas alat ikut terbawa. Kekurangan yang baru ketahuan di titik tidak bisa ditambal di jam ramai.",
          "Kalau cuaca atau kabar titik berubah (hujan deras, acara, penutupan), putuskan titik cadangan sebelum berangkat dan umumkan lewat status WA {{wa}}.",
        ],
      },
      {
        heading: "Urutan setup di titik",
        items: [
          "Parkir gerobak di posisi yang disepakati/diizinkan, tidak menutup jalan masuk, trotoar pejalan, atau lapak orang lain. Posisi izin titik ini: __________________.",
          "Pasang penanda menu dan harga yang terbaca dari jarak antrean; tulis jam mangkal hari ini {{jam_operasional}} dan titiknya.",
          "Susun area racik searah urutan kerja: cup → es → susu dan gula aren → base kopi → alat segel → serahkan ke pembeli. Tangan yang bolak-balik memperpanjang antrean.",
          "Cuci/bersihkan tangan, siapkan penjepit es khusus, dan lap area racik sebelum cup pertama diracik.",
          "Racik satu cup uji menu andalan dan cicip. Rasa meleset diperbaiki sekarang (takaran/bahan), bukan sesudah pembeli pertama komplain.",
          "Siapkan uang kembalian dan QRIS {{nama_usaha}} di posisi mudah dipindai. Target: siap jualan pukul ________, sebelum jam ramai mulai.",
        ],
      },
      {
        heading: "Aturan titik dan pengecualian",
        items: [
          "Retribusi/izin titik dicatat: lokasi ____________, biaya Rp____________ per hari/bulan, dibayar ke ____________, bukti bayar disimpan.",
          "Sampah cup dan sisa es dibawa pulang atau dibuang ke tempat sampah terdekat; titik ditinggalkan bersih setiap sesi, tanpa kecuali.",
          "Bila titik ditutup petugas/acara atau ditegur pengelola: berhenti meracik, rapikan gerobak, pindah ke titik cadangan yang sudah berizin, lalu umumkan lewat status WA. Jangan berdebat di depan pembeli.",
          "Bila hujan membuat titik sepi total: kurangi stok yang dibuka (susu/es), dorong preorder, dan catat cuaca di Catatan Titik Mangkal supaya keputusan berikutnya berdasarkan data.",
        ],
      },
      {
        heading: "Catatan selesai setup",
        items: [
          "Catat jam tiba, jam siap jualan, dan kekurangan stok sesi ini di catatan titik. Setup yang sering terlambat adalah kehilangan penjualan, bukan sekadar telat.",
          "Standar lolos setup: harga terbaca, area racik bersih, cup uji rasanya benar, stok sesi cukup, kembalian dan QRIS siap. Satu saja belum, selesaikan sebelum melayani antrean.",
        ],
      },
    ],
  },
  {
    id: "standar-racik-kopi-gerobak",
    category: "Standar racik",
    title: "Standar Racik Menu Inti Kopi Gerobakan",
    purpose:
      "Takaran tertulis per cup supaya rasa es kopi susu {{nama_usaha}} hari ini sama dengan kemarin, siapa pun yang meracik di gerobak (Bab Menu Ramping dan Bab Bahan & Standar Rasa).",
    useWhen:
      "Ditempel di area racik gerobak dan dipakai melatih penjaga baru. Isi takarannya dari worksheet Bab 4 (kopi_takaran_base_ml, kopi_takaran_susu_ml, kopi_takaran_aren_ml, kopi_takaran_es_gram).",
    sections: [
      {
        heading: "Takaran per menu (isi sesuai resepmu)",
        items: [
          "Es kopi susu andalan: base kopi ________ ml, susu ________ ml, gula aren ________ ml, krimer ________, es ________ gram, cup ________ oz/ml.",
          "Kopi hitam: base kopi ________ ml, air ________ ml, gula ________, es ________ gram.",
          "Menu non-kopi 1 (____________): bahan ________ ml, susu ________ ml, pemanis ________ ml, es ________ gram.",
          "Menu non-kopi 2 (____________): bahan ________ ml, susu ________ ml, pemanis ________ ml, es ________ gram.",
          "Level gula pembeli: normal = takaran standar; kurang manis = pemanis dikurangi ________ ml; tanpa gula = tanpa pemanis, sampaikan rasa kopi akan lebih dominan.",
          "Urutan masuk cup dan cara mengaduk/menyegel ditulis di sini supaya hasilnya sama: ________________________________________.",
        ],
      },
      {
        heading: "Standar penyajian (lolos / tidak lolos)",
        items: [
          "Lolos: cup disegel rapat dan tidak bocor, permukaan cup dilap kering, sedotan diberikan terpisah dalam plastik, level gula sesuai pesanan.",
          "Tidak lolos, buat ulang sebelum diserahkan: cup retak/bocor, segel miring, takaran salah menu, atau rasa cup uji sesi itu meleset dan belum diperbaiki.",
          "Pesanan rombongan diberi tanda nama/menu dan level gula di cup supaya tidak tertukar.",
          "Antrean panjang bukan alasan mengurangi takaran. Menu yang sama boleh diracik berurutan, takaran tiap cup tetap standar.",
        ],
      },
      {
        heading: "Ganti bahan, rasa meleset, dan catatan",
        items: [
          "Ganti merek/supplier kopi, susu, atau gula aren = racik cup uji hari itu juga. Bila rasa berubah, sesuaikan takaran dan tulis tanggal serta takaran barunya di dokumen ini.",
          "Komplain rasa dicatat di rekap harian: menu, jam, masalahnya, penyelesaiannya. Komplain yang sama berulang berarti takaran/bahan ditinjau, bukan pembeli yang disalahkan.",
          "Takaran hanya diubah pemilik. Penjaga gerobak tidak mengubah takaran, harga, atau promo tanpa persetujuan pemilik.",
          "Harga tiap menu yang berlaku ditempel bersama standar ini: andalan Rp____________, pendamping Rp____________. Perubahan harga diumumkan sebelum berlaku.",
        ],
      },
    ],
  },
  {
    id: "sop-kebersihan-es-susu",
    category: "SOP kebersihan",
    title: "SOP Kebersihan Es, Susu & Peralatan Gerobak",
    purpose:
      "Menjaga bahan paling rawan di gerobak {{nama_usaha}} — es batu, susu terbuka, base kopi, dan alat takar — tetap bersih dan aman selama sesi mangkal di luar ruangan (Bab Bahan & Standar Rasa dan Bab SOP Buka, Seduh & Tutup).",
    useWhen:
      "Checklist sebelum buka, selama jualan, dan saat tutup, setiap sesi. Batas simpan diisi dari worksheet Bab 4 (kopi_batas_simpan).",
    sections: [
      {
        heading: "Sebelum buka",
        items: [
          "Tangan dicuci/bersih sebelum meracik pertama; kuku dan luka terbuka ditutup/ditangani supaya tidak kontak bahan pangan.",
          "Cooler box, termos es, wadah base/susu, gelas ukur, dan sendok takar dalam keadaan bersih dan kering dari sesi sebelumnya. Alat yang masih bau susu kemarin dicuci dulu, bukan dipakai.",
          "Es batu dari penjual yang jelas (es kristal/food grade), dibawa tertutup. Es yang sudah tercampur kotoran di perjalanan tidak dipakai untuk minuman.",
          "Susu yang sudah dibuka dicek bau dan rasanya sebelum sesi. Ragu = buang dan catat waste; jangan menunggu komplain.",
        ],
      },
      {
        heading: "Selama jualan",
        items: [
          "Es batu diambil dengan penjepit/sendok es khusus, tidak dengan tangan dan tidak dengan cup bekas. Penjepit disimpan di wadah bersih, bukan di atas es.",
          "Susu terbuka ditutup rapat dan disimpan dingin di cooler box (patokan simpan dingin bahan pangan di bawah 4°C). Batas pakai susu terbuka versi usaha ini: ____________.",
          "Base kopi dan gula aren dalam wadah bersih tertutup bertanda jam buat. Batas pakai base versi usaha ini: ____________.",
          "Sendok takar dan gelas ukur dibilas air bersih berkala; air bilas diganti, tidak dipakai seharian sampai keruh.",
          "Tangan dibersihkan sesudah memegang uang, sampah, atau HP sebelum meracik lagi. Area racik dilap setiap tumpahan susu/gula supaya tidak mengundang semut dan lalat.",
          "Cup, sedotan, dan bahan kering tetap tertutup dari debu, hujan, dan percikan jalan selama sesi.",
        ],
      },
      {
        heading: "Saat tutup dan aturan buang",
        items: [
          "Sisa susu terbuka dan base kopi dicatat jumlahnya: masih dalam batas pakai atau waste. Yang melewati batas/berubah bau-rasa dibuang, tidak dicampur racikan sesi berikutnya.",
          "Cooler box dan termos es dicuci, dikeringkan, dan dibiarkan terbuka semalaman agar tidak bau. Lap kotor dicuci, bukan dipakai lagi besok apa adanya.",
          "Sampah sesi ini dibawa pulang/dibuang ke tempat sampah; titik ditinggalkan bersih.",
          "Catat waste kebersihan (susu/base/es terbuang) di Rekap Kas, QRIS & Waste Harian Gerobak supaya sebabnya terlihat di review mingguan Bab 7.",
        ],
      },
    ],
  },
  {
    id: "checklist-stok-sesi-mangkal",
    category: "Checklist stok",
    title: "Checklist Stok per Sesi Mangkal",
    purpose:
      "Memastikan gerobak {{nama_usaha}} berangkat dengan stok cukup untuk satu sesi tanpa membawa berlebihan yang jadi waste susu dan es (Bab Gerobak, Modal & HPP dan Bab SOP Buka, Seduh & Tutup).",
    useWhen:
      "Diisi sebelum berangkat dan dicocokkan saat tutup. Target cup sesi dari worksheet Bab 5 (kopi_target_cup_sesi); kebutuhan bahan = target cup × takaran Bab 4.",
    sections: [
      {
        heading: "Stok berangkat (dari target cup sesi ini)",
        items: [
          "Tanggal/sesi: ____________  Titik: __________________  Target cup sesi ini: ________  Cuaca perkiraan: ____________",
          "Kebutuhan hitungan: base kopi ________ ml, susu ________ ml/kotak, gula aren ________ ml, es ________ kg, cup ________ pcs. Tambahkan cadangan wajar, bukan berlipat-lipat.",
          "Cup + tutup: ________  Sedotan: ________  Plastik kantong: ________  Stiker/tanda cup rombongan: ________",
          "Air bersih: ________ liter  Uang kembalian: Rp____________  QRIS, banner menu-harga, lap, penjepit es, kantong sampah: siap / belum.",
          "Stok minimum yang tidak boleh kurang sebelum berangkat: es ________, cup ________, susu ________, base ________. Kurang dari minimum = belanja dulu atau turunkan target sesi dan catat.",
        ],
      },
      {
        heading: "Stok pulang, waste, dan cocokkan",
        items: [
          "Sisa cup: ________  Sisa susu terbuka: ________  Sisa base kopi: ________  Es mencair terbuang: ________",
          "Cup terjual sesi ini: ________  Cup gratis/promo: ________  Waste bahan senilai kira-kira Rp____________.",
          "Cocokkan: stok berangkat − stok pulang − waste harus masuk akal dibanding cup terjual + cup gratis. Selisih besar dicari sebabnya hari itu juga.",
          "Stok yang harus dibeli sebelum sesi berikutnya: ________________________________________  Supplier: __________________",
        ],
      },
      {
        heading: "Aturan menyesuaikan bawaan",
        items: [
          "Sisa susu/es besar dua sesi berturut-turut di titik yang sama: kurangi bawaan sesi berikutnya di titik itu, jangan menaikkan harga untuk menambal waste.",
          "Kehabisan di tengah jam ramai dua kali berturut-turut: naikkan bawaan sedikit demi sedikit dan catat jam habisnya; kehabisan menjelang akhir jam ramai biasanya lebih murah daripada waste harian.",
          "Hari hujan/libur: pakai target skenario sepi worksheet Bab 3 untuk stok berangkat, terutama susu terbuka dan es.",
        ],
      },
    ],
  },
  {
    id: "catatan-titik-jam-ramai",
    category: "Dokumen evaluasi",
    title: "Catatan Titik Mangkal, Jam Ramai & Cuaca",
    purpose:
      "Membaca titik {{nama_usaha}} mana yang benar-benar menghasilkan: cup per sesi, jam tersibuk, waste, dan pengaruh cuaca, sebagai dasar bertahan, pindah jam, atau pindah titik (Bab Titik Mangkal dan Bab Catatan Titik, KPI & SDM).",
    useWhen:
      "Diisi setiap selesai sesi mangkal; dibaca ulang tiap akhir minggu bersama worksheet Bab 7 (kopi_cup_per_titik, kopi_keputusan_titik).",
    sections: [
      {
        heading: "Format catatan sesi",
        items: [
          "Tanggal: ____________  Titik: __________________  Sesi/jam mangkal: ____________  Penjaga: __________________",
          "Cuaca: cerah / mendung / hujan ________ jam. Acara khusus di sekitar titik: ____________  Hari libur sekolah/kantor: ya / tidak.",
          "Cup terjual di titik: ________  Cup preorder: ________  Cup gratis/promo: ________  Omzet: Rp____________  Menu terlaris: __________________",
          "Jam tersibuk: ____________  Jam sepi: ____________  Antrean terpanjang kira-kira ________ orang  Jam stok habis (bila ada): ____________",
          "Waste sesi ini senilai Rp____________  Selisih kas: Rp____________  Kendala titik: retribusi / ditegur / pesaing baru / jalan ditutup / lainnya: ____________",
        ],
      },
      {
        heading: "Keputusan mingguan",
        items: [
          "Bandingkan cup per sesi dan waste tiap titik dengan target jualan sehat worksheet Bab 3. Titik ramai dengan waste besar bisa kalah untung dari titik lebih sepi yang bersih.",
          "Titik dengan cup per jam terendah dua minggu berturut-turut diuji pindah jam dulu, baru pindah titik. Ubah satu hal dalam satu waktu lalu amati seminggu.",
          "Titik hujan yang selalu sepi disiapkan jadwal cadangan: preorder kantor/rombongan atau titik beratap yang izinnya jelas.",
          "Jadwal mangkal tetap diumumkan ke pembeli di gerobak dan WA {{wa}}; pindah jam/titik tanpa pengumuman menghilangkan pelanggan rutin.",
          "Keputusan minggu ini: bertahan / pindah jam / pindah titik / berhenti menguji titik ____________. Alasan dari angka: ________________________________________  Review berikutnya tanggal: ____________",
        ],
      },
    ],
  },
  {
    id: "sop-antrean-preorder-kantor",
    category: "SOP layanan",
    title: "SOP Antrean & Pesanan Kantor/Rombongan",
    purpose:
      "Menangani jam ramai pendek dan pesanan rombongan {{nama_usaha}} tanpa membuat antrean pembeli satuan bubar dan tanpa mengorbankan takaran standar (Bab Jualan di Titik & Pesanan Kantor).",
    useWhen:
      "Dipakai saat antrean terbentuk dan saat ada preorder WhatsApp. Batas DP diisi dari worksheet Bab 6 (kopi_batas_dp).",
    sections: [
      {
        heading: "Antrean di gerobak",
        items: [
          "Sapa dan catat pesanan berurutan: menu, level gula, nama pemesan untuk rombongan. Sebutkan perkiraan waktu tunggu bila antrean lebih dari ________ cup.",
          "Racik menu yang sama berurutan untuk mempercepat, tetap dengan takaran standar per cup dari Standar Racik. Cepat tidak dibayar rasa yang berubah.",
          "Pembayaran QRIS diarahkan sambil menunggu racikan; uang tunai disiapkan kembaliannya sejak awal sesi supaya kasir tidak menghentikan racik.",
          "Cup selesai dipanggil dengan nama/menu dan level gulanya, bukan dibiarkan menumpuk tanpa pemilik. Cup tertukar diganti baru dan dicatat.",
          "Pembeli yang membatalkan sesudah cup diracik: cup dicatat waste/promo, bukan dijual ulang ke pembeli berikutnya.",
        ],
      },
      {
        heading: "Preorder kantor/rombongan",
        items: [
          "Format preorder wajib lengkap: nama, instansi/rombongan, jumlah cup per menu, level gula, jam ambil/antar, alamat, cara bayar. Pesanan belum dikunci sebelum format lengkap dan dikonfirmasi balik.",
          "Preorder di atas ________ cup diminta DP/transfer dulu sebelum diracik. Cup yang sudah diracik tidak bisa dijual ulang besok.",
          "Cek kemampuan racik sebelum menjanjikan jam: ________ cup dalam ________ menit tanpa menghentikan antrean titik. Jam ambil/antar diatur di luar puncak antrean bila memungkinkan.",
          "Perubahan jumlah/menu terakhir diterima sampai pukul ________ sebelum jam ambil; sesudah itu jumlah terkunci dan disampaikan sopan di konfirmasi awal.",
          "Pesanan rombongan yang batal sesudah diracik dicatat nama dan kejadiannya; preorder berikutnya dari pemesan yang sama wajib DP penuh.",
        ],
      },
      {
        heading: "Catatan dan batas janji",
        items: [
          "Cup preorder dicatat terpisah dari cup titik di kaki5 dan rekap harian, supaya titik tidak terlihat lebih ramai dari sebenarnya.",
          "Jangan menjanjikan antar ke alamat di luar area ____________ atau jam yang bentrok jam ramai titik. Menolak dengan jelas lebih baik daripada terlambat dan cup mencair.",
          "Kantor/rombongan yang pesan berulang dicatat hari dan jam biasanya; mereka dijaga lebih dulu daripada berburu pembeli baru.",
        ],
      },
    ],
  },
  {
    id: "rekap-kas-waste-kopi",
    category: "Dokumen kas",
    title: "Rekap Kas, QRIS & Waste Harian Gerobak",
    purpose:
      "Menutup hari {{nama_usaha}} dengan angka yang cocok: cup terjual, uang tunai, QRIS, belanja sesi, dan waste bahan yang menggerus sisa per cup (Bab SOP Buka, Seduh & Tutup dan Bab Catatan Titik, KPI & SDM).",
    useWhen:
      "Diisi setiap tutup gerobak, sebelum pulang atau sesampai rumah, selagi ingatan segar. Ringkasan mingguannya masuk worksheet Bab 7 (kopi_waste_minggu, kopi_cup_terjual_minggu).",
    sections: [
      {
        heading: "Rekap hari ini",
        items: [
          "Tanggal: ____________  Titik/sesi: __________________  Penjaga: __________________  Cuaca: ____________",
          "Cup terjual di titik: ________  Cup preorder: ________  Cup gratis/promo: ________  Total cup keluar: ________",
          "Omzet tunai: Rp____________  Omzet QRIS: Rp____________  Total omzet tercatat: Rp____________",
          "Belanja hari ini: es Rp________, susu Rp________, bahan lain Rp________, retribusi Rp________, bensin/transport Rp________, lain-lain Rp________.",
          "Uang tunai di gerobak sesudah belanja: Rp____________  Selisih dari catatan: Rp____________  Upah sesi dibayar: Rp____________",
          "Waste: susu ________, base kopi ________, es ________, cup rusak ________. Nilai waste kira-kira: Rp____________",
          "Sisa stok yang masih layak sesi berikutnya: cup ________, susu belum terbuka ________, base ________, gula aren ________.",
        ],
      },
      {
        heading: "Cek selisih dan tindak lanjut",
        items: [
          "Selisih kas dicari penyebabnya hari itu juga: cup gratis/promo lupa catat, salah kembalian, preorder belum masuk, atau belanja tanpa catatan. Selisih yang belum jelas ditulis apa adanya, bukan ditutup diam-diam.",
          "Waste susu/es besar dua hari berturut-turut berarti stok berangkat dikurangi atau target sesi diturunkan di titik itu (lihat Checklist Stok per Sesi Mangkal).",
          "Omzet dan cup per titik dipisahkan; titik yang ramai tapi waste dan retribusinya besar belum tentu paling untung.",
          "Komplain hari ini: menu ____________, masalah ____________, penyelesaian ____________. Komplain rasa berulang diteruskan ke peninjauan Standar Racik.",
          "Rekap ditutup dan ditandatangani penjaga sesi; pemilik memeriksa rekap dan QRIS pada hari yang sama. Rekap bolong adalah temuan penilaian penjaga, bukan urusan sepele.",
        ],
      },
    ],
  },
  {
    id: "script-wa-kopi-gerobak",
    category: "Script WhatsApp",
    title: "Script WhatsApp Jadwal Mangkal, Preorder & Komplain",
    purpose:
      "Contoh pesan {{nama_usaha}} untuk mengumumkan jadwal titik, menerima preorder kantor, mengabarkan pindah titik, dan menangani cup yang bermasalah (Bab Jualan di Titik & Pesanan Kantor).",
    useWhen:
      "Dipakai di status/katalog WA, pesan ke pelanggan rutin yang memang kenal/pernah membeli, dan chat preorder. Berhenti mengirim penawaran bila diminta.",
    sections: [
      {
        heading: "Jadwal mangkal dan preorder",
        items: [
          "Halo Kak, {{nama_usaha}} mangkal hari ini di ____________ jam {{jam_operasional}}. Es kopi susu Rp____________, bisa pesan dulu lewat WA {{wa}} biar tinggal ambil.",
          "Untuk kantor/rombongan: preorder minimal ________ cup bisa diantar ke area {{alamat}}. Kirim format: nama, instansi, jumlah per menu, level gula, jam antar, alamat, cara bayar. Pembayaran bisa QRIS/transfer; di atas ________ cup kami minta DP dulu ya Kak.",
          "Konfirmasi preorder: Siap Kak, kami catat: ________ cup (menu ____________, level gula ____________), diambil/diantar jam ____________ ke ____________. Total Rp____________, pembayaran ____________. Kalau jumlahnya berubah, kabari sebelum jam ____________ ya Kak.",
          "Pengingat jadwal tetap: Jadwal kami: ____________ di ____________, ____________ di ____________. Simpan nomor ini ya Kak, info pindah titik kami kabarkan di status WA.",
        ],
      },
      {
        heading: "Pindah titik, libur, dan stok habis",
        items: [
          "Info pindah titik: Hari ini kami pindah ke ____________ karena ____________, jam ____________. Jadwal besok kembali seperti biasa, terima kasih Kak.",
          "Info libur: Hari ini {{nama_usaha}} libur karena ____________. Kami mangkal lagi ____________ di ____________. Preorder untuk besok tetap bisa masuk lewat WA {{wa}}.",
          "Info stok habis: Mohon maaf Kak, menu ____________ hari ini sudah habis di titik ____________. Menu yang masih ada: ____________. Besok kami siapkan lagi sesuai jadwal.",
          "Jangan menjanjikan jam/titik yang belum pasti izinnya. Kabar yang berubah-ubah membuat pembeli rutin berhenti mengandalkan jadwalmu.",
        ],
      },
      {
        heading: "Komplain cup",
        items: [
          "Mohon maaf Kak, cup-nya kenapa ya? Boleh ceritakan menunya, level gulanya, dan jam belinya, kami cek racikan sesi itu.",
          "Cup yang bocor/rasanya meleset kami ganti baru di titik mangkal terdekat, atau kami refund lewat QRIS/transfer. Kakak pilih yang mana?",
          "Terima kasih sudah memberi tahu Kak. Catatan Kakak kami pakai untuk memeriksa takaran dan bahan sesi itu supaya tidak terulang.",
          "Catat komplain di rekap harian: menu, masalah, penyelesaian, dan apakah cup diganti/refund. Rasa yang dikomplain berulang berarti takaran standar ditinjau pemilik.",
        ],
      },
    ],
  },
  {
    id: "uraian-tugas-kopi-gerobak",
    category: "Dokumen SDM",
    title: "Uraian Tugas & Pembagian Peran Kopi Gerobakan",
    purpose:
      "Menulis siapa mengerjakan apa di Kopi Gerobakan {{nama_usaha}} supaya pekerjaan tidak bergantung pada ingatan pemilik dan penjaga baru tahu batas tugasnya sejak hari pertama (Bab Catatan Titik, KPI & SDM).",
    useWhen:
      "Dipakai saat mulai memakai penjaga gerobak pertama, saat menambah helper, dan dibacakan ulang bila pembagian tugas mulai tumpang tindih. Peran diisi dari worksheet Bab 7 (kopi_peran_penjaga).",
    sections: [
      {
        heading: "Peran dan tanggung jawab",
        items: [
          "Pemilik/operator utama: memilih titik dan jadwal mangkal, belanja bahan, memegang kas dan QRIS, menentukan menu, takaran, dan harga cup, memeriksa rekap harian.",
          "Penjaga gerobak per sesi: datang sebelum jam ramai, setup gerobak di posisi izin, meracik sesuai Standar Racik, melayani antrean, mencatat penjualan di kaki5, dan rekap kas–waste saat tutup sesi.",
          "Helper setup & preorder (bila ada): membantu angkut dan setup, menyiapkan pesanan kantor/rombongan, mengantar preorder dekat titik, dan menjaga antrean satuan tetap jalan.",
          "Penjaga tidak mengubah takaran, harga, promo, titik, atau jadwal tanpa persetujuan pemilik; perubahan yang disetujui dicatat di Catatan Titik Mangkal.",
          "Hal kecil yang ditulis sekalian: siapa membawa gerobak pulang, siapa mencuci cooler box dan alat racik, jam penjaga harus tiba di titik ____________, dan siapa memegang kunci gerobak.",
        ],
      },
      {
        heading: "Aturan kerja yang disepakati di awal",
        items: [
          "Jadwal sesi, jam tiba, hari libur, dan cara izin tidak masuk ditulis sebelum mulai bekerja; izin mendadak dikabari ke {{wa}} sesegera mungkin supaya titik tidak kosong tanpa kabar.",
          "Uang usaha, stok, QRIS, dan alat tidak dipakai untuk keperluan pribadi tanpa izin dan catatan. Cup gratis untuk siapa pun dicatat sebagai cup gratis.",
          "Masalah pembeli, bahan rusak/terbuang, selisih kas, dan teguran pengelola titik dilaporkan hari itu juga, bukan ditutup sendiri.",
          "Kesepakatan kerja sederhana ditandatangani dua pihak: nama, posisi, dasar upah per sesi, jadwal, dan tanggal mulai. Sesuaikan isinya dengan ketentuan ketenagakerjaan yang berlaku di daerahmu.",
          "Kebersihan adalah bagian tugas, bukan tambahan: tangan bersih sebelum meracik, penjepit es khusus, susu/base sesuai batas simpan, titik ditinggalkan bersih.",
        ],
      },
      {
        heading: "Data penjaga/helper",
        items: [
          "Nama lengkap: __________________  No. WA aktif: __________________",
          "Alamat tinggal: ______________________________________________________",
          "Kontak darurat (nama + hubungan + no. HP): ______________________________",
          "Posisi: __________________  Tanggal mulai: ____________  Dasar upah: Rp____________ per sesi",
          "Catatan keahlian/pengalaman sebelumnya: __________________________________  Titik/sesi yang dipegang: __________________",
        ],
      },
    ],
  },
  {
    id: "jadwal-upah-kopi-gerobak",
    category: "Dokumen SDM",
    title: "Jadwal Kerja, Upah & Bonus Kopi Gerobakan",
    purpose:
      "Mengatur jadwal per sesi, dasar upah, dan bonus Kopi Gerobakan {{nama_usaha}} secara tertulis supaya upah masuk hitungan target jualan sehat dan tidak jadi sumber salah paham (Bab Catatan Titik, KPI & SDM).",
    useWhen:
      "Diisi sebelum penjaga mulai, ditinjau ulang saat titik/sesi berubah, dan dipakai tiap pembayaran upah. Upah dan sesi diisi dari worksheet Bab 7 (kopi_upah_sesi, kopi_sesi_sebulan) lalu target sehat dihitung ulang.",
    sections: [
      {
        heading: "Pola jadwal kerja per sesi",
        items: [
          "Jadwal per sesi mangkal, bukan hari penuh: sesi pagi pukul ____________–____________ di titik ____________, sesi sore pukul ____________–____________ di titik ____________.",
          "Penjaga datang ____________ menit sebelum jam ramai untuk setup; keterlambatan setup adalah kehilangan penjualan, bukan sekadar telat.",
          "Jadwal mingguan ditulis di gerobak dan WhatsApp {{wa}} supaya pembeli tahu titik dan jam yang sama. Perubahan jadwal dikabarkan ke penjaga dan pembeli sebelum berlaku.",
          "Catat kehadiran per sesi beserta titik mangkal dan cuaca hari itu, nyambung ke Catatan Titik Mangkal, Jam Ramai & Cuaca.",
          "Hari libur dan pengganti sesi ditulis di depan: bila penjaga berhalangan, siapa penggantinya ____________ dan berapa lama sebelumnya harus berkabar ____________.",
        ],
      },
      {
        heading: "Dasar upah dan kaitannya ke hitungan usaha",
        items: [
          "Dasar upah penjaga (pilih satu dan tulis): per sesi mangkal Rp____________ / per hari dua sesi Rp____________ / upah pokok Rp____________ + bonus cup.",
          "Upah per sesi × sesi sebulan = tambahan biaya tetap bulanan. Target jualan sehat dihitung ulang: (biaya tetap + upah sebulan + target penghasilan pemilik) / sisa per cup / hari jualan, ditambah cadangan 10%. Titik yang cup-nya tidak menutup upah dan bahan dievaluasi jam/titiknya, bukan dipaksa jalan.",
          "Uang transport ke titik mangkal: Rp____________ per sesi, dibayar terpisah bila titiknya jauh, dan dicatat di rekap harian.",
          "Pembayaran upah: harian sesudah rekap kas / mingguan setiap hari ____________. Tulis pilihannya dan bayar pada waktu yang dijanjikan.",
          "Upah masa pelatihan: Rp____________ per sesi selama ____________ sesi/hari, sesudah itu dasar upah penuh di atas.",
        ],
      },
      {
        heading: "Bonus dan catatan pembayaran",
        items: [
          "Bonus Rp____________ per periode bila cup terjual per sesi mencapai target titik itu, waste susu/es rendah, dan rekap kas–QRIS cocok tanpa selisih.",
          "Bonus dihitung dari catatan yang bisa dicek dua pihak (kaki5, rekap kas–waste, catatan titik, catatan komplain), bukan dari omzet kotor saja dan bukan dari perasaan.",
          "Catatan pembayaran: tanggal | nama | sesi yang dikerjakan | upah | bonus | transport | potongan (bila ada, sebutkan alasannya) | total diterima | tanda tangan penerima.",
          "Keterlambatan pembayaran upah dikabari sebelum tanggalnya beserta tanggal pengganti; upah yang sering telat membuat penjaga bagus pergi lebih dulu.",
        ],
      },
    ],
  },
  {
    id: "pelatihan-penilaian-serah-terima-kopi-gerobak",
    category: "Dokumen SDM",
    title: "Checklist Pelatihan, Penilaian & Serah Terima Kopi Gerobakan",
    purpose:
      "Memastikan penjaga baru Kopi Gerobakan {{nama_usaha}} dilatih dari SOP tertulis, dinilai dari ukuran yang jelas, dan menyerahkan pekerjaan dengan rapi bila berhenti — supaya rasa, kas, dan jadwal titik tidak ikut hilang bersama orangnya (Bab Catatan Titik, KPI & SDM).",
    useWhen:
      "Dipakai pada sesi-sesi pertama penjaga baru, penilaian berkala per sesi/mingguan, dan hari terakhir bila penjaga berhenti. Isiannya nyambung worksheet Bab 7 (kopi_pelatihan_penjaga).",
    sections: [
      {
        heading: "Pelatihan penjaga baru (centang bila sudah bisa sendiri)",
        items: [
          "Standar Racik Menu Inti: takaran ml/gram tiap menu, level gula, cup uji sebelum buka, sampai rasa cup sama siapa pun yang meracik.",
          "SOP Buka Gerobak & Setup Titik Mangkal: posisi izin, urutan setup, jam siap sebelum ramai, dan cara meninggalkan titik dalam keadaan bersih.",
          "SOP Kebersihan Es, Susu & Peralatan Gerobak: penjepit es khusus, batas simpan susu terbuka dan base, tangan bersih sesudah memegang uang, aturan buang bahan berubah.",
          "Melayani antrean jam ramai dan SOP Antrean & Pesanan Kantor/Rombongan: catat berurutan, tanda cup rombongan, format preorder dan batas DP.",
          "Mencatat penjualan di kaki5 per titik/sesi, menerima QRIS/tunai, mengisi Checklist Stok dan Rekap Kas, QRIS & Waste Harian tiap tutup.",
          "Selama pelatihan pekerjaan penjaga dicek pemilik sebelum sampai ke pembeli; masa pelatihan ____________ sesi/hari dengan upah pelatihan Rp____________.",
        ],
      },
      {
        heading: "Penilaian per sesi dan berkala",
        items: [
          "Cup terjual per sesi dan per titik dibanding target titik itu. Nilai: baik / cukup / perlu perbaikan — catatan: ____________",
          "Waste susu, es, base, dan cup per sesi dibanding stok berangkat. Nilai: baik / cukup / perlu perbaikan — catatan: ____________",
          "Selisih kas/QRIS dan kelengkapan rekap tutup sesi. Nilai: baik / cukup / perlu perbaikan — catatan: ____________",
          "Ketepatan setup sebelum jam ramai, kebersihan area racik dan titik, serta komplain rasa/pelayanan. Nilai: baik / cukup / perlu perbaikan — catatan: ____________",
          "Hasil penilaian dibicarakan langsung: yang sudah baik dipertahankan, yang kurang diberi target dan batas waktu perbaikan yang jelas, lalu dilatih ulang caranya.",
          "Penilaian buruk yang sama berulang sesudah dilatih ulang berarti posisinya yang tidak cocok; putuskan dengan data catatan sesi, bukan emosi.",
        ],
      },
      {
        heading: "Serah terima bila berhenti",
        items: [
          "Takaran standar, jadwal titik, dan catatan titik terakhir diserahkan tertulis; stok bahan, cup, dan es dihitung bersama pada sesi terakhir.",
          "Kas sesi terakhir direkap dan diserahkan; akses QRIS/aplikasi kaki5 usaha diganti kata sandinya bila pernah dibagikan, dan nomor WA usaha tetap di tangan pemilik.",
          "Kunci gerobak, cooler box, dan peralatan yang pernah dipegang dikembalikan bersih; kondisi alat dicatat.",
          "Upah dan bonus sesi terakhir yang sudah jadi haknya dihitung, dibayar, dan dicatat tanda terimanya.",
          "Tanggal berhenti dan alasan (bila disampaikan) dicatat; hubungan baik dijaga karena penjaga lama sering jadi sumber rekomendasi pengganti. Siapkan satu cadangan terlatih dasar supaya satu orang berhenti tidak mengosongkan titik seminggu.",
        ],
      },
    ],
  },
];
