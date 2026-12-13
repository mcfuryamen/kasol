/* Konten lengkap blueprint pertama: Snack Box Rumahan.
   Angka harga/modal di sini contoh hitungan awal (selaras preset
   Kalkulator Untung blueprint ini) — pembaca diarahkan menyesuaikan
   dengan harga bahan di daerahnya, bukan janji hasil. */

export interface ChapterSection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
  note?: string;
}

export interface FullChapter {
  title: string;
  subtitle: string;
  summary: string;
  sections: ChapterSection[];
  /* Id dokumen Template SOP yang dirujuk bab ini (blueprint-
     templates.ts); kosong bila bab ini tidak butuh dokumen. Inti
     proyeknya sistem panduan menjalankan bisnis: materi bab
     menjelaskan urutan dan alasannya, dokumennya alat kerjanya. */
  documents: string[];
  checklist: string[];
}

export const SNACK_BOX_CHAPTERS: FullChapter[] = [
  {
    title: "Riset & Peluang",
    subtitle: "Pasar lokal, pesaing, dan kenapa ide ini relevan sekarang",
    summary:
      "Snack box menang bukan karena kuenya paling enak, tapi karena pesanan datang per paket dengan jumlah yang sudah pasti. Bab ini membantumu membuktikan ada pembeli nyata di sekitarmu sebelum mengeluarkan modal sepeser pun.",
    sections: [
      {
        heading: "Yang sebenarnya kamu jual",
        paragraphs: [
          "Panitia rapat, pengajian, dan acara kantor tidak membeli kue — mereka membeli kepastian: jumlah pas, datang tepat waktu, rasa konsisten, dan tidak merepotkan. Satu pesanan 50 box yang beres lebih berharga daripada 50 pembeli satuan yang datang tidak menentu.",
          "Karena produksi mengikuti pesanan, sisa stok hampir nol. Risiko utamamu bukan kue tidak laku, melainkan pesanan batal mendadak dan harga bahan yang naik — dua hal yang diatur lewat DP dan hitungan HPP di bab berikutnya.",
        ],
      },
      {
        heading: "Petakan pembeli dalam radius 3–5 km",
        paragraphs: [
          "Mulai dari yang paling dekat dengan rumah. Ongkir dan waktu antar adalah musuh margin snack box, jadi pasar pertamamu adalah lingkungan sendiri.",
        ],
        bullets: [
          "Kantor & instansi — rapat rutin, pelatihan, kunjungan tamu. Pesanan berulang, bayar kadang tempo: tanyakan cara bayarnya sejak awal.",
          "Sekolah & kampus — rapat guru, ujian, kegiatan OSIS/UKM, wisuda. Musiman tapi jumlahnya besar.",
          "Masjid, gereja, dan majelis — pengajian rutin, buka bersama, acara bakti sosial. Sering pesan tiap minggu di hari yang sama.",
          "RT/RW & arisan — pertemuan warga, posyandu, hajatan kecil. Jumlah kecil, tapi pintu masuk reputasi di lingkungan.",
          "Klinik, bengkel, toko besar — acara internal dan jamuan tamu yang sering luput dari pesaing.",
        ],
      },
      {
        heading: "Audit 5 pesaing terdekat",
        paragraphs: [
          "Cari penjual snack box di sekitarmu lewat Google Maps, Instagram, dan tanya tetangga. Catat untuk tiap pesaing:",
        ],
        bullets: [
          "Isi paket dan harga per box di tiap tingkat paketnya",
          "Minimal order, apakah ada ongkir, dan radius antarnya",
          "Berapa hari sebelumnya pesanan harus masuk",
          "Kelebihan yang sering disebut pembeli (rasa, ketepatan, kemasan)",
          "Keluhan yang pernah muncul — di situlah celahmu",
        ],
        note: "Celah yang paling sering kosong: pesanan kecil (20–30 box) yang ditolak penjual besar, antar pagi-pagi sekali, dan paket yang isinya bisa dipilih. Satu celah yang jelas lebih baik daripada meniru semua pesaing.",
      },
      {
        heading: "Validasi sebelum belanja alat",
        bullets: [
          "Tanya 10 calon pembeli: acara apa yang paling sering mereka adakan, berapa box biasanya, budget per box, dan apa yang membuat mereka kapok dengan penjual sebelumnya.",
          "Buat 10 box tester dari dapur yang ada, bagi ke 3–4 calon pembeli paling potensial, lalu minta pendapat jujur soal rasa, porsi, dan harga.",
          "Catat siapa yang bertanya harga dan jadwal — itu sinyal beli yang lebih kuat daripada sekadar bilang enak.",
        ],
        note: "Tanda lanjut yang sehat: ada minimal 2–3 calon pembeli yang menyebut acara konkret berikutnya, atau satu pesanan uji berbayar. Kalau semua jawaban masih 'nanti ya', perbaiki paket/harga dulu sebelum beli alat.",
      },
    ],
    documents: ["script-wa-snack-box"],
    checklist: [
      "Daftar 5 pesaing terdekat beserta isi paket & harganya",
      "Petakan 10 calon pembeli dalam radius 5 km",
      "Tanya 10 calon pelanggan soal acara, jumlah, & budget",
      "Bagikan tester dan catat tanggapan + sinyal belinya",
    ],
  },
  {
    title: "Model Bisnis",
    subtitle: "Siapa pembelinya, dari mana uang masuknya",
    summary:
      "Modelnya sederhana: tiga tingkat paket, minimal order yang masuk akal, DP sebelum produksi, dan pelanggan acara rutin yang pesan berulang. Bab ini menyusun paket dan aturan mainnya.",
    sections: [
      {
        heading: "Tiga tingkat paket (contoh awal)",
        paragraphs: [
          "Tiga pilihan cukup. Terlalu banyak varian membuat belanja bahan dan produksi berantakan. Contoh susunan yang seimbang rasa dan biayanya:",
        ],
        bullets: [
          "Paket Hemat (contoh Rp10–13 ribu/box): 1 kue asin (pastel/risoles), 1 kue manis, air mineral cup.",
          "Paket Standar (contoh Rp15–18 ribu/box): kue asin, kue manis, puding cup/agar, air mineral cup. Ini paket andalan yang didorong ke pembeli.",
          "Paket Premium (contoh Rp20–25 ribu/box): 2 kue asin/manis pilihan, buah potong atau puding, air mineral botol, kemasan lebih rapi.",
        ],
        note: "Kisaran di atas contoh patokan pasar, bukan harga final. Harga jualmu ditentukan HPP di Bab 3 — kalau HPP tidak masuk, ubah isi paketnya, jangan memaksa harga pesaing.",
      },
      {
        heading: "Aturan order yang melindungi margin",
        bullets: [
          "Minimal order contoh 20 box per paket — di bawah itu biaya produksi per box membengkak. Pesanan kecil boleh diterima dengan harga satuan berbeda.",
          "DP 50% saat pesanan dikunci, pelunasan saat pengantaran. Tanpa DP, pesanan belum masuk jadwal produksi.",
          "Perubahan jumlah/isi terakhir H-1 sebelum jam yang kamu tentukan; sesudah itu jumlah terkunci.",
          "Ongkir: gratis dalam radius dekat dengan minimal order tertentu, selebihnya tarif tetap per jarak — tulis di katalog supaya tidak nego satu-satu.",
          "Pembatalan setelah bahan dibeli: DP menutup biaya bahan yang sudah keluar. Sampaikan di awal dengan bahasa sopan.",
        ],
      },
      {
        heading: "Dari mana uang tambahannya",
        bullets: [
          "Add-on per box: buah, susu kotak, kopi/teh botol, kue tambahan — margin add-on biasanya lebih tebal dari paket dasar.",
          "Pelanggan rutin: pengajian mingguan dan rapat bulanan adalah penghasilan yang bisa diramalkan. Jaga mereka lebih dulu daripada berburu pelanggan baru.",
          "Musim ramai: Ramadan, musim wisuda, akhir tahun anggaran kantor. Siapkan kapasitas dan stok kemasan sebelum musimnya datang.",
        ],
      },
      {
        heading: "Kapan ide ini tidak cocok",
        paragraphs: [
          "Snack box menuntut produksi pagi-pagi dan ketepatan jam antar. Kalau kamu tidak bisa bangun lebih awal saat ada pesanan, tidak punya ruang dapur yang cukup bersih untuk produksi massal, atau tidak ada yang membantu saat pesanan di atas 100 box, tunda dulu atau mulai dari minimal order yang lebih kecil. Lebih baik menolak pesanan daripada mengantar terlambat — reputasi adalah modal utama bisnis ini.",
        ],
      },
    ],
    documents: ["sop-terima-pesanan-dp"],
    checklist: [
      "Susun 3 tingkat paket beserta isi contohnya",
      "Tetapkan minimal order, DP, dan aturan ongkir",
      "Tulis alasan pelanggan akan beli berulang",
      "Putuskan lanjut / tunda berdasarkan riset Bab 1",
    ],
  },
  {
    title: "Modal & Peralatan",
    subtitle: "Rincian belanja awal, mana yang wajib mana yang nanti",
    summary:
      "Modal awal snack box rumahan berkisar Rp1,5–4 juta karena dapur rumah yang sudah ada adalah aset utamanya. Bab ini merinci belanjanya dan menghitung HPP supaya harga jualmu berdiri di atas angka, bukan tebakan.",
    sections: [
      {
        heading: "Contoh rincian modal ±Rp3 juta",
        bullets: [
          "Oven tangkring/listrik atau kukusan besar — ±Rp900 ribu (pilih sesuai menu andalan: panggang atau kukus)",
          "Mixer tangan/standar — ±Rp450 ribu",
          "Timbangan digital + takaran — ±Rp150 ribu",
          "Sealer plastik — ±Rp200 ribu",
          "Stok awal box, cup, plastik, tisu — ±Rp300 ribu",
          "Bahan untuk uji resep & tester — ±Rp500 ribu",
          "Dana cadangan operasional — ±Rp500 ribu",
        ],
        note: "Harga alat sangat bervariasi antar daerah dan kondisi (baru/bekas layak pakai). Alat bekas dari penjual yang berhenti usaha sering jauh lebih murah — cek kondisi dan kebersihannya.",
      },
      {
        heading: "Wajib dulu vs bisa menyusul",
        paragraphs: [
          "Wajib: alat produksi utama sesuai menu, timbangan, dan kemasan. Menyusul dari keuntungan: oven kedua, mixer besar, kulkas khusus bahan, dan kendaraan antar. Aturan praktisnya: alat baru dibeli kalau pesanan yang ditolak karena kapasitas sudah berulang, bukan karena terlihat profesional.",
          "Uji kapasitas dapurmu sebelum menerima pesanan besar: produksi 50 box penuh sekali jalan dan catat berapa lama dari mulai sampai siap antar. Angka itu batas jujurmu — pesanan di atasnya butuh bantuan orang atau dibagi dua sesi.",
        ],
      },
      {
        heading: "Hitung HPP per box (contoh Paket Standar)",
        paragraphs: [
          "HPP adalah semua biaya untuk menghasilkan satu box. Contoh dari preset Kalkulator Untung blueprint ini:",
        ],
        bullets: [
          "Bahan kue & isian: Rp6.500",
          "Kemasan (box, cup, plastik, tisu): Rp1.500",
          "Lain-lain (gas/listrik, transport belanja, penyusutan alat): Rp1.000",
          "Total HPP: Rp9.000 per box → harga jual contoh Rp15.000 → sisa Rp6.000 (margin kotor 40%)",
        ],
        note: "Tenaga kamu sendiri belum masuk HPP di contoh ini — ia dibayar dari sisa margin sebagai penghasilan pemilik. Kalau memakai helper berbayar, upahnya masuk biaya lain-lain per box.",
      },
      {
        heading: "Titik impas dan target penghasilan",
        paragraphs: [
          "Biaya tetap bulanan contoh Rp600 ribu (listrik, air, transport, pulsa/data, perawatan alat) tertutup hanya dengan 100 box sebulan pada sisa Rp6.000/box. Tapi impas operasional belum berarti kamu bergaji.",
          "Kalau target penghasilan pemilik Rp3 juta/bulan, total yang harus tertutup Rp3,6 juta → 600 box/bulan → sekitar 25 box per hari selama 24 hari produksi. Itulah BEP + gaji pemilik yang ditampilkan di kartu blueprint ini — beda dengan BEP biaya tetap saja di Kalkulator Untung, yang hanya menutup Rp600 ribu biaya tetap (±4 box/hari) dan belum memberimu penghasilan. Gunakan Kalkulator Untung untuk mengganti semua angka contoh dengan angkamu sendiri.",
        ],
      },
    ],
    documents: ["daftar-belanja-per-pesanan", "kartu-stok-snack-box"],
    checklist: [
      "Buat daftar belanja alat wajib vs menyusul",
      "Uji kapasitas: produksi 50 box dan catat waktunya",
      "Hitung HPP tiap paket pakai Kalkulator Untung",
      "Tetapkan harga jual & target box per hari",
    ],
  },
  {
    title: "Bahan & Supplier",
    subtitle: "Sumber bahan, harga patokan, cara nego",
    summary:
      "Bahan snack box itu murah dan mudah didapat — yang membedakan untung dan bocor adalah konsistensi takaran, stok yang tidak kedaluwarsa, dan supplier cadangan saat harga naik atau stok kosong.",
    sections: [
      {
        heading: "Bahan inti per menu andalan",
        bullets: [
          "Kue asin: tepung terigu, telur, margarin/minyak, kentang-wortel-ayam untuk isian pastel/risoles, tepung panir.",
          "Kue manis: tepung, gula, telur, santan/susu, cokelat atau keju untuk variasi.",
          "Puding/agar cup: bubuk agar/jelly, gula, susu atau santan, cup + tutup.",
          "Pelengkap: air mineral cup/botol, tisu, sendok kecil bila perlu.",
        ],
        paragraphs: [
          "Kunci menu di 4–6 item yang bahannya saling berbagi. Menu yang bahannya hanya dipakai satu item adalah sumber stok mati.",
        ],
      },
      {
        heading: "Supplier: dua sumber untuk bahan kritis",
        bullets: [
          "Toko bahan kue untuk tepung, gula, margarin, kemasan — bandingkan 2–3 toko, catat harga per kilo/pak, bukan per bungkus kecil.",
          "Pasar tradisional untuk telur, kentang, wortel, ayam — datang pagi untuk kualitas dan harga terbaik, kenali satu-dua pedagang langganan.",
          "Grosir minuman untuk air mineral cup per dus.",
          "Untuk tiap bahan kritis, punya satu supplier cadangan. Pesanan 200 box tidak boleh batal karena satu toko kehabisan telur.",
        ],
        note: "Nego yang realistis untuk usaha rumahan: minta harga grosir untuk pembelian rutin mingguan dan tanyakan apakah bisa antar. Jangan menekan harga sampai kualitas turun — pembeli merasakan bedanya.",
      },
      {
        heading: "Stok minimum dan penyimpanan",
        bullets: [
          "Stok minimum = kebutuhan satu pesanan terbesar yang biasa kamu terima. Di bawah itu, belanja sebelum menerima pesanan baru.",
          "Bahan kering (tepung, gula, kemasan) boleh stok 2–4 minggu bila tempatnya kering dan tertutup rapat.",
          "Bahan segar (telur, sayur, ayam, santan) beli mendekati hari produksi; simpan terpisah bahan mentah dan makanan matang.",
          "Pakai urutan FIFO: yang masuk duluan dipakai duluan. Tulis tanggal beli di kemasan bahan yang dibuka.",
        ],
      },
      {
        heading: "Saat harga bahan naik",
        paragraphs: [
          "Harga telur dan minyak bisa bergerak cepat. Tiga langkah berurutan: pertama, cek apakah margin masih aman dengan HPP terbaru; kedua, sesuaikan komposisi (mis. isian sayur lebih banyak, ayam tetap terasa) tanpa mengurangi porsi diam-diam; ketiga, naikkan harga paket dengan pemberitahuan ke pelanggan rutin. Mengecilkan isi tanpa bilang adalah cara tercepat kehilangan repeat order.",
        ],
      },
    ],
    documents: ["daftar-belanja-per-pesanan", "kartu-stok-snack-box"],
    checklist: [
      "Kunci menu 4–6 item yang bahannya saling berbagi",
      "Bandingkan harga 2–3 supplier bahan & kemasan",
      "Tetapkan stok minimum tiap bahan kritis",
      "Siapkan supplier cadangan untuk telur & kemasan",
    ],
  },
  {
    title: "SOP Produksi / Layanan",
    subtitle: "Urutan kerja menghasilkan produk yang konsisten",
    summary:
      "Pembeli acara menilai dari konsistensi: box ke-1 dan box ke-100 harus sama. SOP ini menjaga rasa, porsi, dan waktu antar tetap sama siapa pun yang membantu produksi.",
    sections: [
      {
        heading: "Resep standar: gram, bukan kira-kira",
        bullets: [
          "Tulis tiap menu dalam gram dan hasil jadi (yield): mis. 1 resep pastel menghasilkan 25 buah ukuran ±40 gram.",
          "Timbang adonan/isian per buah di awal sampai tangan terbiasa; cek ulang tiap ganti bahan atau helper.",
          "Catat versi resep yang dipakai untuk pesanan berbayar — jangan eksperimen di pesanan pelanggan.",
        ],
      },
      {
        heading: "Contoh garis waktu: 50 box diantar jam 09.00",
        bullets: [
          "H-1 sore: belanja bahan segar, buat isian pastel/risoles, cetak puding, siapkan box dan kemasan.",
          "H-1 malam: pastikan jumlah, alamat, jam antar, dan sisa pembayaran terkonfirmasi ke pemesan.",
          "Hari H 04.30–06.30: produksi kue yang harus segar (goreng/panggang/kukus) per batch.",
          "06.30–07.30: pendinginan singkat, cek kualitas, masukkan ke box per paket.",
          "07.30–08.00: hitung ulang jumlah box, foto hasil untuk bukti, siapkan uang kembalian bila pelunasan tunai.",
          "Berangkat cukup awal untuk tiba 15–30 menit sebelum jam acara.",
        ],
        note: "Sesuaikan jam dengan menu dan jarak antar. Prinsipnya: pekerjaan yang bisa dimajukan ke H-1 jangan dikerjakan pagi hari H.",
      },
      {
        heading: "Cek kualitas sebelum masuk box",
        bullets: [
          "Rasa: cicipi satu dari tiap batch, bukan hanya batch pertama.",
          "Penampilan: ukuran seragam, tidak gosong, tidak bocor isiannya.",
          "Kelengkapan: isi sesuai paket, air mineral dan tisu tidak tertinggal — kesalahan paling sering justru di sini.",
          "Jumlah: hitung box dua kali oleh dua cara (per baris dan total), cocokkan dengan catatan pesanan.",
        ],
      },
      {
        heading: "Keamanan pangan dasar",
        bullets: [
          "Cuci tangan sebelum produksi dan setelah memegang bahan mentah; rambut diikat, kuku pendek, luka ditutup.",
          "Pisahkan talenan/pisau bahan mentah (ayam, telur) dari makanan matang.",
          "Kue matang jangan dibiarkan terbuka berjam-jam; kemas setelah uap panas hilang supaya tidak lembap dan cepat basi.",
          "Tulis jam produksi di catatan pengantaran dan sampaikan ke pemesan batas aman konsumsi hari itu.",
          "Bahan yang ragu kualitasnya (bau, warna, tanggal) jangan dipakai — satu keracunan menghabiskan reputasi bertahun-tahun.",
        ],
      },
    ],
    documents: ["sop-produksi-batch-snack-box", "sop-keamanan-pangan-dapur"],
    checklist: [
      "Tulis resep standar dalam gram + hasil jadinya",
      "Susun garis waktu produksi H-1 sampai antar",
      "Uji coba 1 batch penuh & catat hasilnya",
      "Tetapkan cek kualitas sebelum masuk box",
    ],
  },
  {
    title: "SOP Operasional Harian",
    subtitle: "Jadwal harian, stok, dan pencatatan sederhana",
    summary:
      "Operasional snack box berputar pada satu alur: chat masuk, pesanan terkunci, produksi, antar, catat. Bab ini membuat alur itu rapi supaya tidak ada pesanan tertukar atau pembayaran terlupa.",
    sections: [
      {
        heading: "Form pesanan: jangan terima pesanan setengah",
        paragraphs: [
          "Setiap pesanan wajib lengkap sebelum masuk jadwal. Minta pemesan mengisi format ini lewat WhatsApp — format lengkapnya ada di dokumen Formulir Pesanan Snack Box yang dirujuk bab ini, dan urutan terima order sampai DP-nya mengikuti SOP Terima Pesanan & DP Snack Box di Bab 2:",
        ],
        bullets: [
          "Nama & nomor WA pemesan",
          "Paket dan jumlah box",
          "Tanggal, jam tiba, dan alamat antar + patokan",
          "Catatan khusus (tanpa pedas, tanpa kacang, label acara, dsb.)",
          "DP yang sudah ditransfer dan sisa pelunasan",
        ],
      },
      {
        heading: "Alur dari chat sampai antar",
        bullets: [
          "Balas dengan ringkasan pesanan + total + DP, minta pemesan mengonfirmasi 'betul' sebelum kamu belanja.",
          "Catat pesanan di aplikasi kaki5 (menu paket dan pesanan masuk) supaya tidak tercecer di chat.",
          "H-1: konfirmasi ulang jumlah dan jam; belanja bahan segar; persiapan produksi.",
          "Hari H: produksi sesuai SOP Bab 5, antar, terima pelunasan, kirim ucapan terima kasih + minta testimoni singkat.",
          "Malamnya: rekap kas hari itu — pemasukan, belanja bahan, ongkir — sebelum lupa.",
        ],
      },
      {
        heading: "Kapasitas dan jadwal",
        paragraphs: [
          "Tulis batas kapasitas harianmu (dari uji di Bab 3) dan hormati. Dua pesanan di jam yang sama hanya diterima kalau totalnya di bawah kapasitas dan rute antarnya masuk akal. Menolak dengan sopan sambil menawarkan jam/hari lain jauh lebih baik daripada dua-duanya terlambat.",
        ],
      },
      {
        heading: "Pembatalan dan komplain",
        bullets: [
          "Pembatalan sebelum belanja: DP kembali penuh. Sesudah bahan dibeli: DP menutup bahan yang terpakai — sampaikan aturan ini saat pesanan dikunci, bukan saat masalah terjadi.",
          "Komplain rasa/jumlah: dengarkan, cek catatan produksi, ganti atau potong harga pesanan berikutnya bila memang kesalahanmu. Satu komplain yang ditangani baik sering jadi pelanggan paling setia.",
          "Catat setiap komplain dan penyebabnya; pola yang berulang adalah bahan perbaikan SOP.",
        ],
      },
    ],
    documents: ["formulir-pesanan-snack-box", "sop-pengemasan-pengantaran", "catatan-komplain-snack-box"],
    checklist: [
      "Siapkan format form pesanan WhatsApp",
      "Aktifkan aplikasi kaki5 & isi menu paketmu sendiri",
      "Tulis batas kapasitas produksi harian",
      "Biasakan rekap kas tiap selesai antar",
    ],
  },
];

SNACK_BOX_CHAPTERS.push(
  {
    title: "Marketing & Order Pertama",
    subtitle: "Script WA, cara dapat 10 pelanggan pertama",
    summary:
      "Pelanggan snack box tidak datang dari iklan besar, tapi dari katalog yang jelas, tester yang tepat sasaran, dan tindak lanjut yang sopan. Bab ini berisi script dan jalur 10 pelanggan pertamamu.",
    sections: [
      {
        heading: "Katalog WhatsApp yang menjawab sebelum ditanya",
        bullets: [
          "Foto tiap paket dalam box terbuka, terang, tanpa filter berlebihan — pembeli menilai dari foto ini.",
          "Isi paket, harga per box, minimal order, ongkir dan radius antar.",
          "Cara pesan: format form Bab 6, DP, dan batas waktu pemesanan (mis. H-2 untuk di atas 100 box).",
          "Testimoni singkat dan foto pengantaran acara sebelumnya (seizin pemesan).",
        ],
      },
      {
        heading: "Script penawaran pertama",
        paragraphs: [
          "Sesuaikan nama dan konteksnya, jangan kirim massal tanpa izin ke nomor yang tidak dikenal:",
          "“Assalamu’alaikum, Bu/Pak [nama]. Saya [nama], warga [lingkungan]. Saya membuka pesanan snack box rumahan untuk rapat/pengajian/acara — paket mulai [harga] per box, minimal [20] box, bisa antar pagi. Boleh saya kirim katalog dan contoh isinya? Kalau berkenan, saya antar tester 2 box minggu ini untuk dicicipi dulu, tanpa kewajiban pesan.”",
        ],
        note: "Tester adalah biaya marketing: batasi jumlahnya per minggu dan catat siapa menerimanya serta tindak lanjutnya. Tester tanpa tindak lanjut hanya jadi kue gratis.",
      },
      {
        heading: "Jalur 10 pelanggan pertama",
        bullets: [
          "Lingkungan sendiri: RT/RW, arisan, posyandu, pengajian terdekat — mulai dari acara yang kamu sendiri hadiri.",
          "Kantor/sekolah tempat kenalanmu bekerja: minta dikenalkan ke bagian umum/panitia, bukan sekadar titip brosur.",
          "Titip katalog fisik satu lembar di warung kopi, fotokopi dekat kampus, dan toko ATK — tempat panitia acara sering lewat.",
          "Status WhatsApp dan Instagram: foto produksi pagi dan pengantaran (tanpa menampilkan data pemesan) membangun bukti kamu aktif dan dipercaya.",
        ],
      },
      {
        heading: "Tindak lanjut dan repeat order",
        bullets: [
          "2–3 hari setelah tester: tanya pendapat dan acara terdekat mereka; jangan menekan.",
          "Setelah pesanan pertama: ucapkan terima kasih, tanyakan apakah jumlah dan rasanya pas, lalu catat pola acara mereka (mis. pengajian tiap Jumat).",
          "Ingatkan pelanggan rutin menjelang jadwal biasanya dengan pesan singkat dan sopan — ini sumber order paling murah.",
          "Promo pembuka yang aman: gratis ongkir radius dekat atau add-on untuk pesanan pertama, bukan potong harga paket yang merusak patokan harga selamanya.",
        ],
      },
    ],
    documents: ["script-wa-snack-box"],
    checklist: [
      "Siapkan katalog WhatsApp + foto tiap paket",
      "Tawarkan ke 20 kontak pertama dengan script",
      "Catat penerima tester & tindak lanjutnya",
      "Catat sumber tiap order yang masuk",
    ],
  },
  {
    title: "Sistem Manajemen & SDM",
    subtitle: "Keuangan, stok, pelanggan, KPI mingguan, dan mengelola helper",
    summary:
      "Usaha rumahan bocor bukan karena tidak laku, tapi karena uang usaha dan uang dapur tercampur — dan berantakan bukan karena resepnya, tapi karena orangnya tidak diatur. Bab ini memasang sistem sederhana: pisah uang, catat di kaki5, review angka tiap minggu, lalu manajemen SDM skala dapur rumahan: kapan mulai memakai helper, pembagian tugasnya, upahnya, pelatihannya, sampai serah terima bila helper berhenti. Tiga dokumen SDM yang dirujuk bab ini — Uraian Tugas & Pembagian Peran, Jadwal Kerja, Upah & Bonus, dan Checklist Pelatihan, Penilaian & Serah Terima Snack Box Rumahan — adalah alat kerjanya.",
    sections: [
      {
        heading: "Pisahkan uang sejak hari pertama",
        bullets: [
          "Dompet/rekening khusus usaha: semua DP, pelunasan, dan belanja bahan lewat sini.",
          "Gaji pemilik diambil terjadwal (mis. mingguan) sebesar yang direncanakan, bukan mengambil sisa kas setiap hari.",
          "Belanja bahan untuk rumah jangan dibayar dari uang usaha — kalau terpaksa, catat sebagai pengambilan pemilik.",
        ],
      },
      {
        heading: "Yang dicatat di aplikasi kaki5",
        bullets: [
          "Menu paket beserta harga jual dan modal per box, supaya margin tiap paket terbaca.",
          "Pesanan masuk: tanggal, jumlah, status DP/pelunasan.",
          "Pengeluaran belanja bahan per pesanan atau per minggu.",
          "Pelanggan rutin dan pola pesanannya.",
        ],
      },
      {
        heading: "KPI mingguan yang cukup dilihat 15 menit",
        bullets: [
          "Total box terjual dan jumlah pesanan minggu ini vs target Bab 3.",
          "Rata-rata sisa margin per box — turun berarti HPP naik atau diskon kebanyakan.",
          "Persentase repeat order: makin tinggi, makin sehat bisnisnya.",
          "Pesanan ditolak karena kapasitas — sinyal kapan perlu helper/alat tambahan.",
          "Komplain dan penyebabnya.",
        ],
      },
      {
        heading: "Kapan menambah helper atau alat",
        paragraphs: [
          "Tambah helper harian dulu (dibayar per pesanan besar) sebelum helper tetap. Tambah alat saat antrean produksi, bukan gengsi, yang membatasi. Setiap penambahan biaya tetap harus diuji: berapa box tambahan per bulan yang harus terjual untuk menutupnya? Kalau jawabannya di atas kapasitas realistismu, tunda.",
          "Sinyal waktunya memakai helper: kamu mulai menolak pesanan karena kapasitas, produksi pagi membuatmu kelelahan berhari-hari, atau kualitas mulai turun saat pesanan besar. Sinyal belum waktunya: pesanan masih sporadis dan margin per box belum menutup upah helper — perbaiki harga/paket dulu di Bab 2–3.",
        ],
      },
      {
        heading: "Manajemen SDM: dari kerja sendiri ke helper",
        paragraphs: [
          "Skala snack box rumahan tidak butuh struktur karyawan rumit. Yang dibutuhkan pembagian peran yang tertulis supaya pesanan besar tidak bergantung pada ingatan dan tenaga satu orang. Pakai dokumen Uraian Tugas & Pembagian Peran Snack Box Rumahan untuk menulisnya:",
        ],
        bullets: [
          "Pemilik/dapur utama memegang pesanan dan DP, belanja, resep, cek kualitas terakhir, dan kas — bagian yang menentukan reputasi tidak didelegasikan dulu.",
          "Helper produksi harian membantu persiapan dan produksi mengikuti resep gram; dipanggil pada hari pesanan besar, bukan digaji tetap sejak awal.",
          "Helper packing & antar menyusun isi box, menghitung dua kali, dan mengantar — tahap yang paling sering salah justru di sini.",
          "Aturan kerja ditulis sebelum mulai: jam masuk dihitung mundur dari jam box tiba, cara izin, larangan memakai bahan/alat usaha untuk pribadi, dan kewajiban melapor bila ada box salah atau komplain.",
        ],
      },
      {
        heading: "Upah, pelatihan, penilaian & serah terima helper",
        bullets: [
          "Upah helper ditetapkan tertulis di dokumen Jadwal Kerja, Upah & Bonus Snack Box Rumahan: per hari produksi, per 50 box, atau per jam — dan masuk hitungan HPP per box, bukan diambil dari sisa yang tidak jelas.",
          "Bonus hanya untuk ukuran yang bisa dicek: box tepat waktu, isi tidak salah/kurang, dan tidak ada komplain pada pesanan yang dikerjakannya.",
          "Helper baru dilatih dari SOP tertulis memakai Checklist Pelatihan, Penilaian & Serah Terima: resep gram, keamanan pangan dapur, urutan batch, packing, dan sikap saat mengantar. Selama pelatihan, hasil kerjanya dicek sebelum sampai ke pelanggan.",
          "Penilaian sederhana tiap periode: box per jam, ketepatan antar, kesalahan isi/komplain per 100 box, kebersihan dapur, dan ketepatan jam masuk. Dibicarakan langsung, bukan disimpan sendiri.",
          "Bila helper berhenti, serah terima tertulis: resep dan daftar paket, pesanan berjalan, daftar pelanggan rutin tetap milik usaha, stok dihitung bersama, dan upah terakhir dicatat tanda terimanya. Ilmu dapur tidak boleh ikut hilang bersama orangnya.",
        ],
        note: "Dokumen yang dipakai di bagian ini: Uraian Tugas & Pembagian Peran Snack Box Rumahan, Jadwal Kerja, Upah & Bonus Snack Box Rumahan, dan Checklist Pelatihan, Penilaian & Serah Terima Snack Box Rumahan — ketiganya dirujuk di panel dokumen bab ini.",
      },
    ],
    documents: ["uraian-tugas-snack-box", "jadwal-upah-snack-box", "pelatihan-penilaian-serah-terima-snack-box"],
    checklist: [
      "Pisahkan dompet/rekening usaha dari pribadi",
      "Isi menu, harga, & modal per box di kaki5",
      "Tetapkan stok minimum bahan utama",
      "Review KPI tiap akhir minggu",
      "Susun pembagian peran, jadwal & upah helper memakai dokumen SDM bab ini",
    ],
  },
  {
    title: "Target 30/60/90 Hari",
    subtitle: "Milestone dan risiko yang harus diantisipasi",
    summary:
      "Tiga bulan pertama adalah masa membuktikan pasar dan merapikan sistem, bukan masa mengejar semua pesanan. Bab ini memberi milestone bertahap dan pasangan risiko–pencegahannya.",
    sections: [
      {
        heading: "Milestone bertahap (sesuaikan dengan kapasitasmu)",
        bullets: [
          "30 hari: katalog jadi, 10 calon pembeli terpetakan, pesanan uji pertama selesai dan dievaluasi, HPP terverifikasi dari belanja nyata.",
          "60 hari: minimal 2–3 pelanggan yang pesan lebih dari sekali, SOP produksi tidak lagi berubah-ubah, rekap kas berjalan tiap minggu.",
          "90 hari: mendekati target box per hari dari Bab 3 pada hari-hari produksi, tahu paket mana yang paling laku dan paling untung, keputusan helper/alat berdasarkan data penolakan pesanan.",
        ],
        note: "Milestone ini alat ukur kemajuan, bukan janji hasil. Pasar tiap lingkungan berbeda; yang penting arahnya naik dan angkanya kamu tahu.",
      },
      {
        heading: "Risiko utama dan pencegahannya",
        bullets: [
          "Pesanan batal mendadak → DP 50%, konfirmasi H-1, aturan pembatalan tertulis di katalog.",
          "Harga bahan naik → HPP ditinjau berkala, supplier cadangan, komposisi disesuaikan tanpa mengurangi porsi diam-diam.",
          "Terlambat antar → kapasitas dihormati, garis waktu H-1, berangkat dengan cadangan waktu.",
          "Kualitas tidak konsisten → resep gram, cicip tiap batch, helper dilatih dari SOP tertulis.",
          "Kelelahan pemilik → batas pesanan per hari, helper harian untuk pesanan besar, hari libur terjadwal.",
        ],
      },
      {
        heading: "Batas evaluasi yang jujur",
        paragraphs: [
          "Tetapkan sejak awal: berapa lama dan berapa modal uji yang kamu relakan. Contohnya, evaluasi serius di hari ke-90 — bila pesanan berulang belum terbentuk padahal penawaran dan tester sudah dijalankan, perbaiki paket/harga/sasaran sekali lagi atau berhenti dengan kerugian terbatas. Keputusan berdasarkan catatan, bukan perasaan.",
        ],
      },
    ],
    documents: ["catatan-komplain-snack-box"],
    checklist: [
      "Tulis target box & pelanggan 30/60/90 hari",
      "Siapkan pencegahan risiko utama",
      "Tentukan batas modal uji sebelum evaluasi ulang",
      "Jadwalkan evaluasi hari ke-90 dari sekarang",
    ],
  },
  {
    title: "Checklist 30 Hari & Format Dasar",
    subtitle: "Eksekusi sebulan pertama + format dasar siap salin",
    summary:
      "Rangkuman eksekusi sebulan pertama minggu demi minggu, plus format dasar yang tinggal kamu salin: form pesanan, tabel HPP, daftar supplier, dan rekap mingguan.",
    sections: [
      {
        heading: "Minggu 1 — Riset & uji resep",
        bullets: [
          "Audit 5 pesaing dan petakan 10 calon pembeli (Bab 1).",
          "Kunci 3 paket dan menu 4–6 item; tulis resep dalam gram.",
          "Produksi uji 50 box, catat waktu, HPP nyata, dan sisa bahan.",
          "Foto paket untuk katalog WhatsApp.",
        ],
      },
      {
        heading: "Minggu 2 — Penawaran pertama",
        bullets: [
          "Kirim penawaran ke 20 kontak pertama dengan script Bab 7.",
          "Antar tester ke 3–4 calon paling potensial, catat tindak lanjutnya.",
          "Aktifkan kaki5: menu paket, harga, modal per box.",
          "Siapkan form pesanan dan aturan DP/ongkir tertulis.",
        ],
      },
      {
        heading: "Minggu 3 — Pesanan & evaluasi",
        bullets: [
          "Jalankan pesanan pertama dengan SOP Bab 5–6, foto hasil dan minta testimoni.",
          "Rekap kas minggu ini; bandingkan HPP rencana vs nyata.",
          "Tindak lanjuti semua penerima tester yang belum membalas.",
          "Perbaiki satu hal terbesar dari evaluasi: rasa, harga, atau ketepatan waktu.",
        ],
      },
      {
        heading: "Minggu 4 — Repeat & rapikan sistem",
        bullets: [
          "Ingatkan pelanggan acara rutin menjelang jadwalnya.",
          "Review KPI mingguan pertama (Bab 8) dan tetapkan target bulan kedua.",
          "Putuskan stok kemasan dan bahan kering untuk bulan berikutnya.",
          "Tulis SOP versi final dari cara kerja yang terbukti bulan ini.",
        ],
      },
      {
        heading: "Format dasar siap salin",
        bullets: [
          "Form pesanan: Nama / Paket & jumlah / Tanggal & jam tiba / Alamat & patokan / Catatan khusus / DP & sisa.",
          "Tabel HPP per paket: Bahan / Kemasan / Lain-lain / Total HPP / Harga jual / Sisa margin.",
          "Daftar supplier: Bahan / Supplier utama & harga / Supplier cadangan & harga / Tanggal cek terakhir.",
          "Rekap mingguan: Box terjual / Pesanan / Repeat order / Rata-rata margin / Komplain / Pesanan ditolak.",
        ],
        note: "Salin format dasar ini ke catatan atau spreadsheet-mu. Perpustakaan SOP & dokumen operasional lengkap khusus Snack Box ada di paket Template SOP. Menu dan pesanan harian di aplikasi kaki5 kamu isi sendiri — tidak terisi otomatis dari blueprint ini.",
      },
    ],
    documents: ["formulir-pesanan-snack-box", "daftar-belanja-per-pesanan", "script-wa-snack-box"],
    checklist: [
      "Jalankan checklist minggu 1 (riset & uji resep)",
      "Jalankan checklist minggu 2 (penawaran pertama)",
      "Jalankan checklist minggu 3–4 (pesanan & repeat)",
      "Review bulan pertama & tetapkan target berikutnya",
    ],
  },
);
