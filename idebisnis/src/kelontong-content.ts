/* DRAF LENGKAP Toko Kelontong Modern — siap builder (2026-12-12).
   Belum terpasang ke preview/App/repo. Harga/paket tidak diubah.
   Saat builder memasang sebagai src/kelontong-content.ts, ubah import
   di bawah menjadi "./snack-box-content".

   Title/subtitle/summary persis outline blueprint-chapters.ts.
   Checklist: item existing dipertahankan urutannya, item baru HANYA
   ditambah di akhir bab (kunci progress lama tidak bergeser).
   Counts baru [5,5,5,4,5,5,4,4,4] = 41 (existing 29).
   Server CHECKLIST_COUNTS wajib disinkronkan builder.

   ANGKA — SATU SUMBER CONTOH, DUA LABEL BEP:
   Kartu katalog: modal Rp10–30 jt, margin 10–25%, BEP kartu
   ±Rp800 rb omzet/hari, balik modal 10–18 bulan, persiapan 2–4 minggu.
   Preset Kalkulator Untung: modal contoh Rp20 jt; per transaksi
   contoh harga Rp20.000, kulakan Rp17.000 + kemasan Rp200 +
   lain-lain Rp300 = Rp17.500; sisa kotor Rp2.500 (margin 12,5%,
   di dalam rentang kartu); target 60 transaksi/hari; biaya tetap
   contoh Rp2 jt/bulan.
   Turunan (30 hari jualan, semua label contoh):
   - BEP biaya tetap saja: Rp2 jt ÷ 30 ÷ Rp2.500 = ±27 transaksi
     = ±Rp540 rb omzet/hari. Belum ada penghasilan pemilik.
   - BEP + penghasilan pemilik contoh Rp3 jt: (Rp2 jt+Rp3 jt) ÷ 30
     ÷ Rp2.500 = ±67 transaksi = ±Rp1,34 jt omzet/hari.
   - Angka kartu ±Rp800 rb = 40 transaksi: sisa kotor ±Rp100 rb/hari
     = Rp3 jt/bulan, dikurangi biaya tetap contoh Rp2 jt menyisakan
     ±Rp1 jt/bulan SEBELUM penghasilan pemilik, susut/kedaluwarsa,
     piutang macet, dan pajak. Jadi angka kartu berada di antara
     dua BEP di atas — materi menyebutnya apa adanya, tidak
     memaksakan cocok dengan salah satunya.
   - Target preset 60 transaksi = Rp1,2 jt omzet/hari, sisa kotor
     Rp4,5 jt/bulan, laba sebelum penghasilan pemilik ±Rp2,5 jt/
     bulan. Kalkulator membagi modal Rp20 jt dengan laba itu =
     ±8 bulan; kartu 10–18 bulan dijelaskan skenario naik bertahap
     + penghasilan pemilik diambil di Bab 3 dan Bab 9.
   - Margin per kategori di Bab 3 adalah contoh campuran yang
     rata-rata tertimbangnya tepat 12,5% (sama dengan preset),
     bukan data pasar. Polanya (sembako/rokok/gas tipis, minuman/
     jajanan lebih tebal) didukung register klaim dua sumber.
   Pembaca diarahkan mengganti semua angka contoh dengan harga
   kulakan, sewa, dan upah di daerahnya. */

import type { FullChapter } from "./snack-box-content";

export const KELONTONG_CHAPTERS: FullChapter[] = [
  {
    title: "Pasar Sekitar & Kebutuhan Harian",
    subtitle: "Warga sekitar, jam belanja, dan celah dari minimarket",
    summary:
      "Toko kelontong menjual kedekatan: kebutuhan harian yang dicari warga tanpa mau jauh-jauh ke minimarket. Bab ini memetakan warga dan jam belanja di sekitar lokasi, barang yang paling sering dicari, serta celah layanan seperti antar sekitar, gas, dan galon.",
    sections: [
      {
        heading: "Yang kamu jual itu kedekatan, bukan sekadar barang",
        paragraphs: [
          "Barang di tokomu sama dengan barang di minimarket. Yang beda: jarak, jam buka, kenal orangnya, bisa antar, dan bisa dicatat dulu untuk tetangga yang kamu kenal. Dua jaringan minimarket terbesar saja punya gabungan sekitar 43 ribu gerai di Indonesia (data 2024), jadi melawan mereka di harga dan kelengkapan rak biasanya kalah. Menangmu di kebutuhan mendadak warga sekitar.",
        ],
        bullets: [
          "Kebutuhan mendadak: gas habis malam hari, telur kurang saat masak, sabun habis pagi hari.",
          "Belanja kecil tapi sering: warga lebih suka jalan kaki 3 menit daripada naik motor untuk barang Rp20 ribu.",
          "Layanan yang minimarket tidak beri: antar ke rumah sekitar, titipan, dan catatan piutang terbatas untuk tetangga dikenal (aturannya di Bab 6).",
        ],
      },
      {
        heading: "Petakan siapa yang tinggal dan lewat di sekitarmu",
        bullets: [
          "Rumah tangga: kebutuhan dapur dan mandi harian, belanja pagi dan sore.",
          "Kos dan kontrakan: mie, telur, kopi sachet, sabun sachet, galon — belanja malam lebih sering.",
          "Usaha kecil sekitar (warung makan, laundry, bengkel): belanja bahan dalam jumlah lebih besar dan berulang.",
          "Jalur lewat: jalan ke sekolah, masjid, pasar, atau halte membuat orang mampir sekalian.",
          "Catat perkiraan jumlah rumah/kos dalam radius jalan kaki ±500 meter. Angka ini perkiraanmu sendiri untuk menakar ukuran toko, bukan janji jumlah pembeli.",
        ],
      },
      {
        heading: "Catat jam belanja dan barang yang dicari mendadak",
        paragraphs: [
          "Selama beberapa hari, amati warung/toko yang sudah ada dan tanya warga langsung: barang apa yang paling sering dicari saat mendadak, dan jam berapa mereka belanja. Jawaban warga lebih berguna daripada menebak isi rak dari daftar barang umum.",
        ],
        bullets: [
          "Pagi: bahan sarapan dan bekal — telur, roti, susu, kopi.",
          "Siang–sore: bahan masak dan kebutuhan rumah yang habis.",
          "Malam: gas, galon, mie, jajanan, rokok, obat warung sederhana.",
          "Tulis 20 barang yang paling sering disebut warga. Daftar ini jadi calon barang andalan di Bab 2.",
        ],
      },
      {
        heading: "Daftar pesaing apa adanya, termasuk minimarket",
        bullets: [
          "Untuk tiap pesaing catat: jarak dari lokasimu, jam buka, barang andalannya, dan keluhan warga tentang mereka (antre, jauh, tidak bisa antar, harga barang tertentu mahal).",
          "Cek harga 10 barang yang harganya dihafal warga (beras, minyak, gula, telur, mie, gas, galon) di pesaing terdekat. Harga ini patokan daerahmu.",
          "Jangan menyimpulkan lokasi bagus hanya karena ramai. Ramai lewat belum tentu berhenti belanja; yang menentukan adalah warga yang tinggal dan kebutuhan berulangnya.",
        ],
        note: "Tanda lanjut yang sehat: ada kebutuhan mendadak yang jelas dan belum terlayani dekat situ — misalnya tidak ada yang antar gas/galon malam hari. Kalau semua sudah terlayani rapat, pertimbangkan lokasi lain sebelum modal keluar.",
      },
      {
        heading: "Tentukan celah layananmu sejak awal",
        bullets: [
          "Antar sekitar dengan minimal belanja tertentu (diatur di Bab 7).",
          "Gas dan galon sebagai penarik pembeli, walau sisa per tabung/galonnya tipis.",
          "Jam buka mengikuti jam belanja warga hasil pengamatanmu, bukan meniru jam minimarket.",
          "Order lewat WhatsApp untuk warga sekitar, memakai dokumen Script WhatsApp Promo, Antar Sekitar & Piutang yang dirujuk bab ini.",
        ],
      },
    ],
    documents: ["script-wa-kelontong"],
    checklist: [
      "Petakan rumah, kos, dan usaha kecil di sekitar lokasi toko",
      "Daftar pesaing warung dan minimarket beserta jam bukanya",
      "Tanya warga barang apa yang paling sering mereka cari mendadak",
      "Catat jam ramai belanja warga pagi, sore, dan malam",
      "Tulis celah layanan yang akan kamu ambil (antar, gas/galon, jam buka)",
    ],
  },
  {
    title: "Susunan Barang & Rak",
    subtitle: "Kategori cepat berputar, barang pancingan, dan layout toko",
    summary:
      "Rak yang penuh belum tentu menghasilkan: yang penting barang cepat berputar mudah ditemukan dan barang lambat tidak mengunci modal. Bab ini menyusun kategori awal, barang pancingan yang menarik orang masuk, dan layout rak serta etalase untuk toko kecil.",
    sections: [
      {
        heading: "Mulai dari kategori, bukan dari daftar barang panjang",
        paragraphs: [
          "Modal toko habis di stok. Kalau semua barang dibeli sedikit-sedikit, rak terlihat penuh tapi barang andalan cepat habis dan barang lambat menumpuk. Susun dulu kategorinya, lalu isi tiap kategori dengan barang andalan hasil survei Bab 1.",
        ],
        bullets: [
          "Sembako pokok: beras, minyak, gula, telur, tepung.",
          "Dapur cepat: mie instan, kecap, saus, bumbu sachet, kopi dan teh sachet.",
          "Minuman: air mineral, teh kemasan, minuman dingin di kulkas, susu.",
          "Jajanan: keripik, biskuit, permen, jajanan anak.",
          "Rumah tangga: sabun, sampo sachet, deterjen, pasta gigi, tisu.",
          "Penarik pembeli: gas, galon, dan rokok bila kamu menjualnya — omzetnya besar, sisa per barangnya tipis (Bab 3).",
        ],
      },
      {
        heading: "Barang pancingan dan barang penyumbang sisa itu beda",
        bullets: [
          "Barang pancingan (beras, minyak, gula, telur, gas): harganya dihafal warga dan menarik orang masuk. Sisanya tipis, jadi stoknya harus selalu ada tapi harganya jangan sampai terlihat mahal.",
          "Barang penyumbang sisa (minuman dingin, jajanan, bumbu sachet, sabun): sisanya lebih tebal dan biasanya ikut terbeli bersama barang pancingan.",
          "Tandai di daftar barangmu mana yang pancingan dan mana yang penyumbang sisa. Keputusan harga dan kulakan dua kelompok ini beda (Bab 3 dan Bab 4).",
        ],
      },
      {
        heading: "Layout rak untuk toko kecil",
        bullets: [
          "Barang harian di jalur yang mudah dijangkau dan terlihat dari pintu; barang berat (beras, minyak jeriken, galon) di bawah atau dekat pintu supaya tidak menghalangi jalan.",
          "Kelompokkan per kebutuhan, bukan per merek: semua sabun berdekatan, semua bumbu berdekatan. Pembeli menemukan barang tanpa bertanya.",
          "Etalase/kasir untuk barang kecil bernilai dan rokok; kulkas minuman dekat kasir supaya minuman dingin terlihat saat membayar.",
          "Sisakan ruang gerak dan ruang barang masuk. Toko yang sesak membuat stok lama tertimbun dan kedaluwarsa tidak ketahuan.",
        ],
      },
      {
        heading: "Label harga dan wajah rak",
        paragraphs: [
          "Harga yang terbaca membuat pembeli berani mengambil barang dan petugas tidak salah menyebut harga. Aturan lengkapnya ada di dokumen Standar Display, Label Harga & FIFO Rak yang dirujuk bab ini.",
        ],
        bullets: [
          "Setiap barang punya label harga yang sama dengan harga di kasir/aplikasi Retail. Label lama dicabut hari itu juga saat harga berubah.",
          "Wajah kemasan menghadap depan; kemasan rusak tidak dipajang sebagai barang utama.",
          "Rak kosong sebagian lebih jujur daripada rak penuh barang lambat. Kekosongan barang andalan yang tercatat adalah data untuk kulakan berikutnya.",
        ],
      },
      {
        heading: "Jangan penuhi rak di hari pertama",
        bullets: [
          "Isi awal cukup untuk barang andalan tiap kategori. Kategori baru ditambah dari data penjualan (Bab 8 dan Bab 9), bukan karena supplier menawarkan.",
          "Barang titipan tetangga boleh diterima bila aturannya jelas: harga, bagi hasil, dan siapa menanggung barang rusak/kedaluwarsa — tulis sebelum barang masuk rak.",
          "Catat barang yang ditanyakan pembeli tapi belum kamu jual. Itu daftar calon kategori berikutnya yang berbasis permintaan nyata.",
        ],
      },
    ],
    documents: ["standar-display-label-harga"],
    checklist: [
      "Tentukan kategori awal dan barang andalan tiap kategori",
      "Susun layout rak: barang harian di jalur yang mudah dijangkau",
      "Tandai barang pancingan dan barang margin tinggi",
      "Pasang label harga semua barang andalan, sama dengan harga kasir",
      "Catat barang yang ditanyakan pembeli tapi belum dijual",
    ],
  },
  {
    title: "Modal Stok & Harga Jual",
    subtitle: "Belanja stok bertahap dan margin berbeda per kategori",
    summary:
      "Modal toko kelontong habis di stok, jadi belanja awal harus bertahap mengikuti perputaran, bukan memenuhi rak. Bab ini membagi modal per kategori, menetapkan margin berbeda untuk sembako dan barang lain, serta harga yang tetap bersaing tanpa perang harga.",
    sections: [
      {
        heading: "Contoh membagi modal Rp20 juta",
        paragraphs: [
          "Kartu blueprint ini menyebut modal Rp10–30 juta. Contoh di bawah memakai modal preset Kalkulator Untung Rp20 juta sebagai alokasi anggaran — ini bukan daftar harga pasar. Cek harga rak, kulkas, dan stok di daerahmu, lalu sesuaikan:",
        ],
        bullets: [
          "Stok awal barang andalan — contoh Rp12 juta. Ini porsi terbesar, dan dibelanja bertahap (lihat section berikutnya).",
          "Rak gondola/etalase — contoh Rp2,5 juta. Bekas yang kokoh boleh dipertimbangkan.",
          "Kulkas minuman — contoh Rp2 juta. Minuman dingin penyumbang sisa, tapi kulkas juga makan listrik tiap hari.",
          "Timbangan, kasir/printer struk sederhana — contoh Rp1 juta.",
          "Deposit tabung gas dan galon — contoh Rp500 ribu, bila kamu menjualnya.",
          "Papan nama, perizinan awal, dan perlengkapan kecil — contoh Rp500 ribu.",
          "Cadangan kas untuk kulakan kedua dan biaya tak terduga — contoh Rp1,5 juta. Cadangan ini yang menyelamatkanmu saat penjualan minggu pertama belum menutup kulakan berikutnya.",
        ],
        note: "Di ujung bawah rentang modal (mendekati Rp10 juta), stok awal dan rak harus lebih ramping dan kulkas bisa menyusul. Di ujung atas (mendekati Rp30 juta), tambahan modal lebih sehat masuk ke stok barang andalan dan cadangan kas, bukan ke barang lambat supaya rak terlihat penuh.",
      },
      {
        heading: "Belanja stok bertahap mengikuti perputaran",
        bullets: [
          "Tahap pertama: barang andalan tiap kategori dalam jumlah yang kira-kira habis 1–2 minggu. Kamu belum tahu barang mana yang benar-benar berputar di lokasimu.",
          "Tahap kedua sesudah 2–4 minggu penjualan tercatat: tambah jumlah barang yang terbukti laris, kurangi atau berhenti kulakan barang yang lambat.",
          "Jangan mengunci modal di barang lambat demi diskon grosir. Diskon besar untuk barang yang habisnya berbulan-bulan tetap mengunci uangmu dan menambah risiko kedaluwarsa.",
          "Pisahkan uang toko dan uang pribadi sejak hari pertama. Tanpa itu, kamu tidak tahu toko untung atau modalnya yang terpakai.",
        ],
      },
      {
        heading: "Margin beda per kategori (contoh campuran)",
        paragraphs: [
          "Margin = sisa kotor dibagi harga jual. Contoh: barang kulakan Rp17.000 dijual Rp20.000, sisa Rp3.000, marginnya 15%. Di toko kelontong margin tiap kategori beda jauh. Contoh campuran di bawah rata-rata tertimbangnya 12,5% — sama dengan preset kalkulator dan di dalam rentang kartu 10–25%. Ini contoh hitungan untuk belajar cara membaca, bukan data pasar dan bukan janji margin tokomu:",
        ],
        bullets: [
          "Sembako pokok — contoh 35% dari omzet, margin contoh 7%. Tipis karena harganya dihafal warga.",
          "Mie dan bumbu — contoh 15% omzet, margin 12%.",
          "Minuman — contoh 15% omzet, margin 20%. Minuman dingin biasanya lebih tebal.",
          "Jajanan — contoh 12% omzet, margin 22%.",
          "Rumah tangga (sabun, deterjen, sampo sachet) — contoh 13% omzet, margin 15%.",
          "Rokok, gas, galon — contoh 10% omzet, margin 6,6%. Omzetnya membantu, sisanya tipis dan harga gas terikat aturan harga eceran tertinggi di daerahmu.",
          "Rata-rata tertimbang contoh: (35%×7%) + (15%×12%) + (15%×20%) + (12%×22%) + (13%×15%) + (10%×6,6%) = 12,5%. Angka 25% di kartu adalah ujung atas kategori tertentu seperti jajanan/minuman, bukan rata-rata seluruh toko.",
        ],
      },
      {
        heading: "Menetapkan harga tanpa perang harga",
        bullets: [
          "Harga barang pancingan jaga tetap wajar dibanding pesaing terdekat hasil survei Bab 1. Selisih kecil masih diterima warga karena dekat dan bisa antar; selisih besar membuat mereka pindah.",
          "Harga barang penyumbang sisa boleh lebih leluasa, selama labelnya jelas dan tidak terasa menipu dibanding warung sebelah.",
          "Setiap harga kulakan berubah, tinjau harga rak barang itu hari itu juga. Margin tipis berarti kenaikan kulakan kecil yang tidak diteruskan bisa menghapus sisa kategori itu.",
          "Promo/bundel pakai barang lambat yang masih jauh dari kedaluwarsa, bukan memotong harga barang pancingan yang memang sudah tipis.",
        ],
      },
      {
        heading: "Dua label titik impas, jangan dicampur",
        paragraphs: [
          "Contoh preset: satu transaksi rata-rata Rp20.000, kulakan dan biaya per transaksi Rp17.500, sisa kotor Rp2.500. Biaya tetap contoh Rp2 juta/bulan (sewa, listrik, upah penjaga bila ada, transport kulakan, pulsa/data). Dengan 30 hari jualan:",
        ],
        bullets: [
          "Titik impas biaya tetap saja: Rp2 juta ÷ 30 ÷ Rp2.500 = ±27 transaksi/hari = ±Rp540 ribu omzet/hari. Di angka ini biaya toko tertutup, tapi pemilik belum dapat penghasilan.",
          "Titik impas + penghasilan pemilik contoh Rp3 juta/bulan: (Rp2 juta + Rp3 juta) ÷ 30 ÷ Rp2.500 = ±67 transaksi/hari = ±Rp1,34 juta omzet/hari.",
          "Angka kartu ±Rp800 ribu omzet/hari (= 40 transaksi contoh) berada di antara keduanya: sisa kotornya ±Rp3 juta/bulan, dikurangi biaya tetap contoh menyisakan ±Rp1 juta/bulan sebelum penghasilan pemilik, susut/kedaluwarsa, piutang macet, dan pajak.",
          "Target preset kalkulator 60 transaksi/hari = Rp1,2 juta omzet/hari, laba sebelum penghasilan pemilik ±Rp2,5 juta/bulan. Kalkulator membagi modal contoh Rp20 juta dengan laba itu menjadi ±8 bulan; kartu menyebut balik modal 10–18 bulan karena penjualan naik bertahap dan penghasilan pemilik ikut diambil — skenarionya di Bab 9.",
        ],
        note: "Semua angka di atas contoh. Ganti dengan sewa, upah, dan harga kulakan daerahmu di Kalkulator Untung dan worksheet bab ini. Hasilnya berubah mengikuti angkamu; tidak ada angka di bab ini yang menjanjikan omzet atau balik modal.",
      },
    ],
    documents: ["kartu-stok-opname-kelontong", "rekap-kas-selisih-toko"],
    checklist: [
      "Bagi modal stok awal per kategori barang",
      "Tetapkan margin target per kategori dan harga barang andalan",
      "Hitung omzet harian minimum untuk menutup biaya toko",
      "Hitung dua titik impas: biaya tetap saja dan + penghasilan pemilik",
      "Pisahkan uang toko dan uang pribadi sejak hari pertama",
    ],
  },
  {
    title: "Supplier, Tempo & Kulakan",
    subtitle: "Grosir, distributor, jadwal kulakan, dan cek harga berkala",
    summary:
      "Selisih harga kulakan menentukan untung toko yang marginnya tipis. Bab ini membandingkan grosir dan distributor, mengatur jadwal kulakan supaya ongkos transport tidak memakan selisih, memanfaatkan tempo pembayaran dengan hati-hati, dan mengecek harga secara berkala.",
    sections: [
      {
        heading: "Bandingkan harga barang andalan di 2–3 tempat kulakan",
        paragraphs: [
          "Margin toko ini tipis, jadi selisih harga kulakan yang terlihat kecil per barang menjadi besar setelah dikalikan ratusan barang. Bandingkan barang andalan yang sama persis — merek, ukuran, isi per karton — di grosir pasar, distributor, dan agen. Catat juga ongkos transport dan minimal belanjanya, karena harga murah yang ongkos ambilnya mahal bisa jadi lebih mahal.",
        ],
        bullets: [
          "Catat per barang: harga per satuan terkecil, harga per karton, minimal order, ongkos antar/ambil, dan syarat retur barang rusak/kedaluwarsa.",
          "Supplier termurah untuk satu kategori belum tentu termurah untuk kategori lain. Wajar punya 2–4 supplier tetap per kelompok barang.",
          "Harga kulakan berubah. Cek ulang harga barang andalan berkala, misalnya tiap bulan, dan catat tanggal ceknya.",
        ],
      },
      {
        heading: "Jadwal kulakan mengikuti stok minimum, bukan perasaan",
        bullets: [
          "Buat daftar belanja tetap per supplier dari barang andalan, lalu sesuaikan jumlahnya dari sisa stok dan penjualan minggu lalu (Bab 5 dan Bab 8).",
          "Kulakan terlalu sering memakan ongkos dan waktu; kulakan terlalu jarang membuat rak andalan kosong di jam ramai. Jadwal tetap, misalnya 2 kali seminggu per supplier utama, lebih mudah dijaga — sesuaikan dengan jarak dan kecepatan habis barangmu.",
          "Barang yang habisnya cepat dan marginnya tipis (telur, gas, galon) jadwalnya bisa beda dari barang kartonan yang tahan lama.",
        ],
      },
      {
        heading: "Tempo dari supplier: bantuan yang harus dibatasi",
        bullets: [
          "Tempo membantu modal berputar, tapi utang supplier yang menumpuk membuatmu kulakan barang yang belum tentu laku demi mengejar jatuh tempo.",
          "Tetapkan batas utang supplier yang aman untuk tokomu dan tulis jatuh temponya per nota. Batas ini keputusanmu berdasarkan kas toko, bukan tawaran supplier.",
          "Bayar tempo tepat waktu untuk menjaga kepercayaan; supplier yang percaya memberi harga dan prioritas stok yang lebih baik saat barang langka.",
          "Jangan memakai tempo untuk barang lambat atau barang baru yang belum terbukti laku.",
        ],
      },
      {
        heading: "Retur dan barang bermasalah disepakati di depan",
        paragraphs: [
          "Sebelum kulakan pertama, tanyakan aturan retur tiap supplier: barang rusak, bocor, salah kirim, dan mendekati kedaluwarsa bisa ditukar atau tidak, batas waktunya berapa lama, dan buktinya apa. Kesepakatan ini yang dipakai dokumen Formulir Retur Supplier & Barang Rusak/Kedaluwarsa yang dirujuk bab ini.",
        ],
        bullets: [
          "Supplier yang tidak menerima retur kedaluwarsa berarti risiko barang lambat sepenuhnya di kamu — kulakan barangnya lebih sedikit.",
          "Simpan nota kulakan per supplier. Tanpa nota, retur dan cek selisih harga sulit ditagihkan.",
          "Barang titipan dan barang promo supplier tetap dicatat masuk stok seperti barang kulakan biasa.",
        ],
      },
    ],
    documents: ["sop-terima-barang-supplier", "formulir-retur-supplier"],
    checklist: [
      "Bandingkan harga barang andalan di 2–3 grosir/distributor",
      "Buat jadwal kulakan dan daftar belanja tetap per supplier",
      "Catat syarat tempo dan batas utang supplier yang aman",
      "Tulis aturan retur barang rusak/kedaluwarsa tiap supplier",
    ],
  },
  {
    title: "Penerimaan & Stok Minimum",
    subtitle: "Cek nota, FIFO barang kedaluwarsa, dan stok pengaman",
    summary:
      "Kebocoran toko sering mulai dari barang masuk yang tidak dicek dan stok kedaluwarsa yang menumpuk di belakang rak. Bab ini menyusun cara menerima barang dari supplier, rotasi first-in-first-out, dan stok minimum barang andalan supaya rak tidak kosong di jam ramai.",
    sections: [
      {
        heading: "Barang datang dicek sebelum dibayar dan masuk rak",
        paragraphs: [
          "Urutan lengkapnya ada di dokumen SOP Terima Barang dari Supplier yang dirujuk bab ini. Intinya: cocokkan nota dengan barang fisik — nama, varian/ukuran, jumlah, harga satuan — sebelum tanda tangan terima.",
        ],
        bullets: [
          "Periksa kemasan rusak, bocor, penyok berat, dan tanggal kedaluwarsa. Barang bermasalah dipisahkan dan dicatat, bukan diterima diam-diam.",
          "Timbang ulang barang curah (beras, gula) dan hitung telur per krat sesuai satuan belinya.",
          "Catat harga beli terbaru per barang. Bila harga beli berubah, harga rak ditinjau hari itu juga (Bab 3).",
          "Jangan menerima barang kedaluwarsa dekat dalam jumlah besar hanya karena murah, kecuali kamu yakin habis sebelum tanggalnya dan aturan retur supplier jelas.",
        ],
      },
      {
        heading: "FIFO: yang masuk dulu, dijual dulu",
        paragraphs: [
          "FIFO artinya stok lama di depan, stok baru di belakang. Tanpa urutan ini, stok baru menimbun stok lama sampai kedaluwarsa. Aturan raknya ada di dokumen Standar Display, Label Harga & FIFO Rak.",
        ],
        bullets: [
          "Barang baru masuk gudang/rak belakang; stok lama tetap di depan untuk dijual lebih dulu.",
          "Barang mendekati kedaluwarsa diberi tanda terlihat dan diprioritaskan dijual, misalnya dipindah ke area depan atau dibundel selama masih layak dan tanggalnya jelas.",
          "Pemeriksaan kedaluwarsa dilakukan mingguan per kelompok rak, dicatat tanggal pemeriksanya. Roti, susu, dan makanan ringan dicek lebih sering karena masa simpannya pendek.",
        ],
      },
      {
        heading: "Barang kedaluwarsa ditarik, tidak dijual",
        paragraphs: [
          "Tanggal \"baik digunakan sebelum\" adalah batas akhir mutu yang dijamin produsen bila disimpan sesuai petunjuk. BPOM menegaskan produk yang melewati tanggal kedaluwarsa tidak lagi terjamin mutu dan keamanannya dan tidak boleh dikonsumsi maupun diperjualbelikan, walau terlihat masih baik.",
        ],
        bullets: [
          "Barang lewat tanggal ditarik dari rak hari itu juga, dipisahkan di tempat khusus bertanda, tidak dicampur stok jual.",
          "Catat di Formulir Retur Supplier & Barang Rusak/Kedaluwarsa: barang, jumlah, harga beli, supplier, dan tanggal beli/no. nota.",
          "Yang bisa diretur sesuai kesepakatan Bab 4 diserahkan dengan bukti foto label; yang tidak bisa diretur dibuang aman dan dicatat sebagai kerugian (waste) supaya terlihat di laporan Bab 8.",
          "Jangan menjual barang kedaluwarsa dengan diskon atau memberikannya sebagai bonus. Kerugian satu karton lebih kecil daripada kehilangan kepercayaan tetangga dan risiko kesehatan pembeli.",
        ],
      },
      {
        heading: "Stok minimum barang andalan",
        bullets: [
          "Stok minimum = jumlah sisa yang memicu kulakan lagi. Contoh cara menentukannya: penjualan rata-rata per hari × hari sampai kulakan berikutnya, ditambah cadangan 1 hari. Barang laku 10/hari dan kulakan tiap 3 hari berarti stok minimum contoh ±40.",
          "Tetapkan stok minimum hanya untuk 20–30 barang terlaris dulu, di aplikasi Retail dan dokumen Kartu Stok & Stok Opname Barang Cepat Laku yang dirujuk bab ini. Barang lambat cukup dicek saat opname.",
          "Stok minimum terlalu tinggi mengunci modal dan menambah kedaluwarsa; terlalu rendah membuat rak kosong. Sesuaikan dari data penjualan 2–4 minggu, bukan dari tebakan awal.",
        ],
      },
      {
        heading: "Stok mati dikenali dari catatan, bukan dari ingatan",
        paragraphs: [
          "Stok mati adalah barang yang berhenti bergerak dan mengunci modal di rak. Tentukan definisi untuk tokomu sendiri dan pakai konsisten — contoh awal: barang cepat laku yang tidak terjual 30 hari, dan barang lambat yang tidak terjual 60 hari, ditandai untuk dievaluasi. Ini aturan internal contoh, bukan standar resmi; sesuaikan dengan masa simpan dan pola belanja wargamu.",
        ],
        bullets: [
          "Tindakan berurutan: pindah posisi rak dan pastikan label harga terbaca → bundel dengan barang laris → promo selama masih layak → berhenti kulakan dan habiskan sisa.",
          "Catat nilai stok mati (jumlah × harga beli) tiap opname. Nilainya yang dibandingkan dengan total nilai stok, bukan jumlah barangnya.",
          "Contoh batas evaluasi awal: nilai stok mati di atas 5% nilai total stok memicu berhenti menambah kategori baru sampai stok mati turun. Batas ini keputusan internal contoh untuk kamu uji, bukan patokan industri.",
        ],
      },
    ],
    documents: [
      "sop-terima-barang-supplier",
      "standar-display-label-harga",
      "kartu-stok-opname-kelontong",
      "formulir-retur-supplier",
    ],
    checklist: [
      "Buat langkah cek barang masuk terhadap nota supplier",
      "Susun rotasi FIFO dan jadwal cek tanggal kedaluwarsa",
      "Tetapkan stok minimum barang andalan di aplikasi Retail",
      "Siapkan tempat khusus barang kedaluwarsa yang ditarik dari rak",
      "Tulis definisi stok mati dan batas nilainya untuk tokomu",
    ],
  },
  {
    title: "Kasir, Piutang & Kebocoran",
    subtitle: "Pencatatan kas, utang tetangga, retur, dan selisih stok",
    summary:
      "Toko kelontong bocor lewat piutang yang tidak tercatat, kembalian yang keliru, dan stok yang hilang tanpa ketahuan. Bab ini mengatur kasir dan rekap kas di aplikasi Retail, batas dan catatan piutang tetangga, penanganan retur, serta stok opname berkala.",
    sections: [
      {
        heading: "Semua penjualan lewat kasir, termasuk yang dicatat dulu",
        bullets: [
          "Aktifkan aplikasi Retail dan isi stok serta harga awal barang andalan sebelum buka. Harga di aplikasi, label rak, dan yang disebut petugas harus sama.",
          "Penjualan tunai, QRIS/transfer, dan piutang semuanya dicatat sebagai penjualan. Bedanya hanya cara bayarnya. Penjualan yang tidak dicatat membuat stok dan kas sama-sama tidak bisa ditelusuri.",
          "Kembalian dihitung di depan pembeli dan disebutkan jumlahnya. Kebiasaan kecil ini mencegah sebagian besar selisih kas dan salah paham.",
          "Uang pribadi dan uang toko tidak dicampur di laci yang sama (Bab 3). Pengambilan uang oleh pemilik dicatat sebagai pengambilan, bukan dibiarkan sebagai selisih.",
        ],
      },
      {
        heading: "Piutang tetangga: boleh, dengan batas tertulis",
        paragraphs: [
          "Piutang (bon) adalah keunggulan kedekatan toko kelontong sekaligus kebocoran terbesarnya. Barang sudah keluar, uang belum masuk, dan modal kulakan berikutnya ikut tertahan. Aturan lengkapnya ada di dokumen Buku Piutang Pelanggan Toko yang dirujuk bab ini.",
        ],
        bullets: [
          "Batas per pelanggan ditulis sebelum piutang pertama. Contoh awal yang dipakai banyak panduan warung: pelanggan baru mulai kecil, misalnya Rp100–200 ribu, dan tidak ambil baru sebelum catatan lama lunas. Sesuaikan dengan modal dan kepercayaanmu.",
          "Batas total piutang juga ditetapkan. Contoh keputusan internal: total piutang berjalan tidak melebihi 10% modal stokmu — modal stok contoh Rp12 juta berarti total piutang contoh maksimal Rp1,2 juta. Lewat batas itu, piutang baru berhenti sampai ada yang lunas.",
          "Jatuh tempo disepakati saat barang diambil dan ditulis, misalnya tanggal gajian pelanggan. Kata \"nanti\" tanpa tanggal adalah sumber salah paham.",
          "Satu catatan per pelanggan: tanggal, barang, nilai, pembayaran sebagian, sisa. Pembayaran sebagian dicatat di depan pelanggan dan sisa barunya disebutkan jelas.",
          "Pengingat lewat WhatsApp yang sopan sebelum jatuh tempo, memakai dokumen Script WhatsApp Promo, Antar Sekitar & Piutang. Menagih dengan catatan rapi terasa wajar; menagih dari ingatan terasa menuduh.",
        ],
        note: "Hitungan yang perlu diingat: dengan margin contoh 12,5%, satu piutang Rp100 ribu yang tidak kembali menghapus sisa kotor dari penjualan Rp800 ribu (Rp100 ribu ÷ 12,5%). Piutang bukan masalah selama hampir semuanya kembali tepat waktu.",
      },
      {
        heading: "Retur dari pembeli",
        bullets: [
          "Barang rusak/kedaluwarsa yang terbukti dari tokomu diganti atau uangnya kembali, lalu barangnya masuk catatan retur supplier/waste (Bab 5), bukan kembali ke rak.",
          "Salah beli karena berubah pikiran: putuskan aturanmu sendiri dan sampaikan sopan, misalnya tukar barang sejenis selama kemasan utuh. Aturan yang konsisten lebih adil daripada keputusan per orang.",
          "Setiap retur dicatat di kasir supaya stok dan kas tetap cocok.",
        ],
      },
      {
        heading: "Rekap kas tiap tutup dan selisih yang ditelusuri",
        paragraphs: [
          "Dokumen Rekap Kas & Selisih Harian Toko dan SOP Buka & Tutup Toko Kelontong yang dirujuk bab ini adalah alatnya. Kas awal, penjualan tunai, QRIS/transfer, piutang baru, pembayaran piutang, pengeluaran, dan kas akhir fisik dicatat tiap tutup.",
        ],
        bullets: [
          "Selisih dicatat apa adanya, bukan ditutup dari uang pribadi diam-diam. Selisih yang ditutup tidak pernah ketahuan penyebabnya.",
          "Telusuri dari transaksi besar, kembalian, dan piutang yang lupa dicatat. Selisih berulang pada jam/petugas yang sama dibahas terbuka dengan catatan, bukan tuduhan.",
          "Tetapkan batas selisih yang wajib dilaporkan ke pemilik hari itu juga, dan tulis angkanya di dokumen rekap kas.",
        ],
      },
      {
        heading: "Stok opname berkala menutup kebocoran stok",
        bullets: [
          "Opname barang andalan berkala per kelompok rak pada jam sepi, memakai dokumen Kartu Stok & Stok Opname Barang Cepat Laku. Dua orang bila memungkinkan: satu menghitung, satu mencatat.",
          "Selisih stok dicari penyebabnya: salah catat, barang rusak, kedaluwarsa, atau hilang. Penyebabnya dicatat, bukan hanya angkanya disesuaikan.",
          "Hasil opname jadi dasar daftar kulakan berikutnya, bukan belanja dari ingatan.",
        ],
      },
    ],
    documents: [
      "sop-buka-tutup-toko",
      "buku-piutang-pelanggan",
      "rekap-kas-selisih-toko",
      "script-wa-kelontong",
      "kartu-stok-opname-kelontong",
    ],
    checklist: [
      "Aktifkan aplikasi Retail dan isi stok serta harga awal",
      "Tetapkan batas piutang per pelanggan dan cara mencatatnya",
      "Buat jadwal stok opname barang andalan",
      "Biasakan rekap kas tiap tutup toko",
      "Tetapkan batas total piutang berjalan untuk tokomu",
    ],
  },
  {
    title: "Layanan Antar & Pelanggan Tetangga",
    subtitle: "Order WhatsApp, titipan, jam buka, gas dan galon",
    summary:
      "Kedekatan adalah keunggulan toko kelontong atas minimarket: antar ke rumah sekitar, menerima titipan, dan buka di jam warga butuh. Bab ini mengatur layanan antar dan order WhatsApp tanpa mengganggu kasir, serta peran gas dan galon sebagai penarik pelanggan.",
    sections: [
      {
        heading: "Antar sekitar dengan radius dan minimal belanja yang jelas",
        bullets: [
          "Tentukan radius antar (misalnya lingkungan terdekat yang bisa ditempuh jalan kaki/motor sebentar) dan minimal belanja untuk antar gratis. Di bawah minimal itu, pembeli ambil sendiri atau membayar ongkos antar yang disebutkan di depan.",
          "Catat biaya antar yang sebenarnya: bensin, waktu petugas meninggalkan kasir, dan risiko toko kosong saat antar. Layanan antar yang tidak dihitung biayanya bisa memakan sisa kotor transaksi kecil.",
          "Jam antar dibatasi pada jam yang tidak mengganggu kasir, atau ada petugas khusus saat jam ramai. Toko kosong karena semua antar adalah kebocoran yang tidak tercatat.",
          "Pembayaran saat barang tiba (tunai/QRIS) atau transfer sebelum berangkat untuk pelanggan baru. Piutang antar mengikuti aturan piutang Bab 6, tidak ada pengecualian karena diantar.",
        ],
      },
      {
        heading: "Format order WhatsApp yang tidak bolak-balik",
        paragraphs: [
          "Dokumen Script WhatsApp Promo, Antar Sekitar & Piutang yang dirujuk bab ini berisi contoh pesannya. Format order yang rapi membuat pesanan tidak salah barang dan totalnya jelas sebelum berangkat:",
        ],
        bullets: [
          "Pembeli menulis: nama, alamat/patokan, daftar barang dan jumlah, cara bayar.",
          "Toko membalas: ketersediaan barang, total belanja, ongkos antar bila ada, perkiraan jam tiba. Barang kosong ditawarkan penggantinya, tidak diganti diam-diam.",
          "Status WA dipakai untuk info jam buka, barang yang baru ready, dan promo minggu ini — secukupnya, jangan sampai warga mematikan notifikasi tokomu.",
        ],
      },
      {
        heading: "Gas dan galon sebagai penarik, bukan penyumbang utama",
        bullets: [
          "Gas LPG 3 kg harganya terikat harga eceran tertinggi yang ditetapkan per daerah dan bisa beda antar kota/kabupaten. Cek aturan dan harga resmi di daerahmu, dan jangan memakai angka daerah lain. Bila tokomu bukan pangkalan resmi, pahami batas peran pengecer di daerahmu sebelum menjadikannya andalan.",
          "Galon isi ulang dan air mineral: sisa per galon biasanya lebih terasa daripada gas, tapi tabung/galannya memakan tempat dan deposit. Catat galon kosong yang dipinjam pelanggan seperti piutang barang.",
          "Peran gas/galon adalah membuat warga datang dan sekalian belanja barang penyumbang sisa. Nilai layanannya dari belanja ikutannya, bukan hanya sisa per tabung/galon.",
          "Stok gas/galon kosong di jam warga butuh menghapus alasan mereka datang. Jadwal pasoknya dijaga seperti barang andalan lain (Bab 5).",
        ],
      },
      {
        heading: "Jam buka dan titipan tetangga",
        paragraphs: [
          "Jam buka diputuskan dari jam belanja warga hasil pengamatan Bab 1 dan dicatat di dokumen SOP Buka & Tutup Toko Kelontong yang dirujuk bab ini. Buka lebih pagi atau tutup lebih malam hanya berguna bila ada pembeli di jam itu dan petugasnya sanggup menjaga kas-stok dengan rapi.",
        ],
        bullets: [
          "Perubahan jam buka diumumkan di pintu dan status WA sebelum berlaku.",
          "Titipan barang tetangga diterima dengan aturan tertulis Bab 2: harga, bagi hasil, masa titip, dan siapa menanggung rusak/kedaluwarsa.",
          "Pelanggan tetap dikenali kebutuhannya: barang yang selalu ia beli dijaga stoknya. Kedekatan yang tercatat rapi adalah keunggulan yang tidak bisa ditiru minimarket.",
        ],
      },
    ],
    documents: ["script-wa-kelontong", "sop-buka-tutup-toko"],
    checklist: [
      "Tentukan radius dan minimal belanja layanan antar",
      "Siapkan format order WhatsApp untuk warga sekitar",
      "Putuskan jam buka berdasarkan jam belanja warga",
      "Catat biaya antar sebenarnya dan siapa petugas antarnya",
    ],
  },
  {
    title: "Laporan Perputaran, KPI & SDM",
    subtitle: "Barang laris, stok mati, kas mingguan, dan mengelola penjaga toko",
    summary:
      "Data penjualan menunjukkan barang mana yang benar-benar berputar dan mana yang hanya memenuhi rak. Bab ini membaca laporan aplikasi Retail tiap minggu — barang terlaris, stok mati, margin per kategori, dan piutang berjalan — lalu mengubahnya jadi keputusan kulakan berikutnya. Di bab yang sama dibahas manajemen SDM toko: kapan memakai penjaga toko/kasir shift, pembagian tugas dan batas piutang yang boleh ia berikan, upah dan bonus ketepatan kas-stok, pelatihan kasir dan FIFO, sampai serah terima kas, piutang, dan stok bila penjaga berhenti. Alat kerjanya dokumen Rekap Kas & Selisih Harian Toko dan tiga dokumen SDM yang dirujuk bab ini.",
    sections: [
      {
        heading: "Review mingguan: 20 terlaris dan 20 paling lambat",
        bullets: [
          "Dari laporan aplikasi Retail, daftar 20 barang terlaris dan 20 stok paling lambat tiap minggu. Yang terlaris dijaga stok minimumnya (Bab 5); yang lambat masuk daftar evaluasi stok mati.",
          "Hitung margin per kategori dari penjualan nyata minggu itu dan bandingkan dengan contoh campuran Bab 3. Kategori yang marginnya turun biasanya karena harga kulakan naik atau campuran barangnya berubah.",
          "Baca omzet harian per hari dalam seminggu. Pola hari ramai/sepi menentukan jadwal kulakan, jam buka, dan kebutuhan penjaga shift.",
        ],
      },
      {
        heading: "Angka mingguan yang wajib terlihat",
        bullets: [
          "Piutang berjalan: totalnya, yang lewat jatuh tempo, dan siapa saja. Bandingkan dengan batas total piutang Bab 6.",
          "Nilai stok mati dan barang kedaluwarsa yang ditarik minggu itu (Bab 5). Dua angka ini adalah kebocoran yang sudah terjadi, bukan perkiraan.",
          "Selisih kas dan selisih stok opname minggu itu, beserta penyebab yang sudah ditemukan.",
          "Utang supplier yang akan jatuh tempo minggu depan, dibandingkan kas yang tersedia. Kulakan berikutnya direncanakan dari angka ini.",
        ],
      },
      {
        heading: "Manajemen SDM: penjaga toko adalah pemegang kepercayaan",
        paragraphs: [
          "Toko kelontong yang dijaga orang lain bocor bukan di rak, tapi di kas, piutang, dan stok yang tidak tercatat. Karena itu pembagian peran dan batas wewenangnya ditulis memakai dokumen Uraian Tugas & Pembagian Peran Toko Kelontong Modern:",
        ],
        bullets: [
          "Pemilik menentukan kategori dan harga, kulakan, batas piutang, dan membaca laporan perputaran mingguan.",
          "Penjaga toko/kasir shift melayani pembeli, menjalankan kasir Retail, menjaga display dan label harga, mencatat piutang sesuai batas, dan rekap kas tiap tutup shift.",
          "Helper kulakan & antar membantu menerima barang, menata rak FIFO, dan mengantar pesanan sekitar tanpa meninggalkan kasir kosong di jam ramai.",
          "Batas wewenang penjaga ditulis jelas: piutang maksimal yang boleh ia berikan, diskon yang boleh ia putuskan (bila ada), dan selisih kas yang wajib ia laporkan hari itu juga.",
        ],
      },
      {
        heading: "Shift, upah, pelatihan, penilaian & serah terima",
        bullets: [
          "Jadwal shift dan upah ditulis di dokumen Jadwal Kerja, Upah & Bonus Toko Kelontong Modern; upah adalah biaya tetap yang harus ditutup omzet harian minimum bersama sewa dan utilitas (Bab 3). Upah di worksheet bab ini harus sama dengan biaya tetap yang kamu pakai di hitungan titik impas.",
          "Bonus dari ukuran yang bisa dicek: rekap kas cocok, stok opname barang andalan sesuai catatan, piutang tercatat rapi, dan rak serta label harga terjaga.",
          "Penjaga baru dilatih memakai Checklist Pelatihan, Penilaian & Serah Terima Toko Kelontong Modern: SOP buka–tutup toko, kasir Retail, display dan FIFO, terima barang supplier, dan buku piutang.",
          "Penilaian per shift: selisih kas, kesesuaian stok opname, piutang tercatat dan tertagih, barang kedaluwarsa yang ditemukan, dan komplain pembeli.",
          "Bila penjaga berhenti, kas dan buku piutang dihitung bersama, stok barang andalan diopname, kunci toko dikembalikan, dan akses aplikasi Retail diganti kata sandinya.",
        ],
        note: "Dokumen yang dipakai di bab ini: Rekap Kas & Selisih Harian Toko, Uraian Tugas & Pembagian Peran Toko Kelontong Modern, Jadwal Kerja, Upah & Bonus Toko Kelontong Modern, dan Checklist Pelatihan, Penilaian & Serah Terima Toko Kelontong Modern.",
      },
      {
        heading: "Kapan menambah penjaga atau memperpanjang jam buka",
        bullets: [
          "Tambah penjaga bila data menunjukkan penjualan hilang karena antre/kasir kosong, atau pemilik tidak lagi sanggup menjaga jam buka yang terbukti ramai — bukan karena toko terlihat sibuk sesekali.",
          "Hitung dulu: tambahan upah adalah biaya tetap baru. Dengan margin contoh 12,5%, upah tambahan contoh Rp1,5 juta/bulan butuh tambahan omzet ±Rp12 juta/bulan (Rp1,5 juta ÷ 12,5%) hanya untuk menutup upahnya. Pakai margin dan upah angkamu sendiri.",
          "Perpanjang jam buka diuji terbatas, misalnya 2 minggu, lalu dibaca omzet dan selisih kas di jam tambahan itu sebelum dijadikan tetap.",
        ],
      },
    ],
    documents: [
      "rekap-kas-selisih-toko",
      "uraian-tugas-kelontong",
      "jadwal-upah-kelontong",
      "pelatihan-penilaian-serah-terima-kelontong",
    ],
    checklist: [
      "Review 20 barang terlaris dan 20 stok paling lambat tiap minggu",
      "Hitung margin dan piutang berjalan per minggu",
      "Tandai stok mati untuk promo, bundel, atau berhenti kulakan",
      "Susun pembagian peran, jadwal shift & upah penjaga memakai dokumen SDM bab ini",
    ],
  },
  {
    title: "Target 90 Hari & Putaran Modal",
    subtitle: "Milestone omzet, tambah kategori, dan batas stok mati",
    summary:
      "Tiga bulan pertama dipakai membuktikan putaran modal: stok berubah jadi kas cukup cepat untuk kulakan berikutnya tanpa utang menumpuk. Bab penutup ini menyusun target omzet bertahap, syarat menambah kategori barang, dan batas stok mati yang memicu evaluasi.",
    sections: [
      {
        heading: "Target omzet bertahap 30/60/90 hari (contoh)",
        paragraphs: [
          "Target disusun naik bertahap karena warga butuh waktu mengenal toko dan kamu butuh data barang yang berputar. Contoh memakai angka preset Bab 3 — ganti dengan angkamu:",
        ],
        bullets: [
          "Hari 1–30 contoh: ±40 transaksi/hari = ±Rp800 ribu omzet/hari (angka kartu). Fokusnya bukan laba besar, tapi stok andalan tidak kosong, kas-piutang tercatat, dan tahu 20 barang terlaris pertamamu.",
          "Hari 31–60 contoh: ±50 transaksi/hari = ±Rp1 juta omzet/hari. Kulakan sudah mengikuti data, stok mati pertama sudah ditandai dan ditindak.",
          "Hari 61–90 contoh: ±60 transaksi/hari = ±Rp1,2 juta omzet/hari (target preset kalkulator). Di titik ini putaran modal seharusnya terlihat: kas hasil penjualan menutup kulakan berikutnya tanpa utang supplier menumpuk.",
          "Target yang tidak tercapai dibaca penyebabnya dari data Bab 8 — stok andalan sering kosong, jam buka tidak cocok, piutang menahan kas, atau lokasi memang sepi — sebelum memutuskan menambah modal.",
        ],
      },
      {
        heading: "Balik modal dibaca sebagai skenario, bukan janji",
        paragraphs: [
          "Kartu menyebut balik modal 10–18 bulan. Contoh skenario dari angka preset menunjukkan kenapa rentangnya lebar. Laba di sini sebelum penghasilan pemilik, susut/kedaluwarsa, piutang macet, dan pajak:",
        ],
        bullets: [
          "Bulan 1–3 contoh 40 transaksi/hari: laba ±Rp1 juta/bulan. Bulan 4–6 contoh 50 transaksi/hari: ±Rp1,75 juta/bulan. Bulan 7 ke atas contoh 60 transaksi/hari: ±Rp2,5 juta/bulan.",
          "Bila penghasilan pemilik belum diambil dari toko, akumulasi contoh mencapai modal Rp20 juta sekitar bulan ke-11.",
          "Bila pemilik mengambil contoh Rp1 juta/bulan sejak bulan pertama, akumulasi yang sama baru mencapai Rp20 juta sekitar bulan ke-18.",
          "Penjualan di bawah contoh, stok mati besar, atau piutang macet membuat balik modal mundur dari rentang itu. Penjualan di atas contoh bisa mempercepatnya. Yang menentukan adalah data tokomu sendiri.",
        ],
      },
      {
        heading: "Syarat data sebelum menambah kategori atau cabang",
        bullets: [
          "Kategori baru ditambah bila ada permintaan tercatat (Bab 2), ruang rak dan modalnya tidak mengambil stok barang andalan, dan margin kategorinya sudah dihitung (Bab 3).",
          "Nilai stok mati berada di bawah batas yang kamu tetapkan (Bab 5) dan piutang berjalan di bawah batas totalmu (Bab 6). Menambah kategori saat dua angka ini bocor hanya memperbesar kebocoran.",
          "Penjaga dan kasir sanggup menjaga catatan kategori baru. Kategori yang tidak tercatat rapi tidak bisa dinilai laris atau matinya.",
          "Cabang/lokasi kedua hanya dipertimbangkan sesudah toko pertama berputar sehat beberapa bulan dan ada penjaga kepercayaan yang terbukti — keputusan besar yang tidak diambil dari omzet satu bulan bagus.",
        ],
      },
      {
        heading: "Evaluasi 90 hari: lanjut, perbaiki, atau berhenti menambah",
        bullets: [
          "Lanjut menambah stok/kategori bila: omzet mendekati target bertahap, stok mati terkendali, piutang tertagih, dan kas menutup kulakan tanpa utang menumpuk.",
          "Perbaiki dulu bila: barang andalan sering kosong, margin kategori turun, atau selisih kas/stok berulang. Perbaikannya di kulakan, harga, dan pencatatan — bukan di menambah modal.",
          "Berhenti menambah dan evaluasi lokasi/model bila sesudah perbaikan nyata omzet tetap jauh di bawah titik impas biaya tetapmu. Modal yang tersisa lebih berharga daripada stok yang menumpuk.",
          "Tulis keputusan 90 hari dan target 90 hari berikutnya dari data worksheet dan laporan mingguanmu, memakai dokumen Kartu Stok & Stok Opname Barang Cepat Laku yang dirujuk bab ini sebagai dasar nilai stok.",
        ],
        note: "Blueprint ini membantumu menghitung dan mencatat dengan rapi. Hasil akhirnya ditentukan lokasi, harga kulakan, dan kedisiplinan catatanmu sendiri — bukan oleh angka contoh di materi.",
      },
    ],
    documents: ["kartu-stok-opname-kelontong", "rekap-kas-selisih-toko"],
    checklist: [
      "Tulis target omzet harian 30/60/90 hari",
      "Tentukan syarat data sebelum menambah kategori barang",
      "Tetapkan batas nilai stok mati sebelum evaluasi ulang",
      "Tulis keputusan evaluasi 90 hari dari data penjualanmu",
    ],
  },
];
