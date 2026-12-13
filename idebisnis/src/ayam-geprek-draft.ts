/* Blueprint "Ayam Geprek & Ayam Crispy Rumahan" (produksi konten
   12 Des 2026, Regu C; draft CMS Supabase slug
   ayam-geprek-rumahan). Ditampilkan di web preview atas keputusan
   nobi 2026-12-12 dengan harga paket sama Snack Box; katalog
   publik produksi Control belum diubah. Angka kartu/preset di
   bawah adalah estimasi contoh — bukan janji hasil.
   Contoh hitungan selaras preset Kalkulator Untung di bawah;
   pembaca diarahkan menyesuaikan dengan harga ayam, minyak, dan
   cabai di daerahnya. Riset & aritmetika pembuktian: catatan
   produksi 2026-12-12 (hidden_files goal Ide Bisnis). */

import type { FullChapter } from "./snack-box-content";
import type { WsGroup } from "./snack-box-worksheet";
import type { TemplateDocument } from "./blueprint-templates";
import type { CalcPreset } from "./data";

export const AYAM_GEPREK_DRAFT = {
  slug: "ayam-geprek-rumahan",
  title: "Ayam Geprek & Ayam Crispy Rumahan",
  category: "Kuliner",
  tagline: "Ayam crispy digeprek sambal bawang dadakan, dijual dari dapur rumah untuk warga dan pekerja sekitar.",
  desc: "Satu dapur, dua jualan: ayam geprek level pedas untuk yang suka sambal, ayam crispy polos untuk anak dan yang tidak pedas. Produksi per batch kecil mengikuti jam makan, jadi ayam tidak lama menunggu di etalase.",
  modalMin: 2500000,
  modalMax: 6000000,
  margin: "30–40%",
  bep: "±30 porsi/hari",
  balikModal: "3–6 bulan",
  tempat: "Dari rumah" as const,
  waktuMulai: "1–2 minggu",
  appName: "kaki5",
  appDesc: "Menu level pedas, modal per porsi, dan pesanan WhatsApp/online kamu catat sendiri di kaki5.",
  pelanggan: "warga sekitar, pelajar, pekerja, dan penghuni kos dalam radius antar dekat",
  produkInti: "nasi ayam geprek sambal bawang level 0–5 dan ayam crispy tanpa sambal",
  kanal: "WhatsApp untuk warga sekitar, aplikasi pesan-antar, dan titip paket nasi ke kantin/warung",
  risiko: "harga ayam, minyak, dan cabai naik-turun; ayam sisa batch yang tidak habis",
  alat: ["wajan besar / deep fryer rumahan", "kompor + peniris minyak", "etalase / display warmer kecil", "rice cooker besar", "timbangan & cobek besar"],
  bahan: ["ayam potong segar", "tepung bumbu crispy & marinasi", "cabai rawit & bawang putih", "beras, minyak goreng, lalapan"],
  calc: {
    bahan: 9000,
    kemasan: 1300,
    lain: 900,
    harga: 17000,
    targetHari: 45,
    tetapBulan: 900000,
    modal: 4500000,
    satuan: "porsi",
  } satisfies CalcPreset,
};

export const AYAM_GEPREK_CHAPTERS: FullChapter[] = [
  {
    title: "Riset & Peluang",
    subtitle: "Siapa pembelinya, jam makannya, dan pesaing geprek di sekitarmu",
    summary:
      "Ayam geprek laku di mana-mana, tapi itu juga berarti pesaingnya di mana-mana. Bab ini membantumu membuktikan ada pembeli nyata di radius dekat rumahmu — dan celah apa yang belum diambil penjual lain — sebelum belanja alat.",
    sections: [
      {
        heading: "Yang sebenarnya kamu jual",
        paragraphs: [
          "Pembeli ayam geprek membeli tiga hal: ayam yang masih renyah, sambal yang digeprek dadakan (bukan sambal stok lama), dan harga yang terasa masuk akal untuk makan siang atau malam. Level pedas yang bisa dipilih membuat satu menu melayani yang tidak pedas sampai yang doyan pedas.",
          "Keunggulan rumahanmu bukan harga termurah, tapi jarak dekat dan sambal segar. Tetangga, anak kos, dan pekerja sekitar lebih memilih yang bisa diantar cepat atau diambil jalan kaki daripada warung jauh yang sedikit lebih murah.",
        ],
      },
      {
        heading: "Petakan pembeli dalam radius 1–3 km",
        bullets: [
          "Kos dan kontrakan — pembeli malam yang malas masak; porsi nasi + ayam adalah menu andalan mereka.",
          "Sekolah, kampus, dan tempat les — jam istirahat dan pulang sekolah adalah gelombang pembeli yang jamnya bisa diramalkan.",
          "Kantor kecil, bengkel, toko, dan gudang — pesanan rombongan makan siang lewat WhatsApp, sering 5–20 porsi sekaligus.",
          "Warga sekitar rumah — pembeli sore/malam dan pesanan keluarga di akhir pekan.",
          "Kantin dan warung yang tidak jual ayam — calon titip paket nasi (dibahas di bab jualan).",
        ],
        note: "Catat jam ramai tiap titik: geprek rumahan hidup dari dua gelombang, makan siang dan makan malam. Di luar jam itu dapur dipakai persiapan, bukan menunggu pembeli.",
      },
      {
        heading: "Audit 5 pesaing terdekat",
        paragraphs: ["Beli dan cicipi sendiri minimal 3 pesaing; sisanya catat dari menu dan aplikasi pesan-antar:"],
        bullets: [
          "Harga paket nasi ayam geprek dan ukuran potongan ayamnya (sayap, paha, dada — besar-kecilnya terasa)",
          "Level pedasnya bagaimana: jumlah cabai, atau sekadar label",
          "Ayam digoreng dadakan atau stok etalase yang sudah lama; sambal digeprek saat pesan atau sudah jadi",
          "Harga di aplikasi online dibanding harga di tempat — selisihnya menunjukkan komisi platform",
          "Keluhan pembeli yang sering muncul: ayam kecil, sambal tidak pedas, nasi sedikit, lama antar",
        ],
        note: "Celah yang sering kosong: sambal benar-benar digeprek dadakan, level pedas yang jujur, dan antar cepat radius dekat tanpa minimal order besar. Satu celah yang jelas lebih baik daripada perang harga.",
      },
      {
        heading: "Validasi sebelum belanja alat",
        bullets: [
          "Tanya 10 calon pembeli: biasanya beli geprek di mana, berapa harganya, level pedas apa, dan apa yang membuat mereka kapok.",
          "Masak 10–15 porsi tester dari dapur yang ada untuk tetangga/kos terdekat; minta pendapat soal renyah, sambal, dan ukuran porsi.",
          "Catat siapa yang bertanya 'besok jualan lagi tidak, berapa harganya' — itu sinyal beli, bukan sekadar bilang enak.",
        ],
        note: "Tanda lanjut yang sehat: ada calon pembeli yang menyebut hari/jam konkret akan pesan, atau pesanan uji berbayar. Kalau semua masih 'nanti ya', perbaiki rasa/porsi/harga dulu.",
      },
    ],
    documents: ["script-wa-ayam-geprek"],
    checklist: [
      "Daftar 5 pesaing terdekat beserta harga & ukuran porsinya",
      "Petakan pembeli radius 3 km beserta jam ramainya",
      "Tanya 10 calon pembeli soal harga, level pedas, & keluhannya",
      "Bagikan tester dan catat tanggapan + sinyal belinya",
    ],
  },
  {
    title: "Menu, Level Pedas & Harga",
    subtitle: "Menu ramping, level pedas yang jujur, harga yang berdiri di atas HPP",
    summary:
      "Menu geprek yang sehat itu ramping: satu ayam crispy yang sama jadi geprek atau polos, level pedas dari jumlah cabai, dan add-on sederhana. Bab ini menyusun menu dan harga contohnya.",
    sections: [
      {
        heading: "Menu inti yang ramping (contoh awal)",
        bullets: [
          "Nasi Ayam Geprek Standar (contoh Rp17 ribu/porsi): nasi, 1 potong ayam crispy digeprek sambal bawang, lalapan. Ini porsi andalan yang dihitung di bab modal.",
          "Nasi Ayam Crispy (contoh Rp16–17 ribu/porsi): ayam yang sama tanpa sambal geprek, untuk anak dan yang tidak pedas; saus sambal sachet terpisah.",
          "Ayam Geprek Tanpa Nasi (contoh Rp12–13 ribu/potong): untuk yang masak nasi sendiri di kos/rumah.",
          "Paket Hemat Sayap (contoh Rp13–14 ribu/porsi): potongan sayap lebih kecil, harga lebih ringan — hitung HPP-nya sendiri, jangan asal murah.",
        ],
        note: "Kisaran di atas contoh patokan pasar warung/rumahan, bukan harga final. Harga jualmu ditentukan HPP di Bab 3 dan harga ayam di daerahmu — kalau HPP tidak masuk, ubah ukuran potongan atau isi paketnya secara terbuka, jangan mengecilkan diam-diam.",
      },
      {
        heading: "Level pedas yang jujur dan terukur",
        paragraphs: [
          "Level pedas bukan hiasan menu: ia janji rasa dan biaya cabai. Tetapkan dari jumlah cabai rawit per porsi, misalnya Level 0 tanpa cabai, Level 1 = 3 cabai, Level 2 = 5 cabai, Level 3 = 8 cabai, Level 5 = 15 cabai — sesuaikan dengan ukuran dan kepedasan cabai di daerahmu, lalu kunci angkanya.",
        ],
        bullets: [
          "Sambal digeprek dadakan per pesanan; level tinggi tidak dibuat dari sambal stok yang ditambah cabai mentah di atasnya.",
          "Harga cabai bisa melonjak berkali lipat. Level 4–5 boleh dikenai tambah biaya kecil yang tertulis di menu, supaya margin tidak habis oleh cabai.",
          "Tulis peringatan sopan untuk level tertinggi dan sediakan pilihan tidak pedas yang sama enaknya — pembeli yang kepedasan kapok tidak kembali.",
        ],
      },
      {
        heading: "Add-on yang marginnya sehat",
        bullets: [
          "Tambah nasi, telur dadar/ceplok, tempe/tahu crispy, dan es teh — bahan murah, sering dibeli, tidak menambah kerumitan dapur.",
          "Keju leleh/mozzarella di atas geprek untuk segmen yang mau bayar lebih; uji dulu sebelum stok banyak.",
          "Sambal ekstra dalam cup kecil untuk pembeli yang suka sambal banyak.",
        ],
      },
      {
        heading: "Harga di tempat vs harga online",
        paragraphs: [
          "Aplikasi pesan-antar memotong komisi dari harga yang kamu pasang di aplikasi — besarnya tergantung platform dan program yang kamu ikuti, cek ketentuannya saat mendaftar. Karena itu harga online umumnya dipasang lebih tinggi dari harga WhatsApp/ambil sendiri supaya sisa per porsinya sama. Contoh: porsi Rp17 ribu yang ingin kamu terima utuh perlu dipasang sekitar Rp21–22 ribu di aplikasi bila komisinya sekitar 20% — hitung dengan komisi nyatamu, jangan meniru angka contoh ini mentah-mentah.",
          "Jangan menaikkan harga WhatsApp mengikuti harga online: pembeli dekat yang pesan langsung adalah pelanggan termurahmu, jaga mereka dengan harga tempat.",
        ],
      },
    ],
    documents: ["formulir-pesanan-ayam-geprek", "script-wa-ayam-geprek"],
    checklist: [
      "Kunci menu inti: geprek standar, crispy polos, tanpa nasi",
      "Tetapkan level pedas dari jumlah cabai per porsi",
      "Tentukan add-on dan harga tambahannya",
      "Hitung harga online dari komisi platform yang akan dipakai",
    ],
  },
  {
    title: "Modal & HPP",
    subtitle: "Belanja awal dapur rumahan dan hitungan per porsi",
    summary:
      "Modal ayam geprek rumahan berkisar Rp2,5–6 juta karena dapur rumah yang sudah ada adalah aset utamanya — gerobak dan etalase besar bisa menyusul. Bab ini merinci belanjanya dan menghitung HPP supaya harga jualmu berdiri di atas angka.",
    sections: [
      {
        heading: "Contoh rincian modal ±Rp4,5 juta",
        bullets: [
          "Wajan besar/deep fryer rumahan + kompor dan peniris minyak — ±Rp900 ribu",
          "Etalase/display warmer kecil (baru atau bekas layak pakai) — ±Rp1,2 juta",
          "Rice cooker besar — ±Rp500 ribu",
          "Timbangan, cobek besar, baskom, capitan, wadah marinasi — ±Rp400 ribu",
          "Stok awal ayam, tepung, minyak, cabai, beras, kemasan — ±Rp800 ribu",
          "Dana cadangan operasional — ±Rp700 ribu",
        ],
        note: "Versi paling hemat ±Rp2,5 juta: pakai kompor dan wajan yang sudah ada, tanpa etalase, jualan murni pesanan WhatsApp. Versi ±Rp6 juta menambah freezer box kecil untuk stok ayam dan booth lipat bila nanti mangkal. Harga alat sangat bervariasi; alat bekas dari penjual yang berhenti sering jauh lebih murah — cek kondisi dan kebersihannya.",
      },
      {
        heading: "Wajib dulu vs bisa menyusul",
        paragraphs: [
          "Wajib: penggorengan yang suhunya stabil, peniris, timbangan, dan wadah tertutup untuk marinasi di kulkas. Menyusul dari keuntungan: etalase pemanas, freezer khusus ayam, dan gerobak. Aturan praktisnya: alat baru dibeli kalau pesanan yang ditolak atau ayam yang terbuang karena kapasitas sudah berulang, bukan karena terlihat profesional.",
          "Uji kapasitas dapurmu: goreng satu batch penuh (misalnya 15–20 potong) dan catat waktunya dari ayam masuk minyak sampai siap geprek. Angka itu menentukan berapa porsi yang sanggup kamu layani di jam makan siang tanpa membuat pembeli menunggu terlalu lama.",
        ],
      },
      {
        heading: "Hitung HPP per porsi (contoh Geprek Standar)",
        paragraphs: ["HPP adalah semua biaya untuk menghasilkan satu porsi. Contoh dari preset Kalkulator Untung blueprint ini:"],
        bullets: [
          "Bahan: Rp9.000 — ayam potong + marinasi, tepung crispy, serapan minyak, beras, sambal bawang, lalapan",
          "Kemasan: Rp1.300 — box/kertas nasi, plastik, sendok, tisu",
          "Lain-lain: Rp900 — gas, listrik, air cuci, transport belanja, penyusutan alat",
          "Total HPP: Rp11.200 per porsi → harga jual contoh Rp17.000 → sisa Rp5.800 (margin kotor ±34%)",
        ],
        note: "Tenaga kamu sendiri belum masuk HPP contoh ini — ia dibayar dari sisa margin sebagai penghasilan pemilik. Kalau memakai helper berbayar, upahnya masuk biaya lain-lain per porsi. Ayam adalah komponen terbesar: harga ayam potong bergerak mengikuti pasar, jadi HPP wajib dihitung ulang tiap harga ayam berubah nyata.",
      },
      {
        heading: "Titik impas, target penghasilan, dan balik modal",
        paragraphs: [
          "Biaya tetap bulanan contoh Rp900 ribu (listrik, air, data/pulsa, perawatan alat, promosi kecil) tertutup hanya dengan ±155 porsi sebulan pada sisa Rp5.800/porsi. Tapi impas operasional belum berarti kamu bergaji.",
          "Kalau target penghasilan pemilik Rp3,5 juta/bulan dan jualan 26 hari sebulan, total yang harus tertutup Rp4,4 juta → ±759 porsi/bulan → sekitar 30 porsi per hari. Itulah BEP + gaji pemilik di kartu blueprint ini — beda dengan BEP biaya tetap saja di Kalkulator Untung (±6 porsi/hari) yang belum memberimu penghasilan.",
          "Balik modal contoh: modal Rp4,5 juta, penjualan naik bertahap (bulan 1 ±25 porsi/hari, bulan 2 ±35, bulan 3 ke atas target 45 porsi/hari) dengan gaji pemilik tetap diambil — modal contoh kembali sekitar bulan ke-4, sehingga kartu menulis 3–6 bulan untuk memberi ruang bila ramp-up lebih lambat atau modalmu di ujung atas. Ini contoh hitungan, bukan janji: penjualan nyata tergantung lokasi, rasa, dan konsistensimu. Gunakan Kalkulator Untung untuk mengganti semua angka contoh dengan angkamu sendiri.",
        ],
      },
    ],
    documents: ["daftar-belanja-ayam-geprek", "kartu-stok-ayam-geprek"],
    checklist: [
      "Buat daftar belanja alat wajib vs menyusul",
      "Uji kapasitas: goreng 1 batch penuh dan catat waktunya",
      "Hitung HPP tiap menu pakai Kalkulator Untung",
      "Tetapkan harga jual, target porsi/hari, & gaji pemilik",
    ],
  },
  {
    title: "Bahan Ayam & Marinasi",
    subtitle: "Memilih potongan, supplier, dan marinasi yang konsisten",
    summary:
      "Rasa dan margin ayam geprek ditentukan sebelum ayam masuk minyak: potongan yang tepat, harga beli yang terkendali, dan marinasi yang sama setiap hari. Bab ini mengatur ketiganya.",
    sections: [
      {
        heading: "Potongan ayam dan ukuran porsi",
        bullets: [
          "Tentukan potongan andalan (misalnya paha bawah/dada) dan berat target per potong, lalu beli dengan ukuran yang sama setiap kali — ayam yang ukurannya berubah-ubah membuat HPP dan kepuasan pembeli ikut berubah.",
          "Satu ekor utuh yang dipotong sendiri sering lebih murah per potong daripada potongan jadi, tapi hitung waktu dan sisa potongan yang tidak terpakai (leher, sayap kecil) — sayap bisa jadi Paket Hemat, bukan sampah.",
          "Ayam segar hari itu lebih baik untuk tekstur; ayam beku dari supplier yang jelas juga bisa dipakai asal pencairannya benar (bab stok & keamanan pangan).",
        ],
      },
      {
        heading: "Supplier: dua sumber untuk ayam dan cabai",
        bullets: [
          "Pasar tradisional pagi hari untuk ayam potong segar — kenali satu-dua pedagang langganan, tanyakan harga per kilo dan per ekor, dan apakah bisa antar atau disiapkan potongannya.",
          "Supplier ayam beku/grosir sebagai cadangan saat pasar kosong atau harga melonjak; bandingkan harga per kilo bersihnya, bukan per bungkus.",
          "Cabai rawit dan bawang putih: beli mengikuti kebutuhan beberapa hari; cabai adalah bahan paling mudah membuat HPP jebol saat harganya naik.",
          "Catat harga beli tiap belanja (ayam per kg, minyak per liter, cabai per kg) — catatan ini yang memberi tahu kapan harga jual harus ditinjau.",
        ],
        note: "Harga daging ayam ras di pasar tradisional bergerak dari minggu ke minggu dan naik menjelang hari besar. Jangan mengunci harga jual berbulan-bulan tanpa meninjau HPP; sebaliknya jangan menaikkan harga tiap ada kenaikan kecil — sesuaikan berkala dan sampaikan ke pelanggan rutin.",
      },
      {
        heading: "Marinasi standar: takaran tertulis, disimpan dingin",
        bullets: [
          "Tulis resep marinasi per kilo ayam dalam gram/sendok takar: garam, bawang putih, ketumbar/lada, dan bumbu andalanmu — bukan kira-kira segenggam.",
          "Ayam dimarinasi dalam wadah tertutup di kulkas (0–4°C), bukan dibiarkan di suhu ruang. Marinasi semalam di kulkas memberi rasa lebih meresap; marinasi singkat sebelum goreng juga boleh asal takarannya sama.",
          "Sisa cairan marinasi yang sudah menyentuh ayam mentah jangan dipakai jadi saus/sambal kecuali dididihkan dulu — lebih aman dibuang.",
          "Tepung crispy: kunci campuran tepung dan bumbunya per kilo, simpan kering tertutup; tepung sisa penepungan yang sudah kena ayam mentah tidak dipakai ulang untuk batch berikutnya.",
        ],
      },
      {
        heading: "Saat harga ayam/cabai naik",
        paragraphs: [
          "Tiga langkah berurutan: pertama, hitung ulang HPP dengan harga terbaru dan lihat apakah margin masih aman; kedua, atur komposisi yang jujur (add-on didorong, level pedas tinggi dikenai tambah biaya, paket hemat sayap ditonjolkan); ketiga, naikkan harga menu dengan pemberitahuan ke pelanggan rutin. Mengecilkan potongan ayam diam-diam adalah cara tercepat kehilangan pembeli tetap.",
        ],
      },
    ],
    documents: ["sop-marinasi-ayam-geprek", "daftar-belanja-ayam-geprek"],
    checklist: [
      "Kunci potongan andalan dan berat target per potong",
      "Bandingkan harga 2 supplier ayam dan 1 cadangan",
      "Tulis resep marinasi & tepung per kilo ayam",
      "Catat harga ayam, minyak, cabai tiap belanja",
    ],
  },

  {
    title: "Produksi: Goreng & Sambal",
    subtitle: "Batch kecil mengikuti jam makan, sambal digeprek dadakan",
    summary:
      "Ayam crispy yang menunggu terlalu lama kehilangan renyahnya, dan sambal stok lama kehilangan segarnya. Bab ini mengatur produksi per batch kecil dan urutan geprek supaya porsi ke-1 dan ke-50 sama enaknya.",
    sections: [
      {
        heading: "Goreng per batch mengikuti gelombang pembeli",
        bullets: [
          "Jangan goreng semua stok pagi hari. Goreng batch pertama menjelang jam makan siang, batch berikutnya mengikuti pesanan yang masuk.",
          "Suhu minyak stabil dan ayam tidak berdesakan: wajan yang terlalu penuh menurunkan suhu, tepung menyerap minyak, hasil lembek dan berminyak.",
          "Ayam matang sempurna: daging tidak lagi merah muda, cairan yang keluar bening; bagian dalam ayam harus matang merata (patokan suhu internal aman sekitar 74–75°C bila kamu memakai termometer dapur).",
          "Tiriskan tegak di peniris, jangan ditumpuk panas-panas di wadah tertutup — uapnya membuat tepung lembek.",
        ],
        note: "Ayam yang sudah digoreng dan tidak habis dalam gelombang itu jangan digoreng ulang berkali-kali untuk dijual sebagai baru. Catat jumlah sisa tiap hari: pola sisa adalah bahan mengatur ukuran batch, bukan bahan mengorbankan kualitas.",
      },
      {
        heading: "Sambal bawang digeprek dadakan",
        bullets: [
          "Siapkan bahan sambal per hari: cabai rawit, bawang putih, garam (dan gula sedikit bila itu resepmu) — ulek/geprek per pesanan sesuai level pedas Bab 2.",
          "Siram minyak panas secukupnya dari penggorengan yang masih bersih untuk mengeluarkan aroma bawang; jangan memakai minyak yang sudah gelap dan berbau tengik untuk sambal.",
          "Ayam digeprek di atas sambal sampai sambal menempel, bukan dihancurkan sampai dagingnya lepas dari tulang semua — pembeli ingin ayam geprek, bukan ayam suwir.",
          "Cobek dan ulekan dicuci berkala di sela pesanan, terutama sesudah level sangat pedas supaya pesanan tidak pedas berikutnya tidak ikut pedas.",
        ],
      },
      {
        heading: "Urutan satu pesanan dari chat sampai bungkus",
        bullets: [
          "Pesanan masuk → catat menu, level pedas, jumlah, nama, dan cara ambil/antar (formulir pesanan dirujuk bab jualan).",
          "Ambil ayam batch yang paling dulu digoreng (yang masuk etalase duluan, keluar duluan).",
          "Geprek sambal sesuai level, susun nasi–ayam–lalapan, cek kelengkapan sebelum box ditutup.",
          "Tulis level pedas di kemasan untuk pesanan rombongan supaya tidak tertukar antar pembeli.",
        ],
      },
      {
        heading: "Cek kualitas sebelum keluar dapur",
        bullets: [
          "Renyah: tepung tidak lembek dan tidak berminyak berlebihan.",
          "Rasa: cicip sambal dan satu potong dari batch baru sebelum dijual.",
          "Porsi: ukuran ayam dan nasi sesuai patokan menu, lalapan segar tidak layu.",
          "Kelengkapan: sendok, tisu, saus sachet untuk crispy polos tidak tertinggal.",
        ],
      },
    ],
    documents: ["sop-goreng-sambal-ayam-geprek", "sop-keamanan-pangan-ayam-geprek"],
    checklist: [
      "Tetapkan ukuran batch goreng per gelombang makan",
      "Kunci urutan geprek sambal per level pedas",
      "Tulis patokan matang dan cara meniriskan ayam",
      "Catat ayam sisa tiap hari untuk mengatur batch",
    ],
  },
  {
    title: "Stok & Keamanan Pangan",
    subtitle: "Ayam mentah, suhu simpan, dan minyak goreng yang aman",
    summary:
      "Ayam mentah adalah bahan berisiko tinggi: salah simpan, bakteri berkembang; salah pakai minyak, rasa dan kesehatan pembeli yang kena. Bab ini memasang pagar keamanan pangannya dengan bahasa sederhana.",
    sections: [
      {
        heading: "Suhu simpan dan pencairan ayam",
        bullets: [
          "Ayam segar disimpan di kulkas 0–4°C dalam wadah tertutup, terpisah dan di bawah makanan matang supaya cairannya tidak menetes ke makanan lain.",
          "Ayam beku disimpan di freezer sekitar −18°C; cairkan di kulkas atau air dingin mengalir, bukan dibiarkan di suhu ruang berjam-jam.",
          "Ayam mentah jangan dibiarkan di suhu ruang lebih dari 2 jam (lebih singkat bila dapur sangat panas) — termasuk saat marinasi dan antre penepungan.",
          "Ayam matang yang tidak segera dijual jangan dibiarkan terbuka berjam-jam; sisa yang ragu kualitasnya dibuang, bukan diselamatkan.",
        ],
      },
      {
        heading: "Cegah kontaminasi silang",
        bullets: [
          "Pisahkan talenan, pisau, dan wadah ayam mentah dari lalapan, nasi, dan makanan matang.",
          "Cuci tangan dengan sabun sebelum produksi, sesudah memegang ayam mentah, uang, dan sampah.",
          "Lalapan dicuci air bersih mengalir dan disimpan terpisah dari ayam mentah.",
          "Rambut diikat, kuku pendek, luka ditutup; yang sedang sakit perut/diare jangan menangani makanan.",
        ],
      },
      {
        heading: "Minyak goreng: saring, batasi, ganti",
        bullets: [
          "Saring ampas tepung setiap selesai batch; ampas yang mengendap membuat minyak cepat gelap dan pahit.",
          "Minyak bekas pakai ulang ada batasnya: patokan aman yang umum dirujuk adalah maksimal 2–3 kali penggorengan, dan untuk gorengan bertepung minyak lebih cepat kotor — ganti lebih cepat bila tanda rusak muncul.",
          "Tanda minyak harus diganti: warna gelap kehitaman, bau tengik, berbusa, lebih kental, cepat berasap, dan gorengan cepat gosong atau terasa gatal di tenggorokan.",
          "Jangan mencampur minyak bekas dengan minyak baru untuk menyamarkan warna; itu tidak membuat minyak bekas jadi aman.",
          "Minyak jelantah ditampung di jeriken tertutup dan diserahkan ke bank sampah/pengepul resmi bila ada di daerahmu — jangan dibuang ke saluran air atau tanah, dan jangan dijual ke pihak yang mungkin menjualnya lagi sebagai minyak goreng.",
        ],
        note: "Biaya ganti minyak yang jujur sudah harus masuk HPP (komponen serapan minyak di bahan dan lain-lain). Menghemat dengan memakai jelantah tanpa batas memindahkan biaya ke kesehatan pembeli dan reputasimu.",
      },
      {
        heading: "Stok minimum dan FIFO",
        bullets: [
          "Stok minimum ayam = kebutuhan satu gelombang makan tersibuk; di bawah itu, belanja sebelum membuka pesanan berikutnya.",
          "Bahan kering (tepung, beras, kemasan) boleh stok 1–3 minggu bila kering dan tertutup; beri tanggal pada kemasan yang dibuka.",
          "Pakai urutan FIFO: yang masuk duluan dipakai duluan, untuk ayam, cabai, dan kemasan.",
          "Catat bahan terbuang (ayam sisa, sambal sisa, minyak diganti) — waste yang tercatat bisa dikurangi, waste yang disembunyikan menggerus margin diam-diam.",
        ],
      },
    ],
    documents: ["sop-keamanan-pangan-ayam-geprek", "kartu-stok-ayam-geprek"],
    checklist: [
      "Siapkan wadah tertutup & area kulkas khusus ayam mentah",
      "Tetapkan aturan ganti minyak dan tanda-tandanya",
      "Tetapkan stok minimum ayam, cabai, dan kemasan",
      "Biasakan catat waste harian (sisa ayam & bahan terbuang)",
    ],
  },
  {
    title: "Jualan: WhatsApp, Online & Titip",
    subtitle: "Tiga jalur penjualan dari dapur rumah",
    summary:
      "Dapur rumahan tidak punya etalase jalanan, jadi jalur jualannya harus aktif: WhatsApp untuk pembeli dekat, aplikasi pesan-antar untuk jangkauan, dan titip paket ke kantin/warung untuk gelombang yang sudah pasti.",
    sections: [
      {
        heading: "WhatsApp: jalur termurah dan paling setia",
        bullets: [
          "Katalog WhatsApp berisi foto tiap menu, harga, level pedas, jam buka, radius antar, dan ongkir/minimal order — menjawab sebelum ditanya.",
          "Status WhatsApp tiap gelombang: foto batch ayam baru matang dan sambal digeprek membangun bukti kamu buka dan segar.",
          "Format pesanan yang rapi: nama, menu + level pedas, jumlah, alamat/patokan, jam antar/ambil, pembayaran. Format lengkapnya di dokumen Formulir Pesanan yang dirujuk bab ini.",
          "Pesanan rombongan kantor/kos: minta DP atau pembayaran di muka untuk jumlah besar, dan kunci jam antarnya supaya batch gorengmu terjadwal.",
        ],
      },
      {
        heading: "Contoh script WhatsApp singkat",
        paragraphs: [
          "Sesuaikan nama dan konteksnya, jangan kirim massal tanpa izin ke nomor yang tidak dikenal:",
          "“Halo Kak, saya [nama] dari [nama usaha] di [lingkungan]. Kami jual nasi ayam geprek sambal bawang digeprek dadakan, level pedas 0–5, mulai Rp[harga] per porsi. Buka jam [jam]–[jam], bisa antar radius [x] km. Boleh saya kirimkan menunya? Hari ini ada batch baru matang jam [jam].”",
          "“Siap Kak, pesanan diterima: [jumlah] Nasi Ayam Geprek Level [x], total Rp[total] termasuk ongkir. Diantar jam [jam] ke [alamat]. Pembayaran bisa tunai/transfer/QRIS. Terima kasih Kak.”",
        ],
        note: "Script lengkap penawaran, konfirmasi, dan follow-up ada di dokumen Script WhatsApp Ayam Geprek yang dirujuk bab ini.",
      },
      {
        heading: "Aplikasi pesan-antar: jangkauan dengan komisi",
        bullets: [
          "Daftar sebagai mitra merchant sesuai syarat platform (biasanya butuh identitas usaha/NIB dan rekening/e-wallet); baca ketentuan komisi dan pencairannya sebelum menentukan harga online (Bab 2).",
          "Foto menu terang dan jujur sesuai porsi nyata; nama menu menulis level pedas dengan jelas supaya pembeli tidak salah pesan.",
          "Jaga waktu siapkan pesanan: batch gorengmu harus sanggup mengikuti pesanan online di jam ramai, atau matikan sementara menu saat dapur penuh daripada membuat semua pesanan terlambat.",
          "Rating dan ulasan adalah etalase onlinemu: balas ulasan buruk dengan sopan dan perbaiki penyebabnya, jangan berdebat.",
        ],
      },
      {
        heading: "Titip paket ke kantin/warung",
        bullets: [
          "Tawarkan paket nasi ayam geprek siap jual ke kantin sekolah/kantor atau warung yang tidak punya menu ayam, dengan harga titip dan jumlah harian yang disepakati tertulis.",
          "Sepakati jam antar pagi/siang, batas jam jual, dan bagaimana sisa yang tidak habis diperlakukan — makanan matang tidak boleh dijual lagi keesokan harinya.",
          "Mulai jumlah kecil untuk menguji habis-tidaknya; naikkan bertahap berdasarkan catatan penjualan titipan, bukan harapan.",
        ],
      },
    ],
    documents: ["script-wa-ayam-geprek", "formulir-pesanan-ayam-geprek"],
    checklist: [
      "Siapkan katalog WhatsApp + format pesanan",
      "Tawarkan ke 20 kontak pertama dengan script",
      "Putuskan jalur online dan hitung harga dari komisinya",
      "Uji titip paket ke 1 kantin/warung dengan jumlah kecil",
    ],
  },
  {
    title: "Operasional, KPI & SDM",
    subtitle: "Kas rapi, angka mingguan, dan mengelola helper dapur",
    summary:
      "Usaha geprek rumahan bocor bukan karena tidak laku, tapi karena uang usaha tercampur uang dapur, ayam sisa tidak tercatat, dan semua pekerjaan menumpuk di satu orang. Bab ini memasang sistem sederhananya, termasuk manajemen SDM skala dapur rumahan dengan tiga dokumen SDM yang dirujuk di bawah.",
    sections: [
      {
        heading: "Pisahkan uang dan catat di kaki5",
        bullets: [
          "Dompet/rekening khusus usaha: semua pembayaran WhatsApp, online, titipan, dan belanja bahan lewat sini.",
          "Menu, harga jual, dan modal per porsi diisi sendiri di aplikasi kaki5 supaya margin tiap menu terbaca; pesanan dan pengeluaran belanja dicatat di sana.",
          "Gaji pemilik diambil terjadwal (misalnya mingguan) sebesar yang direncanakan di Bab 3, bukan mengambil sisa kas setiap hari.",
          "Pencairan aplikasi online dan pembayaran titipan dicatat tanggalnya — uang yang belum cair bukan uang di tangan.",
        ],
      },
      {
        heading: "KPI mingguan yang cukup dilihat 15 menit",
        bullets: [
          "Porsi terjual per hari vs target Bab 3, dipisah jalur WhatsApp, online, dan titip.",
          "Sisa margin rata-rata per porsi — turun berarti harga ayam/cabai naik atau diskon kebanyakan.",
          "Ayam sisa/waste per hari dan minyak yang diganti — dua kebocoran khas usaha geprek.",
          "Pesanan ditolak/terlambat di jam ramai — sinyal kapan perlu helper atau batch lebih besar.",
          "Komplain dan penyebabnya (kurang pedas, ayam kecil, lama antar).",
        ],
      },
      {
        heading: "Izin dan legalitas dasar",
        paragraphs: [
          "Mulai dari Nomor Induk Berusaha (NIB) lewat OSS — gratis dan menjadi identitas usahamu, termasuk untuk daftar aplikasi pesan-antar. Ayam geprek siap saji yang dijual segar hari itu umumnya bukan produk kemasan berlabel P-IRT; P-IRT/SPP-IRT relevan bila kamu menjual produk olahan rumahan dalam kemasan yang tahan lebih dari 7 hari (misalnya sambal botol). Untuk kebersihan tempat pengolahan makanan dan izin lokasi/lapak, tanyakan ketentuan Dinas Kesehatan dan pemerintah setempat — syaratnya bisa berbeda antar daerah, termasuk sertifikat laik higiene sanitasi untuk usaha makanan.",
          "Soal halal: jangan memasang logo atau mengklaim bersertifikat halal sebelum sertifikatnya benar-benar terbit. Bila pelanggan atau platform menanyakannya, urus lewat jalur resmi BPJPH sesuai skala usahamu dan jawab apa adanya selama proses berjalan.",
        ],
      },
      {
        heading: "Manajemen SDM: dari kerja sendiri ke helper",
        paragraphs: [
          "Skala geprek rumahan tidak butuh struktur karyawan rumit. Yang dibutuhkan pembagian peran tertulis supaya jam ramai tidak bergantung pada tenaga satu orang. Tiga dokumen SDM bab ini adalah alat kerjanya: Uraian Tugas & Pembagian Peran, Jadwal Kerja, Upah & Bonus, dan Checklist Pelatihan, Penilaian & Serah Terima Ayam Geprek Rumahan.",
        ],
        bullets: [
          "Pemilik memegang kas, belanja, resep marinasi/sambal, dan cek kualitas terakhir — bagian penentu reputasi tidak didelegasikan dulu.",
          "Helper goreng membantu penepungan dan penggorengan per batch mengikuti SOP; dipanggil pada jam ramai/hari pesanan besar sebelum digaji tetap.",
          "Helper geprek & packing menggeprek sambal per level, menyusun porsi, dan melayani ambil/antar — tahap yang paling sering salah level justru di sini.",
          "Upah helper ditetapkan tertulis (per jam ramai, per hari, atau per batch) dan masuk hitungan HPP per porsi; bonus hanya untuk ukuran yang bisa dicek: pesanan tepat waktu, level pedas tidak salah, waste rendah.",
          "Helper baru dilatih dari SOP tertulis: keamanan pangan ayam, marinasi, goreng, sambal per level, dan sikap melayani. Penilaian sederhana tiap periode: porsi per jam ramai, kesalahan level/komplain, waste, kebersihan, ketepatan jam masuk.",
          "Bila helper berhenti, serah terima tertulis: resep dan level pedas, stok dihitung bersama, daftar pelanggan tetap milik usaha, upah terakhir dicatat tanda terimanya.",
        ],
        note: "Sinyal waktunya memakai helper: kamu mulai menolak pesanan jam ramai, antrean membuat pembeli pergi, atau kualitas turun saat pesanan besar. Sinyal belum waktunya: penjualan masih sporadis dan margin belum menutup upah helper — perbaiki harga/menu dulu.",
      },
    ],
    documents: [
      "uraian-tugas-ayam-geprek",
      "jadwal-upah-ayam-geprek",
      "pelatihan-penilaian-serah-terima-ayam-geprek",
      "catatan-komplain-ayam-geprek",
    ],
    checklist: [
      "Pisahkan dompet/rekening usaha dari pribadi",
      "Isi menu, harga, & modal per porsi di kaki5",
      "Urus NIB dan tanyakan syarat higiene/lokasi setempat",
      "Review KPI mingguan dan susun pembagian peran helper",
    ],
  },
  {
    title: "Target 90 Hari",
    subtitle: "Milestone 30/60/90 hari dan risiko yang diantisipasi",
    summary:
      "Tiga bulan pertama adalah masa membuktikan pasar dan merapikan dapur, bukan mengejar semua pesanan. Bab ini memberi milestone bertahap dan pasangan risiko–pencegahannya.",
    sections: [
      {
        heading: "Milestone bertahap (sesuaikan dengan kapasitasmu)",
        bullets: [
          "30 hari: menu dan level pedas terkunci, katalog WhatsApp jadi, tester dan pesanan uji pertama selesai, HPP terverifikasi dari belanja nyata, ukuran batch per gelombang mulai terbaca dari catatan sisa.",
          "60 hari: ada pembeli yang pesan berulang tiap minggu, satu jalur tambahan (online atau titip) berjalan teruji, SOP goreng–sambal tidak lagi berubah-ubah, rekap kas dan waste berjalan tiap minggu.",
          "90 hari: mendekati target porsi per hari dari Bab 3 pada hari jualan, tahu menu dan level pedas mana yang paling laku dan paling untung, keputusan helper/alat berdasarkan data pesanan ditolak.",
        ],
        note: "Milestone ini alat ukur kemajuan, bukan janji hasil. Pasar tiap lingkungan berbeda; yang penting arahnya naik dan angkanya kamu tahu.",
      },
      {
        heading: "Risiko utama dan pencegahannya",
        bullets: [
          "Harga ayam, minyak, cabai naik → HPP ditinjau berkala, supplier cadangan, tambah biaya level pedas tinggi tertulis, harga dinaikkan berkala dengan pemberitahuan.",
          "Ayam sisa batch tidak habis → goreng per batch mengikuti gelombang, catat sisa harian, titipan dimulai jumlah kecil.",
          "Kualitas tidak konsisten → marinasi dan level pedas tertulis, cicip batch baru, helper dilatih dari SOP.",
          "Keamanan pangan lengah → suhu simpan, pisah mentah–matang, minyak diganti pada batasnya; satu kejadian keracunan menghabiskan reputasi.",
          "Kelelahan pemilik → batas pesanan per gelombang, helper jam ramai, hari libur terjadwal.",
          "Ketergantungan satu jalur → WhatsApp, online, dan titip dibangun bertahap; komisi dan pencairan online dipahami sejak awal.",
        ],
      },
      {
        heading: "Batas evaluasi yang jujur",
        paragraphs: [
          "Tetapkan sejak awal berapa lama dan berapa modal uji yang kamu relakan. Contohnya, evaluasi serius di hari ke-90: bila pembeli berulang belum terbentuk padahal tester, penawaran, dan satu jalur tambahan sudah dijalankan, perbaiki menu/harga/sasaran sekali lagi atau berhenti dengan kerugian terbatas. Keputusan berdasarkan catatan penjualan dan waste, bukan perasaan.",
        ],
      },
    ],
    documents: ["catatan-komplain-ayam-geprek"],
    checklist: [
      "Tulis target porsi & pembeli berulang 30/60/90 hari",
      "Siapkan pencegahan risiko utama usaha geprek",
      "Tentukan batas modal uji sebelum evaluasi ulang",
      "Jadwalkan evaluasi hari ke-90 dari sekarang",
    ],
  },
];

/* Worksheet Ayam Geprek: tiap item checklist punya grup isian,
   kunci berawalan geprek_ supaya tidak bertabrakan dengan worksheet
   blueprint lain. Angka contoh hanya placeholder. */
const gf = (
  key: string,
  label: string,
  type: "text" | "number" | "textarea",
  placeholder: string,
  extra?: { unit?: string; required?: boolean },
) => ({ key: `geprek_${key}`, label, type, placeholder, ...extra });

/** Kunci = indeks bab (0 = Bab 1). */
export const AYAM_GEPREK_WORKSHEET: Record<number, WsGroup[]> = {
  0: [
    {
      checklistIndex: 0,
      hint: "Harga dan ukuran porsi pesaing jadi pembanding harga menumu di Bab 2.",
      fields: [
        gf("pesaing", "5 pesaing terdekat: nama, harga paket, ukuran ayam", "textarea", "mis.\nGeprek Bu Sari — Rp15rb, paha kecil, sambal stok\nGeprek Kampus — Rp13rb sayap, level cabai jelas", { required: true }),
        gf("celah_pasar", "Celah pasar yang kamu ambil", "textarea", "mis. Sambal digeprek dadakan + antar cepat radius 2 km belum ada", { required: true }),
      ],
    },
    {
      checklistIndex: 1,
      fields: [
        gf("peta_pembeli", "Pembeli radius 3 km + jam ramainya", "textarea", "mis.\nKos Melati — ramai 18.00–21.00\nBengkel Jaya — makan siang 12.00, rombongan", { required: true }),
      ],
    },
    {
      checklistIndex: 2,
      fields: [
        gf("budget_pembeli", "Harga per porsi yang disebut pembeli", "number", "17000", { unit: "Rp/porsi", required: true }),
        gf("catatan_wawancara", "Catatan tanya 10 calon pembeli", "textarea", "Beli di mana, level pedas, alasan kapok…", { required: true }),
      ],
    },
    {
      checklistIndex: 3,
      fields: [
        gf("hasil_tester", "Hasil tester & sinyal beli", "textarea", "mis. Anak kos Melati: renyah pas, tanya harga untuk pesan tiap malam…", { required: true }),
      ],
    },
  ],
  1: [
    {
      checklistIndex: 0,
      fields: [
        gf("menu_standar_harga", "Nasi Ayam Geprek Standar — harga", "number", "17000", { unit: "Rp/porsi", required: true }),
        gf("menu_crispy_harga", "Nasi Ayam Crispy — harga", "number", "16000", { unit: "Rp/porsi", required: true }),
        gf("menu_tanpa_nasi_harga", "Ayam Geprek Tanpa Nasi — harga", "number", "12000", { unit: "Rp/potong", required: true }),
        gf("menu_hemat_harga", "Paket Hemat Sayap — harga", "number", "13000", { unit: "Rp/porsi" }),
      ],
    },
    {
      checklistIndex: 1,
      fields: [
        gf("level_pedas", "Level pedas: jumlah cabai per level", "textarea", "mis. L0 tanpa cabai, L1 3, L2 5, L3 8, L5 15 cabai rawit", { required: true }),
        gf("biaya_level_tinggi", "Tambah biaya level tertinggi (bila ada)", "number", "2000", { unit: "Rp/porsi" }),
      ],
    },
    {
      checklistIndex: 2,
      fields: [
        gf("addon", "Add-on + harga", "textarea", "mis. Tambah nasi Rp4rb, telur Rp4rb, es teh Rp3rb, sambal ekstra Rp2rb", { required: true }),
      ],
    },
    {
      checklistIndex: 3,
      fields: [
        gf("komisi_online", "Komisi platform online yang akan dipakai", "number", "20", { unit: "%", required: true }),
        gf("harga_online", "Harga porsi standar di aplikasi online", "number", "21500", { unit: "Rp/porsi", required: true }),
      ],
    },
  ],
  2: [
    {
      checklistIndex: 0,
      fields: [
        gf("modal_alat", "Modal alat wajib", "number", "2800000", { unit: "Rp", required: true }),
        gf("modal_stok_awal", "Stok awal bahan & kemasan", "number", "800000", { unit: "Rp", required: true }),
        gf("dana_cadangan", "Dana cadangan operasional", "number", "700000", { unit: "Rp", required: true }),
        gf("alat_menyusul", "Alat menyusul (dari keuntungan)", "text", "mis. Freezer box kecil, booth lipat"),
      ],
    },
    {
      checklistIndex: 1,
      fields: [
        gf("uji_batch_potong", "Uji 1 batch — jumlah potong", "number", "20", { unit: "potong", required: true }),
        gf("uji_batch_menit", "Uji 1 batch — waktu goreng sampai siap", "number", "25", { unit: "menit", required: true }),
        gf("kapasitas_jam_ramai", "Kapasitas jujur per jam ramai", "number", "40", { unit: "porsi/jam", required: true }),
      ],
    },
    {
      checklistIndex: 2,
      hint: "HPP Geprek Standar dari belanja nyatamu, menggantikan angka contoh materi.",
      fields: [
        gf("hpp_bahan", "Bahan per porsi (ayam, tepung, minyak, beras, sambal)", "number", "9000", { unit: "Rp/porsi", required: true }),
        gf("hpp_kemasan", "Kemasan per porsi", "number", "1300", { unit: "Rp/porsi", required: true }),
        gf("hpp_lain", "Lain-lain per porsi (gas, listrik, helper)", "number", "900", { unit: "Rp/porsi", required: true }),
      ],
    },
    {
      checklistIndex: 3,
      fields: [
        gf("biaya_tetap_bulan", "Biaya tetap per bulan", "number", "900000", { unit: "Rp/bln", required: true }),
        gf("target_penghasilan", "Target penghasilan pemilik", "number", "3500000", { unit: "Rp/bln", required: true }),
        gf("hari_jualan", "Hari jualan per bulan", "number", "26", { unit: "hari", required: true }),
      ],
    },
  ],
  3: [
    {
      checklistIndex: 0,
      fields: [
        gf("potongan_andalan", "Potongan andalan + berat target per potong", "text", "mis. Paha bawah ±120 gram, 1 ekor potong 10", { required: true }),
      ],
    },
    {
      checklistIndex: 1,
      fields: [
        gf("supplier_ayam", "Supplier ayam utama + cadangan + harga per kg", "textarea", "mis. Pasar pagi lapak Pak Dedi Rp38rb/kg; cadangan grosir beku Rp36rb/kg (cek 12 Des)", { required: true }),
      ],
    },
    {
      checklistIndex: 2,
      fields: [
        gf("resep_marinasi", "Resep marinasi & tepung per kilo ayam", "textarea", "Bumbu marinasi per kg…, campuran tepung per kg…", { required: true }),
      ],
    },
    {
      checklistIndex: 3,
      fields: [
        gf("harga_bahan_terakhir", "Harga terakhir: ayam/kg, minyak/liter, cabai/kg", "textarea", "mis. Ayam Rp38rb/kg, minyak Rp19rb/L, cabai rawit Rp60rb/kg — 12 Des", { required: true }),
      ],
    },
  ],
  4: [
    {
      checklistIndex: 0,
      fields: [
        gf("batch_gelombang", "Ukuran batch per gelombang makan", "textarea", "mis. Siang batch 20 potong jam 11.00, lanjut per pesanan; malam batch 15 jam 17.30", { required: true }),
      ],
    },
    {
      checklistIndex: 1,
      fields: [
        gf("urutan_geprek", "Urutan geprek sambal per level", "textarea", "Cabai+bawang+garam diulek, siram minyak panas bersih, ayam digeprek di atasnya…", { required: true }),
      ],
    },
    {
      checklistIndex: 2,
      fields: [
        gf("patokan_matang", "Patokan matang & cara meniriskan", "textarea", "mis. Daging tidak merah muda, cairan bening; tiriskan tegak, tidak ditumpuk tertutup", { required: true }),
      ],
    },
    {
      checklistIndex: 3,
      fields: [
        gf("catatan_sisa", "Catatan ayam sisa harian", "textarea", "Tanggal — sisa potong — penyebab (hujan, batch kebesaran…)", { required: true }),
      ],
    },
  ],
  5: [
    {
      checklistIndex: 0,
      fields: [
        gf("simpan_ayam", "Cara simpan ayam mentah di kulkas/freezer", "textarea", "mis. Wadah tertutup rak bawah kulkas 0–4°C, terpisah dari lalapan", { required: true }),
      ],
    },
    {
      checklistIndex: 1,
      fields: [
        gf("aturan_minyak", "Aturan ganti minyakmu", "textarea", "mis. Saring tiap batch; ganti maks 2–3x goreng atau bila gelap/tengik/berbusa", { required: true }),
        gf("jelantah", "Jelantah diserahkan ke mana", "text", "mis. Jeriken tertutup ke bank sampah RT"),
      ],
    },
    {
      checklistIndex: 2,
      fields: [
        gf("stok_minimum", "Stok minimum ayam, cabai, kemasan", "textarea", "mis. Ayam 5 kg, cabai 1 kg, box 100 pcs", { required: true }),
      ],
    },
    {
      checklistIndex: 3,
      fields: [
        gf("waste_harian", "Waste harian yang dicatat", "textarea", "Sisa ayam, sambal terbuang, minyak diganti — cara mencatatnya…", { required: true }),
      ],
    },
  ],
  6: [
    {
      checklistIndex: 0,
      fields: [
        gf("katalog_wa", "Katalog WhatsApp", "textarea", "Foto menu, harga, level pedas, jam buka, radius antar — sudah siap / yang kurang…", { required: true }),
      ],
    },
    {
      checklistIndex: 1,
      fields: [
        gf("kontak_pertama", "20 kontak pertama yang ditawari", "textarea", "Satu baris satu kontak + tanggal ditawari", { required: true }),
      ],
    },
    {
      checklistIndex: 2,
      fields: [
        gf("jalur_online", "Keputusan jalur online + syaratnya", "textarea", "Platform, komisi, syarat daftar, harga online…", { required: true }),
      ],
    },
    {
      checklistIndex: 3,
      fields: [
        gf("titipan", "Uji titip paket: tempat, jumlah, hasil", "textarea", "mis. Kantin SDN 01, titip 15 paket, habis 12 — naikkan/turunkan…", { required: true }),
      ],
    },
  ],
  7: [
    {
      checklistIndex: 0,
      fields: [
        gf("rekening_usaha", "Dompet/rekening usaha", "text", "mis. E-wallet khusus usaha, terpisah dari dapur", { required: true }),
        gf("gaji_pemilik", "Gaji pemilik terjadwal", "number", "875000", { unit: "Rp/minggu" }),
      ],
    },
    {
      checklistIndex: 1,
      fields: [
        gf("menu_di_kaki5", "Menu, harga & modal per porsi di kaki5", "textarea", "Menu yang sudah terisi + modal per porsinya", { required: true }),
      ],
    },
    {
      checklistIndex: 2,
      fields: [
        gf("status_izin", "Status NIB & syarat higiene/lokasi", "textarea", "NIB sudah/belum; ketentuan dinkes setempat yang sudah ditanyakan…", { required: true }),
      ],
    },
    {
      checklistIndex: 3,
      fields: [
        gf("kpi_mingguan", "KPI minggu ini", "textarea", "Porsi/hari per jalur, margin rata-rata, waste, komplain", { required: true }),
        gf("pembagian_peran", "Pembagian peran pemilik & helper", "textarea", "Siapa pegang kas/resep, siapa goreng, siapa geprek-packing", { required: true }),
      ],
    },
  ],
  8: [
    {
      checklistIndex: 0,
      fields: [
        gf("target_30", "Target 30 hari", "textarea", "mis. Menu terkunci, katalog jadi, HPP terverifikasi", { required: true }),
        gf("target_60", "Target 60 hari", "textarea", "mis. Pembeli berulang mingguan, 1 jalur tambahan teruji", { required: true }),
        gf("target_90", "Target 90 hari", "textarea", "mis. Mendekati target porsi/hari Bab 3", { required: true }),
      ],
    },
    {
      checklistIndex: 1,
      fields: [
        gf("pencegahan_risiko", "Pencegahan risiko utamamu", "textarea", "Harga ayam/cabai naik, ayam sisa, keamanan pangan — pencegahanmu…", { required: true }),
      ],
    },
    {
      checklistIndex: 2,
      fields: [
        gf("batas_modal_uji", "Batas modal uji sebelum evaluasi", "number", "4500000", { unit: "Rp", required: true }),
      ],
    },
    {
      checklistIndex: 3,
      fields: [
        gf("tanggal_evaluasi", "Tanggal evaluasi hari ke-90", "text", "mis. 12 Maret 2027", { required: true }),
      ],
    },
  ],
};

/* Set dokumen SOP khas Ayam Geprek Rumahan: 11 dokumen termasuk
   3 dokumen SDM (uraian tugas, jadwal-upah, pelatihan-penilaian-
   serah-terima). Setiap id dirujuk minimal satu bab di atas. */
export const AYAM_GEPREK_TEMPLATES: TemplateDocument[] = [
  {
    id: "sop-marinasi-ayam-geprek",
    category: "SOP produksi",
    title: "SOP Marinasi & Penepungan Ayam Crispy",
    purpose:
      "Memastikan ayam termarinasi merata dengan takaran yang sama setiap hari dan penepungan menghasilkan lapisan renyah yang konsisten.",
    useWhen: "Dipakai setiap menyiapkan ayam sebelum gelombang goreng, pagi dan sore.",
    sections: [
      {
        heading: "Marinasi",
        items: [
          "Ayam potong ________ kg ditimbang; potongan yang ukurannya jauh dari patokan dipisahkan untuk paket hemat.",
          "Bumbu marinasi per kilo ayam: garam ________, bawang putih ________, bumbu lain ________ — ditakar, bukan kira-kira.",
          "Lumuri merata, masukkan wadah tertutup, simpan di kulkas 0–4°C minimal ________ jam / semalam; jangan marinasi di suhu ruang.",
          "Sisa cairan marinasi yang menyentuh ayam mentah dibuang, tidak dipakai jadi saus kecuali dididihkan.",
        ],
      },
      {
        heading: "Penepungan",
        items: [
          "Campuran tepung per kilo: tepung ________, bumbu ________, disimpan kering tertutup dan diberi tanggal buka.",
          "Ayam ditiriskan dari marinasi, ditepungi sambil ditekan ringan supaya lapisan menempel dan keritingnya terbentuk.",
          "Tepung sisa penepungan yang sudah kena ayam mentah tidak dipakai ulang untuk batch berikutnya.",
          "Ayam bertepung segera digoreng; jangan dibiarkan menunggu lama sampai tepung lembap.",
        ],
      },
    ],
  },
  {
    id: "sop-goreng-sambal-ayam-geprek",
    category: "SOP produksi",
    title: "SOP Goreng Batch & Sambal Geprek Dadakan",
    purpose:
      "Mengatur penggorengan per batch mengikuti gelombang pembeli dan penggeprekan sambal per level pedas supaya ayam renyah dan sambal segar di setiap porsi.",
    useWhen: "Dipakai di setiap gelombang makan siang dan malam.",
    sections: [
      {
        heading: "Goreng per batch",
        items: [
          "Ukuran batch: ________ potong per gelombang; batch berikutnya mengikuti pesanan masuk, bukan digoreng semua di awal.",
          "Minyak panas stabil sebelum ayam masuk; wajan tidak diisi berdesakan supaya suhu tidak jatuh dan tepung tidak menyerap minyak berlebihan.",
          "Ayam matang merata: daging tidak merah muda, cairan bening (patokan suhu internal aman sekitar 74–75°C bila memakai termometer).",
          "Tiriskan tegak di peniris; ayam matang tidak ditumpuk di wadah tertutup dan yang masuk etalase duluan dijual duluan.",
          "Sisa ayam batch dicatat jumlahnya di akhir gelombang untuk mengatur batch berikutnya.",
        ],
      },
      {
        heading: "Sambal geprek per pesanan",
        items: [
          "Level pedas mengikuti jumlah cabai yang dikunci: L0 tanpa cabai, L1 ________, L2 ________, L3 ________, L5 ________ cabai rawit.",
          "Cabai, bawang putih, dan garam diulek per pesanan; siram minyak panas yang masih bersih secukupnya.",
          "Ayam digeprek di atas sambal sampai sambal menempel; tulis level pedas di kemasan pesanan rombongan.",
          "Cobek dicuci berkala, terutama sesudah level sangat pedas sebelum pesanan tidak pedas.",
        ],
      },
    ],
  },
  {
    id: "sop-keamanan-pangan-ayam-geprek",
    category: "SOP kebersihan",
    title: "SOP Keamanan Pangan Ayam & Minyak Goreng",
    purpose:
      "Menjaga ayam mentah, makanan matang, dan minyak goreng tetap aman: suhu simpan benar, tidak ada kontaminasi silang, minyak diganti pada batasnya.",
    useWhen: "Checklist harian sebelum produksi, selama jualan, dan sesudah tutup.",
    sections: [
      {
        heading: "Ayam mentah & kontaminasi silang",
        items: [
          "Ayam segar di kulkas 0–4°C wadah tertutup, terpisah di bawah makanan matang; ayam beku di freezer sekitar −18°C, dicairkan di kulkas/air dingin mengalir.",
          "Ayam mentah tidak dibiarkan di suhu ruang lebih dari 2 jam, termasuk saat marinasi dan antre penepungan.",
          "Talenan, pisau, dan wadah ayam mentah terpisah dari lalapan, nasi, dan makanan matang.",
          "Cuci tangan dengan sabun sebelum produksi dan sesudah memegang ayam mentah, uang, atau sampah.",
          "Lalapan dicuci air bersih mengalir; bahan yang ragu kualitasnya (bau, warna, lendir) tidak dipakai.",
        ],
      },
      {
        heading: "Minyak goreng & jelantah",
        items: [
          "Saring ampas tepung setiap selesai batch.",
          "Minyak pakai ulang maksimal 2–3 kali penggorengan; ganti lebih cepat bila gelap kehitaman, bau tengik, berbusa, kental, atau cepat berasap.",
          "Jangan mencampur minyak bekas dengan minyak baru untuk menyamarkan warna.",
          "Jelantah ditampung jeriken tertutup, diserahkan ke bank sampah/pengepul resmi bila ada; tidak dibuang ke saluran air/tanah.",
        ],
      },
    ],
  },
  {
    id: "kartu-stok-ayam-geprek",
    category: "Kartu stok",
    title: "Kartu Stok Ayam, Bahan & Kemasan Ayam Geprek",
    purpose:
      "Mengendalikan stok ayam segar, cabai, bahan kering, dan kemasan supaya tidak kehabisan di jam ramai dan tidak terbuang karena kedaluwarsa.",
    useWhen: "Diperbarui setiap belanja dan setiap tutup; dicek fisik seminggu sekali.",
    sections: [
      {
        heading: "Format kartu stok",
        items: [
          "Nama bahan: __________________  Satuan: ________  Stok minimum: ________",
          "Tanggal | Masuk | Keluar untuk produksi | Sisa | Harga beli terakhir | Keterangan.",
          "Satu kartu untuk satu bahan: ayam, cabai rawit, bawang putih, tepung, minyak, beras, box/kemasan.",
        ],
      },
      {
        heading: "Aturan stok",
        items: [
          "FIFO: yang masuk duluan dipakai duluan, terutama ayam dan cabai.",
          "Stok menyentuh minimum langsung masuk daftar belanja berikutnya.",
          "Harga beli ayam per kg, minyak per liter, cabai per kg dicatat tiap belanja sebagai bahan meninjau HPP.",
          "Bahan terbuang (ayam sisa, cabai busuk, kemasan rusak) dicatat jumlahnya sebagai waste.",
        ],
      },
    ],
  },
  {
    id: "daftar-belanja-ayam-geprek",
    category: "Dokumen belanja",
    title: "Daftar Belanja Bahan Ayam Geprek",
    purpose:
      "Menerjemahkan target porsi menjadi kebutuhan belanja ayam, cabai, dan bahan lain supaya belanja pas: tidak kurang di jam ramai, tidak berlebih sampai terbuang.",
    useWhen: "Diisi sebelum belanja ke pasar/supplier, berdasarkan target porsi dan sisa stok.",
    sections: [
      {
        heading: "Format daftar belanja",
        items: [
          "Target jualan: ________ porsi untuk tanggal ____________.",
          "Bahan | Kebutuhan | Stok di dapur | Harus beli | Supplier | Harga satuan | Subtotal.",
          "Ayam potong, cabai rawit, bawang putih, tepung, minyak, beras, lalapan, kemasan — masing-masing satu baris.",
          "Total belanja: Rp____________ dibandingkan jatah HPP target porsi: Rp____________.",
        ],
      },
      {
        heading: "Aturan belanja",
        items: [
          "Ayam dan cabai dibeli sedekat mungkin dengan hari jualan; bahan kering dan kemasan boleh stok lebih lama.",
          "Harga ayam/cabai yang naik di atas patokan HPP dicatat dan jadi bahan peninjauan harga menu, bukan pengecilan potongan diam-diam.",
          "Supplier cadangan ayam dihubungi bila pasar kosong atau harga melonjak tidak wajar.",
          "Nota belanja disimpan sampai rekap mingguan selesai.",
        ],
      },
    ],
  },
  {
    id: "formulir-pesanan-ayam-geprek",
    category: "Formulir",
    title: "Formulir Pesanan Ayam Geprek (WhatsApp, Online, Titip)",
    purpose:
      "Satu format catatan untuk semua jalur pesanan supaya menu, level pedas, jam antar, dan pembayaran tidak tercecer di chat.",
    useWhen: "Diisi untuk setiap pesanan masuk dan pesanan rombongan/titipan.",
    sections: [
      {
        heading: "Isian pesanan",
        items: [
          "Nama pemesan: __________________  No. WA: __________________  Jalur: WA / online / titip / ambil sendiri.",
          "Menu & jumlah: ________________________________  Level pedas per porsi: __________________",
          "Add-on: __________________  Total: Rp____________  Ongkir: Rp____________",
          "Jam antar/ambil: ____________  Alamat + patokan: ______________________________________",
          "Pembayaran: tunai / transfer / QRIS / aplikasi / tempo titipan — status: lunas / DP Rp________ / belum.",
          "Catatan khusus (tanpa lalapan, nasi sedikit/banyak, alergi): ______________________________",
        ],
      },
      {
        heading: "Cek sebelum produksi",
        items: [
          "Level pedas tiap porsi jelas dan tertulis; pesanan rombongan diberi tanda di kemasan.",
          "Stok ayam batch cukup untuk pesanan ini tanpa mengorbankan gelombang berikutnya.",
          "Pesanan rombongan besar sudah DP/pembayaran di muka sesuai aturan.",
          "Jam antar masuk akal terhadap antrean dapur saat ini.",
        ],
      },
    ],
  },
  {
    id: "script-wa-ayam-geprek",
    category: "Script WhatsApp",
    title: "Script WhatsApp Penawaran, Konfirmasi & Follow-up Ayam Geprek",
    purpose:
      "Contoh pesan siap sesuaikan untuk menawarkan ke warga/kos/kantor sekitar, mengonfirmasi pesanan, dan menindaklanjuti pembeli.",
    useWhen: "Dipakai saat penawaran pertama, konfirmasi pesanan, dan follow-up sesudah tester/pembelian.",
    sections: [
      {
        heading: "Penawaran pertama",
        items: [
          "Halo Kak, saya dari {{nama_usaha}} di {{alamat}}. Kami jual nasi ayam geprek sambal bawang digeprek dadakan, level pedas 0–5, mulai Rp________ per porsi. Buka jam {{jam_operasional}}, bisa antar radius ________ km. Boleh saya kirimkan menunya?",
          "Untuk pesanan rombongan kantor/kos ada harga khusus mulai ________ porsi dan jam antar bisa dijadwalkan. Pesan lewat WA {{wa}} ya Kak.",
        ],
      },
      {
        heading: "Konfirmasi & follow-up",
        items: [
          "Konfirmasi: Siap Kak, pesanan diterima: ________ Nasi Ayam Geprek Level ________, total Rp________ termasuk ongkir. Diantar jam ________ ke ____________. Pembayaran bisa tunai/transfer/QRIS. Terima kasih Kak — {{nama_usaha}}.",
          "Info batch baru: Halo Kak, batch ayam baru matang jam ________ ini. Yang mau pesan untuk makan siang/malam bisa balas pesan ini, level pedasnya sekalian ya Kak.",
          "Follow-up: Terima kasih sudah pesan di {{nama_usaha}} Kak. Level pedas dan porsinya bagaimana? Masukan Kakak membantu kami menjaga rasa. Besok kami buka jam {{jam_operasional}} seperti biasa.",
        ],
      },
    ],
  },
  {
    id: "catatan-komplain-ayam-geprek",
    category: "Dokumen komplain",
    title: "Catatan Komplain & Pesanan Bermasalah Ayam Geprek",
    purpose:
      "Mencatat setiap komplain beserta penyebab dan penyelesaiannya supaya kesalahan yang sama — terutama salah level pedas dan lama antar — tidak terulang.",
    useWhen: "Diisi setiap ada komplain, pesanan batal, atau titipan tidak habis.",
    sections: [
      {
        heading: "Format catatan",
        items: [
          "Tanggal: ____________  Pemesan/jalur: __________________  Menu & level: __________________",
          "Masalah: salah level / kurang pedas / ayam kecil / tidak renyah / lama antar / batal / lainnya: ____________",
          "Penyebab menurut dapur: ______________________________________________________",
          "Penyelesaian ke pembeli: ganti / potongan harga / refund / permintaan maaf: ____________",
          "Biaya penyelesaian: Rp____________.",
        ],
      },
      {
        heading: "Tindak lanjut",
        items: [
          "Komplain yang sama muncul dua kali berarti SOP-nya yang diperbaiki, bukan orangnya yang disalahkan.",
          "Pembeli yang komplainnya diselesaikan dengan baik dihubungi lagi untuk pesanan berikutnya.",
          "Rekap komplain dibaca bersama KPI mingguan: jumlah komplain per 100 porsi jadi angka kualitas dapur.",
        ],
      },
    ],
  },
  {
    id: "uraian-tugas-ayam-geprek",
    category: "Dokumen SDM",
    title: "Uraian Tugas & Pembagian Peran Ayam Geprek Rumahan",
    purpose:
      "Menuliskan siapa memegang apa di dapur geprek rumahan supaya jam ramai tidak bergantung pada ingatan dan tenaga satu orang.",
    useWhen: "Diisi saat mulai memakai helper dan ditinjau bila pembagian kerja berubah.",
    sections: [
      {
        heading: "Pembagian peran",
        items: [
          "Pemilik: kas dan pembayaran, belanja ayam/bahan, resep marinasi dan sambal, cek kualitas terakhir, hubungan pelanggan dan titipan.",
          "Helper goreng: penepungan, penggorengan per batch, penirisan, menyaring minyak, mencatat ayam sisa batch.",
          "Helper geprek & packing: menggeprek sambal per level, menyusun porsi, menulis level di kemasan, melayani ambil/antar dekat.",
          "Satu orang boleh merangkap di jam sepi; di jam ramai peran goreng dan geprek-packing tidak dirangkap orang yang sama bila pesanan menumpuk.",
        ],
      },
      {
        heading: "Aturan kerja",
        items: [
          "Jam masuk dihitung mundur dari gelombang makan: persiapan selesai sebelum pesanan pertama masuk.",
          "Cara izin dan pengganti bila berhalangan disepakati tertulis: ______________________________.",
          "Bahan, alat, dan daftar pelanggan adalah milik usaha; tidak dipakai untuk jualan pribadi.",
          "Kesalahan level, ayam sisa besar, dan komplain wajib dilaporkan hari itu juga, bukan disembunyikan.",
          "Keamanan pangan (cuci tangan, pisah mentah–matang, aturan minyak) berlaku untuk semua peran tanpa kecuali.",
        ],
      },
    ],
  },
  {
    id: "jadwal-upah-ayam-geprek",
    category: "Dokumen SDM",
    title: "Jadwal Kerja, Upah & Bonus Ayam Geprek Rumahan",
    purpose:
      "Menetapkan jadwal gelombang kerja dan upah helper secara tertulis, dan memastikan upahnya masuk hitungan HPP per porsi.",
    useWhen: "Diisi sebelum helper mulai bekerja dan dibaca ulang tiap perubahan jadwal/upah.",
    sections: [
      {
        heading: "Jadwal & upah",
        items: [
          "Jadwal kerja: gelombang siang ____________, gelombang malam ____________, hari libur ____________.",
          "Skema upah helper: per jam ramai / per hari / per batch — sebesar Rp____________, dibayar setiap ____________.",
          "Upah helper per porsi (upah periode ÷ porsi terjual periode itu) dicatat dan masuk komponen lain-lain HPP.",
          "Lembur pesanan rombongan di luar jadwal: Rp____________ per jam / per pesanan, disepakati sebelum dikerjakan.",
        ],
      },
      {
        heading: "Bonus yang bisa dicek",
        items: [
          "Bonus hanya untuk ukuran terukur: pesanan tepat waktu, tidak ada salah level pedas, waste ayam di bawah ________ potong per hari, tidak ada komplain pada gelombang yang dikerjakannya.",
          "Besaran bonus: Rp____________ per periode, dibayar bersama upah periode itu.",
          "Keterlambatan masuk dan ketidakhadiran tanpa kabar dicatat dan dibicarakan, bukan dipotong diam-diam tanpa kesepakatan.",
        ],
      },
    ],
  },
  {
    id: "pelatihan-penilaian-serah-terima-ayam-geprek",
    category: "Dokumen SDM",
    title: "Checklist Pelatihan, Penilaian & Serah Terima Ayam Geprek Rumahan",
    purpose:
      "Melatih helper dari SOP tertulis, menilai kerjanya dengan ukuran sederhana, dan memastikan ilmu dapur tidak ikut hilang bila helper berhenti.",
    useWhen: "Dipakai saat helper baru masuk, penilaian berkala, dan saat helper berhenti.",
    sections: [
      {
        heading: "Pelatihan helper baru",
        items: [
          "Keamanan pangan: cuci tangan, pisah ayam mentah–matang, suhu simpan, aturan ganti minyak.",
          "Marinasi dan penepungan mengikuti takaran tertulis per kilo ayam.",
          "Menggoreng per batch: suhu minyak, patokan matang, penirisan, mencatat sisa.",
          "Sambal per level pedas dan urutan geprek; selama pelatihan hasil kerjanya dicek sebelum sampai ke pembeli.",
          "Packing, menulis level di kemasan, dan sikap melayani pembeli/antar.",
        ],
      },
      {
        heading: "Penilaian & serah terima",
        items: [
          "Penilaian per periode: porsi dilayani per jam ramai, kesalahan level/komplain per 100 porsi, waste ayam, kebersihan dapur, ketepatan jam masuk — dibicarakan langsung dengan helper.",
          "Serah terima bila berhenti: resep marinasi/sambal dan level pedas dikembalikan, stok ayam/bahan dihitung bersama, pesanan dan titipan berjalan diserahkan tertulis.",
          "Daftar pelanggan dan akun WhatsApp usaha tetap milik usaha.",
          "Upah dan bonus terakhir dihitung, dibayar, dan dicatat tanda terimanya: tanggal ____________, jumlah Rp____________.",
        ],
      },
    ],
  },
];
