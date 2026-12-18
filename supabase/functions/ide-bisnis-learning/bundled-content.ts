// Isi lengkap blueprint bawaan SISA — HANYA server (Edge Function).
// Perbandingan bundled vs CMS privat published produksi
// (2026-12-18): 6 dari 8 blueprint bawaan CMS-nya sudah lengkap
// (snack-box-rumahan, dimsum-frozen, laundry-kiloan,
// toko-kelontong-modern, agen-rosok, ayam-geprek-rumahan:
// sections/checklist/worksheet sama persis, SOP CMS >= bundled)
// sehingga salinan bundled-nya DIHAPUS — CMS privat satu-satunya
// sumber isi berbayar untuk blueprint itu, dan bila CMS tidak
// terbaca server menjawab content_not_available jujur, bukan
// menyajikan salinan kode basi.
// Dua blueprint di bawah BELUM lengkap di CMS sehingga bundled-nya
// dipertahankan sebagai sumber pembeli sampai migrasi CMS atas
// perintah pemilik:
// - kopi-gerobak (CMS kopi-gerobakan published): SOP CMS 9 vs
//   bundled 11; hilang rekap-kas-waste-kopi + script-wa-kopi-gerobak.
// - es-teh-jumbo (CMS published): SOP CMS 8 vs bundled 11; hilang
//   sop-seduh-biang-esteh, sop-buka-tutup-kas-esteh,
//   sdm-jadwal-upah-esteh (bab CMS 7 vs bundled 9, tapi total
//   sections/checklist/worksheet sama).
// CMS privat published tetap menang atas salinan ini bila ada.
// Jangan salin isi file ini ke klien web — di sana hanya preview
// Bab 1-2 + 1 contoh SOP. Sesudah kedua SOP CMS dilengkapi,
// hapus file ini + jalur fallback bundled + fallback salinan
// publik lama di index.ts.

export interface BundledChapter {
  title: string;
  subtitle: string;
  summary: string;
  sections: {
    heading: string;
    paragraphs?: string[];
    bullets?: string[];
    note?: string;
  }[];
  documents: string[];
  checklist: string[];
}

export interface BundledWorksheetGroup {
  checklistIndex: number;
  hint?: string;
  competitors?: boolean;
  fields: {
    key: string;
    label: string;
    type: string;
    placeholder: string;
    unit?: string;
    required?: boolean;
  }[];
}

export interface BundledSopDocument {
  id: string;
  category: string;
  title: string;
  purpose: string;
  useWhen: string;
  sections: { heading: string; items: string[] }[];
}

export interface BundledBlueprintContent {
  chapters: BundledChapter[];
  worksheet: BundledWorksheetGroup[][];
  sop: BundledSopDocument[];
  headline: string;
  intro: string;
  coreIntro: string;
  sdmIntro: string;
}

export const BUNDLED_CONTENT: Record<string, BundledBlueprintContent> = {
 "kopi-gerobak": {
  "chapters": [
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
    "sections": [
     {
      "heading": "Belanja wajib dulu, yang menyusul dari keuntungan",
      "paragraphs": [
       "Modal di kartu panduan ini Rp3–8 juta, dengan contoh hitungan Rp6 juta. Itu rentang dan contoh, bukan daftar harga yang berlaku di semua kota. Pisahkan belanja jadi dua daftar supaya modal tidak habis untuk alat yang belum tentu terpakai:"
      ],
      "bullets": [
       "Wajib untuk mulai: gerobak/booth lipat dan penanda menu-harga, cooler box/termos es, dispenser/wadah base dan susu, alat takar dan timbangan kecil, cup sealer atau tutup cup yang rapat, alat kebersihan (penjepit es, lap, kantong sampah), bahan dan kemasan awal.",
       "Menyusul dari keuntungan: alat yang membuat lebih cepat atau rapi tetapi tidak menentukan bisa/tidak bisa jualan, misalnya sealer yang lebih bagus atau gerobak kedua. Gerobak kedua hanya sesudah titik pertama terbukti (Bab 8).",
       "Tulis harga belanja nyatamu di lembar isian bab ini. Total modalmu sendiri itulah yang dipakai menghitung balik modal, bukan contoh Rp6 juta.",
       "Sisihkan dana cadangan bahan dan es untuk 2 minggu pertama di luar belanja alat. Gerobak yang bagus tetapi tidak punya uang belanja susu minggu kedua tetap berhenti jualan."
      ]
     },
     {
      "heading": "Modal per cup (HPP): semua biaya satu cup siap jual",
      "paragraphs": [
       "HPP di sini artinya modal per cup: bahan + kemasan + biaya lain untuk satu cup yang siap diserahkan ke pembeli. Contoh hitungan panduan ini: bahan Rp3.500 + kemasan Rp800 + lain-lain Rp700 = Rp5.000 per cup. Dijual Rp10.000, sisa kotornya Rp5.000 per cup, atau margin 50% dari harga jual. Margin kotor belum dikurangi biaya tetap, upah, dan penghasilan pemilik — itu bukan laba bersih.",
       "Contoh Rp5.000 itu resep ekonomis, bukan patokan semua gerobak. Es kopi susu dengan susu UHT dan gula aren bahan kelas menengah bisa bermodal di atas itu. Kalau modal per cup-mu Rp6.500 dan harga tetap Rp10.000, sisa kotornya Rp3.500 (margin 35%) — di bawah rentang margin kartu 50–65%, dan target cup sehatmu naik jauh. Karena itu hitung dari harga belanjamu sendiri:"
      ],
      "bullets": [
       "Bahan per cup: kopi/base, susu, gula aren/pemanis, krimer — dari takaran tertulis Bab 4 dikali harga beli per gram/ml.",
       "Kemasan per cup: cup, tutup/segel, sedotan, kantong, stiker bila ada.",
       "Lain-lain per cup: es, air, gas/listrik untuk base, dan waste kecil yang wajar. Waste besar dicatat terpisah di Bab 7, bukan disembunyikan di sini.",
       "Harga beli yang dipakai adalah harga grosir tempat kamu benar-benar belanja, termasuk ongkir/transport belanja dibagi jumlah bahan. Harga promo sekali lewat jangan dijadikan patokan selamanya."
      ]
     },
     {
      "heading": "Dua angka yang tidak boleh dicampur: titik impas dan target sehat",
      "paragraphs": [
       "Ada dua hitungan cup per hari di panduan ini, dan namanya sengaja dibedakan supaya tidak membingungkan:"
      ],
      "bullets": [
       "Titik impas biaya tetap saja (BEP): biaya tetap sebulan dibagi sisa per cup, lalu dibagi hari jualan. Contoh: Rp800.000 / Rp5.000 / 24 hari = 6,7, dibulatkan 7 cup/hari. Kalkulator Untung memakai 30 hari, jadi contoh yang sama tampil 6 cup/hari. Impas segini artinya biaya tetap tertutup, tetapi kamu belum bergaji.",
       "Target jualan sehat (termasuk penghasilan pemilik): (biaya tetap + target penghasilan pemilik) dibagi sisa per cup, dibagi hari jualan, lalu ditambah 10% cadangan waste dan hari sepi. Contoh dengan target penghasilan Rp3.000.000: Rp3.800.000 / Rp5.000 / 24 = 31,7, dibulatkan 32 cup/hari; ditambah 10% menjadi 35 cup/hari. Angka ±35 cup/hari di kartu adalah target sehat ini, bukan titik impas biaya tetap saja.",
       "Target 60 cup/hari pada contoh kalkulator adalah target titik yang sudah ramai, bukan kewajiban minggu pertama dan bukan syarat impas.",
       "Kalau ada penjaga gerobak, upah per sesi sebulan ditambahkan ke biaya tetap sebelum menghitung target sehat (Bab 7). Target yang tidak memasukkan upah akan terlihat tercapai padahal uangnya kurang."
      ],
      "note": "Ganti semua angka contoh dengan milikmu: biaya tetap (retribusi Bab 1, transport, pulsa, perawatan), target penghasilanmu, dan hari jualanmu yang sebenarnya. Hari jualan 24 contoh ini bukan aturan; titik sekolah yang libur akhir pekan dan titik olahraga yang ramai akhir pekan hari jualannya berbeda."
     },
     {
      "heading": "Harga minimum dari margin yang kamu targetkan",
      "paragraphs": [
       "Kalau kamu menargetkan margin kotor tertentu, harga minimumnya bisa dihitung mundur: harga minimum = modal per cup dibagi (1 − margin target). Contoh modal Rp5.000 dengan target margin 50%: Rp5.000 / 0,5 = Rp10.000. Contoh modal Rp6.500 dengan target yang sama: Rp13.000 — di atas harga contoh dan mungkin di atas kesanggupan pembeli titikmu.",
       "Di titik itu pilihannya bukan memaksa angka, melainkan mengubah salah satu tuasnya: resep/ukuran cup, harga beli bahan (Bab 4), harga jual, atau titik dan pembelinya. Lembar isian bab ini menghitung harga minimum itu dari isianmu supaya keputusanmu terlihat sebelum belanja besar."
      ]
     },
     {
      "heading": "Skenario sepi, biasa, dan ramai — dan arti balik modal kartu",
      "paragraphs": [
       "Buat tiga skenario cup per hari dari pengamatan titikmu sendiri: hari sepi (hujan/libur), hari biasa, dan hari ramai. Contoh hitungan dengan sisa Rp5.000/cup, 24 hari jualan, biaya tetap Rp800.000, dan penghasilan pemilik Rp3.000.000 diambil penuh:"
      ],
      "bullets": [
       "15 cup/hari: sisa sesudah biaya tetap dan penghasilan pemilik masih minus Rp2.000.000 sebulan. Titik seperti ini belum layak dipertahankan apa adanya.",
       "25 cup/hari: masih minus Rp800.000. Di atas titik impas biaya tetap, tetapi penghasilan pemilik belum tertutup penuh.",
       "35 cup/hari (target sehat contoh): sisa Rp400.000 sebulan. Sehat untuk berjalan, tetapi balik modalnya lama bila penghasilan pemilik diambil penuh sejak awal.",
       "40–50 cup/hari terus-menerus: sisa Rp1.000.000–Rp2.200.000 sebulan, sehingga modal contoh Rp6.000.000 kembali dalam sekitar 6 sampai 2,7 bulan. Di sinilah rentang balik modal kartu 3–6 bulan masuk akal — sebagai skenario volume tinggi yang bertahan, bukan janji.",
       "Kalkulator Untung menampilkan balik modal jauh lebih cepat pada contoh yang sama karena ia menghitung 60 cup × 30 hari tanpa mengurangi penghasilan pemilik. Definisi itu wajib kamu baca labelnya; jangan membandingkan angka kalkulator dan kartu tanpa menyamakan isinya."
      ],
      "note": "Semua skenario di atas contoh hitungan, bukan ramalan penjualan titikmu. Hujan berkepanjangan, titik ditutup, atau modal per cup di atas contoh bisa membuat hasilmu di bawah skenario sepi sekalipun."
     },
     {
      "heading": "Keputusan sebelum belanja besar",
      "bullets": [
       "Lanjut bila: target sehat versimu terlihat sanggup dikejar arus titik pilihan Bab 1, harga minimum marginmu masih masuk akal untuk pembeli titik itu, dan dana cadangan 2 minggu tetap ada sesudah belanja wajib.",
       "Tunda/ubah bila: target sehatmu jauh di atas arus yang teramati, modal per cup memaksa harga yang tidak sanggup dibayar pembeli titik itu, atau modal habis untuk alat menyusul sampai tidak ada cadangan bahan.",
       "Tulis keputusan dan alasannya di lembar isian. Keputusan yang tertulis membuatmu tidak mengulang keraguan yang sama tiap melihat gerobak orang lain."
      ]
     }
    ],
    "documents": [
     "checklist-stok-sesi-mangkal"
    ],
    "checklist": [
     "Buat daftar belanja gerobak wajib vs menyusul",
     "Hitung HPP per cup dan BEP cup per hari pakai Kalkulator Untung",
     "Siapkan dana cadangan bahan dan es untuk 2 minggu pertama",
     "Hitung harga minimum dari margin targetmu dan bandingkan dengan harga Bab 2",
     "Tulis skenario cup hari sepi, biasa, dan ramai dari pengamatan titikmu"
    ]
   },
   {
    "title": "Bahan & Standar Rasa",
    "subtitle": "Base kopi, susu, gula aren, dan takaran yang tidak berubah-ubah",
    "summary": "Pembeli kembali karena rasa cup hari ini sama dengan kemarin. Bab ini membahas pilihan base kopi, susu dan krimer, gula aren cair, kualitas es batu, serta takaran standar per cup yang ditulis dan ditempel di gerobak supaya siapa pun yang meracik hasilnya sama.",
    "sections": [
     {
      "heading": "Bahan yang menentukan rasa dan modal per cup",
      "bullets": [
       "Base kopi: biji/bubuk sangrai atau base cair yang kamu buat sendiri. Yang penting takaran dan kekuatannya tetap; mengganti kopi tanpa uji rasa mengubah menu andalanmu diam-diam.",
       "Susu dan krimer: susu UHT memberi rasa yang lebih mudah sama tiap hari; krimer/SKM mengubah rasa dan modal. Pilih berdasarkan uji rasa dan hitungan Bab 3, bukan hanya yang termurah.",
       "Gula aren cair/pemanis: satuan jualnya beda-beda (liter vs kilogram), jadi bandingkan harga per ml yang benar-benar masuk cup, bukan harga per botol.",
       "Es batu: beli es kristal/food grade dari penjual yang jelas, simpan di termos/cooler tertutup, ambil dengan penjepit khusus. Es adalah bahan pangan, bukan sekadar pendingin.",
       "Cup dan tutup: ukuran sama dengan yang dikunci di Bab 2. Cup lebih besar tanpa harga berubah adalah modal per cup yang naik diam-diam."
      ],
      "paragraphs": [
       "Sebagai gambaran tanggal, pengamatan 12 Desember 2026 menemukan robusta sangrai sekitar Rp120.000–Rp230.000/kg, susu UHT full cream Rp22.000–Rp32.000/liter, gula aren cair Rp45.000–Rp80.000/liter, cup PP 16 oz + tutup Rp350–Rp793 per set, dan es kristal sekitar Rp850–Rp2.000/kg. Harga berubah menurut kota, ongkir, dan promo — pakai rentang ini hanya untuk memeriksa kewajaran harga suppliermu, lalu kunci hitunganmu dengan harga belanja nyatamu."
      ]
     },
     {
      "heading": "Bandingkan 2–3 supplier, siapkan cadangan bahan kritis",
      "bullets": [
       "Catat untuk tiap supplier: harga patokan per kg/liter/set, minimal belanja, bisa antar atau tidak, dan ongkir/transportnya. Harga murah yang ongkirnya mahal bisa kalah dari harga sedikit lebih tinggi yang dekat.",
       "Beli grosir untuk bahan yang tahan simpan (cup, gula, kopi kering) secukupnya; bahan segar (susu terbuka, es) dibeli mengikuti target sesi supaya tidak jadi waste.",
       "Siapkan supplier cadangan untuk bahan kritis: susu, cup, dan es. Kehabisan satu bahan di jam ramai sama dengan tutup, walaupun bahan lain masih penuh.",
       "Setiap ganti supplier atau merek bahan, racik cup uji hari itu juga dan sesuaikan takaran bila rasa berubah. Catat perubahan di standar racik, jangan hanya di ingatan."
      ]
     },
     {
      "heading": "Takaran tertulis dalam ml dan gram, ditempel di area racik",
      "paragraphs": [
       "Tulis takaran tiap menu dalam mililiter dan gram di dokumen Standar Racik Menu Inti Kopi Gerobakan yang dirujuk bab ini, lalu tempel di area racik. Takaran contoh untuk diuji — bukan resep wajib — misalnya base kopi, susu, gula aren, dan es dalam jumlah yang menghasilkan rasa andalanmu pada ukuran cup pilihanmu; angka pastinya kamu kunci dari uji rasamu sendiri."
      ],
      "bullets": [
       "Takaran yang sama dipakai siapa pun yang meracik, termasuk penjaga gerobak (Bab 7). Rasa yang bergantung pada tangan satu orang tidak bisa dititipkan.",
       "Level gula Bab 2 ditulis sebagai pengurangan pemanis yang jelas dari takaran normal, bukan kira-kira sendok.",
       "Cup uji dicicip sebelum buka tiap sesi (Bab 5). Kalau rasa meleset, yang diperbaiki takaran/bahannya sebelum pembeli pertama, bukan sesudah ada komplain."
      ]
     },
     {
      "heading": "Simpan susu dan base dengan batas yang jelas",
      "bullets": [
       "Susu yang sudah dibuka ditutup rapat dan disimpan dingin di cooler box; patokan simpan dingin bahan pangan adalah di bawah 4°C. Susu yang berbau asam atau berubah rasa dibuang dan dicatat sebagai waste, tidak dicampur ke racikan berikutnya.",
       "Base kopi dan gula aren disimpan dalam wadah bersih tertutup, diberi tanda tanggal/jam buat. Tulis batas pakai versimu berdasarkan uji rasa dan kebersihan, lalu patuhi batas itu walaupun bahannya terlihat masih ada.",
       "Bahan kering dan cup disimpan tertutup dari debu, hujan, dan semut selama perjalanan dan di titik mangkal.",
       "Aturan buang yang jelas melindungi pembeli dan namamu. Menghemat waste dengan menjual bahan yang sudah berubah menukar sisa seminggu dengan pelanggan seterusnya."
      ],
      "note": "Dokumen yang dipakai di bab ini: Standar Racik Menu Inti Kopi Gerobakan dan SOP Kebersihan Es, Susu & Peralatan Gerobak."
     },
     {
      "heading": "Uji rasa ke calon pembeli di titikmu, bukan ke keluarga saja",
      "bullets": [
       "Bagikan uji rasa menu andalan ke sekitar 10 calon pembeli di titik pilihan: rasa kopi, kemanisan, ukuran cup, dan apakah harga terasa sepadan.",
       "Catat siapa yang bertanya jadwal mangkal atau harga untuk rombongan. Itu sinyal beli yang lebih kuat daripada sekadar bilang enak.",
       "Kalau rasa diterima tetapi harga ditolak, kembali ke tuas Bab 3 (resep, ukuran, harga beli, titik) — jangan langsung memotong takaran susu/kopi sampai rasa andalanmu hilang."
      ]
     }
    ],
    "documents": [
     "standar-racik-kopi-gerobak",
     "sop-kebersihan-es-susu"
    ],
    "checklist": [
     "Bandingkan harga kopi, susu, dan gula aren dari 2–3 supplier",
     "Tulis takaran standar tiap menu dalam mililiter dan gram",
     "Uji rasa menu andalan ke 10 calon pembeli di titik mangkal",
     "Tulis batas simpan susu terbuka dan base kopi beserta aturan buangnya"
    ]
   },
   {
    "title": "SOP Buka, Seduh & Tutup",
    "subtitle": "Setup cepat, antrean rapi, stok es dan cup terkendali",
    "summary": "Jam ramai kopi gerobakan pendek, jadi kecepatan setup dan meracik menentukan berapa cup terjual. Bab ini menyusun urutan buka gerobak, standar kebersihan, cara menangani antrean, pencatatan penjualan di kaki5, sampai rekap kas dan sisa bahan saat tutup.",
    "sections": [
     {
      "heading": "Datang sebelum ramai, siap sebelum antre",
      "paragraphs": [
       "Jam ramai gerobak biasanya pendek. Kalau kamu baru memasang banner dan menyusun cup saat orang sudah lewat, cup yang hilang tidak bisa dikejar sesudah jam ramai lewat. Targetnya sederhana: gerobak sudah siap jualan sebelum arus orang mulai.",
       "Urutan lengkapnya ada di dokumen SOP Buka Gerobak & Setup Titik Mangkal yang dirujuk bab ini. Tulis urutan versimu sendiri, lalu kerjakan dengan urutan yang sama tiap sesi supaya tidak ada yang terlupa:"
      ],
      "bullets": [
       "Parkir gerobak di posisi yang sudah diizinkan. Jangan menutup jalan masuk, trotoar pejalan, atau lapak orang lain.",
       "Pasang penanda menu dan harga. Harga harus terbaca sebelum pembeli sampai di depan gerobak, supaya tidak ada tawar-menawar di antrean.",
       "Susun alat searah urutan kerja: cup, es, susu dan gula aren, base kopi, alat segel, lalu serahkan ke pembeli. Tangan yang bolak-balik membuat antrean makin panjang.",
       "Cek stok sesi memakai Checklist Stok per Sesi Mangkal, siapkan uang kembalian, dan letakkan kode QRIS di tempat yang mudah dipindai.",
       "Racik satu cup menu andalan untuk kamu cicip sendiri. Kalau rasanya meleset, perbaiki sebelum pembeli pertama datang."
      ]
     },
     {
      "heading": "Stok berangkat dihitung dari target cup sesi itu",
      "paragraphs": [
       "Bawa stok secukupnya untuk target cup sesi itu, bukan sebanyak-banyaknya karena takut kehabisan. Susu yang sudah dibuka dan es yang mencair adalah sisa terbuang (waste) yang memakan sisa Rp5.000 per cup dari contoh hitungan kita.",
       "Kehabisan menjelang akhir jam ramai biasanya lebih murah daripada membuang susu dan es setiap hari. Yang penting stok tidak habis di tengah jam ramai karena kamu salah hitung."
      ],
      "bullets": [
       "Tetapkan stok paling sedikit (minimum) per sesi untuk es, cup, susu, dan base kopi — dan juga batas paling banyak yang kamu bawa.",
       "Susu dan base kopi dibawa dalam wadah tertutup di cooler box. Cup dan sedotan disimpan tertutup supaya tidak kena debu dan hujan di perjalanan.",
       "Catat stok berangkat dan stok pulang. Selisihnya harus cocok dengan cup terjual ditambah waste yang kamu catat.",
       "Kalau stok pulang selalu banyak, kurangi bawaan sesi berikutnya. Kalau sering habis di tengah jam ramai, naikkan sedikit demi sedikit."
      ]
     },
     {
      "heading": "Melayani antrean tanpa mengorbankan rasa",
      "bullets": [
       "Sapa pembeli dan catat pesanan berurutan. Kalau antrean panjang, sebutkan perkiraan waktu tunggu — pembeli yang tahu lebih sabar daripada yang dibiarkan menebak.",
       "Pesanan menu yang sama boleh diracik berurutan supaya cepat, tapi takaran tiap cup tetap sama seperti standar tertulis di Bab 4. Cepat tidak boleh dibayar dengan rasa yang berubah-ubah.",
       "Pembeli yang membayar QRIS diarahkan memindai sambil menunggu racikan. Untuk tunai, kembalian sudah kamu siapkan sejak awal sesi.",
       "Cup yang selesai dipanggil dengan nama atau menunya. Untuk pesanan rombongan, beri tanda di cup supaya tidak tertukar.",
       "Tangan yang habis memegang uang, sampah, atau HP dibersihkan dulu sebelum meracik lagi. Es diambil dengan penjepit atau sendok es khusus, bukan tangan dan bukan cup bekas."
      ],
      "note": "Standar kebersihannya mengikuti dokumen SOP Kebersihan Es, Susu & Peralatan Gerobak yang dirujuk bab ini: sebelum buka, selama jualan, dan saat tutup."
     },
     {
      "heading": "Catat penjualan di kaki5, jangan mengandalkan ingatan",
      "paragraphs": [
       "Aktifkan aplikasi kaki5 dan isi menu serta harga cup sebelum jualan pertama. Catat penjualan tiap sesi, bukan digabung seminggu, supaya di Bab 7 kamu bisa membaca titik mana yang benar-benar menghasilkan cup."
      ],
      "bullets": [
       "Pisahkan catatan per titik dan per sesi: titik pagi dan titik sore dinilai sendiri-sendiri.",
       "Cup gratis dan cup promo tetap dicatat sebagai cup gratis, supaya angka penjualanmu jujur.",
       "Preorder kantor dicatat terpisah dari penjualan di titik, karena jam dan biayanya berbeda."
      ]
     },
     {
      "heading": "Tutup sesi: rekap kas, sisa bahan, dan titik yang bersih",
      "paragraphs": [
       "Isi dokumen Rekap Kas, QRIS & Waste Harian Gerobak tiap selesai sesi, selagi ingatan masih segar. Isinya: cup terjual, uang tunai dan QRIS yang masuk, belanja hari ini (es, susu, retribusi, bensin), sisa bahan, dan waste."
      ],
      "bullets": [
       "Kalau kas selisih, cari sebabnya hari itu juga: cup promo yang lupa dicatat, salah kembalian, atau preorder yang belum masuk catatan.",
       "Susu atau base kopi yang sudah berubah bau/rasa dibuang dan dicatat sebagai waste. Jangan dicampur ke racikan sesi berikutnya.",
       "Cooler box dan alat racik dicuci dan dikeringkan. Alat yang dibiarkan kotor semalam membuat sesi besok mulai dengan masalah.",
       "Tinggalkan titik dalam keadaan bersih. Sampah cup dan sisa es dibawa pulang atau dibuang ke tempat sampah terdekat — titik yang kotor adalah alasan izin mangkal dicabut."
      ]
     }
    ],
    "documents": [
     "sop-buka-gerobak",
     "sop-kebersihan-es-susu",
     "checklist-stok-sesi-mangkal",
     "rekap-kas-waste-kopi"
    ],
    "checklist": [
     "Tulis urutan setup gerobak sampai siap jualan",
     "Tetapkan stok minimum es, cup, susu, dan base kopi per sesi",
     "Aktifkan kaki5 dan isi menu serta harga cup",
     "Biasakan rekap kas dan sisa bahan tiap tutup"
    ]
   },
   {
    "title": "Jualan di Titik & Pesanan Kantor",
    "subtitle": "Jadwal mangkal yang dikenal pembeli dan preorder WhatsApp",
    "summary": "Pembeli gerobak datang karena tahu kamu mangkal di mana dan jam berapa. Bab ini mengatur jadwal mangkal yang konsisten, penanda gerobak yang mudah dikenali, serta pesanan WhatsApp untuk kantor dan rombongan olahraga yang mengisi jam sepi tanpa menambah titik.",
    "sections": [
     {
      "heading": "Jadwal tetap adalah iklan termurahmu",
      "paragraphs": [
       "Pembeli gerobak adalah orang yang lewat di jalur yang sama tiap hari. Mereka kembali karena hafal: gerobakmu ada di titik itu, jam segitu. Jadwal yang berubah-ubah tanpa pengumuman memutus hafalan itu."
      ],
      "bullets": [
       "Umumkan jadwal mangkal tetap — titik dan jamnya — di gerobak dan di status/katalog WhatsApp.",
       "Penanda gerobak dibuat mudah dikenali dari jauh: nama dan warna yang sama tiap hari, daftar menu dan harga terbaca.",
       "Kalau terpaksa libur atau pindah titik (hujan deras, titik ditutup, ada acara), umumkan lewat status WA hari itu juga dan sebutkan kapan jadwal normal kembali.",
       "Datang dan buka pada jam yang sama. Sekali-dua kali terlambat di jam ramai, pembeli rutinmu sudah terlanjur membeli di tempat lain."
      ]
     },
     {
      "heading": "Preorder mengisi jam sepi tanpa titik baru",
      "paragraphs": [
       "Pesanan rombongan adalah cup tambahan tanpa menambah titik: kantor yang pesan untuk rapat, tim olahraga sesudah latihan, panitia acara di sekitar titikmu. Aturan mainnya mengikuti dokumen SOP Antrean & Pesanan Kantor/Rombongan yang dirujuk bab ini."
      ],
      "bullets": [
       "Format preorder selalu lengkap: nama, kantor/rombongan, jumlah cup per menu, level gula, jam ambil atau antar, alamat, dan cara bayar.",
       "Untuk pesanan di atas jumlah yang kamu tentukan sendiri, minta DP atau transfer dulu sebelum diracik. Cup yang sudah diracik tidak bisa dijual ulang besok.",
       "Atur jam ambil/antar preorder di luar puncak antrean titik kalau bisa, supaya pembeli satuan tidak bubar karena menunggu.",
       "Hitung kemampuanmu jujur: berapa cup yang sanggup kamu racik dalam waktu yang dijanjikan, tanpa membuat antrean titik berhenti.",
       "Beri tanda nama/menu di cup rombongan. Satu cup tertukar bisa jadi komplain satu kantor."
      ]
     },
     {
      "heading": "Contoh kata-kata WhatsApp yang bisa kamu sesuaikan",
      "paragraphs": [
       "Ganti nama usaha, titik, jam, dan harga dengan milikmu. Kumpulan lengkapnya — jadwal mangkal, preorder, pindah titik, dan komplain — ada di dokumen Script WhatsApp Jadwal Mangkal, Preorder & Komplain yang dirujuk bab ini:",
       "“Halo Kak, [nama usaha] mangkal hari ini di [titik] jam [jam mulai–jam selesai]. Es kopi susu Rp10.000, bisa pesan dulu lewat WA biar tinggal ambil. Untuk kantor/rombongan, preorder bisa kami antar ke area [alamat] — kirim format: nama, jumlah per menu, level gula, jam antar. Bayar bisa QRIS/transfer. Terima kasih Kak.”",
       "Balasan konfirmasi preorder: “Siap Kak, kami catat: [jumlah] es kopi susu ([level gula]), diambil/diantar jam [jam] ke [alamat]. Total Rp[total], pembayaran [QRIS/transfer/tunai]. Kalau jumlahnya berubah, kabari sebelum jam [batas] ya Kak.”"
      ],
      "note": "Kirim penawaran hanya ke kontak yang memang kenal atau pernah membeli, dan berhenti kalau diminta. Mengirim pesan massal ke nomor asing merusak nama usaha yang sedang kamu bangun di titik itu."
     },
     {
      "heading": "Catat sumber penjualan, jaga pembeli yang berulang",
      "bullets": [
       "Pisahkan catatan cup dari titik mangkal dan cup dari preorder. Mencampurnya membuat titik terlihat lebih ramai dari sebenarnya.",
       "Catat kantor/rombongan yang pesan berulang beserta hari dan jam biasanya. Mereka penghasilan yang bisa diramalkan — jaga lebih dulu daripada berburu pembeli baru.",
       "Komplain cup (bocor, rasa meleset) ditangani dengan ganti baru atau uang kembali, lalu dicatat di rekap harian.",
       "Kalau rasa dikomplain berulang, yang ditinjau adalah takaran standar dan bahanmu, bukan pembelinya yang dianggap rewel."
      ]
     }
    ],
    "documents": [
     "sop-antrean-preorder-kantor",
     "script-wa-kopi-gerobak"
    ],
    "checklist": [
     "Umumkan jadwal mangkal tetap di gerobak dan WhatsApp",
     "Siapkan format preorder untuk pesanan kantor/rombongan",
     "Catat sumber penjualan: titik mangkal atau preorder",
     "Tulis aturan menangani komplain cup: ganti baru atau uang kembali, lalu catat"
    ]
   },
   {
    "title": "Catatan Titik, KPI & SDM",
    "subtitle": "Cup per titik, waste susu-es, dan mengelola penjaga gerobak",
    "summary": "Titik yang ramai belum tentu menguntungkan kalau waste susu dan esnya besar atau jam ramainya terlalu pendek. Bab ini membaca penjualan per titik dan per jam dari kaki5, menghitung waste, memberi patokan kapan bertahan, pindah jam, atau pindah titik, serta manajemen SDM gerobak: kapan memakai penjaga gerobak per sesi, pembagian tugasnya, upah per sesi dan bonus cup, pelatihan takaran standar, sampai serah terima kas dan stok bila penjaga berhenti. Alat kerjanya dokumen Rekap Kas, QRIS & Waste Harian Gerobak dan tiga dokumen SDM yang dirujuk bab ini.",
    "sections": [
     {
      "heading": "Baca angka per titik, bukan perasaan",
      "paragraphs": [
       "Titik yang terasa ramai belum tentu menghasilkan. Yang menentukan adalah cup terjual, waste, dan kas yang cocok — dibaca per titik dan per sesi dari kaki5 dan rekap harianmu, bukan digabung jadi satu angka besar."
      ],
      "bullets": [
       "Tiap minggu baca: cup per titik, cup per sesi, jam tersibuk, dan menu terlaris di tiap titik. Titik pagi dan titik sore adalah dua usaha kecil yang berbeda; nilai sendiri-sendiri.",
       "Ingat dua label dari Bab 3. Titik impas biaya tetap saja (BEP) pada contoh kita hanya sekitar 7 cup/hari (biaya tetap Rp800 ribu dibagi sisa Rp5.000, lalu dibagi 24 hari jualan; kalkulator memakai 30 hari sehingga tampil 6) — impas segitu belum memberimu penghasilan. Angka ±35 cup/hari di kartu adalah target jualan sehat: termasuk target penghasilan pemilik contoh Rp3 juta/bulan ditambah 10% cadangan waste dan hari sepi. Target 60 cup/hari adalah target titik yang sudah ramai, bukan kewajiban minggu pertama.",
       "Kalau sesudah beberapa minggu cup harianmu tetap jauh di bawah target jualan sehat versimu, yang diuji dulu adalah pindah jam, baru pindah titik.",
       "Ubah satu hal dalam satu waktu — jam, atau titik, atau harga — lalu amati seminggu. Mengubah semuanya sekaligus membuatmu tidak tahu mana yang bekerja.",
       "Umumkan setiap pindah jam/titik ke pembeli. Data yang bagus tidak berguna kalau pelanggan rutinmu datang ke titik lama dan menemukan gerobak kosong."
      ]
     },
     {
      "heading": "Waste susu dan es: sisa yang bocor diam-diam",
      "bullets": [
       "Hitung waste mingguan dari rekap: susu terbuka terbuang, base kopi sisa, es mencair, cup rusak. Ubah jadi rupiah, lalu bandingkan dengan sisa per cupmu. Pada contoh sisa Rp5.000/cup, waste Rp50 ribu seminggu sama dengan 10 cup yang terjual percuma.",
       "Waste besar dua hari berturut-turut artinya stok berangkat dikurangi atau target sesi diturunkan — bukan harga dinaikkan untuk menambal.",
       "Susu dan base yang ragu kualitasnya tetap dibuang. Menghemat waste dengan menjual bahan yang sudah berubah rasa menukar margin seminggu dengan pelanggan selamanya.",
       "Waste yang tidak dicatat terlihat seperti kas selisih. Catat waste di dokumen Rekap Kas, QRIS & Waste Harian Gerobak supaya sebabnya jelas."
      ]
     },
     {
      "heading": "Manajemen SDM: kapan memakai penjaga gerobak per sesi",
      "paragraphs": [
       "Kopi gerobakan dijual per sesi mangkal, jadi orangnya pun diatur per sesi — bukan karyawan harian penuh sejak awal. Selama satu titik dan satu-dua sesi masih sanggup kamu pegang sendiri dengan rapi, kerjakan sendiri dulu dan buktikan titiknya.",
       "Sinyal waktunya memakai penjaga: dua titik/sesi tidak terpegang sendiri, preorder kantor sering kamu tolak karena tidak ada tangan, atau kamu kelelahan sampai setup sering terlambat dan rekap sering bolong. Pembagian perannya ditulis memakai dokumen Uraian Tugas & Pembagian Peran Kopi Gerobakan:"
      ],
      "bullets": [
       "Pemilik memilih titik dan jadwal mangkal, belanja bahan, memegang kas/QRIS, dan menentukan menu, takaran, serta harga cup.",
       "Penjaga gerobak per sesi melakukan setup sebelum jam ramai, meracik sesuai takaran standar, melayani antrean, mencatat penjualan di kaki5, dan rekap kas–waste saat tutup sesi.",
       "Penjaga tidak mengubah takaran, harga, atau promo tanpa persetujuan pemilik. Rasa yang berubah-ubah adalah alasan pembeli tidak kembali.",
       "Tulis juga hal kecil yang sering jadi ribut: siapa membawa gerobak pulang, siapa mencuci cooler box, dan jam berapa penjaga harus sudah sampai di titik."
      ]
     },
     {
      "heading": "Upah per sesi masuk hitungan target sehat — hitung sebelum menjanjikan",
      "paragraphs": [
       "Upah ditetapkan tertulis di dokumen Jadwal Kerja, Upah & Bonus Kopi Gerobakan: per sesi mangkal atau per hari dua sesi, kapan dibayar, dan apa syarat bonusnya. Besarnya kamu tentukan sendiri sesuai titik dan kemampuan usahamu — yang wajib adalah upah itu masuk hitungan, bukan dibayar dari sisa yang tidak pernah dihitung.",
       "Caranya: upah per sesi dikali jumlah sesi sebulan menjadi tambahan biaya tetap bulanan. Target jualan sehat versimu lalu dihitung ulang: (biaya tetap + upah sebulan + target penghasilan pemilik), ditambah 10% cadangan, dibagi sisa per cup, lalu dibagi hari jualan sebulan. Hasilnya adalah cup per hari yang harus tercapai supaya upah penjaga dan gajimu sama-sama tertutup."
      ],
      "bullets": [
       "Titik yang cup-nya tidak menutup upah dan bahan harus dievaluasi jam/titiknya. Menambah penjaga di titik yang belum terbukti hanya menambah biaya tetap.",
       "Bonus diambil dari ukuran yang bisa dicek: cup per sesi mencapai target titik itu, waste susu/es rendah, dan rekap kas–QRIS cocok tanpa selisih. Bonus yang syaratnya kabur akan jadi sumber ribut.",
       "Jangan menjanjikan bonus dari omzet kotor tanpa melihat waste dan selisih kas; cup bisa terlihat banyak sementara sisanya bocor.",
       "Upah dibayar pada waktu yang dijanjikan dan dicatat tanda terimanya, sekecil apa pun usahanya. Catatan itu melindungi kamu dan penjagamu."
      ]
     },
     {
      "heading": "Pelatihan dan penilaian penjaga baru",
      "paragraphs": [
       "Penjaga baru dilatih memakai Checklist Pelatihan, Penilaian & Serah Terima Kopi Gerobakan, bukan disuruh menebak dari melihatmu bekerja. Urutan latihannya mengikuti pekerjaan nyatanya:"
      ],
      "bullets": [
       "Standar racik tiap menu dari takaran tertulis, termasuk level gula dan cara mencicip cup uji sebelum buka.",
       "SOP buka–tutup gerobak: urutan setup, posisi gerobak yang diizinkan, dan cara meninggalkan titik dalam keadaan bersih.",
       "Kebersihan es dan susu: penjepit es khusus, susu terbuka disimpan dingin dan dibuang bila berubah, tangan dibersihkan sesudah memegang uang.",
       "Antrean dan preorder: mencatat pesanan berurutan, tanda cup rombongan, dan format preorder WhatsApp.",
       "Rekap kas harian: cup terjual, tunai dan QRIS, belanja sesi itu, sisa bahan, dan waste — diisi tiap tutup, bukan dirapel.",
       "Minggu pertama, dampingi atau cek hasil sesinya tiap hari. Penilaian per sesi dari angka: cup terjual, waste, selisih kas, ketepatan setup sebelum jam ramai, dan komplain rasa.",
       "Kalau ada yang meleset, betulkan caranya dulu dan latih ulang. Mengganti orang tanpa membetulkan cara kerja biasanya mengulang masalah yang sama."
      ]
     },
     {
      "heading": "Kalau penjaga berhenti: serah terima yang rapi",
      "bullets": [
       "Kas dan stok direkap bersama pada sesi terakhir: uang tunai, QRIS, sisa cup, susu, base kopi, dan bahan lain dihitung berdua.",
       "Akses QRIS dan kaki5 diganti kata sandinya, dan nomor WA usaha tetap di tangan pemilik. Daftar pelanggan preorder adalah milik usaha.",
       "Upah sesi terakhir dan bonus yang sudah jadi haknya dibayar dan dicatat tanda terimanya.",
       "Siapkan satu orang cadangan yang sudah pernah dilatih dasar-dasarnya, supaya satu orang berhenti tidak membuat titikmu kosong seminggu.",
       "Dokumen yang dipakai di bab ini: Rekap Kas, QRIS & Waste Harian Gerobak, Uraian Tugas & Pembagian Peran Kopi Gerobakan, Jadwal Kerja, Upah & Bonus Kopi Gerobakan, dan Checklist Pelatihan, Penilaian & Serah Terima Kopi Gerobakan."
      ],
      "note": "Penjaga yang baik menjaga tiga hal sekaligus: rasa yang sama, kas yang cocok, dan titik yang bersih. Nilai ketiganya, bukan hanya cup yang terjual."
     }
    ],
    "documents": [
     "rekap-kas-waste-kopi",
     "uraian-tugas-kopi-gerobak",
     "jadwal-upah-kopi-gerobak",
     "pelatihan-penilaian-serah-terima-kopi-gerobak"
    ],
    "checklist": [
     "Catat cup terjual per titik dan per sesi mangkal",
     "Hitung waste susu, es, dan cup tiap minggu",
     "Review titik terlemah dan putuskan pindah jam atau pindah titik",
     "Susun pembagian peran, jadwal sesi & upah penjaga memakai dokumen SDM bab ini",
     "Latih penjaga baru dari SOP tertulis dan nilai hasil sesi pertamanya"
    ]
   },
   {
    "title": "30 Hari Pertama & Rencana Hujan",
    "subtitle": "Uji titik, target cup, dan cadangan saat cuaca buruk",
    "summary": "Sebulan pertama adalah masa uji titik, bukan masa membuktikan menu. Bab penutup ini menyusun target cup bertahap, rencana cadangan saat hujan berkepanjangan atau titik ditutup, dan batas waktu evaluasi sebelum modal tambahan dikeluarkan untuk gerobak kedua.",
    "sections": [
     {
      "heading": "Bulan pertama adalah masa uji titik",
      "paragraphs": [
       "Tiga puluh hari pertama dipakai menjawab satu pertanyaan: titik dan jam ini menghasilkan cup yang cukup atau tidak? Menu yang enak tidak menyelamatkan titik yang arusnya memang tidak ada, dan titik yang bagus bisa terlihat jelek kalau kamu sering terlambat buka.",
       "Karena itu yang dijaga ketat di bulan pertama adalah ketepatan jadwal, takaran yang sama, dan catatan yang lengkap. Tanpa catatan, akhir bulan kamu hanya punya perasaan, bukan bahan keputusan."
      ]
     },
     {
      "heading": "Target cup bertahap minggu 1–4",
      "paragraphs": [
       "Tulis targetmu sebelum mulai, memakai patokan Bab 3 dan Bab 7: titik impas biaya tetap saja contohnya sekitar 7 cup/hari (belum berpenghasilan), ±35 cup/hari adalah target jualan sehat termasuk penghasilan pemilik contoh Rp3 juta dan cadangan 10%, dan 60 cup/hari adalah target titik yang sudah ramai. Contoh tangga perencanaan untuk titik baru:"
      ],
      "bullets": [
       "Minggu 1: setup rapi dan tepat waktu, rata-rata sekitar 20–25 cup/hari. Yang diuji: jam ramai sebenarnya dan apakah takaranmu diterima pembeli.",
       "Minggu 2: sekitar 30 cup/hari. Yang diuji: pembeli minggu pertama kembali atau tidak, dan preorder pertama masuk atau belum.",
       "Minggu 3: sekitar 35–40 cup/hari, mendekati target jualan sehat. Yang diuji: titik mana yang menyumbang cup, titik mana yang hanya menghabiskan waktu dan es.",
       "Minggu 4: putuskan dari catatan — pertahankan jadwal, geser jam, ganti titik terlemah, atau uji harga lain di titik yang sanggup. Target 60 cup/hari dikejar sesudah titik terbukti.",
       "Buat juga dua skenario tertulis: hari sepi (hujan/libur) dan hari ramai. Skenario sepi menentukan stok berangkat paling sedikit; skenario ramai menentukan stok dan kemampuan racik paling banyak. Keduanya dari pengamatan titikmu, bukan dari angka orang lain."
      ],
      "note": "Tangga di atas contoh perencanaan, bukan janji hasil. Titik di gerbang sekolah besar bisa melewatinya cepat; titik yang salah bisa tidak mencapainya sama sekali — dan itu informasi yang memang dicari bulan pertama."
     },
     {
      "heading": "Rencana hujan, libur, dan titik ditutup",
      "bullets": [
       "Siapkan titik cadangan beratap atau jadwal cadangan yang izinnya sudah jelas dari Bab 1. Titik cadangan yang belum dicek izinnya bukan cadangan, hanya harapan.",
       "Di hari hujan, kurangi stok berangkat — terutama susu terbuka dan es — dan dorong preorder kantor/rombongan yang tidak tergantung cuaca di titik.",
       "Hari libur sekolah/kantor adalah hari mati titik utama: geser ke titik olahraga, pasar, atau acara akhir pekan yang sudah kamu amati, atau pakai hari itu untuk belanja grosir dan perawatan gerobak.",
       "Umumkan setiap perpindahan lewat status WA hari itu juga, supaya pembeli rutin tidak datang ke titik kosong.",
       "Catat cuaca tiap sesi di dokumen Catatan Titik Mangkal, Jam Ramai & Cuaca. Sebulan catatan cuaca lebih berguna daripada ingatan soal titik mana yang sepi karena hujan."
      ]
     },
     {
      "heading": "Batas rugi dan keputusan akhir bulan pertama",
      "bullets": [
       "Tentukan batas rugi sebelum mulai: berapa dana cadangan yang boleh habis untuk menguji titik, dan tanggal evaluasinya. Melewati batas tanpa data yang membaik berarti berhenti menguji titik itu, bukan menambah modal.",
       "Evaluasi dari catatan, bukan perasaan: cup per titik dan per sesi, waste, selisih kas, dan berapa hari benar-benar jualan. Titik yang ramai tapi waste-nya besar dan titik yang sepi tapi bersih bisa bertukar peringkat sesudah dihitung.",
       "Balik modal kartu 3–6 bulan hanya masuk akal bila cup harian jauh di atas target jualan sehat (contoh Bab 3: 40–50 cup/hari terus-menerus) atau penghasilan pemilik diambil bertahap. Hujan berkepanjangan, titik sepi, atau HPP nyatamu di atas contoh bisa membuat balik modal lebih lama atau tidak terjadi — itu sebabnya batas evaluasi ditulis di depan.",
       "Gerobak kedua hanya dipertimbangkan bila titik pertama stabil di atas target jualan sehat dan ada penjaga terlatih untuk menjalankannya. Dua gerobak di titik yang belum terbukti hanya menggandakan masalahnya.",
       "Kalau sesudah uji yang jujur titik-titik di sekitarmu tidak mencapai angka sehat, menjual kembali gerobak dan alat adalah keputusan bisnis yang sah — jauh lebih murah daripada memaksa usaha yang titiknya memang tidak ada."
      ]
     }
    ],
    "documents": [
     "catatan-titik-jam-ramai"
    ],
    "checklist": [
     "Tulis target cup per hari untuk minggu 1–4",
     "Siapkan titik dan jadwal cadangan untuk musim hujan",
     "Tentukan batas rugi sebelum titik dievaluasi ulang",
     "Tulis keputusan akhir bulan pertama dari catatan: lanjut, geser jam/titik, atau berhenti menguji"
    ]
   }
  ],
  "worksheet": [
   [
    {
     "checklistIndex": 0,
     "hint": "Amati tiap titik di hari biasa, bukan saat ada acara. Catat jam mulai ramai dan jam mulai sepi.",
     "fields": [
      {
       "key": "kopi_titik1",
       "label": "Titik calon 1 + siapa yang lewat",
       "type": "text",
       "placeholder": "mis. Gerbang sekolah — pelajar & guru",
       "required": true
      },
      {
       "key": "kopi_titik2",
       "label": "Titik calon 2 + siapa yang lewat",
       "type": "text",
       "placeholder": "mis. Lapangan olahraga — pengunjung sore",
       "required": true
      },
      {
       "key": "kopi_titik3",
       "label": "Titik calon 3 + siapa yang lewat",
       "type": "text",
       "placeholder": "mis. Area kantor — pekerja istirahat siang",
       "required": true
      },
      {
       "key": "kopi_jam_ramai",
       "label": "Jam ramai & jam sepi tiap titik",
       "type": "textarea",
       "placeholder": "mis. Titik 1 ramai 06.30–08.00; titik 2 ramai 16.00–18.30",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Pesaing di titik itu, bukan pesaing di internet. Harganya pembanding harga cup-mu di Bab 2.",
     "fields": [
      {
       "key": "kopi_pesaing_titik",
       "label": "Penjual minuman di tiap titik",
       "type": "textarea",
       "placeholder": "mis. Titik 1: es teh & kopi keliling; titik 2: warung kopi",
       "required": true
      },
      {
       "key": "kopi_harga_pesaing",
       "label": "Harga cup pesaing terdekat",
       "type": "number",
       "placeholder": "10000",
       "unit": "Rp/cup",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "hint": "Tanya pengelola lahan sebelum mangkal. Retribusi beda-beda tiap daerah dan lokasi; angka ini masuk biaya tetap Bab 3.",
     "fields": [
      {
       "key": "kopi_izin_mangkal",
       "label": "Izin mangkal: dari siapa, posisi & jamnya",
       "type": "textarea",
       "placeholder": "mis. Izin pengelola lapangan, sisi timur, sore hari",
       "required": true
      },
      {
       "key": "kopi_retribusi_bulan",
       "label": "Retribusi + parkir + iuran titik",
       "type": "number",
       "placeholder": "300000",
       "unit": "Rp/bln",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "fields": [
      {
       "key": "kopi_titik_utama",
       "label": "2 titik utama pilihanmu",
       "type": "textarea",
       "placeholder": "mis. Pagi di gerbang sekolah; sore di lapangan",
       "required": true
      },
      {
       "key": "kopi_titik_cadangan",
       "label": "1 titik cadangan (izinnya sudah jelas)",
       "type": "text",
       "placeholder": "mis. Area beratap dekat pasar",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 4,
     "hint": "Skor 1–5 per titik: arus orang + lama jam ramai + kejelasan izin + sedikitnya pesaing. Izin tidak jelas = titik gugur, berapa pun skornya.",
     "fields": [
      {
       "key": "kopi_skor_titik_utama",
       "label": "Skor titik utama (total 4 hal, maks. 20)",
       "type": "number",
       "placeholder": "16",
       "unit": "poin",
       "required": true
      },
      {
       "key": "kopi_skor_titik_cadangan",
       "label": "Skor titik cadangan (total 4 hal, maks. 20)",
       "type": "number",
       "placeholder": "12",
       "unit": "poin",
       "required": true
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "hint": "Satu andalan, maksimal 4 pendamping yang bahannya berbagi dengan andalan.",
     "fields": [
      {
       "key": "kopi_menu_andalan",
       "label": "Menu andalan",
       "type": "text",
       "placeholder": "mis. Es kopi susu gula aren",
       "required": true
      },
      {
       "key": "kopi_menu_pendamping",
       "label": "Menu pendamping (maks. 4)",
       "type": "textarea",
       "placeholder": "mis. Kopi hitam, cokelat susu, matcha",
       "required": true
      },
      {
       "key": "kopi_ukuran_cup",
       "label": "Ukuran cup andalan",
       "type": "text",
       "placeholder": "mis. 16 oz / tulis ml-nya",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Contoh panduan: harga Rp10.000. Harga benarmu dicek dengan modal per cup di Bab 3.",
     "fields": [
      {
       "key": "kopi_harga_andalan",
       "label": "Harga cup andalan",
       "type": "number",
       "placeholder": "10000",
       "unit": "Rp/cup",
       "required": true
      },
      {
       "key": "kopi_harga_pendamping",
       "label": "Harga menu pendamping",
       "type": "textarea",
       "placeholder": "mis. Kopi hitam Rp…; cokelat susu Rp…",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "fields": [
      {
       "key": "kopi_promo_pembuka",
       "label": "Promo pembuka + batas biaya + kapan berhenti",
       "type": "textarea",
       "placeholder": "mis. Hari pertama titik baru saja, batas Rp100 ribu; sesudah itu harga normal",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "fields": [
      {
       "key": "kopi_level_gula",
       "label": "Pilihan level gula & aturan ganti menu",
       "type": "textarea",
       "placeholder": "mis. Normal / kurang manis / tanpa gula; menu baru diuji seminggu",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 4,
     "fields": [
      {
       "key": "kopi_posisi_harga",
       "label": "Harga andalanmu dibanding pesaing Bab 1 + alasannya",
       "type": "textarea",
       "placeholder": "mis. Sama Rp10.000; celahku antrean lebih cepat & ada non-kopi",
       "required": true
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "hint": "Contoh modal panduan Rp6 juta (kartu Rp3–8 juta). Isi belanja nyatamu, pisahkan wajib dan menyusul.",
     "fields": [
      {
       "key": "kopi_modal_gerobak",
       "label": "Gerobak/booth + penanda menu",
       "type": "number",
       "placeholder": "2500000",
       "unit": "Rp",
       "required": true
      },
      {
       "key": "kopi_modal_alat",
       "label": "Sealer, cooler box, dispenser & alat kecil",
       "type": "number",
       "placeholder": "2000000",
       "unit": "Rp",
       "required": true
      },
      {
       "key": "kopi_modal_bahan_awal",
       "label": "Bahan & kemasan awal",
       "type": "number",
       "placeholder": "1000000",
       "unit": "Rp",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Modal per cup (HPP) = bahan + kemasan + lain-lain. Contoh 3.500+800+700=5.000; harga 10.000; sisa 5.000/cup. Titik impas biaya tetap saja contoh 7 cup/hari (24 hari; kalkulator 30 hari tampil 6). Target jualan sehat termasuk penghasilan pemilik contoh Rp3 jt + cadangan 10% = 35 cup/hari.",
     "fields": [
      {
       "key": "kopi_hpp_bahan",
       "label": "Bahan per cup (kopi, susu, gula aren, krimer)",
       "type": "number",
       "placeholder": "3500",
       "unit": "Rp/cup",
       "required": true
      },
      {
       "key": "kopi_hpp_kemasan",
       "label": "Kemasan per cup (cup, segel, sedotan, kantong)",
       "type": "number",
       "placeholder": "800",
       "unit": "Rp/cup",
       "required": true
      },
      {
       "key": "kopi_hpp_lain",
       "label": "Lain-lain per cup (es, air, gas/listrik, waste kecil)",
       "type": "number",
       "placeholder": "700",
       "unit": "Rp/cup",
       "required": true
      },
      {
       "key": "kopi_biaya_tetap",
       "label": "Biaya tetap per bulan (retribusi, transport, pulsa, perawatan)",
       "type": "number",
       "placeholder": "800000",
       "unit": "Rp/bln",
       "required": true
      },
      {
       "key": "kopi_target_penghasilan",
       "label": "Target penghasilan pemilik per bulan",
       "type": "number",
       "placeholder": "3000000",
       "unit": "Rp/bln",
       "required": true
      },
      {
       "key": "kopi_hari_jualan",
       "label": "Hari jualan per bulan",
       "type": "number",
       "placeholder": "24",
       "unit": "hari",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "fields": [
      {
       "key": "kopi_dana_cadangan",
       "label": "Dana cadangan bahan & es 2 minggu pertama",
       "type": "number",
       "placeholder": "500000",
       "unit": "Rp",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "hint": "Harga minimum = modal per cup / (1 − margin target). Contoh modal 5.000, target 50% → harga minimum 10.000.",
     "fields": [
      {
       "key": "kopi_margin_target",
       "label": "Margin kotor yang kamu targetkan",
       "type": "number",
       "placeholder": "50",
       "unit": "%",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 4,
     "hint": "Dari pengamatan titikmu sendiri. Hari sepi menentukan stok paling sedikit; hari ramai menentukan stok dan kemampuan racik paling banyak.",
     "fields": [
      {
       "key": "kopi_cup_sepi",
       "label": "Skenario sepi: cup per hari (hujan/libur)",
       "type": "number",
       "placeholder": "15",
       "unit": "cup/hari",
       "required": true
      },
      {
       "key": "kopi_cup_biasa",
       "label": "Skenario biasa: cup per hari",
       "type": "number",
       "placeholder": "35",
       "unit": "cup/hari",
       "required": true
      },
      {
       "key": "kopi_cup_ramai",
       "label": "Skenario ramai: cup per hari (titik sudah ramai)",
       "type": "number",
       "placeholder": "60",
       "unit": "cup/hari",
       "required": true
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "hint": "Catat harga per kg/liter/set dan apakah supplier bisa antar. Bandingkan harga per ml/gram yang masuk cup.",
     "fields": [
      {
       "key": "kopi_supplier_banding",
       "label": "Perbandingan 2–3 supplier kopi, susu, gula aren",
       "type": "textarea",
       "placeholder": "Nama toko — harga patokan — minimal belanja — bisa antar/tidak",
       "required": true
      },
      {
       "key": "kopi_supplier_cadangan",
       "label": "Supplier cadangan bahan kritis (susu, cup, es)",
       "type": "textarea",
       "placeholder": "mis. Cadangan susu: …; cadangan cup/es: …",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Takaran tertulis ditempel di area racik dan dipakai menghitung kebutuhan stok per sesi. Ganti bahan/supplier = uji rasa ulang hari itu juga.",
     "fields": [
      {
       "key": "kopi_takaran_base_ml",
       "label": "Takaran base kopi menu andalan",
       "type": "number",
       "placeholder": "60",
       "unit": "ml/cup",
       "required": true
      },
      {
       "key": "kopi_takaran_susu_ml",
       "label": "Takaran susu menu andalan",
       "type": "number",
       "placeholder": "100",
       "unit": "ml/cup",
       "required": true
      },
      {
       "key": "kopi_takaran_aren_ml",
       "label": "Takaran gula aren/pemanis menu andalan",
       "type": "number",
       "placeholder": "20",
       "unit": "ml/cup",
       "required": true
      },
      {
       "key": "kopi_takaran_es_gram",
       "label": "Takaran es menu andalan",
       "type": "number",
       "placeholder": "120",
       "unit": "gram/cup",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "fields": [
      {
       "key": "kopi_uji_rasa",
       "label": "Hasil uji rasa ke 10 calon pembeli + siapa bertanya jadwal",
       "type": "textarea",
       "placeholder": "Rasa, kemanisan, harga sepadan atau tidak; nama/rombongan yang bertanya jadwal mangkal",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "fields": [
      {
       "key": "kopi_batas_simpan",
       "label": "Batas simpan susu terbuka & base kopi + aturan buang",
       "type": "textarea",
       "placeholder": "mis. Susu terbuka disimpan dingin, dibuang bila berbau asam; base diberi tanda jam buat",
       "required": true
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "fields": [
      {
       "key": "kopi_urutan_setup",
       "label": "Urutan setup sampai siap jualan",
       "type": "textarea",
       "placeholder": "mis. Parkir di posisi izin → banner & harga → susun area racik → cek stok → cup uji",
       "required": true
      },
      {
       "key": "kopi_jam_siap",
       "label": "Jam gerobak harus sudah siap (sebelum ramai)",
       "type": "text",
       "placeholder": "mis. Siap 30 menit sebelum jam ramai titik pagi",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Stok berangkat dihitung dari target cup sesi itu. Sisa susu/es yang terbuang memakan sisa per cup.",
     "fields": [
      {
       "key": "kopi_target_cup_sesi",
       "label": "Target cup per sesi mangkal",
       "type": "number",
       "placeholder": "35",
       "unit": "cup/sesi",
       "required": true
      },
      {
       "key": "kopi_stok_minimum",
       "label": "Stok minimum berangkat: es, cup, susu, base",
       "type": "textarea",
       "placeholder": "mis. Es … kg; cup …; susu … liter; base … liter",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "fields": [
      {
       "key": "kopi_status_kaki5",
       "label": "Status aplikasi kaki5 + cara catat per titik/sesi",
       "type": "textarea",
       "placeholder": "mis. Sudah aktif, menu & harga terisi; sesi pagi dan sore dicatat terpisah",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "fields": [
      {
       "key": "kopi_rekap_tutup",
       "label": "Rekap tiap tutup: kas, QRIS, belanja, sisa bahan",
       "type": "textarea",
       "placeholder": "Format rekap harianmu + jam mengisinya",
       "required": true
      },
      {
       "key": "kopi_waste_catat",
       "label": "Cara mencatat waste (susu, es, base, cup rusak)",
       "type": "text",
       "placeholder": "mis. Ditulis di rekap yang sama, diubah jadi rupiah tiap minggu",
       "required": true
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "fields": [
      {
       "key": "kopi_jadwal_tetap",
       "label": "Jadwal mangkal tetap (titik + jam + hari) + diumumkan di mana",
       "type": "textarea",
       "placeholder": "mis. Senin–Jumat 06.30–09.00 titik 1; tiap hari 16.00–18.30 titik 2; papan gerobak + status WA",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Cup yang sudah diracik tidak bisa dijual ulang besok — pesanan besar minta DP/transfer dulu, jumlah batasnya kamu tentukan.",
     "fields": [
      {
       "key": "kopi_format_preorder",
       "label": "Format preorder WhatsApp-mu",
       "type": "textarea",
       "placeholder": "Nama / kantor-rombongan / jumlah per menu / level gula / jam ambil-antar / alamat / cara bayar",
       "required": true
      },
      {
       "key": "kopi_batas_dp",
       "label": "Preorder di atas berapa cup wajib DP",
       "type": "number",
       "placeholder": "20",
       "unit": "cup",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "fields": [
      {
       "key": "kopi_sumber_penjualan",
       "label": "Catatan sumber penjualan: titik vs preorder + pembeli berulang",
       "type": "textarea",
       "placeholder": "mis. Tanggal — titik/preorder — cup; kantor/rombongan yang pesan berulang + hari/jam biasanya",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "fields": [
      {
       "key": "kopi_aturan_komplain",
       "label": "Aturan komplain cup (ganti/uang kembali) + cara mencatatnya",
       "type": "textarea",
       "placeholder": "mis. Cup bocor/rasa meleset diganti baru atau refund; dicatat di rekap harian",
       "required": true
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "hint": "Bandingkan dengan target jualan sehat versimu di Bab 3, bukan dengan target titik ramai.",
     "fields": [
      {
       "key": "kopi_cup_per_titik",
       "label": "Cup per titik & per sesi minggu ini",
       "type": "textarea",
       "placeholder": "mis. Titik pagi … cup/sesi; titik sore … cup/sesi; preorder … cup",
       "required": true
      },
      {
       "key": "kopi_jam_tersibuk",
       "label": "Jam tersibuk & menu terlaris per titik",
       "type": "textarea",
       "placeholder": "Dari catatan kaki5 minggu ini",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Waste diubah jadi rupiah dan persen omzet. Pada contoh sisa Rp5.000/cup, waste Rp50 ribu = 10 cup terjual percuma.",
     "fields": [
      {
       "key": "kopi_waste_minggu",
       "label": "Waste minggu ini (susu, es, base, cup)",
       "type": "number",
       "placeholder": "50000",
       "unit": "Rp/minggu",
       "required": true
      },
      {
       "key": "kopi_cup_terjual_minggu",
       "label": "Cup terjual minggu ini (semua titik + preorder)",
       "type": "number",
       "placeholder": "210",
       "unit": "cup/minggu",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "hint": "Ubah satu hal dalam satu waktu — jam, atau titik, atau harga — lalu amati seminggu.",
     "fields": [
      {
       "key": "kopi_keputusan_titik",
       "label": "Keputusan titik terlemah: bertahan / pindah jam / pindah titik + tanggal review",
       "type": "textarea",
       "placeholder": "Keputusan + alasan dari angka cup dan waste; tanggal review berikutnya",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "hint": "Upah per sesi × sesi sebulan = tambahan biaya tetap. Hitung ulang target jualan sehat sebelum menjanjikan upah.",
     "fields": [
      {
       "key": "kopi_peran_penjaga",
       "label": "Pembagian peran pemilik vs penjaga gerobak",
       "type": "textarea",
       "placeholder": "Pemilik: titik, belanja, kas/QRIS, menu & harga. Penjaga: setup, racik standar, antrean, kaki5, rekap",
       "required": true
      },
      {
       "key": "kopi_upah_sesi",
       "label": "Upah penjaga per sesi",
       "type": "number",
       "placeholder": "50000",
       "unit": "Rp/sesi"
      },
      {
       "key": "kopi_sesi_sebulan",
       "label": "Jumlah sesi penjaga per bulan",
       "type": "number",
       "placeholder": "24",
       "unit": "sesi/bln"
      }
     ]
    },
    {
     "checklistIndex": 4,
     "fields": [
      {
       "key": "kopi_pelatihan_penjaga",
       "label": "Pelatihan & penilaian penjaga baru + syarat bonus yang bisa dicek",
       "type": "textarea",
       "placeholder": "Standar racik, SOP buka–tutup, kebersihan es-susu, antrean/preorder, rekap kas; bonus bila cup capai target + waste rendah + kas cocok",
       "required": true
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "hint": "Contoh tangga perencanaan, bukan janji: minggu 1 sekitar 20–25, minggu 3 mendekati target jualan sehat, 60 dikejar sesudah titik terbukti.",
     "fields": [
      {
       "key": "kopi_target_minggu1",
       "label": "Target cup/hari minggu 1",
       "type": "number",
       "placeholder": "25",
       "unit": "cup/hari",
       "required": true
      },
      {
       "key": "kopi_target_minggu34",
       "label": "Target cup/hari minggu 3–4",
       "type": "number",
       "placeholder": "35",
       "unit": "cup/hari",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "fields": [
      {
       "key": "kopi_rencana_hujan",
       "label": "Rencana hujan, hari mati & titik ditutup",
       "type": "textarea",
       "placeholder": "Titik/jadwal cadangan berizin, stok dikurangi, preorder didorong, pengumuman WA",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "fields": [
      {
       "key": "kopi_batas_rugi",
       "label": "Batas rugi uji titik sebelum evaluasi ulang",
       "type": "number",
       "placeholder": "1000000",
       "unit": "Rp",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "fields": [
      {
       "key": "kopi_keputusan_akhir_bulan",
       "label": "Keputusan akhir bulan pertama dari catatanmu",
       "type": "textarea",
       "placeholder": "Lanjut / geser jam / ganti titik terlemah / berhenti menguji + alasannya dari cup, waste, dan kas",
       "required": true
      }
     ]
    }
   ]
  ],
  "sop": [
   {
    "id": "sop-buka-gerobak",
    "category": "SOP mangkal",
    "title": "SOP Buka Gerobak & Setup Titik Mangkal",
    "purpose": "Gerobak {{nama_usaha}} siap jualan sebelum jam ramai di titik mana pun, tanpa melanggar aturan lokasi mangkal. Urutan ini yang dilatih ke penjaga gerobak (Bab Titik Mangkal dan Bab SOP Buka, Seduh & Tutup).",
    "useWhen": "Dipakai setiap sampai di titik mangkal, pagi maupun sore. Isi jam siap dari worksheet Bab 5 (kopi_jam_siap) dan urutan setup versimu (kopi_urutan_setup).",
    "sections": [
     {
      "heading": "Sebelum berangkat",
      "items": [
       "Cek stok berangkat memakai Checklist Stok per Sesi Mangkal: cup, es, susu, base kopi, gula aren, sedotan, kantong, uang kembalian, kantong sampah.",
       "Susu dan base kopi dibawa dalam wadah bersih tertutup di cooler box; cup dan bahan kering tertutup dari debu dan hujan selama perjalanan.",
       "Pastikan banner menu-harga, kode QRIS, lap, penjepit es, dan air bersih untuk bilas alat ikut terbawa. Kekurangan yang baru ketahuan di titik tidak bisa ditambal di jam ramai.",
       "Kalau cuaca atau kabar titik berubah (hujan deras, acara, penutupan), putuskan titik cadangan sebelum berangkat dan umumkan lewat status WA {{wa}}."
      ]
     },
     {
      "heading": "Urutan setup di titik",
      "items": [
       "Parkir gerobak di posisi yang disepakati/diizinkan, tidak menutup jalan masuk, trotoar pejalan, atau lapak orang lain. Posisi izin titik ini: __________________.",
       "Pasang penanda menu dan harga yang terbaca dari jarak antrean; tulis jam mangkal hari ini {{jam_operasional}} dan titiknya.",
       "Susun area racik searah urutan kerja: cup → es → susu dan gula aren → base kopi → alat segel → serahkan ke pembeli. Tangan yang bolak-balik memperpanjang antrean.",
       "Cuci/bersihkan tangan, siapkan penjepit es khusus, dan lap area racik sebelum cup pertama diracik.",
       "Racik satu cup uji menu andalan dan cicip. Rasa meleset diperbaiki sekarang (takaran/bahan), bukan sesudah pembeli pertama komplain.",
       "Siapkan uang kembalian dan QRIS {{nama_usaha}} di posisi mudah dipindai. Target: siap jualan pukul ________, sebelum jam ramai mulai."
      ]
     },
     {
      "heading": "Aturan titik dan pengecualian",
      "items": [
       "Retribusi/izin titik dicatat: lokasi ____________, biaya Rp____________ per hari/bulan, dibayar ke ____________, bukti bayar disimpan.",
       "Sampah cup dan sisa es dibawa pulang atau dibuang ke tempat sampah terdekat; titik ditinggalkan bersih setiap sesi, tanpa kecuali.",
       "Bila titik ditutup petugas/acara atau ditegur pengelola: berhenti meracik, rapikan gerobak, pindah ke titik cadangan yang sudah berizin, lalu umumkan lewat status WA. Jangan berdebat di depan pembeli.",
       "Bila hujan membuat titik sepi total: kurangi stok yang dibuka (susu/es), dorong preorder, dan catat cuaca di Catatan Titik Mangkal supaya keputusan berikutnya berdasarkan data."
      ]
     },
     {
      "heading": "Catatan selesai setup",
      "items": [
       "Catat jam tiba, jam siap jualan, dan kekurangan stok sesi ini di catatan titik. Setup yang sering terlambat adalah kehilangan penjualan, bukan sekadar telat.",
       "Standar lolos setup: harga terbaca, area racik bersih, cup uji rasanya benar, stok sesi cukup, kembalian dan QRIS siap. Satu saja belum, selesaikan sebelum melayani antrean."
      ]
     }
    ]
   },
   {
    "id": "standar-racik-kopi-gerobak",
    "category": "Standar racik",
    "title": "Standar Racik Menu Inti Kopi Gerobakan",
    "purpose": "Takaran tertulis per cup supaya rasa es kopi susu {{nama_usaha}} hari ini sama dengan kemarin, siapa pun yang meracik di gerobak (Bab Menu Ramping dan Bab Bahan & Standar Rasa).",
    "useWhen": "Ditempel di area racik gerobak dan dipakai melatih penjaga baru. Isi takarannya dari worksheet Bab 4 (kopi_takaran_base_ml, kopi_takaran_susu_ml, kopi_takaran_aren_ml, kopi_takaran_es_gram).",
    "sections": [
     {
      "heading": "Takaran per menu (isi sesuai resepmu)",
      "items": [
       "Es kopi susu andalan: base kopi ________ ml, susu ________ ml, gula aren ________ ml, krimer ________, es ________ gram, cup ________ oz/ml.",
       "Kopi hitam: base kopi ________ ml, air ________ ml, gula ________, es ________ gram.",
       "Menu non-kopi 1 (____________): bahan ________ ml, susu ________ ml, pemanis ________ ml, es ________ gram.",
       "Menu non-kopi 2 (____________): bahan ________ ml, susu ________ ml, pemanis ________ ml, es ________ gram.",
       "Level gula pembeli: normal = takaran standar; kurang manis = pemanis dikurangi ________ ml; tanpa gula = tanpa pemanis, sampaikan rasa kopi akan lebih dominan.",
       "Urutan masuk cup dan cara mengaduk/menyegel ditulis di sini supaya hasilnya sama: ________________________________________."
      ]
     },
     {
      "heading": "Standar penyajian (lolos / tidak lolos)",
      "items": [
       "Lolos: cup disegel rapat dan tidak bocor, permukaan cup dilap kering, sedotan diberikan terpisah dalam plastik, level gula sesuai pesanan.",
       "Tidak lolos, buat ulang sebelum diserahkan: cup retak/bocor, segel miring, takaran salah menu, atau rasa cup uji sesi itu meleset dan belum diperbaiki.",
       "Pesanan rombongan diberi tanda nama/menu dan level gula di cup supaya tidak tertukar.",
       "Antrean panjang bukan alasan mengurangi takaran. Menu yang sama boleh diracik berurutan, takaran tiap cup tetap standar."
      ]
     },
     {
      "heading": "Ganti bahan, rasa meleset, dan catatan",
      "items": [
       "Ganti merek/supplier kopi, susu, atau gula aren = racik cup uji hari itu juga. Bila rasa berubah, sesuaikan takaran dan tulis tanggal serta takaran barunya di dokumen ini.",
       "Komplain rasa dicatat di rekap harian: menu, jam, masalahnya, penyelesaiannya. Komplain yang sama berulang berarti takaran/bahan ditinjau, bukan pembeli yang disalahkan.",
       "Takaran hanya diubah pemilik. Penjaga gerobak tidak mengubah takaran, harga, atau promo tanpa persetujuan pemilik.",
       "Harga tiap menu yang berlaku ditempel bersama standar ini: andalan Rp____________, pendamping Rp____________. Perubahan harga diumumkan sebelum berlaku."
      ]
     }
    ]
   },
   {
    "id": "sop-kebersihan-es-susu",
    "category": "SOP kebersihan",
    "title": "SOP Kebersihan Es, Susu & Peralatan Gerobak",
    "purpose": "Menjaga bahan paling rawan di gerobak {{nama_usaha}} — es batu, susu terbuka, base kopi, dan alat takar — tetap bersih dan aman selama sesi mangkal di luar ruangan (Bab Bahan & Standar Rasa dan Bab SOP Buka, Seduh & Tutup).",
    "useWhen": "Checklist sebelum buka, selama jualan, dan saat tutup, setiap sesi. Batas simpan diisi dari worksheet Bab 4 (kopi_batas_simpan).",
    "sections": [
     {
      "heading": "Sebelum buka",
      "items": [
       "Tangan dicuci/bersih sebelum meracik pertama; kuku dan luka terbuka ditutup/ditangani supaya tidak kontak bahan pangan.",
       "Cooler box, termos es, wadah base/susu, gelas ukur, dan sendok takar dalam keadaan bersih dan kering dari sesi sebelumnya. Alat yang masih bau susu kemarin dicuci dulu, bukan dipakai.",
       "Es batu dari penjual yang jelas (es kristal/food grade), dibawa tertutup. Es yang sudah tercampur kotoran di perjalanan tidak dipakai untuk minuman.",
       "Susu yang sudah dibuka dicek bau dan rasanya sebelum sesi. Ragu = buang dan catat waste; jangan menunggu komplain."
      ]
     },
     {
      "heading": "Selama jualan",
      "items": [
       "Es batu diambil dengan penjepit/sendok es khusus, tidak dengan tangan dan tidak dengan cup bekas. Penjepit disimpan di wadah bersih, bukan di atas es.",
       "Susu terbuka ditutup rapat dan disimpan dingin di cooler box (patokan simpan dingin bahan pangan di bawah 4°C). Batas pakai susu terbuka versi usaha ini: ____________.",
       "Base kopi dan gula aren dalam wadah bersih tertutup bertanda jam buat. Batas pakai base versi usaha ini: ____________.",
       "Sendok takar dan gelas ukur dibilas air bersih berkala; air bilas diganti, tidak dipakai seharian sampai keruh.",
       "Tangan dibersihkan sesudah memegang uang, sampah, atau HP sebelum meracik lagi. Area racik dilap setiap tumpahan susu/gula supaya tidak mengundang semut dan lalat.",
       "Cup, sedotan, dan bahan kering tetap tertutup dari debu, hujan, dan percikan jalan selama sesi."
      ]
     },
     {
      "heading": "Saat tutup dan aturan buang",
      "items": [
       "Sisa susu terbuka dan base kopi dicatat jumlahnya: masih dalam batas pakai atau waste. Yang melewati batas/berubah bau-rasa dibuang, tidak dicampur racikan sesi berikutnya.",
       "Cooler box dan termos es dicuci, dikeringkan, dan dibiarkan terbuka semalaman agar tidak bau. Lap kotor dicuci, bukan dipakai lagi besok apa adanya.",
       "Sampah sesi ini dibawa pulang/dibuang ke tempat sampah; titik ditinggalkan bersih.",
       "Catat waste kebersihan (susu/base/es terbuang) di Rekap Kas, QRIS & Waste Harian Gerobak supaya sebabnya terlihat di review mingguan Bab 7."
      ]
     }
    ]
   },
   {
    "id": "checklist-stok-sesi-mangkal",
    "category": "Checklist stok",
    "title": "Checklist Stok per Sesi Mangkal",
    "purpose": "Memastikan gerobak {{nama_usaha}} berangkat dengan stok cukup untuk satu sesi tanpa membawa berlebihan yang jadi waste susu dan es (Bab Gerobak, Modal & HPP dan Bab SOP Buka, Seduh & Tutup).",
    "useWhen": "Diisi sebelum berangkat dan dicocokkan saat tutup. Target cup sesi dari worksheet Bab 5 (kopi_target_cup_sesi); kebutuhan bahan = target cup × takaran Bab 4.",
    "sections": [
     {
      "heading": "Stok berangkat (dari target cup sesi ini)",
      "items": [
       "Tanggal/sesi: ____________  Titik: __________________  Target cup sesi ini: ________  Cuaca perkiraan: ____________",
       "Kebutuhan hitungan: base kopi ________ ml, susu ________ ml/kotak, gula aren ________ ml, es ________ kg, cup ________ pcs. Tambahkan cadangan wajar, bukan berlipat-lipat.",
       "Cup + tutup: ________  Sedotan: ________  Plastik kantong: ________  Stiker/tanda cup rombongan: ________",
       "Air bersih: ________ liter  Uang kembalian: Rp____________  QRIS, banner menu-harga, lap, penjepit es, kantong sampah: siap / belum.",
       "Stok minimum yang tidak boleh kurang sebelum berangkat: es ________, cup ________, susu ________, base ________. Kurang dari minimum = belanja dulu atau turunkan target sesi dan catat."
      ]
     },
     {
      "heading": "Stok pulang, waste, dan cocokkan",
      "items": [
       "Sisa cup: ________  Sisa susu terbuka: ________  Sisa base kopi: ________  Es mencair terbuang: ________",
       "Cup terjual sesi ini: ________  Cup gratis/promo: ________  Waste bahan senilai kira-kira Rp____________.",
       "Cocokkan: stok berangkat − stok pulang − waste harus masuk akal dibanding cup terjual + cup gratis. Selisih besar dicari sebabnya hari itu juga.",
       "Stok yang harus dibeli sebelum sesi berikutnya: ________________________________________  Supplier: __________________"
      ]
     },
     {
      "heading": "Aturan menyesuaikan bawaan",
      "items": [
       "Sisa susu/es besar dua sesi berturut-turut di titik yang sama: kurangi bawaan sesi berikutnya di titik itu, jangan menaikkan harga untuk menambal waste.",
       "Kehabisan di tengah jam ramai dua kali berturut-turut: naikkan bawaan sedikit demi sedikit dan catat jam habisnya; kehabisan menjelang akhir jam ramai biasanya lebih murah daripada waste harian.",
       "Hari hujan/libur: pakai target skenario sepi worksheet Bab 3 untuk stok berangkat, terutama susu terbuka dan es."
      ]
     }
    ]
   },
   {
    "id": "catatan-titik-jam-ramai",
    "category": "Dokumen evaluasi",
    "title": "Catatan Titik Mangkal, Jam Ramai & Cuaca",
    "purpose": "Membaca titik {{nama_usaha}} mana yang benar-benar menghasilkan: cup per sesi, jam tersibuk, waste, dan pengaruh cuaca, sebagai dasar bertahan, pindah jam, atau pindah titik (Bab Titik Mangkal dan Bab Catatan Titik, KPI & SDM).",
    "useWhen": "Diisi setiap selesai sesi mangkal; dibaca ulang tiap akhir minggu bersama worksheet Bab 7 (kopi_cup_per_titik, kopi_keputusan_titik).",
    "sections": [
     {
      "heading": "Format catatan sesi",
      "items": [
       "Tanggal: ____________  Titik: __________________  Sesi/jam mangkal: ____________  Penjaga: __________________",
       "Cuaca: cerah / mendung / hujan ________ jam. Acara khusus di sekitar titik: ____________  Hari libur sekolah/kantor: ya / tidak.",
       "Cup terjual di titik: ________  Cup preorder: ________  Cup gratis/promo: ________  Omzet: Rp____________  Menu terlaris: __________________",
       "Jam tersibuk: ____________  Jam sepi: ____________  Antrean terpanjang kira-kira ________ orang  Jam stok habis (bila ada): ____________",
       "Waste sesi ini senilai Rp____________  Selisih kas: Rp____________  Kendala titik: retribusi / ditegur / pesaing baru / jalan ditutup / lainnya: ____________"
      ]
     },
     {
      "heading": "Keputusan mingguan",
      "items": [
       "Bandingkan cup per sesi dan waste tiap titik dengan target jualan sehat worksheet Bab 3. Titik ramai dengan waste besar bisa kalah untung dari titik lebih sepi yang bersih.",
       "Titik dengan cup per jam terendah dua minggu berturut-turut diuji pindah jam dulu, baru pindah titik. Ubah satu hal dalam satu waktu lalu amati seminggu.",
       "Titik hujan yang selalu sepi disiapkan jadwal cadangan: preorder kantor/rombongan atau titik beratap yang izinnya jelas.",
       "Jadwal mangkal tetap diumumkan ke pembeli di gerobak dan WA {{wa}}; pindah jam/titik tanpa pengumuman menghilangkan pelanggan rutin.",
       "Keputusan minggu ini: bertahan / pindah jam / pindah titik / berhenti menguji titik ____________. Alasan dari angka: ________________________________________  Review berikutnya tanggal: ____________"
      ]
     }
    ]
   },
   {
    "id": "sop-antrean-preorder-kantor",
    "category": "SOP layanan",
    "title": "SOP Antrean & Pesanan Kantor/Rombongan",
    "purpose": "Menangani jam ramai pendek dan pesanan rombongan {{nama_usaha}} tanpa membuat antrean pembeli satuan bubar dan tanpa mengorbankan takaran standar (Bab Jualan di Titik & Pesanan Kantor).",
    "useWhen": "Dipakai saat antrean terbentuk dan saat ada preorder WhatsApp. Batas DP diisi dari worksheet Bab 6 (kopi_batas_dp).",
    "sections": [
     {
      "heading": "Antrean di gerobak",
      "items": [
       "Sapa dan catat pesanan berurutan: menu, level gula, nama pemesan untuk rombongan. Sebutkan perkiraan waktu tunggu bila antrean lebih dari ________ cup.",
       "Racik menu yang sama berurutan untuk mempercepat, tetap dengan takaran standar per cup dari Standar Racik. Cepat tidak dibayar rasa yang berubah.",
       "Pembayaran QRIS diarahkan sambil menunggu racikan; uang tunai disiapkan kembaliannya sejak awal sesi supaya kasir tidak menghentikan racik.",
       "Cup selesai dipanggil dengan nama/menu dan level gulanya, bukan dibiarkan menumpuk tanpa pemilik. Cup tertukar diganti baru dan dicatat.",
       "Pembeli yang membatalkan sesudah cup diracik: cup dicatat waste/promo, bukan dijual ulang ke pembeli berikutnya."
      ]
     },
     {
      "heading": "Preorder kantor/rombongan",
      "items": [
       "Format preorder wajib lengkap: nama, instansi/rombongan, jumlah cup per menu, level gula, jam ambil/antar, alamat, cara bayar. Pesanan belum dikunci sebelum format lengkap dan dikonfirmasi balik.",
       "Preorder di atas ________ cup diminta DP/transfer dulu sebelum diracik. Cup yang sudah diracik tidak bisa dijual ulang besok.",
       "Cek kemampuan racik sebelum menjanjikan jam: ________ cup dalam ________ menit tanpa menghentikan antrean titik. Jam ambil/antar diatur di luar puncak antrean bila memungkinkan.",
       "Perubahan jumlah/menu terakhir diterima sampai pukul ________ sebelum jam ambil; sesudah itu jumlah terkunci dan disampaikan sopan di konfirmasi awal.",
       "Pesanan rombongan yang batal sesudah diracik dicatat nama dan kejadiannya; preorder berikutnya dari pemesan yang sama wajib DP penuh."
      ]
     },
     {
      "heading": "Catatan dan batas janji",
      "items": [
       "Cup preorder dicatat terpisah dari cup titik di kaki5 dan rekap harian, supaya titik tidak terlihat lebih ramai dari sebenarnya.",
       "Jangan menjanjikan antar ke alamat di luar area ____________ atau jam yang bentrok jam ramai titik. Menolak dengan jelas lebih baik daripada terlambat dan cup mencair.",
       "Kantor/rombongan yang pesan berulang dicatat hari dan jam biasanya; mereka dijaga lebih dulu daripada berburu pembeli baru."
      ]
     }
    ]
   },
   {
    "id": "rekap-kas-waste-kopi",
    "category": "Dokumen kas",
    "title": "Rekap Kas, QRIS & Waste Harian Gerobak",
    "purpose": "Menutup hari {{nama_usaha}} dengan angka yang cocok: cup terjual, uang tunai, QRIS, belanja sesi, dan waste bahan yang menggerus sisa per cup (Bab SOP Buka, Seduh & Tutup dan Bab Catatan Titik, KPI & SDM).",
    "useWhen": "Diisi setiap tutup gerobak, sebelum pulang atau sesampai rumah, selagi ingatan segar. Ringkasan mingguannya masuk worksheet Bab 7 (kopi_waste_minggu, kopi_cup_terjual_minggu).",
    "sections": [
     {
      "heading": "Rekap hari ini",
      "items": [
       "Tanggal: ____________  Titik/sesi: __________________  Penjaga: __________________  Cuaca: ____________",
       "Cup terjual di titik: ________  Cup preorder: ________  Cup gratis/promo: ________  Total cup keluar: ________",
       "Omzet tunai: Rp____________  Omzet QRIS: Rp____________  Total omzet tercatat: Rp____________",
       "Belanja hari ini: es Rp________, susu Rp________, bahan lain Rp________, retribusi Rp________, bensin/transport Rp________, lain-lain Rp________.",
       "Uang tunai di gerobak sesudah belanja: Rp____________  Selisih dari catatan: Rp____________  Upah sesi dibayar: Rp____________",
       "Waste: susu ________, base kopi ________, es ________, cup rusak ________. Nilai waste kira-kira: Rp____________",
       "Sisa stok yang masih layak sesi berikutnya: cup ________, susu belum terbuka ________, base ________, gula aren ________."
      ]
     },
     {
      "heading": "Cek selisih dan tindak lanjut",
      "items": [
       "Selisih kas dicari penyebabnya hari itu juga: cup gratis/promo lupa catat, salah kembalian, preorder belum masuk, atau belanja tanpa catatan. Selisih yang belum jelas ditulis apa adanya, bukan ditutup diam-diam.",
       "Waste susu/es besar dua hari berturut-turut berarti stok berangkat dikurangi atau target sesi diturunkan di titik itu (lihat Checklist Stok per Sesi Mangkal).",
       "Omzet dan cup per titik dipisahkan; titik yang ramai tapi waste dan retribusinya besar belum tentu paling untung.",
       "Komplain hari ini: menu ____________, masalah ____________, penyelesaian ____________. Komplain rasa berulang diteruskan ke peninjauan Standar Racik.",
       "Rekap ditutup dan ditandatangani penjaga sesi; pemilik memeriksa rekap dan QRIS pada hari yang sama. Rekap bolong adalah temuan penilaian penjaga, bukan urusan sepele."
      ]
     }
    ]
   },
   {
    "id": "script-wa-kopi-gerobak",
    "category": "Script WhatsApp",
    "title": "Script WhatsApp Jadwal Mangkal, Preorder & Komplain",
    "purpose": "Contoh pesan {{nama_usaha}} untuk mengumumkan jadwal titik, menerima preorder kantor, mengabarkan pindah titik, dan menangani cup yang bermasalah (Bab Jualan di Titik & Pesanan Kantor).",
    "useWhen": "Dipakai di status/katalog WA, pesan ke pelanggan rutin yang memang kenal/pernah membeli, dan chat preorder. Berhenti mengirim penawaran bila diminta.",
    "sections": [
     {
      "heading": "Jadwal mangkal dan preorder",
      "items": [
       "Halo Kak, {{nama_usaha}} mangkal hari ini di ____________ jam {{jam_operasional}}. Es kopi susu Rp____________, bisa pesan dulu lewat WA {{wa}} biar tinggal ambil.",
       "Untuk kantor/rombongan: preorder minimal ________ cup bisa diantar ke area {{alamat}}. Kirim format: nama, instansi, jumlah per menu, level gula, jam antar, alamat, cara bayar. Pembayaran bisa QRIS/transfer; di atas ________ cup kami minta DP dulu ya Kak.",
       "Konfirmasi preorder: Siap Kak, kami catat: ________ cup (menu ____________, level gula ____________), diambil/diantar jam ____________ ke ____________. Total Rp____________, pembayaran ____________. Kalau jumlahnya berubah, kabari sebelum jam ____________ ya Kak.",
       "Pengingat jadwal tetap: Jadwal kami: ____________ di ____________, ____________ di ____________. Simpan nomor ini ya Kak, info pindah titik kami kabarkan di status WA."
      ]
     },
     {
      "heading": "Pindah titik, libur, dan stok habis",
      "items": [
       "Info pindah titik: Hari ini kami pindah ke ____________ karena ____________, jam ____________. Jadwal besok kembali seperti biasa, terima kasih Kak.",
       "Info libur: Hari ini {{nama_usaha}} libur karena ____________. Kami mangkal lagi ____________ di ____________. Preorder untuk besok tetap bisa masuk lewat WA {{wa}}.",
       "Info stok habis: Mohon maaf Kak, menu ____________ hari ini sudah habis di titik ____________. Menu yang masih ada: ____________. Besok kami siapkan lagi sesuai jadwal.",
       "Jangan menjanjikan jam/titik yang belum pasti izinnya. Kabar yang berubah-ubah membuat pembeli rutin berhenti mengandalkan jadwalmu."
      ]
     },
     {
      "heading": "Komplain cup",
      "items": [
       "Mohon maaf Kak, cup-nya kenapa ya? Boleh ceritakan menunya, level gulanya, dan jam belinya, kami cek racikan sesi itu.",
       "Cup yang bocor/rasanya meleset kami ganti baru di titik mangkal terdekat, atau kami refund lewat QRIS/transfer. Kakak pilih yang mana?",
       "Terima kasih sudah memberi tahu Kak. Catatan Kakak kami pakai untuk memeriksa takaran dan bahan sesi itu supaya tidak terulang.",
       "Catat komplain di rekap harian: menu, masalah, penyelesaian, dan apakah cup diganti/refund. Rasa yang dikomplain berulang berarti takaran standar ditinjau pemilik."
      ]
     }
    ]
   },
   {
    "id": "uraian-tugas-kopi-gerobak",
    "category": "Dokumen SDM",
    "title": "Uraian Tugas & Pembagian Peran Kopi Gerobakan",
    "purpose": "Menulis siapa mengerjakan apa di Kopi Gerobakan {{nama_usaha}} supaya pekerjaan tidak bergantung pada ingatan pemilik dan penjaga baru tahu batas tugasnya sejak hari pertama (Bab Catatan Titik, KPI & SDM).",
    "useWhen": "Dipakai saat mulai memakai penjaga gerobak pertama, saat menambah helper, dan dibacakan ulang bila pembagian tugas mulai tumpang tindih. Peran diisi dari worksheet Bab 7 (kopi_peran_penjaga).",
    "sections": [
     {
      "heading": "Peran dan tanggung jawab",
      "items": [
       "Pemilik/operator utama: memilih titik dan jadwal mangkal, belanja bahan, memegang kas dan QRIS, menentukan menu, takaran, dan harga cup, memeriksa rekap harian.",
       "Penjaga gerobak per sesi: datang sebelum jam ramai, setup gerobak di posisi izin, meracik sesuai Standar Racik, melayani antrean, mencatat penjualan di kaki5, dan rekap kas–waste saat tutup sesi.",
       "Helper setup & preorder (bila ada): membantu angkut dan setup, menyiapkan pesanan kantor/rombongan, mengantar preorder dekat titik, dan menjaga antrean satuan tetap jalan.",
       "Penjaga tidak mengubah takaran, harga, promo, titik, atau jadwal tanpa persetujuan pemilik; perubahan yang disetujui dicatat di Catatan Titik Mangkal.",
       "Hal kecil yang ditulis sekalian: siapa membawa gerobak pulang, siapa mencuci cooler box dan alat racik, jam penjaga harus tiba di titik ____________, dan siapa memegang kunci gerobak."
      ]
     },
     {
      "heading": "Aturan kerja yang disepakati di awal",
      "items": [
       "Jadwal sesi, jam tiba, hari libur, dan cara izin tidak masuk ditulis sebelum mulai bekerja; izin mendadak dikabari ke {{wa}} sesegera mungkin supaya titik tidak kosong tanpa kabar.",
       "Uang usaha, stok, QRIS, dan alat tidak dipakai untuk keperluan pribadi tanpa izin dan catatan. Cup gratis untuk siapa pun dicatat sebagai cup gratis.",
       "Masalah pembeli, bahan rusak/terbuang, selisih kas, dan teguran pengelola titik dilaporkan hari itu juga, bukan ditutup sendiri.",
       "Kesepakatan kerja sederhana ditandatangani dua pihak: nama, posisi, dasar upah per sesi, jadwal, dan tanggal mulai. Sesuaikan isinya dengan ketentuan ketenagakerjaan yang berlaku di daerahmu.",
       "Kebersihan adalah bagian tugas, bukan tambahan: tangan bersih sebelum meracik, penjepit es khusus, susu/base sesuai batas simpan, titik ditinggalkan bersih."
      ]
     },
     {
      "heading": "Data penjaga/helper",
      "items": [
       "Nama lengkap: __________________  No. WA aktif: __________________",
       "Alamat tinggal: ______________________________________________________",
       "Kontak darurat (nama + hubungan + no. HP): ______________________________",
       "Posisi: __________________  Tanggal mulai: ____________  Dasar upah: Rp____________ per sesi",
       "Catatan keahlian/pengalaman sebelumnya: __________________________________  Titik/sesi yang dipegang: __________________"
      ]
     }
    ]
   },
   {
    "id": "jadwal-upah-kopi-gerobak",
    "category": "Dokumen SDM",
    "title": "Jadwal Kerja, Upah & Bonus Kopi Gerobakan",
    "purpose": "Mengatur jadwal per sesi, dasar upah, dan bonus Kopi Gerobakan {{nama_usaha}} secara tertulis supaya upah masuk hitungan target jualan sehat dan tidak jadi sumber salah paham (Bab Catatan Titik, KPI & SDM).",
    "useWhen": "Diisi sebelum penjaga mulai, ditinjau ulang saat titik/sesi berubah, dan dipakai tiap pembayaran upah. Upah dan sesi diisi dari worksheet Bab 7 (kopi_upah_sesi, kopi_sesi_sebulan) lalu target sehat dihitung ulang.",
    "sections": [
     {
      "heading": "Pola jadwal kerja per sesi",
      "items": [
       "Jadwal per sesi mangkal, bukan hari penuh: sesi pagi pukul ____________–____________ di titik ____________, sesi sore pukul ____________–____________ di titik ____________.",
       "Penjaga datang ____________ menit sebelum jam ramai untuk setup; keterlambatan setup adalah kehilangan penjualan, bukan sekadar telat.",
       "Jadwal mingguan ditulis di gerobak dan WhatsApp {{wa}} supaya pembeli tahu titik dan jam yang sama. Perubahan jadwal dikabarkan ke penjaga dan pembeli sebelum berlaku.",
       "Catat kehadiran per sesi beserta titik mangkal dan cuaca hari itu, nyambung ke Catatan Titik Mangkal, Jam Ramai & Cuaca.",
       "Hari libur dan pengganti sesi ditulis di depan: bila penjaga berhalangan, siapa penggantinya ____________ dan berapa lama sebelumnya harus berkabar ____________."
      ]
     },
     {
      "heading": "Dasar upah dan kaitannya ke hitungan usaha",
      "items": [
       "Dasar upah penjaga (pilih satu dan tulis): per sesi mangkal Rp____________ / per hari dua sesi Rp____________ / upah pokok Rp____________ + bonus cup.",
       "Upah per sesi × sesi sebulan = tambahan biaya tetap bulanan. Target jualan sehat dihitung ulang: (biaya tetap + upah sebulan + target penghasilan pemilik) / sisa per cup / hari jualan, ditambah cadangan 10%. Titik yang cup-nya tidak menutup upah dan bahan dievaluasi jam/titiknya, bukan dipaksa jalan.",
       "Uang transport ke titik mangkal: Rp____________ per sesi, dibayar terpisah bila titiknya jauh, dan dicatat di rekap harian.",
       "Pembayaran upah: harian sesudah rekap kas / mingguan setiap hari ____________. Tulis pilihannya dan bayar pada waktu yang dijanjikan.",
       "Upah masa pelatihan: Rp____________ per sesi selama ____________ sesi/hari, sesudah itu dasar upah penuh di atas."
      ]
     },
     {
      "heading": "Bonus dan catatan pembayaran",
      "items": [
       "Bonus Rp____________ per periode bila cup terjual per sesi mencapai target titik itu, waste susu/es rendah, dan rekap kas–QRIS cocok tanpa selisih.",
       "Bonus dihitung dari catatan yang bisa dicek dua pihak (kaki5, rekap kas–waste, catatan titik, catatan komplain), bukan dari omzet kotor saja dan bukan dari perasaan.",
       "Catatan pembayaran: tanggal | nama | sesi yang dikerjakan | upah | bonus | transport | potongan (bila ada, sebutkan alasannya) | total diterima | tanda tangan penerima.",
       "Keterlambatan pembayaran upah dikabari sebelum tanggalnya beserta tanggal pengganti; upah yang sering telat membuat penjaga bagus pergi lebih dulu."
      ]
     }
    ]
   },
   {
    "id": "pelatihan-penilaian-serah-terima-kopi-gerobak",
    "category": "Dokumen SDM",
    "title": "Checklist Pelatihan, Penilaian & Serah Terima Kopi Gerobakan",
    "purpose": "Memastikan penjaga baru Kopi Gerobakan {{nama_usaha}} dilatih dari SOP tertulis, dinilai dari ukuran yang jelas, dan menyerahkan pekerjaan dengan rapi bila berhenti — supaya rasa, kas, dan jadwal titik tidak ikut hilang bersama orangnya (Bab Catatan Titik, KPI & SDM).",
    "useWhen": "Dipakai pada sesi-sesi pertama penjaga baru, penilaian berkala per sesi/mingguan, dan hari terakhir bila penjaga berhenti. Isiannya nyambung worksheet Bab 7 (kopi_pelatihan_penjaga).",
    "sections": [
     {
      "heading": "Pelatihan penjaga baru (centang bila sudah bisa sendiri)",
      "items": [
       "Standar Racik Menu Inti: takaran ml/gram tiap menu, level gula, cup uji sebelum buka, sampai rasa cup sama siapa pun yang meracik.",
       "SOP Buka Gerobak & Setup Titik Mangkal: posisi izin, urutan setup, jam siap sebelum ramai, dan cara meninggalkan titik dalam keadaan bersih.",
       "SOP Kebersihan Es, Susu & Peralatan Gerobak: penjepit es khusus, batas simpan susu terbuka dan base, tangan bersih sesudah memegang uang, aturan buang bahan berubah.",
       "Melayani antrean jam ramai dan SOP Antrean & Pesanan Kantor/Rombongan: catat berurutan, tanda cup rombongan, format preorder dan batas DP.",
       "Mencatat penjualan di kaki5 per titik/sesi, menerima QRIS/tunai, mengisi Checklist Stok dan Rekap Kas, QRIS & Waste Harian tiap tutup.",
       "Selama pelatihan pekerjaan penjaga dicek pemilik sebelum sampai ke pembeli; masa pelatihan ____________ sesi/hari dengan upah pelatihan Rp____________."
      ]
     },
     {
      "heading": "Penilaian per sesi dan berkala",
      "items": [
       "Cup terjual per sesi dan per titik dibanding target titik itu. Nilai: baik / cukup / perlu perbaikan — catatan: ____________",
       "Waste susu, es, base, dan cup per sesi dibanding stok berangkat. Nilai: baik / cukup / perlu perbaikan — catatan: ____________",
       "Selisih kas/QRIS dan kelengkapan rekap tutup sesi. Nilai: baik / cukup / perlu perbaikan — catatan: ____________",
       "Ketepatan setup sebelum jam ramai, kebersihan area racik dan titik, serta komplain rasa/pelayanan. Nilai: baik / cukup / perlu perbaikan — catatan: ____________",
       "Hasil penilaian dibicarakan langsung: yang sudah baik dipertahankan, yang kurang diberi target dan batas waktu perbaikan yang jelas, lalu dilatih ulang caranya.",
       "Penilaian buruk yang sama berulang sesudah dilatih ulang berarti posisinya yang tidak cocok; putuskan dengan data catatan sesi, bukan emosi."
      ]
     },
     {
      "heading": "Serah terima bila berhenti",
      "items": [
       "Takaran standar, jadwal titik, dan catatan titik terakhir diserahkan tertulis; stok bahan, cup, dan es dihitung bersama pada sesi terakhir.",
       "Kas sesi terakhir direkap dan diserahkan; akses QRIS/aplikasi kaki5 usaha diganti kata sandinya bila pernah dibagikan, dan nomor WA usaha tetap di tangan pemilik.",
       "Kunci gerobak, cooler box, dan peralatan yang pernah dipegang dikembalikan bersih; kondisi alat dicatat.",
       "Upah dan bonus sesi terakhir yang sudah jadi haknya dihitung, dibayar, dan dicatat tanda terimanya.",
       "Tanggal berhenti dan alasan (bila disampaikan) dicatat; hubungan baik dijaga karena penjaga lama sering jadi sumber rekomendasi pengganti. Siapkan satu cadangan terlatih dasar supaya satu orang berhenti tidak mengosongkan titik seminggu."
      ]
     }
    ]
   }
  ],
  "headline": "Dokumen titik mangkal, racikan, dan sesi jualan",
  "intro": "Set dokumen Kopi Gerobakan mengikuti gerobak yang berpindah titik: setup cepat, takaran racik yang sama di tiap cup, stok es dan susu per sesi, catatan titik dan jam ramai, sampai rekap waste. Dokumennya soal sesi mangkal, bukan dokumen kafe. Set ini dilengkapi dokumen SDM gerobak: uraian tugas pemilik–penjaga gerobak–helper setup/preorder, jadwal per sesi mangkal dan upah per sesi, serta pelatihan–penilaian–serah terima penjaga gerobak.",
  "coreIntro": "Set dokumen Kopi Gerobakan mengikuti gerobak yang berpindah titik: setup cepat, takaran racik yang sama di tiap cup, stok es dan susu per sesi, catatan titik dan jam ramai, sampai rekap waste. Dokumennya soal sesi mangkal, bukan dokumen kafe.",
  "sdmIntro": "Set ini dilengkapi dokumen SDM gerobak: uraian tugas pemilik–penjaga gerobak–helper setup/preorder, jadwal per sesi mangkal dan upah per sesi, serta pelatihan–penilaian–serah terima penjaga gerobak."
 },
 "es-teh-jumbo": {
  "chapters": [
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
    "sections": [
     {
      "heading": "Modal awal contoh",
      "paragraphs": [
       "Contoh modal preset Rp5,5 juta untuk gerobak mandiri sederhana: gerobak/booth, mesin cup sealer, termos es dan dispenser, panci dan kompor, banner dan alat kecil, stok bahan awal, serta sewa lapak bulan pertama. Rentang kartu contoh Rp4–7 juta; paket kemitraan bermerek bisa jauh di atas itu dan tidak dipakai di contoh ini.",
       "Sewa yang wajib dibayar 6–12 bulan di muka mengubah modal nyata secara besar. Konfirmasi syarat sewa sebelum menghitung balik modal, dan sisihkan cadangan bahan untuk minggu pertama."
      ]
     },
     {
      "heading": "Contoh hitungan HPP per cup rinci",
      "paragraphs": [
       "Contoh HPP cup original 22 oz: bahan Rp1.000 (biang teh racikan Rp300 + gula pasir 25 gram Rp450 pada contoh gula Rp18.000/kg + es kristal sekitar 200 gram Rp200 + air matang/galon Rp50), kemasan Rp550 (cup 22 oz Rp400 + lid sealer Rp80 + sedotan Rp70), lain-lain Rp150 (gas rebus, listrik sealer, susut dan tumpah). Total HPP contoh Rp1.700 per cup.",
       "Harga contoh Rp4.000 menyisakan Rp2.300 per cup, margin kotor contoh 57,5%. Pada harga Rp3.000 sisanya Rp1.300 (43,3%). Rentang margin kartu contoh 40–58% terbaca untuk original di harga Rp3.000–Rp4.000 dengan HPP contoh ini; varian rasa dihitung terpisah. Boros gula 10 gram saja per cup memakan sekitar Rp180, jadi takaran sirup di Bab 5 adalah pengaman marginmu."
      ]
     },
     {
      "heading": "Titik impas dua label",
      "paragraphs": [
       "Biaya tetap contoh Rp900 ribu per bulan (sewa lapak Rp600 ribu + listrik/air Rp100 ribu + transport dan iuran Rp150 ribu + promosi Rp50 ribu), dengan pemilik menjaga sendiri. Label pertama, impas biaya tetap saja: Rp900 ribu dibagi sisa Rp2.300 = sekitar 392 cup per bulan, atau sekitar 16 cup per hari pada 26 hari jualan.",
       "Label kedua, impas + target penghasilan pemilik contoh Rp3 juta per bulan: (Rp900 ribu + Rp3 juta) dibagi Rp2.300 = sekitar 1.696 cup per bulan, atau sekitar 66 cup per hari pada 26 hari jualan. Target operasional sehat contoh blueprint ini 80 cup per hari — di atas label kedua, memberi ruang untuk hari hujan dan hari sepi. Bila memakai penjaga berbayar, upahnya masuk biaya tetap dan kedua label naik; hitung ulang, jangan memakai angka contoh ini."
      ]
     },
     {
      "heading": "Balik modal skenario ramp-up",
      "paragraphs": [
       "Contoh ramp-up 26 hari jualan per bulan, pemilik menjaga sendiri: bulan pertama 50 cup per hari menghasilkan sisa sesudah biaya tetap contoh Rp2,09 juta; bulan kedua 65 cup per hari contoh Rp2,99 juta; bulan ketiga 80 cup per hari contoh Rp3,88 juta. Dengan modal contoh Rp5,5 juta, kumulatif dua bulan pertama sekitar Rp5,08 juta, sehingga balik modal contoh tercapai sekitar bulan ke-2,1 — sebelum penghasilan pemilik diambil terpisah.",
       "Skenario itu bersyarat pada volume dan harga contoh. Volume lebih rendah, musim hujan, sewa lebih mahal, atau penjaga berbayar memanjangkan waktunya; rentang kartu contoh 2–6 bulan adalah rentang skenario, bukan kepastian. Catat volume nyata harianmu dan perbarui hitungan tiap bulan."
      ],
      "note": "Preset kalkulator: bahan Rp1.000, kemasan Rp550, lain Rp150, harga Rp4.000, target 80 cup/hari, tetap Rp900 ribu/bulan, modal Rp5,5 juta. Kalkulator mengasumsikan target penuh sejak awal, jadi balik modalnya lebih cepat daripada ramp-up."
     }
    ],
    "documents": [
     "sop-buka-tutup-kas-esteh"
    ],
    "checklist": [
     "Catat harga gerobak, sealer, termos, dan alat kecil di daerahmu",
     "Hitung HPP per cup dari takaran dan harga bahanmu sendiri",
     "Tetapkan biaya tetap bulanan termasuk sewa dan iuran",
     "Hitung impas biaya tetap saja dan impas + target penghasilan pemilik",
     "Buat skenario ramp-up volume bulan pertama sampai ketiga"
    ]
   },
   {
    "title": "Belanja & Stok Bahan",
    "subtitle": "Stok cukup untuk jam ramai, tidak menumpuk basi",
    "summary": "Bahan es teh sederhana tetapi perputarannya cepat: gula, teh, cup, dan es habis dalam hitungan hari. Bab ini mengatur daftar belanja, stok minimum, dan pencatatan supaya gerobak tidak kehabisan cup di jam ramai atau membuang biang basi.",
    "sections": [
     {
      "heading": "Daftar bahan inti",
      "bullets": [
       "Teh racikan kering — simpan kering, tertutup, jauh dari bau menyengat; catat merek dan perbandingan racikanmu.",
       "Gula pasir — bahan biaya terbesar per cup; beli dari pemasok yang harganya stabil dan timbangannya jujur.",
       "Cup 22 oz, lid sealer, sedotan — stok kemasan adalah stok penjualan; kehabisan cup sama dengan tutup.",
       "Es kristal harian dari depot yang jelas sumber airnya; es tidak disimpan berhari-hari di termos yang kotor.",
       "Air matang/galon untuk biang dan sirup, plus lemon/leci/sirup rasa hanya untuk varian yang benar-benar dijual."
      ]
     },
     {
      "heading": "Stok minimum mengikuti target cup",
      "paragraphs": [
       "Hitung kebutuhan dari targetmu: contoh 80 cup per hari berarti sekitar 80 cup, lid, dan sedotan per hari, gula sekitar 2 kg per hari pada takaran 25 gram, dan es sekitar 16 kg per hari pada takaran 200 gram. Stok minimum kemasan dan gula contohnya 3–5 hari penjualan, supaya keterlambatan pemasok tidak menghentikan jualan.",
       "Tulis stok minimum di dokumen stok dan belanja; belanja dipicu angka stok, bukan ingatan. Bahan varian yang lambat jangan dibeli sebanyak bahan original."
      ]
     },
     {
      "heading": "Belanja dan terima barang",
      "paragraphs": [
       "Bandingkan minimal dua pemasok untuk gula dan cup, karena dua bahan itu menentukan HPP. Saat barang datang, hitung cup dan timbang gula di depan pengantar, cek cup penyok atau lid rusak, dan catat harga satuan terbaru untuk memperbarui HPP.",
       "Es kristal diterima pagi hari dalam wadah bersih tertutup. Es yang berbau, berwarna, atau datang dalam karung kotor ditolak — mengganti pemasok es lebih murah daripada kehilangan pembeli."
      ]
     },
     {
      "heading": "Catat keluar-masuk tiap hari",
      "paragraphs": [
       "Tutup hari dengan tiga angka: cup terjual, cup kemasan terpakai, dan sisa stok gula/teh. Selisih besar antara cup terjual dan kemasan terpakai menandakan tumpah, cup rusak, atau penjualan tidak tercatat — cari sebabnya minggu itu juga, bukan akhir bulan.",
       "Catatan ini juga yang membuat pesanan ulang tepat waktu dan HPP tetap jujur saat harga gula berubah."
      ],
      "note": "Jangan menimbun gula dan cup berlebihan hanya karena diskon bila modalmu tipis; stok yang menumpuk adalah uang yang tidak bisa dipakai membayar sewa."
     }
    ],
    "documents": [
     "sop-stok-belanja-esteh"
    ],
    "checklist": [
     "Susun daftar bahan inti dan dua pemasok pembanding gula/cup",
     "Hitung kebutuhan harian dari target cup per hari",
     "Tetapkan stok minimum kemasan, gula, dan teh",
     "Catat harga satuan terbaru tiap belanja untuk HPP",
     "Tutup hari dengan cup terjual, kemasan terpakai, dan sisa stok"
    ]
   },
   {
    "title": "Seduh Biang & Sirup Gula",
    "subtitle": "Rasa sama setiap cup, aman diminum",
    "summary": "Rasa es teh ditentukan biang dan sirup yang terukur, bukan tuangan kira-kira. Bab ini menetapkan takaran seduh, batas simpan, dan kebersihan air serta gula supaya cup pertama dan cup terakhir hari itu rasanya sama.",
    "sections": [
     {
      "heading": "Takaran biang yang tertulis",
      "paragraphs": [
       "Contoh titik awal: racikan teh kering diseduh air matang panas dengan perbandingan dan waktu seduh yang kamu kunci sesudah uji rasa, lalu disaring bersih. Tulis berat teh, volume air, suhu kira-kira, dan lama seduh di dokumen seduh biang; penjaga baru mengikuti tulisan itu, bukan selera sendiri.",
       "Biang yang terlalu encer membuat rasa hambar walau gula banyak; biang terlalu pekat dan lama direndam membuat sepat berlebihan. Uji tiga tingkat kepekatan dengan takaran gula tetap, pilih yang paling disukai tester, lalu kunci."
      ]
     },
     {
      "heading": "Sirup gula terukur",
      "paragraphs": [
       "Contoh takaran blueprint: gula 25 gram per cup, disajikan sebagai sirup gula yang dimasak dari gula pasir dan air matang sampai larut penuh, lalu diukur dengan jigger atau gelas takar per cup. Sirup membuat manis merata dan takaran cepat di jam ramai dibanding menimbang gula kering tiap cup.",
       "Jangan memakai pemanis buatan atau gula yang tidak jelas asal-usulnya untuk mengejar HPP murah. Bila harga gula naik, pilihan jujurnya menyesuaikan harga, ukuran, atau takaran yang diumumkan — bukan mengganti bahan diam-diam."
      ]
     },
     {
      "heading": "Batas simpan biang dan sirup",
      "bullets": [
       "Biang teh contohnya dibuat untuk kebutuhan hari yang sama; biang sisa yang sudah berubah bau, berlendir, atau disimpan melewati batas yang kamu tetapkan dibuang, bukan dicampur biang baru.",
       "Sirup gula disimpan dalam wadah bersih tertutup, diberi label tanggal buat, dan dipakai bergiliran yang paling dulu dibuat.",
       "Termos dan dispenser dicuci tiap tutup; sisa teh di dasar wadah adalah sumber bau dan rasa asam keesokan hari.",
       "Catat jam biang dibuat di wadah supaya penjaga tahu kapan harus membuat baru atau membuang."
      ]
     },
     {
      "heading": "Air dan es yang higienis",
      "paragraphs": [
       "Air untuk biang dan sirup memakai air matang atau galon dari depot yang jelas; es kristal dibeli dari depot/pabrik yang sumber air dan kebersihannya bisa ditanyakan. Es yang tidak higienis bisa membawa cemaran bakteri walau terlihat bening, jadi kebersihan pemasok adalah bagian dari resepmu.",
       "Ambil es dengan serokan bersih, bukan tangan atau cup bekas. Wadah es tertutup, tidak dipakai menyimpan bahan lain, dan air lelehan es dibuang, bukan dipakai lagi untuk minuman."
      ],
      "note": "Kalau ragu soal bau atau rasa biang, buang dan buat baru. Satu batch biang jauh lebih murah daripada pembeli yang kapok."
     }
    ],
    "documents": [
     "sop-seduh-biang-esteh",
     "sop-sirup-gula-esteh",
     "sop-kebersihan-air-es-esteh"
    ],
    "checklist": [
     "Uji tiga tingkat kepekatan biang dan kunci takarannya",
     "Tetapkan takaran sirup gula per cup dengan alat takar",
     "Tulis batas simpan biang dan sirup, beri label jam buat",
     "Pilih pemasok air dan es yang kebersihannya jelas",
     "Latih cara ambil es dan cuci wadah yang benar"
    ]
   },
   {
    "title": "Saji, Sealer & Kebersihan Gerobak",
    "subtitle": "Cepat di jam ramai, bersih terlihat pembeli",
    "summary": "Pembeli menilai kebersihan gerobak dalam hitungan detik. Bab ini mengatur urutan saji satu cup, pemakaian mesin sealer, dan kebersihan harian supaya antrean bergerak cepat tanpa mengorbankan rasa dan higienitas.",
    "sections": [
     {
      "heading": "Urutan saji satu cup",
      "paragraphs": [
       "Urutan contoh: cup bersih, sirup gula terukur, biang teh terukur, es kristal sampai penuh, aduk atau kocok ringan, seal, sedotan, serahkan sambil menyebut varian dan tingkat manisnya. Urutan yang sama untuk semua penjaga membuat rasa konsisten dan kesalahan gampang dilacak.",
       "Siapkan mise en place sebelum jam ramai: cup tersusun, lid dan sedotan terjangkau, es cukup, uang kembalian dan QRIS siap. Jam ramai bukan waktu mencari barang."
      ]
     },
     {
      "heading": "Mesin sealer dan cup yang pas",
      "paragraphs": [
       "Mesin cup sealer manual contohnya di kisaran ratusan ribu sampai sekitar satu juta rupiah tergantung tipe; pastikan ring-nya cocok untuk cup 22 oz dan suhu seal tidak melelehkan bibir cup. Seal yang bocor atau miring diganti cup-nya, bukan diserahkan berharap pembeli tidak sadar.",
       "Uji seal tiap ganti roll lid atau merek cup: isi air, seal, balikkan. Cup dari pemasok baru yang bibirnya beda adalah penyebab bocor yang sering tidak disadari."
      ]
     },
     {
      "heading": "Kebersihan yang terlihat dan yang tidak",
      "bullets": [
       "Meja saji dilap berkala, tumpahan gula dibersihkan segera karena mengundang semut dan lebah.",
       "Penjaga cuci tangan sebelum buka, sesudah memegang uang kotor atau sampah, dan memakai penjepit/serokan untuk es.",
       "Sampah cup dan sisa teh dibuang ke wadah tertutup, bukan dibiarkan menumpuk di samping gerobak.",
       "Banner, daftar menu, dan kaca etalase bersih; gerobak yang terlihat bersih menjual rasa aman sebelum cup pertama diminum."
      ]
     },
     {
      "heading": "Antrean dan pembayaran",
      "paragraphs": [
       "Satu orang menyaji, satu orang menerima pembayaran bila berdua; bila sendiri, selesaikan satu cup sampai terseal sebelum menerima pesanan berikutnya supaya takaran tidak tertukar. Sediakan pembayaran tunai dan QRIS dengan nominal yang disebut jelas.",
       "Saat antrean panjang, sebutkan perkiraan waktu tunggu dengan jujur. Pembeli yang diberi tahu biasanya menunggu; pembeli yang digantung tanpa kabar pergi."
      ],
      "note": "Kecepatan tanpa takaran adalah cara tercepat merusak rasa dan margin sekaligus. Latih urutan saji sampai cepat karena terbiasa, bukan karena langkahnya dilompati."
     }
    ],
    "documents": [
     "sop-saji-sealer-esteh",
     "sop-kebersihan-air-es-esteh"
    ],
    "checklist": [
     "Latih urutan saji satu cup sampai konsisten",
     "Uji seal untuk cup dan roll lid yang dipakai",
     "Siapkan mise en place sebelum jam ramai",
     "Tetapkan jadwal lap meja, cuci tangan, dan buang sampah",
     "Siapkan pembayaran tunai dan QRIS yang jelas"
    ]
   },
   {
    "title": "Jualan Harian & Pesanan WhatsApp",
    "subtitle": "Dari cup satuan sampai pesanan rombongan",
    "summary": "Penjualan harian adalah mesin utama usaha ini, dan pesanan rombongan lewat WhatsApp adalah tambahan yang mengisi jam sepi. Bab ini mengatur ritme buka-tutup, pencatatan kas, dan cara menerima pesanan cup dalam jumlah besar tanpa mengacaukan antrean.",
    "sections": [
     {
      "heading": "Ritme buka dan tutup",
      "paragraphs": [
       "Buka sebelum jam ramai pertamamu, bukan saat antrean sudah datang: biang dan sirup siap, es terisi, cup terhitung, kas awal tercatat. Tutup dengan hitung cup terjual, uang tunai, QRIS, sisa stok, dan biang sisa yang dibuang.",
       "Catatan buka-tutup harian adalah data untuk Bab 9. Tanpa catatan itu, kamu hanya menebak hari apa yang ramai dan varian apa yang laku."
      ]
     },
     {
      "heading": "Pesanan rombongan dan katering cup",
      "paragraphs": [
       "Kantor, sekolah, pengajian, dan acara RT adalah pembeli rombongan alami es teh: jumlah puluhan cup, jam ambil jelas. Tetapkan minimal order, batas waktu pesan, dan aturan DP untuk pesanan besar, lalu tulis di script WhatsApp.",
       "Pesanan rombongan dibuat sedekat mungkin dengan jam ambil supaya es tidak mencair dan rasa tidak hambar. Tawarkan antar dalam radius dekat dengan ongkir tetap yang tertulis, atau ambil sendiri di gerobak."
      ]
     },
     {
      "heading": "Script WhatsApp yang sat-set",
      "bullets": [
       "Sapa, tanyakan jumlah cup, varian, tingkat manis, jam ambil/antar, dan alamat sebelum menyebut total.",
       "Kirim ringkasan tertulis: jumlah, harga per cup, ongkir bila ada, total, dan DP yang diminta untuk pesanan besar.",
       "Konfirmasi ulang pada hari pengambilan, terutama jumlah dan jam.",
       "Komplain rasa atau seal bocor ditangani dengan minta maaf, ganti cup atau kembalikan uang sesuai aturanmu, lalu catat sebabnya."
      ],
      "note": "Jangan menerima pesanan rombongan yang menghabiskan stok cup untuk pembeli harian tanpa stok cadangan; pembeli harian yang kecewa hari ini adalah volume yang hilang besok."
     },
     {
      "heading": "Promosi sederhana yang terukur",
      "paragraphs": [
       "Promosi gerobak cukup yang bisa dihitung hasilnya: banner harga yang terbaca, tester kecil untuk titik baru, atau bundel dengan jajanan tetangga lapak. Catat promosi apa berjalan di hari apa dan berapa cup terjual, supaya kamu tahu mana yang bekerja.",
       "Hindari diskon besar tanpa hitungan: pada sisa contoh Rp2.300 per cup, potongan Rp1.000 memakan hampir separuh sisa. Promosi yang sehat menaikkan volume lebih besar daripada potongannya."
      ]
     }
    ],
    "documents": [
     "script-wa-esteh",
     "sop-buka-tutup-kas-esteh"
    ],
    "checklist": [
     "Tetapkan jam buka mengikuti jam ramai titikmu",
     "Buat catatan buka-tutup: cup, kas, QRIS, dan sisa stok",
     "Tetapkan minimal order, DP, dan ongkir pesanan rombongan",
     "Siapkan script WhatsApp pesanan dan komplain",
     "Catat promosi dan hasil cup terjualnya"
    ]
   },
   {
    "title": "SDM: Penjaga Gerobak",
    "subtitle": "Orang yang menjaga rasa, kas, dan kebersihan",
    "summary": "Satu penjaga yang terlatih menentukan apakah takaran, kas, dan kebersihan berjalan saat pemilik tidak di gerobak. Bab ini menyusun uraian tugas, jadwal dan upah, serta pelatihan dan penilaian penjaga es teh secara sederhana dan tertulis.",
    "sections": [
     {
      "heading": "Uraian tugas penjaga",
      "paragraphs": [
       "Tugas inti penjaga: menyiapkan biang dan sirup sesuai takaran, menyaji dan men-seal cup, menerima pembayaran, menjaga kebersihan gerobak dan wadah es, mencatat cup terjual dan sisa stok, serta melaporkan kerusakan alat dan komplain pembeli. Tulis tugas itu di dokumen uraian tugas dan bacakan bersama sebelum hari pertama.",
       "Batas wewenang juga tertulis: penjaga boleh mengganti cup komplain sesuai aturan, tetapi tidak mengubah harga, takaran, atau memberi utang tanpa izin pemilik."
      ]
     },
     {
      "heading": "Jadwal dan upah yang jelas",
      "paragraphs": [
       "Susun jadwal mengikuti jam ramai, bukan jam yang enak di kertas: contohnya satu shift panjang pemilik, atau dua shift pendek penjaga untuk pagi dan sore. Upah, uang makan/transport bila ada, hari libur, dan cara hitung lembur acara ditulis di dokumen jadwal dan upah sebelum mulai.",
       "Upah penjaga masuk biaya tetap Bab 3. Bila volume belum sanggup membayar penjaga penuh, mulai dengan pemilik menjaga dan penjaga paruh waktu jam ramai, lalu naikkan jamnya dari data penjualan."
      ]
     },
     {
      "heading": "Pelatihan sebelum dilepas sendiri",
      "bullets": [
       "Hari latihan: takaran biang dan sirup, urutan saji, uji seal, cara ambil es, cuci wadah, dan catatan kas.",
       "Uji rasa buta: cup buatan penjaga dibandingkan cup patokan pemilik; beda manis atau pekat berarti takaran belum dikunci.",
       "Latih kalimat menghadapi antrean, komplain seal bocor, dan pembeli yang minta kurang manis.",
       "Penjaga baru didampingi pada jam ramai pertamanya, bukan dilepas sendirian."
      ]
     },
     {
      "heading": "Penilaian dan serah terima",
      "paragraphs": [
       "Nilai penjaga dari hal yang terukur: ketepatan takaran, selisih kas dan cup, kebersihan gerobak, kecepatan antrean, dan komplain. Serah terima shift memakai catatan cup, kas, dan sisa stok yang ditandatangani kedua pihak.",
       "Masalah berulang dibahas dari catatan, bukan ingatan. Penjaga yang jujur dan konsisten lebih berharga daripada yang cepat tetapi kasnya sering selisih."
      ],
      "note": "Jangan membayar upah dari laci kas tanpa catatan. Semua uang keluar, termasuk upah dan belanja es, tercatat di hari yang sama."
     }
    ],
    "documents": [
     "sdm-uraian-tugas-esteh",
     "sdm-jadwal-upah-esteh",
     "sdm-latihan-nilai-serah-esteh"
    ],
    "checklist": [
     "Tulis uraian tugas dan batas wewenang penjaga",
     "Susun jadwal shift mengikuti jam ramai dan upah tertulis",
     "Latih takaran, saji, seal, kebersihan, dan kas sebelum dilepas",
     "Uji rasa cup buatan penjaga terhadap cup patokan",
     "Tetapkan penilaian dan serah terima shift tertulis"
    ]
   },
   {
    "title": "Catatan, Izin & Naik Kelas",
    "subtitle": "Data harian, legalitas dasar, dan langkah berikutnya",
    "summary": "Usaha gerobak naik kelas dari catatan, bukan dari perasaan. Bab terakhir ini merangkum evaluasi mingguan, izin dasar yang perlu diurus, dan pilihan pengembangan yang dihitung dulu sebelum dijalankan.",
    "sections": [
     {
      "heading": "Evaluasi dari catatan harian",
      "paragraphs": [
       "Tiap minggu baca catatanmu: cup per hari, jam ramai, varian terlaris, hari hujan dan sepi, selisih kas, dan stok yang terbuang. Bandingkan volume nyata dengan dua label titik impas Bab 3; di bawah label pertama berarti biaya tetap belum tertutup, di antara dua label berarti usaha jalan tetapi target penghasilan pemilik belum tercapai.",
       "Keputusan mingguan cukup satu-dua: geser jam buka, tambah stok varian yang laku, perbaiki takaran, atau negosiasi sewa. Mengubah semuanya sekaligus membuatmu tidak tahu mana yang bekerja."
      ]
     },
     {
      "heading": "Izin dan keamanan pangan dasar",
      "paragraphs": [
       "Urus Nomor Induk Berusaha (NIB) lewat OSS sebagai identitas usaha; untuk kedai minuman kaki lima, kode KBLI yang umum dirujuk adalah kelompok penyediaan minuman seperti 56303/56304 — sesuaikan dengan bentuk usahamu dan ketentuan OSS saat mendaftar, karena aturan bisa berubah. Izin lapak dari pemilik lahan atau pengelola tetap terpisah dari NIB.",
       "Es teh siap saji yang dibuat dan diminum hari yang sama umumnya bukan produk kemasan eceran berlabel, sehingga jalur SPP-IRT (PIRT) biasanya relevan bila kamu menjual produk kemasan berlabel dengan umur simpan lebih panjang, misalnya teh kering atau sirup kemasan. Bila arahmu ke sana, cek jenis pangan yang diizinkan dan syaratnya ke Dinas Kesehatan/BPOM setempat sebelum produksi. Sertifikat laik higiene dan pelatihan keamanan pangan mengikuti ketentuan daerah dan jenis usahamu."
      ]
     },
     {
      "heading": "Naik kelas yang dihitung dulu",
      "bullets": [
       "Tambah varian hanya dari data: varian yang sering diminta pembeli dan HPP-nya sudah dihitung.",
       "Tambah titik kedua hanya bila titik pertama stabil di atas label impas kedua dan ada penjaga terlatih untuk titik baru.",
       "Jual teh racikan kering atau sirup kemasan hanya sesudah izin kemasan dan labelnya jelas.",
       "Naikkan harga bertahap sambil memantau volume, bukan melonjak karena bahan naik sekali."
      ]
     },
     {
      "heading": "Rencana 30 hari pertama",
      "paragraphs": [
       "Minggu pertama fokus rasa dan kecepatan di satu titik. Minggu kedua kunci takaran, stok minimum, dan catatan kas. Minggu ketiga mulai tawarkan pesanan rombongan ke kantor dan pengajian sekitar. Minggu keempat evaluasi volume terhadap titik impas dan putuskan lanjut, geser titik, atau ubah harga/menu.",
       "Rencana ini contoh urutan kerja, bukan janji hasil. Yang menentukan tetap volume nyata di titikmu dan kedisiplinan takaran serta catatan."
      ],
      "note": "Simpan semua catatan, izin lapak, dan NIB dalam satu map fisik dan foto cadangannya di ponsel. Dokumen yang rapi mempermudah sewa titik berikutnya dan urusan izin."
     }
    ],
    "documents": [
     "sop-buka-tutup-kas-esteh",
     "sop-titik-jualan-esteh"
    ],
    "checklist": [
     "Evaluasi cup per hari terhadap dua label titik impas",
     "Urus NIB lewat OSS dan simpan izin lapak tertulis",
     "Cek kebutuhan higiene/PIRT sesuai arah produkmu",
     "Putuskan satu perbaikan mingguan dari data catatan",
     "Susun rencana 30 hari pertama dan target volume nyata"
    ]
   }
  ],
  "worksheet": [
   [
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
   [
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
   [
    {
     "checklistIndex": 0,
     "fields": [
      {
       "key": "modal_alat",
       "label": "Modal gerobak dan alat",
       "type": "number",
       "placeholder": "3800000",
       "required": true
      },
      {
       "key": "modal_total",
       "label": "Modal total termasuk stok dan sewa awal",
       "type": "number",
       "placeholder": "5500000",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "fields": [
      {
       "key": "hpp_bahan",
       "label": "HPP bahan per cup",
       "type": "number",
       "placeholder": "1000",
       "required": true
      },
      {
       "key": "hpp_kemasan",
       "label": "HPP kemasan per cup",
       "type": "number",
       "placeholder": "550",
       "required": true
      },
      {
       "key": "hpp_lain",
       "label": "HPP lain-lain per cup",
       "type": "number",
       "placeholder": "150",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "fields": [
      {
       "key": "tetap_bulan",
       "label": "Biaya tetap per bulan",
       "type": "number",
       "placeholder": "900000",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "fields": [
      {
       "key": "target_pemilik",
       "label": "Target penghasilan pemilik per bulan",
       "type": "number",
       "placeholder": "3000000",
       "required": true
      },
      {
       "key": "target_cup_hari",
       "label": "Target cup per hari",
       "type": "number",
       "placeholder": "80",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 4,
     "fields": [
      {
       "key": "ramp_up",
       "label": "Skenario ramp-up 3 bulan",
       "type": "textarea",
       "placeholder": "mis. Bln1 50, bln2 65, bln3 80 cup/hari",
       "required": true
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "fields": [
      {
       "key": "pemasok_gula_cup",
       "label": "Dua pemasok gula dan cup",
       "type": "textarea",
       "placeholder": "mis. Toko A gula Rp18rb/kg, Toko B Rp17,5rb/kg",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "fields": [
      {
       "key": "kebutuhan_harian",
       "label": "Kebutuhan bahan per hari",
       "type": "textarea",
       "placeholder": "mis. 80 cup, gula 2 kg, es 16 kg",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "fields": [
      {
       "key": "stok_minimum",
       "label": "Stok minimum kemasan, gula, teh",
       "type": "textarea",
       "placeholder": "mis. Cup 300 pcs, gula 10 kg, teh 2 kg",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "fields": [
      {
       "key": "harga_satuan_terbaru",
       "label": "Harga satuan terbaru",
       "type": "textarea",
       "placeholder": "mis. Gula Rp18.000/kg, cup Rp400/pcs",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 4,
     "fields": [
      {
       "key": "tutup_stok",
       "label": "Catatan tutup: terjual, terpakai, sisa",
       "type": "textarea",
       "placeholder": "mis. Terjual 78, cup terpakai 80, gula sisa 8 kg",
       "required": true
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "fields": [
      {
       "key": "takaran_biang",
       "label": "Takaran biang yang dikunci",
       "type": "textarea",
       "placeholder": "mis. Teh 100 g, air 5 liter, seduh 10 menit",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "fields": [
      {
       "key": "takaran_sirup",
       "label": "Takaran sirup per cup",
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
       "key": "batas_simpan",
       "label": "Batas simpan biang dan sirup",
       "type": "textarea",
       "placeholder": "mis. Biang maks 8 jam, sirup label tanggal buat",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "fields": [
      {
       "key": "pemasok_air_es",
       "label": "Pemasok air dan es",
       "type": "textarea",
       "placeholder": "mis. Depot es kristal dekat pasar, galon isi ulang langganan",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 4,
     "fields": [
      {
       "key": "latihan_es_cuci",
       "label": "Jadwal latihan ambil es dan cuci wadah",
       "type": "text",
       "placeholder": "mis. Latihan sebelum buka hari pertama",
       "required": true
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "fields": [
      {
       "key": "urutan_saji",
       "label": "Urutan saji yang dilatih",
       "type": "textarea",
       "placeholder": "mis. Sirup, biang, es, seal, sedotan",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "fields": [
      {
       "key": "uji_seal",
       "label": "Hasil uji seal cup dan lid",
       "type": "text",
       "placeholder": "mis. Seal rapat, tidak bocor saat dibalik",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "fields": [
      {
       "key": "mise_en_place",
       "label": "Daftar mise en place jam ramai",
       "type": "textarea",
       "placeholder": "mis. Cup, lid, sedotan, es, kembalian, QRIS",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "fields": [
      {
       "key": "jadwal_bersih",
       "label": "Jadwal lap, cuci tangan, buang sampah",
       "type": "textarea",
       "placeholder": "mis. Lap tiap jam, sampah keluar tiap tutup",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 4,
     "fields": [
      {
       "key": "pembayaran_siap",
       "label": "Tunai dan QRIS yang disiapkan",
       "type": "text",
       "placeholder": "mis. Kembalian Rp100rb, QRIS atas nama usaha",
       "required": true
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "fields": [
      {
       "key": "jam_buka",
       "label": "Jam buka mengikuti jam ramai",
       "type": "text",
       "placeholder": "mis. 09.00-20.00",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "fields": [
      {
       "key": "catatan_buka_tutup",
       "label": "Format catatan buka-tutup",
       "type": "textarea",
       "placeholder": "mis. Cup, tunai, QRIS, sisa stok, biang dibuang",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "fields": [
      {
       "key": "aturan_rombongan",
       "label": "Minimal order, DP, ongkir rombongan",
       "type": "textarea",
       "placeholder": "mis. Min 30 cup, DP 50%, ongkir dekat Rp10rb",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "fields": [
      {
       "key": "script_wa_siap",
       "label": "Script WA pesanan dan komplain",
       "type": "textarea",
       "placeholder": "mis. Sudah disalin dari dokumen script WA",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 4,
     "fields": [
      {
       "key": "promosi_tercatat",
       "label": "Promosi dan hasil cupnya",
       "type": "textarea",
       "placeholder": "mis. Banner harga baru, cup naik dari 60 ke 72"
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "fields": [
      {
       "key": "uraian_tugas",
       "label": "Uraian tugas dan batas wewenang",
       "type": "textarea",
       "placeholder": "mis. Saji, kas, bersih; harga tidak boleh diubah penjaga",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "fields": [
      {
       "key": "jadwal_upah",
       "label": "Jadwal shift dan upah tertulis",
       "type": "textarea",
       "placeholder": "mis. Shift 09.00-17.00, upah Rp____/hari",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "fields": [
      {
       "key": "latihan_penjaga",
       "label": "Materi latihan penjaga",
       "type": "textarea",
       "placeholder": "mis. Takaran, saji, seal, es, kas",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "fields": [
      {
       "key": "uji_rasa_penjaga",
       "label": "Hasil uji rasa cup penjaga",
       "type": "text",
       "placeholder": "mis. Manis dan pekat sama dengan patokan",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 4,
     "fields": [
      {
       "key": "penilaian_serah",
       "label": "Penilaian dan serah terima shift",
       "type": "textarea",
       "placeholder": "mis. Nilai mingguan, serah terima tanda tangan",
       "required": true
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "fields": [
      {
       "key": "evaluasi_mingguan",
       "label": "Evaluasi cup vs titik impas",
       "type": "textarea",
       "placeholder": "mis. Rata-rata 72 cup/hari, di atas label kedua",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "fields": [
      {
       "key": "nib_izin",
       "label": "NIB dan izin lapak tersimpan",
       "type": "text",
       "placeholder": "mis. NIB terbit, izin lapak di map dan foto ponsel",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "fields": [
      {
       "key": "cek_higiene_pirt",
       "label": "Hasil cek higiene/PIRT sesuai produk",
       "type": "textarea",
       "placeholder": "mis. Siap saji harian; kemasan berlabel cek dinkes",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "fields": [
      {
       "key": "perbaikan_mingguan",
       "label": "Satu perbaikan minggu ini",
       "type": "text",
       "placeholder": "mis. Geser buka 30 menit lebih pagi",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 4,
     "fields": [
      {
       "key": "rencana_30_hari",
       "label": "Rencana 30 hari dan target volume",
       "type": "textarea",
       "placeholder": "mis. Mgg1 rasa, mgg2 stok, mgg3 rombongan, mgg4 evaluasi",
       "required": true
      }
     ]
    }
   ]
  ],
  "sop": [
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
    "sections": [
     {
      "heading": "Takaran baku",
      "items": [
       "Teh racikan ____ gram untuk air matang ____ liter; perbandingan racikan: ____.",
       "Seduh dengan air panas, diamkan ____ menit, lalu saring dengan saringan bersih.",
       "Tulis jam buat pada wadah biang; batas simpan biang ____ jam."
      ]
     },
     {
      "heading": "Kebersihan alat seduh",
      "items": [
       "Panci, saringan, dan wadah biang dicuci sebelum dan sesudah dipakai.",
       "Wadah biang tertutup dan tidak dipakai menyimpan bahan lain.",
       "Biang berubah bau, berlendir, atau melewati batas simpan dibuang, tidak dicampur biang baru."
      ]
     },
     {
      "heading": "Uji rasa batch",
      "items": [
       "Cicipi cup contoh dari batch baru dengan takaran sirup baku sebelum dijual.",
       "Bila terlalu hambar atau terlalu sepat, catat dan sesuaikan batch berikutnya, bukan menambah gula diam-diam.",
       "Catat jumlah batch dan sisa biang terbuang di catatan harian {{nama_usaha}}."
      ]
     }
    ]
   },
   {
    "id": "sop-sirup-gula-esteh",
    "category": "SOP produksi",
    "title": "SOP Sirup Gula & Takaran Manis",
    "purpose": "Menjaga manis tiap cup terukur dan biaya gula terkendali.",
    "useWhen": "Dipakai saat membuat sirup gula dan menyaji cup dengan pilihan tingkat manis.",
    "sections": [
     {
      "heading": "Membuat sirup",
      "items": [
       "Gula pasir ____ kg dimasak dengan air matang ____ liter sampai larut penuh.",
       "Dinginkan, tuang ke wadah bersih tertutup, beri label tanggal dan jam buat.",
       "Pakai sirup yang paling dulu dibuat; sirup berubah bau atau berlendir dibuang."
      ]
     },
     {
      "heading": "Takaran per cup",
      "items": [
       "Manis normal: sirup ____ ml per cup (contoh setara gula 25 gram).",
       "Kurang manis: sirup ____ ml; tanpa gula: tanpa sirup, sebutkan ke pembeli sebelum seal.",
       "Ukur dengan jigger/gelas takar yang sama; jangan menuang kira-kira saat antrean panjang."
      ]
     },
     {
      "heading": "Pengendalian biaya gula",
      "items": [
       "Catat gula terpakai per hari dan bandingkan dengan cup terjual.",
       "Selisih besar berarti takaran boros, tumpah, atau cup tidak tercatat; cari sebabnya.",
       "Jangan mengganti gula dengan pemanis lain tanpa keputusan pemilik {{nama_usaha}}."
      ]
     }
    ]
   },
   {
    "id": "sop-stok-belanja-esteh",
    "category": "SOP stok",
    "title": "SOP Stok Minimum & Belanja Bahan",
    "purpose": "Mencegah kehabisan cup/gula di jam ramai dan stok menumpuk sampai rusak.",
    "useWhen": "Dipakai saat belanja berkala, menerima barang, dan tutup hari.",
    "sections": [
     {
      "heading": "Stok minimum",
      "items": [
       "Cup 22 oz minimum ____ pcs, lid ____ pcs, sedotan ____ pcs.",
       "Gula minimum ____ kg, teh racikan minimum ____ kg, es harian ____ kg.",
       "Belanja dipicu stok mencapai angka minimum, bukan ingatan."
      ]
     },
     {
      "heading": "Terima barang",
      "items": [
       "Hitung cup dan timbang gula saat barang datang; cek cup penyok dan lid rusak.",
       "Catat harga satuan terbaru gula Rp____/kg dan cup Rp____/pcs untuk memperbarui HPP.",
       "Es kristal diterima dalam wadah bersih tertutup; es berbau atau kotor ditolak."
      ]
     },
     {
      "heading": "Catatan harian",
      "items": [
       "Tutup hari catat cup terjual, kemasan terpakai, dan sisa stok bahan inti.",
       "Selisih cup terjual dan kemasan terpakai dijelaskan di catatan hari itu.",
       "Daftar belanja besok disusun dari catatan ini oleh penanggung jawab {{nama_usaha}}."
      ]
     }
    ]
   },
   {
    "id": "sop-saji-sealer-esteh",
    "category": "SOP penyajian",
    "title": "SOP Saji Cup & Mesin Sealer",
    "purpose": "Menyajikan cup yang takarannya sama, terseal rapi, dan cepat saat antrean.",
    "useWhen": "Dipakai setiap menyaji cup original maupun varian.",
    "sections": [
     {
      "heading": "Urutan saji",
      "items": [
       "Cup bersih, sirup terukur, biang terukur, es kristal penuh, aduk ringan, seal, sedotan.",
       "Sebutkan varian dan tingkat manis saat menyerahkan cup ke pembeli.",
       "Satu cup selesai terseal sebelum mulai cup berikutnya bila menjaga sendiri."
      ]
     },
     {
      "heading": "Mesin sealer",
      "items": [
       "Pastikan ring cocok cup 22 oz dan suhu seal ____; uji seal tiap ganti roll lid atau merek cup.",
       "Seal bocor, miring, atau bibir cup meleleh: ganti cup, jangan diserahkan.",
       "Bersihkan sisa teh/gula di mesin sealer tiap tutup; laporkan kerusakan ke pemilik."
      ]
     },
     {
      "heading": "Antrean dan pembayaran",
      "items": [
       "Siapkan cup, lid, sedotan, es, kembalian, dan QRIS sebelum jam ramai.",
       "Sebutkan total dan perkiraan waktu tunggu dengan jelas saat antrean panjang.",
       "Kontak pesanan {{nama_usaha}}: {{wa}}; jam operasional {{jam_operasional}}."
      ]
     }
    ]
   },
   {
    "id": "sop-kebersihan-air-es-esteh",
    "category": "SOP kebersihan",
    "title": "SOP Air, Es & Kebersihan Gerobak",
    "purpose": "Menjaga air, es, wadah, dan gerobak higienis supaya minuman aman dan pembeli percaya.",
    "useWhen": "Dipakai setiap hari buka, saat menerima es, dan saat tutup.",
    "sections": [
     {
      "heading": "Air dan es",
      "items": [
       "Air biang/sirup memakai air matang atau galon dari pemasok yang jelas.",
       "Es kristal dari depot/pabrik yang sumber airnya jelas; ambil dengan serokan bersih, bukan tangan.",
       "Wadah es tertutup, khusus es, dan air lelehannya dibuang, tidak dipakai lagi."
      ]
     },
     {
      "heading": "Kebersihan penjaga dan gerobak",
      "items": [
       "Cuci tangan sebelum buka, sesudah memegang sampah atau uang kotor.",
       "Lap meja saji berkala; tumpahan gula segera dibersihkan.",
       "Sampah dibuang ke wadah tertutup dan dikeluarkan tiap tutup."
      ]
     },
     {
      "heading": "Cuci wadah tutup hari",
      "items": [
       "Termos, dispenser, wadah biang, sirup, dan serokan dicuci tiap tutup.",
       "Sisa teh di dasar wadah dibuang; wadah dikeringkan sebelum dipakai besok.",
       "Catat pemasok es dan air hari itu di catatan {{nama_usaha}}, {{alamat}}."
      ]
     }
    ]
   },
   {
    "id": "sop-buka-tutup-kas-esteh",
    "category": "SOP kas",
    "title": "SOP Buka, Tutup & Catatan Kas Harian",
    "purpose": "Memastikan cup, uang, dan stok tercatat sama setiap hari.",
    "useWhen": "Dipakai saat membuka gerobak, serah terima, dan menutup hari.",
    "sections": [
     {
      "heading": "Buka gerobak",
      "items": [
       "Catat kas awal Rp____, stok cup awal ____ pcs, biang dan sirup siap jam ____.",
       "Periksa es, cup, lid, sedotan, QRIS, dan kembalian sebelum jam ramai.",
       "Tulis target cup hari ini ____ cup di catatan harian."
      ]
     },
     {
      "heading": "Selama jualan",
      "items": [
       "Setiap cup terjual tercatat di aplikasi kasir/catatan; uang keluar belanja es dicatat saat itu juga.",
       "Upah dan belanja tidak diambil dari laci tanpa catatan.",
       "Komplain dan cup pengganti dicatat jumlah dan sebabnya."
      ]
     },
     {
      "heading": "Tutup hari",
      "items": [
       "Hitung cup terjual, uang tunai, QRIS, kemasan terpakai, dan sisa stok; jelaskan selisih.",
       "Biang sisa melewati batas simpan dibuang dan dicatat jumlahnya.",
       "Catatan ditandatangani penjaga dan dilaporkan ke pemilik {{nama_usaha}} lewat {{wa}}."
      ]
     }
    ]
   },
   {
    "id": "script-wa-esteh",
    "category": "Script WhatsApp",
    "title": "Script WhatsApp Pesanan Rombongan & Komplain Es Teh",
    "purpose": "Menjawab pesanan cup rombongan dan komplain dengan cepat, jelas, dan tercatat.",
    "useWhen": "Dipakai untuk pesanan lewat WhatsApp, pesanan acara, dan komplain pembeli.",
    "sections": [
     {
      "heading": "Terima pesanan rombongan",
      "items": [
       "Halo, terima kasih sudah menghubungi {{nama_usaha}}. Untuk pesanan rombongan, boleh info jumlah cup, varian, tingkat manis, jam ambil/antar, dan alamatnya?",
       "Minimal order rombongan ____ cup, pesan paling lambat ____ jam sebelumnya, DP ____% untuk pesanan besar.",
       "Ringkasan: ____ cup x Rp____ + ongkir Rp____ = total Rp____. Mohon balas setuju supaya pesanan kami kunci."
      ]
     },
     {
      "heading": "Konfirmasi dan pengambilan",
      "items": [
       "Konfirmasi ulang pada hari pengambilan: jumlah cup, jam, alamat {{alamat}}, dan sisa pembayaran.",
       "Pesanan dibuat sedekat mungkin dengan jam ambil supaya es tidak mencair.",
       "Jam operasional kami {{jam_operasional}}; perubahan jumlah terakhir ____ jam sebelum ambil."
      ]
     },
     {
      "heading": "Komplain",
      "items": [
       "Mohon maaf atas ketidaknyamanannya. Boleh info varian, jam beli, dan masalahnya (rasa, seal bocor, atau lain)?",
       "Sesuai aturan kami, cup bermasalah diganti atau uang kembali Rp____; silakan tunjukkan cup/fotonya.",
       "Terima kasih laporannya, kami catat untuk perbaikan. Kontak kami tetap di {{wa}}."
      ]
     }
    ]
   },
   {
    "id": "sdm-uraian-tugas-esteh",
    "category": "SDM",
    "title": "Uraian Tugas Penjaga Gerobak Es Teh",
    "purpose": "Menjelaskan tugas dan batas wewenang penjaga supaya rasa, kas, dan kebersihan terjaga.",
    "useWhen": "Dipakai saat merekrut, hari pertama kerja, dan evaluasi penjaga.",
    "sections": [
     {
      "heading": "Tugas inti",
      "items": [
       "Menyiapkan biang dan sirup sesuai takaran tertulis {{nama_usaha}}.",
       "Menyaji, men-seal, dan menyerahkan cup; menerima tunai dan QRIS.",
       "Menjaga kebersihan gerobak, wadah es, dan meja saji; mencatat cup, kas, dan sisa stok."
      ]
     },
     {
      "heading": "Batas wewenang",
      "items": [
       "Boleh mengganti cup komplain sesuai SOP dan mencatatnya.",
       "Tidak mengubah harga, takaran, atau memberi utang tanpa izin pemilik.",
       "Kerusakan sealer, stok habis, dan komplain besar segera dilaporkan lewat {{wa}}."
      ]
     },
     {
      "heading": "Standar penampilan dan sikap",
      "items": [
       "Pakaian bersih, kuku pendek, cuci tangan sesuai SOP kebersihan.",
       "Sapa pembeli, sebutkan varian dan total dengan jelas, ucapkan terima kasih.",
       "Alamat gerobak {{alamat}}, jam operasional {{jam_operasional}}."
      ]
     }
    ]
   },
   {
    "id": "sdm-jadwal-upah-esteh",
    "category": "SDM",
    "title": "Jadwal Shift & Upah Penjaga Es Teh",
    "purpose": "Mengatur jam kerja mengikuti jam ramai dan upah tertulis yang jelas.",
    "useWhen": "Dipakai saat menyusun jadwal mingguan dan membayar upah.",
    "sections": [
     {
      "heading": "Jadwal shift",
      "items": [
       "Shift pagi ____–____, shift sore ____–____, mengikuti jam ramai titik jualan.",
       "Hari libur penjaga ____; tukar shift wajib izin pemilik minimal ____ hari sebelumnya.",
       "Lembur acara dihitung Rp____ per jam dan dicatat di hari yang sama."
      ]
     },
     {
      "heading": "Upah dan pembayaran",
      "items": [
       "Upah Rp____ per hari/bulan, dibayar tiap ____ lewat tunai/transfer dengan tanda terima.",
       "Uang makan/transport Rp____ bila ada; potongan hanya yang disepakati tertulis.",
       "Upah masuk biaya tetap usaha dan dicatat, tidak diambil diam-diam dari laci kas."
      ]
     },
     {
      "heading": "Absensi dan keterlambatan",
      "items": [
       "Penjaga datang ____ menit sebelum shift untuk menyiapkan biang, es, dan cup.",
       "Keterlambatan dan ketidakhadiran dilaporkan lewat {{wa}} secepatnya.",
       "Absensi dicatat harian dan jadi bahan penilaian {{nama_usaha}}."
      ]
     }
    ]
   },
   {
    "id": "sdm-latihan-nilai-serah-esteh",
    "category": "SDM",
    "title": "Pelatihan, Penilaian & Serah Terima Penjaga Es Teh",
    "purpose": "Melatih penjaga sampai takaran dan kasnya konsisten, lalu menilai dari catatan.",
    "useWhen": "Dipakai selama masa latihan, penilaian berkala, dan serah terima shift.",
    "sections": [
     {
      "heading": "Pelatihan",
      "items": [
       "Latih takaran biang/sirup, urutan saji, uji seal, ambil es, cuci wadah, dan catatan kas.",
       "Uji rasa: cup buatan penjaga dibandingkan cup patokan pemilik {{nama_usaha}}.",
       "Didampingi pada jam ramai pertama; dilepas sendiri sesudah lulus uji takaran dan kas."
      ]
     },
     {
      "heading": "Penilaian",
      "items": [
       "Nilai dari ketepatan takaran, selisih kas/cup, kebersihan, kecepatan antrean, dan komplain.",
       "Bahas masalah dari catatan harian, sepakati satu perbaikan untuk minggu berikutnya.",
       "Penilaian tertulis disimpan bersama absensi dan catatan upah."
      ]
     },
     {
      "heading": "Serah terima shift",
      "items": [
       "Serahkan catatan cup terjual, kas tunai, QRIS, sisa stok, dan biang yang masih layak.",
       "Kedua pihak menandatangani catatan serah terima; selisih dijelaskan saat itu juga.",
       "Hal penting dilaporkan ke pemilik lewat {{wa}}; gerobak di {{alamat}}."
      ]
     }
    ]
   }
  ],
  "headline": "Dokumen gerobak es teh, dari survei titik sampai serah terima penjaga",
  "intro": "Set dokumen Es Teh Jumbo Gerobakan mengikuti alur gerobak minuman volume: survei titik dan izin lapak, seduh biang teh dan sirup gula terukur, stok minimum dan belanja bahan, saji cup dan mesin sealer, kebersihan air dan es, buka-tutup dan kas, script WhatsApp pesanan rombongan, sampai dokumen SDM penjaga gerobak. Ini dokumen operasional di luar kaki5 — menu dan penjualan di aplikasi tetap kamu isi sendiri. Set ini dilengkapi dokumen SDM penjaga gerobak: uraian tugas pemilik–penjaga gerobak, jadwal shift dan upah penjaga, serta pelatihan–penilaian–serah terima penjaga.",
  "coreIntro": "Set dokumen Es Teh Jumbo Gerobakan mengikuti alur gerobak minuman volume: survei titik dan izin lapak, seduh biang teh dan sirup gula terukur, stok minimum dan belanja bahan, saji cup dan mesin sealer, kebersihan air dan es, buka-tutup dan kas, script WhatsApp pesanan rombongan, sampai dokumen SDM penjaga gerobak. Ini dokumen operasional di luar kaki5 — menu dan penjualan di aplikasi tetap kamu isi sendiri.",
  "sdmIntro": "Set ini dilengkapi dokumen SDM penjaga gerobak: uraian tugas pemilik–penjaga gerobak, jadwal shift dan upah penjaga, serta pelatihan–penilaian–serah terima penjaga."
 },
};
