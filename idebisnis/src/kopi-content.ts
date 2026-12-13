/* DRAF LENGKAP Kopi Gerobakan — siap builder (2026-12-12).
   Belum terpasang ke preview/App/repo; tidak ada publikasi, push,
   deploy, atau perubahan harga/paket dari file ini. Saat builder
   memasang sebagai client/src/kopi-content.ts, ubah import di bawah
   menjadi "./snack-box-content".
   Title/subtitle/summary/documents 8 bab persis outline
   CHAPTER_OUTLINES["kopi-gerobak"] di blueprint-chapters.ts.
   Checklist: 27 item existing dipertahankan urutannya, 9 item baru
   DITAMBAH DI AKHIR bab (kunci progress lama tidak bergeser):
   counts lama [4,3,3,3,4,3,4,3] -> baru [5,5,5,4,4,4,5,4] = 36.
   Server CHECKLIST_COUNTS wajib diubah bersamaan oleh builder.
   Bab 5-8 memakai ulang draf kopi-bab5-8-worksheet.draft.ts dengan
   koreksi definisi BEP (lihat bawah); Bab 7 mempertahankan +
   memperdalam section SDM outline.

   ANGKA CONTOH = PRESET KATALOG/KALKULATOR, BUKAN JANJI HASIL:
   Kartu: modal Rp3-8 jt, margin 50-65%, BEP ±35 cup/hari, balik
   modal 3-6 bulan. Preset Kalkulator Untung (data.ts): bahan
   Rp3.500 + kemasan Rp800 + lain Rp700 = HPP (modal per cup)
   Rp5.000, harga Rp10.000, sisa Rp5.000/cup (margin kotor 50%,
   di batas bawah rentang kartu), target titik ramai 60 cup/hari,
   biaya tetap Rp800.000/bulan, modal contoh Rp6.000.000.
   DUA LABEL BEP (wajib tampil beda nama di semua permukaan):
   1) "Titik impas biaya tetap saja (BEP)" = biaya tetap / sisa /
      hari jualan. Contoh 24 hari: 800.000/5.000/24 = 6,7 -> 7
      cup/hari. Kalkulator memakai 30 hari: 5,3 -> 6 cup/hari.
      Impas segini belum memberi gaji pemilik.
   2) "Target jualan sehat (termasuk penghasilan pemilik)" =
      (biaya tetap + target penghasilan pemilik contoh
      Rp3.000.000) / sisa / hari jualan, lalu +10% cadangan
      waste/hari sepi. Contoh: 3.800.000/5.000/24 = 31,7 -> 32
      cup/hari; +10% = 34,8 -> 35 cup/hari = angka kartu ±35.
   Balik modal kartu 3-6 bulan hanya cocok pada contoh volume
   40-50 cup/hari terus-menerus sesudah penghasilan pemilik
   Rp3 jt diambil penuh (40 cup: sisa Rp1 jt/bln -> 6 bulan;
   50 cup: Rp2,2 jt/bln -> 2,7 bulan). Di 35 cup/hari sisanya
   Rp400 ribu/bln. Kalkulator lama (60 cup x 30 hari, tanpa
   penghasilan pemilik) memberi 0,7 bulan — definisinya beda,
   wajib dilabeli, bukan dibandingkan mentah dengan kartu.
   HPP Rp5.000/margin 50% adalah contoh resep ekonomis: register
   dua sumber 12 Des 2026 menemukan simulasi bahan es kopi susu
   UHT+aren kelas menengah bisa di atas itu (lihat
   register-klaim-kopi.md). Pembaca mengganti semua angka contoh
   dengan harga belanja dan titiknya sendiri di lembar isian. */

import type { FullChapter } from "./snack-box-content";

export const KOPI_CHAPTERS: FullChapter[] = [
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
