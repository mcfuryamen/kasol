// Isi lengkap blueprint bawaan — HANYA server (Edge Function).
// Keamanan isi berbayar (2026-12-14): teks Bab 3+, checklist/
// worksheet penuh, dan set Template SOP lengkap blueprint bawaan
// dipindah dari bundle publik web ke sini. File ini tidak pernah
// diimpor klien; index.ts hanya melayaninya lewat aksi
// get_paid_content sesudah JWT valid + entitlement (pesanan
// terverifikasi / blueprint gratis katalog tampil; SOP lengkap
// hanya paket +Template terverifikasi). CMS privat
// ide_bisnis_cms_documents yang published menang atas salinan
// ini bila ada, supaya pembaruan materi di Control tetap jalan
// tanpa deploy function. Jangan salin isi file ini ke
// idebisnis/src — di sana hanya preview Bab 1-2 + 1 contoh SOP.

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
 "snack-box-rumahan": {
  "chapters": [
   {
    "title": "Riset & Peluang",
    "subtitle": "Pasar lokal, pesaing, dan kenapa ide ini relevan sekarang",
    "summary": "Snack box menang bukan karena kuenya paling enak, tapi karena pesanan datang per paket dengan jumlah yang sudah pasti. Bab ini membantumu membuktikan ada pembeli nyata di sekitarmu sebelum mengeluarkan modal sepeser pun.",
    "sections": [
     {
      "heading": "Yang sebenarnya kamu jual",
      "paragraphs": [
       "Panitia rapat, pengajian, dan acara kantor tidak membeli kue — mereka membeli kepastian: jumlah pas, datang tepat waktu, rasa konsisten, dan tidak merepotkan. Satu pesanan 50 box yang beres lebih berharga daripada 50 pembeli satuan yang datang tidak menentu.",
       "Karena produksi mengikuti pesanan, sisa stok hampir nol. Risiko utamamu bukan kue tidak laku, melainkan pesanan batal mendadak dan harga bahan yang naik — dua hal yang diatur lewat DP dan hitungan HPP di bab berikutnya."
      ]
     },
     {
      "heading": "Petakan pembeli dalam radius 3–5 km",
      "paragraphs": [
       "Mulai dari yang paling dekat dengan rumah. Ongkir dan waktu antar adalah musuh margin snack box, jadi pasar pertamamu adalah lingkungan sendiri."
      ],
      "bullets": [
       "Kantor & instansi — rapat rutin, pelatihan, kunjungan tamu. Pesanan berulang, bayar kadang tempo: tanyakan cara bayarnya sejak awal.",
       "Sekolah & kampus — rapat guru, ujian, kegiatan OSIS/UKM, wisuda. Musiman tapi jumlahnya besar.",
       "Masjid, gereja, dan majelis — pengajian rutin, buka bersama, acara bakti sosial. Sering pesan tiap minggu di hari yang sama.",
       "RT/RW & arisan — pertemuan warga, posyandu, hajatan kecil. Jumlah kecil, tapi pintu masuk reputasi di lingkungan.",
       "Klinik, bengkel, toko besar — acara internal dan jamuan tamu yang sering luput dari pesaing."
      ]
     },
     {
      "heading": "Audit 5 pesaing terdekat",
      "paragraphs": [
       "Cari penjual snack box di sekitarmu lewat Google Maps, Instagram, dan tanya tetangga. Catat untuk tiap pesaing:"
      ],
      "bullets": [
       "Isi paket dan harga per box di tiap tingkat paketnya",
       "Minimal order, apakah ada ongkir, dan radius antarnya",
       "Berapa hari sebelumnya pesanan harus masuk",
       "Kelebihan yang sering disebut pembeli (rasa, ketepatan, kemasan)",
       "Keluhan yang pernah muncul — di situlah celahmu"
      ],
      "note": "Celah yang paling sering kosong: pesanan kecil (20–30 box) yang ditolak penjual besar, antar pagi-pagi sekali, dan paket yang isinya bisa dipilih. Satu celah yang jelas lebih baik daripada meniru semua pesaing."
     },
     {
      "heading": "Validasi sebelum belanja alat",
      "bullets": [
       "Tanya 10 calon pembeli: acara apa yang paling sering mereka adakan, berapa box biasanya, budget per box, dan apa yang membuat mereka kapok dengan penjual sebelumnya.",
       "Buat 10 box tester dari dapur yang ada, bagi ke 3–4 calon pembeli paling potensial, lalu minta pendapat jujur soal rasa, porsi, dan harga.",
       "Catat siapa yang bertanya harga dan jadwal — itu sinyal beli yang lebih kuat daripada sekadar bilang enak."
      ],
      "note": "Tanda lanjut yang sehat: ada minimal 2–3 calon pembeli yang menyebut acara konkret berikutnya, atau satu pesanan uji berbayar. Kalau semua jawaban masih 'nanti ya', perbaiki paket/harga dulu sebelum beli alat."
     }
    ],
    "documents": [
     "script-wa-snack-box"
    ],
    "checklist": [
     "Daftar 5 pesaing terdekat beserta isi paket & harganya",
     "Petakan 10 calon pembeli dalam radius 5 km",
     "Tanya 10 calon pelanggan soal acara, jumlah, & budget",
     "Bagikan tester dan catat tanggapan + sinyal belinya"
    ]
   },
   {
    "title": "Model Bisnis",
    "subtitle": "Siapa pembelinya, dari mana uang masuknya",
    "summary": "Modelnya sederhana: tiga tingkat paket, minimal order yang masuk akal, DP sebelum produksi, dan pelanggan acara rutin yang pesan berulang. Bab ini menyusun paket dan aturan mainnya.",
    "sections": [
     {
      "heading": "Tiga tingkat paket (contoh awal)",
      "paragraphs": [
       "Tiga pilihan cukup. Terlalu banyak varian membuat belanja bahan dan produksi berantakan. Contoh susunan yang seimbang rasa dan biayanya:"
      ],
      "bullets": [
       "Paket Hemat (contoh Rp10–13 ribu/box): 1 kue asin (pastel/risoles), 1 kue manis, air mineral cup.",
       "Paket Standar (contoh Rp15–18 ribu/box): kue asin, kue manis, puding cup/agar, air mineral cup. Ini paket andalan yang didorong ke pembeli.",
       "Paket Premium (contoh Rp20–25 ribu/box): 2 kue asin/manis pilihan, buah potong atau puding, air mineral botol, kemasan lebih rapi."
      ],
      "note": "Kisaran di atas contoh patokan pasar, bukan harga final. Harga jualmu ditentukan HPP di Bab 3 — kalau HPP tidak masuk, ubah isi paketnya, jangan memaksa harga pesaing."
     },
     {
      "heading": "Aturan order yang melindungi margin",
      "bullets": [
       "Minimal order contoh 20 box per paket — di bawah itu biaya produksi per box membengkak. Pesanan kecil boleh diterima dengan harga satuan berbeda.",
       "DP 50% saat pesanan dikunci, pelunasan saat pengantaran. Tanpa DP, pesanan belum masuk jadwal produksi.",
       "Perubahan jumlah/isi terakhir H-1 sebelum jam yang kamu tentukan; sesudah itu jumlah terkunci.",
       "Ongkir: gratis dalam radius dekat dengan minimal order tertentu, selebihnya tarif tetap per jarak — tulis di katalog supaya tidak nego satu-satu.",
       "Pembatalan setelah bahan dibeli: DP menutup biaya bahan yang sudah keluar. Sampaikan di awal dengan bahasa sopan."
      ]
     },
     {
      "heading": "Dari mana uang tambahannya",
      "bullets": [
       "Add-on per box: buah, susu kotak, kopi/teh botol, kue tambahan — margin add-on biasanya lebih tebal dari paket dasar.",
       "Pelanggan rutin: pengajian mingguan dan rapat bulanan adalah penghasilan yang bisa diramalkan. Jaga mereka lebih dulu daripada berburu pelanggan baru.",
       "Musim ramai: Ramadan, musim wisuda, akhir tahun anggaran kantor. Siapkan kapasitas dan stok kemasan sebelum musimnya datang."
      ]
     },
     {
      "heading": "Kapan ide ini tidak cocok",
      "paragraphs": [
       "Snack box menuntut produksi pagi-pagi dan ketepatan jam antar. Kalau kamu tidak bisa bangun lebih awal saat ada pesanan, tidak punya ruang dapur yang cukup bersih untuk produksi massal, atau tidak ada yang membantu saat pesanan di atas 100 box, tunda dulu atau mulai dari minimal order yang lebih kecil. Lebih baik menolak pesanan daripada mengantar terlambat — reputasi adalah modal utama bisnis ini."
      ]
     }
    ],
    "documents": [
     "sop-terima-pesanan-dp"
    ],
    "checklist": [
     "Susun 3 tingkat paket beserta isi contohnya",
     "Tetapkan minimal order, DP, dan aturan ongkir",
     "Tulis alasan pelanggan akan beli berulang",
     "Putuskan lanjut / tunda berdasarkan riset Bab 1"
    ]
   },
   {
    "title": "Modal & Peralatan",
    "subtitle": "Rincian belanja awal, mana yang wajib mana yang nanti",
    "summary": "Modal awal snack box rumahan berkisar Rp1,5–4 juta karena dapur rumah yang sudah ada adalah aset utamanya. Bab ini merinci belanjanya dan menghitung HPP supaya harga jualmu berdiri di atas angka, bukan tebakan.",
    "sections": [
     {
      "heading": "Contoh rincian modal ±Rp3 juta",
      "bullets": [
       "Oven tangkring/listrik atau kukusan besar — ±Rp900 ribu (pilih sesuai menu andalan: panggang atau kukus)",
       "Mixer tangan/standar — ±Rp450 ribu",
       "Timbangan digital + takaran — ±Rp150 ribu",
       "Sealer plastik — ±Rp200 ribu",
       "Stok awal box, cup, plastik, tisu — ±Rp300 ribu",
       "Bahan untuk uji resep & tester — ±Rp500 ribu",
       "Dana cadangan operasional — ±Rp500 ribu"
      ],
      "note": "Harga alat sangat bervariasi antar daerah dan kondisi (baru/bekas layak pakai). Alat bekas dari penjual yang berhenti usaha sering jauh lebih murah — cek kondisi dan kebersihannya."
     },
     {
      "heading": "Wajib dulu vs bisa menyusul",
      "paragraphs": [
       "Wajib: alat produksi utama sesuai menu, timbangan, dan kemasan. Menyusul dari keuntungan: oven kedua, mixer besar, kulkas khusus bahan, dan kendaraan antar. Aturan praktisnya: alat baru dibeli kalau pesanan yang ditolak karena kapasitas sudah berulang, bukan karena terlihat profesional.",
       "Uji kapasitas dapurmu sebelum menerima pesanan besar: produksi 50 box penuh sekali jalan dan catat berapa lama dari mulai sampai siap antar. Angka itu batas jujurmu — pesanan di atasnya butuh bantuan orang atau dibagi dua sesi."
      ]
     },
     {
      "heading": "Hitung HPP per box (contoh Paket Standar)",
      "paragraphs": [
       "HPP adalah semua biaya untuk menghasilkan satu box. Contoh dari preset Kalkulator Untung blueprint ini:"
      ],
      "bullets": [
       "Bahan kue & isian: Rp6.500",
       "Kemasan (box, cup, plastik, tisu): Rp1.500",
       "Lain-lain (gas/listrik, transport belanja, penyusutan alat): Rp1.000",
       "Total HPP: Rp9.000 per box → harga jual contoh Rp15.000 → sisa Rp6.000 (margin kotor 40%)"
      ],
      "note": "Tenaga kamu sendiri belum masuk HPP di contoh ini — ia dibayar dari sisa margin sebagai penghasilan pemilik. Kalau memakai helper berbayar, upahnya masuk biaya lain-lain per box."
     },
     {
      "heading": "Titik impas dan target penghasilan",
      "paragraphs": [
       "Biaya tetap bulanan contoh Rp600 ribu (listrik, air, transport, pulsa/data, perawatan alat) tertutup hanya dengan 100 box sebulan pada sisa Rp6.000/box. Tapi impas operasional belum berarti kamu bergaji.",
       "Kalau target penghasilan pemilik Rp3 juta/bulan, total yang harus tertutup Rp3,6 juta → 600 box/bulan → sekitar 25 box per hari selama 24 hari produksi. Itulah BEP + gaji pemilik yang ditampilkan di kartu blueprint ini — beda dengan BEP biaya tetap saja di Kalkulator Untung, yang hanya menutup Rp600 ribu biaya tetap (±4 box/hari) dan belum memberimu penghasilan. Gunakan Kalkulator Untung untuk mengganti semua angka contoh dengan angkamu sendiri."
      ]
     }
    ],
    "documents": [
     "daftar-belanja-per-pesanan",
     "kartu-stok-snack-box"
    ],
    "checklist": [
     "Buat daftar belanja alat wajib vs menyusul",
     "Uji kapasitas: produksi 50 box dan catat waktunya",
     "Hitung HPP tiap paket pakai Kalkulator Untung",
     "Tetapkan harga jual & target box per hari"
    ]
   },
   {
    "title": "Bahan & Supplier",
    "subtitle": "Sumber bahan, harga patokan, cara nego",
    "summary": "Bahan snack box itu murah dan mudah didapat — yang membedakan untung dan bocor adalah konsistensi takaran, stok yang tidak kedaluwarsa, dan supplier cadangan saat harga naik atau stok kosong.",
    "sections": [
     {
      "heading": "Bahan inti per menu andalan",
      "bullets": [
       "Kue asin: tepung terigu, telur, margarin/minyak, kentang-wortel-ayam untuk isian pastel/risoles, tepung panir.",
       "Kue manis: tepung, gula, telur, santan/susu, cokelat atau keju untuk variasi.",
       "Puding/agar cup: bubuk agar/jelly, gula, susu atau santan, cup + tutup.",
       "Pelengkap: air mineral cup/botol, tisu, sendok kecil bila perlu."
      ],
      "paragraphs": [
       "Kunci menu di 4–6 item yang bahannya saling berbagi. Menu yang bahannya hanya dipakai satu item adalah sumber stok mati."
      ]
     },
     {
      "heading": "Supplier: dua sumber untuk bahan kritis",
      "bullets": [
       "Toko bahan kue untuk tepung, gula, margarin, kemasan — bandingkan 2–3 toko, catat harga per kilo/pak, bukan per bungkus kecil.",
       "Pasar tradisional untuk telur, kentang, wortel, ayam — datang pagi untuk kualitas dan harga terbaik, kenali satu-dua pedagang langganan.",
       "Grosir minuman untuk air mineral cup per dus.",
       "Untuk tiap bahan kritis, punya satu supplier cadangan. Pesanan 200 box tidak boleh batal karena satu toko kehabisan telur."
      ],
      "note": "Nego yang realistis untuk usaha rumahan: minta harga grosir untuk pembelian rutin mingguan dan tanyakan apakah bisa antar. Jangan menekan harga sampai kualitas turun — pembeli merasakan bedanya."
     },
     {
      "heading": "Stok minimum dan penyimpanan",
      "bullets": [
       "Stok minimum = kebutuhan satu pesanan terbesar yang biasa kamu terima. Di bawah itu, belanja sebelum menerima pesanan baru.",
       "Bahan kering (tepung, gula, kemasan) boleh stok 2–4 minggu bila tempatnya kering dan tertutup rapat.",
       "Bahan segar (telur, sayur, ayam, santan) beli mendekati hari produksi; simpan terpisah bahan mentah dan makanan matang.",
       "Pakai urutan FIFO: yang masuk duluan dipakai duluan. Tulis tanggal beli di kemasan bahan yang dibuka."
      ]
     },
     {
      "heading": "Saat harga bahan naik",
      "paragraphs": [
       "Harga telur dan minyak bisa bergerak cepat. Tiga langkah berurutan: pertama, cek apakah margin masih aman dengan HPP terbaru; kedua, sesuaikan komposisi (mis. isian sayur lebih banyak, ayam tetap terasa) tanpa mengurangi porsi diam-diam; ketiga, naikkan harga paket dengan pemberitahuan ke pelanggan rutin. Mengecilkan isi tanpa bilang adalah cara tercepat kehilangan repeat order."
      ]
     }
    ],
    "documents": [
     "daftar-belanja-per-pesanan",
     "kartu-stok-snack-box"
    ],
    "checklist": [
     "Kunci menu 4–6 item yang bahannya saling berbagi",
     "Bandingkan harga 2–3 supplier bahan & kemasan",
     "Tetapkan stok minimum tiap bahan kritis",
     "Siapkan supplier cadangan untuk telur & kemasan"
    ]
   },
   {
    "title": "SOP Produksi / Layanan",
    "subtitle": "Urutan kerja menghasilkan produk yang konsisten",
    "summary": "Pembeli acara menilai dari konsistensi: box ke-1 dan box ke-100 harus sama. SOP ini menjaga rasa, porsi, dan waktu antar tetap sama siapa pun yang membantu produksi.",
    "sections": [
     {
      "heading": "Resep standar: gram, bukan kira-kira",
      "bullets": [
       "Tulis tiap menu dalam gram dan hasil jadi (yield): mis. 1 resep pastel menghasilkan 25 buah ukuran ±40 gram.",
       "Timbang adonan/isian per buah di awal sampai tangan terbiasa; cek ulang tiap ganti bahan atau helper.",
       "Catat versi resep yang dipakai untuk pesanan berbayar — jangan eksperimen di pesanan pelanggan."
      ]
     },
     {
      "heading": "Contoh garis waktu: 50 box diantar jam 09.00",
      "bullets": [
       "H-1 sore: belanja bahan segar, buat isian pastel/risoles, cetak puding, siapkan box dan kemasan.",
       "H-1 malam: pastikan jumlah, alamat, jam antar, dan sisa pembayaran terkonfirmasi ke pemesan.",
       "Hari H 04.30–06.30: produksi kue yang harus segar (goreng/panggang/kukus) per batch.",
       "06.30–07.30: pendinginan singkat, cek kualitas, masukkan ke box per paket.",
       "07.30–08.00: hitung ulang jumlah box, foto hasil untuk bukti, siapkan uang kembalian bila pelunasan tunai.",
       "Berangkat cukup awal untuk tiba 15–30 menit sebelum jam acara."
      ],
      "note": "Sesuaikan jam dengan menu dan jarak antar. Prinsipnya: pekerjaan yang bisa dimajukan ke H-1 jangan dikerjakan pagi hari H."
     },
     {
      "heading": "Cek kualitas sebelum masuk box",
      "bullets": [
       "Rasa: cicipi satu dari tiap batch, bukan hanya batch pertama.",
       "Penampilan: ukuran seragam, tidak gosong, tidak bocor isiannya.",
       "Kelengkapan: isi sesuai paket, air mineral dan tisu tidak tertinggal — kesalahan paling sering justru di sini.",
       "Jumlah: hitung box dua kali oleh dua cara (per baris dan total), cocokkan dengan catatan pesanan."
      ]
     },
     {
      "heading": "Keamanan pangan dasar",
      "bullets": [
       "Cuci tangan sebelum produksi dan setelah memegang bahan mentah; rambut diikat, kuku pendek, luka ditutup.",
       "Pisahkan talenan/pisau bahan mentah (ayam, telur) dari makanan matang.",
       "Kue matang jangan dibiarkan terbuka berjam-jam; kemas setelah uap panas hilang supaya tidak lembap dan cepat basi.",
       "Tulis jam produksi di catatan pengantaran dan sampaikan ke pemesan batas aman konsumsi hari itu.",
       "Bahan yang ragu kualitasnya (bau, warna, tanggal) jangan dipakai — satu keracunan menghabiskan reputasi bertahun-tahun."
      ]
     }
    ],
    "documents": [
     "sop-produksi-batch-snack-box",
     "sop-keamanan-pangan-dapur"
    ],
    "checklist": [
     "Tulis resep standar dalam gram + hasil jadinya",
     "Susun garis waktu produksi H-1 sampai antar",
     "Uji coba 1 batch penuh & catat hasilnya",
     "Tetapkan cek kualitas sebelum masuk box"
    ]
   },
   {
    "title": "SOP Operasional Harian",
    "subtitle": "Jadwal harian, stok, dan pencatatan sederhana",
    "summary": "Operasional snack box berputar pada satu alur: chat masuk, pesanan terkunci, produksi, antar, catat. Bab ini membuat alur itu rapi supaya tidak ada pesanan tertukar atau pembayaran terlupa.",
    "sections": [
     {
      "heading": "Form pesanan: jangan terima pesanan setengah",
      "paragraphs": [
       "Setiap pesanan wajib lengkap sebelum masuk jadwal. Minta pemesan mengisi format ini lewat WhatsApp — format lengkapnya ada di dokumen Formulir Pesanan Snack Box yang dirujuk bab ini, dan urutan terima order sampai DP-nya mengikuti SOP Terima Pesanan & DP Snack Box di Bab 2:"
      ],
      "bullets": [
       "Nama & nomor WA pemesan",
       "Paket dan jumlah box",
       "Tanggal, jam tiba, dan alamat antar + patokan",
       "Catatan khusus (tanpa pedas, tanpa kacang, label acara, dsb.)",
       "DP yang sudah ditransfer dan sisa pelunasan"
      ]
     },
     {
      "heading": "Alur dari chat sampai antar",
      "bullets": [
       "Balas dengan ringkasan pesanan + total + DP, minta pemesan mengonfirmasi 'betul' sebelum kamu belanja.",
       "Catat pesanan di aplikasi kaki5 (menu paket dan pesanan masuk) supaya tidak tercecer di chat.",
       "H-1: konfirmasi ulang jumlah dan jam; belanja bahan segar; persiapan produksi.",
       "Hari H: produksi sesuai SOP Bab 5, antar, terima pelunasan, kirim ucapan terima kasih + minta testimoni singkat.",
       "Malamnya: rekap kas hari itu — pemasukan, belanja bahan, ongkir — sebelum lupa."
      ]
     },
     {
      "heading": "Kapasitas dan jadwal",
      "paragraphs": [
       "Tulis batas kapasitas harianmu (dari uji di Bab 3) dan hormati. Dua pesanan di jam yang sama hanya diterima kalau totalnya di bawah kapasitas dan rute antarnya masuk akal. Menolak dengan sopan sambil menawarkan jam/hari lain jauh lebih baik daripada dua-duanya terlambat."
      ]
     },
     {
      "heading": "Pembatalan dan komplain",
      "bullets": [
       "Pembatalan sebelum belanja: DP kembali penuh. Sesudah bahan dibeli: DP menutup bahan yang terpakai — sampaikan aturan ini saat pesanan dikunci, bukan saat masalah terjadi.",
       "Komplain rasa/jumlah: dengarkan, cek catatan produksi, ganti atau potong harga pesanan berikutnya bila memang kesalahanmu. Satu komplain yang ditangani baik sering jadi pelanggan paling setia.",
       "Catat setiap komplain dan penyebabnya; pola yang berulang adalah bahan perbaikan SOP."
      ]
     }
    ],
    "documents": [
     "formulir-pesanan-snack-box",
     "sop-pengemasan-pengantaran",
     "catatan-komplain-snack-box"
    ],
    "checklist": [
     "Siapkan format form pesanan WhatsApp",
     "Aktifkan aplikasi kaki5 & isi menu paketmu sendiri",
     "Tulis batas kapasitas produksi harian",
     "Biasakan rekap kas tiap selesai antar"
    ]
   },
   {
    "title": "Marketing & Order Pertama",
    "subtitle": "Script WA, cara dapat 10 pelanggan pertama",
    "summary": "Pelanggan snack box tidak datang dari iklan besar, tapi dari katalog yang jelas, tester yang tepat sasaran, dan tindak lanjut yang sopan. Bab ini berisi script dan jalur 10 pelanggan pertamamu.",
    "sections": [
     {
      "heading": "Katalog WhatsApp yang menjawab sebelum ditanya",
      "bullets": [
       "Foto tiap paket dalam box terbuka, terang, tanpa filter berlebihan — pembeli menilai dari foto ini.",
       "Isi paket, harga per box, minimal order, ongkir dan radius antar.",
       "Cara pesan: format form Bab 6, DP, dan batas waktu pemesanan (mis. H-2 untuk di atas 100 box).",
       "Testimoni singkat dan foto pengantaran acara sebelumnya (seizin pemesan)."
      ]
     },
     {
      "heading": "Script penawaran pertama",
      "paragraphs": [
       "Sesuaikan nama dan konteksnya, jangan kirim massal tanpa izin ke nomor yang tidak dikenal:",
       "“Assalamu’alaikum, Bu/Pak [nama]. Saya [nama], warga [lingkungan]. Saya membuka pesanan snack box rumahan untuk rapat/pengajian/acara — paket mulai [harga] per box, minimal [20] box, bisa antar pagi. Boleh saya kirim katalog dan contoh isinya? Kalau berkenan, saya antar tester 2 box minggu ini untuk dicicipi dulu, tanpa kewajiban pesan.”"
      ],
      "note": "Tester adalah biaya marketing: batasi jumlahnya per minggu dan catat siapa menerimanya serta tindak lanjutnya. Tester tanpa tindak lanjut hanya jadi kue gratis."
     },
     {
      "heading": "Jalur 10 pelanggan pertama",
      "bullets": [
       "Lingkungan sendiri: RT/RW, arisan, posyandu, pengajian terdekat — mulai dari acara yang kamu sendiri hadiri.",
       "Kantor/sekolah tempat kenalanmu bekerja: minta dikenalkan ke bagian umum/panitia, bukan sekadar titip brosur.",
       "Titip katalog fisik satu lembar di warung kopi, fotokopi dekat kampus, dan toko ATK — tempat panitia acara sering lewat.",
       "Status WhatsApp dan Instagram: foto produksi pagi dan pengantaran (tanpa menampilkan data pemesan) membangun bukti kamu aktif dan dipercaya."
      ]
     },
     {
      "heading": "Tindak lanjut dan repeat order",
      "bullets": [
       "2–3 hari setelah tester: tanya pendapat dan acara terdekat mereka; jangan menekan.",
       "Setelah pesanan pertama: ucapkan terima kasih, tanyakan apakah jumlah dan rasanya pas, lalu catat pola acara mereka (mis. pengajian tiap Jumat).",
       "Ingatkan pelanggan rutin menjelang jadwal biasanya dengan pesan singkat dan sopan — ini sumber order paling murah.",
       "Promo pembuka yang aman: gratis ongkir radius dekat atau add-on untuk pesanan pertama, bukan potong harga paket yang merusak patokan harga selamanya."
      ]
     }
    ],
    "documents": [
     "script-wa-snack-box"
    ],
    "checklist": [
     "Siapkan katalog WhatsApp + foto tiap paket",
     "Tawarkan ke 20 kontak pertama dengan script",
     "Catat penerima tester & tindak lanjutnya",
     "Catat sumber tiap order yang masuk"
    ]
   },
   {
    "title": "Sistem Manajemen & SDM",
    "subtitle": "Keuangan, stok, pelanggan, KPI mingguan, dan mengelola helper",
    "summary": "Usaha rumahan bocor bukan karena tidak laku, tapi karena uang usaha dan uang dapur tercampur — dan berantakan bukan karena resepnya, tapi karena orangnya tidak diatur. Bab ini memasang sistem sederhana: pisah uang, catat di kaki5, review angka tiap minggu, lalu manajemen SDM skala dapur rumahan: kapan mulai memakai helper, pembagian tugasnya, upahnya, pelatihannya, sampai serah terima bila helper berhenti. Tiga dokumen SDM yang dirujuk bab ini — Uraian Tugas & Pembagian Peran, Jadwal Kerja, Upah & Bonus, dan Checklist Pelatihan, Penilaian & Serah Terima Snack Box Rumahan — adalah alat kerjanya.",
    "sections": [
     {
      "heading": "Pisahkan uang sejak hari pertama",
      "bullets": [
       "Dompet/rekening khusus usaha: semua DP, pelunasan, dan belanja bahan lewat sini.",
       "Gaji pemilik diambil terjadwal (mis. mingguan) sebesar yang direncanakan, bukan mengambil sisa kas setiap hari.",
       "Belanja bahan untuk rumah jangan dibayar dari uang usaha — kalau terpaksa, catat sebagai pengambilan pemilik."
      ]
     },
     {
      "heading": "Yang dicatat di aplikasi kaki5",
      "bullets": [
       "Menu paket beserta harga jual dan modal per box, supaya margin tiap paket terbaca.",
       "Pesanan masuk: tanggal, jumlah, status DP/pelunasan.",
       "Pengeluaran belanja bahan per pesanan atau per minggu.",
       "Pelanggan rutin dan pola pesanannya."
      ]
     },
     {
      "heading": "KPI mingguan yang cukup dilihat 15 menit",
      "bullets": [
       "Total box terjual dan jumlah pesanan minggu ini vs target Bab 3.",
       "Rata-rata sisa margin per box — turun berarti HPP naik atau diskon kebanyakan.",
       "Persentase repeat order: makin tinggi, makin sehat bisnisnya.",
       "Pesanan ditolak karena kapasitas — sinyal kapan perlu helper/alat tambahan.",
       "Komplain dan penyebabnya."
      ]
     },
     {
      "heading": "Kapan menambah helper atau alat",
      "paragraphs": [
       "Tambah helper harian dulu (dibayar per pesanan besar) sebelum helper tetap. Tambah alat saat antrean produksi, bukan gengsi, yang membatasi. Setiap penambahan biaya tetap harus diuji: berapa box tambahan per bulan yang harus terjual untuk menutupnya? Kalau jawabannya di atas kapasitas realistismu, tunda.",
       "Sinyal waktunya memakai helper: kamu mulai menolak pesanan karena kapasitas, produksi pagi membuatmu kelelahan berhari-hari, atau kualitas mulai turun saat pesanan besar. Sinyal belum waktunya: pesanan masih sporadis dan margin per box belum menutup upah helper — perbaiki harga/paket dulu di Bab 2–3."
      ]
     },
     {
      "heading": "Manajemen SDM: dari kerja sendiri ke helper",
      "paragraphs": [
       "Skala snack box rumahan tidak butuh struktur karyawan rumit. Yang dibutuhkan pembagian peran yang tertulis supaya pesanan besar tidak bergantung pada ingatan dan tenaga satu orang. Pakai dokumen Uraian Tugas & Pembagian Peran Snack Box Rumahan untuk menulisnya:"
      ],
      "bullets": [
       "Pemilik/dapur utama memegang pesanan dan DP, belanja, resep, cek kualitas terakhir, dan kas — bagian yang menentukan reputasi tidak didelegasikan dulu.",
       "Helper produksi harian membantu persiapan dan produksi mengikuti resep gram; dipanggil pada hari pesanan besar, bukan digaji tetap sejak awal.",
       "Helper packing & antar menyusun isi box, menghitung dua kali, dan mengantar — tahap yang paling sering salah justru di sini.",
       "Aturan kerja ditulis sebelum mulai: jam masuk dihitung mundur dari jam box tiba, cara izin, larangan memakai bahan/alat usaha untuk pribadi, dan kewajiban melapor bila ada box salah atau komplain."
      ]
     },
     {
      "heading": "Upah, pelatihan, penilaian & serah terima helper",
      "bullets": [
       "Upah helper ditetapkan tertulis di dokumen Jadwal Kerja, Upah & Bonus Snack Box Rumahan: per hari produksi, per 50 box, atau per jam — dan masuk hitungan HPP per box, bukan diambil dari sisa yang tidak jelas.",
       "Bonus hanya untuk ukuran yang bisa dicek: box tepat waktu, isi tidak salah/kurang, dan tidak ada komplain pada pesanan yang dikerjakannya.",
       "Helper baru dilatih dari SOP tertulis memakai Checklist Pelatihan, Penilaian & Serah Terima: resep gram, keamanan pangan dapur, urutan batch, packing, dan sikap saat mengantar. Selama pelatihan, hasil kerjanya dicek sebelum sampai ke pelanggan.",
       "Penilaian sederhana tiap periode: box per jam, ketepatan antar, kesalahan isi/komplain per 100 box, kebersihan dapur, dan ketepatan jam masuk. Dibicarakan langsung, bukan disimpan sendiri.",
       "Bila helper berhenti, serah terima tertulis: resep dan daftar paket, pesanan berjalan, daftar pelanggan rutin tetap milik usaha, stok dihitung bersama, dan upah terakhir dicatat tanda terimanya. Ilmu dapur tidak boleh ikut hilang bersama orangnya."
      ],
      "note": "Dokumen yang dipakai di bagian ini: Uraian Tugas & Pembagian Peran Snack Box Rumahan, Jadwal Kerja, Upah & Bonus Snack Box Rumahan, dan Checklist Pelatihan, Penilaian & Serah Terima Snack Box Rumahan — ketiganya dirujuk di panel dokumen bab ini."
     }
    ],
    "documents": [
     "uraian-tugas-snack-box",
     "jadwal-upah-snack-box",
     "pelatihan-penilaian-serah-terima-snack-box"
    ],
    "checklist": [
     "Pisahkan dompet/rekening usaha dari pribadi",
     "Isi menu, harga, & modal per box di kaki5",
     "Tetapkan stok minimum bahan utama",
     "Review KPI tiap akhir minggu",
     "Susun pembagian peran, jadwal & upah helper memakai dokumen SDM bab ini"
    ]
   },
   {
    "title": "Target 30/60/90 Hari",
    "subtitle": "Milestone dan risiko yang harus diantisipasi",
    "summary": "Tiga bulan pertama adalah masa membuktikan pasar dan merapikan sistem, bukan masa mengejar semua pesanan. Bab ini memberi milestone bertahap dan pasangan risiko–pencegahannya.",
    "sections": [
     {
      "heading": "Milestone bertahap (sesuaikan dengan kapasitasmu)",
      "bullets": [
       "30 hari: katalog jadi, 10 calon pembeli terpetakan, pesanan uji pertama selesai dan dievaluasi, HPP terverifikasi dari belanja nyata.",
       "60 hari: minimal 2–3 pelanggan yang pesan lebih dari sekali, SOP produksi tidak lagi berubah-ubah, rekap kas berjalan tiap minggu.",
       "90 hari: mendekati target box per hari dari Bab 3 pada hari-hari produksi, tahu paket mana yang paling laku dan paling untung, keputusan helper/alat berdasarkan data penolakan pesanan."
      ],
      "note": "Milestone ini alat ukur kemajuan, bukan janji hasil. Pasar tiap lingkungan berbeda; yang penting arahnya naik dan angkanya kamu tahu."
     },
     {
      "heading": "Risiko utama dan pencegahannya",
      "bullets": [
       "Pesanan batal mendadak → DP 50%, konfirmasi H-1, aturan pembatalan tertulis di katalog.",
       "Harga bahan naik → HPP ditinjau berkala, supplier cadangan, komposisi disesuaikan tanpa mengurangi porsi diam-diam.",
       "Terlambat antar → kapasitas dihormati, garis waktu H-1, berangkat dengan cadangan waktu.",
       "Kualitas tidak konsisten → resep gram, cicip tiap batch, helper dilatih dari SOP tertulis.",
       "Kelelahan pemilik → batas pesanan per hari, helper harian untuk pesanan besar, hari libur terjadwal."
      ]
     },
     {
      "heading": "Batas evaluasi yang jujur",
      "paragraphs": [
       "Tetapkan sejak awal: berapa lama dan berapa modal uji yang kamu relakan. Contohnya, evaluasi serius di hari ke-90 — bila pesanan berulang belum terbentuk padahal penawaran dan tester sudah dijalankan, perbaiki paket/harga/sasaran sekali lagi atau berhenti dengan kerugian terbatas. Keputusan berdasarkan catatan, bukan perasaan."
      ]
     }
    ],
    "documents": [
     "catatan-komplain-snack-box"
    ],
    "checklist": [
     "Tulis target box & pelanggan 30/60/90 hari",
     "Siapkan pencegahan risiko utama",
     "Tentukan batas modal uji sebelum evaluasi ulang",
     "Jadwalkan evaluasi hari ke-90 dari sekarang"
    ]
   },
   {
    "title": "Checklist 30 Hari & Format Dasar",
    "subtitle": "Eksekusi sebulan pertama + format dasar siap salin",
    "summary": "Rangkuman eksekusi sebulan pertama minggu demi minggu, plus format dasar yang tinggal kamu salin: form pesanan, tabel HPP, daftar supplier, dan rekap mingguan.",
    "sections": [
     {
      "heading": "Minggu 1 — Riset & uji resep",
      "bullets": [
       "Audit 5 pesaing dan petakan 10 calon pembeli (Bab 1).",
       "Kunci 3 paket dan menu 4–6 item; tulis resep dalam gram.",
       "Produksi uji 50 box, catat waktu, HPP nyata, dan sisa bahan.",
       "Foto paket untuk katalog WhatsApp."
      ]
     },
     {
      "heading": "Minggu 2 — Penawaran pertama",
      "bullets": [
       "Kirim penawaran ke 20 kontak pertama dengan script Bab 7.",
       "Antar tester ke 3–4 calon paling potensial, catat tindak lanjutnya.",
       "Aktifkan kaki5: menu paket, harga, modal per box.",
       "Siapkan form pesanan dan aturan DP/ongkir tertulis."
      ]
     },
     {
      "heading": "Minggu 3 — Pesanan & evaluasi",
      "bullets": [
       "Jalankan pesanan pertama dengan SOP Bab 5–6, foto hasil dan minta testimoni.",
       "Rekap kas minggu ini; bandingkan HPP rencana vs nyata.",
       "Tindak lanjuti semua penerima tester yang belum membalas.",
       "Perbaiki satu hal terbesar dari evaluasi: rasa, harga, atau ketepatan waktu."
      ]
     },
     {
      "heading": "Minggu 4 — Repeat & rapikan sistem",
      "bullets": [
       "Ingatkan pelanggan acara rutin menjelang jadwalnya.",
       "Review KPI mingguan pertama (Bab 8) dan tetapkan target bulan kedua.",
       "Putuskan stok kemasan dan bahan kering untuk bulan berikutnya.",
       "Tulis SOP versi final dari cara kerja yang terbukti bulan ini."
      ]
     },
     {
      "heading": "Format dasar siap salin",
      "bullets": [
       "Form pesanan: Nama / Paket & jumlah / Tanggal & jam tiba / Alamat & patokan / Catatan khusus / DP & sisa.",
       "Tabel HPP per paket: Bahan / Kemasan / Lain-lain / Total HPP / Harga jual / Sisa margin.",
       "Daftar supplier: Bahan / Supplier utama & harga / Supplier cadangan & harga / Tanggal cek terakhir.",
       "Rekap mingguan: Box terjual / Pesanan / Repeat order / Rata-rata margin / Komplain / Pesanan ditolak."
      ],
      "note": "Salin format dasar ini ke catatan atau spreadsheet-mu. Perpustakaan SOP & dokumen operasional lengkap khusus Snack Box ada di paket Template SOP. Menu dan pesanan harian di aplikasi kaki5 kamu isi sendiri — tidak terisi otomatis dari blueprint ini."
     }
    ],
    "documents": [
     "formulir-pesanan-snack-box",
     "daftar-belanja-per-pesanan",
     "script-wa-snack-box"
    ],
    "checklist": [
     "Jalankan checklist minggu 1 (riset & uji resep)",
     "Jalankan checklist minggu 2 (penawaran pertama)",
     "Jalankan checklist minggu 3–4 (pesanan & repeat)",
     "Review bulan pertama & tetapkan target berikutnya"
    ]
   }
  ],
  "worksheet": [
   [
    {
     "checklistIndex": 0,
     "hint": "Isi 5 pesaing terdekat dari rumahmu. Harga mereka jadi pembanding harga paketmu di Bab 2 dan rekomendasi final di bab terakhir.",
     "fields": [
      {
       "key": "pesaing1_nama",
       "label": "Pesaing 1 — nama",
       "type": "text",
       "placeholder": "mis. Snack Box Bu Sari",
       "required": true
      },
      {
       "key": "pesaing1_isi",
       "label": "Pesaing 1 — isi paket",
       "type": "text",
       "placeholder": "mis. pastel, bolu, puding, air cup",
       "required": true
      },
      {
       "key": "pesaing1_harga",
       "label": "Pesaing 1 — harga",
       "type": "number",
       "unit": "Rp/box",
       "placeholder": "15000",
       "required": true
      },
      {
       "key": "pesaing1_min_order",
       "label": "Pesaing 1 — minimal order",
       "type": "number",
       "unit": "box",
       "placeholder": "30"
      },
      {
       "key": "pesaing1_catatan",
       "label": "Pesaing 1 — catatan",
       "type": "text",
       "placeholder": "Kelebihan / keluhan pembeli"
      },
      {
       "key": "pesaing2_nama",
       "label": "Pesaing 2 — nama",
       "type": "text",
       "placeholder": "mis. Snack Box Bu Sari",
       "required": true
      },
      {
       "key": "pesaing2_isi",
       "label": "Pesaing 2 — isi paket",
       "type": "text",
       "placeholder": "mis. pastel, bolu, puding, air cup",
       "required": true
      },
      {
       "key": "pesaing2_harga",
       "label": "Pesaing 2 — harga",
       "type": "number",
       "unit": "Rp/box",
       "placeholder": "15000",
       "required": true
      },
      {
       "key": "pesaing2_min_order",
       "label": "Pesaing 2 — minimal order",
       "type": "number",
       "unit": "box",
       "placeholder": "30"
      },
      {
       "key": "pesaing2_catatan",
       "label": "Pesaing 2 — catatan",
       "type": "text",
       "placeholder": "Kelebihan / keluhan pembeli"
      },
      {
       "key": "pesaing3_nama",
       "label": "Pesaing 3 — nama",
       "type": "text",
       "placeholder": "mis. Snack Box Bu Sari",
       "required": true
      },
      {
       "key": "pesaing3_isi",
       "label": "Pesaing 3 — isi paket",
       "type": "text",
       "placeholder": "mis. pastel, bolu, puding, air cup",
       "required": true
      },
      {
       "key": "pesaing3_harga",
       "label": "Pesaing 3 — harga",
       "type": "number",
       "unit": "Rp/box",
       "placeholder": "15000",
       "required": true
      },
      {
       "key": "pesaing3_min_order",
       "label": "Pesaing 3 — minimal order",
       "type": "number",
       "unit": "box",
       "placeholder": "30"
      },
      {
       "key": "pesaing3_catatan",
       "label": "Pesaing 3 — catatan",
       "type": "text",
       "placeholder": "Kelebihan / keluhan pembeli"
      },
      {
       "key": "pesaing4_nama",
       "label": "Pesaing 4 — nama",
       "type": "text",
       "placeholder": "mis. Snack Box Bu Sari",
       "required": true
      },
      {
       "key": "pesaing4_isi",
       "label": "Pesaing 4 — isi paket",
       "type": "text",
       "placeholder": "mis. pastel, bolu, puding, air cup",
       "required": true
      },
      {
       "key": "pesaing4_harga",
       "label": "Pesaing 4 — harga",
       "type": "number",
       "unit": "Rp/box",
       "placeholder": "15000",
       "required": true
      },
      {
       "key": "pesaing4_min_order",
       "label": "Pesaing 4 — minimal order",
       "type": "number",
       "unit": "box",
       "placeholder": "30"
      },
      {
       "key": "pesaing4_catatan",
       "label": "Pesaing 4 — catatan",
       "type": "text",
       "placeholder": "Kelebihan / keluhan pembeli"
      },
      {
       "key": "pesaing5_nama",
       "label": "Pesaing 5 — nama",
       "type": "text",
       "placeholder": "mis. Snack Box Bu Sari",
       "required": true
      },
      {
       "key": "pesaing5_isi",
       "label": "Pesaing 5 — isi paket",
       "type": "text",
       "placeholder": "mis. pastel, bolu, puding, air cup",
       "required": true
      },
      {
       "key": "pesaing5_harga",
       "label": "Pesaing 5 — harga",
       "type": "number",
       "unit": "Rp/box",
       "placeholder": "15000",
       "required": true
      },
      {
       "key": "pesaing5_min_order",
       "label": "Pesaing 5 — minimal order",
       "type": "number",
       "unit": "box",
       "placeholder": "30"
      },
      {
       "key": "pesaing5_catatan",
       "label": "Pesaing 5 — catatan",
       "type": "text",
       "placeholder": "Kelebihan / keluhan pembeli"
      }
     ],
     "competitors": true
    },
    {
     "checklistIndex": 1,
     "hint": "Satu baris satu calon pembeli: nama tempat + acara rutinnya.",
     "fields": [
      {
       "key": "calon_pembeli",
       "label": "10 calon pembeli radius 5 km",
       "type": "textarea",
       "placeholder": "mis.\nKantor kelurahan — rapat tiap Senin\nPengajian RT 04 — tiap Jumat\nSDN 01 — rapat guru bulanan",
       "required": true
      },
      {
       "key": "celah_pasar",
       "label": "Celah pasar yang kamu ambil",
       "type": "textarea",
       "placeholder": "mis. Pesanan kecil 20 box ditolak penjual besar; antar jam 6 pagi belum ada yang mau",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "hint": "Catat jawaban nyata calon pelanggan, bukan tebakan.",
     "fields": [
      {
       "key": "budget_pembeli",
       "label": "Budget per box yang disebut pembeli",
       "type": "number",
       "placeholder": "15000",
       "unit": "Rp/box",
       "required": true
      },
      {
       "key": "catatan_wawancara",
       "label": "Catatan tanya 10 calon pelanggan",
       "type": "textarea",
       "placeholder": "Acara paling sering, jumlah box biasanya, alasan kapok dengan penjual sebelumnya…",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "hint": "Siapa menerima tester, komentarnya, dan siapa yang bertanya harga/jadwal (sinyal beli).",
     "fields": [
      {
       "key": "hasil_tester",
       "label": "Hasil tester & sinyal beli",
       "type": "textarea",
       "placeholder": "mis. Bu Ani (pengajian) bilang pas, tanya harga untuk 40 box Jumat depan…",
       "required": true
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "hint": "Susun paketmu sendiri. Bandingkan harganya dengan harga pesaing yang kamu isi di Bab 1.",
     "fields": [
      {
       "key": "paket_hemat_isi",
       "label": "Paket Hemat — isi",
       "type": "text",
       "placeholder": "mis. pastel, bolu, air cup",
       "required": true
      },
      {
       "key": "paket_hemat_harga",
       "label": "Paket Hemat — harga",
       "type": "number",
       "placeholder": "12000",
       "unit": "Rp/box",
       "required": true
      },
      {
       "key": "paket_standar_isi",
       "label": "Paket Standar — isi (andalan)",
       "type": "text",
       "placeholder": "mis. risoles, bolu, puding, air cup",
       "required": true
      },
      {
       "key": "paket_standar_harga",
       "label": "Paket Standar — harga",
       "type": "number",
       "placeholder": "15000",
       "unit": "Rp/box",
       "required": true
      },
      {
       "key": "paket_premium_isi",
       "label": "Paket Premium — isi",
       "type": "text",
       "placeholder": "mis. 2 kue pilihan, buah, air botol",
       "required": true
      },
      {
       "key": "paket_premium_harga",
       "label": "Paket Premium — harga",
       "type": "number",
       "placeholder": "22000",
       "unit": "Rp/box",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Aturan main yang melindungi marginmu.",
     "fields": [
      {
       "key": "min_order",
       "label": "Minimal order",
       "type": "number",
       "placeholder": "20",
       "unit": "box",
       "required": true
      },
      {
       "key": "dp_persen",
       "label": "DP sebelum produksi",
       "type": "number",
       "placeholder": "50",
       "unit": "%",
       "required": true
      },
      {
       "key": "aturan_ongkir",
       "label": "Aturan ongkir",
       "type": "text",
       "placeholder": "mis. Gratis radius 2 km min. 30 box; selebihnya Rp10rb",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "fields": [
      {
       "key": "alasan_repeat",
       "label": "Alasan pelanggan beli berulang",
       "type": "textarea",
       "placeholder": "mis. Pengajian tiap Jumat & rapat kantor bulanan di calon pembeli Bab 1",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "fields": [
      {
       "key": "keputusan_lanjut",
       "label": "Keputusan lanjut / tunda + alasannya",
       "type": "textarea",
       "placeholder": "mis. Lanjut — 3 calon pembeli menyebut acara konkret bulan ini",
       "required": true
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "hint": "Angka modalmu sendiri — totalnya dihitung di rekomendasi final.",
     "fields": [
      {
       "key": "modal_alat",
       "label": "Modal alat wajib",
       "type": "number",
       "placeholder": "1800000",
       "unit": "Rp",
       "required": true
      },
      {
       "key": "modal_kemasan_awal",
       "label": "Stok awal kemasan",
       "type": "number",
       "placeholder": "300000",
       "unit": "Rp",
       "required": true
      },
      {
       "key": "modal_bahan_uji",
       "label": "Bahan uji resep & tester",
       "type": "number",
       "placeholder": "500000",
       "unit": "Rp",
       "required": true
      },
      {
       "key": "dana_cadangan",
       "label": "Dana cadangan operasional",
       "type": "number",
       "placeholder": "500000",
       "unit": "Rp",
       "required": true
      },
      {
       "key": "alat_menyusul",
       "label": "Alat menyusul (dari keuntungan)",
       "type": "text",
       "placeholder": "mis. Oven kedua, kulkas bahan"
      }
     ]
    },
    {
     "checklistIndex": 1,
     "fields": [
      {
       "key": "uji_kapasitas_menit",
       "label": "Uji 50 box — waktu produksi",
       "type": "number",
       "placeholder": "150",
       "unit": "menit",
       "required": true
      },
      {
       "key": "kapasitas_harian",
       "label": "Kapasitas jujur per hari",
       "type": "number",
       "placeholder": "100",
       "unit": "box/hari",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "hint": "HPP Paket Standar dari belanja nyatamu. Ini menggantikan angka contoh di materi.",
     "fields": [
      {
       "key": "hpp_bahan",
       "label": "Bahan kue & isian per box",
       "type": "number",
       "placeholder": "6500",
       "unit": "Rp/box",
       "required": true
      },
      {
       "key": "hpp_kemasan",
       "label": "Kemasan per box",
       "type": "number",
       "placeholder": "1500",
       "unit": "Rp/box",
       "required": true
      },
      {
       "key": "hpp_lain",
       "label": "Lain-lain per box (gas, transport, helper)",
       "type": "number",
       "placeholder": "1000",
       "unit": "Rp/box",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "fields": [
      {
       "key": "biaya_tetap_bulan",
       "label": "Biaya tetap per bulan",
       "type": "number",
       "placeholder": "600000",
       "unit": "Rp/bln",
       "required": true
      },
      {
       "key": "target_penghasilan",
       "label": "Target penghasilan pemilik",
       "type": "number",
       "placeholder": "3000000",
       "unit": "Rp/bln",
       "required": true
      },
      {
       "key": "hari_produksi",
       "label": "Hari produksi per bulan",
       "type": "number",
       "placeholder": "24",
       "unit": "hari",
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
       "label": "Menu inti 4–6 item",
       "type": "textarea",
       "placeholder": "mis. Pastel, risoles, bolu kukus, puding cokelat, agar buah",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "fields": [
      {
       "key": "supplier_utama",
       "label": "Supplier utama + harga patokan",
       "type": "textarea",
       "placeholder": "mis. Toko Bahan Kue Sinar — terigu Rp11rb/kg, telur Rp27rb/kg (cek 11 Des)",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "fields": [
      {
       "key": "stok_minimum",
       "label": "Stok minimum bahan kritis",
       "type": "textarea",
       "placeholder": "mis. Telur 5 kg, box 200 pcs, cup puding 200 pcs",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "fields": [
      {
       "key": "supplier_cadangan",
       "label": "Supplier cadangan telur & kemasan",
       "type": "textarea",
       "placeholder": "mis. Pasar pagi — lapak Pak Dedi (telur); Grosir Plastik Jaya (box)",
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
       "key": "resep_standar",
       "label": "Resep standar (gram + hasil jadi)",
       "type": "textarea",
       "placeholder": "mis. Pastel: 500 g terigu… jadi 25 buah ±40 g",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "fields": [
      {
       "key": "garis_waktu",
       "label": "Garis waktu H-1 sampai antar",
       "type": "textarea",
       "placeholder": "mis. H-1 sore belanja + isian; hari H 04.30 goreng; 07.30 packing; antar 08.30",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "fields": [
      {
       "key": "hasil_uji_batch",
       "label": "Hasil uji 1 batch penuh",
       "type": "textarea",
       "placeholder": "Waktu, sisa bahan, yang perlu diperbaiki…",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "fields": [
      {
       "key": "cek_kualitas",
       "label": "Cek kualitas sebelum masuk box",
       "type": "textarea",
       "placeholder": "mis. Cicip tiap batch, hitung box 2x, air + tisu tidak tertinggal",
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
       "key": "form_pesanan",
       "label": "Format form pesanan WhatsApp-mu",
       "type": "textarea",
       "placeholder": "Nama / Paket & jumlah / Tanggal & jam tiba / Alamat & patokan / Catatan / DP & sisa",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "fields": [
      {
       "key": "status_kaki5",
       "label": "Status aplikasi kaki5",
       "type": "text",
       "placeholder": "mis. Sudah aktif, menu 3 paket terisi",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "fields": [
      {
       "key": "batas_kapasitas",
       "label": "Batas kapasitas & wilayah antar",
       "type": "textarea",
       "placeholder": "mis. Maks 150 box/hari; antar radius 5 km; order besar masuk H-2",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "fields": [
      {
       "key": "rekap_kas",
       "label": "Cara rekap kas harianmu",
       "type": "text",
       "placeholder": "mis. Tiap malam catat pemasukan, belanja, ongkir di kaki5",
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
       "key": "katalog_wa",
       "label": "Katalog WhatsApp",
       "type": "textarea",
       "placeholder": "Foto paket, harga, min. order, ongkir, cara pesan — sudah siap / yang kurang…",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "fields": [
      {
       "key": "kontak_pertama",
       "label": "20 kontak pertama yang ditawari",
       "type": "textarea",
       "placeholder": "Satu baris satu kontak + tanggal ditawari",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "fields": [
      {
       "key": "penerima_tester",
       "label": "Penerima tester & tindak lanjut",
       "type": "textarea",
       "placeholder": "Nama, tanggal antar, tanggapan, tanggal follow-up",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "fields": [
      {
       "key": "sumber_order",
       "label": "Sumber tiap order masuk",
       "type": "textarea",
       "placeholder": "mis. 12 Des — pengajian RT 04, dari tester Bu Ani, 40 box Standar",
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
       "key": "rekening_usaha",
       "label": "Dompet/rekening usaha",
       "type": "text",
       "placeholder": "mis. E-wallet khusus usaha, terpisah dari dapur",
       "required": true
      },
      {
       "key": "gaji_pemilik",
       "label": "Gaji pemilik terjadwal",
       "type": "number",
       "placeholder": "750000",
       "unit": "Rp/minggu"
      }
     ]
    },
    {
     "checklistIndex": 1,
     "fields": [
      {
       "key": "menu_di_kaki5",
       "label": "Menu, harga & modal per box di kaki5",
       "type": "textarea",
       "placeholder": "Paket yang sudah terisi + modal per box-nya",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "fields": [
      {
       "key": "stok_minimum_mgmt",
       "label": "Stok minimum bahan utama (review)",
       "type": "textarea",
       "placeholder": "Sesuaikan dengan stok minimum Bab 4 setelah jalan",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "fields": [
      {
       "key": "kpi_mingguan",
       "label": "KPI minggu ini",
       "type": "textarea",
       "placeholder": "Box terjual / pesanan / repeat order / margin rata-rata / komplain",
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
       "key": "target_30",
       "label": "Target 30 hari",
       "type": "textarea",
       "placeholder": "mis. Katalog jadi, pesanan uji pertama selesai, HPP terverifikasi",
       "required": true
      },
      {
       "key": "target_60",
       "label": "Target 60 hari",
       "type": "textarea",
       "placeholder": "mis. 2–3 pelanggan repeat, SOP stabil",
       "required": true
      },
      {
       "key": "target_90",
       "label": "Target 90 hari",
       "type": "textarea",
       "placeholder": "mis. Mendekati target box/hari Bab 3",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "fields": [
      {
       "key": "pencegahan_risiko",
       "label": "Pencegahan risiko utamamu",
       "type": "textarea",
       "placeholder": "Batal mendadak, harga bahan naik, terlambat antar — pencegahanmu…",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "fields": [
      {
       "key": "batas_modal_uji",
       "label": "Batas modal uji sebelum evaluasi",
       "type": "number",
       "placeholder": "3000000",
       "unit": "Rp",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "fields": [
      {
       "key": "tanggal_evaluasi",
       "label": "Tanggal evaluasi hari ke-90",
       "type": "text",
       "placeholder": "mis. 10 Maret 2027",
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
       "key": "catatan_minggu1",
       "label": "Catatan minggu 1 (riset & uji resep)",
       "type": "textarea",
       "placeholder": "Yang sudah beres dan yang tertunda…"
      }
     ]
    },
    {
     "checklistIndex": 1,
     "fields": [
      {
       "key": "catatan_minggu2",
       "label": "Catatan minggu 2 (penawaran pertama)",
       "type": "textarea",
       "placeholder": "Kontak ditawari, tester terkirim, balasan…"
      }
     ]
    },
    {
     "checklistIndex": 2,
     "fields": [
      {
       "key": "catatan_minggu34",
       "label": "Catatan minggu 3–4 (pesanan & repeat)",
       "type": "textarea",
       "placeholder": "Pesanan jalan, testimoni, repeat order…"
      }
     ]
    },
    {
     "checklistIndex": 3,
     "fields": [
      {
       "key": "target_bulan_berikut",
       "label": "Target bulan berikutnya",
       "type": "textarea",
       "placeholder": "Berdasarkan review bulan pertama…"
      }
     ]
    }
   ]
  ],
  "sop": [
   {
    "id": "sop-terima-pesanan-dp",
    "category": "SOP pesanan",
    "title": "SOP Terima Pesanan & DP Snack Box",
    "purpose": "Memastikan setiap pesanan acara tercatat lengkap dan tidak diproduksi sebelum DP masuk, supaya dapur tidak menanggung risiko pembatalan mendadak.",
    "useWhen": "Dipakai setiap ada pesanan masuk lewat WhatsApp, telepon, atau datang langsung.",
    "sections": [
     {
      "heading": "Urutan terima pesanan",
      "items": [
       "Sapa pelanggan atas nama {{nama_usaha}}, tanyakan tanggal acara, jam box harus tiba, jumlah box, dan alamat pengantaran sebelum menawarkan paket.",
       "Cek kapasitas produksi tanggal itu di catatan pesanan; tolak atau tawarkan jam lain bila kuota box hari itu sudah penuh.",
       "Sebutkan paket yang tersedia, isi box, harga per box, minimal order, dan ongkir ke alamat pelanggan secara tertulis di WhatsApp.",
       "Minta DP sesuai aturanmu (tulis persennya di sini: ____%) sebelum belanja bahan; pesanan baru dikunci sesudah bukti transfer diterima.",
       "Kirim ringkasan pesanan tertulis dan minta pelanggan membalas setuju; ringkasan itu yang jadi patokan produksi.",
       "H-1 kirim konfirmasi ulang: jumlah box, jam tiba, alamat, sisa pembayaran, dan nama penerima di lokasi."
      ]
     },
     {
      "heading": "Aturan yang ditulis ke pelanggan",
      "items": [
       "Perubahan jumlah/isi terakhir diterima H-____ jam sebelum produksi; sesudah itu mengikuti kesediaan dapur.",
       "Pembatalan sesudah DP dan belanja bahan: DP dipakai menutup bahan yang sudah dibeli sesuai kesepakatan awal.",
       "Sisa pembayaran dilunasi saat box diterima, kecuali pelanggan rutin yang sudah disepakati temponya.",
       "Catatan alergi atau pantangan makanan wajib disampaikan saat pesan, bukan saat pengantaran."
      ]
     }
    ]
   },
   {
    "id": "formulir-pesanan-snack-box",
    "category": "Formulir",
    "title": "Formulir Pesanan Snack Box",
    "purpose": "Satu format isian untuk semua pesanan acara supaya tidak ada detail yang tercecer di chat: isi box, jam tiba, penerima, dan status DP.",
    "useWhen": "Diisi untuk setiap pesanan dan ditempel di dapur pada hari produksi.",
    "sections": [
     {
      "heading": "Isian pesanan",
      "items": [
       "Nama pemesan / instansi: __________________  No. WA: __________________",
       "Tanggal acara: ____________  Jam box tiba: ____________  Jumlah box: ________",
       "Paket dipilih: __________________  Isi per box: ______________________________",
       "Harga per box: Rp____________  Ongkir: Rp____________  Total: Rp____________",
       "DP diterima: Rp____________ tanggal ____________  Sisa: Rp____________",
       "Alamat antar + patokan: ______________________________________________________",
       "Nama penerima di lokasi + no. HP: ____________________________________________",
       "Catatan khusus (alergi, tanpa pedas, ucapan di box, dll.): ______________________"
      ]
     },
     {
      "heading": "Cek sebelum produksi",
      "items": [
       "DP sudah masuk dan bukti tersimpan.",
       "Jumlah box dan isi sesuai ringkasan yang disetujui pelanggan.",
       "Bahan dan kemasan untuk pesanan ini sudah dibelanja / tersedia di stok.",
       "Jadwal produksi dan jam berangkat antar sudah ditentukan."
      ]
     }
    ]
   },
   {
    "id": "sop-produksi-batch-snack-box",
    "category": "SOP produksi",
    "title": "SOP Produksi Snack Box per Batch Pesanan",
    "purpose": "Mengatur urutan produksi dari bahan mentah sampai box tertutup berdasarkan jam tiba, supaya kue basah tidak dibuat terlalu awal dan tidak terlambat.",
    "useWhen": "Dipakai setiap hari produksi, dihitung mundur dari jam box harus tiba.",
    "sections": [
     {
      "heading": "Hitung mundur dari jam tiba",
      "items": [
       "Tulis jam tiba, lalu tentukan jam berangkat antar, jam selesai packing, dan jam mulai produksi tiap item.",
       "Item yang tahan lama (kue kering, agar-agar cup) dibuat lebih dulu; gorengan dan kue basah dibuat paling akhir mendekati packing.",
       "Siapkan semua bahan dan kemasan per pesanan sebelum kompor menyala (mise en place), pisahkan per pesanan bila ada dua acara di hari yang sama.",
       "Produksi mengikuti resep gram yang sudah dikunci; perubahan takaran hanya boleh dicatat sebagai uji resep, bukan di pesanan pelanggan.",
       "Cicip satu pcs dari tiap batch; batch yang rasanya meleset tidak masuk box pelanggan."
      ]
     },
     {
      "heading": "Standar hasil sebelum packing",
      "items": [
       "Ukuran dan berat tiap item seragam sesuai patokan paket.",
       "Gorengan ditiriskan sampai tidak berminyak berlebihan; kue kukus tidak basah di permukaan.",
       "Item panas didinginkan dulu sebelum masuk box supaya box tidak lembap dan kue tidak cepat basi.",
       "Sisa produksi dan item gagal dicatat jumlahnya untuk evaluasi HPP, bukan dibuang diam-diam."
      ]
     }
    ]
   },
   {
    "id": "sop-keamanan-pangan-dapur",
    "category": "SOP kebersihan",
    "title": "SOP Kebersihan & Keamanan Pangan Dapur Rumahan",
    "purpose": "Menjaga dapur rumah tetap layak produksi makanan pesanan: tangan, alat, bahan mentah, dan pemisahan bahan mentah dari makanan jadi.",
    "useWhen": "Checklist harian sebelum produksi dan sesudah selesai.",
    "sections": [
     {
      "heading": "Sebelum produksi",
      "items": [
       "Cuci tangan dengan sabun, ikat rambut, lepas perhiasan tangan, dan pakai celemek bersih.",
       "Lap meja kerja dan pastikan talenan, pisau, dan wadah bersih; pisahkan alat untuk bahan mentah dan makanan jadi.",
       "Cek bahan: telur, santan, daging/ayam, dan sayur dalam keadaan segar; bahan berbau atau berubah warna tidak dipakai.",
       "Bahan mentah disimpan terpisah dari kue jadi; bahan beku dicairkan di kulkas atau air mengalir, bukan dibiarkan di suhu ruang berjam-jam."
      ]
     },
     {
      "heading": "Selama & sesudah produksi",
      "items": [
       "Makanan jadi tidak disentuh tangan kosong; pakai sarung tangan sekali pakai atau penjepit.",
       "Sampah kulit telur dan sisa bahan langsung masuk tempat sampah tertutup, tidak menumpuk di meja.",
       "Air cucian alat diganti bila sudah keruh; spons dan lap dapur dicuci/dijemur setiap hari.",
       "Selesai produksi: kompor dan oven dimatikan, bahan sisa diberi label tanggal, dapur dibersihkan sebelum pesanan berikutnya."
      ]
     }
    ]
   },
   {
    "id": "daftar-belanja-per-pesanan",
    "category": "Dokumen belanja",
    "title": "Daftar Belanja Bahan per Pesanan",
    "purpose": "Menerjemahkan jumlah box menjadi kebutuhan bahan dan kemasan supaya belanja tidak kurang di tengah produksi dan tidak berlebih sampai terbuang.",
    "useWhen": "Diisi sesudah DP masuk, sebelum belanja ke pasar/supplier.",
    "sections": [
     {
      "heading": "Format daftar belanja",
      "items": [
       "Pesanan: ____________ box paket ____________ untuk tanggal ____________.",
       "Bahan | Kebutuhan | Stok di dapur | Harus beli | Supplier | Harga satuan | Subtotal.",
       "Kemasan | Box | Cup | Plastik | Sendok/tisu | Stiker/ucapan | Jumlah | Subtotal.",
       "Total belanja pesanan ini: Rp____________ dibandingkan jatah HPP: Rp____________."
      ]
     },
     {
      "heading": "Aturan belanja",
      "items": [
       "Belanja bahan segar (telur, sayur, santan, isian) sedekat mungkin dengan hari produksi.",
       "Bahan kering dan kemasan dibeli sekaligus untuk beberapa pesanan bila harga grosirnya lebih murah, lalu dicatat ke kartu stok.",
       "Harga bahan yang naik di atas patokan HPP dicatat dan dilaporkan untuk peninjauan harga paket, bukan dikurangi porsinya diam-diam.",
       "Simpan nota belanja per pesanan sampai pesanan selesai dan dibayar lunas."
      ]
     }
    ]
   },
   {
    "id": "kartu-stok-snack-box",
    "category": "Kartu stok",
    "title": "Kartu Stok Bahan & Kemasan Snack Box",
    "purpose": "Mencatat keluar-masuk bahan kering dan kemasan supaya stok box/cup tidak habis saat pesanan besar datang dan bahan tidak kedaluwarsa di lemari.",
    "useWhen": "Diperbarui setiap belanja dan setiap selesai produksi.",
    "sections": [
     {
      "heading": "Format kartu stok",
      "items": [
       "Nama bahan/kemasan: __________________  Satuan: ________  Stok minimum: ________",
       "Tanggal | Masuk | Keluar untuk pesanan | Sisa | Tanggal kedaluwarsa | Keterangan.",
       "Satu kartu untuk satu bahan: tepung, gula, minyak, box, cup agar, plastik, dan seterusnya."
      ]
     },
     {
      "heading": "Aturan stok",
      "items": [
       "Bahan yang masuk lebih dulu dipakai lebih dulu (FIFO), terutama yang ada tanggal kedaluwarsanya.",
       "Stok menyentuh batas minimum langsung masuk daftar belanja berikutnya, tidak menunggu habis.",
       "Kemasan dihitung per pesanan besar; kekurangan box adalah kegagalan produksi yang paling mudah dicegah.",
       "Stok opname bahan kering dan kemasan dilakukan seminggu sekali bersamaan rekap pesanan."
      ]
     }
    ]
   },
   {
    "id": "sop-pengemasan-pengantaran",
    "category": "SOP pengantaran",
    "title": "SOP Pengemasan & Pengantaran Snack Box",
    "purpose": "Memastikan box sampai utuh, rapi, dan tepat waktu: isi tidak tertukar antar pesanan dan penerima jelas di lokasi acara.",
    "useWhen": "Dipakai dari mulai packing sampai box diserahkan ke penerima.",
    "sections": [
     {
      "heading": "Pengemasan",
      "items": [
       "Susun isi box dengan urutan yang sama di semua box; item berkuah/berminyak dibungkus terpisah.",
       "Hitung box dua kali: saat packing dan saat dimasukkan ke kardus/keranjang antar; cocokkan dengan formulir pesanan.",
       "Tulis nama pemesan dan jumlah box di luar kardus antar, terutama bila ada dua pengantaran di jam berdekatan.",
       "Susun box rata, tidak ditumpuk melebihi batas aman, dan ganjal supaya tidak bergeser di perjalanan."
      ]
     },
     {
      "heading": "Pengantaran",
      "items": [
       "Berangkat dengan cadangan waktu dari estimasi perjalanan; kabari pelanggan saat berangkat dan perkiraan tiba.",
       "Serahkan ke nama penerima di formulir, sebutkan jumlah box, dan minta konfirmasi penerimaan.",
       "Sisa pembayaran ditagih sesuai kesepakatan; pembayaran diterima dicatat di formulir pesanan.",
       "Foto box di lokasi bila pelanggan tidak di tempat, kirim ke WA pemesan sebagai bukti serah terima."
      ]
     }
    ]
   },
   {
    "id": "script-wa-snack-box",
    "category": "Script WhatsApp",
    "title": "Script WhatsApp Penawaran, Konfirmasi & Follow-up",
    "purpose": "Contoh pesan siap sesuaikan untuk menawarkan paket ke kantor/sekolah/masjid, mengonfirmasi pesanan, dan menindaklanjuti tester.",
    "useWhen": "Dipakai saat penawaran pertama, konfirmasi H-1, dan follow-up sesudah tester/acara.",
    "sections": [
     {
      "heading": "Penawaran pertama",
      "items": [
       "Halo Kak, saya dari {{nama_usaha}}. Kami menyediakan snack box untuk rapat, pengajian, dan acara kantor mulai Rp________/box, isi ________. Minimal order ________ box, bisa antar ke area {{alamat}}. Boleh saya kirimkan daftar paket dan fotonya?",
       "Untuk acara rutin mingguan/bulanan ada harga khusus dan jadwal tetap, jadi Kakak tidak perlu pesan ulang tiap kali."
      ]
     },
     {
      "heading": "Konfirmasi & follow-up",
      "items": [
       "Konfirmasi H-1: Halo Kak, mengingatkan pesanan besok ________ box paket ________ tiba pukul ________ di ____________. Sisa pembayaran Rp________. Mohon konfirmasi nama penerima di lokasi ya Kak. Terima kasih — {{nama_usaha}} ({{wa}}).",
       "Sesudah acara: Terima kasih sudah pesan di {{nama_usaha}} Kak. Bagaimana isi dan rasanya? Masukan Kakak membantu kami menjaga kualitas. Untuk acara berikutnya, jadwal Kakak bisa kami catat supaya tidak kehabisan kuota produksi.",
       "Follow-up tester: Halo Kak, tester snack box kemarin sudah dicoba? Paket yang kemarin itu Rp________/box. Kalau cocok, kami siap bantu untuk acara terdekat Kakak."
      ]
     }
    ]
   },
   {
    "id": "catatan-komplain-snack-box",
    "category": "Dokumen komplain",
    "title": "Catatan Komplain & Pesanan Bermasalah",
    "purpose": "Mencatat setiap komplain snack box beserta penyebab dan penyelesaiannya supaya kesalahan yang sama tidak terulang di pesanan berikutnya.",
    "useWhen": "Diisi setiap ada komplain, keterlambatan, atau pesanan batal.",
    "sections": [
     {
      "heading": "Format catatan",
      "items": [
       "Tanggal pesanan: ____________  Pemesan: __________________  Jumlah box: ________",
       "Masalah: terlambat / isi kurang / rasa / box rusak / pembatalan / lainnya: ____________",
       "Penyebab menurut dapur: ______________________________________________________",
       "Penyelesaian ke pelanggan: ganti / potongan harga / refund sebagian / permintaan maaf: ____________",
       "Biaya penyelesaian: Rp____________  Ditanggung: usaha / helper / kurir."
      ]
     },
     {
      "heading": "Tindak lanjut",
      "items": [
       "Komplain yang sama muncul dua kali berarti SOP-nya yang diperbaiki, bukan orangnya yang disalahkan.",
       "Pelanggan yang komplainnya diselesaikan dengan baik dihubungi lagi untuk acara berikutnya.",
       "Rekap komplain dibaca bersamaan rekap mingguan: jumlah komplain per 100 box jadi angka kualitas dapur."
      ]
     }
    ]
   },
   {
    "id": "uraian-tugas-snack-box",
    "category": "Dokumen SDM",
    "title": "Uraian Tugas & Pembagian Peran Snack Box Rumahan",
    "purpose": "Menulis siapa mengerjakan apa di Snack Box Rumahan {{nama_usaha}} supaya pekerjaan tidak bergantung pada ingatan pemilik dan orang baru tahu batas tugasnya sejak hari pertama.",
    "useWhen": "Dipakai saat mulai memakai helper/karyawan pertama, saat menambah posisi, dan ditempel/dibacakan ulang bila pembagian tugas mulai tumpang tindih.",
    "sections": [
     {
      "heading": "Peran dan tanggung jawab",
      "items": [
       "Pemilik / dapur utama: menerima pesanan dan DP, menentukan paket dan harga, belanja bahan, memimpin produksi, cek kualitas terakhir, dan memegang kas usaha.",
       "Helper produksi harian: membantu persiapan bahan, membentuk/menggoreng/mengukus mengikuti resep gram, dan membersihkan dapur sesudah produksi. Dipanggil pada hari ada pesanan besar.",
       "Helper packing & antar: menyusun isi box sesuai paket, menghitung box dua kali, menyiapkan kardus antar, dan mengantar/menemani pengantaran bila pemilik tetap di dapur.",
       "Satu orang boleh merangkap helper produksi dan packing pada pesanan kecil; perangkapan ditulis supaya tidak ada tahap yang terlewat."
      ]
     },
     {
      "heading": "Aturan kerja yang disepakati di awal",
      "items": [
       "Jam masuk, jam pulang, hari libur, dan cara izin tidak masuk ditulis sebelum mulai bekerja; izin mendadak dikabari ke {{wa}} sesegera mungkin.",
       "Uang usaha, stok, dan alat tidak dipakai untuk keperluan pribadi tanpa izin dan catatan.",
       "Masalah dengan pelanggan, barang rusak/hilang, dan selisih kas dilaporkan hari itu juga, bukan ditutup sendiri.",
       "Kesepakatan kerja sederhana ditandatangani dua pihak: nama, posisi, dasar upah, jam kerja, dan tanggal mulai. Sesuaikan isinya dengan ketentuan ketenagakerjaan yang berlaku di daerahmu."
      ]
     },
     {
      "heading": "Data helper/karyawan",
      "items": [
       "Nama lengkap: __________________  No. WA aktif: __________________",
       "Alamat tinggal: ______________________________________________________",
       "Kontak darurat (nama + hubungan + no. HP): ______________________________",
       "Posisi: __________________  Tanggal mulai: ____________  Dasar upah: ____________",
       "Catatan keahlian/pengalaman sebelumnya: __________________________________"
      ]
     }
    ]
   },
   {
    "id": "jadwal-upah-snack-box",
    "category": "Dokumen SDM",
    "title": "Jadwal Kerja, Upah & Bonus Snack Box Rumahan",
    "purpose": "Mengatur jadwal kerja, dasar upah, dan bonus Snack Box Rumahan secara tertulis supaya upah masuk hitungan biaya usaha dan tidak jadi sumber salah paham.",
    "useWhen": "Diisi sebelum helper/karyawan mulai, ditinjau ulang saat volume usaha berubah, dan dipakai tiap periode pembayaran upah.",
    "sections": [
     {
      "heading": "Pola jadwal kerja",
      "items": [
       "Jadwal mengikuti pesanan, bukan jam kantor: jam masuk helper dihitung mundur dari jam box harus tiba (lihat SOP Produksi per Batch).",
       "Helper harian dikabari minimal H-1: tanggal, jam masuk, perkiraan jam selesai, jumlah box, dan tugasnya hari itu.",
       "Pesanan pagi berarti helper masuk lebih awal; sepakati batas jam masuk paling pagi dan kompensasinya sejak awal.",
       "Catat kehadiran per hari produksi: nama, jam masuk–pulang, jumlah box yang dikerjakan."
      ]
     },
     {
      "heading": "Dasar upah dan pembayaran",
      "items": [
       "Dasar upah helper (pilih satu dan tulis): per hari produksi Rp________ / per 50 box Rp________ / per jam Rp________.",
       "Upah helper masuk hitungan HPP per box sebagai biaya tenaga; pesanan yang memakai helper tidak boleh dihargai sama persis dengan pesanan dikerjakan sendiri tanpa menghitungnya.",
       "Pembayaran upah: sesudah pesanan selesai dan pelunasan pelanggan diterima, atau mingguan setiap hari ________. Tulis pilihannya.",
       "Uang makan/transport helper antar: Rp________ per hari antar, dibayar terpisah dari upah produksi."
      ]
     },
     {
      "heading": "Bonus dan catatan pembayaran",
      "items": [
       "Bonus Rp________ per periode bila box selesai tepat waktu, tidak ada isi box yang salah/kurang, dan tidak ada komplain pelanggan pada pesanan yang dikerjakannya.",
       "Bonus dihitung dari catatan yang bisa dicek dua pihak (rekap kas, catatan produksi/penjualan, catatan komplain), bukan dari perasaan.",
       "Catatan pembayaran: tanggal | nama | periode/jumlah kerja | upah | bonus | potongan (bila ada, sebutkan alasannya) | total diterima | tanda tangan penerima.",
       "Keterlambatan pembayaran upah dikabari sebelum tanggalnya beserta tanggal pengganti; upah yang sering telat membuat orang bagus pergi lebih dulu."
      ]
     }
    ]
   },
   {
    "id": "pelatihan-penilaian-serah-terima-snack-box",
    "category": "Dokumen SDM",
    "title": "Checklist Pelatihan, Penilaian & Serah Terima Snack Box Rumahan",
    "purpose": "Memastikan helper/karyawan baru Snack Box Rumahan dilatih dari SOP tertulis, dinilai dari ukuran yang jelas, dan menyerahkan pekerjaan dengan rapi bila berhenti — supaya ilmu usaha tidak ikut hilang bersama orangnya.",
    "useWhen": "Dipakai pada minggu pertama orang baru, penilaian berkala (mingguan/bulanan), dan hari terakhir bila helper/karyawan berhenti.",
    "sections": [
     {
      "heading": "Pelatihan orang baru (centang bila sudah bisa sendiri)",
      "items": [
       "Resep standar dalam gram dan cara menimbang adonan/isian per buah sampai ukuran seragam.",
       "SOP Kebersihan & Keamanan Pangan Dapur Rumahan: cuci tangan, pisah bahan mentah–matang, makanan jadi tidak disentuh tangan kosong.",
       "Urutan produksi per batch dan cek kualitas sebelum packing (cicip satu dari tiap batch).",
       "Cara menyusun isi box per paket, menghitung box dua kali, dan menulis nama pemesan di kardus antar.",
       "Sikap saat mengantar: menyerahkan ke nama penerima, menyebutkan jumlah box, dan mengonfirmasi penerimaan.",
       "Selama pelatihan, pekerjaan orang baru dicek pemilik sebelum sampai ke pelanggan; masa pelatihan ________ hari/minggu dengan upah pelatihan Rp________."
      ]
     },
     {
      "heading": "Penilaian berkala",
      "items": [
       "Box selesai per jam produksi dibanding patokan kapasitas dapur. Nilai: baik / cukup / perlu perbaikan — catatan: ____________",
       "Ketepatan jam antar pada pesanan yang dibantu/diantarkan. Nilai: baik / cukup / perlu perbaikan — catatan: ____________",
       "Jumlah kesalahan isi box, box rusak, dan komplain per 100 box. Nilai: baik / cukup / perlu perbaikan — catatan: ____________",
       "Kebersihan dapur sesudah produksi dan ketepatan jam masuk yang disepakati. Nilai: baik / cukup / perlu perbaikan — catatan: ____________",
       "Hasil penilaian dibicarakan langsung dengan orangnya: yang sudah baik dipertahankan, yang kurang diberi target dan batas waktu perbaikan yang jelas.",
       "Penilaian yang sama buruknya berulang sesudah dilatih ulang berarti posisinya yang tidak cocok; putuskan dengan data catatan, bukan emosi."
      ]
     },
     {
      "heading": "Serah terima bila berhenti",
      "items": [
       "Resep standar, daftar paket dan harga, serta catatan pesanan berjalan diserahkan tertulis, bukan hanya di kepala helper.",
       "Daftar pelanggan rutin dan jadwal acara mereka tetap milik usaha {{nama_usaha}}; helper tidak membawa daftar itu untuk usaha sendiri.",
       "Stok bahan dan kemasan dihitung bersama; kunci dapur/rumah yang pernah dipegang dikembalikan.",
       "Upah dan bonus terakhir dihitung sampai hari kerja terakhir dan dicatat tanda terimanya.",
       "Tanggal berhenti dan alasan (bila disampaikan) dicatat; hubungan baik dijaga karena helper/karyawan lama sering jadi sumber rekomendasi pengganti."
      ]
     }
    ]
   }
  ],
  "headline": "Dokumen dapur pesanan, dari DP sampai box tiba",
  "intro": "Set dokumen Snack Box mengikuti alur pesanan acara: terima order dan DP, belanja bahan per pesanan, produksi per batch, pengemasan, pengantaran, sampai menangani komplain. Ini dokumen operasional di luar kaki5 — menu dan pesanan di aplikasi tetap kamu isi sendiri. Set ini dilengkapi dokumen SDM dapur pesanan: uraian tugas pemilik–helper produksi–helper packing/antar, jadwal berbasis pesanan dan upah helper, serta pelatihan–penilaian–serah terima helper.",
  "coreIntro": "Set dokumen Snack Box mengikuti alur pesanan acara: terima order dan DP, belanja bahan per pesanan, produksi per batch, pengemasan, pengantaran, sampai menangani komplain. Ini dokumen operasional di luar kaki5 — menu dan pesanan di aplikasi tetap kamu isi sendiri.",
  "sdmIntro": "Set ini dilengkapi dokumen SDM dapur pesanan: uraian tugas pemilik–helper produksi–helper packing/antar, jadwal berbasis pesanan dan upah helper, serta pelatihan–penilaian–serah terima helper."
 },
 "dimsum-frozen": {
  "chapters": [
   {
    "title": "Pasar Dua Jalur",
    "subtitle": "Pembeli kukus siap makan dan reseller frozen itu beda kebutuhan",
    "summary": "Dimsum frozen hidup dari dua jalur sekaligus: pembeli yang mau langsung makan dan reseller yang butuh stok tahan simpan. Bab ini memetakan keduanya di sekitarmu — siapa yang beli per porsi, siapa yang sanggup ambil per pack secara rutin, dan harga pesaing di tiap jalur sebelum kamu produksi batch pertama.",
    "sections": [
     {
      "heading": "Satu adonan, dua pembeli yang beda",
      "paragraphs": [
       "Jalur kukus menjual makanan siap makan: pembeli lapar, pesan per porsi, makan hari itu juga. Jalur frozen menjual stok: reseller dan pembeli rumahan butuh pack yang bisa disimpan di freezer lalu dikukus kapan perlu.",
       "Cara menilai harganya juga beda. Pembeli kukus membandingkan porsimu dengan jajanan siap makan di sekitarnya. Reseller membandingkan harga pack-mu dengan produsen frozen lain, lalu menghitung sisa untuk dirinya. Kalau dua jalur ini dipaksa satu harga, biasanya salah satu bocor: porsi kukus kemurahan, atau pack reseller kemahalan sampai tidak ada yang mau ambil. Karena itu harga, kemasan, dan cara menawarkan dua jalur ini dipisah sejak awal — dibahas di Bab 2 dan Bab 7."
      ],
      "bullets": [
       "Kukus: sisa per porsi lebih tebal, tapi penjualan berhenti saat kamu berhenti mengukus hari itu.",
       "Frozen/reseller: sisa per pack lebih tipis, tapi satu order bisa mengambil banyak pack sekaligus dan produksi bisa dijadwalkan per batch.",
       "Kombinasi keduanya yang membuat usaha ini menarik: kukus untuk uang harian dan tester rasa, frozen untuk volume."
      ]
     },
     {
      "heading": "Petakan pembeli kukus di sekitarmu",
      "paragraphs": [
       "Mulai dari radius dekat rumah, karena dimsum kukus paling enak dimakan hangat dan ongkir jauh memakan sisa per porsi. Kelilingi lingkunganmu dan catat titik orang lapar berkumpul:"
      ],
      "bullets": [
       "Kos, kontrakan, dan perumahan — pembeli sore–malam yang pesan lewat WhatsApp.",
       "Kantor, sekolah, dan kampus — jam istirahat dan pesanan rombongan.",
       "Pengajian, arisan, dan acara RT — pesanan jumlah sedang yang berulang di hari yang sama.",
       "Warung kopi dan kedai minuman — dimsum kukus jadi pendamping tanpa dapur besar.",
       "Catat jam ramainya: pembeli kukus datang di jam lapar, bukan sepanjang hari. Jadwal kukusmu mengikuti jam itu (Bab 8)."
      ]
     },
     {
      "heading": "Petakan calon reseller yang sanggup rutin",
      "bullets": [
       "Toko frozen food dan agen nugget/es krim — sudah punya freezer dan pembeli frozen, tinggal menambah varian.",
       "Kantin sekolah, kampus, dan kantor — butuh stok yang tinggal kukus saat jam istirahat.",
       "Penjual online dan grup WhatsApp perumahan — biasanya mulai dari pack sedikit untuk dijual lagi ke tetangga.",
       "Untuk tiap calon catat: punya freezer atau tidak, dimsum apa yang sekarang dijual, harga pack-nya, berapa pack kira-kira habis seminggu, dan siapa yang memutuskan belanja.",
       "Bedakan reseller coba-coba dan reseller rutin. Yang rutin menyebut jumlah pack dan jadwal ambil yang konkret; yang coba-coba hanya bertanya harga lalu hilang. Kejar yang pertama, layani yang kedua tanpa mengunci stokmu."
      ]
     },
     {
      "heading": "Catat harga pesaing, lalu uji dengan tester",
      "paragraphs": [
       "Sebelum produksi batch pertama, buat satu tabel sederhana: pesaing kukus (harga per porsi, isi berapa pcs, saus apa) dan pesaing frozen (harga per pack, isi berapa pcs, merek/produsennya). Angka di tabelmu sendiri inilah patokan daerahmu — blueprint ini hanya memberi contoh hitungan dari preset kalkulator, bukan harga pasar daerahmu.",
       "Sesudah itu bagi tester kukus ke calon pembeli dan calon reseller, dengan pertanyaan yang berbeda: pembeli kukus ditanya harga porsi yang wajar menurut mereka, calon reseller ditanya harga pack dan minimal order yang sanggup mereka ambil. Catat juga keluhan mereka soal dimsum yang sekarang dijual — kulit keras setelah beku, isi menyusut, saus tidak enak, stok sering kosong. Di situlah celahmu. Cara menawarkan dan menindaklanjuti tester memakai dokumen Script WhatsApp Eceran, Reseller & Komplain yang dirujuk bab ini."
      ],
      "note": "Tanda lanjut yang sehat: ada calon reseller yang menyebut jumlah pack konkret untuk uji jual, dan pembeli kukus yang mau pesan lagi. Kalau semua jawaban masih 'nanti ya', perbaiki rasa, ukuran, atau harga dulu sebelum membeli freezer besar."
     }
    ],
    "documents": [
     "script-wa-dimsum"
    ],
    "checklist": [
     "Daftar pesaing dimsum kukus dan frozen terdekat beserta harganya",
     "Petakan calon reseller: toko frozen, kantin, dan penjual online sekitar",
     "Bagikan tester kukus dan catat siapa yang bertanya harga pack frozen",
     "Pisahkan daftar calon pembeli kukus dan calon reseller, tandai 5 target pertama tiap jalur",
     "Catat harga pesaing per porsi kukus dan per pack frozen dalam satu tabel"
    ]
   },
   {
    "title": "Menu, Kemasan & Harga Dua Jalur",
    "subtitle": "Varian inti, isi pack, harga eceran vs harga reseller",
    "summary": "Menu ramping lebih mudah konsisten: siomay ayam-udang sebagai andalan, hakau dan lumpia kulit tahu sebagai pelengkap. Bab ini menyusun isi pack frozen, saus pendamping, minimal order reseller, dan selisih harga eceran–reseller yang tetap menyisakan margin untukmu.",
    "sections": [
     {
      "heading": "Tiga varian inti, jangan lebih dulu",
      "bullets": [
       "Siomay ayam-udang — andalan utama. Bahan dan adonannya jadi patokan semua hitungan contoh di blueprint ini.",
       "Hakau udang — varian yang udangnya lebih terasa, untuk pembeli yang mau bayar lebih. Harganya memang di atas siomay karena bahannya lebih mahal; hitung HPP-nya sendiri, jangan disamakan.",
       "Lumpia kulit tahu — pelengkap tekstur untuk pembeli yang bosan siomay, dan adonannya bisa berbagi bahan dengan siomay.",
       "Saus pendamping: saus sambal dimsum dan/atau chili oil dalam sachet atau cup kecil. Saus yang enak sering jadi alasan pembeli kembali, jadi takaran dan biayanya ikut distandarkan, bukan asal tuang."
      ],
      "paragraphs": [
       "Tiga varian cukup untuk mulai. Setiap varian tambahan membagi ruang freezer, menambah label, dan menambah risiko stok sepi menumpuk sampai kedaluwarsa. Varian baru ditambah dari data penjualan di Bab 8, bukan karena bosan dengan menu sendiri."
      ]
     },
     {
      "heading": "Isi porsi, isi pack, dan kemasannya",
      "paragraphs": [
       "Contoh susunan yang dipakai di seluruh hitungan blueprint ini: satu porsi kukus isi 5 pcs + saus, dan satu pack frozen isi 10 pcs + saus. Pack isi 10 berarti dua porsi — susunan ini dipilih supaya harga dua jalur gampang dibandingkan. Kamu boleh memakai isi lain (mis. pack isi 20), asal HPP dan harganya dihitung ulang dengan cara yang sama di Bab 3."
      ],
      "bullets": [
       "Pack frozen: plastik vacuum khusus makanan yang tersegel rapat, label berisi varian, isi, berat bersih, tanggal produksi, dan tanggal baik digunakan (format label di Bab 5).",
       "Porsi kukus: wadah tahan panas yang tidak membuat dimsum lembap, saus dipisah supaya kulit tidak basah di perjalanan.",
       "Foto katalog harus sama dengan isi aslinya: jumlah pcs, ukuran, dan saus yang didapat. Foto yang melebih-lebihkan adalah sumber komplain yang paling mudah dicegah."
      ]
     },
     {
      "heading": "Harga dua jalur (contoh turunan preset)",
      "paragraphs": [
       "Contoh ini diturunkan dari preset Kalkulator Untung, bukan harga pasar: porsi kukus Rp22.000 dengan HPP Rp12.500 menyisakan Rp9.500 per porsi. Pack frozen isi 10 HPP contohnya ±Rp23.500 (hitungannya di Bab 3), lalu contoh harganya:"
      ],
      "bullets": [
       "Pack eceran contoh Rp42.000 — sedikit di bawah dua porsi kukus (2 × Rp22.000), sisa ±Rp18.500 per pack (margin kotor 44%).",
       "Pack reseller contoh Rp36.000 — reseller bisa menjualnya lagi sebagai pack eceran di atas harga itu, atau mengukusnya jadi dua porsi. Sisamu ±Rp12.500 per pack (margin kotor 35%), lebih tipis dari jalur kukus. Itu wajar: selisih harga itulah bayaran untuk reseller yang menjualkan stokmu dalam jumlah besar. Margin 40–55% di kartu blueprint terbaca untuk jalur kukus/ecer; jangan memaksa jalur reseller masuk rentang yang sama dengan menaikkan harga pack sampai reseller tidak punya sisa.",
       "Selisih eceran–reseller contoh Rp6.000 per pack. Selisih ini harus cukup membuat reseller semangat, tapi tidak memakan seluruh sisamu. Kalau sisamu habis demi reseller, kamu hanya memindahkan kerja tanpa dibayar."
      ],
      "note": "Kalau harga pesaing di tabel Bab 1 jauh di bawah contoh ini, jangan diam-diam mengecilkan isi atau mengurangi ayam. Pilih dengan sadar: sesuaikan spesifikasi secara jujur (dan tulis isinya apa adanya), atau buktikan lewat tester kenapa produkmu pantas lebih mahal."
     },
     {
      "heading": "Minimal order, ongkir, tempo, dan retur reseller",
      "bullets": [
       "Minimal order contoh: 10 pack isi 10 untuk harga reseller. Di bawah itu pakai harga eceran atau harga tengah — tulis di daftar harga supaya tidak nego satu-satu setiap order.",
       "Ongkir: gratis dalam radius dekat dengan minimal order tertentu, selebihnya tarif tetap per jarak. Pack frozen butuh cooler box dan ice gel, jadi ongkir jauh bukan cuma bensin.",
       "Reseller baru bayar tunai/transfer dulu. Tempo hanya untuk yang sudah terbukti rutin dan bayarnya bersih, dengan jatuh tempo tertulis di dokumen Formulir Pesanan Reseller & Tempo Pembayaran yang dirujuk bab ini.",
       "Retur hanya untuk pack rusak/mencair karena pengiriman atau cacat produksi yang terbukti dari label batch — bukan pack yang tidak laku di toko reseller. Sampaikan sejak order pertama, dengan bahasa sopan."
      ]
     }
    ],
    "documents": [
     "formulir-reseller-dimsum"
    ],
    "checklist": [
     "Kunci 3 varian inti dan isi tiap pack frozen",
     "Tetapkan harga eceran per porsi dan harga reseller per pack",
     "Tulis minimal order dan aturan ongkir untuk reseller",
     "Hitung margin yang diterima reseller per pack dan pastikan masih layak jual"
    ]
   },
   {
    "title": "Modal, Freezer & HPP",
    "subtitle": "Kapasitas simpan menentukan berapa banyak yang bisa kamu produksi",
    "summary": "Freezer adalah pabrik sekaligus gudangmu: kapasitasnya menentukan ukuran batch dan berapa lama stok bisa menunggu pembeli. Bab ini menghitung modal alat, biaya listrik freezer, dan HPP per pcs, per porsi kukus, dan per pack frozen supaya dua jalur harganya sama-sama masuk akal.",
    "sections": [
     {
      "heading": "Contoh alokasi modal Rp4 juta",
      "paragraphs": [
       "Kartu blueprint ini menyebut modal Rp2–5 juta dan preset Kalkulator Untung memakai contoh Rp4 juta. Jujur soal freezer: freezer box 100 liter baru teramati ±Rp2,0–2,8 juta (cek harga Desember 2026 di dua platform belanja; harga daerah, promo, dan ongkir bisa beda). Jadi contoh Rp4 juta hanya masuk akal bila freezer sudah punya, dapat bekas yang sehat, atau sebagian alat sudah ada di dapurmu. Bila semua beli baru, total contoh di bawah menjadi ±Rp4,1–4,9 juta — masih di dalam rentang kartu, tapi bukan Rp4 juta persis. Alokasi selain freezer adalah anggaran contoh, bukan daftar harga pasar:"
      ],
      "bullets": [
       "Freezer box 100 liter — baru ±Rp2,0–2,8 juta; alokasi contoh preset ±Rp1,9 juta berarti freezer bekas/sudah punya. Freezer bekas hanya diambil asal terbukti sanggup dingin beku stabil di sekitar −18°C (cek dengan termometer, bukan kata penjual) dan karet pintunya masih rapat.",
       "Vacuum sealer rumahan — alokasi contoh ±Rp350 ribu (model rumahan teramati mulai ±Rp130–380 ribu; model semi-otomatis jauh di atas itu dan belum perlu di awal).",
       "Chopper daging 2 liter — alokasi contoh ±Rp350 ribu (model ekonomis teramati ±Rp105–305 ribu).",
       "Kukusan bertingkat — ±Rp250 ribu.",
       "Timbangan digital — ±Rp150 ribu. Kecil harganya, besar gunanya: adonan dan isian ditimbang, bukan dikira-kira.",
       "Cooler box + ice gel untuk antar — ±Rp200 ribu.",
       "Stok awal kemasan vacuum, label, dan saus — ±Rp300 ribu.",
       "Bahan uji resep dan batch pertama — ±Rp500 ribu."
      ],
      "note": "Ujung bawah rentang modal (mendekati Rp2 juta) hanya masuk akal bila freezer dan sebagian alat sudah punya. Ujung atas (mendekati Rp5 juta) bila freezer 100 liter dan alat lain beli baru. Jangan memangkas dana cadangan demi terlihat masuk modal preset — cadangan itulah yang menahan usaha saat batch pertama belum berputar. Alat menyusul Alat menyusul — freezer kedua, sealer lebih besar, chopper lebih kuat — dibeli dari keuntungan saat stok sering kosong karena kapasitas, bukan karena terlihat profesional."
     },
     {
      "heading": "Freezer: kapasitas nyata dan biaya listriknya",
      "paragraphs": [
       "Kapasitas freezer menentukan ukuran batch dan berapa lama stok bisa menunggu pembeli. Jangan percaya angka brosur saja: susun pack contohmu sendiri di dalam freezer dan catat berapa pack yang muat rapi tanpa menutup aliran udara dingin. Angka itu batas stokmu, dan dari situ ukuran batch di Bab 5 ditentukan.",
       "Biaya listrik freezer juga jangan ditebak. Cara jujurnya: catat pemakaian token atau meteran seminggu sebelum freezer jalan dan seminggu sesudahnya, lalu selisihnya masuk biaya tetap bulanan. Contoh biaya tetap di blueprint ini Rp700.000/bulan sudah termasuk listrik freezer, air, transport belanja/antar dekat, pulsa/data, dan perawatan alat — ganti dengan angka hasil ukurmu sendiri."
      ],
      "bullets": [
       "Suhu simpan target freezer ≤−18°C, dicek pagi dan malam dan dicatat di dokumen Kartu Stok Freezer & Rotasi FIFO yang dirujuk bab ini. Bahan mentah dingin (chiller) dijaga <4°C dan terpisah dari makanan matang.",
       "Listrik freezer contoh: freezer 100 liter umumnya berdaya nama 80–110 watt. Kalau kompresor menarik daya itu terus 24 jam (batas atas kasar, bukan konsumsi nyata), biayanya ±Rp83–114 ribu/bulan pada tarif rumah tangga 1.300–2.200 VA Desember 2026. Konsumsi nyatamu bisa lebih rendah dan wajib diukur dari token/meteranmu sendiri.",
       "Freezer di kulkas rumah tangga biasa umumnya tidak stabil untuk stok jualan dalam jumlah banyak — untuk tester boleh, untuk stok reseller jangan.",
       "Pintu freezer yang sering dibuka lama-lama membuat suhu naik dan listrik boros. Ambil pack dengan rencana, bukan bolak-balik membuka."
      ]
     },
     {
      "heading": "HPP per porsi dan per pack (contoh preset)",
      "paragraphs": [
       "HPP adalah semua biaya untuk menghasilkan satu porsi atau satu pack. Preset Kalkulator Untung blueprint ini adalah jalur kukus, satu porsi isi 5:"
      ],
      "bullets": [
       "Bahan (ayam, udang, kulit, tapioka, bumbu, saus): Rp9.000",
       "Kemasan porsi: Rp2.000",
       "Lain-lain (gas kukus, listrik, transport belanja): Rp1.500",
       "Total HPP porsi kukus: Rp12.500 → harga contoh Rp22.000 → sisa Rp9.500 per porsi (margin kotor 43%, di dalam rentang kartu 40–55%). Per pcs berarti HPP ±Rp2.500.",
       "Pack frozen isi 10 (= dua porsi): bahan Rp18.000 + kemasan vacuum/label/saus diasumsikan Rp2.500 + lain-lain/upah batch diasumsikan Rp3.000 = HPP contoh ±Rp23.500. Plastik vacuum emboss isi 100 teramati ±Rp43–173 ribu tergantung ukuran (sekitar Rp430–1.730 per lembar); sisanya label dan saus sachet — ganti dengan belanjamu.",
       "Pack eceran contoh Rp42.000 → sisa ±Rp18.500 (44%). Pack reseller contoh Rp36.000 → sisa ±Rp12.500 (35%), atau ±Rp6.250 per porsi-equivalent."
      ],
      "note": "Sisa per porsi-equivalent jalur reseller memang lebih tipis dari jalur kukus. Pada contoh campuran 60% kukus + 40% reseller, sisa rata-rata ±Rp8.200 per porsi-equivalent. HPP preset ini contoh ekonomis: resep kecil (mis. ayam ±75 gram + udang ±25 gram per porsi isi 5) dan harga bahan ujung bawah. Harga fillet dada teramati Desember 2026 ±Rp55–85 ribu/kg dan udang kupas ±Rp88–180 ribu/kg (perhatikan kadar air/glazing), jadi resep lebih besar atau bahan harga tengah membuat HPP naik cepat: HPP Rp14.500 pada harga Rp22.000 marginnya tinggal 34%, HPP Rp16.500 tinggal 25%. Margin kartu 40–55% hanya tercapai bila HPP porsimu ≤±Rp13.200. Tenaga pemilik belum masuk HPP contoh — ia dibayar dari sisa sebagai penghasilan pemilik. Helper berbayar upahnya masuk HPP (Bab 8) dan hitungan diulang."
     },
     {
      "heading": "BEP ada dua arti — dan balik modal dibaca jujur",
      "paragraphs": [
       "Label pertama — impas biaya tetap saja (definisi Kalkulator Untung): biaya tetap Rp700.000 ÷ sisa Rp9.500 ≈ 74 porsi/bulan, sekitar ±3 porsi/hari bila jualan 30 hari atau ±3–4 porsi/hari bila 24 hari. Itu titik usaha tidak rugi operasional jalur kukus — belum termasuk penghasilan pemilik dan belum memperhitungkan campuran reseller yang sisanya lebih tipis. Jangan jadikan angka itu target jualan; impas biaya tetap belum berarti kamu bergaji.",
       "Label kedua — impas + target penghasilan pemilik: kalau target penghasilanmu contoh Rp3 juta/bulan, yang harus tertutup Rp3,7 juta → ±390 porsi/bulan atau ±17 porsi/hari jalur kukus murni selama 24 hari, dan ±452 porsi-equivalent/bulan atau ±19/hari pada contoh campuran 60/40. Adapun angka ±30 porsi/hari di kartu blueprint adalah target operasional sehat di atas dua label itu — menyisakan ruang untuk waste, retur, ongkir, helper, dan tabungan balik modal — bukan BEP. Target preset kalkulator 35 porsi/hari berada di atas target sehat itu. Tulis dua label ini terpisah di worksheet Bab 3; mencampurnya membuat target terlihat jauh lebih ringan atau jauh lebih berat dari sebenarnya.",
       "Balik modal 2–5 bulan di kartu juga bukan dari penjualan penuh sejak hari pertama, dan bukan angka Kalkulator Untung (kalkulator mengandaikan 30 hari, jalur kukus murni, tanpa penghasilan pemilik, target 35/hari sejak hari pertama — hasilnya ±0,4 bulan, terlalu optimistis untuk dibaca sebagai rencana). Contoh skenario modal Rp4 juta, campuran 60/40, 24 hari/bulan: bulan pertama 15 porsi-equivalent/hari menyisakan ±Rp2,25 juta sesudah biaya tetap; bulan kedua 25/hari menyisakan ±Rp4,22 juta; bulan ketiga 35/hari menyisakan ±Rp6,19 juta. Kalau penghasilan pemilik diambil bertahap (Rp1,5 jt → Rp2,5 jt → Rp3,5 jt), uang tertahan kumulatif melewati modal di sekitar bulan ketiga. Kalau penghasilan pemilik langsung Rp3 juta sejak bulan pertama, tertahannya lebih lambat dan modal contoh baru tertutup sekitar bulan keempat. Modal mendekati Rp5 juta, penjualan naik lebih lambat, atau reseller lebih dominan menggesernya ke 4–5 bulan; penjualan di bawah contoh membuatnya lebih lama lagi."
      ],
      "note": "Semua angka bab ini contoh hitungan dari preset, bukan janji hasil. Penjualan di bawah contoh membuat balik modal mundur. Gunakan Kalkulator Untung untuk mengganti bahan, kemasan, harga, biaya tetap, dan modal dengan angkamu sendiri sebelum memutuskan harga final."
     }
    ],
    "documents": [
     "kartu-stok-freezer-fifo"
    ],
    "checklist": [
     "Hitung kapasitas freezer dalam pack dan kebutuhan listriknya",
     "Hitung HPP per pcs, per porsi, dan per pack pakai Kalkulator Untung",
     "Pisahkan belanja alat wajib dari yang bisa menyusul",
     "Tulis BEP biaya tetap dan BEP termasuk target penghasilan pemilik sebagai dua angka terpisah",
     "Cek margin jalur kukus dan jalur reseller sama-sama sehat menurut hitunganmu"
    ]
   },
   {
    "title": "Bahan & Konsistensi Adonan",
    "subtitle": "Ayam, udang, dan kulit yang hasilnya sama di tiap batch",
    "summary": "Rasa dimsum runtuh kalau kualitas ayam dan udang berubah-ubah atau takaran adonan mengandalkan perasaan. Bab ini membahas patokan memilih bahan, supplier cadangan, dan standar timbangan adonan serta isian per pcs supaya batch kesepuluh rasanya sama dengan batch pertama.",
    "sections": [
     {
      "heading": "Patokan memilih ayam, udang, dan kulit",
      "bullets": [
       "Ayam: daging segar, tidak berbau, tidak berlendir, warna wajar. Ayam yang sudah ragu kualitasnya jangan 'diselamatkan' dengan bumbu lebih banyak — rasa dan keamanan tidak bisa ditawar.",
       "Udang: segar, tidak berbau menyengat, dagingnya kenyal. Udang adalah bahan termahal di adonanmu; porsinya di resep menentukan rasa sekaligus HPP, jadi jangan diubah diam-diam saat harga naik.",
       "Kulit dimsum: lentur, tidak kering, tidak retak saat dilipat. Kulit yang kaku membuat lipatan sobek dan pack terlihat jelek sesudah beku.",
       "Tapioka, bumbu, minyak wijen, dan bahan saus: merek dan takaran yang sama dari batch ke batch. Ganti merek berarti uji rasa ulang, bukan langsung produksi untuk dijual."
      ],
      "paragraphs": [
       "Patokan tertulis ini diringkas di dokumen Standar Adonan & QC per Pcs Dimsum yang dirujuk bab ini — tempel di area produksi supaya siapa pun yang belanja dan mengadon memakai patokan yang sama."
      ]
     },
     {
      "heading": "Supplier: bandingkan, lalu siapkan cadangan",
      "bullets": [
       "Bandingkan 2–3 supplier untuk ayam, udang, dan kulit: harga per kilo/pak, kualitas nyata (beli sedikit dulu untuk uji), jarak, dan apakah bisa antar.",
       "Untuk tiap bahan kritis punya satu supplier cadangan. Order reseller tidak boleh batal karena satu toko kehabisan kulit atau udang.",
       "Kenali pola harga bahanmu: catat harga tiap belanja. Kenaikan kecil yang tidak dicatat lama-lama memakan sisa per porsi tanpa terasa.",
       "Nego yang realistis untuk usaha rumahan: harga lebih baik untuk pembelian rutin dan kepastian jadwal ambil. Jangan menekan harga sampai kualitas turun — pembeli merasakan bedanya sebelum kamu."
      ]
     },
     {
      "heading": "Resep standar: gram, bukan perasaan",
      "paragraphs": [
       "Tulis resep per batch dalam gram: ayam, udang, tapioka, bumbu, dan bahan lain, plus hasil jadinya (satu batch jadi berapa pcs). Tulis juga berat isian per pcs untuk tiap varian. Dua angka ini yang membuat batch kesepuluh sama dengan batch pertama, dan membuat HPP di Bab 3 bisa dipercaya."
      ],
      "bullets": [
       "Timbang isian per pcs di awal sampai tangan terbiasa; cek ulang tiap ganti bahan, ganti kulit, atau ganti helper.",
       "Uji satu batch penuh sebelum jualan: kukus, bekukan, lalu kukus lagi dari beku seperti pembeli. Dimsum yang enak saat baru dikukus belum tentu enak sesudah dibekukan dan dikukus ulang — yang dijual adalah pengalaman kedua itu.",
       "Catat hasil uji: rasa, tekstur, kulit sobek berapa pcs, dan waktu pengerjaan. Catatan ini patokan kapasitas dan kualitasmu.",
       "Perubahan resep dicatat sebagai versi baru dan diuji dulu. Jangan eksperimen di batch yang akan dikirim ke reseller."
      ]
     },
     {
      "heading": "Menyimpan bahan mentah dengan aman",
      "bullets": [
       "Ayam dan udang mentah disimpan dingin terpisah dari dimsum matang dan pack jadi; jangan satu wadah, jangan saling menetes.",
       "Bahan beku dicairkan dengan cara yang benar (di kulkas atau air mengalir), bukan dibiarkan di suhu ruang berjam-jam.",
       "Bahan yang dibuka diberi label tanggal; yang masuk duluan dipakai duluan.",
       "Bahan segar dibeli sedekat mungkin dengan hari produksi. Stok bahan mentah besar di kulkas rumah adalah risiko basi, bukan penghematan.",
       "Saat harga ayam/udang naik besar: cek HPP terbaru dulu, lalu pilih dengan sadar — sesuaikan harga, sesuaikan komposisi secara jujur, atau tahan varian yang paling terpengaruh. Mengurangi isi diam-diam merusak kepercayaan reseller dan pembeli kukus sekaligus."
      ]
     }
    ],
    "documents": [
     "standar-adonan-qc-dimsum"
    ],
    "checklist": [
     "Bandingkan harga dan kualitas 2–3 supplier ayam, udang, dan kulit",
     "Tulis resep standar per batch dengan timbangan gram",
     "Uji satu batch penuh dan catat hasil rasa serta teksturnya",
     "Tetapkan berat isian per pcs dan jumlah pcs hasil per batch sebagai standar"
    ]
   },
   {
    "title": "Produksi Batch & Pembekuan",
    "subtitle": "Dari adonan, kukus, dinginkan, sampai vacuum dan label tanggal",
    "summary": "Produksi dimsum berjalan per batch, bukan per pesanan. Urutannya menentukan keamanan dan tekstur: bentuk, kukus, dinginkan dengan benar, bekukan, vacuum, lalu labeli tanggal produksi. Bab ini menyusun alur batch yang bisa dikerjakan sendiri tanpa stok menumpuk di suhu ruang.",
    "sections": [
     {
      "heading": "Urutan satu batch, dari target sampai freezer",
      "paragraphs": [
       "Produksi dimsum berjalan per batch, bukan per pesanan, karena stok frozen memang dibuat untuk menunggu pembeli. Urutan lengkapnya mengikuti dokumen SOP Produksi Batch Dimsum yang dirujuk bab ini. Ringkasnya:"
      ],
      "bullets": [
       "Tentukan target batch dari stok freezer dan pesanan reseller (Bab 6 dan 8): varian apa, berapa pcs, berapa pack. Produksi tanpa target adalah cara tercepat memenuhi freezer dengan stok yang tidak bergerak.",
       "Timbang bahan sesuai resep gram Bab 4; ayam dan udang dalam keadaan dingin saat diolah.",
       "Buat adonan, lalu kukus 2–3 pcs contoh untuk uji rasa sebelum membentuk seluruh batch. Adonan yang rasanya meleset diperbaiki di tahap ini, bukan sesudah jadi ratusan pcs.",
       "Bentuk dengan berat isian per pcs yang seragam; pcs yang kulitnya sobek dipisahkan dan tidak masuk pack jual.",
       "Kukus per loyang dengan waktu standar tiap varian, lalu lanjut ke pendinginan dan pembekuan tanpa jeda panjang di suhu ruang."
      ]
     },
     {
      "heading": "Kukus, dinginkan, bekukan — tahap penentu tekstur",
      "paragraphs": [
       "Tahap ini mengikuti dokumen SOP Kukus, Dinginkan & Bekukan Dimsum. Kesalahan di sini tidak terlihat saat produksi, tapi terasa saat pembeli mengukus ulang: kulit lembek, pcs menempel jadi satu, atau rasa berubah."
      ],
      "bullets": [
       "Kukus sampai matang merata sesuai waktu standar; jangan membuka kukusan berulang kali karena penasaran.",
       "Angkat dan dinginkan di rak bersih sampai uap hilang. Dimsum panas tidak langsung divacuum atau ditumpuk — uap yang terperangkap membuat kemasan berembun dan tekstur rusak.",
       "Susun dimsum dingin berjarak di loyang beralas plastik, bekukan dulu sampai permukaannya keras supaya tidak menempel satu sama lain.",
       "Sesudah keras, masukkan ke kemasan per pack, vacuum/seal rapat, beri label batch, lalu langsung masuk freezer dan catat ke kartu stok hari itu juga.",
       "Dimsum yang sudah mencair tidak dibekukan ulang untuk dijual sebagai frozen. Pack bocor atau seal tidak rapat tidak masuk stok jual."
      ]
     },
     {
      "heading": "Cek kualitas dan label batch",
      "bullets": [
       "Sebelum dibekukan: bentuk rapi, lipatan tertutup, isian tidak keluar, ukuran antar pcs dalam satu pack terlihat seragam.",
       "Sesudah kukus contoh: tekstur kenyal, tidak lembek, rasa gurih seimbang, tidak amis. Batch yang gagal rasa tidak dijual sebagai produk utama; penyebabnya dicatat di catatan batch.",
       "Label tiap pack mengikuti dokumen Label Batch & Kedaluwarsa Pack Frozen: nama usaha, varian, isi, berat bersih, tanggal produksi, tanggal baik digunakan, kode batch, cara simpan beku, dan cara kukus dari beku.",
       "Tanggal baik digunakan ditetapkan dari uji simpan produkmu sendiri (kukus ulang pack simpananmu berkala dan catat kapan kualitas turun) dan aturan yang berlaku — bukan meniru label merek lain.",
       "Pack tanpa label tanggal tidak boleh masuk stok jual. Tanpa tanggal, rotasi FIFO di Bab 6 mustahil dan komplain tidak bisa ditelusuri ke batch-nya."
      ]
     },
     {
      "heading": "Keamanan pangan dan izin: cek aturan daerahmu",
      "paragraphs": [
       "Dimsum adalah makanan olahan daging yang dijual beku, jadi kebersihan dan izin bukan hiasan. Dasar hariannya sederhana: cuci tangan sebelum produksi dan sesudah memegang bahan mentah, rambut diikat, alat bahan mentah dipisah dari makanan matang, meja dan wadah bersih, sampah langsung ke tempat tertutup, dan bahan yang ragu kualitasnya tidak dipakai.",
       "Soal izin, jangan samakan tiga model ini. Dimsum frozen kemasan eceran yang diedarkan ke reseller/toko pada prinsipnya bukan jalur SPP-IRT/PIRT — pangan olahan beku kemasan diarahkan memeriksa izin edar BPOM MD dan syarat fasilitasnya. Dimsum matang siap saji yang dijual langsung rezimnya higiene sanitasi dan aturan daerah. Menjual kembali produk berizin pihak lain juga beda lagi. Mulai dari NIB lewat OSS sebagai identitas usaha, lalu cek KBLI, tingkat risiko, dan izin lanjutan yang ditampilkan OSS serta konsultasikan model produkmu ke BPOM/dinas kesehatan/DPMPTSP setempat sebelum produksi massal, titip toko, atau masuk marketplace. Biaya dan waktu izin MD tidak dijanjikan di blueprint ini karena tergantung produk dan fasilitasmu.",
       "Sertifikasi halal juga jangan dianggap otomatis. Penahapan kewajiban halal produk makanan/minuman UMK disesuaikan sampai 17 Oktober 2028, dan jalur self declare hanya untuk yang memenuhi kriteria (daftar produk, bahan hewani dan bahan tambahan dipastikan halal, proses sederhana, diverifikasi pendamping). Cek kelayakanmu di SIHALAL/BPJPH; jangan memakai logo atau klaim halal sebelum sertifikatnya benar-benar terbit."
      ],
      "note": "Satu kejadian makanan bermasalah bisa menghabiskan kepercayaan reseller dan pembeli sekaligus. Freezer ≤−18°C, label tanggal yang jujur, rantai dingin yang tidak putus, dan dapur yang bersih adalah perlindungan termurahmu. Umur simpan pack tidak disalin dari merek lain: tetapkan dari uji simpan produkmu dan ketentuan izin edarmu."
     }
    ],
    "documents": [
     "sop-produksi-batch-dimsum",
     "sop-kukus-dinginkan-bekukan",
     "label-batch-kedaluwarsa-dimsum"
    ],
    "checklist": [
     "Tulis urutan produksi batch dari adonan sampai masuk freezer",
     "Tetapkan standar cek kualitas sebelum dimsum dibekukan",
     "Buat format label: varian, isi, tanggal produksi, dan tanggal kedaluwarsa",
     "Catat waktu dan hasil satu batch penuh sebagai patokan kapasitas",
     "Catat persentase pcs gagal per batch dan batas maksimalnya"
    ]
   },
   {
    "title": "Stok Frozen & Rantai Dingin",
    "subtitle": "Rotasi FIFO, stok pengaman, dan rencana kalau freezer bermasalah",
    "summary": "Stok frozen hanya bernilai selama rantai dinginnya tidak putus. Bab ini mengatur rotasi first-in-first-out, stok pengaman per varian, cara mengantar tanpa mencairkan isi pack, dan rencana cadangan bila listrik padam atau freezer rusak saat stok sedang penuh.",
    "sections": [
     {
      "heading": "Rotasi FIFO: yang masuk duluan, keluar duluan",
      "paragraphs": [
       "FIFO artinya pack batch tertua selalu dijual lebih dulu. Tanpa rotasi ini, pack lama terkubur di belakang freezer sampai lewat tanggal baik digunakan, sementara pack baru terus terjual — stok terlihat banyak, tapi sebagian sebenarnya sudah jadi kerugian."
      ],
      "bullets": [
       "Susun rak freezer per varian; pack tertua di depan/atas dan diambil lebih dulu, pack baru masuk di belakang/bawah.",
       "Setiap pack masuk dan keluar dicatat di dokumen Kartu Stok Freezer & Rotasi FIFO yang dirujuk bab ini: tanggal, batch, jumlah masuk, jumlah keluar (ecer/reseller), sisa, dan batch tertua yang masih ada.",
       "Cek fisik stok seminggu sekali dan cocokkan dengan kartu. Selisih yang dibiarkan membuat jadwal produksi Bab 8 berdasarkan angka bohong.",
       "Pack yang melewati tanggal baik digunakan ditarik dari stok jual dan dicatat sebagai waste, bukan didiskon diam-diam."
      ]
     },
     {
      "heading": "Stok minimum, stok maksimum, dan stok pengaman",
      "paragraphs": [
       "Stok minimum adalah batas bawah: menyentuh angka ini berarti jadwal produksi batch berikutnya ditentukan hari itu juga. Stok maksimum adalah batas atas dari kapasitas freezer nyatamu di Bab 3: memproduksi melewatinya berarti pack menumpuk, udara dingin tidak berputar, dan modal terkunci di stok yang belum tentu bergerak."
      ],
      "bullets": [
       "Tetapkan minimum dan maksimum per varian, bukan total freezer saja — varian andalan butuh pengaman lebih besar daripada varian pelengkap.",
       "Stok pengaman dihitung dari penjualan nyata: berapa pack varian itu habis dalam seminggu, ditambah cadangan untuk order reseller mendadak. Di awal, pakai perkiraan dari tester dan order pertama, lalu perbaiki tiap minggu dari catatan Bab 8.",
       "Stok kukus siap makan hari itu dicatat terpisah dari stok frozen. Mencampur dua catatan ini membuat stok frozen terlihat aman padahal sudah terpakai untuk kukusan harian.",
       "Varian yang stoknya tidak bergerak mendekati tanggal baik digunakan adalah sinyal evaluasi (Bab 9), bukan alasan memproduksi lebih banyak dengan harapan laku."
      ]
     },
     {
      "heading": "Mengantar tanpa memutus rantai dingin",
      "paragraphs": [
       "Rantai dingin adalah perjalanan suhu beku yang tidak putus dari freezer-mu sampai freezer pembeli. Setiap pack yang mencair di jalan kehilangan kualitas dan sisa umur simpannya, walaupun dibekukan lagi sesudahnya. Pengantaran mengikuti dokumen SOP Pengantaran Dimsum Frozen (Rantai Dingin) yang dirujuk bab ini:"
      ],
      "bullets": [
       "Pack diambil dari freezer paling akhir, sesudah kendaraan dan cooler box siap — bukan dikeluarkan dulu lalu ditinggal menyiapkan hal lain.",
       "Cooler box diberi ice gel/es batu secukupnya dan pack disusun rapat supaya tidak banyak ruang udara hangat.",
       "Ambil batch tertua lebih dulu (FIFO), cek label varian, jumlah, dan tanggalnya sesuai pesanan, dan catat jam pack keluar freezer.",
       "Saat serah terima, minta penerima langsung memasukkan pack ke freezer dan sampaikan cara simpan serta cara kukus dari beku.",
       "Pack yang tiba sudah mencair dan lembek tidak dititipkan sebagai stok jual; catat sebagai retur/waste dan evaluasi jarak serta cara kirimmu. Jarak antar yang terlalu jauh untuk peralatanmu harus dipersempit atau ongkirnya menutup biaya pendingin yang lebih baik."
      ]
     },
     {
      "heading": "Rencana cadangan: listrik padam dan freezer rusak",
      "bullets": [
       "Listrik padam: freezer jangan dibuka-buka. Freezer tertutup rapat menahan dingin jauh lebih lama daripada yang sering dibuka untuk mengecek. Catat jam padam dan jam menyala lagi.",
       "Siapkan dari sekarang: es batu/cooler box cadangan dan kontak pemilik freezer titipan terdekat (toko frozen, tetangga usaha) yang bisa dititipi stok saat darurat. Kenalan ini dicari sebelum darurat, bukan saat stok mulai mencair.",
       "Freezer rusak: pindahkan pack ke cooler box ber-es atau freezer titipan secepatnya, urutkan dari batch tertua dan varian termahal. Hubungi teknisi di hari yang sama; jangan menunggu sambil berharap dingin lagi sendiri.",
       "Sesudah kejadian, periksa kondisi pack sebelum dijual lagi. Pack yang sudah mencair lembek, kemasannya rusak, atau ragu keamanannya ditarik dan dicatat waste — menjualnya mempertaruhkan seluruh reputasi demi beberapa pack.",
       "Catat kejadian dan kerugiannya. Pola listrik padam berulang di daerahmu adalah bahan keputusan: tambah cadangan es, kurangi stok maksimum, atau siapkan dana freezer pengganti dari keuntungan."
      ]
     }
    ],
    "documents": [
     "kartu-stok-freezer-fifo",
     "sop-antar-rantai-dingin-dimsum"
    ],
    "checklist": [
     "Susun rak freezer per varian dengan rotasi FIFO",
     "Tetapkan stok minimum dan stok maksimum tiap varian",
     "Siapkan rencana cadangan listrik padam dan freezer rusak",
     "Uji satu pengantaran terjauh dan catat kondisi pack saat tiba"
    ]
   },
   {
    "title": "Jualan Kukus & Reseller",
    "subtitle": "WhatsApp, marketplace, titip toko frozen, dan script penawaran",
    "summary": "Jalur kukus menangkap pembeli harian, jalur reseller menghabiskan stok dalam jumlah besar. Bab ini berisi cara menawarkan pack ke toko frozen dan kantin, script WhatsApp untuk dua jenis pembeli itu, serta aturan tempo pembayaran yang tidak mengunci modal bahanmu.",
    "sections": [
     {
      "heading": "Katalog dua jalur yang menjawab sebelum ditanya",
      "bullets": [
       "Bagian kukus: foto porsi asli, isi pcs, harga per porsi, jam kukus/buka, cara pesan, dan ongkir radius dekat.",
       "Bagian frozen/reseller: foto pack dengan label terbaca, varian dan isi pack, harga eceran, harga reseller, minimal order, cara simpan, dan cara kukus dari beku.",
       "Dua daftar harga dipisah jelas. Pembeli kukus tidak perlu melihat harga reseller, dan reseller harus melihat syarat minimal ordernya sejak awal — campur aduk di sini sumber nego dan salah paham.",
       "Tulis aturan retur pack rusak/mencair dan aturan tempo secara ringkas di katalog reseller, sesuai Bab 2."
      ],
      "paragraphs": [
       "Katalog ini yang dikirim setiap ada yang bertanya. Menjawab pertanyaan yang sama satu-satu lewat chat menghabiskan jam produksimu; katalog yang jelas menyaring pembeli yang memang cocok."
      ]
     },
     {
      "heading": "Jalur kukus: uang harian dari WhatsApp",
      "bullets": [
       "Umumkan jam kukus tetap lewat status WhatsApp dan katalog: pembeli datang karena tahu kamu buka jam berapa, bukan karena kebetulan lewat.",
       "Terima pesan dulu lewat WhatsApp supaya pembeli tidak antre dan kamu mengukus sesuai jumlah nyata, bukan menebak lalu membuang sisa.",
       "Format pesan sederhana: nama, varian dan jumlah porsi, jam ambil/antar, alamat bila diantar, pembayaran tunai/transfer/QRIS.",
       "Foto kukusan mengepul dan pack yang baru masuk freezer (tanpa data pembeli) membangun bukti usaha ini aktif dan stoknya segar.",
       "Catat sumber tiap order kukus: tetangga, kantor, grup WhatsApp, marketplace, atau titipan. Sumber yang berulang adalah tempat promosi berikutnya, bukan tebakan."
      ]
     },
     {
      "heading": "Jalur reseller: dari tester ke order rutin",
      "paragraphs": [
       "Menawarkan ke reseller memakai dokumen Script WhatsApp Eceran, Reseller & Komplain yang dirujuk bab ini: perkenalkan diri sebagai produsen, sebut isi pack, harga reseller, minimal order, label tanggal yang jelas, dan stok yang rutin, lalu tawarkan tester. Jangan kirim penawaran massal ke nomor yang tidak dikenal tanpa izin; mulai dari daftar calon hasil pemetaan Bab 1."
      ],
      "bullets": [
       "Tawarkan pack tester ke 10 calon reseller pertama dari peta Bab 1, lalu tindak lanjuti beberapa hari sesudahnya: bagaimana rasanya, harga pack-nya masuk atau tidak, dan berapa pack untuk uji jual pertama.",
       "Order pertama boleh kecil untuk uji jual, tapi harga reseller tetap mengikuti minimal order Bab 2 atau harga tengah yang tertulis — jangan memberi harga reseller untuk order eceran karena tidak enak menolak.",
       "Setiap pengiriman dicatat di dokumen Formulir Pesanan Reseller & Tempo Pembayaran: varian, jumlah pack, harga, ongkir, cara bayar, dan jatuh tempo bila tempo.",
       "Pengiriman berikutnya ditahan bila tempo sebelumnya lewat jatuh tempo tanpa kabar. Modal bahanmu tidak boleh terkunci piutang reseller yang tidak disiplin.",
       "Kunjungi atau hubungi reseller rutin berkala: stok mereka sisa berapa, varian mana yang bergerak, ada komplain apa. Reseller yang merasa diperhatikan tidak mudah pindah produsen."
      ]
     },
     {
      "heading": "Marketplace, titip toko, dan menangani komplain",
      "bullets": [
       "Marketplace frozen: pastikan label, izin yang diminta platform/daerahmu (Bab 5), dan kemasan pendingin pengiriman sanggup menjaga pack tetap beku sampai tujuan. Radius kirim yang terlalu jauh untuk cooler box-mu adalah komplain yang menunggu terjadi.",
       "Titip di toko frozen/kantin: sepakati tertulis harga titip, siapa menanggung pack rusak/kedaluwarsa, jadwal cek stok, dan cara bayar hasil penjualan. Stok titipan tetap dicatat di kartu stokmu sampai terjual.",
       "Komplain pack: minta foto pack dan label tanggal produksinya, cek batch-nya hari itu juga, lalu ganti atau refund pack yang terbukti bermasalah karena produksi/pengirimanmu — script-nya ada di dokumen Script WhatsApp bab ini.",
       "Catat setiap komplain: tanggal, pembeli/reseller, kode batch, masalah, penyelesaian. Komplain yang sama muncul dua kali berarti SOP batch atau rantai dinginmu yang diperbaiki, bukan pembelinya yang disalahkan."
      ]
     }
    ],
    "documents": [
     "formulir-reseller-dimsum",
     "script-wa-dimsum"
    ],
    "checklist": [
     "Siapkan katalog dua jalur: menu kukus dan daftar harga reseller",
     "Tawarkan pack tester ke 10 calon reseller pertama",
     "Catat sumber tiap order dan syarat bayar tiap reseller",
     "Tulis aturan titip jual: cek stok, retur, dan pack kedaluwarsa ditanggung siapa",
     "Tetapkan batas piutang per reseller dan syarat naik tempo"
    ]
   },
   {
    "title": "Operasional, KPI & SDM",
    "subtitle": "Jadwal produksi, stok di kaki5, margin per jalur, dan mengelola helper batch",
    "summary": "Dua jalur penjualan harus dibaca terpisah: margin kukus bisa sehat sementara margin reseller bocor, atau sebaliknya. Bab ini mengatur jadwal produksi mengikuti stok, pencatatan varian dan stok frozen di kaki5, KPI mingguan per jalur termasuk retur dan komplain, serta manajemen SDM produksi batch: kapan memakai helper bentuk/packing, pembagian tugasnya, upah per batch, pelatihan dari standar adonan, sampai serah terima stok freezer bila helper berhenti. Alat kerjanya tiga dokumen SDM yang dirujuk bab ini: Uraian Tugas & Pembagian Peran, Jadwal Kerja, Upah & Bonus, dan Checklist Pelatihan, Penilaian & Serah Terima Dimsum Frozen.",
    "sections": [
     {
      "heading": "Jadwal produksi mengikuti stok, bukan tebakan",
      "paragraphs": [
       "Hari produksi ditentukan oleh kartu stok Bab 6 dan pesanan reseller yang sudah pasti, bukan oleh perasaan 'sepertinya stok kurang' atau 'mumpung ada waktu'. Produksi berlebih mengunci modal di freezer; produksi kurang membuat reseller kehabisan dan pindah ke produsen lain."
      ],
      "bullets": [
       "Cek stok per varian terhadap stok minimum/maksimum sebelum menentukan batch berikutnya: varian yang menyentuh minimum diproduksi, varian yang mendekati maksimum ditahan.",
       "Gabungkan kebutuhan kukus harian dan order reseller terdekat ke dalam satu target batch, lalu sesuaikan dengan kapasitas freezer dan kemampuan pengerjaanmu dari catatan uji batch Bab 5.",
       "Belanja bahan segar mengikuti jadwal batch, bukan sebaliknya. Ayam dan udang yang dibeli tanpa jadwal produksi adalah risiko basi.",
       "Tulis jadwal batch mingguan yang tetap (mis. dua–tiga hari produksi) dan umumkan ke reseller rutin, supaya mereka tahu kapan stok segar tersedia dan kapan order terakhir diterima."
      ]
     },
     {
      "heading": "Yang dicatat di aplikasi kaki5",
      "bullets": [
       "Varian menu dengan harga dua jalur terpisah: porsi kukus, pack eceran, dan pack reseller adalah tiga harga berbeda untuk adonan yang sama — jangan dicatat sebagai satu harga rata-rata.",
       "Modal/HPP per porsi dan per pack dari Bab 3, supaya sisa per jalur terbaca, bukan hanya omzetnya.",
       "Stok frozen per varian yang cocok dengan kartu stok freezer; stok yang beda antara aplikasi dan freezer nyata harus dicari selisihnya minggu itu juga.",
       "Penjualan per jalur dan per sumber order (WhatsApp, reseller, marketplace, titipan), termasuk retur dan pack waste.",
       "Piutang reseller dan jatuh temponya. Order besar yang belum dibayar bukan keuntungan, itu modal yang sedang di luar."
      ],
      "paragraphs": [
       "Menu, harga, dan stok awal di kaki5 kamu isi sendiri dari keputusan Bab 2–3; blueprint ini tidak mengisinya otomatis. Pisahkan juga uang usaha dari uang dapur sejak hari pertama: gaji pemilik diambil terjadwal, bukan mengambil sisa kas setiap hari."
      ]
     },
     {
      "heading": "KPI mingguan per jalur (cukup 15 menit)",
      "bullets": [
       "Porsi kukus terjual dan pack frozen terjual (ecer vs reseller) minggu ini, dibandingkan target Bab 3 dan Bab 9. Dua jalur dibaca terpisah: margin kukus bisa sehat sementara margin reseller bocor, atau sebaliknya.",
       "Sisa rata-rata per porsi-equivalent: turun berarti HPP naik, diskon/tempo kebanyakan, atau campuran penjualan bergeser ke jalur yang lebih tipis tanpa volume yang menutupinya.",
       "Stok per varian dan umur batch tertua: ada yang mendekati tanggal baik digunakan atau tidak bergerak.",
       "Retur, waste, dan komplain per batch: jumlah pack dan penyebabnya.",
       "Piutang reseller yang lewat jatuh tempo, dan order yang ditolak karena stok/kapasitas — sinyal kapan perlu helper atau freezer tambahan."
      ],
      "note": "Angka mingguan ini bahan keputusan Bab 9. Usaha yang tidak mencatat akan memutuskan menambah varian, freezer, atau helper dari perasaan — dan perasaan hampir selalu lebih optimistis daripada freezer yang penuh stok mati."
     },
     {
      "heading": "Manajemen SDM: helper batch, bukan karyawan tetap dulu",
      "paragraphs": [
       "Produksi dimsum berjalan per batch, jadi kebutuhan orangnya naik-turun mengikuti hari produksi. Mulai dari helper harian pada hari batch besar sebelum memikirkan karyawan tetap. Pembagian perannya ditulis memakai dokumen Uraian Tugas & Pembagian Peran Dimsum Frozen:"
      ],
      "bullets": [
       "Pemilik memegang resep adonan, QC rasa, target batch dari stok dan pesanan reseller, harga dua jalur, dan kas.",
       "Helper bentuk & kukus menimbang isian per pcs, membentuk, dan mengukus per loyang; pcs sobek/gagal dipisahkan, tidak masuk pack jual.",
       "Helper packing & freezer mendinginkan, membekukan, vacuum, memberi label batch, menyusun freezer FIFO, dan mencatat kartu stok.",
       "Sinyal waktunya menambah helper: batch sering terlambat masuk freezer, stok kosong saat reseller pesan, atau kualitas bentuk mulai tidak seragam karena dikejar waktu.",
       "Aturan kerja ditulis sebelum mulai: jam masuk mengikuti jadwal batch, cara izin, larangan membawa pulang bahan/pack tanpa dicatat, dan kewajiban melapor bila ada pack rusak, label salah, atau freezer tidak dingin."
      ]
     },
     {
      "heading": "Upah, pelatihan, penilaian & serah terima",
      "bullets": [
       "Upah ditetapkan tertulis di dokumen Jadwal Kerja, Upah & Bonus Dimsum Frozen: per hari produksi, per batch, atau per 100 pcs bagus — dihitung dari pcs yang lolos QC supaya kecepatan tidak mengorbankan bentuk dan rasa, dan masuk HPP per pcs/pack.",
       "Bonus hanya untuk ukuran yang bisa dicek: batch selesai masuk freezer tepat waktu, pcs gagal/sobek rendah, label dan FIFO tidak salah, dan tidak ada retur dari batch yang dikerjakannya.",
       "Helper baru dilatih memakai Checklist Pelatihan, Penilaian & Serah Terima Dimsum Frozen: standar adonan dan berat isian, teknik membentuk, SOP kukus–dinginkan–bekukan, label batch, dan rotasi FIFO. Selama pelatihan hasil kerjanya dicek sebelum masuk pack jual.",
       "Penilaian dari angka batch: pcs bagus per hari, persentase gagal/sobek, ketepatan label dan FIFO, serta retur reseller per batch yang dikerjakannya. Dibicarakan langsung dengan target perbaikan yang jelas.",
       "Bila helper berhenti, stok freezer dihitung bersama per varian dan tanggal batch, resep dan daftar reseller tetap milik usaha, akses aplikasi/kas diganti kata sandinya bila pernah dibagikan, dan upah terakhir dicatat tanda terimanya."
      ],
      "note": "Dokumen yang dipakai di bab ini: Uraian Tugas & Pembagian Peran Dimsum Frozen, Jadwal Kerja, Upah & Bonus Dimsum Frozen, dan Checklist Pelatihan, Penilaian & Serah Terima Dimsum Frozen."
     }
    ],
    "documents": [
     "uraian-tugas-dimsum",
     "jadwal-upah-dimsum",
     "pelatihan-penilaian-serah-terima-dimsum"
    ],
    "checklist": [
     "Buat jadwal produksi berdasarkan stok, bukan tebakan",
     "Aktifkan kaki5 dan isi varian, harga dua jalur, serta stok awal",
     "Review margin, retur, dan stok kedaluwarsa tiap akhir minggu",
     "Susun pembagian peran, jadwal batch & upah helper memakai dokumen SDM bab ini",
     "Pisahkan laporan penjualan dan margin jalur kukus vs reseller tiap minggu"
    ]
   },
   {
    "title": "Target 90 Hari & Checklist Jalan",
    "subtitle": "Milestone reseller, risiko rantai dingin, dan keputusan varian",
    "summary": "Tiga bulan pertama dipakai membuktikan jalur mana yang benar-benar menghidupi usaha: kukus harian, reseller, atau kombinasi keduanya. Bab penutup ini menyusun target bertahap, pencegahan risiko utama, dan checklist eksekusi sampai keputusan menambah freezer atau varian diambil dari data.",
    "sections": [
     {
      "heading": "Milestone 30/60/90 hari (sesuaikan dengan kapasitasmu)",
      "bullets": [
       "30 hari: katalog dua jalur jadi, tester ke calon reseller pertama selesai ditindaklanjuti, HPP terverifikasi dari belanja nyata, dan batch pertama terjual di minimal satu jalur tanpa komplain kualitas.",
       "60 hari: ada reseller yang order lebih dari sekali atau pembeli kukus rutin yang pola pesanannya terbaca; jadwal batch dan kartu stok berjalan tanpa diingatkan; retur/waste tercatat penyebabnya.",
       "90 hari: mendekati target operasional sehat Bab 3 (kartu ±30 porsi-equivalent/hari — target sehat, bukan BEP; preset kalkulator 35/hari) pada hari-hari jualan, tahu jalur dan varian mana yang paling bergerak dan paling menyisakan, dan keputusan helper/freezer/varian diambil dari data penolakan order dan stok mati."
      ],
      "note": "Milestone ini alat ukur kemajuan, bukan janji hasil. Pasar tiap lingkungan berbeda; yang penting arahnya naik dan angkanya kamu tahu dari catatan Bab 8."
     },
     {
      "heading": "Risiko utama dan pencegahannya",
      "bullets": [
       "Freezer mati/listrik padam saat stok penuh → rencana cadangan Bab 6: cooler box, es cadangan, kontak freezer titipan, dan stok maksimum yang tidak berlebihan.",
       "Bahan tidak konsisten (ayam/udang/kulit berubah) → patokan bahan dan supplier cadangan Bab 4, uji kukus contoh tiap batch.",
       "Rantai dingin putus saat antar → cooler box dan ice gel, radius antar yang sanggup peralatanmu, pack mencair tidak dijual lagi (Bab 6).",
       "Reseller tempo macet → bayar dulu untuk reseller baru, jatuh tempo tertulis, pengiriman ditahan bila lewat tempo (Bab 2 dan 7).",
       "Stok varian sepi kedaluwarsa → stok minimum/maksimum per varian, FIFO, dan batas stok mati di section berikutnya.",
       "Harga bahan naik → HPP ditinjau berkala dari catatan harga supplier; sesuaikan harga/komposisi secara jujur, jangan mengecilkan isi diam-diam."
      ]
     },
     {
      "heading": "Batas evaluasi: varian, freezer kedua, dan lanjut/berhenti",
      "paragraphs": [
       "Tetapkan sejak awal batas yang memicu evaluasi, supaya keputusan tidak diambil saat panik atau saat sedang semangat-semangatnya. Contohnya: varian yang stoknya tidak bergerak sampai mendekati tanggal baik digunakan dua batch berturut-turut dievaluasi ulang — perbaiki rasa/harga sekali, atau hentikan varian itu dan alihkan ruang freezer ke varian yang bergerak.",
       "Freezer kedua dan helper tetap hanya ditambah bila data menunjukkan order berulang ditolak karena kapasitas, dan tambahan porsi/pack yang realistis menutup biaya tetap barunya. Evaluasi serius di hari ke-90: bila penawaran, tester, dan tindak lanjut sudah dijalankan tapi order berulang belum terbentuk di kedua jalur, perbaiki sasaran/harga/produk sekali lagi dengan batas modal uji yang jelas, atau berhenti dengan kerugian terbatas. Keputusan berdasarkan catatan, bukan perasaan."
      ]
     },
     {
      "heading": "Format dasar siap salin",
      "bullets": [
       "Tabel harga dua jalur: Varian / Isi porsi & harga kukus / Isi pack & harga eceran / Harga reseller & minimal order / Ongkir.",
       "Tabel HPP: Bahan / Kemasan / Lain-lain / Total HPP / Harga jual / Sisa — dibuat terpisah untuk porsi kukus, pack eceran, dan pack reseller.",
       "Kartu stok freezer ringkas per varian: Tanggal / Batch masuk / Pack masuk / Pack keluar / Sisa / Batch tertua (format lengkapnya dokumen Kartu Stok Freezer & Rotasi FIFO).",
       "Catatan batch: Tanggal / Varian / Target pcs / Pcs bagus / Pcs gagal / Pack jadi / Waktu mulai–selesai / Catatan rasa.",
       "Rekap mingguan per jalur: Porsi kukus / Pack ecer / Pack reseller / Sisa rata-rata / Retur & waste / Komplain / Piutang lewat tempo / Order ditolak.",
       "Target 30/60/90 hari: Porsi kukus per hari / Pack reseller per minggu / Jumlah reseller rutin / Batas stok mati."
      ],
      "note": "Salin format dasar ini ke catatan atau spreadsheet-mu. Dokumen operasional lengkap khusus Dimsum Frozen — SOP batch, rantai dingin, label, kartu stok, formulir reseller, script WhatsApp, dan dokumen SDM — ada di paket Template SOP dan dirujuk di tiap bab blueprint ini. Menu, harga, dan stok harian di aplikasi kaki5 kamu isi sendiri, tidak terisi otomatis dari blueprint ini."
     }
    ],
    "documents": [
     "kartu-stok-freezer-fifo"
    ],
    "checklist": [
     "Tulis target porsi kukus dan pack reseller 30/60/90 hari",
     "Siapkan pencegahan risiko freezer dan bahan tidak konsisten",
     "Tentukan batas stok mati sebelum varian dievaluasi ulang",
     "Tulis syarat data untuk menambah freezer atau varian baru"
    ]
   }
  ],
  "worksheet": [
   [
    {
     "checklistIndex": 0,
     "hint": "Pisahkan dua jalur: pesaing kukus dijual per porsi siap makan, pesaing frozen per pack. Tulis harga yang kamu lihat sendiri, jangan mengarang.",
     "fields": [
      {
       "key": "pesaing_dimsum",
       "label": "Pesaing kukus & frozen terdekat (satu baris satu pesaing)",
       "type": "textarea",
       "placeholder": "Contoh:\nDimsum Bu Ani — kukus 5 pcs Rp18.000\nToko Frozen Berkah — pack isi 10 Rp38.000",
       "required": true
      },
      {
       "key": "pesaing_harga_porsi",
       "label": "Harga tengah pesaing kukus",
       "type": "number",
       "placeholder": "Contoh: 18000",
       "unit": "Rp/porsi",
       "required": true
      },
      {
       "key": "pesaing_harga_pack",
       "label": "Harga tengah pesaing pack frozen",
       "type": "number",
       "placeholder": "Contoh: 38000",
       "unit": "Rp/pack",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Toko frozen, kantin, penjual online. Catat freezer mereka dan perkiraan kebutuhan pack-nya.",
     "fields": [
      {
       "key": "calon_reseller_dimsum",
       "label": "Calon reseller di sekitarmu",
       "type": "textarea",
       "placeholder": "Contoh:\nToko Frozen Berkah — punya freezer box\nKantin sekolah — jualan hari sekolah",
       "required": true
      },
      {
       "key": "calon_reseller_kebutuhan",
       "label": "Perkiraan kebutuhan calon reseller",
       "type": "text",
       "placeholder": "Contoh: kantin ±20 pack/minggu, toko frozen belum tahu"
      }
     ]
    },
    {
     "checklistIndex": 2,
     "hint": "Tester kukus membuktikan rasa. Yang bertanya harga pack adalah sinyal calon reseller — catat namanya.",
     "fields": [
      {
       "key": "hasil_tester_dimsum",
       "label": "Hasil tester & siapa yang bertanya harga pack",
       "type": "textarea",
       "placeholder": "Contoh: Bu Ani saus enak, isian kurang padat. Pemilik kantin tanya harga pack isi 10.",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "hint": "Dua daftar terpisah supaya tawaran kukus dan tawaran reseller tidak tercampur.",
     "fields": [
      {
       "key": "daftar_kukus_reseller",
       "label": "Daftar pembeli kukus vs calon reseller + 5 target pertama tiap jalur",
       "type": "textarea",
       "placeholder": "Kukus: kos, kantor, pengajian…\nReseller: toko frozen, kantin…",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 4,
     "hint": "Satu tabel pembanding untuk menentukan harga Bab 2. Isi pcs-nya juga, harga tanpa isi tidak bisa dibandingkan.",
     "fields": [
      {
       "key": "tabel_harga_pesaing",
       "label": "Tabel harga pesaing per porsi & per pack",
       "type": "textarea",
       "placeholder": "Nama — kukus/frozen — isi pcs — harga — saus/keterangan",
       "required": true
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "hint": "Menu ramping lebih gampang konsisten. Kunci 3 varian inti, saus pendamping, isi porsi, dan isi pack.",
     "fields": [
      {
       "key": "varian_inti_dimsum",
       "label": "3 varian inti + saus pendamping",
       "type": "textarea",
       "placeholder": "Contoh:\nSiomay ayam-udang (andalan) + saus sambal\nHakau\nLumpia kulit tahu",
       "required": true
      },
      {
       "key": "isi_porsi_pcs",
       "label": "Isi 1 porsi kukus",
       "type": "number",
       "placeholder": "Contoh preset: 5",
       "unit": "pcs/porsi",
       "required": true
      },
      {
       "key": "isi_pack_pcs",
       "label": "Isi 1 pack frozen",
       "type": "number",
       "placeholder": "Contoh: 10",
       "unit": "pcs/pack",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Harga reseller harus menyisakan untung untuk reseller dan untukmu. Bandingkan dengan harga pesaing Bab 1.",
     "fields": [
      {
       "key": "harga_porsi_kukus",
       "label": "Harga eceran per porsi kukus",
       "type": "number",
       "placeholder": "Contoh preset: 22000",
       "unit": "Rp/porsi",
       "required": true
      },
      {
       "key": "harga_pack_ecer",
       "label": "Harga eceran per pack frozen",
       "type": "number",
       "placeholder": "Contoh: 42000",
       "unit": "Rp/pack",
       "required": true
      },
      {
       "key": "harga_pack_reseller",
       "label": "Harga reseller per pack frozen",
       "type": "number",
       "placeholder": "Contoh: 36000",
       "unit": "Rp/pack",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "hint": "Aturan tertulis sebelum order pertama, supaya ongkir dan tempo tidak jadi ribut belakangan.",
     "fields": [
      {
       "key": "min_order_reseller",
       "label": "Minimal order harga reseller",
       "type": "number",
       "placeholder": "Contoh: 10",
       "unit": "pack",
       "required": true
      },
      {
       "key": "aturan_ongkir_reseller",
       "label": "Aturan ongkir & bayar order pertama",
       "type": "textarea",
       "placeholder": "Contoh: Gratis antar radius 3 km minimal 20 pack. Reseller baru bayar dulu, tempo menyusul bila rutin.",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "hint": "Reseller menjual lagi di harga ecer pack-mu. Selisihnya adalah ruang untung mereka.",
     "fields": [
      {
       "key": "margin_reseller_pack",
       "label": "Ruang untung reseller per pack (harga ecer pack dikurangi harga reseller)",
       "type": "number",
       "placeholder": "Contoh: 42000 - 36000 = 6000",
       "unit": "Rp/pack",
       "required": true
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "hint": "Kapasitas nyata dihitung dengan pack kemasanmu sendiri, bukan cuma liter brosur. Listrik freezer diukur dari token/meteran.",
     "fields": [
      {
       "key": "kapasitas_freezer_pack",
       "label": "Kapasitas freezer dalam pack",
       "type": "number",
       "placeholder": "Contoh: 80",
       "unit": "pack",
       "required": true
      },
      {
       "key": "listrik_freezer_bulan",
       "label": "Listrik freezer per bulan (hasil ukurmu)",
       "type": "number",
       "placeholder": "Contoh: 100000",
       "unit": "Rp/bln",
       "required": true
      },
      {
       "key": "modal_freezer_alat",
       "label": "Modal freezer + alat inti",
       "type": "number",
       "placeholder": "Contoh preset total modal 4000000; freezer baru 100L saja ±2,0–2,8 jt",
       "unit": "Rp",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "HPP dihitung per batch lalu diturunkan ke pcs, porsi, dan pack. Biaya lain batch = gas/listrik produksi + transport bahan, di luar upah helper (Bab 8) supaya tidak dobel.",
     "fields": [
      {
       "key": "hpp_bahan_batch",
       "label": "Biaya bahan 1 batch (ayam, udang, kulit, tapioka, bumbu)",
       "type": "number",
       "placeholder": "Contoh: 180000 untuk 100 pcs bagus",
       "unit": "Rp/batch",
       "required": true
      },
      {
       "key": "hasil_pcs_batch",
       "label": "Hasil pcs bagus 1 batch",
       "type": "number",
       "placeholder": "Contoh: 100",
       "unit": "pcs/batch",
       "required": true
      },
      {
       "key": "hpp_lain_batch",
       "label": "Biaya lain 1 batch di luar upah (gas, listrik produksi, transport)",
       "type": "number",
       "placeholder": "Contoh: 10000",
       "unit": "Rp/batch",
       "required": true
      },
      {
       "key": "hpp_kemasan_pack",
       "label": "Kemasan per pack (vacuum + label + saus sachet)",
       "type": "number",
       "placeholder": "Contoh: 2500",
       "unit": "Rp/pack",
       "required": true
      },
      {
       "key": "hpp_saus_kemasan_porsi",
       "label": "Saus + kemasan per porsi kukus",
       "type": "number",
       "placeholder": "Contoh preset: 2000",
       "unit": "Rp/porsi",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "hint": "Alat wajib dibeli dulu, yang menyusul dari keuntungan. Cadangan jangan dipangkas demi terlihat masuk modal contoh.",
     "fields": [
      {
       "key": "modal_wajib_dimsum",
       "label": "Modal wajib di luar freezer/alat inti (stok awal bahan & kemasan)",
       "type": "number",
       "placeholder": "Contoh: 800000",
       "unit": "Rp",
       "required": true
      },
      {
       "key": "dana_cadangan_dimsum",
       "label": "Dana cadangan operasional",
       "type": "number",
       "placeholder": "Contoh: 500000",
       "unit": "Rp",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "hint": "Dua label BEP: impas biaya tetap saja, dan impas + target penghasilan pemilik. Biaya tetap di sini di luar listrik freezer (sudah di grup pertama) supaya tidak dobel.",
     "fields": [
      {
       "key": "biaya_tetap_bulan_dimsum",
       "label": "Biaya tetap per bulan di luar listrik freezer (air, transport, pulsa/data, perawatan)",
       "type": "number",
       "placeholder": "Contoh: 600000 (dengan listrik ±100000 total tetap ±700000)",
       "unit": "Rp/bln",
       "required": true
      },
      {
       "key": "target_penghasilan_dimsum",
       "label": "Target penghasilan pemilik per bulan",
       "type": "number",
       "placeholder": "Contoh: 3000000",
       "unit": "Rp/bln",
       "required": true
      },
      {
       "key": "hari_operasional_bulan",
       "label": "Hari jualan per bulan",
       "type": "number",
       "placeholder": "Contoh: 24 (kalkulator memakai 30)",
       "unit": "hari/bln",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 4,
     "hint": "Jalur reseller memang lebih tipis dari kukus. Yang dicek: dua-duanya masih menyisakan untung sesudah HPP dan upah.",
     "fields": [
      {
       "key": "cek_margin_dua_jalur",
       "label": "Hasil cek margin kukus vs reseller menurut hitunganmu",
       "type": "textarea",
       "placeholder": "Contoh: kukus sisa Rp9.500/porsi (43%), reseller sisa Rp12.500/pack (35%)",
       "required": true
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "hint": "Bandingkan 2–3 supplier, sekalian catat cadangan tiap bahan kritis. Tulis tanggal cek harganya.",
     "fields": [
      {
       "key": "supplier_bahan_dimsum",
       "label": "Supplier ayam, udang, kulit + cadangan tiap bahan",
       "type": "textarea",
       "placeholder": "Contoh: Pasar pagi Pak Dedi — fillet Rp…/kg (cek 12 Des). Cadangan: pasar sore.",
       "required": true
      },
      {
       "key": "harga_ayam_udang",
       "label": "Harga patokan ayam fillet & udang kupas",
       "type": "text",
       "placeholder": "Contoh: fillet Rp…/kg, udang kupas Rp…/kg (perhatikan glazing)",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Resep dalam gram, bukan kira-kira. Hasil pcs resep harus cocok dengan hasil pcs batch Bab 3.",
     "fields": [
      {
       "key": "resep_batch_gram",
       "label": "Resep standar 1 batch (bahan + gram)",
       "type": "textarea",
       "placeholder": "Ayam fillet … g\nUdang … g\nTapioka … g\nBumbu … g",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "hint": "Uji kukus langsung dan sesudah dibekukan lalu dikukus lagi. Yang dijual adalah pengalaman kedua itu.",
     "fields": [
      {
       "key": "hasil_uji_batch_dimsum",
       "label": "Hasil uji batch: rasa & tekstur",
       "type": "textarea",
       "placeholder": "Contoh: kukus langsung kenyal; sesudah beku-cair kulit agak sobek",
       "required": true
      },
      {
       "key": "pcs_gagal_uji",
       "label": "Pcs gagal pada uji batch",
       "type": "number",
       "placeholder": "Contoh: 5",
       "unit": "pcs"
      }
     ]
    },
    {
     "checklistIndex": 3,
     "hint": "Dua angka standar ini membuat batch kesepuluh sama dengan batch pertama dan HPP bisa dipercaya.",
     "fields": [
      {
       "key": "berat_isian_pcs",
       "label": "Berat isian per pcs",
       "type": "number",
       "placeholder": "Contoh: 20",
       "unit": "gram/pcs",
       "required": true
      },
      {
       "key": "pcs_per_batch_standar",
       "label": "Pcs hasil standar per batch",
       "type": "number",
       "placeholder": "Contoh: 100",
       "unit": "pcs/batch",
       "required": true
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "hint": "Urutan tidak boleh dilompati: adonan, bentuk, kukus, dinginkan, bekukan, vacuum, label, freezer.",
     "fields": [
      {
       "key": "urutan_batch_dimsum",
       "label": "Urutan produksi batch versimu",
       "type": "textarea",
       "placeholder": "1. Adonan sesuai resep Bab 4\n2. Timbang isian, bentuk\n3. Kukus\n4. Dinginkan sampai uap hilang\n5. Bekukan, vacuum, label",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Pcs sobek/gagal tidak masuk pack jual. Standar ini dirujuk SOP Produksi dan dokumen SDM.",
     "fields": [
      {
       "key": "standar_qc_pcs",
       "label": "Standar cek kualitas sebelum dibekukan",
       "type": "textarea",
       "placeholder": "Contoh: bentuk utuh tidak sobek, berat isian sesuai standar, cicip 1 pcs per batch",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "hint": "Umur simpan ditetapkan dari uji simpan produkmu dan ketentuan izin edarmu, bukan meniru label merek lain.",
     "fields": [
      {
       "key": "format_label_batch",
       "label": "Format label pack",
       "type": "textarea",
       "placeholder": "Nama usaha — varian — isi pcs — berat bersih — tanggal produksi — baik digunakan sebelum — kode batch — cara simpan & kukus",
       "required": true
      },
      {
       "key": "umur_simpan_hari",
       "label": "Umur simpan frozen hasil ujimu",
       "type": "number",
       "placeholder": "Isi dari uji simpanmu sendiri",
       "unit": "hari",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "hint": "Satu batch penuh dari mulai sampai masuk freezer adalah patokan kapasitas harianmu.",
     "fields": [
      {
       "key": "waktu_batch_menit",
       "label": "Waktu 1 batch penuh",
       "type": "number",
       "placeholder": "Contoh: 180",
       "unit": "menit",
       "required": true
      },
      {
       "key": "kapasitas_batch_pcs",
       "label": "Kapasitas produksi per hari produksi",
       "type": "number",
       "placeholder": "Contoh: 200",
       "unit": "pcs/hari",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 4,
     "hint": "Pcs gagal ikut ditanggung HPP per pcs bagus. Persentase yang naik adalah sinyal QC, bukan sinyal menaikkan harga dulu.",
     "fields": [
      {
       "key": "persen_pcs_gagal",
       "label": "Persentase pcs gagal per batch terakhir",
       "type": "number",
       "placeholder": "Contoh: 5",
       "unit": "%",
       "required": true
      },
      {
       "key": "batas_pcs_gagal",
       "label": "Batas maksimal pcs gagal per batch",
       "type": "number",
       "placeholder": "Contoh: 10",
       "unit": "%",
       "required": true
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "hint": "FIFO: pack masuk duluan keluar duluan. Target freezer ≤−18°C, dicek pagi dan malam.",
     "fields": [
      {
       "key": "susunan_freezer_fifo",
       "label": "Susunan rak freezer per varian + jadwal cek suhu",
       "type": "textarea",
       "placeholder": "Contoh: siomay rak atas batch tertua di depan; cek suhu pagi & malam",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Stok minimum memicu produksi lagi. Stok maksimum tidak boleh melebihi kapasitas freezer Bab 3.",
     "fields": [
      {
       "key": "stok_min_pack",
       "label": "Stok minimum total",
       "type": "number",
       "placeholder": "Contoh: 20",
       "unit": "pack",
       "required": true
      },
      {
       "key": "stok_maks_pack",
       "label": "Stok maksimum total",
       "type": "number",
       "placeholder": "Contoh: 70",
       "unit": "pack",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "hint": "Listrik padam: freezer jangan dibuka-buka. Kontak freezer titipan dicari sebelum darurat.",
     "fields": [
      {
       "key": "rencana_freezer_mati",
       "label": "Rencana listrik padam & freezer rusak",
       "type": "textarea",
       "placeholder": "Contoh: jangan buka freezer, siapkan cooler + es, pindah batch tertua dulu",
       "required": true
      },
      {
       "key": "freezer_titipan_cadangan",
       "label": "Freezer titipan terdekat",
       "type": "text",
       "placeholder": "Contoh: Toko Frozen Berkah, kontak …"
      }
     ]
    },
    {
     "checklistIndex": 3,
     "hint": "Uji rute terjauhmu sekali sebelum menjanjikannya ke reseller. Pack tiba mencair berarti radius atau pendinginmu belum sanggup.",
     "fields": [
      {
       "key": "uji_antar_terjauh",
       "label": "Hasil uji pengantaran terjauh",
       "type": "textarea",
       "placeholder": "Contoh: 45 menit perjalanan, pack tiba masih keras beku",
       "required": true
      },
      {
       "key": "kondisi_pack_tiba",
       "label": "Kondisi pack saat tiba & keputusan radius antar",
       "type": "text",
       "placeholder": "Contoh: masih beku; radius antar maksimal … km"
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "hint": "Dua daftar harga dipisah jelas: menu kukus untuk pembeli harian, daftar pack untuk reseller.",
     "fields": [
      {
       "key": "katalog_dua_jalur",
       "label": "Katalog dua jalur (menu kukus + daftar harga reseller)",
       "type": "textarea",
       "placeholder": "Kukus: varian, isi, harga, jam buka\nReseller: isi pack, harga, minimal order, ongkir, retur",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Nama, tanggal tawar, dan jawabannya — bukan sekadar niat menawarkan.",
     "fields": [
      {
       "key": "daftar_10_reseller",
       "label": "10 calon reseller pertama yang ditawari tester",
       "type": "textarea",
       "placeholder": "Satu baris satu nama tempat",
       "required": true
      },
      {
       "key": "hasil_penawaran_reseller",
       "label": "Hasil penawaran & tindak lanjutnya",
       "type": "textarea",
       "placeholder": "Contoh: kantin sekolah coba 10 pack; toko frozen minta harga turun, ditahan di harga tertulis",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "hint": "Pisahkan order kukus dan reseller. Syarat bayar tiap reseller tertulis, bukan diingat-ingat.",
     "fields": [
      {
       "key": "catatan_sumber_order",
       "label": "Sumber tiap order (kukus vs reseller)",
       "type": "textarea",
       "placeholder": "Contoh: kukus dari grup WA perumahan; pack dari kantin & toko frozen",
       "required": true
      },
      {
       "key": "syarat_bayar_reseller",
       "label": "Syarat bayar tiap reseller",
       "type": "text",
       "placeholder": "Contoh: kantin tunai; toko frozen tempo 7 hari sesudah 3x order bersih",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "hint": "Titip jual tanpa aturan tertulis adalah stokmu yang berisiko kedaluwarsa di toko orang.",
     "fields": [
      {
       "key": "aturan_titip_jual",
       "label": "Aturan titip jual: cek stok, retur, pack kedaluwarsa ditanggung siapa",
       "type": "textarea",
       "placeholder": "Contoh: cek stok tiap Senin; pack rusak karena kirim diganti; pack kedaluwarsa di toko ditanggung …",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 4,
     "hint": "Piutang reseller tidak boleh mengunci modal bahan batch berikutnya.",
     "fields": [
      {
       "key": "batas_piutang_reseller",
       "label": "Batas piutang per reseller",
       "type": "number",
       "placeholder": "Contoh: 500000",
       "unit": "Rp/reseller",
       "required": true
      },
      {
       "key": "syarat_naik_tempo",
       "label": "Syarat reseller boleh naik tempo",
       "type": "text",
       "placeholder": "Contoh: 3x order tunai tepat waktu, lalu tempo 7 hari",
       "required": true
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "hint": "Hari produksi mengikuti stok minimum dan pesanan reseller pasti, bukan tebakan.",
     "fields": [
      {
       "key": "jadwal_produksi_dimsum",
       "label": "Jadwal produksi / pemicu batch",
       "type": "text",
       "placeholder": "Contoh: produksi Selasa & Jumat, atau saat stok menyentuh minimum",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Varian, tiga harga dua jalur, dan stok awal kamu isi sendiri di kaki5; blueprint tidak mengisinya otomatis.",
     "fields": [
      {
       "key": "status_kaki5_dimsum",
       "label": "Status kaki5: varian, harga dua jalur, stok awal",
       "type": "text",
       "placeholder": "Contoh: 3 varian terisi, harga kukus/ecer/reseller terpisah, stok awal cocok kartu stok",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "hint": "Review mingguan cukup 15 menit: margin per jalur, retur, waste, batch tertua, piutang lewat tempo.",
     "fields": [
      {
       "key": "kpi_mingguan_dimsum",
       "label": "KPI mingguan terakhir",
       "type": "textarea",
       "placeholder": "Porsi kukus … pack ecer … pack reseller … retur … waste … piutang lewat tempo …",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "hint": "Upah helper masuk HPP. Kosong/0 berarti dikerjakan pemilik dan margin masih termasuk upah pemilik.",
     "fields": [
      {
       "key": "peran_helper_dimsum",
       "label": "Pembagian peran, jadwal batch & dasar upah helper",
       "type": "textarea",
       "placeholder": "Contoh: pemilik adonan+QC; helper bentuk/kukus; upah per 100 pcs lolos QC",
       "required": true
      },
      {
       "key": "upah_helper_batch",
       "label": "Upah helper per batch",
       "type": "number",
       "placeholder": "Contoh: 20000; kosongkan bila dikerjakan pemilik",
       "unit": "Rp/batch"
      }
     ]
    },
    {
     "checklistIndex": 4,
     "hint": "Dua jalur dibaca terpisah: margin kukus bisa sehat sementara margin reseller bocor, atau sebaliknya.",
     "fields": [
      {
       "key": "laporan_dua_jalur",
       "label": "Laporan penjualan & margin kukus vs reseller minggu ini",
       "type": "textarea",
       "placeholder": "Kukus: … porsi, sisa …\nReseller: … pack, sisa …",
       "required": true
      },
      {
       "key": "target_reseller_aktif",
       "label": "Target reseller aktif",
       "type": "number",
       "placeholder": "Contoh: 5",
       "unit": "reseller"
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "hint": "Target diturunkan dari BEP dua label Bab 3 dan kapasitas batch Bab 5, bukan angka motivasi.",
     "fields": [
      {
       "key": "target_30_dimsum",
       "label": "Target 30 hari (porsi kukus & pack reseller)",
       "type": "text",
       "placeholder": "Contoh: 15 porsi-equivalent/hari, 2 reseller uji jual",
       "required": true
      },
      {
       "key": "target_60_dimsum",
       "label": "Target 60 hari",
       "type": "text",
       "placeholder": "Contoh: 25 porsi-equivalent/hari, reseller order ulang",
       "required": true
      },
      {
       "key": "target_90_dimsum",
       "label": "Target 90 hari",
       "type": "text",
       "placeholder": "Contoh: mendekati target sehat 30 porsi-equivalent/hari",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Satu pencegahan konkret per risiko: freezer, bahan, rantai dingin, tempo macet, stok mati.",
     "fields": [
      {
       "key": "pencegahan_risiko_dimsum",
       "label": "Pencegahan risiko utama",
       "type": "textarea",
       "placeholder": "Freezer: …\nBahan: …\nTempo macet: …",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "hint": "Batas ditetapkan sebelum panik: kapan varian dievaluasi dan berapa modal uji maksimalmu.",
     "fields": [
      {
       "key": "batas_stok_mati",
       "label": "Batas stok mati pemicu evaluasi varian",
       "type": "text",
       "placeholder": "Contoh: tidak bergerak mendekati kedaluwarsa 2 batch berturut-turut",
       "required": true
      },
      {
       "key": "batas_modal_uji_dimsum",
       "label": "Batas modal uji sebelum berhenti/evaluasi besar",
       "type": "number",
       "placeholder": "Contoh: 1000000",
       "unit": "Rp"
      }
     ]
    },
    {
     "checklistIndex": 3,
     "hint": "Freezer/varian/helper ditambah dari data order ditolak dan stok mentok, bukan sekali ramai.",
     "fields": [
      {
       "key": "syarat_tambah_freezer_varian",
       "label": "Syarat data menambah freezer atau varian",
       "type": "textarea",
       "placeholder": "Contoh: stok maksimum mentok + order ditolak berulang 4 minggu",
       "required": true
      },
      {
       "key": "keputusan_ekspansi_dimsum",
       "label": "Keputusan ekspansi & alasannya dari data",
       "type": "textarea",
       "placeholder": "Contoh: tunda freezer kedua sampai reseller aktif 5",
       "required": true
      },
      {
       "key": "tanggal_evaluasi_dimsum",
       "label": "Tanggal evaluasi 90 hari",
       "type": "text",
       "placeholder": "Contoh: 12 Maret 2027",
       "required": true
      }
     ]
    }
   ]
  ],
  "sop": [
   {
    "id": "sop-produksi-batch-dimsum",
    "category": "SOP produksi",
    "title": "SOP Produksi Batch Dimsum",
    "purpose": "Mengatur satu batch {{nama_usaha}} dari target sampai masuk freezer supaya hasil tiap batch konsisten, tidak ada dimsum menunggu lama di suhu ruang, dan pcs gagal tercatat — bukan hilang diam-diam. Standar rasa dan ukuran mengikuti dokumen Standar Adonan & QC per Pcs Dimsum (Bab 4).",
    "useWhen": "Dipakai setiap hari produksi batch (Bab 5), sebelum adonan dibuat. Target batch diambil dari kartu stok dan pesanan reseller, bukan tebakan.",
    "sections": [
     {
      "heading": "Tentukan target sebelum mengadon",
      "items": [
       "Cek kartu stok freezer: varian yang menyentuh stok minimum (worksheet Bab 6: stok_min_pack) dan pesanan reseller yang sudah pasti hari ini. Tulis target: varian ________, target ________ pcs / ________ pack.",
       "Target tidak melebihi sisa kapasitas freezer (worksheet Bab 3: kapasitas_freezer_pack dikurangi stok sekarang) dan kemampuan pengerjaan dari catatan batch patokan (worksheet Bab 5: kapasitas_batch_pcs).",
       "Siapkan bahan dan alat sebelum mulai (mise en place): bahan tertimbang sesuai resep gram Bab 4, kulit tidak kering, loyang dan alas bersih, kemasan vacuum dan label siap. Ayam dan udang tetap dingin sampai diolah; jangan dikeluarkan semua sekaligus bila batch besar.",
       "Cuci tangan, ikat rambut, pisahkan alat bahan mentah dari makanan matang. Orang yang sedang sakit perut/demam tidak memegang makanan jadi."
      ]
     },
     {
      "heading": "Urutan batch yang tidak boleh dilompati",
      "items": [
       "Timbang bahan sesuai resep standar per batch; catat bila ada bahan pengganti — penggantian tanpa catatan membuat rasa batch berikutnya tidak bisa ditelusuri.",
       "Buat adonan, lalu kukus 2–3 pcs contoh untuk uji rasa dan tekstur sebelum membentuk seluruh batch. Adonan yang rasanya meleset diperbaiki di tahap ini.",
       "Adonan yang menunggu dibentuk ditutup dan dijaga dingin; batas tunggu usaha ini ________ menit. Melewati batas itu adonan dicek ulang rasa dan suhunya sebelum dilanjut.",
       "Bentuk dengan berat isian per pcs sesuai standar (worksheet Bab 4: berat_isian_pcs). Pcs kulit sobek, lipatan terbuka, atau isian keluar dipisahkan saat itu juga — tidak masuk pack jual, tidak dicampur lagi ke adonan matang.",
       "Kukus per loyang dengan waktu standar tiap varian, lalu lanjut ke SOP Kukus, Dinginkan & Bekukan tanpa jeda panjang di suhu ruang."
      ]
     },
     {
      "heading": "Standar lolos, gagal, dan pengecualian",
      "items": [
       "Batch lolos bila contoh kukus kenyal, tidak lembek, gurih seimbang, tidak amis, dan bentuk antar pcs dalam satu pack terlihat seragam.",
       "Batch gagal rasa tidak dijual sebagai produk utama dan tidak dioplos ke batch bagus. Penyebabnya ditulis di catatan batch; keputusan buang/olah ulang hanya oleh pemilik.",
       "Pcs gagal dipakai untuk tester/konsumsi sendiri sesuai aturan usaha ini: __________________. Jumlahnya tetap dicatat karena ikut menanggung HPP per pcs bagus.",
       "Bila persen pcs gagal melewati batas (worksheet Bab 5: batas_pcs_gagal), produksi berikutnya berhenti dulu untuk mencari penyebab: kulit kering, isian terlalu basah, tangan belum terlatih, atau target terlalu besar untuk waktu yang ada."
      ]
     },
     {
      "heading": "Catatan batch (diisi hari itu juga)",
      "items": [
       "Tanggal & jam produksi: ____________  Varian: ____________  Target pcs: ________",
       "Hasil: pcs bagus ________, pcs gagal/sobek ________ (________ %), pack jadi ________, kode batch ____________.",
       "Waktu mulai–selesai: ____________  Yang mengerjakan: __________________",
       "Catatan rasa/tekstur contoh kukus dan masalah batch ini: ________________________________________",
       "Pack masuk freezer dicatat ke Kartu Stok Freezer & Rotasi FIFO pada hari yang sama; stok di aplikasi kaki5 disamakan sesudahnya."
      ]
     }
    ]
   },
   {
    "id": "standar-adonan-qc-dimsum",
    "category": "Standar kualitas",
    "title": "Standar Adonan & QC per Pcs Dimsum",
    "purpose": "Menjadi patokan bahan, rasa, tekstur, dan ukuran {{nama_usaha}} supaya batch kesepuluh sama dengan batch pertama, siapa pun yang membentuknya. Isian gram diisi dari worksheet Bab 4 (resep_batch_gram, berat_isian_pcs).",
    "useWhen": "Ditempel di area produksi (Bab 4) dan dipakai saat belanja bahan, membuat adonan, dan cek contoh kukus tiap batch.",
    "sections": [
     {
      "heading": "Patokan bahan diterima / ditolak",
      "items": [
       "Ayam diterima: segar, tidak berbau, tidak berlendir, warna wajar. Ditolak: bau asam/amis menyengat, berlendir, atau sudah ragu kesegarannya — bahan ragu tidak 'diselamatkan' dengan bumbu lebih banyak.",
       "Udang diterima: segar, daging kenyal, tidak berbau menyengat. Udang kupas beku dicek kadar air/glazing-nya; berat yang dibayar harus sebanding dengan daging yang benar-benar dipakai, dan itu dicatat untuk HPP Bab 3.",
       "Kulit dimsum diterima: lentur, tidak kering, tidak retak saat dilipat. Kulit kaku/retak tidak dipakai untuk pack jual karena lipatan mudah sobek sesudah beku.",
       "Tapioka, bumbu, minyak wijen, dan bahan saus memakai merek dan takaran yang sama. Ganti merek berarti uji rasa batch kecil dulu, bukan langsung produksi untuk dijual.",
       "Supplier utama dan cadangan tiap bahan kritis tertulis di worksheet Bab 4; harga patokan dicatat beserta tanggal ceknya."
      ]
     },
     {
      "heading": "Resep standar dan cara mengadon",
      "items": [
       "Resep standar per batch (gram): ayam ________, udang ________, tapioka ________, bumbu ________, minyak wijen ________, bahan lain ________. Hasil standar: ________ pcs bagus per batch.",
       "Berat isian per pcs: siomay ________ gram, hakau ________ gram, lumpia kulit tahu ________ gram. Timbang di awal sampai tangan terbiasa; cek ulang tiap ganti bahan, kulit, atau helper.",
       "Bahan dingin saat diolah. Adonan diaduk satu arah sampai kalis dan lengket; terlalu lembek ditambah tapioka sedikit demi sedikit, bukan sekaligus, dan tambahan itu dicatat sebagai versi resep baru bila permanen.",
       "Perubahan resep dicatat sebagai versi baru bertanggal dan diuji dulu. Jangan eksperimen di batch yang akan dikirim ke reseller."
      ]
     },
     {
      "heading": "QC sebelum dibekukan",
      "items": [
       "Uji kukus 2–3 pcs contoh dari adonan sebelum membentuk seluruh batch: tekstur kenyal tidak lembek, rasa gurih seimbang, tidak amis, kulit tidak keras.",
       "Pcs lolos: bentuk rapi, lipatan tertutup, isian tidak keluar, ukuran seragam dalam satu pack. Pcs gagal: sobek, terbuka, ukuran jauh menyimpang — dipisahkan, dihitung, dan tidak masuk pack jual.",
       "Yang wajib dibuang, bukan diperbaiki: pcs yang jatuh, terkena bahan mentah sesudah matang, atau ragu kebersihannya. Yang bisa diperbaiki hanya cacat bentuk sebelum dikukus.",
       "Foto/patokan ukuran pcs standar ditempel di area bentuk: __________________. Helper baru membandingkan hasil bentuknya ke patokan ini selama pelatihan.",
       "Hasil QC batch (pcs bagus, pcs gagal, catatan rasa) ditulis di catatan batch SOP Produksi Batch; persen gagal di atas batas worksheet Bab 5 memicu evaluasi penyebab."
      ]
     }
    ]
   },
   {
    "id": "sop-kukus-dinginkan-bekukan",
    "category": "SOP rantai dingin",
    "title": "SOP Kukus, Dinginkan & Bekukan Dimsum",
    "purpose": "Menjaga tekstur dan keamanan dimsum frozen {{nama_usaha}}: matang sempurna, didinginkan dengan benar, dibekukan tidak menempel, tersegel rapat, dan langsung masuk freezer ≤−18°C.",
    "useWhen": "Dipakai di setiap batch (Bab 5), dari kukusan sampai vacuum, label, dan masuk freezer.",
    "sections": [
     {
      "heading": "Urutan kerja",
      "items": [
       "Kukus sampai matang merata sesuai waktu standar per varian — siomay ________ menit, hakau ________ menit, lumpia kulit tahu ________ menit. Jangan membuka kukusan berulang kali; uap yang hilang membuat matang tidak merata.",
       "Angkat dan dinginkan di rak bersih sampai uap hilang. Dimsum panas tidak langsung divacuum, ditumpuk, atau dimasukkan freezer dalam keadaan beruap — embun yang terperangkap merusak tekstur dan kemasan.",
       "Pendinginan dilakukan di area bersih terlindung dari bahan mentah dan lalat; jangan membiarkan dimsum matang menunggu lama di suhu ruang. Batas tunggu sebelum bekukan usaha ini: ________ menit.",
       "Susun dimsum dingin berjarak di loyang beralas plastik, bekukan dulu sampai permukaan keras agar tidak menempel satu sama lain.",
       "Sesudah keras, masukkan ke kemasan per pack isi ________ pcs, vacuum/seal rapat, cek seal tiap pack (tidak ada jalur udara, tidak bocor saat ditekan ringan), lalu beri label batch.",
       "Pack langsung masuk freezer dan jumlahnya dicatat ke kartu stok hari itu juga. Susun tanpa menutup aliran udara dingin; freezer tidak diisi melebihi kapasitas nyatanya."
      ]
     },
     {
      "heading": "Yang tidak boleh terjadi",
      "items": [
       "Dimsum yang sudah mencair tidak dibekukan ulang untuk dijual sebagai frozen. Pack yang tiba/kembali dalam keadaan mencair lembek ditarik dari stok jual dan dicatat sebagai waste/retur.",
       "Pack bocor, seal tidak rapat, atau tanpa label tanggal tidak masuk stok jual.",
       "Bahan mentah ayam/udang tidak disimpan menetes di atas dimsum matang atau pack jadi, di kulkas maupun freezer.",
       "Mencairkan bahan beku di suhu ruang berjam-jam. Cairkan di chiller (<4°C), air mengalir dingin, atau cara aman lain, lalu segera diolah."
      ]
     },
     {
      "heading": "Cek akhir dan catatan",
      "items": [
       "Cek suhu freezer sesudah pack masuk: target ≤−18°C, dicatat pagi dan malam di kartu stok. Suhu yang tidak tercapai berulang dilaporkan ke pemilik hari itu juga.",
       "Umur simpan pack mengikuti worksheet Bab 5 (umur_simpan_hari) hasil uji simpan sendiri dan ketentuan izin edar yang berlaku — bukan meniru label merek lain.",
       "Catat per batch: jam kukus selesai ________, jam masuk freezer ________, pack jadi ________, pack gagal seal ________, kode batch ____________.",
       "Bila listrik padam di tengah pembekuan, ikuti rencana cadangan di Kartu Stok Freezer & Rotasi FIFO: freezer jangan dibuka-buka, catat jam padam dan menyala lagi."
      ]
     }
    ]
   },
   {
    "id": "label-batch-kedaluwarsa-dimsum",
    "category": "Dokumen label",
    "title": "Label Batch & Kedaluwarsa Pack Frozen",
    "purpose": "Setiap pack {{nama_usaha}} bisa dilacak tanggal produksinya, sehingga stok lama keluar lebih dulu, komplain bisa ditelusuri ke batch-nya, dan pack kedaluwarsa tidak ikut terjual.",
    "useWhen": "Ditempel di setiap pack sebelum masuk freezer dan sebelum dikirim ke reseller (Bab 5). Isi pack dan umur simpan diisi dari worksheet Bab 2 dan Bab 5.",
    "sections": [
     {
      "heading": "Isi label pack",
      "items": [
       "{{nama_usaha}} — Dimsum Frozen",
       "Varian: __________________  Isi: ________ pcs  Berat bersih: ________ gram",
       "Tanggal produksi: ____________  Baik digunakan sebelum: ____________",
       "Kode batch: ____________  Cara simpan: simpan beku di freezer (≤−18°C).",
       "Cara kukus: kukus dari keadaan beku selama ________ menit / sampai matang merata.",
       "Pesan ulang: WA {{wa}}"
      ]
     },
     {
      "heading": "Aturan kode batch dan umur simpan",
      "items": [
       "Kode batch dibuat konsisten dan bisa ditelusuri ke catatan batch, contoh format usaha ini: tanggal-varian-urutan (mis. 1212-SIO-01). Kode yang sama ditulis di catatan batch dan kartu stok.",
       "Tanggal baik digunakan ditetapkan dari uji simpan produk sendiri (kukus ulang pack simpanan berkala, catat kapan kualitas turun) dan aturan izin edar yang berlaku. Jangan menyalin umur simpan merek lain atau mengarang angka bulan.",
       "Label pack titip toko dan pack kirim langsung memakai format yang sama; stok titipan tetap tercatat di kartu stok sampai terjual.",
       "Klaim pada label hanya yang terbukti: nama produk, isi, berat, cara simpan/kukus. Logo atau klaim halal/izin hanya dicantumkan bila sertifikat/izinnya benar-benar sudah terbit untuk produk itu."
      ]
     },
     {
      "heading": "Penarikan pack kedaluwarsa",
      "items": [
       "Pack tanpa label tanggal tidak boleh masuk stok jual dan tidak boleh dikirim ke reseller.",
       "Pack melewati tanggal baik digunakan ditarik dari stok, dipisahkan fisiknya dari stok jual, dan dicatat jumlah serta kode batch-nya sebagai waste di kartu stok dan KPI mingguan Bab 8.",
       "Pack kedaluwarsa tidak didiskon diam-diam, tidak dioplos, dan tidak diberikan sebagai tester.",
       "Komplain pembeli/reseller selalu meminta foto label dan kode batch; batch yang sama dicek stok sisanya hari itu juga sebelum pack lain dari batch itu terjual lagi."
      ]
     }
    ]
   },
   {
    "id": "kartu-stok-freezer-fifo",
    "category": "Kartu stok",
    "title": "Kartu Stok Freezer & Rotasi FIFO",
    "purpose": "Mengendalikan stok pack per varian di freezer {{nama_usaha}}: tahu jumlah nyata, stok minimum untuk produksi lagi, batch tertua selalu keluar pertama, dan suhu freezer tercatat. Angka stok diisi dari worksheet Bab 3 dan Bab 6.",
    "useWhen": "Diperbarui setiap pack masuk/keluar freezer (Bab 3, 6, 9), dicek fisik seminggu sekali, dan jadi pemicu jadwal produksi Bab 8.",
    "sections": [
     {
      "heading": "Format kartu stok per varian",
      "items": [
       "Varian: __________________  Isi per pack: ________ pcs  Stok minimum: ________ pack  Stok maksimum: ________ pack  Kapasitas freezer: ________ pack.",
       "Kolom: Tanggal | Kode batch masuk | Pack masuk | Pack keluar ecer | Pack keluar reseller | Pack waste/retur | Sisa pack | Batch tertua di freezer.",
       "Satu kartu untuk satu varian. Stok kukus siap makan hari itu dicatat terpisah dari stok frozen.",
       "Suhu freezer pagi: ________ °C  Malam: ________ °C  (target ≤−18°C). Suhu tidak tercapai dicatat beserta tindakannya, bukan dikosongkan."
      ]
     },
     {
      "heading": "Aturan FIFO dan pemicu produksi",
      "items": [
       "Pack batch tertua ditaruh paling depan/atas dan diambil lebih dulu (FIFO), untuk ecer, reseller, maupun titip toko. Pack baru masuk di belakang/bawah.",
       "Stok menyentuh minimum = jadwal produksi batch berikutnya ditentukan hari itu juga (Bab 8), dengan target dari SOP Produksi Batch.",
       "Stok mendekati maksimum = produksi varian itu ditahan. Memproduksi melewati kapasitas freezer menutup aliran udara dingin dan mengunci modal di stok yang belum tentu bergerak.",
       "Batch tertua yang mendekati tanggal baik digunakan ditandai di kartu dan diprioritaskan jual; yang melewati tanggal ditarik dan dicatat waste mengikuti dokumen Label Batch & Kedaluwarsa."
      ]
     },
     {
      "heading": "Cek fisik, selisih, dan darurat freezer",
      "items": [
       "Cek fisik seminggu sekali: hitung pack per varian dan per batch, cocokkan dengan kartu dan stok di aplikasi kaki5. Selisih dicari penyebabnya minggu itu juga — salah catat, waste belum tercatat, atau pack keluar tanpa catatan — lalu kartu dikoreksi dengan catatan, bukan dihapus diam-diam.",
       "Listrik padam: freezer jangan dibuka-buka, catat jam padam dan menyala lagi. Siapkan cooler box, es/ice gel, dan kontak freezer titipan terdekat: __________________ (worksheet Bab 6).",
       "Freezer rusak: pindahkan pack ke cooler ber-es atau freezer titipan secepatnya, urut dari batch tertua dan varian termahal; hubungi teknisi di hari yang sama.",
       "Sesudah darurat, periksa kondisi pack sebelum dijual lagi. Pack mencair lembek, kemasan rusak, atau ragu keamanannya ditarik dan dicatat waste; kejadian dan kerugiannya ditulis untuk keputusan stok maksimum berikutnya."
      ]
     }
    ]
   },
   {
    "id": "sop-antar-rantai-dingin-dimsum",
    "category": "SOP pengantaran",
    "title": "SOP Pengantaran Dimsum Frozen (Rantai Dingin)",
    "purpose": "Memastikan pack {{nama_usaha}} tetap beku selama perjalanan ke reseller dan pembeli, sehingga kualitas dan sisa umur simpan tidak rusak di jalan. Radius antar ditetapkan dari uji pengantaran worksheet Bab 6.",
    "useWhen": "Dipakai setiap pengiriman pack frozen (Bab 6), dekat maupun jauh, termasuk titip toko dan kirim marketplace.",
    "sections": [
     {
      "heading": "Persiapan kirim",
      "items": [
       "Siapkan kendaraan, cooler box, dan ice gel/es lebih dulu. Pack diambil dari freezer paling akhir, bukan dikeluarkan lalu ditinggal menyiapkan hal lain.",
       "Jumlah ice gel/es mengikuti jarak dan lama perjalanan usaha ini: radius dekat ________, radius terjauh ________. Cooler disusun rapat supaya tidak banyak ruang udara hangat.",
       "Cek label tiap pack: varian, jumlah, kode batch, dan tanggal sesuai pesanan; ambil batch tertua lebih dulu (FIFO).",
       "Catat jam pack keluar freezer dan perkiraan jam tiba. Kabari penerima lewat WA {{wa}} saat berangkat dan perkiraan tiba, supaya penerima siap langsung memasukkan ke freezer.",
       "Rute banyak reseller disusun sebelum berangkat; pack tujuan terakhir tidak boleh jadi yang paling lama menunggu di cooler yang sering dibuka."
      ]
     },
     {
      "heading": "Serah terima",
      "items": [
       "Minta penerima mengecek jumlah dan kondisi pack di depan pengantar, lalu langsung memasukkan ke freezer. Sampaikan cara simpan beku dan cara kukus dari beku sesuai label.",
       "Pembayaran/tempo dicatat di Formulir Pesanan Reseller & Tempo Pembayaran pada hari yang sama; pack titipan dicatat jumlah dan kode batch-nya.",
       "Batas waktu pack di jalan untuk peralatan usaha ini: ________ menit. Melewati batas itu pengiriman dievaluasi, bukan diteruskan jadi kebiasaan."
      ]
     },
     {
      "heading": "Pack bermasalah di jalan",
      "items": [
       "Pack yang tiba sudah mencair dan lembek tidak dititipkan/dijual sebagai stok frozen. Catat sebagai retur/waste, foto kondisinya, dan evaluasi jarak, pendingin, atau jam berangkatnya.",
       "Pack bocor/rusak kemasan diganti atau direfund sesuai kesepakatan Bab 2, dan kode batch-nya dicatat untuk cek batch yang sama di freezer.",
       "Kejadian rantai dingin putus yang berulang berarti radius antar dipersempit atau ongkir menutup pendingin yang lebih baik — bukan pack-nya yang dibekukan ulang lalu dijual lagi."
      ]
     }
    ]
   },
   {
    "id": "formulir-reseller-dimsum",
    "category": "Formulir",
    "title": "Formulir Pesanan Reseller & Tempo Pembayaran",
    "purpose": "Mencatat pesanan pack reseller {{nama_usaha}}, harga khusus, minimal order, ongkir, dan tempo bayar supaya modal bahan tidak terkunci piutang dan syaratnya sama untuk semua reseller. Angka harga/minimal order/tempo diisi dari worksheet Bab 2 dan Bab 7.",
    "useWhen": "Diisi untuk setiap reseller baru dan setiap pengiriman pack (Bab 2 dan 7). Satu reseller satu riwayat, bukan catatan tercecer di chat.",
    "sections": [
     {
      "heading": "Data reseller & pesanan",
      "items": [
       "Nama toko/reseller: __________________  Penanggung jawab: __________________  WA: __________________",
       "Alamat kirim: ______________________________________________________  Punya freezer: ya/tidak, kapasitas kira-kira ________ pack.",
       "Tanggal kirim: ____________  Varian & jumlah pack: ________________________________  Kode batch: ____________",
       "Harga reseller per pack: Rp____________  Total: Rp____________  Ongkir: Rp____________",
       "Pembayaran: tunai / transfer / tempo ________ hari, jatuh tempo ____________. Minimal order berikutnya: ________ pack.",
       "Retur pack rusak/mencair karena pengiriman/produksi: sesuai kesepakatan __________________. Pack tidak laku di toko bukan retur, kecuali disepakati tertulis di sini."
      ]
     },
     {
      "heading": "Aturan tempo bertingkat",
      "items": [
       "Reseller baru membayar tunai/transfer dulu sebelum atau saat barang diterima. Tempo hanya untuk reseller yang sudah terbukti rutin dan tepat bayar, dengan syarat naik tempo tertulis (worksheet Bab 7: syarat_naik_tempo).",
       "Batas piutang per reseller: Rp____________ (worksheet Bab 7: batas_piutang_reseller). Order baru yang melewati batas itu ditahan sampai piutang lama turun.",
       "Pengiriman berikutnya ditahan bila tempo sebelumnya lewat jatuh tempo tanpa kabar. Pengingat jatuh tempo memakai script WhatsApp, disampaikan sopan dan tertulis.",
       "Riwayat order dan bayar dicatat per pengiriman: tanggal, pack, total, dibayar tanggal berapa, sisa piutang. Reseller yang pola bayarnya memburuk turun kembali ke tunai."
      ]
     },
     {
      "heading": "Perubahan harga dan penutupan catatan",
      "items": [
       "Harga reseller ditinjau bila harga ayam/udang berubah besar; perubahan diumumkan sebelum pengiriman berikutnya, bukan sesudah barang tiba. Harga lama yang sudah dipesan tidak diubah sepihak.",
       "Setiap akhir minggu piutang reseller direkap bersama KPI Bab 8: siapa lewat tempo, berapa total piutang, dan order mana yang ditahan.",
       "Reseller berhenti: stok titipan dan pack belum terjual dihitung bersama, piutang diselesaikan tertulis, dan daftar harga khusus reseller tidak lagi berlaku.",
       "Hubungi {{nama_usaha}} di WA {{wa}} untuk order dan konfirmasi pembayaran; bukti transfer disimpan bersama formulir ini."
      ]
     }
    ]
   },
   {
    "id": "script-wa-dimsum",
    "category": "Script WhatsApp",
    "title": "Script WhatsApp Eceran, Reseller & Komplain",
    "purpose": "Contoh pesan {{nama_usaha}} untuk dua jalur penjualan dimsum: pembeli kukus siap makan, calon reseller frozen, tindak lanjut tester, pengingat tempo, stok kosong, dan komplain pack. Harga dan minimal order diisi dari worksheet Bab 2.",
    "useWhen": "Dipakai saat penawaran ke daftar calon Bab 1, follow-up tester, order harian, dan komplain masuk (Bab 1 dan 7). Kirim ke kontak yang memang dikenal/disetujui, bukan spam massal ke nomor asing.",
    "sections": [
     {
      "heading": "Penawaran dua jalur",
      "items": [
       "Eceran: Halo Kak, {{nama_usaha}} buka kukus dimsum hari ini jam {{jam_operasional}}. Siomay ayam-udang Rp________/porsi isi ________ pcs, bisa pesan dulu lewat WA {{wa}} biar tidak antre.",
       "Reseller: Halo Kak, kami produsen dimsum frozen {{nama_usaha}}. Pack isi ________ pcs harga reseller Rp________, minimal order ________ pack, label tanggal produksi dan kode batch jelas, stok produksi rutin hari ____________. Boleh kami kirimkan daftar varian dan tester untuk dicoba di toko Kakak?",
       "Follow-up tester: Halo Kak, tester dimsum kemarin bagaimana rasanya? Kalau cocok, pengiriman pertama bisa mulai ________ pack dulu untuk uji jual di toko Kakak, bayar tunai dulu sesuai aturan kami. Kalau belum cocok, boleh tahu kurangnya di rasa, ukuran, atau harga pack?",
       "Repeat order reseller: Halo Kak, stok dimsum di toko sisa berapa pack? Jadwal produksi kami berikutnya hari ____________, order sebelum jam ________ bisa ikut pengiriman yang sama."
      ]
     },
     {
      "heading": "Stok kosong, tempo, dan batas janji",
      "items": [
       "Stok kosong: Mohon maaf Kak, varian ____________ sedang habis. Produksi berikutnya hari ____________ dan pack siap kirim jam ________. Boleh kami catat pesanannya dari sekarang supaya tidak kehabisan lagi?",
       "Pengingat tempo: Halo Kak, mengingatkan pembayaran pengiriman tanggal ____________ sebesar Rp____________ jatuh tempo hari ____________. Mohon konfirmasinya ya Kak, supaya pengiriman berikutnya bisa kami siapkan. Terima kasih.",
       "Jangan menjanjikan yang belum pasti: stok yang belum diproduksi, jam tiba yang tidak sanggup ditepati, umur simpan di luar label, atau klaim halal/izin yang belum terbit. Janji yang meleset dicatat dan diperbaiki, bukan ditutup janji baru."
      ]
     },
     {
      "heading": "Komplain & retur",
      "items": [
       "Komplain rasa: Terima kasih sudah memberi tahu, Kak. Boleh kirim foto pack dan label tanggal produksinya? Kami cek batch-nya hari ini juga. Pack yang terbukti bermasalah dari produksi kami ganti/refund sesuai kesepakatan.",
       "Pack mencair/rusak: Mohon maaf pack-nya tiba tidak beku, Kak. Jangan dijual/dikonsumsi dulu ya. Kirim foto kondisi pack dan labelnya, kami catat sebagai retur dan ganti/refund pack yang bermasalah, sekalian kami perbaiki cara kirimnya.",
       "Setiap komplain dicatat: tanggal, pembeli/reseller, kode batch, masalah, penyelesaian. Komplain yang sama muncul dua kali berarti SOP batch atau rantai dingin yang diperbaiki — sampaikan tindak lanjutnya ke pembeli, jangan menyalahkan pembeli."
      ]
     }
    ]
   },
   {
    "id": "uraian-tugas-dimsum",
    "category": "Dokumen SDM",
    "title": "Uraian Tugas & Pembagian Peran Dimsum Frozen",
    "purpose": "Menulis siapa mengerjakan apa di Dimsum Frozen {{nama_usaha}} supaya produksi batch tidak bergantung pada ingatan pemilik dan helper baru tahu batas tugasnya sejak hari pertama, termasuk siapa memutuskan batch gagal QC.",
    "useWhen": "Dipakai saat mulai memakai helper pertama, saat menambah posisi, dan dibacakan ulang bila pembagian tugas mulai tumpang tindih (Bab 8).",
    "sections": [
     {
      "heading": "Peran dan tanggung jawab",
      "items": [
       "Pemilik / produksi utama: menentukan target batch dari stok dan pesanan reseller, memegang resep adonan, QC rasa, harga dua jalur, keputusan batch gagal, dan kas.",
       "Helper bentuk & kukus: menimbang isian per pcs sesuai standar, membentuk dimsum, mengukus per loyang dengan waktu standar, dan memisahkan pcs sobek/gagal.",
       "Helper packing & freezer: mendinginkan, membekukan, vacuum/seal per pack, memberi label batch, menyusun freezer FIFO, mencatat kartu stok, dan mengecek suhu pagi–malam.",
       "Admin reseller & antar (bisa pemilik): menerima pesanan reseller, menyiapkan pack sesuai formulir, mengantar dengan rantai dingin terjaga, dan mencatat pembayaran/tempo."
      ]
     },
     {
      "heading": "Batas wewenang yang tidak boleh dilanggar",
      "items": [
       "Helper tidak mengubah resep, berat isian, harga ecer/reseller, minimal order, atau syarat tempo tanpa persetujuan pemilik. Usulan perubahan disampaikan dan diuji dulu, bukan diterapkan di batch jualan.",
       "Keputusan batch gagal QC, pack waste, dan retur reseller ada di pemilik. Pcs gagal yang dipisahkan helper dihitung apa adanya; menyembunyikan pcs gagal atau memasukkannya ke pack jual adalah pelanggaran serius.",
       "Uang usaha, stok pack, dan bahan tidak dipakai/dibawa pulang untuk keperluan pribadi tanpa izin dan catatan. Resep dan daftar reseller adalah milik usaha.",
       "Masalah dengan pelanggan, pack rusak/hilang, freezer tidak dingin, dan selisih stok/kas dilaporkan hari itu juga ke pemilik, bukan ditutup sendiri."
      ]
     },
     {
      "heading": "Aturan kerja yang disepakati di awal",
      "items": [
       "Hari dan jam masuk mengikuti jadwal batch: hari ____________, jam masuk ________, perkiraan selesai mengikuti target batch. Cara izin tidak masuk: kabari ke {{wa}} sesegera mungkin sebelum hari produksi.",
       "Kebersihan produksi wajib: cuci tangan, rambut diikat, alat bahan mentah dipisah dari makanan matang, area kerja dibersihkan sesudah batch selesai.",
       "Kesepakatan kerja sederhana ditandatangani dua pihak: nama, posisi, dasar upah, jadwal, dan tanggal mulai. Sesuaikan isinya dengan ketentuan ketenagakerjaan yang berlaku di daerahmu."
      ]
     },
     {
      "heading": "Data helper/karyawan",
      "items": [
       "Nama lengkap: __________________  No. WA aktif: __________________",
       "Alamat tinggal: ______________________________________________________",
       "Kontak darurat (nama + hubungan + no. HP): ______________________________",
       "Posisi: __________________  Tanggal mulai: ____________  Dasar upah: ____________",
       "Catatan keahlian/pengalaman sebelumnya: __________________________________"
      ]
     }
    ]
   },
   {
    "id": "jadwal-upah-dimsum",
    "category": "Dokumen SDM",
    "title": "Jadwal Kerja, Upah & Bonus Dimsum Frozen",
    "purpose": "Menetapkan jadwal hari produksi, dasar upah helper batch, dan bonus Dimsum Frozen {{nama_usaha}} secara tertulis, terhubung ke HPP per pcs/pack Bab 3 supaya jalur reseller yang lebih tipis tetap menutup upah produksi.",
    "useWhen": "Disepakati sebelum helper mulai bekerja dan ditinjau bila target batch, harga, atau HPP berubah (Bab 8). Upah per batch diisi juga ke worksheet Bab 8 (upah_helper_batch).",
    "sections": [
     {
      "heading": "Jadwal mengikuti hari produksi",
      "items": [
       "Jadwal mengikuti hari produksi batch: hari ____________ dan ____________, atau saat stok freezer menyentuh batas minimum.",
       "Jam masuk helper dihitung dari target batch hari itu: target ________ pcs / ________ pack, perkiraan selesai pukul ________.",
       "Hari tanpa produksi dipakai untuk antar reseller, belanja bahan, cek stok fisik, dan bersih-bersih area produksi — tulis siapa yang masuk dan tugasnya.",
       "Kehadiran dicatat per hari produksi beserta pcs bagus, pcs gagal, dan pack jadi hari itu; catatan ini dasar upah dan penilaian."
      ]
     },
     {
      "heading": "Dasar upah dan contoh hitung",
      "items": [
       "Dasar upah helper (pilih satu dan tulis): per hari produksi Rp____________ / per batch Rp____________ / per 100 pcs bagus Rp____________.",
       "Upah per pcs hanya dihitung dari pcs yang lolos QC, supaya kecepatan tidak mengorbankan bentuk dan rasa. Contoh: target 200 pcs bagus, hasil lolos QC 190 pcs, upah per 100 pcs bagus Rp____________, maka upah batch itu 190/100 × Rp____________ = Rp____________.",
       "Upah per batch hasil hitungan itu dimasukkan ke HPP: upah_helper_batch di worksheet Bab 8, lalu HPP per pcs/porsi/pack Bab 3 dihitung ulang. Bila dikerjakan pemilik sendiri, upah kosong dan margin dibaca termasuk upah pemilik.",
       "Pembayaran upah: mingguan setiap hari ____________ / sesudah batch selesai. Tulis pilihannya dan tepati; upah yang sering terlambat membuat helper bagus pergi.",
       "Uang makan/transport antar bila ada: Rp____________ per hari antar, dibayar terpisah dari upah produksi dan dicatat."
      ]
     },
     {
      "heading": "Bonus yang bisa dicek",
      "items": [
       "Bonus hanya untuk ukuran yang bisa dicek dari catatan batch: pcs lolos QC mencapai target, persen gagal di bawah batas, label dan FIFO tidak salah, batch masuk freezer tepat waktu, dan tidak ada retur reseller karena kualitas/label dari batch yang dikerjakannya.",
       "Besaran bonus: Rp____________ per batch/hari produksi yang memenuhi ukuran di atas. Bonus tidak diambil dari memotong upah dasar yang sudah disepakati.",
       "Pcs gagal karena bahan/alat bermasalah yang sudah dilaporkan helper hari itu juga tidak otomatis menghapus bonus; penyebabnya dinilai pemilik dari catatan batch."
      ]
     }
    ]
   },
   {
    "id": "pelatihan-penilaian-serah-terima-dimsum",
    "category": "Dokumen SDM",
    "title": "Checklist Pelatihan, Penilaian & Serah Terima Dimsum Frozen",
    "purpose": "Melatih helper Dimsum Frozen {{nama_usaha}} dari SOP yang sudah ditebalkan, menilai dari angka batch, dan menyerahterimakan stok freezer per varian dan batch bila helper berhenti.",
    "useWhen": "Dipakai selama pelatihan helper baru, penilaian berkala, dan hari terakhir helper bekerja (Bab 8).",
    "sections": [
     {
      "heading": "Pelatihan dari SOP usaha ini",
      "items": [
       "Standar Adonan & QC per Pcs Dimsum: patokan bahan diterima/ditolak, resep gram, berat isian per pcs, dan uji kukus contoh sebelum membentuk seluruh batch.",
       "SOP Produksi Batch Dimsum: urutan target–adon–bentuk–kukus, batas tunggu adonan, pemisahan pcs gagal, dan catatan batch.",
       "SOP Kukus, Dinginkan & Bekukan Dimsum: waktu kukus per varian, pendinginan sampai uap hilang, pembekuan sebelum vacuum, cek seal, dan larangan membekukan ulang yang sudah mencair.",
       "Label Batch & Kedaluwarsa serta Kartu Stok Freezer & Rotasi FIFO: kode batch, tanggal baik digunakan, susunan FIFO, cek suhu ≤−18°C pagi–malam, dan pengisian kartu stok.",
       "SOP Pengantaran Rantai Dingin dan kebersihan area produksi: cooler/ice gel, serah terima pack, pemisahan bahan mentah ayam/udang dari dimsum matang.",
       "Selama pelatihan hasil kerja helper dicek pemilik sebelum masuk pack jual. Helper dinyatakan bisa sendiri untuk tahap: ____________, tanggal ____________, dicek oleh ____________."
      ]
     },
     {
      "heading": "Penilaian dari angka batch",
      "items": [
       "Pcs bagus per hari produksi dan persentase pcs gagal/sobek dibandingkan batas worksheet Bab 5.",
       "Ketepatan label batch, tanggal kedaluwarsa, susunan FIFO, dan catatan kartu stok/suhu freezer.",
       "Retur dan komplain reseller per batch yang dikerjakannya, beserta penyebabnya.",
       "Kebersihan area produksi sesudah batch, ketepatan jam masuk hari produksi, dan kecepatan melapor masalah (freezer, bahan, pack rusak).",
       "Hasil penilaian dibicarakan langsung dengan target perbaikan yang jelas dan batas waktunya: ________________________________________. Penilaian tidak hanya berdasarkan perasaan atau kecepatan membentuk."
      ]
     },
     {
      "heading": "Serah terima bila helper berhenti",
      "items": [
       "Stok freezer dihitung bersama per varian dan kode batch, dicocokkan dengan kartu stok dan aplikasi kaki5; selisih dicatat apa adanya.",
       "Resep adonan, standar QC, daftar harga dua jalur, dan daftar reseller tetap milik usaha {{nama_usaha}}; helper tidak membawa daftar itu untuk usaha sendiri.",
       "Kunci, alat, dan akses aplikasi/kas yang pernah dipegang dikembalikan; kata sandi yang pernah dibagikan diganti pemilik.",
       "Piutang/tempo reseller yang pernah ditangani helper direkap tertulis; tidak ada pembayaran reseller yang berhenti di helper.",
       "Upah dan bonus terakhir dihitung sampai hari kerja terakhir dari catatan batch dan dicatat tanda terimanya: Rp____________, tanggal ____________, tanda tangan ____________."
      ]
     }
    ]
   }
  ],
  "headline": "Dokumen batch, freezer, dan dua jalur penjualan",
  "intro": "Set dokumen Dimsum Frozen mengikuti produksi per batch dan rantai dinginnya: standar adonan, kukus-bekukan, label batch, stok freezer FIFO, pengantaran tanpa mencairkan isi, sampai formulir reseller. Bukan dokumen kuliner umum — semua kolomnya soal pcs, pack, dan suhu simpan. Set ini dilengkapi dokumen SDM produksi batch: uraian tugas pemilik–helper bentuk/kukus–helper packing/freezer, jadwal hari produksi dan upah per batch, serta pelatihan–penilaian–serah terima helper.",
  "coreIntro": "Set dokumen Dimsum Frozen mengikuti produksi per batch dan rantai dinginnya: standar adonan, kukus-bekukan, label batch, stok freezer FIFO, pengantaran tanpa mencairkan isi, sampai formulir reseller. Bukan dokumen kuliner umum — semua kolomnya soal pcs, pack, dan suhu simpan.",
  "sdmIntro": "Set ini dilengkapi dokumen SDM produksi batch: uraian tugas pemilik–helper bentuk/kukus–helper packing/freezer, jadwal hari produksi dan upah per batch, serta pelatihan–penilaian–serah terima helper."
 },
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
 "laundry-kiloan": {
  "chapters": [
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
    "sections": [
     {
      "heading": "Susun layanan inti yang sederhana",
      "paragraphs": [
       "Mulai dari sedikit layanan yang bisa kamu jaga kualitasnya. Contoh susunan awal blueprint ini: cuci-setrika reguler Rp7.000/kg selesai 2–3 hari, ekspres Rp10.000/kg selesai besok, cuci-lipat tanpa setrika Rp6.000/kg, setrika saja Rp5.500/kg, dan layanan satuan untuk bed cover, jas, dan gaun dengan harga per potong hasil survei daerahmu. Minimal order contoh 3 kg. Semua angka itu contoh pembanding, bukan perintah harga — Bab 4 memeriksa apakah harga pilihanmu menutup biaya per kilo."
      ],
      "bullets": [
       "Reguler adalah tulang punggung volume. Janji harinya harus sanggup kamu tepati di hari ramai, bukan hanya hari sepi.",
       "Ekspres sekitar 40% di atas reguler adalah pola umum di data outlet; contoh di sini Rp10.000 dari reguler Rp7.000. Ekspres yang terlalu murah membuat semua orang minta ekspres dan antrean reguler berantakan.",
       "Cuci-lipat melayani pelanggan yang tidak butuh setrika; setrika saja melayani yang mencuci sendiri. Keduanya memakai kapasitas berbeda, jadi harganya jangan disamakan dengan cuci-setrika.",
       "Satuan dihargai per potong karena risiko dan waktu pengerjaannya beda. Tulis daftar satuan yang kamu terima dan yang kamu tolak (misalnya bahan yang butuh dry clean khusus)."
      ]
     },
     {
      "heading": "Aturan main yang ditulis sebelum order pertama",
      "bullets": [
       "Minimal kilo dan cara menghitung berat: ditimbang di depan pelanggan, dibulatkan bagaimana, dan pakaian basah ditimbang sesudah diperas atau apa adanya — tulis dan sampaikan sama ke semua pelanggan.",
       "Antar-jemput: radius gratis antar dengan minimal kilo tertentu, atau tarif per zona. Contoh pembanding outlet lain: ongkos antar per perjalanan bisa Rp8.000–22.000 menurut jarak. Gratis antar tanpa minimal kilo diam-diam memakan sisa per kilo.",
       "Cara bayar: tunai, QRIS, transfer; bayar di muka, DP, atau saat ambil. Untuk pelanggan rutin/member, aturan kuota dan masa berlaku ditulis di formulir member.",
       "Batas simpan pakaian selesai: berapa hari disimpan, bagaimana pengingatnya, dan apa yang terjadi sesudah batas itu. Sampaikan sejak nota pertama, bukan saat rak penuh.",
       "Jam terima terakhir untuk janji selesai besok. Ekspres yang diterima terlalu sore adalah janji yang kamu buat untuk dilanggar."
      ]
     },
     {
      "heading": "Garansi dan batas tanggung jawab yang jujur",
      "paragraphs": [
       "Garansi laundry yang sehat itu spesifik: misalnya cuci ulang gratis bila hasil belum bersih dan dilaporkan dalam batas hari tertentu, dan tata cara penelusuran bila pakaian tertukar atau hilang. Yang berbahaya adalah janji umum seperti 'semua noda pasti hilang' atau 'semua kerusakan diganti penuh' tanpa batas — noda lama dan bahan rapuh memang tidak selalu bisa diselamatkan, dan satu pakaian bermerek bisa bernilai jauh di atas ongkos cucinya."
      ],
      "bullets": [
       "Tulis apa yang dijamin (cuci ulang, penelusuran pakaian tertukar), batas waktunya, dan bukti yang dibutuhkan (nota/label).",
       "Tulis batas ganti rugi yang kamu sanggupi, misalnya dihitung dari ongkos cuci item itu dengan batas maksimum tertentu. Angkanya keputusan pemilik: sesuaikan dengan kemampuan usahamu dan sampaikan tertulis sebelum pelanggan menitipkan pakaian bernilai.",
       "Pakaian bernilai tinggi diarahkan ke layanan satuan dengan catatan kondisi dan persetujuan harga, bukan masuk kiloan diam-diam.",
       "Noda dan kerusakan lama dicatat di meja terima (Bab 5). Garansi yang jelas plus catatan awal adalah perlindungan dua arah: pelanggan dan kamu."
      ],
      "note": "Aturan garansi bukan untuk menakut-nakuti pelanggan. Bahasa yang tenang dan tertulis justru membuat pelanggan berani menitipkan pakaian bagusnya."
     },
     {
      "heading": "Harga boleh beda dari pesaing, asal hitungannya masuk",
      "bullets": [
       "Jangan perang harga di bawah biaya per kilo. Tarif promo Rp5.000/kg hanya masuk akal bila HPP-mu memang di bawah itu sesudah tenaga dan utilitas dihitung — Bab 4 menunjukkan caranya.",
       "Kalau harga pesaing lebih murah, lawan dengan kepastian: tepat waktu, timbangan terbuka, antar-jemput terjadwal, dan hasil setrika yang rapi. Itu celah dari Bab 1.",
       "Member/langganan kos: paket kuota kilo dengan masa berlaku jelas. Diskon member diambil dari sisa per kilo, jadi hitung dulu sebelum menawarkan.",
       "Naikkan harga dengan pemberitahuan dan alasan yang sopan (biaya gas/listrik/bahan), bukan diam-diam mengurangi dosis deterjen sampai hasil turun.",
       "Tulis daftar harga finalmu di worksheet dan papan harga. Harga yang sama di papan, nota, aplikasi Laundry, dan chat WhatsApp mencegah sengketa."
      ]
     }
    ],
    "documents": [
     "formulir-pelanggan-member-laundry",
     "script-wa-laundry"
    ],
    "checklist": [
     "Tetapkan harga reguler, ekspres, dan layanan satuan",
     "Tulis minimal kilo, tarif antar-jemput, dan radius gratis antar",
     "Susun aturan garansi dan batas tanggung jawab cucian",
     "Kunci daftar harga final dan samakan di papan, nota, dan aplikasi"
    ]
   },
   {
    "title": "Mesin, Modal & Biaya per Kilo",
    "subtitle": "Kapasitas cuci-kering dan HPP utilitas yang sering bocor",
    "summary": "Modal laundry terkonsentrasi di mesin cuci, pengering, dan setrika uap, sementara biaya jalanannya habis di air, listrik, deterjen, dan gas. Bab ini menghitung kapasitas kilo per hari dari mesin yang dipilih dan biaya per kilo supaya harga jual tidak sekadar meniru pesaing.",
    "sections": [
     {
      "heading": "Modal contoh Rp25 juta: ke mana saja uangnya",
      "paragraphs": [
       "Kartu blueprint ini menyebut modal Rp15–35 juta. Contoh alokasi Rp25 juta di tengah rentang itu: paket mesin dan perlengkapan (mesin cuci, pengering, setrika uap, meja setrika, timbangan, rak, keranjang) sekitar Rp19,9 juta, instalasi air dan listrik Rp1,6 juta, stok awal deterjen/parfum/plastik Rp1,5 juta, papan nama dan spanduk Rp500 ribu, dan cadangan operasional Rp1,5 juta. Ini alokasi contoh untuk membayangkan susunannya, bukan daftar harga toko — harga paket mesin kiloan yang beredar memang mulai belasan juta untuk satu set dan naik untuk dua set mesin."
      ],
      "bullets": [
       "Mesin wajib dulu: cuci, kering, setrika, timbangan, rak siap ambil. Mesin tambahan menunggu order stabil, bukan dibeli karena promo.",
       "Sewa dibayar tahunan di muka dan deposit tidak termasuk contoh di atas. Kalau tempatmu begitu, kebutuhan modal awalmu lebih besar dari contoh — tulis terpisah di worksheet.",
       "Cadangan operasional menutup bulan-bulan awal saat kilo per hari masih di bawah titik impas. Tanpa cadangan, bulan sepi dibayar dari uang bahan.",
       "Bandingkan paket mesin dari minimal dua penjual: kapasitas nyata, garansi, ketersediaan suku cadang, dan siapa teknisi terdekatnya. Mesin murah tanpa teknisi bisa berhenti berminggu-minggu."
      ]
     },
     {
      "heading": "Kapasitas jujur: kilo per hari dari siklus mesin",
      "paragraphs": [
       "Kapasitas bukan angka di brosur. Hitung dari muatan efektif sekali cuci (pakaian harus bisa berputar bebas, tidak diisi sesak), waktu satu siklus cuci dan kering, dan jam operasionalmu. Contoh: muatan efektif 7 kg dan 10 muatan selesai dalam sehari berarti kapasitas sekitar 70 kg/hari — tetapi setrika dan packing sering jadi leher botolnya, bukan mesin cuci."
      ],
      "bullets": [
       "Ukur waktu nyata: sortir, cuci, kering, setrika, packing untuk satu muatan penuh. Tahap paling lambat menentukan kapasitas harianmu.",
       "Target contoh blueprint ini 65 kg/hari sesudah masa ramp-up. Kalau kapasitas jujurmu hanya 40 kg/hari, target dan hitungan balik modal harus mengikuti kapasitas itu.",
       "Sisakan ruang untuk ekspres dan hari ramai. Kapasitas yang dijual 100% setiap hari berarti satu mesin rusak langsung membuat semua janji telat.",
       "Tambah mesin atau karyawan berdasarkan kilo yang konsisten melewati kapasitas, bukan satu hari ramai (patokannya di Bab 11)."
      ]
     },
     {
      "heading": "Biaya per kilo (HPP): contoh Rp4.000 dari harga Rp7.000",
      "paragraphs": [
       "HPP adalah biaya untuk menyelesaikan satu kilo cucian. Contoh blueprint ini: bahan (deterjen, pelembut, parfum) Rp1.000 + kemasan (plastik dan label) Rp200 + lain-lain Rp2.800 = HPP Rp4.000/kg. Lain-lain itu berisi gas pengering dan boiler contoh Rp700, listrik dan air contoh Rp600, dan alokasi tenaga produksi contoh Rp1.500 per kilo. Dari harga contoh Rp7.000, sisanya Rp3.000/kg atau margin 43% — di dalam rentang kartu 30–45%. Margin di sini artinya sisa sesudah biaya per kilo, sebelum biaya tetap bulanan seperti sewa."
      ],
      "bullets": [
       "Hitung bahan dari dosis nyata: harga jerigen dibagi isi, dikali dosis per muatan, dibagi kilo muatan. Deterjen dituang kira-kira membuat HPP tidak pernah ketahuan.",
       "Gas dihitung dari harga tabung nonsubsidi dibagi jumlah siklus kering per tabung. Jangan menghitung dengan harga LPG 3 kg bersubsidi; usaha laundry tidak boleh memakainya.",
       "Listrik dan air dihitung dari meteran/token dan tagihan dibagi kilo bulan itu. Bulan pertama adalah bulan mengukur, bukan bulan menebak.",
       "Tenaga produksi harus masuk hitungan, entah sebagai alokasi per kilo seperti contoh ini, entah sebagai gaji tetap bulanan di biaya tetap. Yang tidak boleh: tidak dihitung sama sekali, atau dihitung dua kali.",
       "Kalau HPP-mu ternyata Rp5.500/kg, harga Rp7.000 menyisakan margin sekitar 21% — di bawah rentang kartu. Pilihannya menaikkan harga, menekan biaya yang bocor, atau mengejar volume satuan/ekspres; bukan berharap volume menutup rugi per kilo."
      ],
      "note": "Klaim HPP sangat murah dari penjual mesin biasanya belum memasukkan tenaga dan sewa. Bandingkan selalu dengan daftar pos yang sama."
     },
     {
      "heading": "Titik impas dua label dan balik modal yang jujur",
      "paragraphs": [
       "Titik impas (BEP) adalah kilo per hari agar biaya tertutup. Blueprint ini memakai dua label supaya tidak membingungkan. Label pertama, BEP biaya tetap saja: biaya tetap contoh Rp3,5 juta/bulan (sewa Rp2,5 juta + internet/administrasi Rp200 ribu + cadangan perawatan Rp800 ribu) dibagi 30 hari, lalu dibagi sisa Rp3.000/kg, hasilnya 39 kg/hari — itulah angka kartu ±40 kg/hari. Pada titik itu sewa dan biaya tetap tertutup, tetapi pemilik belum membawa pulang penghasilan.",
       "Label kedua, BEP + penghasilan pemilik: tambahkan target penghasilan pemilik contoh Rp3 juta/bulan, maka (Rp3,5 juta + Rp3 juta) dibagi 30 dibagi Rp3.000 = 73 kg/hari. Target contoh 65 kg/hari berada di antara dua label itu: laba contohnya Rp2.350.000/bulan sebelum penghasilan pemilik dan pajak, dan balik modal contohnya sekitar 10,6 bulan bila 65 kg/hari tercapai terus — di dalam rentang kartu 8–14 bulan, dengan syarat targetnya tercapai."
      ],
      "bullets": [
       "Contoh ramp-up yang lebih masuk akal daripada langsung ramai: bulan 1 sekitar 40, bulan 2 sekitar 55, bulan 3 dan sesudahnya sekitar 65 kg/hari. Pada contoh itu balik modalnya sekitar 12 bulan.",
       "Kalau bertahan di 50 kg/hari, laba contoh Rp1 juta/bulan dan balik modal mundur ke sekitar 25 bulan. Angka ini disebut apa adanya supaya kamu tahu volume adalah penentunya.",
       "Ganti target penghasilan pemilik Rp3 juta dengan kebutuhanmu sendiri di worksheet. BEP label kedua akan bergerak mengikuti angka itu.",
       "Masukkan angkamu ke Kalkulator Untung dan worksheet Bab ini. Keputusan buka/tunda diambil dari HPP dan BEP versimu, bukan dari contoh blueprint."
      ]
     }
    ],
    "documents": [
     "perawatan-mesin-utilitas-laundry"
    ],
    "checklist": [
     "Hitung kapasitas cuci dan kering per hari dari mesin pilihan",
     "Hitung biaya air, listrik, deterjen, dan gas per kilo",
     "Pisahkan mesin wajib dari tambahan yang menunggu order stabil",
     "Hitung BEP dua label: biaya tetap saja dan + penghasilan pemilik"
    ]
   },
   {
    "title": "Penerimaan & Penandaan",
    "subtitle": "Timbang di depan pelanggan, tag pakaian, dan nota yang jelas",
    "summary": "Sengketa laundry hampir selalu mulai di meja penerimaan: berat dipersoalkan, pakaian tertukar, atau noda lama diklaim baru. Bab ini menyusun cara menimbang di depan pelanggan, memberi tag tiap pakaian, mencatat kondisi khusus, dan menerbitkan nota dari aplikasi Laundry.",
    "sections": [
     {
      "heading": "Urutan terima yang tidak dilompati",
      "paragraphs": [
       "Meja terima adalah tempat kepercayaan dibuat. Urutannya tetap sama untuk setiap order: sapa dan tanyakan layanan serta target selesai, timbang kiloan di depan pelanggan, hitung potong untuk satuan dan pakaian bernilai, periksa kantong dan kondisi khusus, beri tag, lalu terbitkan nota. Urutan yang sama membuat petugas baru pun menghasilkan catatan yang sama lengkapnya."
      ],
      "bullets": [
       "Sebutkan berat dan total harga dengan suara jelas sebelum nota dicetak. Pelanggan yang mendengar angkanya jarang mempersoalkannya saat mengambil.",
       "Pakaian yang tidak bisa kiloan (jas, gaun, bahan khusus) dipisahkan ke satuan dengan persetujuan harga di tempat, bukan diputuskan diam-diam di belakang.",
       "Barang tertinggal di kantong dicatat dan disampaikan ke pelanggan. Uang, kartu, dan kunci yang ditemukan adalah momen kepercayaan yang besar.",
       "Sampaikan estimasi selesai, aturan pengambilan, dan batas simpan pakaian selesai. Janji yang disampaikan di awal lebih mudah ditepati."
      ]
     },
     {
      "heading": "Tag dan label: identitas pakaian selama proses",
      "bullets": [
       "Setiap order punya satu identitas yang sama dari terima sampai rak: nama pelanggan, tanggal masuk, dan nomor nota. Tag pakaian, label keranjang, dan label packing memakai identitas itu.",
       "Pakaian kecil yang mudah hilang (kaus kaki, pakaian dalam, saputangan) masuk kantong jaring per pelanggan sejak di meja terima.",
       "Satu pelanggan satu keranjang selama proses. Mencampur pakaian antar pelanggan tanpa label pemisah yang jelas adalah sumber tertukar yang paling umum.",
       "Tag yang lepas di tengah proses diganti dari catatan nota, bukan dari tebakan petugas. Karena itu jumlah potong dicatat untuk order yang rawan."
      ]
     },
     {
      "heading": "Catat kondisi khusus sebelum dicuci",
      "paragraphs": [
       "Noda berat, kancing lepas, sobekan lama, dan warna yang sudah pudar dicatat dan disampaikan sebelum cucian masuk mesin. Catatan ini bukan untuk menolak tanggung jawab, melainkan membedakan kerusakan lama dari kerusakan yang terjadi di tempatmu. Tanpa catatan awal, semua kerusakan terlihat seperti kesalahan laundry."
      ],
      "bullets": [
       "Tanyakan noda yang ingin diperhatikan pelanggan dan jenis nodanya bila tahu (minyak, tinta, karat, getah). Perlakuan nodanya beda-beda di Bab 6.",
       "Sampaikan peluang hasil noda lama dengan jujur: diusahakan, tidak dijanjikan hilang sempurna.",
       "Permintaan khusus dicatat di nota: tanpa parfum, lipat atau gantung, deterjen khusus karena alergi, setrika lipatan tertentu.",
       "Foto kondisi pakaian bernilai atau bermasalah bila perlu, dengan izin pelanggan, sebagai bukti awal yang adil untuk dua pihak."
      ]
     },
     {
      "heading": "Nota dan aplikasi Laundry sebagai catatan resmi",
      "bullets": [
       "Aktifkan aplikasi Laundry dan isi layanan serta harga final dari Bab 3 sebelum order pertama. Harga di aplikasi, papan, dan nota harus sama.",
       "Nota memuat nama, nomor WhatsApp, tanggal masuk, berat/jumlah, layanan, estimasi selesai, total, dan status bayar. Pelanggan memegang bukti yang sama dengan catatanmu.",
       "Uji alur penerimaan dengan cucian contoh sampai nota terbit dan statusnya bisa dilacak. Perbaiki yang macet sebelum pelanggan sungguhan datang.",
       "Order antar-jemput yang ditimbang di laundry dikonfirmasi berat dan totalnya lewat WhatsApp sebelum dicuci, supaya tidak ada kejutan harga saat antar."
      ],
      "note": "Dokumen kerja bab ini: SOP Terima, Timbang & Catat Pakaian dan Catatan Pakaian Tertukar, Hilang & Rusak. Materi menjelaskan alasannya; dokumennya yang dipakai petugas setiap hari."
     }
    ],
    "documents": [
     "sop-terima-timbang-laundry",
     "catatan-pakaian-bermasalah"
    ],
    "checklist": [
     "Buat alur terima: timbang, hitung potong, tag, lalu nota",
     "Siapkan format catatan noda, kerusakan, dan permintaan khusus",
     "Aktifkan aplikasi Laundry dan isi layanan serta harga awal",
     "Uji alur penerimaan dengan cucian contoh sampai nota terbit"
    ]
   },
   {
    "title": "Alur Cuci, Kering & Setrika",
    "subtitle": "Sortir, dosis deterjen, antrean mesin, dan cek kualitas",
    "summary": "Kualitas laundry ditentukan urutan kerja yang tidak dilompati: sortir warna dan bahan, dosis deterjen sesuai beban, pengeringan tuntas, setrika, lalu cek akhir. Bab ini menyusun alur per batch cucian supaya hasil konsisten dan pakaian tidak tertukar antar pelanggan.",
    "sections": [
     {
      "heading": "Sortir: tahap yang menentukan hasil akhir",
      "paragraphs": [
       "Sortir memisahkan pakaian sebelum air dan deterjen menyentuhnya. Putih, warna terang, dan warna gelap atau berisiko luntur dipisah; pakaian baru berwarna pekat dicuci terpisah; bahan halus dan berenda masuk kantong cuci khusus; handuk, seprai, dan pakaian sangat kotor dipisah dari pakaian harian ringan. Kesalahan sortir tidak bisa diperbaiki sesudah mesin berputar."
      ],
      "bullets": [
       "Uji luntur pakaian berwarna pekat yang meragukan di bagian tersembunyi sebelum dicampur.",
       "Pakaian bernoda minyak atau oli berat dipisah agar tidak mengotori cucian lain dan mesin.",
       "Ritsleting ditutup, kancing dibuka sesuai bahan, dan pakaian dibalik bila sablon atau bordirnya rawan.",
       "Label keranjang mengikuti pakaian ke tahap berikutnya. Sortir memisahkan kelompok cuci, bukan memisahkan pakaian dari identitas pemiliknya."
      ]
     },
     {
      "heading": "Dosis dan program cuci per beban",
      "bullets": [
       "Deterjen dan pelembut ditakar per muatan dengan sendok atau gelas takar yang sama, mengikuti standar dosis yang kamu tulis dari uji hasil dan biaya Bab 4. Menuang kira-kira membuat hasil dan HPP sama-sama tidak stabil.",
       "Muatan mengikuti kapasitas efektif: pakaian harus bisa berputar bebas. Mesin yang diisi sesak menghemat satu siklus tetapi mengorbankan kebersihan semua pakaian di dalamnya.",
       "Program cuci dipilih per kelompok bahan; bahan halus memakai putaran lembut, pakaian sangat kotor memakai program yang lebih lama.",
       "Noda yang ditandai di meja terima diberi perlakuan awal sesuai jenisnya sebelum cuci utama, bukan sesudah noda 'matang' oleh pengering.",
       "Catat dosis dan program yang memberi hasil bagus untuk tiap kelompok. Standar tertulis membuat hasil tidak tergantung siapa operatornya."
      ]
     },
     {
      "heading": "Antrean mesin mengikuti janji selesai",
      "paragraphs": [
       "Antrean disusun dari janji selesai pelanggan, bukan dari siapa yang paling keras meminta. Ekspres yang diterima sebelum jam batas masuk antrean terdepan; reguler dikerjakan urut tanggal janji. Papan antrean sederhana — nama, layanan, janji selesai, tahap sekarang — membuat semua petugas melihat pekerjaan yang sama."
      ],
      "bullets": [
       "Jangan menerima ekspres melebihi kapasitas hari itu. Menolak dengan sopan dan menawarkan janji besok lebih baik daripada menerima lalu telat.",
       "Pengeringan sampai kering merata. Pakaian lembap yang lanjut ke setrika dan packing akan bau apek dan harus diulang dari awal.",
       "Pakaian yang masih bernoda sesudah cuci diproses ulang sekali dan dicatat, bukan langsung disetrika supaya nodanya tersembunyi.",
       "Bila mesin berhenti atau air mati, urutan janji yang terdampak dihubungi lebih dulu lewat WhatsApp, sebelum mereka datang mengambil."
      ]
     },
     {
      "heading": "Setrika, parfum, dan cek kualitas",
      "bullets": [
       "Suhu setrika disesuaikan bahan; bahan sintetis dan sablon tidak disetrika panas langsung. Setrika uap mempercepat pekerjaan, tetapi tetap butuh kehati-hatian pada bahan rapuh.",
       "Kemeja dan pakaian kerja dilipat atau digantung rapi sesuai permintaan yang tercatat di nota.",
       "Parfum disemprotkan merata secukupnya; pelanggan yang minta tanpa parfum dipatuhi dari catatan label, bukan diingat-ingat.",
       "Cek akhir sebelum packing: bersih, kering, tidak bau apek, jumlah potong cocok dengan catatan terima, dan tidak ada pakaian pelanggan lain terselip. Yang gagal cek kembali ke tahap yang benar, bukan diteruskan."
      ],
      "note": "Dokumen kerja bab ini: SOP Sortir Warna, Bahan & Noda dan SOP Cuci, Kering & Setrika. Dosis dan standar kelompok bahan yang kamu uji ditulis ke dokumen itu."
     }
    ],
    "documents": [
     "sop-sortir-laundry",
     "sop-cuci-kering-setrika"
    ],
    "checklist": [
     "Tulis standar sortir warna, bahan, dan tingkat kotor",
     "Tetapkan dosis deterjen dan pelembut per beban mesin",
     "Susun antrean mesin berdasarkan janji selesai pelanggan",
     "Buat cek kualitas sebelum cucian masuk tahap packing"
    ]
   },
   {
    "title": "Packing, Rak & Serah Terima",
    "subtitle": "Label nama, rak per tanggal selesai, dan cek jumlah potong",
    "summary": "Cucian bersih yang salah rak sama buruknya dengan cucian kotor. Bab ini mengatur packing dan parfum, pelabelan nama dan tanggal, susunan rak supaya mudah ditemukan, serta cek jumlah potong dan pembayaran saat serah terima ke pelanggan.",
    "sections": [
     {
      "heading": "Packing yang rapi dan berlabel jelas",
      "bullets": [
       "Pakaian dilipat seragam, disusun per jenis, dan dimasukkan plastik packing bersih. Packing yang rapi adalah bukti hasil kerja yang pertama dilihat pelanggan.",
       "Label luar berisi nama pelanggan, tanggal masuk, tanggal selesai, berat atau jumlah potong, dan status bayar. Label dibaca dari luar tanpa membuka plastik.",
       "Order satuan bernilai dikemas terpisah dengan label nama yang sama, supaya tidak tertukar dengan kiloan pelanggan yang sama.",
       "Jangan mempacking pakaian yang belum lolos cek kualitas Bab 6. Plastik menyembunyikan masalah hanya sampai pelanggan membuka di rumah."
      ]
     },
     {
      "heading": "Rak siap ambil: satu sistem untuk semua petugas",
      "paragraphs": [
       "Pilih satu sistem rak dan patuhi bersama: per tanggal selesai atau abjad nama. Sistem yang berganti-ganti menurut petugas membuat pakaian 'hilang' padahal hanya salah rak. Rak dipisahkan antara siap ambil, belum selesai, dan pakaian bermasalah, supaya status terlihat dari tempatnya."
      ],
      "bullets": [
       "Pakaian selesai yang belum diambil melewati batas hari yang kamu tetapkan diingatkan kembali lewat WhatsApp dengan sopan.",
       "Rak yang penuh pakaian lama adalah modal dan ruang yang terkunci. Batas simpan dari Bab 3 dijalankan konsisten, bukan hanya saat rak penuh.",
       "Setiap perpindahan dari rak dicatat: tanggal diambil, nama pengambil, dan pelunasan. Catatan ini penutup order di aplikasi Laundry.",
       "Hitung pakaian siap ambil secara berkala dan cocokkan dengan catatan. Selisih kecil yang ditemukan cepat lebih mudah ditelusuri."
      ]
     },
     {
      "heading": "Serah terima di depan pelanggan",
      "bullets": [
       "Cocokkan nota atau label dengan nama pengambil sebelum menyerahkan. Pengambil yang bukan pemilik ditanyakan hubungannya dan dicatat namanya.",
       "Sebutkan jumlah kantong dan total yang harus dibayar bila belum lunas. Sediakan pembayaran tunai dan QRIS supaya tidak ada alasan menunda pelunasan.",
       "Bila pelanggan memeriksa dan menemukan masalah di tempat, dengarkan dulu, catat di Catatan Pakaian Bermasalah, dan sampaikan langkah penelusurannya hari itu juga.",
       "Ucapkan terima kasih dan ingatkan layanan berikutnya dengan ringan. Momen serah terima yang rapi adalah iklan paling murah untuk order minggu depan."
      ]
     },
     {
      "heading": "Komplain di tempat: tenang, tercatat, ada tindak lanjut",
      "paragraphs": [
       "Komplain yang ditangani tenang dan tercatat sering berakhir dengan pelanggan tetap kembali. Yang membuat pelanggan pergi adalah dibantah di depan orang lain atau dijanjikan tanpa kabar. Pisahkan tiga jenis masalah karena tindak lanjutnya beda: hasil belum bersih (cuci ulang sesuai garansi), pakaian tertukar atau hilang (telusuri rak, keranjang sortir, mesin, dan order tanggal yang sama), dan kerusakan (cocokkan dengan catatan kondisi awal Bab 5)."
      ],
      "bullets": [
       "Tulis masalahnya di dokumen komplain saat itu juga: pakaian apa, masalahnya apa, dan janji tindak lanjutnya kapan.",
       "Sampaikan penyelesaian tertulis, termasuk ganti rugi bila berlaku menurut aturan Bab 3, supaya jelas untuk pelanggan dan catatanmu.",
       "Titik bocor prosesnya ditulis: terima, sortir, cuci, setrika, packing, rak, atau antar. Perbaikan SOP di titik itu berlaku mulai order berikutnya.",
       "Hubungi kembali pelanggan yang masalahnya selesai. Kepercayaan pelanggan rutin lebih mahal dari satu order."
      ]
     }
    ],
    "documents": [
     "sop-packing-rak-siap-ambil",
     "catatan-pakaian-bermasalah"
    ],
    "checklist": [
     "Buat format label packing: nama, tanggal masuk, tanggal selesai",
     "Susun rak berdasarkan tanggal selesai dan status bayar",
     "Tulis langkah serah terima dan penanganan komplain di tempat",
     "Tetapkan batas simpan pakaian selesai dan pengingat WhatsApp-nya"
    ]
   },
   {
    "title": "Antar-Jemput & Pelanggan Berulang",
    "subtitle": "Rute jemput, jadwal WhatsApp, dan langganan kos",
    "summary": "Antar-jemput memperluas radius tanpa membuka cabang, asal rutenya terjadwal dan tidak memakan jam produksi. Bab ini mengatur jadwal jemput per area, format order WhatsApp, penawaran langganan untuk kos dan keluarga, serta cara menjaga pelanggan tetap kembali tiap minggu.",
    "sections": [
     {
      "heading": "Rute terjadwal, bukan jemput setiap ada chat",
      "paragraphs": [
       "Antar-jemput yang berangkat setiap ada pesan akan menghabiskan bensin dan mengosongkan meja terima di jam ramai. Susun rute per area dan jam tetap, misalnya area kos pagi dan sore, area perumahan sore. Pelanggan yang tahu jadwal jemput akan menyiapkan kantongnya; kamu yang tahu rute bisa menggabungkan beberapa titik dalam satu perjalanan."
      ],
      "bullets": [
       "Tetapkan radius layanan dan syarat gratis antar dari Bab 3. Di luar radius, tawarkan tarif per zona atau titik temu, bukan gratis tanpa batas.",
       "Jam antar-jemput tidak boleh mengosongkan meja penerimaan. Atur siapa yang tetap di toko saat petugas antar berangkat.",
       "Kantong diberi label nama sebelum masuk kendaraan. Cucian kotor dan pakaian bersih diantar dalam wadah terpisah.",
       "Catat kilo jemput dan antar per rute. Rute yang selalu sepi digabung atau dijadwal ulang, bukan dipertahankan karena kebiasaan."
      ]
     },
     {
      "heading": "Format order WhatsApp yang mengurangi tanya-jawab",
      "bullets": [
       "Minta format tetap: nama, alamat dan patokan, perkiraan kilo, layanan (reguler/ekspres), dan permintaan khusus. Format yang sama membuat admin cepat dan catatan rapi.",
       "Konfirmasi jam jemput dan perkiraan harga sebelum berangkat; berat dan total final dikonfirmasi sesudah ditimbang di laundry, sebelum dicuci.",
       "Kabar selesai dikirim dengan total dan pilihan ambil sendiri atau diantar. Pesan contohnya ada di Script WhatsApp bab ini; sesuaikan nama usaha dan jam operasionalmu.",
       "Simpan data pelanggan rutin di Formulir Pelanggan & Member: preferensi parfum, lipat atau gantung, alergi, dan patokan alamat. Pelanggan merasa dikenal tanpa petugas menghafal.",
       "Balas chat di jam operasional yang kamu janjikan. Di luar jam itu, pesan otomatis atau balasan pagi berikutnya lebih jujur daripada janji dibalas cepat yang tidak dijaga."
      ]
     },
     {
      "heading": "Langganan kos dan keluarga: kuota yang jelas",
      "paragraphs": [
       "Paket langganan menukar diskon dengan kepastian volume. Contoh pola: kuota kilo tertentu dengan harga per kilo lebih rendah dari reguler, masa berlaku jelas, dan sisa kuota dicatat setiap order. Diskonnya dihitung dari sisa per kilo Bab 4; member yang harganya di bawah HPP hanya mempercepat kerugian dengan volume besar."
      ],
      "bullets": [
       "Tulis apakah kuota berlaku untuk ekspres dan satuan atau hanya reguler, dan apa yang terjadi saat kuota kedaluwarsa.",
       "Ingatkan sisa kuota dan masa berlaku sebelum habis, lewat WhatsApp yang sopan, bukan saat pelanggan sudah menitipkan cucian.",
       "Tawarkan langganan ke pelanggan yang sudah rutin dulu, misalnya 10 pelanggan pertama yang puas. Mereka bukti dan sumber cerita ke tetangga kos.",
       "Untuk kos atau penginapan kecil, tawarkan jadwal jemput tetap mingguan. Volume yang terjadwal lebih mudah direncanakan kapasitasnya daripada order acak."
      ]
     },
     {
      "heading": "Menjaga pelanggan kembali tanpa perang harga",
      "bullets": [
       "Ketepatan waktu adalah promosi utama laundry. Catat persentase selesai tepat waktu tiap minggu (Bab 11) dan perbaiki penyebab telatnya.",
       "Sapa pelanggan rutin yang lama tidak order dengan pesan ringan dan tawarkan jadwal jemput. Jangan langsung memberi diskon besar untuk pelanggan yang mungkin hanya sedang pulang kampung.",
       "Minta ulasan dari pelanggan yang puas dan balas ulasan dengan sopan, termasuk yang kurang baik, dengan tindak lanjut nyata.",
       "Promo musiman (awal semester kos, menjelang lebaran) direncanakan kapasitasnya dulu. Promo yang membuat antrean meledak dan janji telat merusak nama lebih besar dari tambahan ordernya."
      ],
      "note": "Dokumen kerja bab ini: SOP Antar-Jemput Cucian dan Script WhatsApp Order, Selesai & Komplain Laundry."
     }
    ],
    "documents": [
     "sop-antar-jemput-laundry",
     "script-wa-laundry"
    ],
    "checklist": [
     "Buat jadwal dan rute antar-jemput per area",
     "Siapkan format order WhatsApp: nama, alamat, estimasi kilo",
     "Tawarkan paket langganan ke 10 pelanggan pertama",
     "Catat pelanggan rutin dan jadwal order ulangnya di formulir member"
    ]
   },
   {
    "title": "Manajemen SDM: Karyawan, Shift & Standar Kerja",
    "subtitle": "Pembagian tugas, target kilo per shift, upah, pelatihan, dan serah terima",
    "summary": "Begitu order melewati kemampuan satu orang, laundry butuh pembagian tugas yang jelas antara penerimaan, produksi, setrika-packing, dan antar-jemput. Bab ini menyusun kebutuhan karyawan per volume kilo, standar kerja tiap posisi, jadwal shift dan upah/bonus per kilo, pelatihan karyawan baru dari SOP alur pakaian, penilaian dari ketepatan waktu dan komplain, pengendalian kas serta nota, sampai serah terima cucian dan kas bila karyawan berhenti. Alat kerjanya tiga dokumen SDM yang dirujuk bab ini: Uraian Tugas & Pembagian Peran, Jadwal Kerja, Upah & Bonus, dan Checklist Pelatihan, Penilaian & Serah Terima Laundry Kiloan.",
    "sections": [
     {
      "heading": "Pembagian peran dan kebutuhan karyawan per volume",
      "paragraphs": [
       "Laundry adalah bisnis orang: pakaian pelanggan berpindah tangan berkali-kali, dan setiap perpindahan adalah titik tertukar. Pembagian perannya ditulis memakai dokumen Uraian Tugas & Pembagian Peran Laundry Kiloan:"
      ],
      "bullets": [
       "Pemilik/kasir utama memegang kas dan nota, harga dan garansi, rekap harian, dan komplain besar.",
       "Petugas penerimaan menimbang di depan pelanggan, memberi tag tiap pakaian, dan mencatat noda/kerusakan sebelum cucian masuk produksi.",
       "Operator cuci–kering mengerjakan sortir, dosis deterjen, dan antrean mesin mengikuti janji selesai; operator setrika & packing menyelesaikan, melabeli, dan menyusun rak siap ambil.",
       "Petugas antar-jemput menjalankan rute terjadwal tanpa mengosongkan meja penerimaan di jam ramai.",
       "Tambah karyawan berdasarkan kilo per hari yang konsisten melewati kapasitas shift, bukan berdasarkan satu hari ramai."
      ]
     },
     {
      "heading": "Shift, upah, pelatihan, penilaian & serah terima",
      "bullets": [
       "Jadwal shift dan dasar upah ditulis di dokumen Jadwal Kerja, Upah & Bonus Laundry Kiloan: bulanan, harian, atau per kilo selesai tepat waktu dan lolos cek kualitas untuk operator produksi, plus tunjangan antar-jemput per rute.",
       "Bonus dari ukuran yang bisa dicek: kilo selesai per shift mencapai target, cucian tepat waktu, tidak ada pakaian tertukar/hilang, dan rekap kas–nota cocok.",
       "Karyawan baru dilatih memakai Checklist Pelatihan, Penilaian & Serah Terima Laundry Kiloan mengikuti SOP terima-timbang, sortir, cuci-kering-setrika, packing-rak, dan antar-jemput — bukan hanya mengikuti kebiasaan karyawan lama.",
       "Penilaian per shift: kilo masuk/selesai, persentase tepat waktu, komplain, pakaian bermasalah, dan selisih kas–nota. Dibicarakan langsung dengan target perbaikan yang jelas.",
       "Bila karyawan berhenti, serah terima tertulis: cucian belum selesai dan siap ambil per nama-tanggal, piutang pelanggan, kas dan nota berjalan, kunci toko, dan akses aplikasi Laundry diganti kata sandinya."
      ],
      "note": "Dokumen yang dipakai di bab ini: Uraian Tugas & Pembagian Peran Laundry Kiloan, Jadwal Kerja, Upah & Bonus Laundry Kiloan, dan Checklist Pelatihan, Penilaian & Serah Terima Laundry Kiloan."
     },
     {
      "heading": "Upah harus nyambung ke hitungan per kilo",
      "paragraphs": [
       "Upah bukan pos yang berdiri sendiri. Contoh blueprint ini memasukkan alokasi tenaga produksi Rp1.500/kg ke dalam HPP Bab 4. Artinya, pada 65 kg/hari selama 30 hari, anggaran tenaga produksinya sekitar Rp2,9 juta/bulan. Kalau upah nyata timmu jauh di atas anggaran itu pada volume yang sama, pilihannya menaikkan volume, menaikkan harga, atau menerima margin lebih tipis — bukan membiarkan hitungan contoh terlihat bagus padahal kasnya bocor."
      ],
      "bullets": [
       "Pilih satu cara mencatat gaji: alokasi per kilo selesai, atau gaji tetap bulanan di biaya tetap. Tulis pilihannya di worksheet dan dokumen upah supaya tidak dobel hitung.",
       "Upah per kilo hanya untuk kilo yang selesai tepat waktu dan lolos cek kualitas, supaya kecepatan tidak mengorbankan hasil dan pakaian tidak asal selesai.",
       "Pakaian hilang pada shift siapa harus bisa ditelusuri dari catatan tahap dan shift, bukan untuk menghukum membabi buta, melainkan memperbaiki titik bocornya dan membagi tanggung jawab secara adil sesuai aturan tertulis.",
       "Tanggal pembayaran upah ditulis dan dijaga. Upah yang terlambat tanpa kabar membuat standar kerja apa pun sulit ditegakkan."
      ]
     },
     {
      "heading": "Kas, nota, dan kendali pemilik",
      "bullets": [
       "Rekap harian sederhana: kilo masuk, kilo selesai, omzet tunai dan non-tunai, piutang baru, dan selisih kas–nota. Pemilik mengeceknya setiap hari, bukan menunggu akhir bulan.",
       "Harga, diskon member, dan ganti rugi di atas batas tertentu hanya diputuskan pemilik atau kasir utama. Petugas tidak mengubah harga diam-diam untuk kenalan.",
       "Akses aplikasi Laundry per petugas dibedakan bila memungkinkan; kata sandi diganti saat petugas berhenti atau berganti peran.",
       "Kehadiran per shift dicatat bersama kilo masuk dan selesai shift itu. Data ini bahan penilaian dan keputusan tambah karyawan yang adil."
      ]
     }
    ],
    "documents": [
     "uraian-tugas-laundry",
     "jadwal-upah-laundry",
     "pelatihan-penilaian-serah-terima-laundry"
    ],
    "checklist": [
     "Petakan tugas per posisi dan target kilo per shift",
     "Tulis standar kerja penerimaan, produksi, dan antar-jemput",
     "Buat rekap kas dan nota harian yang dicek pemilik",
     "Susun jadwal shift, upah/bonus & pelatihan karyawan memakai dokumen SDM bab ini"
    ]
   },
   {
    "title": "Perawatan Mesin & Pengendalian Biaya",
    "subtitle": "Filter, servis berkala, dan utilitas per kilo yang terpantau",
    "summary": "Mesin yang berhenti di hari ramai menghapus keuntungan seminggu. Bab ini menyusun perawatan berkala mesin cuci, pengering, dan setrika uap, pemantauan biaya air dan listrik per kilo, serta dana cadangan perbaikan supaya kerusakan tidak dibayar dari modal bahan.",
    "sections": [
     {
      "heading": "Perawatan harian dan berkala yang terjadwal",
      "bullets": [
       "Harian: bersihkan filter serat pengering dan karet pintu mesin cuci, cek tandon dan aliran air, lap meja sortir dan setrika, kosongkan keranjang pakaian bermasalah.",
       "Mingguan: bersihkan dispenser deterjen, cek selang dan sambungan air dari rembes, cek kabel setrika dan kondisi selang gas.",
       "Bulanan: servis ringan mesin cuci dan pengering, bersihkan filter air, cek boiler setrika uap mengikuti petunjuk alatnya. Boiler bertekanan tidak diutak-atik di luar petunjuk dan kemampuan teknisi.",
       "Setiap kerusakan dicatat: tanggal, alat, gejala, tindakan, biaya, dan teknisi yang menangani. Catatan ini menunjukkan mesin mana yang mulai tidak ekonomis dipertahankan.",
       "Nomor teknisi langganan dan suku cadang kritis ditempel di area mesin, supaya petugas shift mana pun tahu harus menghubungi siapa."
      ]
     },
     {
      "heading": "Pantau utilitas per kilo, bukan hanya tagihan total",
      "paragraphs": [
       "Tagihan listrik yang naik belum tentu boros; bisa jadi kilo cucianmu memang naik. Yang dipantau adalah biaya per kilo: total listrik, air, dan gas sebulan dibagi total kilo selesai bulan itu. Contoh blueprint ini menganggarkan gas Rp700 + listrik/air Rp600 = Rp1.300/kg. Angka nyatamu boleh beda, tetapi harus diketahui dan dibandingkan bulan ke bulan."
      ],
      "bullets": [
       "Catat kilo selesai harian dan bacaan meteran/token secara berkala. Tanpa kilo harian, biaya per kilo tidak bisa dihitung.",
       "Muatan setengah kosong adalah pemborosan utilitas paling umum. Gabungkan antrean sekelompok bahan yang aman dicampur sesuai sortir, tanpa melanggar identitas pelanggan.",
       "Dosis deterjen berlebih menaikkan biaya bahan dan kebutuhan bilas. Standar dosis Bab 6 adalah pengendalian biaya sekaligus kualitas.",
       "Kebocoran air, selang gas, dan keran yang menetes diperbaiki segera. Bocor kecil yang dibiarkan sebulan bisa melebihi biaya servisnya."
      ]
     },
     {
      "heading": "Dana cadangan perbaikan dan rencana mesin berhenti",
      "bullets": [
       "Sisihkan cadangan perawatan dari biaya tetap contoh Rp800 ribu/bulan di Bab 4, atau angka versimu sendiri, ke pos yang tidak dipakai belanja bahan.",
       "Tulis rencana saat mesin utama berhenti: laundry mitra titipan terdekat, urutan janji pelanggan yang dihubungi, dan layanan yang sementara ditutup (misalnya ekspres) supaya janji yang tersisa tetap ditepati.",
       "Keputusan ganti mesin dibandingkan dari catatan kerusakan: biaya perbaikan berulang + order hilang saat berhenti, melawan harga mesin pengganti dan cicilannya.",
       "Jangan menunda servis karena order sedang ramai terus. Jadwalkan di jam paling sepi dan kabari pelanggan ekspres hari itu."
      ]
     },
     {
      "heading": "Stok bahan: tidak kehabisan, tidak menumpuk",
      "bullets": [
       "Tetapkan stok minimum deterjen, pelembut, parfum, plastik, dan label berdasarkan pemakaian per minggu. Pesan ulang saat menyentuh stok minimum, bukan saat jerigen kosong.",
       "Beli jerigen besar biasanya lebih hemat per liter daripada kemasan kecil, asal dosis dan penyimpanannya benar dan tidak kedaluwarsa menumpuk.",
       "Bandingkan harga bahan dari dua pemasok secara berkala, termasuk ongkos kirimnya. Pemasok cadangan ditulis supaya tidak panik saat pemasok utama kosong.",
       "Bahan kimia disimpan berlabel, jauh dari pakaian bersih dan jangkauan anak, dengan takaran yang jelas. Tumpahan dibersihkan segera agar lantai tidak licin."
      ],
      "note": "Dokumen kerja bab ini: Checklist Perawatan Mesin & Utilitas Laundry. Jadwal dan catatan kerusakan ditulis di dokumen itu, bukan di ingatan."
     }
    ],
    "documents": [
     "perawatan-mesin-utilitas-laundry"
    ],
    "checklist": [
     "Buat jadwal bersihkan filter dan servis berkala tiap mesin",
     "Catat biaya air dan listrik per kilo tiap bulan",
     "Siapkan dana cadangan perbaikan mesin",
     "Tetapkan stok minimum bahan dan pemasok cadangan"
    ]
   },
   {
    "title": "Target 90 Hari & Ekspansi Kapasitas",
    "subtitle": "BEP kilo per hari, KPI layanan, dan kapan tambah mesin",
    "summary": "Tiga bulan pertama membuktikan apakah volume kilo dan ketepatan waktu cukup menutup sewa dan utilitas. Bab penutup ini menyusun target bertahap, KPI mingguan seperti kilo per hari dan komplain, serta patokan data untuk menambah mesin, karyawan, atau jam operasional.",
    "sections": [
     {
      "heading": "Target bertahap 30/60/90 hari yang bisa dicek",
      "paragraphs": [
       "Target ditulis sebagai kilo per hari dan mutu layanan, bukan hanya omzet. Contoh ramp-up blueprint ini: 30 hari pertama sekitar 40 kg/hari (di sekitar BEP biaya tetap saja), hari ke-60 sekitar 55 kg/hari, hari ke-90 sekitar 65 kg/hari. Di antara BEP biaya tetap saja 39 dan BEP + penghasilan pemilik contoh 73 kg/hari, kamu tahu persis posisi usahamu: biaya tetap tertutup, penghasilan pemilik sedang dikejar."
      ],
      "bullets": [
       "Target bulan pertama juga berisi mutu: selesai tepat waktu, tidak ada pakaian hilang, dan rekap kas–nota cocok setiap hari.",
       "Kalau kilo tercapai tetapi komplain naik, itu bukan pertumbuhan yang sehat. Perbaiki alur sebelum mengejar volume berikutnya.",
       "Kalau kilo jauh di bawah target, periksa sebabnya satu per satu: lokasi dan radius, harga dibanding pesaing, jam buka, antar-jemput, atau hasil cucian. Jangan langsung menurunkan harga di bawah HPP.",
       "Tulis tanggal evaluasi 90 hari sejak buka. Keputusan lanjut, perbaiki, atau berhenti diambil dari data tiga bulan, bukan perasaan minggu terakhir."
      ]
     },
     {
      "heading": "KPI mingguan yang cukup lima angka",
      "bullets": [
       "Kilo masuk dan kilo selesai per hari, dibandingkan dengan BEP dua label Bab 4.",
       "Persentase selesai tepat waktu dan jumlah komplain per minggu, dipisah menurut jenis masalahnya.",
       "Pelanggan rutin aktif: berapa pelanggan order lagi minggu ini, dan berapa member yang kuotanya berjalan.",
       "Biaya per kilo bulan berjalan: bahan, kemasan, gas, listrik, air, dan tenaga, dibandingkan dengan HPP contoh atau HPP versimu.",
       "Selisih kas–nota dan piutang pelanggan yang belum tertagih. Omzet besar dengan piutang macet bukan uang yang bisa dipakai belanja bahan."
      ],
      "note": "KPI adalah angka penunjuk arah yang dicek berkala. Lima angka yang benar-benar dibaca tiap minggu lebih berguna daripada dua puluh angka yang tidak pernah dibuka."
     },
     {
      "heading": "Patokan menambah mesin, karyawan, atau jam buka",
      "bullets": [
       "Tambah karyawan bila kilo konsisten melewati kapasitas shift dan ketepatan waktu mulai turun, dengan anggaran upah yang masih masuk hitungan per kilo Bab 9.",
       "Tambah mesin bila antrean cuci-kering adalah leher botol yang terbukti dari catatan waktu siklus, bukan karena setrika yang lambat atau sortir yang berantakan.",
       "Perpanjang jam buka bila ada permintaan nyata di jam itu (chat masuk, pelanggan datang) dan shift tambahannya menutup biaya tenaganya.",
       "Buka titik atau cabang baru hanya sesudah titik pertama melewati BEP + penghasilan pemilik secara konsisten dan alurnya bisa dijalankan petugas tanpa pemilik selalu hadir.",
       "Setiap ekspansi dihitung ulang HPP dan BEP-nya. Kapasitas yang lebih besar dengan volume yang sama hanya menaikkan biaya tetap."
      ]
     },
     {
      "heading": "Keputusan akhir: lanjut, perbaiki, atau berhenti dengan rapi",
      "paragraphs": [
       "Blueprint ini tidak menjanjikan hasil. Ia memberimu urutan kerja dan hitungan untuk memutuskan dengan data usahamu sendiri. Lanjut bila volume dan mutu bergerak menuju BEP + penghasilan pemilik versimu. Perbaiki bila masalahnya spesifik dan bisa ditunjuk: harga, rute antar, dosis, antrean, atau satu tahap alur yang bocor. Berhenti atau pindah lokasi dipertimbangkan bila sesudah perbaikan yang wajar volume tetap jauh di bawah BEP biaya tetap saja dan cadangan operasional habis."
      ],
      "bullets": [
       "Selesaikan kewajiban ke pelanggan dan karyawan secara rapi apa pun keputusannya: cucian dikembalikan, piutang dan upah dicatat dan dibayar sesuai kesepakatan.",
       "Simpan catatan 90 hari: kilo, biaya per kilo, komplain, dan keputusan yang diambil. Catatan itu modal pengetahuan untuk usaha berikutnya.",
       "Bandingkan hasil nyatamu dengan contoh blueprint tanpa menyalahkan diri berlebihan. Contoh adalah alat hitung, bukan vonis."
      ]
     }
    ],
    "documents": [
     "catatan-pakaian-bermasalah"
    ],
    "checklist": [
     "Tulis target kilo per hari 30/60/90 hari",
     "Review KPI: kilo masuk, tepat waktu, komplain, dan biaya per kilo",
     "Tentukan patokan data sebelum menambah mesin atau karyawan",
     "Tulis tanggal evaluasi 90 hari dan keputusan lanjut/perbaiki/berhenti"
    ]
   }
  ],
  "worksheet": [
   [
    {
     "checklistIndex": 0,
     "hint": "Satu baris satu titik sumber cucian. Angka pintu/penghuni adalah perkiraan lapanganmu, tulis apa adanya.",
     "fields": [
      {
       "key": "peta_kos_kontrakan",
       "label": "Kos, kontrakan & perumahan radius 2 km",
       "type": "textarea",
       "placeholder": "Contoh:\nKos putri Jl. Melati — 30 pintu, tanpa mesin bersama\nKontrakan RT 04 — 12 pintu",
       "required": true
      },
      {
       "key": "perkiraan_kilo_radius",
       "label": "Perkiraan kilo per hari yang bisa dikejar bulan pertama",
       "type": "number",
       "placeholder": "40",
       "unit": "kg/hari",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Tulis harga yang kamu lihat sendiri dari papan/chat pesaing, jangan mengarang.",
     "fields": [
      {
       "key": "pesaing_laundry",
       "label": "Pesaing terdekat + harga reguler/ekspres",
       "type": "textarea",
       "placeholder": "Contoh:\nLaundry A — reguler Rp7.500, ekspres Rp11.000, min 3 kg\nLaundry B — reguler Rp7.000, antar gratis min 5 kg",
       "required": true
      },
      {
       "key": "harga_pesaing_tengah",
       "label": "Harga tengah reguler pesaing (kalau data cukup)",
       "type": "number",
       "placeholder": "7500",
       "unit": "Rp/kg"
      }
     ]
    },
    {
     "checklistIndex": 2,
     "hint": "Catat jawaban nyata calon pelanggan, bukan tebakan.",
     "fields": [
      {
       "key": "catatan_wawancara_laundry",
       "label": "Catatan tanya 10 calon pelanggan",
       "type": "textarea",
       "placeholder": "Kilo per minggu, laundry sekarang di mana, bayar berapa, keluhan apa…",
       "required": true
      },
      {
       "key": "kebutuhan_ekspres_antar",
       "label": "Kebutuhan ekspres & antar-jemput yang disebut",
       "type": "textarea",
       "placeholder": "Contoh: 6 dari 10 mau antar-jemput; ekspres diminta saat seragam kerja"
      }
     ]
    },
    {
     "checklistIndex": 3,
     "hint": "Satu celah yang jelas dari jawaban Bab 1, bukan meniru semua pesaing.",
     "fields": [
      {
       "key": "celah_layanan",
       "label": "Celah layanan pembuka yang kamu ambil",
       "type": "textarea",
       "placeholder": "Contoh: antar-jemput terjadwal kos + ekspres tepat waktu",
       "required": true
      },
      {
       "key": "target_kilo_bulan1",
       "label": "Target kilo per hari bulan pertama",
       "type": "number",
       "placeholder": "40",
       "unit": "kg/hari",
       "required": true
      },
      {
       "key": "alasan_lanjut_laundry",
       "label": "Alasan lanjut/tunda berdasarkan data Bab 1",
       "type": "textarea",
       "placeholder": "Sumber cucian nyata apa, celahnya apa, risikonya apa…"
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "hint": "Ukur di jam sibuk. Ember 20 liter dan stopwatch HP cukup.",
     "fields": [
      {
       "key": "debit_air",
       "label": "Debit air terukur + jam pengukuran",
       "type": "text",
       "placeholder": "Contoh: ember 20 L penuh 2 menit, diukur jam 07.00",
       "required": true
      },
      {
       "key": "kebutuhan_tandon_filter",
       "label": "Kebutuhan tandon & filter",
       "type": "text",
       "placeholder": "Contoh: tandon 1000 L + filter sedimen",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Jumlahkan watt alat yang menyala bersamaan dari labelnya.",
     "fields": [
      {
       "key": "total_daya_watt",
       "label": "Total daya alat yang menyala bersamaan",
       "type": "number",
       "placeholder": "3500",
       "unit": "watt",
       "required": true
      },
      {
       "key": "daya_sambungan",
       "label": "Daya sambungan & golongan tarif tempat",
       "type": "text",
       "placeholder": "Contoh: 5500 VA, golongan tertulis di rekening/token",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "hint": "Aturan daerah berbeda-beda; tulis hasil cekmu, bukan kata internet.",
     "fields": [
      {
       "key": "cek_drainase_ventilasi",
       "label": "Hasil cek drainase & ventilasi",
       "type": "textarea",
       "placeholder": "Saluran ke mana, genangan/busa, ventilasi pengering…",
       "required": true
      },
      {
       "key": "cek_aturan_lingkungan",
       "label": "Hasil cek RT/RW/kelurahan/dinas + rencana NIB OSS",
       "type": "textarea",
       "placeholder": "Siapa yang ditanya, jawabannya apa, kode bidang di OSS apa…",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "hint": "Bandingkan total biaya, bukan sewa saja.",
     "fields": [
      {
       "key": "banding_lokasi",
       "label": "Perbandingan 2–3 lokasi: sewa + utilitas + jarak ke kos",
       "type": "textarea",
       "placeholder": "Contoh:\nLokasi A — sewa Rp2,5 jt/bln, air PDAM niaga, 300 m dari kos\nLokasi B — sewa Rp1,8 jt/bln, air kecil, 1,5 km dari kos",
       "required": true
      },
      {
       "key": "sewa_pilihan",
       "label": "Sewa lokasi pilihan + cara bayar/deposit",
       "type": "number",
       "placeholder": "2500000",
       "unit": "Rp/bulan",
       "required": true
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "hint": "Angka contoh blueprint: reguler Rp7.000, ekspres Rp10.000. Ganti dengan harga daerahmu.",
     "fields": [
      {
       "key": "harga_reguler",
       "label": "Harga cuci-setrika reguler",
       "type": "number",
       "placeholder": "7000",
       "unit": "Rp/kg",
       "required": true
      },
      {
       "key": "harga_ekspres",
       "label": "Harga ekspres",
       "type": "number",
       "placeholder": "10000",
       "unit": "Rp/kg",
       "required": true
      },
      {
       "key": "harga_layanan_lain",
       "label": "Cuci-lipat, setrika saja & satuan (bed cover/jas)",
       "type": "textarea",
       "placeholder": "Contoh: cuci-lipat Rp6.000/kg, setrika saja Rp5.500/kg, bed cover dari survei lokal"
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Aturan yang sama di papan, nota, aplikasi, dan chat.",
     "fields": [
      {
       "key": "minimal_kilo",
       "label": "Minimal order",
       "type": "number",
       "placeholder": "3",
       "unit": "kg",
       "required": true
      },
      {
       "key": "aturan_antar_jemput",
       "label": "Radius gratis antar + tarif di luar radius",
       "type": "text",
       "placeholder": "Contoh: gratis radius 1 km min 5 kg; selebihnya tarif per zona",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "hint": "Batas ganti rugi adalah keputusan pemilik sesuai kemampuan usaha.",
     "fields": [
      {
       "key": "aturan_garansi",
       "label": "Garansi cuci ulang + batas waktunya",
       "type": "textarea",
       "placeholder": "Contoh: cuci ulang gratis bila dilaporkan maks 2 hari sesudah ambil, bawa nota",
       "required": true
      },
      {
       "key": "batas_ganti_rugi",
       "label": "Batas ganti rugi pakaian hilang/rusak",
       "type": "textarea",
       "placeholder": "Tulis cara hitung dan batas maksimum yang kamu sanggupi",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "hint": "Harga final sesudah dicek HPP Bab 4 boleh berubah; samakan semua medianya.",
     "fields": [
      {
       "key": "daftar_harga_final",
       "label": "Daftar harga final + janji selesai tiap layanan",
       "type": "textarea",
       "placeholder": "Reguler …/kg selesai … hari; ekspres …/kg selesai …; satuan …",
       "required": true
      },
      {
       "key": "status_harga_media",
       "label": "Harga sudah sama di papan, nota, aplikasi & WA?",
       "type": "text",
       "placeholder": "Contoh: sudah, dicek tanggal …"
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "hint": "Kapasitas dari siklus nyata, bukan brosur. Setrika sering jadi leher botol.",
     "fields": [
      {
       "key": "muatan_efektif",
       "label": "Muatan efektif sekali cuci",
       "type": "number",
       "placeholder": "7",
       "unit": "kg/muatan",
       "required": true
      },
      {
       "key": "siklus_per_hari",
       "label": "Muatan selesai per hari (cuci-kering-setrika-packing)",
       "type": "number",
       "placeholder": "10",
       "unit": "muatan/hari",
       "required": true
      },
      {
       "key": "kapasitas_kg_hari",
       "label": "Kapasitas jujur per hari",
       "type": "number",
       "placeholder": "65",
       "unit": "kg/hari",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Preset contoh: bahan 1.000 + kemasan 200 + lain 2.800 = HPP Rp4.000/kg. Lain-lain berisi gas, listrik/air, dan alokasi tenaga produksi. Jangan hitung tenaga dua kali.",
     "fields": [
      {
       "key": "hpp_bahan_kg",
       "label": "Bahan per kg (deterjen, pelembut, parfum)",
       "type": "number",
       "placeholder": "1000",
       "unit": "Rp/kg",
       "required": true
      },
      {
       "key": "hpp_kemasan_kg",
       "label": "Kemasan per kg (plastik, label)",
       "type": "number",
       "placeholder": "200",
       "unit": "Rp/kg",
       "required": true
      },
      {
       "key": "hpp_lain_kg",
       "label": "Lain-lain per kg (gas + listrik/air + tenaga produksi)",
       "type": "number",
       "placeholder": "2800",
       "unit": "Rp/kg",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "hint": "Pisahkan wajib, menyusul, dan cadangan. Sewa tahunan di muka ditulis terpisah.",
     "fields": [
      {
       "key": "modal_mesin_wajib",
       "label": "Modal mesin & perlengkapan wajib",
       "type": "number",
       "placeholder": "19900000",
       "unit": "Rp",
       "required": true
      },
      {
       "key": "modal_instalasi_stok",
       "label": "Instalasi air/listrik + stok awal + papan nama",
       "type": "number",
       "placeholder": "3600000",
       "unit": "Rp",
       "required": true
      },
      {
       "key": "dana_cadangan_laundry",
       "label": "Dana cadangan operasional",
       "type": "number",
       "placeholder": "1500000",
       "unit": "Rp",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "hint": "Dua label: biaya tetap saja, lalu + penghasilan pemilik versimu.",
     "fields": [
      {
       "key": "biaya_tetap_bulan_laundry",
       "label": "Biaya tetap per bulan (sewa, internet, cadangan perawatan)",
       "type": "number",
       "placeholder": "3500000",
       "unit": "Rp/bulan",
       "required": true
      },
      {
       "key": "target_penghasilan_laundry",
       "label": "Target penghasilan pemilik per bulan",
       "type": "number",
       "placeholder": "3000000",
       "unit": "Rp/bulan",
       "required": true
      },
      {
       "key": "hari_operasional_laundry",
       "label": "Hari operasional per bulan",
       "type": "number",
       "placeholder": "30",
       "unit": "hari/bulan"
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "hint": "Urutan yang sama untuk setiap order dan setiap petugas.",
     "fields": [
      {
       "key": "alur_terima_laundry",
       "label": "Alur terima final tokomu",
       "type": "textarea",
       "placeholder": "Timbang di depan pelanggan → hitung potong → cek kantong/kondisi → tag → nota",
       "required": true
      },
      {
       "key": "cara_bulat_berat",
       "label": "Cara membulatkan berat & menimbang pakaian basah",
       "type": "text",
       "placeholder": "Tulis aturan yang disampaikan ke semua pelanggan"
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Catatan awal membedakan kerusakan lama dari kerusakan di tempatmu.",
     "fields": [
      {
       "key": "format_catatan_kondisi",
       "label": "Format catatan noda, kerusakan & permintaan khusus",
       "type": "textarea",
       "placeholder": "Noda …, rusak …, tanpa parfum / lipat / gantung …",
       "required": true
      },
      {
       "key": "aturan_foto_kondisi",
       "label": "Kapan foto kondisi pakaian bernilai diambil",
       "type": "text",
       "placeholder": "Contoh: satuan bernilai + noda berat, seizin pelanggan"
      }
     ]
    },
    {
     "checklistIndex": 2,
     "hint": "Harga aplikasi sama dengan daftar harga final Bab 3.",
     "fields": [
      {
       "key": "status_aplikasi_laundry",
       "label": "Layanan & harga di aplikasi Laundry sudah diisi?",
       "type": "text",
       "placeholder": "Contoh: sudah, reguler/ekspres/satuan sesuai Bab 3",
       "required": true
      },
      {
       "key": "petugas_akses_aplikasi",
       "label": "Siapa saja yang punya akses aplikasi",
       "type": "text",
       "placeholder": "Nama petugas + perannya"
      }
     ]
    },
    {
     "checklistIndex": 3,
     "hint": "Uji sampai nota terbit dan status bisa dilacak.",
     "fields": [
      {
       "key": "hasil_uji_terima",
       "label": "Hasil uji alur penerimaan cucian contoh",
       "type": "textarea",
       "placeholder": "Yang macet apa, diperbaiki bagaimana…",
       "required": true
      },
      {
       "key": "waktu_terima_order",
       "label": "Waktu rata-rata menerima satu order",
       "type": "number",
       "placeholder": "5",
       "unit": "menit/order"
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "hint": "Standar sortir tertulis, bukan kebiasaan petugas.",
     "fields": [
      {
       "key": "standar_sortir",
       "label": "Standar sortir warna, bahan & tingkat kotor",
       "type": "textarea",
       "placeholder": "Putih / terang / gelap-luntur; halus kantong khusus; sangat kotor pisah…",
       "required": true
      },
      {
       "key": "aturan_kantong_jaring",
       "label": "Aturan kantong jaring pakaian kecil",
       "type": "text",
       "placeholder": "Contoh: kaus kaki & pakaian dalam per pelanggan sejak terima"
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Dosis dari uji hasil + biaya Bab 4. Takaran yang sama setiap muatan.",
     "fields": [
      {
       "key": "dosis_deterjen",
       "label": "Dosis deterjen per muatan",
       "type": "text",
       "placeholder": "Contoh: … ml per muatan 7 kg, diukur gelas takar",
       "required": true
      },
      {
       "key": "dosis_pelembut_parfum",
       "label": "Dosis pelembut & parfum per muatan/kg",
       "type": "text",
       "placeholder": "Tulis takaran dan kapan diberikan",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "hint": "Antrean dari janji selesai, bukan siapa paling keras meminta.",
     "fields": [
      {
       "key": "sistem_antrean_mesin",
       "label": "Sistem antrean mesin & papan janji selesai",
       "type": "textarea",
       "placeholder": "Nama, layanan, janji selesai, tahap sekarang…",
       "required": true
      },
      {
       "key": "jam_batas_ekspres",
       "label": "Jam terima terakhir untuk ekspres besok",
       "type": "text",
       "placeholder": "Contoh: diterima maks jam …"
      }
     ]
    },
    {
     "checklistIndex": 3,
     "hint": "Yang gagal cek kembali ke tahap yang benar.",
     "fields": [
      {
       "key": "cek_kualitas_packing",
       "label": "Daftar cek kualitas sebelum packing",
       "type": "textarea",
       "placeholder": "Bersih, kering, tidak apek, jumlah potong cocok, tidak ada pakaian lain terselip",
       "required": true
      },
      {
       "key": "aturan_cuci_ulang",
       "label": "Aturan proses ulang pakaian masih bernoda",
       "type": "text",
       "placeholder": "Contoh: ulang sekali + dicatat, tidak langsung disetrika"
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "hint": "Label dibaca dari luar tanpa membuka plastik.",
     "fields": [
      {
       "key": "format_label_packing",
       "label": "Format label packing",
       "type": "text",
       "placeholder": "Nama, tanggal masuk, tanggal selesai, berat/jumlah, status bayar",
       "required": true
      },
      {
       "key": "standar_lipat_packing",
       "label": "Standar lipat & packing per jenis pakaian",
       "type": "textarea",
       "placeholder": "Kemeja digantung/dilipat …, satuan bernilai kemas terpisah…"
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Satu sistem rak untuk semua petugas.",
     "fields": [
      {
       "key": "sistem_rak",
       "label": "Sistem rak siap ambil yang dipilih",
       "type": "text",
       "placeholder": "Contoh: per tanggal selesai, pisah siap ambil / belum selesai / bermasalah",
       "required": true
      },
      {
       "key": "jadwal_hitung_rak",
       "label": "Jadwal hitung pakaian siap ambil vs catatan",
       "type": "text",
       "placeholder": "Contoh: tiap Sabtu tutup, dicocokkan aplikasi"
      }
     ]
    },
    {
     "checklistIndex": 2,
     "hint": "Tenang, tercatat, ada tindak lanjut hari itu juga.",
     "fields": [
      {
       "key": "langkah_serah_terima",
       "label": "Langkah serah terima & cek pengambil",
       "type": "textarea",
       "placeholder": "Cocokkan nota/label, sebut jumlah kantong & total, catat pengambil…",
       "required": true
      },
      {
       "key": "tindak_lanjut_komplain",
       "label": "Tindak lanjut komplain di tempat",
       "type": "textarea",
       "placeholder": "Cuci ulang / telusuri / ganti rugi sesuai aturan Bab 3…"
      }
     ]
    },
    {
     "checklistIndex": 3,
     "hint": "Batas simpan disampaikan sejak nota pertama.",
     "fields": [
      {
       "key": "batas_simpan_selesai",
       "label": "Batas simpan pakaian selesai",
       "type": "number",
       "placeholder": "14",
       "unit": "hari",
       "required": true
      },
      {
       "key": "pengingat_wa_selesai",
       "label": "Kalimat pengingat WhatsApp pakaian belum diambil",
       "type": "textarea",
       "placeholder": "Tulis kalimat sopan versimu"
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "hint": "Rute per area dan jam tetap; meja terima tidak kosong di jam ramai.",
     "fields": [
      {
       "key": "jadwal_rute_antar",
       "label": "Jadwal & rute antar-jemput per area",
       "type": "textarea",
       "placeholder": "Contoh:\nArea kos — jemput 07.00 & 17.00\nArea perumahan — jemput 16.00",
       "required": true
      },
      {
       "key": "petugas_tetap_toko",
       "label": "Siapa tetap di toko saat antar-jemput",
       "type": "text",
       "placeholder": "Nama/peran per jam rute"
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Format tetap mengurangi tanya-jawab dan salah alamat.",
     "fields": [
      {
       "key": "format_order_wa",
       "label": "Format order WhatsApp final",
       "type": "textarea",
       "placeholder": "Nama / alamat+patokan / perkiraan kilo / reguler-ekspres / permintaan khusus",
       "required": true
      },
      {
       "key": "jam_balas_wa",
       "label": "Jam operasional balas WhatsApp",
       "type": "text",
       "placeholder": "Contoh: 07.00–21.00, di luar itu dibalas pagi berikutnya"
      }
     ]
    },
    {
     "checklistIndex": 2,
     "hint": "Diskon member dihitung dari sisa per kilo Bab 4.",
     "fields": [
      {
       "key": "paket_langganan",
       "label": "Paket langganan: kuota, harga, masa berlaku",
       "type": "textarea",
       "placeholder": "Contoh: kuota … kg, Rp…/kg, berlaku … hari, hanya reguler",
       "required": true
      },
      {
       "key": "hasil_tawaran_langganan",
       "label": "Hasil tawaran ke 10 pelanggan pertama",
       "type": "textarea",
       "placeholder": "Siapa ambil, siapa menolak dan alasannya…"
      }
     ]
    },
    {
     "checklistIndex": 3,
     "hint": "Pelanggan rutin dicatat preferensinya, bukan dihafal petugas.",
     "fields": [
      {
       "key": "daftar_pelanggan_rutin",
       "label": "Pelanggan rutin + jadwal order ulangnya",
       "type": "textarea",
       "placeholder": "Nama — biasanya order hari apa, berapa kilo, antar/ambil sendiri",
       "required": true
      },
      {
       "key": "preferensi_pelanggan",
       "label": "Preferensi khusus pelanggan rutin",
       "type": "textarea",
       "placeholder": "Parfum, lipat/gantung, alergi, patokan alamat…"
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "hint": "Peran tertulis di dokumen Uraian Tugas bab ini.",
     "fields": [
      {
       "key": "peta_tugas_posisi",
       "label": "Tugas per posisi di tokomu",
       "type": "textarea",
       "placeholder": "Pemilik/kasir …, penerimaan …, cuci-kering …, setrika-packing …, antar-jemput …",
       "required": true
      },
      {
       "key": "target_kilo_shift",
       "label": "Target kilo per shift",
       "type": "number",
       "placeholder": "35",
       "unit": "kg/shift",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Standar kerja mengikuti SOP alur pakaian Bab 5–8.",
     "fields": [
      {
       "key": "standar_kerja_posisi",
       "label": "Standar kerja tiap posisi",
       "type": "textarea",
       "placeholder": "Penerimaan …, produksi …, antar-jemput …",
       "required": true
      },
      {
       "key": "jadwal_shift_libur",
       "label": "Jadwal shift & libur bergilir",
       "type": "textarea",
       "placeholder": "Shift pagi …–…, sore …–…, libur ditulis sebulan di depan"
      }
     ]
    },
    {
     "checklistIndex": 2,
     "hint": "Pemilik mengecek rekap setiap hari.",
     "fields": [
      {
       "key": "format_rekap_harian",
       "label": "Format rekap kas & nota harian",
       "type": "textarea",
       "placeholder": "Kilo masuk/selesai, omzet tunai & non-tunai, piutang baru, selisih kas–nota",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "hint": "Upah nyambung HPP: contoh alokasi tenaga Rp1.500/kg di Bab 4. Pilih satu cara catat gaji.",
     "fields": [
      {
       "key": "dasar_upah_laundry",
       "label": "Dasar upah per posisi + tanggal bayar",
       "type": "textarea",
       "placeholder": "Bulanan/harian/per kilo selesai lolos cek …, dibayar tanggal …",
       "required": true
      },
      {
       "key": "cara_catat_gaji",
       "label": "Gaji dicatat per kilo atau tetap bulanan?",
       "type": "text",
       "placeholder": "Pilih satu; jangan dihitung di dua tempat",
       "required": true
      },
      {
       "key": "rencana_pelatihan_karyawan",
       "label": "Rencana pelatihan karyawan baru dari SOP",
       "type": "textarea",
       "placeholder": "Urutan SOP yang dilatih + siapa mendampingi + kapan dinilai"
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "hint": "Jadwal tertulis di Checklist Perawatan Mesin & Utilitas.",
     "fields": [
      {
       "key": "jadwal_perawatan_mesin",
       "label": "Jadwal perawatan harian/mingguan/bulanan",
       "type": "textarea",
       "placeholder": "Harian filter …, mingguan selang …, bulanan servis …",
       "required": true
      },
      {
       "key": "teknisi_langganan",
       "label": "Teknisi langganan + suku cadang kritis",
       "type": "text",
       "placeholder": "Nama, nomor WA, suku cadang yang distok"
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Yang dipantau biaya per kilo, bukan tagihan total saja.",
     "fields": [
      {
       "key": "utilitas_per_kilo",
       "label": "Biaya gas + listrik + air per kilo bulan ini",
       "type": "number",
       "placeholder": "1300",
       "unit": "Rp/kg",
       "required": true
      },
      {
       "key": "catatan_meteran_kilo",
       "label": "Cara mencatat meteran/token & kilo harian",
       "type": "textarea",
       "placeholder": "Dicatat kapan, oleh siapa, dibandingkan bulan lalu bagaimana…"
      }
     ]
    },
    {
     "checklistIndex": 2,
     "hint": "Cadangan tidak dipakai belanja bahan.",
     "fields": [
      {
       "key": "cadangan_perbaikan_bulan",
       "label": "Sisihan cadangan perbaikan per bulan",
       "type": "number",
       "placeholder": "800000",
       "unit": "Rp/bulan",
       "required": true
      },
      {
       "key": "rencana_mesin_berhenti",
       "label": "Rencana bila mesin utama berhenti",
       "type": "textarea",
       "placeholder": "Mitra titipan …, pelanggan yang dihubungi duluan …, layanan yang ditutup sementara …"
      }
     ]
    },
    {
     "checklistIndex": 3,
     "hint": "Pesan ulang saat stok minimum, bukan saat jerigen kosong.",
     "fields": [
      {
       "key": "stok_minimum_bahan",
       "label": "Stok minimum deterjen, parfum, plastik, label",
       "type": "textarea",
       "placeholder": "Contoh: deterjen min 1 jerigen 5 L, plastik min … pak",
       "required": true
      },
      {
       "key": "pemasok_bahan_cadangan",
       "label": "Pemasok bahan utama & cadangan + harga terakhir",
       "type": "textarea",
       "placeholder": "Nama pemasok — bahan — harga + ongkir — tanggal cek",
       "required": true
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "hint": "Contoh ramp-up: 40 → 55 → 65 kg/hari. Sesuaikan kapasitas jujurmu.",
     "fields": [
      {
       "key": "target_30_laundry",
       "label": "Target 30 hari: kilo/hari + mutu layanan",
       "type": "text",
       "placeholder": "Contoh: 40 kg/hari, tepat waktu, tanpa pakaian hilang",
       "required": true
      },
      {
       "key": "target_60_laundry",
       "label": "Target 60 hari: kilo/hari + mutu layanan",
       "type": "text",
       "placeholder": "Contoh: 55 kg/hari",
       "required": true
      },
      {
       "key": "target_90_laundry",
       "label": "Target 90 hari: kilo/hari + mutu layanan",
       "type": "text",
       "placeholder": "Contoh: 65 kg/hari",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Lima angka yang benar-benar dibaca tiap minggu.",
     "fields": [
      {
       "key": "kpi_mingguan_laundry",
       "label": "KPI minggu ini: kilo, tepat waktu, komplain, biaya/kg, selisih kas",
       "type": "textarea",
       "placeholder": "Kilo/hari …, tepat waktu …%, komplain …, biaya/kg Rp…, selisih Rp…",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "hint": "Ekspansi dari data, lalu HPP/BEP dihitung ulang.",
     "fields": [
      {
       "key": "patokan_ekspansi_laundry",
       "label": "Patokan tambah mesin/karyawan/jam buka",
       "type": "textarea",
       "placeholder": "Contoh: tambah karyawan bila >65 kg/hari konsisten 4 minggu & tepat waktu turun",
       "required": true
      },
      {
       "key": "leher_botol_laundry",
       "label": "Tahap paling lambat saat ini + buktinya",
       "type": "text",
       "placeholder": "Sortir/cuci/kering/setrika/packing — dari catatan waktu siklus"
      }
     ]
    },
    {
     "checklistIndex": 3,
     "hint": "Keputusan dari data tiga bulan, bukan perasaan minggu terakhir.",
     "fields": [
      {
       "key": "tanggal_evaluasi_laundry",
       "label": "Tanggal evaluasi 90 hari",
       "type": "text",
       "placeholder": "Tanggal sejak hari pertama buka",
       "required": true
      },
      {
       "key": "keputusan_90_hari",
       "label": "Keputusan lanjut/perbaiki/berhenti + alasannya",
       "type": "textarea",
       "placeholder": "Berdasarkan kilo vs BEP dua label, komplain, dan cadangan tersisa…",
       "required": true
      }
     ]
    }
   ]
  ],
  "sop": [
   {
    "id": "sop-terima-timbang-laundry",
    "category": "SOP penerimaan",
    "title": "SOP Terima, Timbang & Catat Pakaian",
    "purpose": "Setiap order masuk tercatat berat, jumlah potong, dan kondisinya sejak di meja terima, supaya tidak ada sengketa saat pakaian diambil. Dirujuk Bab Penerimaan & Penandaan; standar harga dan garansi diisi dari worksheet Bab Paket Layanan & Harga.",
    "useWhen": "Dipakai setiap pelanggan datang atau order antar-jemput diterima di {{nama_usaha}}, {{jam_operasional}}.",
    "sections": [
     {
      "heading": "Urutan terima order",
      "items": [
       "Sapa pelanggan atas nama {{nama_usaha}}, tanyakan layanan: kiloan reguler / ekspres / satuan, dan target selesai. Ekspres hanya diterima sebelum jam batas ____; sesudah itu tawarkan janji besok dengan sopan.",
       "Timbang kiloan di depan pelanggan dan sebutkan beratnya dengan jelas. Hitung potong di depan pelanggan untuk order satuan dan pakaian bernilai.",
       "Periksa kantong, noda berat, kancing lepas, sobekan, dan kerusakan lama; sampaikan dan catat sebelum masuk proses. Barang tertinggal di kantong dicatat dan dikembalikan/dikonfirmasi ke pelanggan.",
       "Pisahkan pakaian yang tidak bisa dicuci kiloan (jas, gaun, bahan khusus) ke layanan satuan dengan persetujuan harga di tempat.",
       "Beri tag/identitas yang sama pada pakaian, keranjang, dan nota: nama, tanggal masuk, nomor nota. Pakaian kecil masuk kantong jaring per pelanggan.",
       "Terbitkan nota dari aplikasi Laundry dan sampaikan estimasi selesai, total, status bayar, aturan pengambilan, dan batas simpan pakaian selesai ____ hari."
      ]
     },
     {
      "heading": "Yang wajib tercatat",
      "items": [
       "Nama pelanggan: __________________  WA: __________________  Tanggal masuk: ____________",
       "Berat: ________ kg / Jumlah potong: ________  Layanan: __________________  Estimasi selesai: ____________",
       "Kondisi khusus: noda ________, rusak ________, barang tertinggal di kantong ________.",
       "Permintaan khusus: tanpa parfum / lipat / gantung / deterjen khusus: __________________",
       "Total: Rp____________  Bayar: lunas / DP Rp____________ / saat ambil. Petugas terima: ____________"
      ]
     },
     {
      "heading": "Pengecualian & eskalasi",
      "items": [
       "Pelanggan mempersoalkan berat: timbang ulang di depan pelanggan dengan timbangan yang sama; bila selisih karena pakaian basah, jelaskan aturan timbang yang tertulis di papan harga.",
       "Pakaian bernilai tinggi atau bermasalah: foto kondisi seizin pelanggan, arahkan ke satuan, dan catat persetujuan harganya. Ragu soal bahan: tanyakan pemilik/kasir utama sebelum menerima.",
       "Order antar-jemput: berat dan total dikonfirmasi lewat WA sesudah ditimbang, sebelum cuci dimulai. Belum ada konfirmasi, cucian belum diproses.",
       "Catatan hasil: order masuk hari ini ________ kg, order ekspres ________, komplain di meja terima ________. Dicocokkan dengan rekap harian pemilik."
      ]
     }
    ]
   },
   {
    "id": "sop-sortir-laundry",
    "category": "SOP sortir",
    "title": "SOP Sortir Warna, Bahan & Noda",
    "purpose": "Mencegah pakaian luntur, rusak, atau tertukar sejak sebelum masuk mesin: sortir adalah tahap yang menentukan hasil akhir laundry kiloan. Dirujuk Bab Alur Cuci, Kering & Setrika.",
    "useWhen": "Dipakai untuk setiap order sebelum pencucian, tanpa kecuali.",
    "sections": [
     {
      "heading": "Kelompok sortir",
      "items": [
       "Pisahkan putih, warna terang, dan warna gelap/berisiko luntur; pakaian baru berwarna pekat dicuci terpisah. Uji luntur di bagian tersembunyi bila ragu.",
       "Pisahkan bahan halus, berenda, dan yang mudah melar ke kantong cuci khusus.",
       "Pakaian dalam dan kaus kaki dimasukkan kantong jaring per pelanggan supaya tidak hilang di mesin.",
       "Handuk, seprai, dan pakaian sangat kotor dipisahkan dari pakaian harian ringan.",
       "Satu pelanggan satu keranjang/label selama proses; pakaian antar pelanggan tidak dicampur tanpa label pemisah yang jelas. Identitas pemilik mengikuti pakaian ke tahap berikutnya."
      ]
     },
     {
      "heading": "Penanganan noda",
      "items": [
       "Noda yang ditunjuk pelanggan diberi tanda dan perlakuan awal sesuai jenis noda sebelum cuci utama: minyak/lemak, tinta, karat, getah, dan noda makanan perlakuannya beda.",
       "Noda lama/berkarat/getah disampaikan peluang hasilnya ke pelanggan; tidak dijanjikan hilang sempurna.",
       "Pakaian bernoda minyak/oli berat dipisahkan agar tidak mengotori cucian lain dan mesin.",
       "Ritsleting ditutup, pakaian bersablon dibalik, dan benda tajam/koin yang tertinggal dikeluarkan dan dicatat."
      ]
     },
     {
      "heading": "Standar lolos & catatan",
      "items": [
       "Lolos sortir bila: kelompok warna/bahan jelas, noda bertanda, kantong jaring terpasang, label keranjang cocok dengan nota.",
       "Pakaian yang bahannya tidak dikenal atau rawan rusak ditahan dan ditanyakan ke pemilik/kasir utama, tidak ditebak masuk mesin.",
       "Catat muatan sortir hari ini: ________ muatan, pakaian ditahan/ditanyakan ________ potong, alasan: __________________",
       "Pakaian yang sangat kotor atau berbau menyengat (misalnya bekas banjir atau muntah) dipisah, dibilas awal, dan tidak dicampur pakaian harian; bila perlu persetujuan pelanggan untuk biaya tambahan disampaikan sebelum diproses.",
       "Hasil sortir yang meragukan ditunjukkan ke petugas senior sebelum mesin jalan. Memperbaiki sortir lima menit jauh lebih murah daripada mengganti pakaian luntur."
      ]
     }
    ]
   },
   {
    "id": "sop-cuci-kering-setrika",
    "category": "SOP proses",
    "title": "SOP Cuci, Kering & Setrika",
    "purpose": "Standar proses tiap tahap supaya hasil bersih, wangi, dan rapi konsisten, serta pakaian tidak rusak karena suhu atau deterjen berlebihan. Dirujuk Bab Alur Cuci, Kering & Setrika; dosis diisi dari worksheet bab itu dan biaya per kilo Bab Mesin, Modal & Biaya per Kilo.",
    "useWhen": "Dipakai operator di setiap muatan mesin dan meja setrika.",
    "sections": [
     {
      "heading": "Cuci & kering",
      "items": [
       "Muatan mesin mengikuti kapasitas efektif ________ kg: tidak diisi penuh sesak, pakaian harus bisa berputar bebas.",
       "Deterjen ditakar ________ ml dan pelembut ________ ml per muatan dengan takaran yang sama, bukan dituang kira-kira. Dosis ini standar {{nama_usaha}} hasil uji; mengubahnya dicatat alasannya.",
       "Program cuci dipilih per kelompok bahan; bahan halus memakai putaran lembut, pakaian sangat kotor program lebih lama.",
       "Antrean mesin mengikuti janji selesai: ekspres sebelum jam batas didahulukan, reguler urut tanggal janji. Papan antrean diperbarui tiap tahap berubah.",
       "Pengeringan sampai kering merata; pakaian lembap tidak lanjut ke setrika dan packing.",
       "Pakaian yang masih bernoda sesudah cuci diproses ulang sekali dan dicatat, bukan langsung disetrika."
      ]
     },
     {
      "heading": "Setrika & finishing",
      "items": [
       "Suhu setrika disesuaikan bahan; bahan sintetis dan sablon tidak disetrika panas langsung. Boiler setrika uap dipakai mengikuti petunjuk alat.",
       "Kemeja dan pakaian kerja digantung/dilipat rapi sesuai permintaan di nota dan standar {{nama_usaha}}.",
       "Parfum laundry disemprotkan merata secukupnya; pelanggan yang minta tanpa parfum dicatat di label dan dipatuhi.",
       "Cek akhir: bersih, kering, tidak bau apek, jumlah potong cocok dengan catatan terima, tidak ada pakaian pelanggan lain terselip. Yang gagal cek kembali ke tahap yang benar."
      ]
     },
     {
      "heading": "Gangguan & catatan",
      "items": [
       "Mesin berhenti/air mati/gas habis: catat jam dan muatan terdampak, kabari pemilik, dan hubungi pelanggan yang janjinya bergeser sebelum mereka datang.",
       "Catat hasil shift: kilo selesai ________, muatan ________, cuci ulang ________ potong, pakaian bermasalah ________. Angka ini masuk penilaian shift dan KPI mingguan.",
       "Muatan yang gagal kering merata dikeringkan ulang sebelum setrika; jangan menaikkan suhu setrika untuk menutupi pakaian lembap karena hasilnya bau apek di dalam plastik.",
       "Deterjen, pelembut, dan parfum yang hampir habis dilaporkan ke pemilik di shift yang sama, bukan saat jerigen benar-benar kosong di tengah antrean ekspres."
      ]
     }
    ]
   },
   {
    "id": "sop-packing-rak-siap-ambil",
    "category": "SOP packing",
    "title": "SOP Packing, Label & Rak Siap Ambil",
    "purpose": "Pakaian selesai terkemas rapi, berlabel jelas, dan mudah ditemukan di rak saat pelanggan datang mengambil. Dirujuk Bab Packing, Rak & Serah Terima.",
    "useWhen": "Dipakai setiap order selesai disetrika di {{nama_usaha}}.",
    "sections": [
     {
      "heading": "Packing & label",
      "items": [
       "Pakaian yang lolos cek kualitas dilipat seragam, disusun per jenis, dan dimasukkan plastik packing bersih. Pakaian belum lolos cek tidak dipacking.",
       "Label luar berisi nama pelanggan, tanggal masuk, tanggal selesai, berat/jumlah, dan status bayar; terbaca tanpa membuka plastik.",
       "Order satuan bernilai (jas, bed cover, gaun) dikemas terpisah dengan label nama yang sama.",
       "Foto hasil packing untuk order bermasalah/bernilai bila diperlukan sebagai bukti kondisi."
      ]
     },
     {
      "heading": "Rak siap ambil",
      "items": [
       "Rak disusun per tanggal selesai / abjad nama (pilih satu: ____________); satu sistem saja, semua petugas memakai sistem yang sama. Siap ambil, belum selesai, dan bermasalah dipisah tempatnya.",
       "Pelanggan diberi tahu lewat WA saat pakaian siap, beserta total yang harus dibayar bila belum lunas.",
       "Pakaian selesai yang belum diambil lebih dari ________ hari diingatkan kembali lewat WA; batas simpan ____ hari sesuai aturan yang disampaikan di nota pertama.",
       "Hitung pakaian siap ambil tiap ____________ dan cocokkan dengan catatan aplikasi; selisih ditelusuri hari itu juga.",
       "Pakaian siap ambil yang plastiknya sobek atau labelnya lepas dikemas dan dilabeli ulang dari catatan nota sebelum pelanggan datang, bukan di depan antrean pengambilan.",
       "Area rak dijaga kering dan jauh dari bahan kimia serta pakaian kotor, supaya pakaian bersih tidak menyerap bau dan lembap selama menunggu diambil."
      ]
     },
     {
      "heading": "Serah terima",
      "items": [
       "Cocokkan nota/label dengan nama pengambil sebelum menyerahkan; pengambil bukan pemilik dicatat namanya dan hubungannya.",
       "Sebutkan jumlah kantong dan total bayar; sediakan tunai dan QRIS. Pengambilan dicatat: tanggal, nama pengambil, pelunasan, petugas.",
       "Komplain di tempat didengarkan, dicatat di Catatan Pakaian Bermasalah, dan tindak lanjutnya disampaikan hari itu juga, tidak dibantah di depan pelanggan lain."
      ]
     }
    ]
   },
   {
    "id": "sop-antar-jemput-laundry",
    "category": "SOP antar-jemput",
    "title": "SOP Antar-Jemput Cucian",
    "purpose": "Mengatur jemput dan antar pakaian pelanggan sekitar lokasi tanpa tertukar, terlambat, atau biaya antar yang tidak jelas. Dirujuk Bab Antar-Jemput & Pelanggan Berulang; radius dan tarif diisi dari worksheet Bab Paket Layanan & Harga.",
    "useWhen": "Dipakai untuk order WhatsApp antar-jemput di radius layanan {{nama_usaha}} ({{alamat}}).",
    "sections": [
     {
      "heading": "Jemput cucian",
      "items": [
       "Konfirmasi alamat, patokan, jumlah kantong, layanan, dan jam jemput lewat WA sebelum berangkat, mengikuti jadwal rute per area: __________________",
       "Di lokasi, sebutkan nama pelanggan dan layanan; kantong diberi label nama sebelum masuk kendaraan. Cucian kotor dan pakaian bersih memakai wadah terpisah.",
       "Berat dan total dikonfirmasi lewat WA sesudah ditimbang di laundry, sebelum proses cuci dimulai.",
       "Biaya antar-jemput disampaikan di awal: gratis minimal ________ kg radius ________ km / Rp____________ per antar di luar itu."
      ]
     },
     {
      "heading": "Antar pakaian selesai",
      "items": [
       "Cek label nama dan status bayar sebelum berangkat; bawa uang kembalian/QRIS bila pembayaran saat antar.",
       "Serahkan ke pelanggan/orang yang ditunjuk, sebutkan jumlah kantong, dan minta konfirmasi penerimaan. Catat nama penerima dan pelunasan.",
       "Pelanggan tidak di tempat: hubungi WA, pakaian tidak ditinggalkan tanpa persetujuan dan foto bukti titip.",
       "Rute antar digabung per area dan jam supaya biaya bensin tidak memakan margin kiloan; meja penerimaan tidak kosong selama rute berjalan."
      ]
     },
     {
      "heading": "Catatan rute",
      "items": [
       "Catat per rute: titik jemput ________, kilo jemput ________, titik antar ________, kilo antar ________, ongkos antar terkumpul Rp____________.",
       "Rute yang selalu sepi dilaporkan ke pemilik untuk digabung/dijadwal ulang. Keluhan antar-jemput dicatat dan ditindaklanjuti hari itu juga.",
       "Kendaraan dan wadah antar dibersihkan berkala; pakaian bersih tidak diantar dengan wadah yang baru dipakai membawa cucian sangat kotor tanpa dibersihkan dulu.",
       "Bila alamat tidak ditemukan atau pelanggan tidak bisa dihubungi, petugas kembali ke toko dan mencatatnya; cucian tidak dititipkan ke orang yang tidak dikenal."
      ]
     }
    ]
   },
   {
    "id": "formulir-pelanggan-member-laundry",
    "category": "Formulir",
    "title": "Formulir Pelanggan & Member Laundry",
    "purpose": "Mencatat data pelanggan rutin dan ketentuan member supaya layanan, harga khusus, dan preferensi parfum/setrika tidak mengandalkan ingatan petugas. Dirujuk Bab Pasar & Radius Layanan, Paket Layanan & Harga, dan Antar-Jemput & Pelanggan Berulang.",
    "useWhen": "Diisi saat pelanggan pertama kali menjadi pelanggan rutin/member di {{nama_usaha}}.",
    "sections": [
     {
      "heading": "Data pelanggan",
      "items": [
       "Nama: __________________  WA: __________________  Alamat: ________________________________",
       "Layanan langganan: kiloan reguler / ekspres / satuan. Preferensi: parfum ____________, lipat/gantung ____________.",
       "Catatan khusus: alergi deterjen/parfum, pakaian tertentu selalu satuan, lainnya: ____________",
       "Antar-jemput: ya/tidak, patokan alamat: ____________________________________________  Jadwal order biasanya: ____________"
      ]
     },
     {
      "heading": "Ketentuan member (isi sesuai programmu)",
      "items": [
       "Paket member: ________ kg seharga Rp____________, berlaku ________ hari/bulan sejak ____________. Harga member sudah dicek terhadap HPP per kilo, bukan asal diskon.",
       "Sisa kuota dicatat setiap order: tanggal, kilo dipakai, sisa kuota, petugas. Pelanggan boleh meminta catatan sisanya kapan pun.",
       "Kuota habis/kedaluwarsa diingatkan lewat WA sebelum order berikutnya diproses dengan harga normal.",
       "Harga member tidak berlaku untuk layanan satuan/ekspres kecuali ditulis di sini: ____________"
      ]
     },
     {
      "heading": "Aturan isi & pemeriksaan",
      "items": [
       "Formulir diisi petugas bersama pelanggan; data WA dicek dengan mengirim pesan konfirmasi ke nomor itu.",
       "Perubahan alamat/preferensi dicoret, ditulis baru, dan diberi tanggal; tidak menghapus catatan lama.",
       "Pemilik memeriksa daftar member aktif tiap bulan: kuota berjalan, yang kedaluwarsa, dan pelanggan rutin yang lama tidak order untuk disapa kembali.",
       "Data pelanggan hanya dipakai untuk layanan laundry dan pengingat order/member; tidak dibagikan ke pihak lain tanpa izin pelanggan.",
       "Pelanggan yang meminta datanya diubah atau dihapus dilayani dan dicatat tanggalnya, sambil menyelesaikan kuota/piutang yang masih berjalan secara jelas."
      ]
     }
    ]
   },
   {
    "id": "perawatan-mesin-utilitas-laundry",
    "category": "Dokumen perawatan",
    "title": "Checklist Perawatan Mesin & Utilitas Laundry",
    "purpose": "Menjaga mesin cuci, pengering, setrika uap, dan air tetap siap kerja; kerusakan kecil ketahuan sebelum menghentikan operasional. Dirujuk Bab Lokasi, Air & Listrik; Mesin, Modal & Biaya per Kilo; dan Perawatan Mesin & Pengendalian Biaya. Biaya utilitas per kilo diisi dari worksheet bab terakhir.",
    "useWhen": "Checklist harian ringan dan perawatan berkala mingguan/bulanan di {{nama_usaha}}.",
    "sections": [
     {
      "heading": "Harian",
      "items": [
       "Bersihkan filter serat pengering dan karet pintu mesin cuci dari sisa kotoran.",
       "Cek tandon dan aliran air; catat bila air keruh, kecil, atau mati, dan muatan yang terdampak.",
       "Lap meja sortir/setrika, kosongkan keranjang pakaian bermasalah, dan rapikan area terima.",
       "Catat kilo cucian hari ini ________ kg dan pemakaian listrik/air/gas bila meter bisa dibaca: __________________"
      ]
     },
     {
      "heading": "Berkala",
      "items": [
       "Mingguan: bersihkan dispenser deterjen, cek selang dan sambungan air dari rembes, cek kabel setrika, selang dan regulator gas.",
       "Bulanan: servis ringan mesin cuci/pengering, bersihkan filter air, cek tabung/boiler setrika uap sesuai petunjuk alat. Boiler bertekanan hanya ditangani teknisi yang paham.",
       "Tabung gas nonsubsidi disimpan tegak jauh dari sumber api; usaha laundry tidak memakai LPG 3 kg bersubsidi.",
       "Stok minimum bahan dicek: deterjen ________, parfum ________, plastik ________, label ________. Pesan ulang saat menyentuh stok minimum."
      ]
     },
     {
      "heading": "Kerusakan & biaya",
      "items": [
       "Setiap kerusakan dicatat: tanggal, alat, gejala, tindakan, biaya, dan teknisi yang menangani. Catatan dipakai memutuskan servis vs ganti mesin.",
       "Suku cadang kritis dan nomor teknisi langganan ditempel di area mesin: __________________",
       "Biaya utilitas bulan ini: listrik Rp____________ + air Rp____________ + gas Rp____________, dibagi kilo selesai ________ kg = Rp____________/kg. Bandingkan dengan bulan lalu dan anggaran HPP.",
       "Kenaikan biaya per kilo ditelusuri sebabnya satu per satu: muatan setengah kosong, dosis berlebih, kebocoran, tarif berubah, atau kilo selesai yang turun. Jangan langsung menaikkan harga sebelum sebabnya ketahuan.",
       "Perawatan yang tertunda karena order ramai dijadwalkan ulang tertulis minggu itu juga, bukan dihapus dari jadwal."
      ]
     }
    ]
   },
   {
    "id": "catatan-pakaian-bermasalah",
    "category": "Dokumen komplain",
    "title": "Catatan Pakaian Tertukar, Hilang & Rusak",
    "purpose": "Menangani masalah paling sensitif di laundry dengan catatan yang rapi dan penyelesaian yang jelas ke pelanggan. Dirujuk Bab Penerimaan & Penandaan, Packing Rak & Serah Terima, dan Target 90 Hari. Batas ganti rugi diisi dari worksheet Bab Paket Layanan & Harga.",
    "useWhen": "Diisi setiap ada pakaian tertukar, hilang, rusak, atau komplain hasil cucian di {{nama_usaha}}.",
    "sections": [
     {
      "heading": "Format catatan",
      "items": [
       "Tanggal order: ____________  Pelanggan: __________________  WA: __________________  Nomor nota: ____________",
       "Pakaian bermasalah: jenis, warna, merek/ciri: ______________________________________",
       "Masalah: tertukar / hilang / rusak / luntur / noda tidak hilang / terlambat: ____________",
       "Kondisi awal yang tercatat di meja terima: ______________________________________",
       "Hasil penelusuran: cek rak, keranjang sortir, mesin, dan order tanggal yang sama: ____________",
       "Penyelesaian: ditemukan & dikembalikan / cuci ulang gratis / ganti rugi Rp____________ / lainnya: ____________, disampaikan tertulis ke pelanggan tanggal ____________."
      ]
     },
     {
      "heading": "Penelusuran & batas tanggung jawab",
      "items": [
       "Penelusuran dilakukan hari komplain diterima; pelanggan dikabari hasilnya pada jam yang dijanjikan: ____________, walau belum ditemukan.",
       "Ketentuan ganti rugi yang berlaku di {{nama_usaha}} disampaikan tertulis ke pelanggan sesuai aturan Bab Paket Layanan & Harga: ____________",
       "Pakaian tertukar yang ditemukan di pelanggan lain ditukar kembali dengan izin dan permintaan maaf ke dua pihak; tidak menyalahkan pelanggan."
      ]
     },
     {
      "heading": "Pencegahan berikutnya",
      "items": [
       "Titik bocornya proses ditulis: terima / sortir / cuci / setrika / packing / rak / antar, dan shift/tahap yang mengerjakannya.",
       "Perbaikan SOP di titik itu diberlakukan mulai order berikutnya dan disampaikan ke semua petugas.",
       "Pelanggan yang masalahnya selesai dihubungi kembali; kepercayaan pelanggan rutin lebih mahal dari satu order.",
       "Rekap bulanan: komplain ________, tertukar/hilang ________, ganti rugi Rp____________. Dibaca pemilik bersama KPI mingguan.",
       "Pola komplain yang berulang tiga kali atau lebih dalam sebulan wajib jadi perbaikan SOP tertulis dan bahan pelatihan, bukan hanya penyelesaian per kasus.",
       "Ganti rugi dibayar dari pos yang jelas dan dicatat; tidak diambil diam-diam dari kas harian tanpa catatan."
      ]
     }
    ]
   },
   {
    "id": "script-wa-laundry",
    "category": "Script WhatsApp",
    "title": "Script WhatsApp Order, Selesai & Komplain Laundry",
    "purpose": "Contoh pesan untuk menerima order antar-jemput, memberi tahu cucian selesai, dan merespons komplain dengan tenang. Dirujuk Bab Pasar & Radius Layanan, Paket Layanan & Harga, dan Antar-Jemput & Pelanggan Berulang.",
    "useWhen": "Dipakai admin WA {{nama_usaha}} ({{wa}}) setiap hari operasional {{jam_operasional}}.",
    "sections": [
     {
      "heading": "Order & konfirmasi",
      "items": [
       "Halo Kak, terima kasih sudah menghubungi {{nama_usaha}}. Untuk antar-jemput, boleh kirim nama, alamat + patokan, perkiraan kilo, dan layanan reguler/ekspres? Kami jemput jam ____________, harga kiloan Rp____________/kg, selesai ________ hari.",
       "Konfirmasi timbang: Cucian Kakak sudah kami terima, berat ________ kg, total Rp____________, estimasi selesai ____________. Ada pakaian satuan/noda khusus yang perlu kami perhatikan?",
       "Bila ekspres penuh hari ini: Mohon maaf Kak, kuota ekspres hari ini sudah penuh supaya janji pelanggan lain tetap kami tepati. Kami bisa terima reguler selesai ____________, atau ekspres besok. Kakak pilih yang mana?"
      ]
     },
     {
      "heading": "Selesai & pengingat",
      "items": [
       "Selesai: Halo Kak, cucian atas nama ____________ sudah siap diambil/diantar. Total Rp____________, bisa bayar tunai/QRIS. Terima kasih sudah laundry di {{nama_usaha}}.",
       "Pengingat belum diambil: Halo Kak, cucian atas nama ____________ sudah siap sejak ____________ dan kami simpan sampai ____________. Boleh kami antar, atau Kakak ambil sendiri?",
       "Pengingat kuota member: Halo Kak, sisa kuota member Kakak ________ kg dan berlaku sampai ____________. Mau kami jadwalkan jemput minggu ini?"
      ]
     },
     {
      "heading": "Komplain & keterlambatan",
      "items": [
       "Mohon maaf atas ketidaknyamanannya Kak. Boleh sebutkan nama di nota dan pakaian yang bermasalah? Kami telusuri hari ini juga dan kabari hasilnya jam ____________.",
       "Untuk hasil cuci yang belum bersih, kami cuci ulang gratis sesuai garansi. Untuk pakaian tertukar/hilang, kami cek rak dan catatan proses dulu sebelum menyimpulkan.",
       "Keterlambatan: Mohon maaf Kak, cucian atas nama ____________ bergeser selesai menjadi ____________ karena ____________. Kami kabari lagi begitu siap, dan terima kasih atas pengertiannya.",
       "Penyelesaian kami sampaikan tertulis di chat ini supaya jelas untuk Kakak dan untuk catatan kami."
      ]
     }
    ]
   },
   {
    "id": "uraian-tugas-laundry",
    "category": "Dokumen SDM",
    "title": "Uraian Tugas & Pembagian Peran Laundry Kiloan",
    "purpose": "Pembagian tugas penerimaan, produksi, setrika-packing, dan antar-jemput supaya pakaian pelanggan tidak tertukar di perpindahan tangan. Dirujuk Bab Manajemen SDM; target kilo per shift diisi dari worksheet bab itu.",
    "useWhen": "Dipakai pemilik {{nama_usaha}} saat merekrut, melatih, dan menilai karyawan.",
    "sections": [
     {
      "heading": "Peran & tanggung jawab",
      "items": [
       "Pemilik / kasir utama: memegang kas dan nota, menentukan harga dan garansi, mengecek rekap harian, dan menangani komplain besar.",
       "Petugas penerimaan: menimbang di depan pelanggan, menghitung potong, memberi tag tiap pakaian, mencatat noda/kerusakan, dan menerbitkan nota dari aplikasi Laundry.",
       "Operator cuci–kering: sortir warna/bahan/noda, dosis deterjen per beban, antrean mesin mengikuti janji selesai, dan cek kualitas sebelum setrika.",
       "Operator setrika & packing: menyetrika, melipat, memberi parfum, packing berlabel nama–tanggal, dan menyusun rak siap ambil.",
       "Petugas antar-jemput: menjalankan rute terjadwal, mencatat kilo jemput/antar, dan menyerahkan cucian dengan cek jumlah potong dan pembayaran."
      ]
     },
     {
      "heading": "Batas kewenangan",
      "items": [
       "Petugas tidak mengubah harga, memberi diskon di luar program member, atau menjanjikan ganti rugi di atas batas ____ tanpa persetujuan pemilik/kasir utama.",
       "Pakaian hilang/rusak pada tahap dan shift siapa ditelusuri dari catatan proses untuk memperbaiki titik bocornya dan membagi tanggung jawab sesuai aturan tertulis, bukan hukuman sepihak.",
       "Akses aplikasi Laundry per petugas dibedakan bila memungkinkan; kata sandi diganti saat petugas berhenti atau berganti peran."
      ]
     },
     {
      "heading": "Kebutuhan karyawan",
      "items": [
       "Target kilo per shift: ________ kg. Tambah karyawan bila kilo konsisten melewati kapasitas shift dan ketepatan waktu turun, dengan anggaran upah yang masih masuk HPP per kilo.",
       "Satu orang boleh merangkap peran di volume kecil, asal urutan terima–sortir–cuci–setrika–packing–rak tidak dilompati dan catatan tetap lengkap.",
       "Uraian tugas ini dibaca bersama karyawan baru dan ditandatangani/dikonfirmasi sebagai kesepakatan kerja awal, lalu ditinjau bila volume atau peran berubah.",
       "Pemilik tetap memegang keputusan harga, garansi, dan ganti rugi besar; pendelegasian harian tidak menghapus kendali pemilik atas kas dan nota."
      ]
     }
    ]
   },
   {
    "id": "jadwal-upah-laundry",
    "category": "Dokumen SDM",
    "title": "Jadwal Kerja, Upah & Bonus Laundry Kiloan",
    "purpose": "Jadwal shift, dasar upah, dan bonus yang bisa dicek, dikaitkan ke hitungan biaya per kilo supaya upah tidak bocor dari margin. Dirujuk Bab Manajemen SDM; cara mencatat gaji (per kilo atau tetap bulanan) dipilih di worksheet bab itu dan tidak dihitung dua kali.",
    "useWhen": "Dipakai pemilik {{nama_usaha}} untuk semua karyawan; jam operasional {{jam_operasional}}.",
    "sections": [
     {
      "heading": "Jadwal shift",
      "items": [
       "Shift mengikuti jam operasional {{jam_operasional}}: shift pagi pukul ________–________, shift sore pukul ________–________, dengan serah terima kas dan cucian belum selesai di pergantian shift.",
       "Hari libur karyawan bergiliran supaya laundry tetap buka; jadwal libur ditulis sebulan di depan.",
       "Jam ramai antar-jemput tidak boleh mengosongkan meja penerimaan; atur siapa yang tetap di toko.",
       "Catat kehadiran per shift beserta kilo masuk dan kilo selesai shift itu."
      ]
     },
     {
      "heading": "Upah & kaitan ke HPP",
      "items": [
       "Dasar upah (pilih dan tulis per posisi): bulanan Rp________ / harian Rp________ / per kilo selesai Rp________ untuk operator produksi.",
       "Upah per kilo hanya untuk kilo yang selesai tepat waktu dan lolos cek kualitas, supaya kecepatan tidak mengorbankan hasil.",
       "Anggaran tenaga contoh blueprint Rp1.500/kg di dalam HPP; upah nyata tim dibandingkan dengan anggaran itu pada volume yang sama. Selisih besar dibahas sebagai keputusan harga/volume, bukan dibiarkan.",
       "Tunjangan antar-jemput: Rp________ per rute / per titik antar, di luar upah pokok. Pembayaran upah: tanggal ________ tiap bulan / mingguan hari ________, dijaga ketepatannya."
      ]
     },
     {
      "heading": "Bonus yang bisa dicek",
      "items": [
       "Bonus dari ukuran yang bisa dicek: kilo selesai per shift mencapai target, cucian tepat waktu, tidak ada pakaian tertukar/hilang, dan rekap kas–nota cocok.",
       "Besar bonus dan cara hitungnya ditulis sebelum periode berjalan: __________________",
       "Bonus dibayar bersama upah periode itu dan dicatat tanda terimanya; penilaian shift dibicarakan langsung dengan target perbaikan yang jelas.",
       "Karyawan yang sakit atau izin sesuai kesepakatan tidak kehilangan seluruh bonus hanya karena satu hari; cara hitung proporsionalnya ditulis sebelum periode berjalan.",
       "Perubahan dasar upah atau bonus diumumkan sebelum periode baru dimulai, tidak berlaku surut untuk pekerjaan yang sudah selesai."
      ]
     }
    ]
   },
   {
    "id": "pelatihan-penilaian-serah-terima-laundry",
    "category": "Dokumen SDM",
    "title": "Checklist Pelatihan, Penilaian & Serah Terima Laundry Kiloan",
    "purpose": "Karyawan baru dilatih dari SOP alur pakaian, dinilai dari ukuran yang bisa dicek, dan serah terima tertulis bila berhenti. Dirujuk Bab Manajemen SDM.",
    "useWhen": "Dipakai pemilik {{nama_usaha}} untuk karyawan baru, penilaian berkala, dan karyawan yang berhenti.",
    "sections": [
     {
      "heading": "Pelatihan karyawan baru",
      "items": [
       "SOP Terima, Timbang & Catat Pakaian, termasuk cara menjelaskan berat dan janji selesai ke pelanggan.",
       "SOP Sortir Warna, Bahan & Noda serta dosis deterjen/pelembut per beban mesin.",
       "SOP Cuci, Kering & Setrika dan cek kualitas sebelum packing.",
       "SOP Packing, Label & Rak Siap Ambil serta serah terima dan penanganan komplain di tempat.",
       "SOP Antar-Jemput Cucian, perawatan dasar mesin, dan pengisian Catatan Pakaian Tertukar, Hilang & Rusak.",
       "Karyawan baru didampingi ________ hari/shift dan baru bekerja sendiri sesudah lolos cek tiap tahap oleh pemilik/kasir utama."
      ]
     },
     {
      "heading": "Penilaian per shift/periode",
      "items": [
       "Kilo masuk dan kilo selesai per shift dibanding target posisi itu.",
       "Persentase cucian selesai tepat waktu dan jumlah komplain per minggu.",
       "Pakaian tertukar, hilang, atau rusak pada shift/tahap yang dikerjakannya.",
       "Selisih kas–nota, kebersihan area kerja, dan ketepatan jam masuk shift.",
       "Hasil penilaian dibicarakan langsung: yang sudah bagus, yang diperbaiki, target periode berikutnya, dan dukungan pelatihan yang diberikan.",
       "Penilaian memakai catatan shift, komplain, dan rekap kas, bukan kesan sesaat. Karyawan berhak menjelaskan sebab angka yang buruk sebelum target perbaikan ditetapkan.",
       "Karyawan yang konsisten bagus diberi jalan naik peran (misalnya kasir utama atau penanggung jawab shift) dengan uraian tugas dan upah yang diperbarui tertulis."
      ]
     },
     {
      "heading": "Serah terima bila berhenti",
      "items": [
       "Daftar cucian belum selesai, cucian siap ambil belum diambil, dan piutang pelanggan diserahkan tertulis per nama dan tanggal.",
       "Kas, nota berjalan, dan kunci toko dihitung/diserahkan bersama pemilik; akses aplikasi Laundry diganti kata sandinya.",
       "Seragam, tag, dan alat kerja yang pernah dipegang dikembalikan; kondisi mesin yang terakhir dipakai dicatat.",
       "Upah dan bonus terakhir dihitung sampai shift terakhir dan dicatat tanda terimanya."
      ]
     }
    ]
   }
  ],
  "headline": "Dokumen alur pakaian, dari terima sampai siap ambil",
  "intro": "Set dokumen Laundry Kiloan mengikuti perjalanan pakaian pelanggan: terima dan timbang, sortir warna dan noda, cuci-kering-setrika, packing dan rak siap ambil, antar-jemput, sampai catatan pakaian bermasalah. Kolomnya soal kilo, label, dan status cucian — bukan dokumen jasa umum. Set ini dilengkapi dokumen SDM laundry: uraian tugas penerimaan–produksi–setrika/packing–antar-jemput, jadwal shift dan upah/bonus per kilo, serta pelatihan–penilaian–serah terima karyawan.",
  "coreIntro": "Set dokumen Laundry Kiloan mengikuti perjalanan pakaian pelanggan: terima dan timbang, sortir warna dan noda, cuci-kering-setrika, packing dan rak siap ambil, antar-jemput, sampai catatan pakaian bermasalah. Kolomnya soal kilo, label, dan status cucian — bukan dokumen jasa umum.",
  "sdmIntro": "Set ini dilengkapi dokumen SDM laundry: uraian tugas penerimaan–produksi–setrika/packing–antar-jemput, jadwal shift dan upah/bonus per kilo, serta pelatihan–penilaian–serah terima karyawan."
 },
 "toko-kelontong": {
  "chapters": [
   {
    "title": "Pasar Sekitar & Kebutuhan Harian",
    "subtitle": "Warga sekitar, jam belanja, dan celah dari minimarket",
    "summary": "Toko kelontong menjual kedekatan: kebutuhan harian yang dicari warga tanpa mau jauh-jauh ke minimarket. Bab ini memetakan warga dan jam belanja di sekitar lokasi, barang yang paling sering dicari, serta celah layanan seperti antar sekitar, gas, dan galon.",
    "sections": [
     {
      "heading": "Yang kamu jual itu kedekatan, bukan sekadar barang",
      "paragraphs": [
       "Barang di tokomu sama dengan barang di minimarket. Yang beda: jarak, jam buka, kenal orangnya, bisa antar, dan bisa dicatat dulu untuk tetangga yang kamu kenal. Dua jaringan minimarket terbesar saja punya gabungan sekitar 43 ribu gerai di Indonesia (data 2024), jadi melawan mereka di harga dan kelengkapan rak biasanya kalah. Menangmu di kebutuhan mendadak warga sekitar."
      ],
      "bullets": [
       "Kebutuhan mendadak: gas habis malam hari, telur kurang saat masak, sabun habis pagi hari.",
       "Belanja kecil tapi sering: warga lebih suka jalan kaki 3 menit daripada naik motor untuk barang Rp20 ribu.",
       "Layanan yang minimarket tidak beri: antar ke rumah sekitar, titipan, dan catatan piutang terbatas untuk tetangga dikenal (aturannya di Bab 6)."
      ]
     },
     {
      "heading": "Petakan siapa yang tinggal dan lewat di sekitarmu",
      "bullets": [
       "Rumah tangga: kebutuhan dapur dan mandi harian, belanja pagi dan sore.",
       "Kos dan kontrakan: mie, telur, kopi sachet, sabun sachet, galon — belanja malam lebih sering.",
       "Usaha kecil sekitar (warung makan, laundry, bengkel): belanja bahan dalam jumlah lebih besar dan berulang.",
       "Jalur lewat: jalan ke sekolah, masjid, pasar, atau halte membuat orang mampir sekalian.",
       "Catat perkiraan jumlah rumah/kos dalam radius jalan kaki ±500 meter. Angka ini perkiraanmu sendiri untuk menakar ukuran toko, bukan janji jumlah pembeli."
      ]
     },
     {
      "heading": "Catat jam belanja dan barang yang dicari mendadak",
      "paragraphs": [
       "Selama beberapa hari, amati warung/toko yang sudah ada dan tanya warga langsung: barang apa yang paling sering dicari saat mendadak, dan jam berapa mereka belanja. Jawaban warga lebih berguna daripada menebak isi rak dari daftar barang umum."
      ],
      "bullets": [
       "Pagi: bahan sarapan dan bekal — telur, roti, susu, kopi.",
       "Siang–sore: bahan masak dan kebutuhan rumah yang habis.",
       "Malam: gas, galon, mie, jajanan, rokok, obat warung sederhana.",
       "Tulis 20 barang yang paling sering disebut warga. Daftar ini jadi calon barang andalan di Bab 2."
      ]
     },
     {
      "heading": "Daftar pesaing apa adanya, termasuk minimarket",
      "bullets": [
       "Untuk tiap pesaing catat: jarak dari lokasimu, jam buka, barang andalannya, dan keluhan warga tentang mereka (antre, jauh, tidak bisa antar, harga barang tertentu mahal).",
       "Cek harga 10 barang yang harganya dihafal warga (beras, minyak, gula, telur, mie, gas, galon) di pesaing terdekat. Harga ini patokan daerahmu.",
       "Jangan menyimpulkan lokasi bagus hanya karena ramai. Ramai lewat belum tentu berhenti belanja; yang menentukan adalah warga yang tinggal dan kebutuhan berulangnya."
      ],
      "note": "Tanda lanjut yang sehat: ada kebutuhan mendadak yang jelas dan belum terlayani dekat situ — misalnya tidak ada yang antar gas/galon malam hari. Kalau semua sudah terlayani rapat, pertimbangkan lokasi lain sebelum modal keluar."
     },
     {
      "heading": "Tentukan celah layananmu sejak awal",
      "bullets": [
       "Antar sekitar dengan minimal belanja tertentu (diatur di Bab 7).",
       "Gas dan galon sebagai penarik pembeli, walau sisa per tabung/galonnya tipis.",
       "Jam buka mengikuti jam belanja warga hasil pengamatanmu, bukan meniru jam minimarket.",
       "Order lewat WhatsApp untuk warga sekitar, memakai dokumen Script WhatsApp Promo, Antar Sekitar & Piutang yang dirujuk bab ini."
      ]
     }
    ],
    "documents": [
     "script-wa-kelontong"
    ],
    "checklist": [
     "Petakan rumah, kos, dan usaha kecil di sekitar lokasi toko",
     "Daftar pesaing warung dan minimarket beserta jam bukanya",
     "Tanya warga barang apa yang paling sering mereka cari mendadak",
     "Catat jam ramai belanja warga pagi, sore, dan malam",
     "Tulis celah layanan yang akan kamu ambil (antar, gas/galon, jam buka)"
    ]
   },
   {
    "title": "Susunan Barang & Rak",
    "subtitle": "Kategori cepat berputar, barang pancingan, dan layout toko",
    "summary": "Rak yang penuh belum tentu menghasilkan: yang penting barang cepat berputar mudah ditemukan dan barang lambat tidak mengunci modal. Bab ini menyusun kategori awal, barang pancingan yang menarik orang masuk, dan layout rak serta etalase untuk toko kecil.",
    "sections": [
     {
      "heading": "Mulai dari kategori, bukan dari daftar barang panjang",
      "paragraphs": [
       "Modal toko habis di stok. Kalau semua barang dibeli sedikit-sedikit, rak terlihat penuh tapi barang andalan cepat habis dan barang lambat menumpuk. Susun dulu kategorinya, lalu isi tiap kategori dengan barang andalan hasil survei Bab 1."
      ],
      "bullets": [
       "Sembako pokok: beras, minyak, gula, telur, tepung.",
       "Dapur cepat: mie instan, kecap, saus, bumbu sachet, kopi dan teh sachet.",
       "Minuman: air mineral, teh kemasan, minuman dingin di kulkas, susu.",
       "Jajanan: keripik, biskuit, permen, jajanan anak.",
       "Rumah tangga: sabun, sampo sachet, deterjen, pasta gigi, tisu.",
       "Penarik pembeli: gas, galon, dan rokok bila kamu menjualnya — omzetnya besar, sisa per barangnya tipis (Bab 3)."
      ]
     },
     {
      "heading": "Barang pancingan dan barang penyumbang sisa itu beda",
      "bullets": [
       "Barang pancingan (beras, minyak, gula, telur, gas): harganya dihafal warga dan menarik orang masuk. Sisanya tipis, jadi stoknya harus selalu ada tapi harganya jangan sampai terlihat mahal.",
       "Barang penyumbang sisa (minuman dingin, jajanan, bumbu sachet, sabun): sisanya lebih tebal dan biasanya ikut terbeli bersama barang pancingan.",
       "Tandai di daftar barangmu mana yang pancingan dan mana yang penyumbang sisa. Keputusan harga dan kulakan dua kelompok ini beda (Bab 3 dan Bab 4)."
      ]
     },
     {
      "heading": "Layout rak untuk toko kecil",
      "bullets": [
       "Barang harian di jalur yang mudah dijangkau dan terlihat dari pintu; barang berat (beras, minyak jeriken, galon) di bawah atau dekat pintu supaya tidak menghalangi jalan.",
       "Kelompokkan per kebutuhan, bukan per merek: semua sabun berdekatan, semua bumbu berdekatan. Pembeli menemukan barang tanpa bertanya.",
       "Etalase/kasir untuk barang kecil bernilai dan rokok; kulkas minuman dekat kasir supaya minuman dingin terlihat saat membayar.",
       "Sisakan ruang gerak dan ruang barang masuk. Toko yang sesak membuat stok lama tertimbun dan kedaluwarsa tidak ketahuan."
      ]
     },
     {
      "heading": "Label harga dan wajah rak",
      "paragraphs": [
       "Harga yang terbaca membuat pembeli berani mengambil barang dan petugas tidak salah menyebut harga. Aturan lengkapnya ada di dokumen Standar Display, Label Harga & FIFO Rak yang dirujuk bab ini."
      ],
      "bullets": [
       "Setiap barang punya label harga yang sama dengan harga di kasir/aplikasi Retail. Label lama dicabut hari itu juga saat harga berubah.",
       "Wajah kemasan menghadap depan; kemasan rusak tidak dipajang sebagai barang utama.",
       "Rak kosong sebagian lebih jujur daripada rak penuh barang lambat. Kekosongan barang andalan yang tercatat adalah data untuk kulakan berikutnya."
      ]
     },
     {
      "heading": "Jangan penuhi rak di hari pertama",
      "bullets": [
       "Isi awal cukup untuk barang andalan tiap kategori. Kategori baru ditambah dari data penjualan (Bab 8 dan Bab 9), bukan karena supplier menawarkan.",
       "Barang titipan tetangga boleh diterima bila aturannya jelas: harga, bagi hasil, dan siapa menanggung barang rusak/kedaluwarsa — tulis sebelum barang masuk rak.",
       "Catat barang yang ditanyakan pembeli tapi belum kamu jual. Itu daftar calon kategori berikutnya yang berbasis permintaan nyata."
      ]
     }
    ],
    "documents": [
     "standar-display-label-harga"
    ],
    "checklist": [
     "Tentukan kategori awal dan barang andalan tiap kategori",
     "Susun layout rak: barang harian di jalur yang mudah dijangkau",
     "Tandai barang pancingan dan barang margin tinggi",
     "Pasang label harga semua barang andalan, sama dengan harga kasir",
     "Catat barang yang ditanyakan pembeli tapi belum dijual"
    ]
   },
   {
    "title": "Modal Stok & Harga Jual",
    "subtitle": "Belanja stok bertahap dan margin berbeda per kategori",
    "summary": "Modal toko kelontong habis di stok, jadi belanja awal harus bertahap mengikuti perputaran, bukan memenuhi rak. Bab ini membagi modal per kategori, menetapkan margin berbeda untuk sembako dan barang lain, serta harga yang tetap bersaing tanpa perang harga.",
    "sections": [
     {
      "heading": "Contoh membagi modal Rp20 juta",
      "paragraphs": [
       "Kartu blueprint ini menyebut modal Rp10–30 juta. Contoh di bawah memakai modal preset Kalkulator Untung Rp20 juta sebagai alokasi anggaran — ini bukan daftar harga pasar. Cek harga rak, kulkas, dan stok di daerahmu, lalu sesuaikan:"
      ],
      "bullets": [
       "Stok awal barang andalan — contoh Rp12 juta. Ini porsi terbesar, dan dibelanja bertahap (lihat section berikutnya).",
       "Rak gondola/etalase — contoh Rp2,5 juta. Bekas yang kokoh boleh dipertimbangkan.",
       "Kulkas minuman — contoh Rp2 juta. Minuman dingin penyumbang sisa, tapi kulkas juga makan listrik tiap hari.",
       "Timbangan, kasir/printer struk sederhana — contoh Rp1 juta.",
       "Deposit tabung gas dan galon — contoh Rp500 ribu, bila kamu menjualnya.",
       "Papan nama, perizinan awal, dan perlengkapan kecil — contoh Rp500 ribu.",
       "Cadangan kas untuk kulakan kedua dan biaya tak terduga — contoh Rp1,5 juta. Cadangan ini yang menyelamatkanmu saat penjualan minggu pertama belum menutup kulakan berikutnya."
      ],
      "note": "Di ujung bawah rentang modal (mendekati Rp10 juta), stok awal dan rak harus lebih ramping dan kulkas bisa menyusul. Di ujung atas (mendekati Rp30 juta), tambahan modal lebih sehat masuk ke stok barang andalan dan cadangan kas, bukan ke barang lambat supaya rak terlihat penuh."
     },
     {
      "heading": "Belanja stok bertahap mengikuti perputaran",
      "bullets": [
       "Tahap pertama: barang andalan tiap kategori dalam jumlah yang kira-kira habis 1–2 minggu. Kamu belum tahu barang mana yang benar-benar berputar di lokasimu.",
       "Tahap kedua sesudah 2–4 minggu penjualan tercatat: tambah jumlah barang yang terbukti laris, kurangi atau berhenti kulakan barang yang lambat.",
       "Jangan mengunci modal di barang lambat demi diskon grosir. Diskon besar untuk barang yang habisnya berbulan-bulan tetap mengunci uangmu dan menambah risiko kedaluwarsa.",
       "Pisahkan uang toko dan uang pribadi sejak hari pertama. Tanpa itu, kamu tidak tahu toko untung atau modalnya yang terpakai."
      ]
     },
     {
      "heading": "Margin beda per kategori (contoh campuran)",
      "paragraphs": [
       "Margin = sisa kotor dibagi harga jual. Contoh: barang kulakan Rp17.000 dijual Rp20.000, sisa Rp3.000, marginnya 15%. Di toko kelontong margin tiap kategori beda jauh. Contoh campuran di bawah rata-rata tertimbangnya 12,5% — sama dengan preset kalkulator dan di dalam rentang kartu 10–25%. Ini contoh hitungan untuk belajar cara membaca, bukan data pasar dan bukan janji margin tokomu:"
      ],
      "bullets": [
       "Sembako pokok — contoh 35% dari omzet, margin contoh 7%. Tipis karena harganya dihafal warga.",
       "Mie dan bumbu — contoh 15% omzet, margin 12%.",
       "Minuman — contoh 15% omzet, margin 20%. Minuman dingin biasanya lebih tebal.",
       "Jajanan — contoh 12% omzet, margin 22%.",
       "Rumah tangga (sabun, deterjen, sampo sachet) — contoh 13% omzet, margin 15%.",
       "Rokok, gas, galon — contoh 10% omzet, margin 6,6%. Omzetnya membantu, sisanya tipis dan harga gas terikat aturan harga eceran tertinggi di daerahmu.",
       "Rata-rata tertimbang contoh: (35%×7%) + (15%×12%) + (15%×20%) + (12%×22%) + (13%×15%) + (10%×6,6%) = 12,5%. Angka 25% di kartu adalah ujung atas kategori tertentu seperti jajanan/minuman, bukan rata-rata seluruh toko."
      ]
     },
     {
      "heading": "Menetapkan harga tanpa perang harga",
      "bullets": [
       "Harga barang pancingan jaga tetap wajar dibanding pesaing terdekat hasil survei Bab 1. Selisih kecil masih diterima warga karena dekat dan bisa antar; selisih besar membuat mereka pindah.",
       "Harga barang penyumbang sisa boleh lebih leluasa, selama labelnya jelas dan tidak terasa menipu dibanding warung sebelah.",
       "Setiap harga kulakan berubah, tinjau harga rak barang itu hari itu juga. Margin tipis berarti kenaikan kulakan kecil yang tidak diteruskan bisa menghapus sisa kategori itu.",
       "Promo/bundel pakai barang lambat yang masih jauh dari kedaluwarsa, bukan memotong harga barang pancingan yang memang sudah tipis."
      ]
     },
     {
      "heading": "Dua label titik impas, jangan dicampur",
      "paragraphs": [
       "Contoh preset: satu transaksi rata-rata Rp20.000, kulakan dan biaya per transaksi Rp17.500, sisa kotor Rp2.500. Biaya tetap contoh Rp2 juta/bulan (sewa, listrik, upah penjaga bila ada, transport kulakan, pulsa/data). Dengan 30 hari jualan:"
      ],
      "bullets": [
       "Titik impas biaya tetap saja: Rp2 juta ÷ 30 ÷ Rp2.500 = ±27 transaksi/hari = ±Rp540 ribu omzet/hari. Di angka ini biaya toko tertutup, tapi pemilik belum dapat penghasilan.",
       "Titik impas + penghasilan pemilik contoh Rp3 juta/bulan: (Rp2 juta + Rp3 juta) ÷ 30 ÷ Rp2.500 = ±67 transaksi/hari = ±Rp1,34 juta omzet/hari.",
       "Angka kartu ±Rp800 ribu omzet/hari (= 40 transaksi contoh) berada di antara keduanya: sisa kotornya ±Rp3 juta/bulan, dikurangi biaya tetap contoh menyisakan ±Rp1 juta/bulan sebelum penghasilan pemilik, susut/kedaluwarsa, piutang macet, dan pajak.",
       "Target preset kalkulator 60 transaksi/hari = Rp1,2 juta omzet/hari, laba sebelum penghasilan pemilik ±Rp2,5 juta/bulan. Kalkulator membagi modal contoh Rp20 juta dengan laba itu menjadi ±8 bulan; kartu menyebut balik modal 10–18 bulan karena penjualan naik bertahap dan penghasilan pemilik ikut diambil — skenarionya di Bab 9."
      ],
      "note": "Semua angka di atas contoh. Ganti dengan sewa, upah, dan harga kulakan daerahmu di Kalkulator Untung dan worksheet bab ini. Hasilnya berubah mengikuti angkamu; tidak ada angka di bab ini yang menjanjikan omzet atau balik modal."
     }
    ],
    "documents": [
     "kartu-stok-opname-kelontong",
     "rekap-kas-selisih-toko"
    ],
    "checklist": [
     "Bagi modal stok awal per kategori barang",
     "Tetapkan margin target per kategori dan harga barang andalan",
     "Hitung omzet harian minimum untuk menutup biaya toko",
     "Hitung dua titik impas: biaya tetap saja dan + penghasilan pemilik",
     "Pisahkan uang toko dan uang pribadi sejak hari pertama"
    ]
   },
   {
    "title": "Supplier, Tempo & Kulakan",
    "subtitle": "Grosir, distributor, jadwal kulakan, dan cek harga berkala",
    "summary": "Selisih harga kulakan menentukan untung toko yang marginnya tipis. Bab ini membandingkan grosir dan distributor, mengatur jadwal kulakan supaya ongkos transport tidak memakan selisih, memanfaatkan tempo pembayaran dengan hati-hati, dan mengecek harga secara berkala.",
    "sections": [
     {
      "heading": "Bandingkan harga barang andalan di 2–3 tempat kulakan",
      "paragraphs": [
       "Margin toko ini tipis, jadi selisih harga kulakan yang terlihat kecil per barang menjadi besar setelah dikalikan ratusan barang. Bandingkan barang andalan yang sama persis — merek, ukuran, isi per karton — di grosir pasar, distributor, dan agen. Catat juga ongkos transport dan minimal belanjanya, karena harga murah yang ongkos ambilnya mahal bisa jadi lebih mahal."
      ],
      "bullets": [
       "Catat per barang: harga per satuan terkecil, harga per karton, minimal order, ongkos antar/ambil, dan syarat retur barang rusak/kedaluwarsa.",
       "Supplier termurah untuk satu kategori belum tentu termurah untuk kategori lain. Wajar punya 2–4 supplier tetap per kelompok barang.",
       "Harga kulakan berubah. Cek ulang harga barang andalan berkala, misalnya tiap bulan, dan catat tanggal ceknya."
      ]
     },
     {
      "heading": "Jadwal kulakan mengikuti stok minimum, bukan perasaan",
      "bullets": [
       "Buat daftar belanja tetap per supplier dari barang andalan, lalu sesuaikan jumlahnya dari sisa stok dan penjualan minggu lalu (Bab 5 dan Bab 8).",
       "Kulakan terlalu sering memakan ongkos dan waktu; kulakan terlalu jarang membuat rak andalan kosong di jam ramai. Jadwal tetap, misalnya 2 kali seminggu per supplier utama, lebih mudah dijaga — sesuaikan dengan jarak dan kecepatan habis barangmu.",
       "Barang yang habisnya cepat dan marginnya tipis (telur, gas, galon) jadwalnya bisa beda dari barang kartonan yang tahan lama."
      ]
     },
     {
      "heading": "Tempo dari supplier: bantuan yang harus dibatasi",
      "bullets": [
       "Tempo membantu modal berputar, tapi utang supplier yang menumpuk membuatmu kulakan barang yang belum tentu laku demi mengejar jatuh tempo.",
       "Tetapkan batas utang supplier yang aman untuk tokomu dan tulis jatuh temponya per nota. Batas ini keputusanmu berdasarkan kas toko, bukan tawaran supplier.",
       "Bayar tempo tepat waktu untuk menjaga kepercayaan; supplier yang percaya memberi harga dan prioritas stok yang lebih baik saat barang langka.",
       "Jangan memakai tempo untuk barang lambat atau barang baru yang belum terbukti laku."
      ]
     },
     {
      "heading": "Retur dan barang bermasalah disepakati di depan",
      "paragraphs": [
       "Sebelum kulakan pertama, tanyakan aturan retur tiap supplier: barang rusak, bocor, salah kirim, dan mendekati kedaluwarsa bisa ditukar atau tidak, batas waktunya berapa lama, dan buktinya apa. Kesepakatan ini yang dipakai dokumen Formulir Retur Supplier & Barang Rusak/Kedaluwarsa yang dirujuk bab ini."
      ],
      "bullets": [
       "Supplier yang tidak menerima retur kedaluwarsa berarti risiko barang lambat sepenuhnya di kamu — kulakan barangnya lebih sedikit.",
       "Simpan nota kulakan per supplier. Tanpa nota, retur dan cek selisih harga sulit ditagihkan.",
       "Barang titipan dan barang promo supplier tetap dicatat masuk stok seperti barang kulakan biasa."
      ]
     }
    ],
    "documents": [
     "sop-terima-barang-supplier",
     "formulir-retur-supplier"
    ],
    "checklist": [
     "Bandingkan harga barang andalan di 2–3 grosir/distributor",
     "Buat jadwal kulakan dan daftar belanja tetap per supplier",
     "Catat syarat tempo dan batas utang supplier yang aman",
     "Tulis aturan retur barang rusak/kedaluwarsa tiap supplier"
    ]
   },
   {
    "title": "Penerimaan & Stok Minimum",
    "subtitle": "Cek nota, FIFO barang kedaluwarsa, dan stok pengaman",
    "summary": "Kebocoran toko sering mulai dari barang masuk yang tidak dicek dan stok kedaluwarsa yang menumpuk di belakang rak. Bab ini menyusun cara menerima barang dari supplier, rotasi first-in-first-out, dan stok minimum barang andalan supaya rak tidak kosong di jam ramai.",
    "sections": [
     {
      "heading": "Barang datang dicek sebelum dibayar dan masuk rak",
      "paragraphs": [
       "Urutan lengkapnya ada di dokumen SOP Terima Barang dari Supplier yang dirujuk bab ini. Intinya: cocokkan nota dengan barang fisik — nama, varian/ukuran, jumlah, harga satuan — sebelum tanda tangan terima."
      ],
      "bullets": [
       "Periksa kemasan rusak, bocor, penyok berat, dan tanggal kedaluwarsa. Barang bermasalah dipisahkan dan dicatat, bukan diterima diam-diam.",
       "Timbang ulang barang curah (beras, gula) dan hitung telur per krat sesuai satuan belinya.",
       "Catat harga beli terbaru per barang. Bila harga beli berubah, harga rak ditinjau hari itu juga (Bab 3).",
       "Jangan menerima barang kedaluwarsa dekat dalam jumlah besar hanya karena murah, kecuali kamu yakin habis sebelum tanggalnya dan aturan retur supplier jelas."
      ]
     },
     {
      "heading": "FIFO: yang masuk dulu, dijual dulu",
      "paragraphs": [
       "FIFO artinya stok lama di depan, stok baru di belakang. Tanpa urutan ini, stok baru menimbun stok lama sampai kedaluwarsa. Aturan raknya ada di dokumen Standar Display, Label Harga & FIFO Rak."
      ],
      "bullets": [
       "Barang baru masuk gudang/rak belakang; stok lama tetap di depan untuk dijual lebih dulu.",
       "Barang mendekati kedaluwarsa diberi tanda terlihat dan diprioritaskan dijual, misalnya dipindah ke area depan atau dibundel selama masih layak dan tanggalnya jelas.",
       "Pemeriksaan kedaluwarsa dilakukan mingguan per kelompok rak, dicatat tanggal pemeriksanya. Roti, susu, dan makanan ringan dicek lebih sering karena masa simpannya pendek."
      ]
     },
     {
      "heading": "Barang kedaluwarsa ditarik, tidak dijual",
      "paragraphs": [
       "Tanggal \"baik digunakan sebelum\" adalah batas akhir mutu yang dijamin produsen bila disimpan sesuai petunjuk. BPOM menegaskan produk yang melewati tanggal kedaluwarsa tidak lagi terjamin mutu dan keamanannya dan tidak boleh dikonsumsi maupun diperjualbelikan, walau terlihat masih baik."
      ],
      "bullets": [
       "Barang lewat tanggal ditarik dari rak hari itu juga, dipisahkan di tempat khusus bertanda, tidak dicampur stok jual.",
       "Catat di Formulir Retur Supplier & Barang Rusak/Kedaluwarsa: barang, jumlah, harga beli, supplier, dan tanggal beli/no. nota.",
       "Yang bisa diretur sesuai kesepakatan Bab 4 diserahkan dengan bukti foto label; yang tidak bisa diretur dibuang aman dan dicatat sebagai kerugian (waste) supaya terlihat di laporan Bab 8.",
       "Jangan menjual barang kedaluwarsa dengan diskon atau memberikannya sebagai bonus. Kerugian satu karton lebih kecil daripada kehilangan kepercayaan tetangga dan risiko kesehatan pembeli."
      ]
     },
     {
      "heading": "Stok minimum barang andalan",
      "bullets": [
       "Stok minimum = jumlah sisa yang memicu kulakan lagi. Contoh cara menentukannya: penjualan rata-rata per hari × hari sampai kulakan berikutnya, ditambah cadangan 1 hari. Barang laku 10/hari dan kulakan tiap 3 hari berarti stok minimum contoh ±40.",
       "Tetapkan stok minimum hanya untuk 20–30 barang terlaris dulu, di aplikasi Retail dan dokumen Kartu Stok & Stok Opname Barang Cepat Laku yang dirujuk bab ini. Barang lambat cukup dicek saat opname.",
       "Stok minimum terlalu tinggi mengunci modal dan menambah kedaluwarsa; terlalu rendah membuat rak kosong. Sesuaikan dari data penjualan 2–4 minggu, bukan dari tebakan awal."
      ]
     },
     {
      "heading": "Stok mati dikenali dari catatan, bukan dari ingatan",
      "paragraphs": [
       "Stok mati adalah barang yang berhenti bergerak dan mengunci modal di rak. Tentukan definisi untuk tokomu sendiri dan pakai konsisten — contoh awal: barang cepat laku yang tidak terjual 30 hari, dan barang lambat yang tidak terjual 60 hari, ditandai untuk dievaluasi. Ini aturan internal contoh, bukan standar resmi; sesuaikan dengan masa simpan dan pola belanja wargamu."
      ],
      "bullets": [
       "Tindakan berurutan: pindah posisi rak dan pastikan label harga terbaca → bundel dengan barang laris → promo selama masih layak → berhenti kulakan dan habiskan sisa.",
       "Catat nilai stok mati (jumlah × harga beli) tiap opname. Nilainya yang dibandingkan dengan total nilai stok, bukan jumlah barangnya.",
       "Contoh batas evaluasi awal: nilai stok mati di atas 5% nilai total stok memicu berhenti menambah kategori baru sampai stok mati turun. Batas ini keputusan internal contoh untuk kamu uji, bukan patokan industri."
      ]
     }
    ],
    "documents": [
     "sop-terima-barang-supplier",
     "standar-display-label-harga",
     "kartu-stok-opname-kelontong",
     "formulir-retur-supplier"
    ],
    "checklist": [
     "Buat langkah cek barang masuk terhadap nota supplier",
     "Susun rotasi FIFO dan jadwal cek tanggal kedaluwarsa",
     "Tetapkan stok minimum barang andalan di aplikasi Retail",
     "Siapkan tempat khusus barang kedaluwarsa yang ditarik dari rak",
     "Tulis definisi stok mati dan batas nilainya untuk tokomu"
    ]
   },
   {
    "title": "Kasir, Piutang & Kebocoran",
    "subtitle": "Pencatatan kas, utang tetangga, retur, dan selisih stok",
    "summary": "Toko kelontong bocor lewat piutang yang tidak tercatat, kembalian yang keliru, dan stok yang hilang tanpa ketahuan. Bab ini mengatur kasir dan rekap kas di aplikasi Retail, batas dan catatan piutang tetangga, penanganan retur, serta stok opname berkala.",
    "sections": [
     {
      "heading": "Semua penjualan lewat kasir, termasuk yang dicatat dulu",
      "bullets": [
       "Aktifkan aplikasi Retail dan isi stok serta harga awal barang andalan sebelum buka. Harga di aplikasi, label rak, dan yang disebut petugas harus sama.",
       "Penjualan tunai, QRIS/transfer, dan piutang semuanya dicatat sebagai penjualan. Bedanya hanya cara bayarnya. Penjualan yang tidak dicatat membuat stok dan kas sama-sama tidak bisa ditelusuri.",
       "Kembalian dihitung di depan pembeli dan disebutkan jumlahnya. Kebiasaan kecil ini mencegah sebagian besar selisih kas dan salah paham.",
       "Uang pribadi dan uang toko tidak dicampur di laci yang sama (Bab 3). Pengambilan uang oleh pemilik dicatat sebagai pengambilan, bukan dibiarkan sebagai selisih."
      ]
     },
     {
      "heading": "Piutang tetangga: boleh, dengan batas tertulis",
      "paragraphs": [
       "Piutang (bon) adalah keunggulan kedekatan toko kelontong sekaligus kebocoran terbesarnya. Barang sudah keluar, uang belum masuk, dan modal kulakan berikutnya ikut tertahan. Aturan lengkapnya ada di dokumen Buku Piutang Pelanggan Toko yang dirujuk bab ini."
      ],
      "bullets": [
       "Batas per pelanggan ditulis sebelum piutang pertama. Contoh awal yang dipakai banyak panduan warung: pelanggan baru mulai kecil, misalnya Rp100–200 ribu, dan tidak ambil baru sebelum catatan lama lunas. Sesuaikan dengan modal dan kepercayaanmu.",
       "Batas total piutang juga ditetapkan. Contoh keputusan internal: total piutang berjalan tidak melebihi 10% modal stokmu — modal stok contoh Rp12 juta berarti total piutang contoh maksimal Rp1,2 juta. Lewat batas itu, piutang baru berhenti sampai ada yang lunas.",
       "Jatuh tempo disepakati saat barang diambil dan ditulis, misalnya tanggal gajian pelanggan. Kata \"nanti\" tanpa tanggal adalah sumber salah paham.",
       "Satu catatan per pelanggan: tanggal, barang, nilai, pembayaran sebagian, sisa. Pembayaran sebagian dicatat di depan pelanggan dan sisa barunya disebutkan jelas.",
       "Pengingat lewat WhatsApp yang sopan sebelum jatuh tempo, memakai dokumen Script WhatsApp Promo, Antar Sekitar & Piutang. Menagih dengan catatan rapi terasa wajar; menagih dari ingatan terasa menuduh."
      ],
      "note": "Hitungan yang perlu diingat: dengan margin contoh 12,5%, satu piutang Rp100 ribu yang tidak kembali menghapus sisa kotor dari penjualan Rp800 ribu (Rp100 ribu ÷ 12,5%). Piutang bukan masalah selama hampir semuanya kembali tepat waktu."
     },
     {
      "heading": "Retur dari pembeli",
      "bullets": [
       "Barang rusak/kedaluwarsa yang terbukti dari tokomu diganti atau uangnya kembali, lalu barangnya masuk catatan retur supplier/waste (Bab 5), bukan kembali ke rak.",
       "Salah beli karena berubah pikiran: putuskan aturanmu sendiri dan sampaikan sopan, misalnya tukar barang sejenis selama kemasan utuh. Aturan yang konsisten lebih adil daripada keputusan per orang.",
       "Setiap retur dicatat di kasir supaya stok dan kas tetap cocok."
      ]
     },
     {
      "heading": "Rekap kas tiap tutup dan selisih yang ditelusuri",
      "paragraphs": [
       "Dokumen Rekap Kas & Selisih Harian Toko dan SOP Buka & Tutup Toko Kelontong yang dirujuk bab ini adalah alatnya. Kas awal, penjualan tunai, QRIS/transfer, piutang baru, pembayaran piutang, pengeluaran, dan kas akhir fisik dicatat tiap tutup."
      ],
      "bullets": [
       "Selisih dicatat apa adanya, bukan ditutup dari uang pribadi diam-diam. Selisih yang ditutup tidak pernah ketahuan penyebabnya.",
       "Telusuri dari transaksi besar, kembalian, dan piutang yang lupa dicatat. Selisih berulang pada jam/petugas yang sama dibahas terbuka dengan catatan, bukan tuduhan.",
       "Tetapkan batas selisih yang wajib dilaporkan ke pemilik hari itu juga, dan tulis angkanya di dokumen rekap kas."
      ]
     },
     {
      "heading": "Stok opname berkala menutup kebocoran stok",
      "bullets": [
       "Opname barang andalan berkala per kelompok rak pada jam sepi, memakai dokumen Kartu Stok & Stok Opname Barang Cepat Laku. Dua orang bila memungkinkan: satu menghitung, satu mencatat.",
       "Selisih stok dicari penyebabnya: salah catat, barang rusak, kedaluwarsa, atau hilang. Penyebabnya dicatat, bukan hanya angkanya disesuaikan.",
       "Hasil opname jadi dasar daftar kulakan berikutnya, bukan belanja dari ingatan."
      ]
     }
    ],
    "documents": [
     "sop-buka-tutup-toko",
     "buku-piutang-pelanggan",
     "rekap-kas-selisih-toko",
     "script-wa-kelontong",
     "kartu-stok-opname-kelontong"
    ],
    "checklist": [
     "Aktifkan aplikasi Retail dan isi stok serta harga awal",
     "Tetapkan batas piutang per pelanggan dan cara mencatatnya",
     "Buat jadwal stok opname barang andalan",
     "Biasakan rekap kas tiap tutup toko",
     "Tetapkan batas total piutang berjalan untuk tokomu"
    ]
   },
   {
    "title": "Layanan Antar & Pelanggan Tetangga",
    "subtitle": "Order WhatsApp, titipan, jam buka, gas dan galon",
    "summary": "Kedekatan adalah keunggulan toko kelontong atas minimarket: antar ke rumah sekitar, menerima titipan, dan buka di jam warga butuh. Bab ini mengatur layanan antar dan order WhatsApp tanpa mengganggu kasir, serta peran gas dan galon sebagai penarik pelanggan.",
    "sections": [
     {
      "heading": "Antar sekitar dengan radius dan minimal belanja yang jelas",
      "bullets": [
       "Tentukan radius antar (misalnya lingkungan terdekat yang bisa ditempuh jalan kaki/motor sebentar) dan minimal belanja untuk antar gratis. Di bawah minimal itu, pembeli ambil sendiri atau membayar ongkos antar yang disebutkan di depan.",
       "Catat biaya antar yang sebenarnya: bensin, waktu petugas meninggalkan kasir, dan risiko toko kosong saat antar. Layanan antar yang tidak dihitung biayanya bisa memakan sisa kotor transaksi kecil.",
       "Jam antar dibatasi pada jam yang tidak mengganggu kasir, atau ada petugas khusus saat jam ramai. Toko kosong karena semua antar adalah kebocoran yang tidak tercatat.",
       "Pembayaran saat barang tiba (tunai/QRIS) atau transfer sebelum berangkat untuk pelanggan baru. Piutang antar mengikuti aturan piutang Bab 6, tidak ada pengecualian karena diantar."
      ]
     },
     {
      "heading": "Format order WhatsApp yang tidak bolak-balik",
      "paragraphs": [
       "Dokumen Script WhatsApp Promo, Antar Sekitar & Piutang yang dirujuk bab ini berisi contoh pesannya. Format order yang rapi membuat pesanan tidak salah barang dan totalnya jelas sebelum berangkat:"
      ],
      "bullets": [
       "Pembeli menulis: nama, alamat/patokan, daftar barang dan jumlah, cara bayar.",
       "Toko membalas: ketersediaan barang, total belanja, ongkos antar bila ada, perkiraan jam tiba. Barang kosong ditawarkan penggantinya, tidak diganti diam-diam.",
       "Status WA dipakai untuk info jam buka, barang yang baru ready, dan promo minggu ini — secukupnya, jangan sampai warga mematikan notifikasi tokomu."
      ]
     },
     {
      "heading": "Gas dan galon sebagai penarik, bukan penyumbang utama",
      "bullets": [
       "Gas LPG 3 kg harganya terikat harga eceran tertinggi yang ditetapkan per daerah dan bisa beda antar kota/kabupaten. Cek aturan dan harga resmi di daerahmu, dan jangan memakai angka daerah lain. Bila tokomu bukan pangkalan resmi, pahami batas peran pengecer di daerahmu sebelum menjadikannya andalan.",
       "Galon isi ulang dan air mineral: sisa per galon biasanya lebih terasa daripada gas, tapi tabung/galannya memakan tempat dan deposit. Catat galon kosong yang dipinjam pelanggan seperti piutang barang.",
       "Peran gas/galon adalah membuat warga datang dan sekalian belanja barang penyumbang sisa. Nilai layanannya dari belanja ikutannya, bukan hanya sisa per tabung/galon.",
       "Stok gas/galon kosong di jam warga butuh menghapus alasan mereka datang. Jadwal pasoknya dijaga seperti barang andalan lain (Bab 5)."
      ]
     },
     {
      "heading": "Jam buka dan titipan tetangga",
      "paragraphs": [
       "Jam buka diputuskan dari jam belanja warga hasil pengamatan Bab 1 dan dicatat di dokumen SOP Buka & Tutup Toko Kelontong yang dirujuk bab ini. Buka lebih pagi atau tutup lebih malam hanya berguna bila ada pembeli di jam itu dan petugasnya sanggup menjaga kas-stok dengan rapi."
      ],
      "bullets": [
       "Perubahan jam buka diumumkan di pintu dan status WA sebelum berlaku.",
       "Titipan barang tetangga diterima dengan aturan tertulis Bab 2: harga, bagi hasil, masa titip, dan siapa menanggung rusak/kedaluwarsa.",
       "Pelanggan tetap dikenali kebutuhannya: barang yang selalu ia beli dijaga stoknya. Kedekatan yang tercatat rapi adalah keunggulan yang tidak bisa ditiru minimarket."
      ]
     }
    ],
    "documents": [
     "script-wa-kelontong",
     "sop-buka-tutup-toko"
    ],
    "checklist": [
     "Tentukan radius dan minimal belanja layanan antar",
     "Siapkan format order WhatsApp untuk warga sekitar",
     "Putuskan jam buka berdasarkan jam belanja warga",
     "Catat biaya antar sebenarnya dan siapa petugas antarnya"
    ]
   },
   {
    "title": "Laporan Perputaran, KPI & SDM",
    "subtitle": "Barang laris, stok mati, kas mingguan, dan mengelola penjaga toko",
    "summary": "Data penjualan menunjukkan barang mana yang benar-benar berputar dan mana yang hanya memenuhi rak. Bab ini membaca laporan aplikasi Retail tiap minggu — barang terlaris, stok mati, margin per kategori, dan piutang berjalan — lalu mengubahnya jadi keputusan kulakan berikutnya. Di bab yang sama dibahas manajemen SDM toko: kapan memakai penjaga toko/kasir shift, pembagian tugas dan batas piutang yang boleh ia berikan, upah dan bonus ketepatan kas-stok, pelatihan kasir dan FIFO, sampai serah terima kas, piutang, dan stok bila penjaga berhenti. Alat kerjanya dokumen Rekap Kas & Selisih Harian Toko dan tiga dokumen SDM yang dirujuk bab ini.",
    "sections": [
     {
      "heading": "Review mingguan: 20 terlaris dan 20 paling lambat",
      "bullets": [
       "Dari laporan aplikasi Retail, daftar 20 barang terlaris dan 20 stok paling lambat tiap minggu. Yang terlaris dijaga stok minimumnya (Bab 5); yang lambat masuk daftar evaluasi stok mati.",
       "Hitung margin per kategori dari penjualan nyata minggu itu dan bandingkan dengan contoh campuran Bab 3. Kategori yang marginnya turun biasanya karena harga kulakan naik atau campuran barangnya berubah.",
       "Baca omzet harian per hari dalam seminggu. Pola hari ramai/sepi menentukan jadwal kulakan, jam buka, dan kebutuhan penjaga shift."
      ]
     },
     {
      "heading": "Angka mingguan yang wajib terlihat",
      "bullets": [
       "Piutang berjalan: totalnya, yang lewat jatuh tempo, dan siapa saja. Bandingkan dengan batas total piutang Bab 6.",
       "Nilai stok mati dan barang kedaluwarsa yang ditarik minggu itu (Bab 5). Dua angka ini adalah kebocoran yang sudah terjadi, bukan perkiraan.",
       "Selisih kas dan selisih stok opname minggu itu, beserta penyebab yang sudah ditemukan.",
       "Utang supplier yang akan jatuh tempo minggu depan, dibandingkan kas yang tersedia. Kulakan berikutnya direncanakan dari angka ini."
      ]
     },
     {
      "heading": "Manajemen SDM: penjaga toko adalah pemegang kepercayaan",
      "paragraphs": [
       "Toko kelontong yang dijaga orang lain bocor bukan di rak, tapi di kas, piutang, dan stok yang tidak tercatat. Karena itu pembagian peran dan batas wewenangnya ditulis memakai dokumen Uraian Tugas & Pembagian Peran Toko Kelontong Modern:"
      ],
      "bullets": [
       "Pemilik menentukan kategori dan harga, kulakan, batas piutang, dan membaca laporan perputaran mingguan.",
       "Penjaga toko/kasir shift melayani pembeli, menjalankan kasir Retail, menjaga display dan label harga, mencatat piutang sesuai batas, dan rekap kas tiap tutup shift.",
       "Helper kulakan & antar membantu menerima barang, menata rak FIFO, dan mengantar pesanan sekitar tanpa meninggalkan kasir kosong di jam ramai.",
       "Batas wewenang penjaga ditulis jelas: piutang maksimal yang boleh ia berikan, diskon yang boleh ia putuskan (bila ada), dan selisih kas yang wajib ia laporkan hari itu juga."
      ]
     },
     {
      "heading": "Shift, upah, pelatihan, penilaian & serah terima",
      "bullets": [
       "Jadwal shift dan upah ditulis di dokumen Jadwal Kerja, Upah & Bonus Toko Kelontong Modern; upah adalah biaya tetap yang harus ditutup omzet harian minimum bersama sewa dan utilitas (Bab 3). Upah di worksheet bab ini harus sama dengan biaya tetap yang kamu pakai di hitungan titik impas.",
       "Bonus dari ukuran yang bisa dicek: rekap kas cocok, stok opname barang andalan sesuai catatan, piutang tercatat rapi, dan rak serta label harga terjaga.",
       "Penjaga baru dilatih memakai Checklist Pelatihan, Penilaian & Serah Terima Toko Kelontong Modern: SOP buka–tutup toko, kasir Retail, display dan FIFO, terima barang supplier, dan buku piutang.",
       "Penilaian per shift: selisih kas, kesesuaian stok opname, piutang tercatat dan tertagih, barang kedaluwarsa yang ditemukan, dan komplain pembeli.",
       "Bila penjaga berhenti, kas dan buku piutang dihitung bersama, stok barang andalan diopname, kunci toko dikembalikan, dan akses aplikasi Retail diganti kata sandinya."
      ],
      "note": "Dokumen yang dipakai di bab ini: Rekap Kas & Selisih Harian Toko, Uraian Tugas & Pembagian Peran Toko Kelontong Modern, Jadwal Kerja, Upah & Bonus Toko Kelontong Modern, dan Checklist Pelatihan, Penilaian & Serah Terima Toko Kelontong Modern."
     },
     {
      "heading": "Kapan menambah penjaga atau memperpanjang jam buka",
      "bullets": [
       "Tambah penjaga bila data menunjukkan penjualan hilang karena antre/kasir kosong, atau pemilik tidak lagi sanggup menjaga jam buka yang terbukti ramai — bukan karena toko terlihat sibuk sesekali.",
       "Hitung dulu: tambahan upah adalah biaya tetap baru. Dengan margin contoh 12,5%, upah tambahan contoh Rp1,5 juta/bulan butuh tambahan omzet ±Rp12 juta/bulan (Rp1,5 juta ÷ 12,5%) hanya untuk menutup upahnya. Pakai margin dan upah angkamu sendiri.",
       "Perpanjang jam buka diuji terbatas, misalnya 2 minggu, lalu dibaca omzet dan selisih kas di jam tambahan itu sebelum dijadikan tetap."
      ]
     }
    ],
    "documents": [
     "rekap-kas-selisih-toko",
     "uraian-tugas-kelontong",
     "jadwal-upah-kelontong",
     "pelatihan-penilaian-serah-terima-kelontong"
    ],
    "checklist": [
     "Review 20 barang terlaris dan 20 stok paling lambat tiap minggu",
     "Hitung margin dan piutang berjalan per minggu",
     "Tandai stok mati untuk promo, bundel, atau berhenti kulakan",
     "Susun pembagian peran, jadwal shift & upah penjaga memakai dokumen SDM bab ini"
    ]
   },
   {
    "title": "Target 90 Hari & Putaran Modal",
    "subtitle": "Milestone omzet, tambah kategori, dan batas stok mati",
    "summary": "Tiga bulan pertama dipakai membuktikan putaran modal: stok berubah jadi kas cukup cepat untuk kulakan berikutnya tanpa utang menumpuk. Bab penutup ini menyusun target omzet bertahap, syarat menambah kategori barang, dan batas stok mati yang memicu evaluasi.",
    "sections": [
     {
      "heading": "Target omzet bertahap 30/60/90 hari (contoh)",
      "paragraphs": [
       "Target disusun naik bertahap karena warga butuh waktu mengenal toko dan kamu butuh data barang yang berputar. Contoh memakai angka preset Bab 3 — ganti dengan angkamu:"
      ],
      "bullets": [
       "Hari 1–30 contoh: ±40 transaksi/hari = ±Rp800 ribu omzet/hari (angka kartu). Fokusnya bukan laba besar, tapi stok andalan tidak kosong, kas-piutang tercatat, dan tahu 20 barang terlaris pertamamu.",
       "Hari 31–60 contoh: ±50 transaksi/hari = ±Rp1 juta omzet/hari. Kulakan sudah mengikuti data, stok mati pertama sudah ditandai dan ditindak.",
       "Hari 61–90 contoh: ±60 transaksi/hari = ±Rp1,2 juta omzet/hari (target preset kalkulator). Di titik ini putaran modal seharusnya terlihat: kas hasil penjualan menutup kulakan berikutnya tanpa utang supplier menumpuk.",
       "Target yang tidak tercapai dibaca penyebabnya dari data Bab 8 — stok andalan sering kosong, jam buka tidak cocok, piutang menahan kas, atau lokasi memang sepi — sebelum memutuskan menambah modal."
      ]
     },
     {
      "heading": "Balik modal dibaca sebagai skenario, bukan janji",
      "paragraphs": [
       "Kartu menyebut balik modal 10–18 bulan. Contoh skenario dari angka preset menunjukkan kenapa rentangnya lebar. Laba di sini sebelum penghasilan pemilik, susut/kedaluwarsa, piutang macet, dan pajak:"
      ],
      "bullets": [
       "Bulan 1–3 contoh 40 transaksi/hari: laba ±Rp1 juta/bulan. Bulan 4–6 contoh 50 transaksi/hari: ±Rp1,75 juta/bulan. Bulan 7 ke atas contoh 60 transaksi/hari: ±Rp2,5 juta/bulan.",
       "Bila penghasilan pemilik belum diambil dari toko, akumulasi contoh mencapai modal Rp20 juta sekitar bulan ke-11.",
       "Bila pemilik mengambil contoh Rp1 juta/bulan sejak bulan pertama, akumulasi yang sama baru mencapai Rp20 juta sekitar bulan ke-18.",
       "Penjualan di bawah contoh, stok mati besar, atau piutang macet membuat balik modal mundur dari rentang itu. Penjualan di atas contoh bisa mempercepatnya. Yang menentukan adalah data tokomu sendiri."
      ]
     },
     {
      "heading": "Syarat data sebelum menambah kategori atau cabang",
      "bullets": [
       "Kategori baru ditambah bila ada permintaan tercatat (Bab 2), ruang rak dan modalnya tidak mengambil stok barang andalan, dan margin kategorinya sudah dihitung (Bab 3).",
       "Nilai stok mati berada di bawah batas yang kamu tetapkan (Bab 5) dan piutang berjalan di bawah batas totalmu (Bab 6). Menambah kategori saat dua angka ini bocor hanya memperbesar kebocoran.",
       "Penjaga dan kasir sanggup menjaga catatan kategori baru. Kategori yang tidak tercatat rapi tidak bisa dinilai laris atau matinya.",
       "Cabang/lokasi kedua hanya dipertimbangkan sesudah toko pertama berputar sehat beberapa bulan dan ada penjaga kepercayaan yang terbukti — keputusan besar yang tidak diambil dari omzet satu bulan bagus."
      ]
     },
     {
      "heading": "Evaluasi 90 hari: lanjut, perbaiki, atau berhenti menambah",
      "bullets": [
       "Lanjut menambah stok/kategori bila: omzet mendekati target bertahap, stok mati terkendali, piutang tertagih, dan kas menutup kulakan tanpa utang menumpuk.",
       "Perbaiki dulu bila: barang andalan sering kosong, margin kategori turun, atau selisih kas/stok berulang. Perbaikannya di kulakan, harga, dan pencatatan — bukan di menambah modal.",
       "Berhenti menambah dan evaluasi lokasi/model bila sesudah perbaikan nyata omzet tetap jauh di bawah titik impas biaya tetapmu. Modal yang tersisa lebih berharga daripada stok yang menumpuk.",
       "Tulis keputusan 90 hari dan target 90 hari berikutnya dari data worksheet dan laporan mingguanmu, memakai dokumen Kartu Stok & Stok Opname Barang Cepat Laku yang dirujuk bab ini sebagai dasar nilai stok."
      ],
      "note": "Blueprint ini membantumu menghitung dan mencatat dengan rapi. Hasil akhirnya ditentukan lokasi, harga kulakan, dan kedisiplinan catatanmu sendiri — bukan oleh angka contoh di materi."
     }
    ],
    "documents": [
     "kartu-stok-opname-kelontong",
     "rekap-kas-selisih-toko"
    ],
    "checklist": [
     "Tulis target omzet harian 30/60/90 hari",
     "Tentukan syarat data sebelum menambah kategori barang",
     "Tetapkan batas nilai stok mati sebelum evaluasi ulang",
     "Tulis keputusan evaluasi 90 hari dari data penjualanmu"
    ]
   }
  ],
  "worksheet": [
   [
    {
     "checklistIndex": 0,
     "hint": "Perkiraanmu sendiri untuk menakar ukuran toko, bukan janji jumlah pembeli.",
     "fields": [
      {
       "key": "peta_warga_sekitar",
       "label": "Rumah, kos, dan usaha kecil di sekitar lokasi",
       "type": "textarea",
       "placeholder": "Contoh:\n±150 rumah, 2 kos putri, 3 warung makan, 1 laundry",
       "required": true
      },
      {
       "key": "jalur_lewat",
       "label": "Jalur lewat dekat lokasi (sekolah, masjid, pasar, halte)",
       "type": "textarea",
       "placeholder": "Contoh: Jalan ke SD dan masjid, ramai pagi dan magrib"
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Catat jarak, jam buka, dan keluhan warga — bukan hanya nama pesaingnya.",
     "fields": [
      {
       "key": "daftar_pesaing",
       "label": "Pesaing warung dan minimarket + jam buka",
       "type": "textarea",
       "placeholder": "Contoh:\nWarung Bu Sari 100 m, buka 06.00–21.00\nMinimarket 700 m, buka 07.00–22.00",
       "required": true
      },
      {
       "key": "harga_pesaing_andalan",
       "label": "Harga 10 barang andalan di pesaing terdekat",
       "type": "textarea",
       "placeholder": "Tulis harga yang kamu lihat sendiri: beras, minyak, gula, telur, mie, gas, galon",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "hint": "Jawaban warga lebih berguna daripada menebak isi rak.",
     "fields": [
      {
       "key": "barang_dicari_mendadak",
       "label": "20 barang yang paling sering dicari warga mendadak",
       "type": "textarea",
       "placeholder": "Contoh: gas 3 kg, telur, minyak, mie, kopi sachet, sabun, galon",
       "required": true
      },
      {
       "key": "keluhan_warga",
       "label": "Keluhan warga soal toko yang sudah ada",
       "type": "textarea",
       "placeholder": "Contoh: Sering kehabisan gas malam hari; tidak bisa antar"
      }
     ]
    },
    {
     "checklistIndex": 3,
     "hint": "Jam buka dan jadwal kulakan mengikuti jam belanja ini.",
     "fields": [
      {
       "key": "jam_ramai_belanja",
       "label": "Jam ramai belanja pagi, sore, malam",
       "type": "textarea",
       "placeholder": "Contoh:\nPagi 06.00–08.00 bahan sarapan\nMalam 19.00–21.00 gas, mie, jajanan",
       "required": true
      },
      {
       "key": "jam_buka_rencana",
       "label": "Rencana jam buka tokomu",
       "type": "text",
       "placeholder": "Contoh: 06.00–21.30 setiap hari"
      }
     ]
    },
    {
     "checklistIndex": 4,
     "hint": "Celah layanan adalah alasan warga memilih tokomu selain harga.",
     "fields": [
      {
       "key": "celah_layanan",
       "label": "Celah layanan yang kamu ambil",
       "type": "textarea",
       "placeholder": "Contoh: Antar gas/galon malam hari radius lingkungan; order WA",
       "required": true
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "hint": "Mulai dari kategori dan barang andalan hasil survei Bab 1, bukan daftar barang panjang.",
     "fields": [
      {
       "key": "kategori_awal",
       "label": "Kategori awal tokomu",
       "type": "textarea",
       "placeholder": "Contoh: Sembako pokok, dapur cepat, minuman, jajanan, rumah tangga, gas/galon",
       "required": true
      },
      {
       "key": "barang_andalan_kategori",
       "label": "Barang andalan tiap kategori",
       "type": "textarea",
       "placeholder": "Contoh:\nSembako: beras, minyak, gula, telur\nMinuman: air mineral, teh kemasan, minuman dingin",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Barang harian mudah dijangkau, barang berat di bawah/dekat pintu.",
     "fields": [
      {
       "key": "layout_rak",
       "label": "Layout rak dan etalase tokomu",
       "type": "textarea",
       "placeholder": "Contoh: Sembako dekat pintu, jajanan dekat kasir, kulkas minuman di samping kasir",
       "required": true
      },
      {
       "key": "ruang_barang_masuk",
       "label": "Ruang barang masuk dan gudang kecil",
       "type": "text",
       "placeholder": "Contoh: Area belakang rak untuk karton masuk, tidak menutup jalan"
      }
     ]
    },
    {
     "checklistIndex": 2,
     "hint": "Barang pancingan menarik orang masuk; barang penyumbang sisa yang ikut terbeli.",
     "fields": [
      {
       "key": "barang_pancingan",
       "label": "Barang pancingan tokomu",
       "type": "textarea",
       "placeholder": "Contoh: Beras, minyak, gula, telur, gas, galon",
       "required": true
      },
      {
       "key": "barang_penyumbang_sisa",
       "label": "Barang penyumbang sisa tokomu",
       "type": "textarea",
       "placeholder": "Contoh: Minuman dingin, jajanan, bumbu sachet, sabun",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "hint": "Harga label, harga kasir, dan harga yang disebut petugas harus sama.",
     "fields": [
      {
       "key": "label_harga_terpasang",
       "label": "Barang andalan yang label harganya sudah terpasang",
       "type": "textarea",
       "placeholder": "Tulis daftarnya, atau tulis: semua barang andalan sudah berlabel",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 4,
     "hint": "Permintaan tercatat adalah calon kategori berikutnya.",
     "fields": [
      {
       "key": "barang_ditanyakan",
       "label": "Barang ditanyakan pembeli tapi belum dijual",
       "type": "textarea",
       "placeholder": "Contoh: Susu UHT kecil ditanyakan 3 kali minggu ini"
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "hint": "Contoh preset modal Rp20 juta: stok awal Rp12 juta, rak Rp2,5 juta, kulkas Rp2 juta, timbangan/kasir Rp1 juta, deposit gas/galon Rp500 ribu, papan/perizinan Rp500 ribu, cadangan kas Rp1,5 juta. Ganti dengan harga daerahmu.",
     "fields": [
      {
       "key": "modal_total",
       "label": "Modal total yang kamu siapkan",
       "type": "number",
       "placeholder": "Contoh preset: 20000000",
       "unit": "Rp",
       "required": true
      },
      {
       "key": "modal_stok_awal",
       "label": "Modal stok awal barang andalan",
       "type": "number",
       "placeholder": "Contoh: 12000000",
       "unit": "Rp",
       "required": true
      },
      {
       "key": "cadangan_kas",
       "label": "Cadangan kas untuk kulakan kedua",
       "type": "number",
       "placeholder": "Contoh: 1500000",
       "unit": "Rp",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Margin = sisa kotor ÷ harga jual. Contoh campuran materi rata-rata tertimbangnya 12,5%; hitung dari harga kulakanmu sendiri.",
     "fields": [
      {
       "key": "margin_sembako",
       "label": "Margin target sembako pokok",
       "type": "number",
       "placeholder": "Contoh materi: 7",
       "unit": "%",
       "required": true
      },
      {
       "key": "margin_minuman_jajanan",
       "label": "Margin target minuman dan jajanan",
       "type": "number",
       "placeholder": "Contoh materi: minuman 20, jajanan 22 — tulis angkamu",
       "unit": "%",
       "required": true
      },
      {
       "key": "margin_campuran_toko",
       "label": "Margin rata-rata tertimbang tokomu",
       "type": "number",
       "placeholder": "Contoh preset: 12.5",
       "unit": "%",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "hint": "Biaya tetap contoh preset Rp2 juta/bulan: sewa, listrik, upah penjaga, transport kulakan, pulsa/data.",
     "fields": [
      {
       "key": "biaya_tetap_bulan",
       "label": "Biaya tetap per bulan tokomu",
       "type": "number",
       "placeholder": "Contoh preset: 2000000",
       "unit": "Rp/bln",
       "required": true
      },
      {
       "key": "nilai_transaksi_rata",
       "label": "Nilai transaksi rata-rata",
       "type": "number",
       "placeholder": "Contoh preset: 20000",
       "unit": "Rp/transaksi",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "hint": "Dua label jangan dicampur. Contoh preset: titik impas biaya tetap saja ±27 transaksi = ±Rp540 ribu omzet/hari; + penghasilan pemilik Rp3 juta = ±67 transaksi = ±Rp1,34 juta omzet/hari (30 hari jualan).",
     "fields": [
      {
       "key": "bep_biaya_tetap",
       "label": "Titik impas biaya tetap saja",
       "type": "number",
       "placeholder": "Contoh preset: 540000",
       "unit": "Rp omzet/hari",
       "required": true
      },
      {
       "key": "bep_penghasilan_pemilik",
       "label": "Titik impas + penghasilan pemilik yang kamu targetkan",
       "type": "number",
       "placeholder": "Contoh preset: 1340000",
       "unit": "Rp omzet/hari",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 4,
     "hint": "Tanpa pemisahan ini kamu tidak tahu toko untung atau modalnya yang terpakai.",
     "fields": [
      {
       "key": "cara_pisah_uang",
       "label": "Cara memisahkan uang toko dan uang pribadi",
       "type": "textarea",
       "placeholder": "Contoh: Laci dan rekening/e-wallet khusus toko; pengambilan pemilik dicatat",
       "required": true
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "hint": "Bandingkan barang yang sama persis, termasuk ongkos ambil/antar dan minimal belanja.",
     "fields": [
      {
       "key": "perbandingan_supplier",
       "label": "Perbandingan harga barang andalan di 2–3 supplier",
       "type": "textarea",
       "placeholder": "Contoh:\nMinyak 1L — Grosir A Rp…, Distributor B Rp…\nTelur per krat — Agen C Rp…",
       "required": true
      },
      {
       "key": "supplier_per_kategori",
       "label": "Supplier utama per kategori",
       "type": "textarea",
       "placeholder": "Contoh: Sembako di Grosir A, minuman di Distributor B, gas di pangkalan resmi",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Jadwal tetap lebih mudah dijaga; jumlahnya dari sisa stok dan penjualan minggu lalu.",
     "fields": [
      {
       "key": "jadwal_kulakan",
       "label": "Jadwal kulakan per supplier utama",
       "type": "textarea",
       "placeholder": "Contoh: Grosir A Senin & Kamis; distributor minuman Rabu",
       "required": true
      },
      {
       "key": "daftar_belanja_tetap",
       "label": "Daftar belanja tetap per supplier",
       "type": "textarea",
       "placeholder": "Tulis barang andalan yang selalu dicek tiap kulakan"
      }
     ]
    },
    {
     "checklistIndex": 2,
     "hint": "Batas utang supplier adalah keputusanmu berdasarkan kas toko, bukan tawaran supplier.",
     "fields": [
      {
       "key": "syarat_tempo_supplier",
       "label": "Syarat tempo tiap supplier",
       "type": "textarea",
       "placeholder": "Contoh: Distributor B tempo 14 hari, jatuh tempo ditulis per nota",
       "required": true
      },
      {
       "key": "batas_utang_supplier",
       "label": "Batas utang supplier yang aman untuk tokomu",
       "type": "number",
       "placeholder": "Tulis batas totalmu",
       "unit": "Rp",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "hint": "Supplier yang tidak menerima retur kedaluwarsa berarti risiko barang lambat di kamu.",
     "fields": [
      {
       "key": "aturan_retur_supplier",
       "label": "Aturan retur rusak/kedaluwarsa tiap supplier",
       "type": "textarea",
       "placeholder": "Contoh: Grosir A tukar barang rusak 7 hari dengan nota; kedaluwarsa tidak diretur",
       "required": true
      },
      {
       "key": "simpan_nota",
       "label": "Cara menyimpan nota kulakan",
       "type": "text",
       "placeholder": "Contoh: Map per supplier + foto nota di HP"
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "hint": "Cocokkan nota dengan barang fisik sebelum tanda tangan terima.",
     "fields": [
      {
       "key": "langkah_cek_barang_masuk",
       "label": "Langkah cek barang masuk di tokomu",
       "type": "textarea",
       "placeholder": "Contoh: Cocokkan nota, periksa kemasan & kedaluwarsa, timbang curah, catat harga beli terbaru",
       "required": true
      },
      {
       "key": "petugas_terima_barang",
       "label": "Siapa yang boleh menerima dan menandatangani barang masuk",
       "type": "text",
       "placeholder": "Contoh: Pemilik atau penjaga shift pagi"
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Stok lama di depan, stok baru di belakang. Cek kedaluwarsa mingguan per kelompok rak.",
     "fields": [
      {
       "key": "jadwal_cek_kedaluwarsa",
       "label": "Jadwal cek kedaluwarsa per kelompok rak",
       "type": "textarea",
       "placeholder": "Contoh: Senin sembako, Rabu minuman/jajanan, roti & susu tiap pagi",
       "required": true
      },
      {
       "key": "tanda_kedaluwarsa_dekat",
       "label": "Tanda barang mendekati kedaluwarsa",
       "type": "text",
       "placeholder": "Contoh: Stiker kuning dan dipindah ke area depan"
      }
     ]
    },
    {
     "checklistIndex": 2,
     "hint": "Stok minimum contoh: penjualan per hari × hari sampai kulakan berikutnya + cadangan 1 hari. Hanya 20–30 barang terlaris dulu.",
     "fields": [
      {
       "key": "stok_minimum_andalan",
       "label": "Stok minimum barang andalan",
       "type": "textarea",
       "placeholder": "Contoh:\nTelur 5 krat, minyak 2 karton, mie 3 karton, gas 10 tabung",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "hint": "Barang lewat tanggal ditarik hari itu juga dan tidak dijual, walau terlihat masih baik.",
     "fields": [
      {
       "key": "tempat_barang_ditarik",
       "label": "Tempat khusus barang kedaluwarsa yang ditarik",
       "type": "text",
       "placeholder": "Contoh: Kardus bertanda di gudang, terpisah dari stok jual",
       "required": true
      },
      {
       "key": "catatan_waste",
       "label": "Cara mencatat barang ditarik/waste",
       "type": "textarea",
       "placeholder": "Contoh: Formulir retur supplier; yang tidak bisa diretur dicatat nilai kerugiannya"
      }
     ]
    },
    {
     "checklistIndex": 4,
     "hint": "Contoh awal materi: tidak terjual 30 hari (barang cepat) / 60 hari (barang lambat); batas evaluasi contoh nilai stok mati di atas 5% nilai total stok. Ini aturan internalmu, sesuaikan.",
     "fields": [
      {
       "key": "definisi_stok_mati",
       "label": "Definisi stok mati untuk tokomu",
       "type": "textarea",
       "placeholder": "Contoh: Barang cepat tidak terjual 30 hari; barang lambat 60 hari",
       "required": true
      },
      {
       "key": "batas_nilai_stok_mati",
       "label": "Batas nilai stok mati sebelum evaluasi",
       "type": "number",
       "placeholder": "Contoh awal: 5",
       "unit": "% nilai stok",
       "required": true
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "hint": "Harga aplikasi Retail, label rak, dan yang disebut petugas harus sama.",
     "fields": [
      {
       "key": "status_aplikasi_retail",
       "label": "Status aplikasi Retail dan stok/harga awal",
       "type": "textarea",
       "placeholder": "Contoh: Retail aktif, 60 barang andalan terisi stok dan harga",
       "required": true
      },
      {
       "key": "cara_bayar_diterima",
       "label": "Cara bayar yang diterima",
       "type": "text",
       "placeholder": "Contoh: Tunai dan QRIS di kasir"
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Contoh awal panduan warung: pelanggan baru Rp100–200 ribu, tidak ambil baru sebelum lunas, jatuh tempo ditulis. Sesuaikan dengan modalmu.",
     "fields": [
      {
       "key": "batas_piutang_per_pelanggan",
       "label": "Batas piutang per pelanggan",
       "type": "number",
       "placeholder": "Contoh awal: 200000",
       "unit": "Rp/orang",
       "required": true
      },
      {
       "key": "aturan_jatuh_tempo_piutang",
       "label": "Aturan jatuh tempo dan pengingat piutang",
       "type": "textarea",
       "placeholder": "Contoh: Jatuh tempo tanggal gajian pelanggan; diingatkan WA sopan sebelumnya",
       "required": true
      },
      {
       "key": "cara_catat_piutang",
       "label": "Cara mencatat piutang per pelanggan",
       "type": "textarea",
       "placeholder": "Contoh: Buku piutang satu kartu per orang + dicatat di Retail",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "hint": "Opname per kelompok rak pada jam sepi; selisih dicari penyebabnya.",
     "fields": [
      {
       "key": "jadwal_opname",
       "label": "Jadwal stok opname barang andalan",
       "type": "textarea",
       "placeholder": "Contoh: Minggu malam, bergilir per kelompok rak",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "hint": "Selisih dicatat apa adanya, bukan ditutup dari uang pribadi diam-diam.",
     "fields": [
      {
       "key": "petugas_rekap_kas",
       "label": "Siapa merekap kas tiap tutup",
       "type": "text",
       "placeholder": "Contoh: Penjaga shift malam, dicek pemilik",
       "required": true
      },
      {
       "key": "batas_selisih_lapor",
       "label": "Batas selisih kas yang wajib lapor hari itu juga",
       "type": "number",
       "placeholder": "Tulis angkamu",
       "unit": "Rp",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 4,
     "hint": "Contoh keputusan internal materi: total piutang berjalan maksimal 10% modal stok. Lewat batas itu piutang baru berhenti.",
     "fields": [
      {
       "key": "batas_total_piutang",
       "label": "Batas total piutang berjalan",
       "type": "number",
       "placeholder": "Contoh: 10% modal stok Rp12 juta = 1200000",
       "unit": "Rp",
       "required": true
      },
      {
       "key": "piutang_berjalan_saat_ini",
       "label": "Total piutang berjalan saat ini",
       "type": "number",
       "placeholder": "Isi dari buku piutangmu",
       "unit": "Rp"
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "hint": "Di bawah minimal belanja, pembeli ambil sendiri atau membayar ongkos antar yang disebutkan di depan.",
     "fields": [
      {
       "key": "radius_antar",
       "label": "Radius layanan antar",
       "type": "text",
       "placeholder": "Contoh: Lingkungan RT 01–04, maksimal ±1 km",
       "required": true
      },
      {
       "key": "minimal_belanja_antar",
       "label": "Minimal belanja antar gratis",
       "type": "number",
       "placeholder": "Tulis angkamu",
       "unit": "Rp",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Format rapi mencegah salah barang dan total tidak jelas.",
     "fields": [
      {
       "key": "format_order_wa",
       "label": "Format order WhatsApp tokomu",
       "type": "textarea",
       "placeholder": "Contoh: Nama, alamat/patokan, daftar barang, cara bayar; toko membalas total dan jam tiba",
       "required": true
      },
      {
       "key": "nomor_wa_toko",
       "label": "Nomor WA toko untuk order",
       "type": "text",
       "placeholder": "Tulis nomor yang dipakai pelanggan"
      }
     ]
    },
    {
     "checklistIndex": 2,
     "hint": "Jam buka dari jam belanja warga Bab 1, bukan meniru minimarket.",
     "fields": [
      {
       "key": "jam_buka_final",
       "label": "Jam buka final dan hari libur",
       "type": "text",
       "placeholder": "Contoh: 06.00–21.30 setiap hari",
       "required": true
      },
      {
       "key": "aturan_gas_galon",
       "label": "Aturan gas dan galon di tokomu",
       "type": "textarea",
       "placeholder": "Contoh: Harga mengikuti aturan daerah; galon kosong pinjaman dicatat per pelanggan"
      }
     ]
    },
    {
     "checklistIndex": 3,
     "hint": "Biaya antar sebenarnya: bensin, waktu, dan risiko kasir kosong.",
     "fields": [
      {
       "key": "biaya_dan_petugas_antar",
       "label": "Biaya antar sebenarnya dan petugas antar",
       "type": "textarea",
       "placeholder": "Contoh: Helper antar jam 10.00 dan 16.00; kasir tidak ditinggal saat jam ramai",
       "required": true
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "hint": "Yang terlaris dijaga stok minimumnya; yang lambat masuk evaluasi stok mati.",
     "fields": [
      {
       "key": "barang_terlaris_minggu_ini",
       "label": "20 barang terlaris minggu ini",
       "type": "textarea",
       "placeholder": "Tulis dari laporan aplikasi Retail",
       "required": true
      },
      {
       "key": "stok_paling_lambat",
       "label": "20 stok paling lambat minggu ini",
       "type": "textarea",
       "placeholder": "Tulis dari laporan aplikasi Retail",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Bandingkan margin kategori nyata dengan contoh campuran Bab 3 dan piutang dengan batas Bab 6.",
     "fields": [
      {
       "key": "margin_kategori_nyata",
       "label": "Margin per kategori dari penjualan nyata",
       "type": "textarea",
       "placeholder": "Contoh:\nSembako …%, minuman …%, jajanan …%",
       "required": true
      },
      {
       "key": "piutang_lewat_tempo",
       "label": "Piutang lewat jatuh tempo minggu ini",
       "type": "textarea",
       "placeholder": "Tulis nama dan nilainya, atau tulis: tidak ada"
      }
     ]
    },
    {
     "checklistIndex": 2,
     "hint": "Urutan tindakan: pindah posisi → bundel → promo selama layak → berhenti kulakan.",
     "fields": [
      {
       "key": "daftar_stok_mati",
       "label": "Stok mati yang ditandai minggu ini",
       "type": "textarea",
       "placeholder": "Tulis barang, jumlah, dan nilai harga belinya",
       "required": true
      },
      {
       "key": "tindakan_stok_mati",
       "label": "Tindakan untuk stok mati itu",
       "type": "textarea",
       "placeholder": "Contoh: Bundel dengan mie; berhenti kulakan varian X"
      }
     ]
    },
    {
     "checklistIndex": 3,
     "hint": "Upah di sini harus sama dengan biaya tetap di hitungan titik impas Bab 3.",
     "fields": [
      {
       "key": "pembagian_peran_toko",
       "label": "Pembagian peran pemilik, penjaga, helper",
       "type": "textarea",
       "placeholder": "Contoh: Pemilik kulakan dan harga; penjaga kasir dan rak; helper antar",
       "required": true
      },
      {
       "key": "jadwal_shift_upah",
       "label": "Jadwal shift dan upah penjaga",
       "type": "textarea",
       "placeholder": "Contoh: Dua shift, upah Rp…/bulan, bonus ketepatan kas-stok",
       "required": true
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "hint": "Contoh materi: 30 hari ±Rp800 ribu, 60 hari ±Rp1 juta, 90 hari ±Rp1,2 juta omzet/hari. Ganti dengan targetmu.",
     "fields": [
      {
       "key": "target_omzet_30_60_90",
       "label": "Target omzet harian 30/60/90 hari",
       "type": "textarea",
       "placeholder": "Contoh:\n30 hari Rp800 ribu\n60 hari Rp1 juta\n90 hari Rp1,2 juta",
       "required": true
      },
      {
       "key": "target_transaksi_harian",
       "label": "Target transaksi per hari di hari ke-90",
       "type": "number",
       "placeholder": "Contoh preset: 60",
       "unit": "transaksi/hari"
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Kategori baru dari permintaan tercatat, bukan tawaran supplier.",
     "fields": [
      {
       "key": "syarat_tambah_kategori",
       "label": "Syarat data sebelum menambah kategori",
       "type": "textarea",
       "placeholder": "Contoh: Ditanyakan pembeli berulang, margin terhitung, stok mati di bawah batas",
       "required": true
      },
      {
       "key": "kategori_calon_berikutnya",
       "label": "Calon kategori berikutnya dari permintaan pembeli",
       "type": "textarea",
       "placeholder": "Tulis dari catatan Bab 2"
      }
     ]
    },
    {
     "checklistIndex": 2,
     "hint": "Batas ini sama dengan yang kamu tetapkan di Bab 5; pakai konsisten.",
     "fields": [
      {
       "key": "evaluasi_batas_stok_mati",
       "label": "Nilai stok mati saat evaluasi 90 hari",
       "type": "number",
       "placeholder": "Isi dari opname: jumlah × harga beli",
       "unit": "Rp",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "hint": "Keputusan dari data: lanjut menambah, perbaiki dulu, atau berhenti menambah dan evaluasi lokasi/model.",
     "fields": [
      {
       "key": "keputusan_evaluasi_90_hari",
       "label": "Keputusan evaluasi 90 hari",
       "type": "textarea",
       "placeholder": "Contoh: Lanjut; perbaiki stok andalan yang sering kosong dulu",
       "required": true
      },
      {
       "key": "target_90_hari_berikutnya",
       "label": "Target 90 hari berikutnya",
       "type": "textarea",
       "placeholder": "Tulis dari data penjualan dan worksheetmu"
      }
     ]
    }
   ]
  ],
  "sop": [
   {
    "id": "sop-buka-tutup-toko",
    "category": "SOP toko",
    "title": "SOP Buka & Tutup Toko Kelontong",
    "purpose": "Toko {{nama_usaha}} dibuka dan ditutup dengan urutan yang sama setiap hari: kas awal jelas, rak siap, barang kedaluwarsa dekat terlihat, dan selisih ketahuan di hari yang sama. Dokumen ini alat kerja Bab Layanan Antar & Pelanggan Tetangga dan Bab Kasir, Piutang & Kebocoran.",
    "useWhen": "Checklist pagi sebelum pelanggan pertama dan malam sesudah tutup, oleh petugas shift yang bertugas. Jam buka mengikuti worksheet Bab 1 dan Bab 7.",
    "sections": [
     {
      "heading": "Saat buka",
      "items": [
       "Hitung uang modal kembalian di laci: Rp____________, catat sebagai kas awal di Rekap Kas & Selisih Harian Toko. Selisih dari kas akhir semalam dilaporkan ke pemilik sebelum toko buka, bukan ditutup diam-diam.",
       "Nyalakan lampu dan kulkas minuman; cek kulkas dingin normal dan minuman dingin yang harus segera dijual. Kulkas tidak dingin dilaporkan hari itu juga karena minuman dan susu cepat rusak.",
       "Rapikan rak depan: beras, minyak, gula, telur, mie, kopi sachet, gas, dan galon terisi dan berlabel harga. Barang andalan yang kosong dicatat untuk daftar kulakan hari ini.",
       "Cek barang kedaluwarsa dekat di rak roti, susu, dan makanan ringan; pindahkan yang paling dekat kedaluwarsa ke depan (FIFO). Yang sudah lewat tanggal ditarik ke tempat khusus, tidak dijual.",
       "Siapkan kantong belanja, timbangan, uang kembalian pecahan kecil, dan QRIS {{nama_usaha}} di meja kasir. Pastikan aplikasi Retail bisa dibuka dengan akun petugas shift ini."
      ]
     },
     {
      "heading": "Selama toko buka",
      "items": [
       "Semua penjualan dicatat di kasir, termasuk piutang dan antar. Barang keluar tanpa catatan membuat stok dan kas tidak bisa ditelusuri.",
       "Piutang hanya untuk pelanggan dikenal, di bawah batas per pelanggan dan batas total piutang worksheet Bab 6, dengan jatuh tempo tertulis di Buku Piutang Pelanggan Toko.",
       "Antar sekitar hanya pada jam dan radius worksheet Bab 7; kasir tidak ditinggal kosong di jam ramai.",
       "Barang rusak, bocor, atau kedaluwarsa yang ditemukan pembeli/petugas dipisahkan dan dicatat di Formulir Retur Supplier, bukan dikembalikan ke rak."
      ]
     },
     {
      "heading": "Saat tutup",
      "items": [
       "Hitung kas tunai dan cocokkan dengan catatan penjualan tunai, QRIS/transfer, piutang baru, dan pembayaran piutang hari ini di Rekap Kas & Selisih Harian Toko; selisih dicatat apa adanya dan ditelusuri dari transaksi besar, kembalian, dan piutang yang lupa dicatat.",
       "Catat barang andalan yang habis untuk kulakan besok, piutang baru hari ini, dan barang kedaluwarsa yang ditarik hari ini.",
       "Kunci etalase barang bernilai dan laci kas, matikan peralatan yang tidak perlu, pastikan kulkas minuman tetap menyala, dan periksa pintu serta tabung gas tersimpan aman.",
       "Tulis jam buka besok bila ada perubahan dari jam {{jam_operasional}}, tempel di pintu dan status WA {{wa}} sebelum pulang.",
       "Serah terima ke shift berikutnya/pemilik: kas akhir, piutang baru, barang kosong, dan kejadian hari ini disebutkan tertulis, bukan hanya lisan."
      ]
     }
    ]
   },
   {
    "id": "sop-terima-barang-supplier",
    "category": "SOP penerimaan",
    "title": "SOP Terima Barang dari Supplier",
    "purpose": "Barang yang masuk {{nama_usaha}} cocok jumlah, harga, dan tanggal kedaluwarsanya dengan nota sebelum dibayar dan masuk rak. Dokumen ini alat kerja Bab Supplier, Tempo & Kulakan dan Bab Penerimaan & Stok Minimum.",
    "useWhen": "Dipakai setiap kiriman supplier atau belanja grosir datang, oleh petugas yang ditunjuk di worksheet Bab 5.",
    "sections": [
     {
      "heading": "Cek saat barang datang",
      "items": [
       "Cocokkan nota dengan barang fisik satu per satu: nama barang, varian/ukuran, jumlah, dan harga satuan. Barang yang tidak ada di nota atau nota yang barangnya tidak ada ditanyakan sebelum tanda tangan terima.",
       "Periksa kemasan rusak, bocor, penyok berat, dan tanggal kedaluwarsa tiap kelompok barang. Barang bermasalah dipisahkan di area khusus dan dicatat; jangan diterima diam-diam lalu baru komplain sesudah supplier pulang.",
       "Tolak atau kurangi barang kedaluwarsa dekat dalam jumlah besar kecuali pemilik menyetujui tertulis dan aturan retur supplier worksheet Bab 4 jelas.",
       "Timbang ulang barang curah (beras, gula) dan hitung telur per krat sesuai satuan belinya. Selisih timbangan dicatat di nota penerimaan.",
       "Catat harga beli terbaru per barang dan bandingkan dengan harga beli sebelumnya. Bila berubah, harga rak dan label ditinjau hari itu juga mengikuti margin kategori worksheet Bab 3."
      ]
     },
     {
      "heading": "Masuk stok dan rak",
      "items": [
       "Barang baru masuk gudang/rak belakang; stok lama tetap di depan untuk dijual lebih dulu (FIFO). Jangan menimbun stok lama dengan stok baru.",
       "Perbarui stok dan harga beli di aplikasi Retail serta Kartu Stok & Stok Opname Barang Cepat Laku untuk barang andalan pada hari yang sama.",
       "Barang titipan dan barang promo supplier dicatat masuk stok seperti barang kulakan biasa, dengan aturan bagi hasil dan retur tertulis."
      ]
     },
     {
      "heading": "Catatan penerimaan dan pembayaran",
      "items": [
       "Tanggal: ____________  Supplier: __________________  No. nota: ____________  Petugas terima: __________________",
       "Barang | Jumlah nota | Jumlah fisik | Harga beli | Kedaluwarsa terdekat | Keterangan.",
       "Total nota: Rp____________  Dibayar: tunai / transfer / tempo sampai ____________. Utang supplier sesudah nota ini: Rp____________ (batas aman worksheet Bab 4: Rp____________).",
       "Barang ditolak/retur saat terima: ________________________________________________  Alasan: __________________",
       "Foto nota dan barang bermasalah disimpan; nota asli masuk map supplier untuk retur dan cek harga berikutnya."
      ]
     }
    ]
   },
   {
    "id": "standar-display-label-harga",
    "category": "Standar rak",
    "title": "Standar Display, Label Harga & FIFO Rak",
    "purpose": "Rak {{nama_usaha}} rapi dan harga terbaca membuat pelanggan cepat menemukan barang dan petugas tidak salah menyebut harga, sekaligus stok lama terjual sebelum kedaluwarsa. Dokumen ini alat kerja Bab Susunan Barang & Rak dan Bab Penerimaan & Stok Minimum.",
    "useWhen": "Dipakai saat menata ulang rak, setiap barang baru masuk, dan pada jadwal cek kedaluwarsa worksheet Bab 5.",
    "sections": [
     {
      "heading": "Aturan display",
      "items": [
       "Kelompokkan per kebutuhan: sembako pokok, dapur cepat, minuman, jajanan, mandi/cuci, dan kebutuhan bayi bila ada. Barang sejenis berdekatan supaya pembeli menemukan tanpa bertanya.",
       "Barang cepat laku di area mudah jangkau dan terlihat dari pintu; barang berat (beras, minyak jeriken, galon) di bawah/dekat pintu; kulkas minuman dekat kasir.",
       "Wajah kemasan menghadap depan dan rak barang andalan tidak dibiarkan kosong tanpa catatan. Kemasan rusak tidak dipajang sebagai barang utama.",
       "Sisakan jalan gerak dan ruang barang masuk. Rak yang sesak membuat stok lama tertimbun dan kedaluwarsa tidak ketahuan."
      ]
     },
     {
      "heading": "Label harga",
      "items": [
       "Setiap barang punya label harga yang sama persis dengan harga di aplikasi Retail dan harga yang disebut petugas. Label lama dicabut hari itu juga saat harga berubah karena harga kulakan berubah.",
       "Label ditulis besar dan terbaca dari jarak pembeli berdiri: nama barang, ukuran, harga. Harga per satuan kecil (per pcs/sachet) ditulis bila barang dijual eceran dari kemasan besar.",
       "Barang promo/bundel diberi tanda terpisah dengan harga dan masa promonya; sesudah promo selesai tandanya dicabut hari itu juga.",
       "Petugas yang menemukan label dan harga kasir beda menghentikan penjualan barang itu sampai pemilik/petugas senior memastikan harga yang benar."
      ]
     },
     {
      "heading": "FIFO dan kedaluwarsa",
      "items": [
       "Stok baru ditaruh di belakang/bawah, stok lama di depan/atas untuk dijual lebih dulu. Saat menata ulang, stok lama tidak dipindah ke belakang demi rak terlihat baru.",
       "Barang mendekati kedaluwarsa diberi tanda terlihat (stiker/warna sesuai worksheet Bab 5) dan diprioritaskan dijual selama masih layak dan tanggalnya jelas.",
       "Barang yang sudah lewat tanggal kedaluwarsa ditarik dari rak hari itu juga ke tempat khusus bertanda, dicatat di Formulir Retur Supplier, dan tidak dijual atau dijadikan bonus.",
       "Pemeriksaan kedaluwarsa dilakukan mingguan per kelompok rak sesuai jadwal worksheet Bab 5 dan dicatat tanggal serta petugas pemeriksanya; roti, susu, dan makanan ringan dicek lebih sering."
      ]
     }
    ]
   },
   {
    "id": "kartu-stok-opname-kelontong",
    "category": "Kartu stok",
    "title": "Kartu Stok & Stok Opname Barang Cepat Laku",
    "purpose": "Mengendalikan barang yang paling berputar di {{nama_usaha}} supaya tidak kehabisan di jam ramai dan tidak menumpuk jadi stok mati. Dokumen ini alat kerja Bab Modal Stok & Harga Jual, Bab Penerimaan & Stok Minimum, dan Bab Target 90 Hari & Putaran Modal.",
    "useWhen": "Kartu diperbarui saat barang masuk; opname dilakukan berkala per kelompok barang sesuai jadwal worksheet Bab 6. Stok minimum diambil dari worksheet Bab 5.",
    "sections": [
     {
      "heading": "Format kartu stok",
      "items": [
       "Nama barang: __________________  Satuan: ________  Stok minimum: ________  Supplier utama: __________________  Harga beli terakhir: Rp____________",
       "Tanggal | Masuk | Keluar/terjual | Sisa catatan | Sisa fisik | Selisih | Petugas.",
       "Prioritaskan kartu untuk 20–30 barang terlaris dulu; barang lambat cukup dicek saat opname. Kartu kertas dan stok aplikasi Retail harus menunjukkan angka yang sama sesudah opname.",
       "Sisa menyentuh stok minimum berarti masuk daftar kulakan berikutnya hari itu juga, bukan menunggu rak kosong."
      ]
     },
     {
      "heading": "Stok opname",
      "items": [
       "Hitung fisik per kelompok rak pada jam sepi; dua orang bila memungkinkan: satu menghitung, satu mencatat. Barang di gudang, etalase, kulkas, dan area antar ikut dihitung.",
       "Selisih stok dicari penyebabnya sebelum angka disesuaikan: salah catat penjualan/piutang, barang rusak, kedaluwarsa ditarik, atau hilang. Penyebabnya ditulis di kartu.",
       "Selisih berulang pada barang atau shift yang sama dilaporkan ke pemilik dengan catatan opname, bukan diselesaikan diam-diam antar petugas.",
       "Hasil opname jadi dasar daftar kulakan berikutnya dan nilai stok untuk evaluasi Bab 9, bukan belanja dari ingatan."
      ]
     },
     {
      "heading": "Stok mati dan kedaluwarsa dari opname",
      "items": [
       "Barang tidak bergerak melewati definisi stok mati worksheet Bab 5 (contoh awal: barang cepat 30 hari, barang lambat 60 hari) ditandai untuk pindah posisi, bundel, promo selama masih layak, atau berhenti kulakan.",
       "Nilai stok mati dihitung jumlah × harga beli dan dibandingkan dengan batas worksheet Bab 5/Bab 9. Nilainya dilaporkan di review mingguan Bab Laporan Perputaran, KPI & SDM.",
       "Barang kedaluwarsa yang ditemukan saat opname ditarik hari itu juga, dicatat di Formulir Retur Supplier, dan tidak kembali ke rak.",
       "Tanggal opname: ____________  Kelompok rak: __________________  Petugas hitung: __________________  Petugas catat: __________________  Nilai stok mati ditemukan: Rp____________"
      ]
     }
    ]
   },
   {
    "id": "buku-piutang-pelanggan",
    "category": "Dokumen piutang",
    "title": "Buku Piutang Pelanggan Toko",
    "purpose": "Piutang tetangga di {{nama_usaha}} tercatat jelas per orang, per tanggal, dan per jatuh tempo, sehingga toko tetap membantu warga tanpa modal terkunci tanpa jejak. Dokumen ini alat kerja Bab Kasir, Piutang & Kebocoran; batasnya diambil dari worksheet Bab 6.",
    "useWhen": "Diisi setiap pelanggan mengambil barang belum bayar; dibaca ulang tiap akhir minggu bersama rekap kas.",
    "sections": [
     {
      "heading": "Format buku piutang",
      "items": [
       "Nama pelanggan: __________________  WA/alamat: ________________________________  Batas piutang orang ini: Rp____________",
       "Tanggal | Barang diambil | Nilai | Jatuh tempo | Dibayar | Sisa piutang | Petugas.",
       "Satu halaman/kartu untuk satu pelanggan; total sisa selalu terlihat di baris terakhir dan sama dengan catatan piutang di aplikasi Retail.",
       "Setiap pengambilan dan pembayaran sebagian dicatat di depan pelanggan, sisa barunya disebutkan jelas, dan pelanggan diberi tahu total catatannya."
      ]
     },
     {
      "heading": "Aturan piutang {{nama_usaha}}",
      "items": [
       "Batas piutang per pelanggan: Rp____________ (worksheet Bab 6); pelanggan baru mulai dari batas kecil dan hanya pelanggan yang dikenal petugas/pemilik.",
       "Batas total piutang berjalan toko: Rp____________ (worksheet Bab 6). Bila total sudah menyentuh batas, piutang baru berhenti sampai ada catatan yang lunas, siapa pun yang meminta.",
       "Jatuh tempo disepakati saat barang diambil dan ditulis tanggalnya, misalnya tanggal gajian pelanggan. Pengingat dikirim lewat WA {{wa}} dengan sopan sebelum jatuh tempo memakai Script WhatsApp Promo, Antar Sekitar & Piutang.",
       "Pelanggan tidak mengambil piutang baru sebelum catatan lama lunas, kecuali pemilik menyetujui tertulis di buku ini.",
       "Piutang lewat tempo tanpa kabar: pengambilan berikutnya dibayar tunai/QRIS dulu sampai piutang lama beres. Petugas tidak menagih dengan marah atau mempermalukan pelanggan di depan pembeli lain."
      ]
     },
     {
      "heading": "Review mingguan dan piutang macet",
      "items": [
       "Tiap akhir minggu jumlahkan: total piutang berjalan, yang jatuh tempo minggu depan, dan yang sudah lewat tempo. Tiga angka ini masuk review mingguan Bab Laporan Perputaran, KPI & SDM.",
       "Piutang lewat tempo dihubungi sopan dengan rincian tanggal dan nilai dari buku ini. Janji bayar baru ditulis tanggalnya; janji lisan tanpa tanggal tidak mengubah catatan.",
       "Piutang yang diputuskan pemilik tidak tertagih dicatat sebagai kerugian dengan tanggal dan alasan, bukan dihapus diam-diam, supaya kebocoran terlihat dan batas piutang bisa diperketat.",
       "Buku piutang disimpan di tempat aman dan tidak ditunjukkan ke pelanggan lain. Isinya urusan toko dan pelanggan yang bersangkutan."
      ]
     }
    ]
   },
   {
    "id": "rekap-kas-selisih-toko",
    "category": "Dokumen kas",
    "title": "Rekap Kas & Selisih Harian Toko",
    "purpose": "Menutup hari di {{nama_usaha}} dengan angka omzet, belanja, piutang, dan kas yang bisa ditelusuri, bukan sekadar uang di laci. Dokumen ini alat kerja Bab Kasir, Piutang & Kebocoran dan Bab Laporan Perputaran, KPI & SDM.",
    "useWhen": "Diisi setiap tutup toko/shift oleh petugas kasir hari itu dan dicek pemilik. Batas selisih wajib lapor diambil dari worksheet Bab 6.",
    "sections": [
     {
      "heading": "Rekap hari ini",
      "items": [
       "Tanggal: ____________  Petugas: __________________  Jam buka–tutup: ____________ (jam operasional {{jam_operasional}})",
       "Kas awal: Rp____________  Penjualan tunai: Rp____________  Penjualan QRIS/transfer: Rp____________  Jumlah transaksi: ________",
       "Piutang baru hari ini: Rp____________  Pembayaran piutang masuk: Rp____________  Total piutang berjalan: Rp____________",
       "Pengeluaran: belanja barang Rp________, operasional Rp________, pengambilan pemilik Rp________, lainnya Rp________ (tulis keterangannya).",
       "Kas akhir fisik: Rp____________  Seharusnya menurut catatan: Rp____________  Selisih: Rp____________"
      ]
     },
     {
      "heading": "Cek selisih",
      "items": [
       "Selisih ditelusuri hari itu juga dari transaksi besar, kembalian, penjualan antar, dan piutang yang lupa dicatat. Hasil penelusurannya ditulis, termasuk bila penyebabnya belum ketemu.",
       "Selisih tidak ditutup dari uang pribadi petugas atau pemilik diam-diam. Penutupan tanpa catatan membuat penyebabnya tidak pernah ketahuan.",
       "Selisih di atas batas worksheet Bab 6 (Rp____________) wajib dilaporkan ke pemilik hari itu juga. Selisih berulang pada petugas/jam yang sama dibahas terbuka dengan catatan rekap, bukan tuduhan.",
       "Uang pribadi tidak dicampur di laci toko. Pengambilan pemilik dicatat sebagai pengambilan, bukan dibiarkan menjadi selisih."
      ]
     },
     {
      "heading": "Baca pola mingguan",
      "items": [
       "Omzet harian dibandingkan hari yang sama minggu lalu untuk membaca pola belanja warga dan menilai jam buka serta jadwal kulakan.",
       "Jumlah transaksi dan nilai transaksi rata-rata dibandingkan dengan target worksheet Bab 3 dan Bab 9. Omzet naik karena transaksi bertambah beda artinya dengan omzet naik karena harga naik.",
       "Rekap seminggu diringkas ke review Bab Laporan Perputaran, KPI & SDM: omzet, piutang berjalan dan lewat tempo, selisih kas, dan utang supplier yang akan jatuh tempo.",
       "Rekap disimpan berurutan per tanggal; foto rekap dikirim ke pemilik bila pemilik tidak menutup toko sendiri."
      ]
     }
    ]
   },
   {
    "id": "formulir-retur-supplier",
    "category": "Formulir",
    "title": "Formulir Retur Supplier & Barang Rusak/Kedaluwarsa",
    "purpose": "Barang rusak, bocor, atau kedaluwarsa di {{nama_usaha}} tercatat dan bisa ditagihkan retur ke supplier sesuai kesepakatan worksheet Bab 4, bukan jadi kerugian diam-diam. Dokumen ini alat kerja Bab Supplier, Tempo & Kulakan dan Bab Penerimaan & Stok Minimum.",
    "useWhen": "Diisi saat barang bermasalah ditemukan di rak/gudang dan saat retur diserahkan ke supplier.",
    "sections": [
     {
      "heading": "Data barang bermasalah",
      "items": [
       "Tanggal ditemukan: ____________  Ditemukan oleh: __________________  Nama barang dan ukuran: ________________________________",
       "Jumlah: ________  Harga beli per satuan: Rp____________  Total nilai: Rp____________",
       "Masalah: rusak / bocor / kedaluwarsa / mendekati kedaluwarsa / salah kirim / kemasan cacat: __________________  Tanggal kedaluwarsa pada label: ____________",
       "Supplier: __________________  Tanggal beli/no. nota: __________________  Aturan retur supplier ini (worksheet Bab 4): ________________________________",
       "Foto barang, kemasan, dan label kedaluwarsa disimpan untuk bukti ke supplier. Barang dipisahkan di tempat khusus bertanda dan tidak dijual selama menunggu keputusan retur."
      ]
     },
     {
      "heading": "Penyelesaian retur",
      "items": [
       "Kesepakatan supplier: tukar barang / potong nota berikutnya / refund / ditolak dengan alasan ____________. Nama petugas supplier yang menyepakati: __________________",
       "Tanggal retur diserahkan: ____________  Diterima oleh: __________________  Tanda tangan/paraf penerima: ____________",
       "Barang pengganti/potongan nota diterima tanggal: ____________  Nilai: Rp____________  Dicatat di stok dan rekap kas tanggal: ____________",
       "Retur yang belum selesai lebih dari ________ hari ditagih ulang ke supplier dengan formulir ini dan foto buktinya."
      ]
     },
     {
      "heading": "Barang tidak bisa diretur",
      "items": [
       "Barang kedaluwarsa yang tidak bisa diretur dibuang aman/dimusnahkan dan dicatat sebagai kerugian (waste): tanggal ____________, nilai Rp____________, disaksikan ____________.",
       "Barang kedaluwarsa tidak dijual diskon, tidak dijadikan bonus, dan tidak diberikan untuk dikonsumsi. Tanggal pada label adalah batas mutu yang dijamin produsen.",
       "Nilai waste bulan ini dijumlahkan dan masuk review mingguan Bab Laporan Perputaran, KPI & SDM. Waste berulang pada barang yang sama berarti jumlah kulakannya dikurangi atau suppliernya diganti.",
       "Barang rusak karena penyimpanan toko (basah, tertindih, digigit hama) dicatat penyebabnya terpisah dari kesalahan supplier supaya perbaikan rak/gudangnya jelas."
      ]
     }
    ]
   },
   {
    "id": "script-wa-kelontong",
    "category": "Script WhatsApp",
    "title": "Script WhatsApp Promo, Antar Sekitar & Piutang",
    "purpose": "Contoh pesan {{nama_usaha}} untuk promo sembako, layanan antar lingkungan, konfirmasi order, dan pengingat piutang yang tetap sopan ke tetangga. Dokumen ini alat kerja Bab Pasar Sekitar & Kebutuhan Harian, Bab Kasir, Piutang & Kebocoran, dan Bab Layanan Antar & Pelanggan Tetangga.",
    "useWhen": "Dipakai di status WA, broadcast pelanggan seizin mereka, dan chat order antar. Radius, minimal belanja, dan jam antar mengikuti worksheet Bab 7; batas piutang mengikuti worksheet Bab 6.",
    "sections": [
     {
      "heading": "Promo dan info stok",
      "items": [
       "Halo Bapak/Ibu, {{nama_usaha}} buka jam {{jam_operasional}}. Promo minggu ini: ____________ Rp____________, ____________ Rp____________ selama stok masih ada. Bisa antar sekitar {{alamat}} minimal belanja Rp____________, pesan lewat WA {{wa}}.",
       "Info stok: Barang ____________ sudah ready lagi di toko. Yang kemarin kehabisan, silakan mampir atau pesan lewat WA. Harga Rp____________, stok terbatas.",
       "Promo hanya untuk barang yang masih layak dan tanggal kedaluwarsanya jelas. Jangan mengiklankan barang yang stoknya sudah habis atau harga yang berbeda dengan label rak.",
       "Broadcast secukupnya pada jam wajar dan hanya ke pelanggan yang bersedia menerima info. Warga yang meminta berhenti dikirimi promo dikeluarkan dari daftar hari itu juga."
      ]
     },
     {
      "heading": "Order dan antar sekitar",
      "items": [
       "Format order untuk pelanggan: Nama, alamat/patokan, daftar barang dan jumlah, cara bayar (tunai/QRIS saat tiba atau transfer).",
       "Konfirmasi toko: Terima kasih Bapak/Ibu, pesanan kami siapkan: ____________. Total Rp____________ termasuk ongkos antar Rp____________. Kami antar sekitar jam ____________, pembayaran bisa tunai/QRIS saat barang tiba.",
       "Barang kosong: Mohon maaf Bapak/Ibu, ____________ sedang kosong. Penggantinya ____________ seharga Rp____________, berkenan diganti atau dihapus dari pesanan? Kami tunggu kabarnya sebelum berangkat.",
       "Di luar radius/minimal belanja: Mohon maaf, antar kami hanya sekitar ____________ dengan minimal belanja Rp____________. Pesanan Bapak/Ibu bisa kami siapkan untuk diambil di toko, atau ditambah sampai minimal belanjanya.",
       "Sesudah antar: Pesanan sudah kami antar dan diterima ____________. Terima kasih sudah belanja di {{nama_usaha}}."
      ]
     },
     {
      "heading": "Pengingat piutang dan komplain",
      "items": [
       "Pengingat sebelum jatuh tempo: Halo Bapak/Ibu, mengingatkan catatan belanja di {{nama_usaha}} sebesar Rp____________ dari tanggal ____________, jatuh tempo ____________. Boleh dibayar saat mampir berikutnya atau transfer, terima kasih banyak.",
       "Lewat jatuh tempo: Halo Bapak/Ibu, catatan belanja sebesar Rp____________ sudah lewat tanggal ____________. Bila ada kendala, kabari kami ya, supaya bisa diatur tanggal bayarnya. Terima kasih.",
       "Sesudah dibayar sebagian/lunas: Terima kasih Bapak/Ibu, pembayaran Rp____________ sudah kami catat, sisa catatan Rp____________. Sehat selalu.",
       "Komplain barang rusak/kedaluwarsa: Mohon maaf atas ketidaknyamanannya, Bapak/Ibu. Barang ____________ bisa ditukar atau uangnya kembali di toko dengan membawa barangnya. Kami catat supaya tidak terulang.",
       "Petugas tidak mengancam, mempermalukan, atau menyebarkan catatan piutang pelanggan ke grup/warga lain. Urusan piutang hanya antara toko dan pelanggan yang bersangkutan."
      ]
     }
    ]
   },
   {
    "id": "uraian-tugas-kelontong",
    "category": "SDM toko",
    "title": "Uraian Tugas & Pembagian Peran Toko Kelontong Modern",
    "purpose": "Membagi peran pemilik, penjaga toko/kasir shift, dan helper kulakan/antar di {{nama_usaha}} beserta batas wewenangnya, supaya kas, piutang, dan stok tidak bocor karena semua orang merasa itu tugas orang lain. Dokumen SDM ini dibahas di Bab Laporan Perputaran, KPI & SDM.",
    "useWhen": "Dibaca dan disepakati saat penjaga/helper mulai bekerja, dan ditinjau ulang bila jam buka, layanan antar, atau jumlah petugas berubah.",
    "sections": [
     {
      "heading": "Pemilik",
      "items": [
       "Menentukan kategori dan barang andalan, harga jual dan margin per kategori (worksheet Bab 2 dan Bab 3), supplier dan jadwal kulakan (Bab 4), serta batas piutang per pelanggan dan batas total piutang (worksheet Bab 6).",
       "Membaca review mingguan Bab Laporan Perputaran, KPI & SDM: barang terlaris dan paling lambat, margin kategori, piutang berjalan dan lewat tempo, nilai stok mati, selisih kas/stok, dan utang supplier yang akan jatuh tempo.",
       "Memutuskan promo/bundel, retur yang ditolak supplier, piutang yang dianggap tidak tertagih, penambahan kategori, dan penambahan penjaga/jam buka berdasarkan data worksheet Bab 8 dan Bab 9.",
       "Pengambilan uang pemilik dicatat di Rekap Kas & Selisih Harian Toko; uang pribadi tidak dicampur di laci toko."
      ]
     },
     {
      "heading": "Penjaga toko / kasir shift",
      "items": [
       "Membuka dan menutup toko mengikuti SOP Buka & Tutup Toko Kelontong: kas awal, rak dan label harga siap, cek kedaluwarsa dekat, rekap kas dan serah terima tiap tutup shift.",
       "Melayani pembeli dan menjalankan kasir aplikasi Retail dengan akunnya sendiri: semua penjualan tunai, QRIS/transfer, antar, dan piutang dicatat; kembalian dihitung di depan pembeli.",
       "Menjaga display, label harga, dan FIFO rak mengikuti Standar Display, Label Harga & FIFO Rak; barang kedaluwarsa ditarik dan dicatat, tidak dijual.",
       "Mencatat piutang hanya untuk pelanggan dikenal, di bawah batas worksheet Bab 6, dengan jatuh tempo tertulis di Buku Piutang Pelanggan Toko. Di atas batas itu wajib persetujuan pemilik.",
       "Menerima barang supplier hanya bila ditunjuk, mengikuti SOP Terima Barang dari Supplier, dan melaporkan selisih kas di atas batas worksheet Bab 6 hari itu juga."
      ]
     },
     {
      "heading": "Helper kulakan & antar",
      "items": [
       "Membantu menerima dan menata barang masuk: stok baru di belakang, stok lama di depan (FIFO), karton tidak menutup jalan dan label harga.",
       "Mengantar pesanan sekitar pada jam dan radius worksheet Bab 7, membawa total dan cara bayar yang sudah dikonfirmasi, dan menyerahkan uang/QRIS hasil antar ke kasir dengan catatan.",
       "Membantu opname barang andalan dan cek kedaluwarsa mingguan sesuai jadwal worksheet Bab 5 dan Bab 6.",
       "Tidak memberi piutang, diskon, atau mengganti barang pesanan tanpa persetujuan penjaga/pemilik, dan tidak meninggalkan kasir kosong di jam ramai untuk antar."
      ]
     },
     {
      "heading": "Batas wewenang dan aturan bersama",
      "items": [
       "Diskon yang boleh diputuskan penjaga tanpa pemilik: ____________. Piutang maksimal yang boleh diberikan penjaga: Rp____________. Selisih kas wajib lapor: di atas Rp____________.",
       "Akun aplikasi Retail tiap petugas terpisah dan kata sandinya tidak dibagikan. Kunci toko dan laci kas hanya dipegang petugas yang ditunjuk pemilik.",
       "Catatan piutang pelanggan bersifat pribadi: tidak ditunjukkan ke pelanggan lain, tidak disebar ke grup, dan penagihan selalu sopan.",
       "Perubahan peran dan batas wewenang ditulis di dokumen ini dengan tanggalnya, bukan hanya disampaikan lisan."
      ]
     }
    ]
   },
   {
    "id": "jadwal-upah-kelontong",
    "category": "SDM toko",
    "title": "Jadwal Kerja, Upah & Bonus Toko Kelontong Modern",
    "purpose": "Menulis jadwal shift, dasar upah, dan bonus penjaga/helper {{nama_usaha}} dari ukuran yang bisa dicek: ketepatan kas, stok, piutang, dan rak. Dokumen SDM ini dibahas di Bab Laporan Perputaran, KPI & SDM; upahnya adalah biaya tetap di hitungan titik impas Bab Modal Stok & Harga Jual.",
    "useWhen": "Disepakati tertulis sebelum penjaga/helper mulai bekerja dan ditinjau ulang bila jam buka atau beban shift berubah. Angka upah di dokumen ini harus sama dengan biaya tetap worksheet Bab 3 dan Bab 8.",
    "sections": [
     {
      "heading": "Jadwal shift",
      "items": [
       "Jam operasional toko {{jam_operasional}} dibagi shift: shift pagi ____________–____________, shift sore/malam ____________–____________. Nama petugas tiap shift ditulis di jadwal mingguan yang ditempel di toko.",
       "Serah terima antar shift wajib tertulis: kas, piutang baru, barang andalan yang kosong, barang kedaluwarsa yang ditarik, dan pesanan antar yang belum berangkat.",
       "Hari libur dan tukar shift disepakati di depan dengan pemilik. Toko tidak ditinggal kosong karena petugas berhalangan tanpa pengganti yang ditunjuk.",
       "Jam antar sekitar mengikuti worksheet Bab 7 dan tidak mengambil petugas kasir di jam ramai; helper antar dijadwalkan terpisah bila ada."
      ]
     },
     {
      "heading": "Upah dan pembayaran",
      "items": [
       "Upah penjaga: Rp____________ per ____________ (bulan/shift), dibayar tiap ____________. Upah helper: Rp____________ per ____________, dibayar tiap ____________.",
       "Upah adalah biaya tetap toko. Kenaikan upah atau penambahan petugas dihitung dulu terhadap titik impas worksheet Bab 3: tambahan biaya tetap dibagi margin campuran toko adalah tambahan omzet minimum yang harus dicapai.",
       "Lembur/perpanjangan jam buka dibayar ____________ dan hanya bila disetujui pemilik sebelumnya. Uji perpanjangan jam buka dibaca omzet dan selisih kasnya sebelum dijadikan jadwal tetap.",
       "Potongan upah karena selisih kas/stok hanya bila disepakati tertulis sejak awal, berdasarkan catatan rekap kas dan opname, dan tidak melebihi aturan yang berlaku. Selisih dibahas terbuka dengan catatan, bukan tuduhan.",
       "Tanda terima upah dan bonus dicatat per pembayaran dan ditandatangani penerima."
      ]
     },
     {
      "heading": "Bonus ketepatan kas-stok",
      "items": [
       "Bonus contoh dihitung dari ukuran yang bisa dicek selama ____________ (minggu/bulan): rekap kas cocok tanpa selisih di atas batas worksheet Bab 6, stok opname barang andalan sesuai catatan, piutang tercatat rapi dan pengingat terkirim, rak serta label harga terjaga, dan tidak ada barang kedaluwarsa ditemukan di rak.",
       "Besaran bonus: Rp____________ bila semua ukuran tercapai; ____________ bila sebagian tercapai. Ukuran dan besarannya ditulis sebelum periode bonus berjalan, bukan diputuskan sesudahnya.",
       "Bonus tidak dihitung dari omzet saja. Omzet besar dengan piutang macet dan stok mati bukan kinerja yang diberi bonus di toko ini.",
       "Hasil penilaian bonus dibacakan dari catatan rekap kas, kartu stok/opname, dan buku piutang pada review Bab Laporan Perputaran, KPI & SDM."
      ]
     }
    ]
   },
   {
    "id": "pelatihan-penilaian-serah-terima-kelontong",
    "category": "SDM toko",
    "title": "Checklist Pelatihan, Penilaian & Serah Terima Toko Kelontong Modern",
    "purpose": "Melatih penjaga/helper baru {{nama_usaha}} sampai sanggup menjaga kas, rak, piutang, dan stok tanpa diawasi terus, menilai kinerjanya dari catatan, dan menyerahterimakan toko dengan bersih bila petugas berhenti. Dokumen SDM ini dibahas di Bab Laporan Perputaran, KPI & SDM.",
    "useWhen": "Dipakai pada masa pelatihan petugas baru, penilaian berkala, dan hari terakhir petugas yang berhenti.",
    "sections": [
     {
      "heading": "Pelatihan petugas baru",
      "items": [
       "SOP Buka & Tutup Toko Kelontong: kas awal, rak dan label siap, cek kedaluwarsa dekat, rekap kas dan serah terima tertulis tiap tutup shift.",
       "Kasir aplikasi Retail dengan akun sendiri: penjualan tunai, QRIS/transfer, antar, piutang, retur pembeli, dan cara menghitung kembalian di depan pembeli.",
       "Standar Display, Label Harga & FIFO Rak: kelompok kategori, label sama dengan harga kasir, stok lama di depan, tanda kedaluwarsa dekat, dan menarik barang lewat tanggal.",
       "SOP Terima Barang dari Supplier dan Formulir Retur Supplier: cocokkan nota, periksa kemasan dan kedaluwarsa, pisahkan barang bermasalah, catat harga beli terbaru.",
       "Buku Piutang Pelanggan Toko dan Script WhatsApp: batas per pelanggan dan batas total worksheet Bab 6, jatuh tempo tertulis, pengingat sopan, dan larangan menyebar catatan piutang.",
       "Petugas baru didampingi sampai ____________ shift dan baru menjaga toko sendiri sesudah pemilik menandatangani checklist ini."
      ]
     },
     {
      "heading": "Penilaian berkala",
      "items": [
       "Dinilai dari catatan, bukan kesan: selisih kas per shift, kesesuaian stok opname barang andalan, piutang tercatat dan tertagih, barang kedaluwarsa yang ditemukan di rak, label harga yang tidak cocok, dan komplain pembeli.",
       "Penilaian dilakukan tiap ____________ bersama review Bab Laporan Perputaran, KPI & SDM dan hasilnya ditulis: yang sudah baik, yang harus diperbaiki, dan batas waktu perbaikannya.",
       "Bonus ketepatan kas-stok mengikuti ukuran dokumen Jadwal Kerja, Upah & Bonus Toko Kelontong Modern; penilaian ini adalah bukti angkanya.",
       "Kesalahan berulang yang sama sesudah dilatih ulang dibahas sebagai masalah penempatan tugas atau kedisiplinan, dengan catatan kejadiannya, bukan dengan tuduhan tanpa bukti."
      ]
     },
     {
      "heading": "Serah terima bila petugas berhenti",
      "items": [
       "Kas laci dihitung bersama pemilik/pengganti dan dicocokkan dengan Rekap Kas & Selisih Harian Toko terakhir; selisih dicatat dan diselesaikan tertulis hari itu juga.",
       "Buku Piutang Pelanggan Toko dibaca bersama: total piutang berjalan, yang lewat tempo, dan janji bayar yang sudah dibuat pelanggan.",
       "Stok barang andalan diopname bersama memakai Kartu Stok & Stok Opname Barang Cepat Laku; barang kedaluwarsa yang ditarik dan retur supplier yang belum selesai diserahkan daftarnya.",
       "Kunci toko, kunci laci/etalase, dan perlengkapan toko dikembalikan; akses aplikasi Retail petugas itu dinonaktifkan/diganti kata sandinya dan nomor WA toko dialihkan ke petugas berikutnya.",
       "Upah dan bonus terakhir dihitung sampai shift terakhir, dicatat tanda terimanya, dan kedua pihak menandatangani serah terima ini: petugas ____________, pemilik/pengganti ____________, tanggal ____________."
      ]
     }
    ]
   }
  ],
  "headline": "Dokumen rak, stok, piutang, dan kas toko",
  "intro": "Set dokumen Toko Kelontong Modern mengikuti kebocoran khas warung sembako: barang datang dari supplier, harga rak, stok yang berputar, piutang tetangga, dan kas harian. Kolomnya soal SKU sembako dan tanggal kedaluwarsa, bukan dokumen retail umum. Set ini dilengkapi dokumen SDM toko: uraian tugas pemilik–penjaga toko/kasir–helper kulakan/antar, jadwal shift dan upah/bonus ketepatan stok-kas, serta pelatihan–penilaian–serah terima penjaga toko.",
  "coreIntro": "Set dokumen Toko Kelontong Modern mengikuti kebocoran khas warung sembako: barang datang dari supplier, harga rak, stok yang berputar, piutang tetangga, dan kas harian. Kolomnya soal SKU sembako dan tanggal kedaluwarsa, bukan dokumen retail umum.",
  "sdmIntro": "Set ini dilengkapi dokumen SDM toko: uraian tugas pemilik–penjaga toko/kasir–helper kulakan/antar, jadwal shift dan upah/bonus ketepatan stok-kas, serta pelatihan–penilaian–serah terima penjaga toko."
 },
 "rosok-lapak": {
  "chapters": [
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
    "sections": [
     {
      "heading": "Siapa pemasokmu sebenarnya",
      "paragraphs": [
       "Pemasok lapak rosok bukan satu jenis orang. Warga menjual hasil bersih-bersih rumah: kardus belanja online, botol, kertas, barang rusak. Bengkel menghasilkan besi, aki, dan logam secara rutin. Warung, toko, dan kantor menghasilkan kardus dan botol dalam jumlah steadier. Pemulung dan pengepul keliling menjual hasil kumpulannya bila harga dan timbanganmu dipercaya.",
       "Tiap kelompok butuh pendekatan beda. Warga peduli kemudahan dan harga yang terasa adil. Bengkel peduli kepastian jemput dan pembayaran cepat. Pemulung peduli timbangan jujur dan tidak ditolak barang campurnya tanpa penjelasan. Petakan mereka per kelompok, bukan satu daftar campur."
      ],
      "bullets": [
       "Dalam radius ±3–5 km dari lapak, daftar bengkel, warung/toko besar, kantor, sekolah, dan tempat ibadah.",
       "Catat jenis barang utama dan perkiraan volume tiap pemasok: harian, mingguan, atau musiman.",
       "Tandai pemasok yang sudah punya lapak langganan; mereka berpindah karena harga, jemput, atau kepercayaan — cari tahu yang mana."
      ]
     },
     {
      "heading": "Jemput bola dengan rute, bukan asal keliling",
      "paragraphs": [
       "Menjemput barang menaikkan volume, tapi bensin dan waktu adalah biaya per kilo. Rute yang terjadwal per area — misalnya area A Senin dan Kamis, area B Selasa dan Jumat — membuat satu trip mengambil dari banyak titik sekaligus, dan pemasok tahu kapan harus menyiapkan barangnya.",
       "Harga jemput boleh beda dari harga antar ke lapak, asal disampaikan sebelum berangkat. Yang merusak kepercayaan adalah harga berubah sesudah barang naik ke kendaraan. Untuk muatan kecil yang jauh, sampaikan minimal kilo jemput dengan sopan, atau gabungkan dengan rute berikutnya."
      ],
      "bullets": [
       "Satu rute satu arah: urutkan titik jemput supaya tidak bolak-balik; catat kilo dan bensin tiap trip untuk tahu ongkos per kilonya.",
       "Konfirmasi WA sebelum berangkat: perkiraan jenis dan jumlah barang, jam tiba, dan harga yang berlaku hari itu.",
       "Bawa timbangan gantung dan nota saat jemput; menimbang di lokasi di depan penjual adalah separuh kepercayaanmu.",
       "Trip yang ongkos per kilonya memakan selisih harga harus diubah: gabung titik, naikkan minimal muatan, atau berhenti dijemput."
      ]
     },
     {
      "heading": "Bank sampah: jalur warga yang menabung, bukan menjual putus",
      "paragraphs": [
       "Sebagian warga lebih suka menabung sampahnya: disetor berkala, ditimbang, dicatat saldonya, lalu ditarik sebagai uang atau kebutuhan pada waktu tertentu. Itulah model bank sampah, dan lapakmu bisa menjadi tempat setornya — atau menjadi pembeli tetap dari bank sampah unit di RT/RW sekitar.",
       "Kuncinya pencatatan yang bisa dicek nasabah: buku/kartu nasabah, harga per jenis mengikuti papan harga tanggal setor, dan saldo yang dibacakan atau difoto ke WA nasabah sesudah penimbangan. Selisih harga jual ke pengepul adalah sumber biaya operasional bank sampah; sampaikan pembagiannya terbuka sejak awal supaya tidak jadi sangkaan."
      ],
      "bullets": [
       "Jadwal setor tetap, misalnya seminggu sekali di hari dan jam yang sama; warga menyiapkan barang terpilah dari rumah.",
       "Harga setor mengikuti papan harga beli hari itu — bukan harga minggu lalu yang sudah berubah.",
       "Nasabah boleh menarik saldo sesuai aturan yang ditulis di awal; jangan menahan saldo tanpa kesepakatan.",
       "Bila bekerja sama dengan bank sampah unit atau induk dan jaringan seperti ASOBSI/DLH setempat, sepakati tertulis siapa menimbang, siapa mengangkut, dan harga patokannya."
      ]
     },
     {
      "heading": "Menjaga pemasok tetap kembali",
      "paragraphs": [
       "Pemasok kembali karena tiga hal: timbangan terasa jujur, harga jelas sebelum timbang, dan bayar tidak ditunda. Harga tertinggi sesekali kalah dari tiga hal itu yang konsisten. Sebaliknya, satu kali timbangan terasa dicurangi bisa menghilangkan satu kampung pemasok, karena cerita menyebar lebih cepat dari papan harga.",
       "Catat pemasok tetap beserta jenis dan volume biasanya, lalu kunjungi ulang yang berhenti menjual. Alasan berhenti — harga kalah, jemput telat, pernah kecewa timbangan — adalah data perbaikan paling murah yang bisa kamu dapat."
      ],
      "bullets": [
       "Bayar tunai/transfer saat transaksi selesai; tempo hanya bila disepakati tertulis dan dicatat.",
       "Umumkan perubahan harga beli di papan dan status WA pada hari yang sama, sebelum pemasok datang.",
       "Ucapkan terima kasih dan sebutkan jadwal jemput berikutnya; hal kecil ini menjaga rute tetap penuh."
      ],
      "note": "Dokumen bab ini: Script WhatsApp Jemput Rosok, Harga & Komplain Timbangan dan Formulir Nasabah Bank Sampah."
     }
    ],
    "documents": [
     "script-wa-rosok",
     "formulir-nasabah-bank-sampah"
    ],
    "checklist": [
     "Petakan bengkel, warung, dan usaha penghasil barang bekas sekitar",
     "Buat rute dan jadwal jemput barang per area",
     "Catat pemasok tetap beserta jenis dan volume biasanya",
     "Jadwalkan kunjungan ulang pemasok dan catat yang berhenti menjual beserta alasannya"
    ]
   },
   {
    "title": "Pilah & Nilai per Jenis",
    "subtitle": "Grade besi, plastik, kardus, dan logam yang menentukan harga",
    "summary": "Barang campuran dihargai murah; barang terpilah bersih dihargai jauh lebih baik. Bab ini membahas cara memilah dan menilai tiap jenis — termasuk kontaminasi yang menurunkan harga, barang yang harus ditolak, dan pemadatan sederhana yang menghemat ongkos angkut.",
    "sections": [
     {
      "heading": "Kenapa pilahan adalah pekerjaan utama lapak",
      "paragraphs": [
       "Pengepul membayar berdasarkan jenis dan grade. Karung plastik yang tercampur botol bening, gelas, dan kresek akan dihargai sebagai campuran termurah, atau dipotong. Memilah adalah cara lapak menaikkan nilai barang yang sama tanpa membeli barang baru — selisih harga antara campur dan terpilah bersih itulah upah pekerjaan memilah.",
       "Karena itu area pilah bukan tempat sisa. Barang yang masuk hari ini dipilah hari ini juga, masuk ke bak/karung berlabel jenis dan tanggal. Barang yang menumpuk belum terpilah akan tercampur lagi, basah, dan akhirnya dijual murah karena lapak kehabisan tempat."
      ],
      "bullets": [
       "Pilah kasar saat terima, pilah halus sebelum simpan: besi/logam, kardus/kertas, plastik per jenis, botol kaca, residu.",
       "Label tiap bak/karung: jenis, grade, tanggal mulai diisi. Tanpa label, stok lama dan baru tercampur dan tidak bisa dihitung.",
       "Residu hasil pilah dibuang ke tempatnya, tidak dibakar di lapak dan tidak dicampur kembali ke karung jual."
      ]
     },
     {
      "heading": "Grade yang menentukan harga tiap jenis",
      "paragraphs": [
       "Besi dinilai dari ketebalan dan kebersihan: besi tebal/padat dan potongan bersih di atas, besi tipis, seng, dan kaleng di bawah, serbuk/gram paling bawah. Karat tebal, tanah, dan oli menempel menurunkan nilai karena pabrik peleburan menanggung susutnya. Magnet membantu memisahkan besi dari aluminium, tembaga, dan kuningan yang nilainya jauh lebih tinggi — logam non-besi yang ikut terjual sebagai besi adalah kerugian diam-diam.",
       "Plastik dinilai dari jenis dan kebersihannya: botol PET bening bersih di atas botol warna dan campur; gelas PP bening, plastik keras, jerigen, dan tutup botol punya harganya sendiri; kresek dan plastik lembaran kotor paling rendah atau tidak diterima. Kardus dan kertas dinilai dari kering dan bersihnya: kardus coklat kering terlipat di atas kertas campur, duplek, dan kertas basah."
      ],
      "bullets": [
       "Foto contoh grade tiap jenis dari barang lapakmu sendiri dan tempel di area pilah; pekerja baru belajar dari foto itu, bukan dari hafalan.",
       "Tulis patokan potongan terbuka: barang basah, kotor, atau tercampur dihargai grade bawah atau ditiriskan/dibersihkan dulu — sampaikan sebelum timbang.",
       "Logam bernilai tinggi (tembaga, kuningan, aluminium, aki) dipisah sejak terima dan disimpan terkunci, tidak menunggu pilah akhir."
      ]
     },
     {
      "heading": "Barang yang ditolak atau dihargai sangat rendah",
      "paragraphs": [
       "Menolak barang adalah bagian dari pekerjaan, bukan kegagalan melayani. Barang yang asal-usulnya mencurigakan — fasilitas umum, kabel, besi proyek, barang yang penjualnya tidak bisa menjelaskan dari mana — ditolak dengan sopan, karena membeli barang curian bisa menyeret lapak ke masalah hukum dan menghilangkan izin lingkungan yang susah didapat.",
       "Limbah berbahaya juga bukan dagangan lapak umum: bahan kimia, oli bekas dalam jumlah besar tanpa jalur resmi, baterai dan aki rusak bocor, serta barang berbau menyengat atau terkontaminasi. Bila pengepulmu menerima kategori khusus seperti aki utuh atau jelantah, ikuti syarat penyimpanannya; bila tidak ada jalurnya, tolak."
      ],
      "bullets": [
       "Tolak: barang diduga curian/fasilitas umum, limbah B3 dan bahan kimia, barang terkontaminasi berat.",
       "Hargai rendah atau minta dibersihkan dulu: kardus basah, botol berisi sisa minuman/tanah, besi penuh tanah dan beton menempel.",
       "Sampaikan alasan penolakan singkat dan sopan; penjual yang ditolak baik-baik hari ini bisa kembali membawa barang yang benar besok."
      ]
     },
     {
      "heading": "Padatkan supaya ongkos angkut tidak memakan selisih",
      "paragraphs": [
       "Kardus dan botol plastik itu ringan tapi makan tempat: kendaraan penuh sebelum beratnya tercapai, sehingga ongkos angkut per kilo jadi mahal. Melipat dan mengikat kardus, memipihkan botol, dan mengarungkan plastik per jenis menaikkan kilo per trip — ongkos yang sama dibagi kilo yang lebih banyak.",
       "Uji satu muatan campuran: timbang sebelum pilah, pilah dan padatkan, lalu hitung nilai akhirnya per jenis sesudah ongkos. Uji sederhana ini menunjukkan jenis mana yang layak dibeli di lapakmu dan mana yang selisihnya habis di ongkos, jauh lebih jujur daripada perkiraan."
      ],
      "bullets": [
       "Kardus dilipat rata dan diikat per bundel; botol dipipihkan dan dikarungkan per warna/jenis sesuai permintaan pengepul.",
       "Susun muatan kendaraan dari yang berat di bawah, ringan di atas; barang tajam tidak menghadap keluar.",
       "Catat kilo per trip dan ongkos tripnya; ongkos per kilo adalah angka yang masuk hitungan selisih bersih Bab 1."
      ],
      "note": "Dokumen bab ini: Standar Pilah Rosok per Kategori — tempel di area pilah dan pakai melatih pekerja baru."
     }
    ],
    "documents": [
     "standar-pilah-rosok"
    ],
    "checklist": [
     "Buat patokan grade dan harga untuk tiap jenis barang",
     "Tulis daftar barang yang ditolak atau dihargai rendah",
     "Susun area pilah per jenis supaya tidak tercampur lagi",
     "Uji pilah satu muatan campuran dan hitung nilai akhirnya",
     "Foto contoh grade tiap jenis dan tempel di area pilah sebagai patokan pekerja"
    ]
   },
   {
    "title": "Timbang Transparan & Catatan Masuk",
    "subtitle": "Kalibrasi timbangan, nota beli, dan asal barang",
    "summary": "Kepercayaan penjual dibangun di timbangan: berat yang terlihat, harga per kilo yang jelas, dan nota yang rapi. Bab ini mengatur cara menimbang di depan penjual, mencatat barang masuk di aplikasi Rosok, dan menanyakan asal barang yang mencurigakan sebelum dibeli.",
    "sections": [
     {
      "heading": "Timbang di depan penjual, sebutkan angkanya",
      "paragraphs": [
       "Urutan terima yang benar: sapa penjual, tanyakan jenis barangnya, pilah kasar per kategori, lalu timbang per kategori di depan penjual. Sebutkan berat dan harga per kilo hari ini sebelum menghitung total, dan tunjukkan papan harga bila penjual ragu. Harga yang sudah disepakati sebelum timbang tidak diubah sesudah barang tertimbang.",
       "Potongan karena kotoran, air, atau tanah menempel disampaikan terbuka sebelum total dihitung, bukan diam-diam dikurangkan dari berat. Penjual yang merasa potongannya dijelaskan akan kembali; penjual yang merasa ditipu akan bercerita ke tetangganya."
      ],
      "bullets": [
       "Area timbang bebas tumpukan; barang yang sudah ditimbang langsung masuk bak kategorinya.",
       "Berat karung/wadah dikurangkan terbuka (tara) dan disebutkan, bukan dianggap berat barang.",
       "Total dihitung di depan penjual: kilo x harga per kilo per kategori, lalu dijumlah.",
       "Bayar tunai/transfer saat itu juga dan beri nota; tempo hanya bila disepakati dan dicatat."
      ]
     },
     {
      "heading": "Kalibrasi: timbangan yang meleset memakan dua arah",
      "paragraphs": [
       "Timbangan yang membaca terlalu berat membuatmu membayar barang yang tidak ada; terlalu ringan membuat penjual merasa dicurangi dan pengepul menemukan selisih saat kamu menjual. Uji timbangan secara berkala dengan beban patokan yang beratnya diketahui — misalnya jerigen air terukur atau beban besi yang sudah ditimbang di tempat lain — dan catat hasilnya.",
       "Timbangan yang sering dikomplain, jarumnya tidak kembali ke nol, atau hasil ujinya meleset jauh harus diperbaiki atau diganti, bukan diakali. Biaya timbangan baru lebih murah daripada kehilangan pemasok satu lingkungan."
      ],
      "bullets": [
       "Cek nol sebelum tiap sesi timbang dan sesudah timbangan dipindah/dijatuhkan.",
       "Uji beban patokan minimal seminggu sekali; tulis tanggal, beban uji, dan hasil bacaan.",
       "Letakkan timbangan di permukaan rata dan keras; tanah miring mengubah bacaan.",
       "Komplain timbangan dicatat: tanggal, penjual, kategori, penyelesaian. Pola komplain adalah tanda kalibrasi ulang."
      ]
     },
     {
      "heading": "Nota beli dan catatan masuk di aplikasi Rosok",
      "paragraphs": [
       "Setiap pembelian dicatat: tanggal, penjual, kategori, berat, harga per kilo, dan total bayar. Nota untuk penjual dan catatan lapak isinya sama. Di aplikasi Rosok, harga beli per jenis diisi mengikuti papan harga hari itu, sehingga timbangan masuk-keluar dan stok lapak terbaca dari satu tempat, bukan dari ingatan.",
       "Catatan masuk yang rapi menjawab tiga pertanyaan penting kapan pun: berapa kilo masuk hari ini, berapa modal tunai yang sudah keluar, dan jenis apa yang stoknya menumpuk. Tanpa catatan, ketiga jawaban itu tebakan — dan keputusan membeli berikutnya ikut menebak."
      ],
      "bullets": [
       "Format nota tetap: jenis, berat, harga per kilo, total, tanggal, nama lapak dan WA.",
       "Harga beli di aplikasi diperbarui pada hari yang sama saat papan harga berubah.",
       "Akhir hari cocokkan: total kilo masuk, total uang keluar, dan sisa modal tunai harus nyambung dengan catatan.",
       "Uji alur ini pada lima transaksi pertama; perbaiki formatnya sebelum volume besar datang."
      ]
     },
     {
      "heading": "Menanyakan asal barang yang mencurigakan",
      "paragraphs": [
       "Barang bernilai yang datang tanpa cerita jelas — kabel tembaga potongan baru, besi proyek, tutup gorong-gorong, rambu, atau barang fasilitas umum — wajib ditanyakan asal-usulnya sebelum ditimbang. Penjual yang sah biasanya bisa menjelaskan dengan tenang: bongkaran rumahnya, sisa proyeknya, atau barang bengkelnya.",
       "Bila jawabannya berputar-putar atau barangnya jelas milik umum, tolak dengan sopan dan jangan ditawar. Harga murah dari barang bermasalah tidak sebanding dengan risiko hukum, penyitaan stok, dan hilangnya kepercayaan lingkungan serta aparat setempat pada lapakmu."
      ],
      "bullets": [
       "Tanya asal barang untuk kategori bernilai dan barang yang tidak wajar dibawa warga biasa.",
       "Catat identitas penjual untuk transaksi bernilai besar sesuai aturan lapakmu; sampaikan alasannya dengan sopan.",
       "Pekerja tidak boleh menerima barang mencurigakan di luar sepengetahuan pemilik — aturan ini ditulis, bukan sekadar diucapkan.",
       "Bila ragu, tunda keputusan dan hubungi pemilik lapak; barang yang ditunda sehari lebih baik daripada masalah bertahun-tahun."
      ],
      "note": "Dokumen bab ini: SOP Terima & Timbang Barang Rosok dan Papan Harga Beli Harian Rosok."
     }
    ],
    "documents": [
     "sop-terima-timbang-rosok",
     "papan-harga-beli-rosok"
    ],
    "checklist": [
     "Kalibrasi dan uji timbangan dengan beban patokan",
     "Buat format nota beli: jenis, berat, harga per kilo, total",
     "Aktifkan aplikasi Rosok dan isi harga beli per jenis",
     "Uji nota dan catatan aplikasi Rosok pada 5 transaksi pertama lalu cocokkan kasnya"
    ]
   },
   {
    "title": "Simpan, Padatkan & Jual ke Pengepul",
    "subtitle": "Stok maksimum, ongkos angkut, dan timing harga",
    "summary": "Stok yang menumpuk terlalu lama mengunci modal dan berisiko turun harga. Bab ini mengatur batas stok per jenis sebelum diangkut, cara memadatkan dan memuat barang, negosiasi dengan pengepul, serta membaca kapan menjual sekarang lebih baik daripada menunggu harga naik.",
    "sections": [
     {
      "heading": "Stok maksimum per jenis, bukan menunggu lapak penuh",
      "paragraphs": [
       "Tiap jenis punya batas stok sebelum dijual: cukup untuk memenuhi minimal muatan pengepul dan mengisi kendaraan secara efisien, tapi tidak lebih lama dari modal tunaimu sanggup menunggu. Kardus dan plastik mencapai batas tempat lebih dulu; besi dan logam mencapai batas nilai modal lebih dulu.",
       "Stok yang melewati batas menimbulkan tiga masalah sekaligus: modal terkunci sehingga tidak bisa membeli barang baru, risiko harga pengepul turun saat barang belum terjual, dan lapak penuh sehingga memilah dan menimbang jadi kacau. Batas stok ditulis per jenis dalam kilo dan ditempel di area simpan."
      ],
      "bullets": [
       "Tetapkan stok maksimum dan target hari jual per jenis; jenis yang mencapai batas dijadwalkan angkut minggu itu.",
       "Kardus/kertas disimpan beratap dan tidak menyentuh tanah basah; logam bernilai terkunci; barang berat ditumpuk stabil.",
       "Jalan masuk, area timbang, dan akses kendaraan selalu bebas tumpukan, termasuk saat stok sedang banyak.",
       "Bila satu jenis menumpuk tanpa jadwal jual, perlambat pembelian jenis itu sampai stok berkurang — sampaikan ke pemasok dengan jujur."
      ]
     },
     {
      "heading": "Menjual ke pengepul: harga, timbangan, dan ongkos dibaca bersama",
      "paragraphs": [
       "Harga tertinggi belum tentu hasil bersih tertinggi. Bandingkan dua pengepul dari empat hal: harga per jenis hari itu, siapa menanggung ongkos angkut, selisih timbangan yang biasa terjadi, dan kecepatan pembayaran. Pengepul yang harganya sedikit lebih rendah tapi menjemput dan membayar tunai saat bongkar bisa memberi hasil bersih dan perputaran modal yang lebih baik.",
       "Sebelum berangkat, timbang stok per kategori di lapak dan catat di Formulir Jual ke Pengepul. Sesudah bongkar, catat berat versi pengepul dan harga yang dipakai. Selisih berat per kategori dicatat persennya; selisih besar yang berulang ditanyakan penyebabnya baik-baik, dan menjadi bahan memilih pengepul berikutnya."
      ],
      "bullets": [
       "Konfirmasi harga dan jadwal bongkar lewat WA sebelum muatan berangkat; harga yang disepakati dicatat tanggalnya.",
       "Muat per kategori terpisah supaya penimbangan di pengepul tidak dicampur dan dipotong.",
       "Catat total penjualan, biaya angkut, dan diterima bersih; angka bersih inilah yang kembali ke modal tunai.",
       "Harga pengepul terakhir per kategori menjadi dasar papan harga beli berikutnya di lapakmu."
      ]
     },
     {
      "heading": "Kapan menjual sekarang, kapan menunggu",
      "paragraphs": [
       "Menunggu harga naik adalah spekulasi dengan modal berputar. Ia hanya masuk akal bila stokmu belum mencapai batas, modal tunai masih cukup untuk tetap membeli, dan ada tanda harga memang bergerak naik dari pengepul — bukan sekadar harapan. Di luar itu, menjual pada jadwal menjaga uang berputar dan lapak tetap bisa membeli.",
       "Sebaliknya saat harga sedang turun, aturan yang ditulis sebelumnya menolongmu mengambil keputusan tanpa panik: batas hari simpan maksimum dan batas rugi per kilo yang masih diterima. Stok yang dibeli pada harga lama kadang harus dijual rugi kecil supaya modal kembali berputar, daripada ditahan sampai ruginya membesar dan lapak berhenti membeli."
      ],
      "bullets": [
       "Tulis aturan jual saat harga turun sebelum kejadian: batas hari simpan dan batas rugi per kilo per jenis utama.",
       "Jangan menaikkan harga beli ke warga hanya karena berharap harga pengepul naik; harga beli mengikuti harga pengepul yang sudah terkonfirmasi.",
       "Turunkan papan harga beli pada hari yang sama saat harga pengepul turun, dan umumkan alasannya singkat di status WA.",
       "Catat selisih harga beli–jual tiap penjualan; kategori yang marginnya tipis sesudah angkut dievaluasi: naikkan pilahan, cari pengepul lain, atau kurangi pembelian."
      ]
     },
     {
      "heading": "Keselamatan simpan dan muat",
      "paragraphs": [
       "Tumpukan kardus dan plastik adalah bahan bakar: jauhkan dari kompor, rokok, dan percikan alat potong, dan sediakan alat pemadam sederhana yang diketahui semua pekerja. Barang tajam seperti seng dan kaca pecah disimpan tidak menghalangi jalan dan ditangani dengan sarung tangan.",
       "Memuat barang berat dikerjakan berpasangan dengan teknik angkat yang benar; besi panjang diikat supaya tidak bergeser di jalan. Anak kecil tidak bermain di area tumpukan dan timbangan. Lapak yang aman adalah syarat izin lingkunganmu bertahan, bukan sekadar urusan kerapian."
      ],
      "bullets": [
       "Periksa tumpukan miring, karung robek, dan genangan air setiap tutup lapak.",
       "Alat potong dan magnet disimpan di tempat tetap, tidak berserakan di tumpukan.",
       "Bersihkan paku, kaca pecah, dan tumpahan oli dari area kerja setiap hari.",
       "Kunci logam bernilai, timbangan, dan modal tunai saat lapak tutup; catat siapa pemegang kuncinya."
      ],
      "note": "Dokumen bab ini: SOP Simpan Barang & Keselamatan Lapak dan Formulir Jual ke Pengepul & Selisih Timbangan."
     }
    ],
    "documents": [
     "sop-simpan-keselamatan-lapak",
     "formulir-jual-pengepul"
    ],
    "checklist": [
     "Tetapkan stok maksimum per jenis sebelum dijual ke pengepul",
     "Bandingkan harga dan syarat angkut 2 pengepul besar",
     "Catat selisih harga beli–jual tiap penjualan ke pengepul",
     "Tulis aturan jual saat harga turun: batas hari simpan dan batas rugi per kilo yang diterima"
    ]
   },
   {
    "title": "Kas, Risiko, Keamanan & SDM Lapak",
    "subtitle": "Modal berputar, barang curian, APD, dan mengelola pekerja lapak",
    "summary": "Risiko rosok bukan cuma harga turun: barang curian yang ikut terbeli, kecelakaan kerja saat memotong besi, dan tumpukan kardus-plastik yang mudah terbakar. Bab ini mengatur pengendalian kas harian, penolakan barang mencurigakan, alat pelindung diri, dan keamanan lapak, sekaligus manajemen SDM-nya: pembagian peran penimbang–pekerja pilah–pekerja angkut/jemput, upah per hari atau per kilo pilah bersih, pelatihan grade dan keselamatan, penilaian dari kilo terpilah dan selisih timbangan, sampai serah terima stok dan modal tunai bila pekerja berhenti. Alat kerjanya dokumen Catatan Modal Tunai & Pembelian Harian dan tiga dokumen SDM yang dirujuk bab ini.",
    "sections": [
     {
      "heading": "Kas harian: modal berputar harus bisa dihitung tiap tutup lapak",
      "paragraphs": [
       "Setiap akhir hari, tiga angka harus nyambung: modal tunai awal, total keluar untuk membeli barang dan ongkos, dan sisa modal tunai akhir. Penjualan ke pengepul yang masuk hari itu dicatat terpisah sebagai modal yang kembali, bukan dicampur ke uang pribadi pemilik.",
       "Kekurangan modal karena stok belum terjual adalah hal biasa dalam usaha ini; yang berbahaya adalah kekurangan yang tidak tercatat. Suntikan uang pribadi dicatat sebagai suntikan, pengambilan pemilik dicatat sebagai gaji/prive, dan pembelian besar di atas batas yang kamu tetapkan hanya dilakukan bila harga pengepul dan jadwal jualnya sudah jelas."
      ],
      "bullets": [
       "Rekap harian: kilo masuk, uang keluar beli, ongkos jemput/angkut, upah, sisa modal tunai.",
       "Modal beli, kas operasional, dan uang pribadi dipisah tempat dan catatannya.",
       "Selisih kas yang tidak ketemu penyebabnya dicatat apa adanya hari itu juga, bukan ditutup diam-diam.",
       "Batas stok saat harga pengepul turun (Bab 6) adalah alat pengendali kas, bukan hanya aturan gudang."
      ]
     },
     {
      "heading": "Risiko utama lapak dan pengendalinya",
      "paragraphs": [
       "Empat risiko yang paling sering menghabiskan lapak kecil: harga pengepul turun saat stok menumpuk, barang curian ikut terbeli, kecelakaan kerja, dan kebakaran tumpukan. Keempatnya dikendalikan dengan aturan tertulis yang sederhana, bukan dengan keberanian.",
       "Harga turun dikendalikan batas stok dan papan harga yang cepat diperbarui. Barang curian dikendalikan pertanyaan asal barang dan keberanian menolak. Kecelakaan dikendalikan APD, kerja berpasangan untuk potong besi dan angkut berat, serta area kerja yang bersih. Kebakaran dikendalikan jarak tumpukan dari sumber api dan alat pemadam yang siap."
      ],
      "bullets": [
       "APD dasar selalu tersedia dan dipakai: sarung tangan kerja, sepatu tertutup/boots, masker debu saat pilah kering.",
       "Luka kecil langsung dibersihkan dan ditutup; kotak P3K diketahui tempatnya oleh semua pekerja.",
       "Aturan menolak barang mencurigakan berlaku juga saat pemilik tidak di lapak; pekerja berhak menolak tanpa dimarahi.",
       "Legalitas dasar diurus sejak awal: NIB lewat OSS dengan KBLI yang sesuai kegiatan nyata (perdagangan besar barang bekas/scrap atau pemulihan material — cek kode yang berlaku di OSS saat mendaftar), izin lingkungan setempat, dan aturan daerah soal lapak/TPS. Kode dan syarat bisa berubah; yang ditampilkan OSS dan dinas setempat adalah patokannya."
      ]
     },
     {
      "heading": "Manajemen SDM: orang lapak menentukan grade dan keselamatan",
      "paragraphs": [
       "Nilai barang rosok ditentukan tangan yang memilah dan kejujuran yang menimbang. Pembagian perannya ditulis memakai dokumen Uraian Tugas & Pembagian Peran Agen Rosok & Bank Sampah:"
      ],
      "bullets": [
       "Pemilik/penimbang utama menentukan harga beli dari harga pengepul, memegang modal tunai, menimbang dan membayar penjual, dan memutuskan kapan menjual ke pengepul.",
       "Pekerja pilah memilah per kategori dan grade, memisahkan kontaminasi, memadatkan kardus/plastik, dan menjaga stok per jenis tidak tercampur lagi.",
       "Pekerja angkut & jemput menjalankan rute ke bengkel/warung/warga dan bongkar muat penjualan ke pengepul; admin bank sampah mencatat setoran dan saldo nasabah bila ada.",
       "Pekerja tidak membeli di luar harga papan dan tidak menerima barang yang asal-usulnya mencurigakan — aturan ini melindungi lapak dari barang curian."
      ]
     },
     {
      "heading": "Upah, pelatihan, penilaian & serah terima",
      "bullets": [
       "Upah ditulis di dokumen Jadwal Kerja, Upah & Bonus Agen Rosok & Bank Sampah: harian atau per kilo terpilah bersih, supaya kecepatan memilah tidak menurunkan grade dan harga jual ke pengepul. Upah pekerja tetap dimasukkan ke biaya tetap pada hitungan BEP Bab 2; upah per kilo pilah masuk ongkos per kilo pada selisih bersih Bab 1 — jangan dihitung dua kali dan jangan hilang dari keduanya.",
       "Bonus dari ukuran yang bisa dicek: kilo terpilah bersih mencapai target, selisih timbangan dengan pengepul kecil, tidak ada kecelakaan kerja, dan tidak ada komplain timbangan dari penjual.",
       "Pekerja baru dilatih memakai Checklist Pelatihan, Penilaian & Serah Terima Agen Rosok & Bank Sampah: standar pilah per kategori, SOP terima dan timbang, keselamatan lapak dan APD, papan harga beli, dan formulir nasabah bank sampah.",
       "Pekerjaan potong besi dan angkut berat tidak dikerjakan sendirian; penilaian mencakup kilo terpilah, kontaminasi yang ditemukan pengepul, kepatuhan APD, dan komplain penjual.",
       "Bila pekerja berhenti, stok per jenis dan titipan nasabah dihitung bersama, modal tunai direkap, kunci dan alat dikembalikan, dan upah terakhir dicatat tanda terimanya."
      ],
      "note": "Dokumen yang dipakai di bab ini: Catatan Modal Tunai & Pembelian Harian, Uraian Tugas & Pembagian Peran Agen Rosok & Bank Sampah, Jadwal Kerja, Upah & Bonus Agen Rosok & Bank Sampah, dan Checklist Pelatihan, Penilaian & Serah Terima Agen Rosok & Bank Sampah."
     }
    ],
    "documents": [
     "catatan-modal-tunai-rosok",
     "uraian-tugas-rosok",
     "jadwal-upah-rosok",
     "pelatihan-penilaian-serah-terima-rosok"
    ],
    "checklist": [
     "Buat rekap kas beli–jual harian dan pisahkan modal tunai",
     "Tulis aturan menolak barang yang asal-usulnya mencurigakan",
     "Siapkan APD dasar dan penataan stok yang aman dari api",
     "Tentukan batas stok saat harga pengepul sedang turun",
     "Susun pembagian peran, jadwal & upah pekerja memakai dokumen SDM bab ini"
    ]
   },
   {
    "title": "Target 90 Hari & Naik Kelas",
    "subtitle": "Kilo per hari, margin per kilo, dan pemasok tetap",
    "summary": "Tiga bulan pertama membuktikan volume dan selisih harga cukup menghidupi lapak. Bab penutup ini menyusun target kilo per hari, membaca margin per kilo per jenis, dan patokan data untuk naik kelas: kendaraan sendiri, lapak lebih besar, atau langsung menjual ke pabrik.",
    "sections": [
     {
      "heading": "Target 30/60/90 hari yang diukur dari catatan, bukan perasaan",
      "paragraphs": [
       "Tiga puluh hari pertama membuktikan alur: timbangan dipercaya, pilahan rapi, stok terjual ke pengepul, dan kas harian nyambung. Target kilonya boleh di bawah titik impas — yang dinilai adalah alurnya jalan dan pemasok mulai kembali.",
       "Hari ke-60 volume seharusnya mendekati BEP biaya tetap saja dari hitunganmu sendiri, dan hari ke-90 mendekati BEP + gaji pemilik. Pada contoh panduan ini dua label itu ±48 kg/hari dan ±144 kg/hari (26 hari buka, sisa Rp1.200/kg); angka kartu ±150 kg/hari adalah target aman label kedua. Targetmu mengikuti sisa per kilo dan biaya tetapmu sendiri, bukan meniru contoh."
      ],
      "bullets": [
       "Tulis target kilo masuk per hari untuk 30/60/90 hari, beserta target pemasok tetapnya.",
       "Nilai tiap tahap dari catatan: kilo masuk, selisih bersih per kilo, selisih timbangan pengepul, komplain penjual.",
       "Bila volume naik tapi selisih per kilo menipis, yang diperbaiki harga beli dan pilahan dulu, bukan menambah lahan.",
       "Bila selisih sehat tapi volume kurang, yang diperbaiki rute jemput dan pemasok tetap, bukan menurunkan harga beli membabi buta."
      ]
     },
     {
      "heading": "Membaca margin per jenis dan memilih fokus",
      "paragraphs": [
       "Sesudah beberapa kali penjualan ke pengepul, kamu punya data margin per jenis yang nyata: jenis mana selisih bersihnya paling tebal, mana yang habis di ongkos, dan mana yang paling sering dipotong pengepul karena kontaminasi. Fokus pembelian dan jemput digeser ke jenis yang sehat di daerahmu — bisa jadi besi di kawasan bengkel, kardus di kawasan toko, atau botol di kawasan kos dan warung makan.",
       "Jenis yang marginnya tipis tidak selalu harus dibuang: ia bisa menjadi penarik pemasok yang juga membawa jenis bernilai, atau pengisi muatan kendaraan yang tetap berangkat. Keputusan itu diambil dari angka gabungan per pemasok dan per trip, bukan dari satu jenis saja."
      ],
      "bullets": [
       "Urutkan jenis dari selisih bersih per kilo dan total selisih per bulan; dua urutan itu bisa beda pemenangnya.",
       "Jenis bervolume besar berselisih tipis tetap berguna bila ongkos angkut per kilonya rendah dan perputarannya cepat.",
       "Hentikan atau batasi jenis yang berulang kali rugi sesudah ongkos, dan sampaikan ke pemasok sebelum mereka datang membawa barangnya."
      ]
     },
     {
      "heading": "Balik modal: rentang skenario, bukan tanggal yang dijanjikan",
      "paragraphs": [
       "Kartu katalog menyebut balik modal 4–8 bulan. Angka itu rentang skenario naik bertahap, bukan janji dan bukan hasil langsung preset kalkulator. Preset kalkulator pada target penuh 200 kg/hari sejak hari pertama, 30 hari sebulan, memberi laba Rp5,7 juta/bulan sebelum gaji pemilik — membagi modal contoh Rp10 juta dengan angka itu menghasilkan ±1,8 bulan, tapi skenario itu mengandaikan volume penuh dan harga stabil sejak hari pertama, yang jarang terjadi di lapak baru.",
       "Skenario yang lebih membumi dengan contoh yang sama (26 hari buka, sisa Rp1.200/kg): bulan pertama ±120 kg/hari dengan gaji pemilik contoh diambil Rp1,5 juta menyisakan ±Rp744 ribu untuk balik modal; bulan ke-2–3 ±160 kg/hari dengan gaji contoh Rp2,5 juta menyisakan ±Rp992 ribu/bulan; mulai bulan ke-4 ±200 kg/hari dengan gaji contoh penuh Rp3 juta menyisakan ±Rp1,74 juta/bulan. Dengan laju itu modal contoh Rp10 juta kembali sekitar bulan ke-7 — di dalam rentang kartu. Modal awal lebih kecil, sisa per kilo lebih tebal, atau volume lebih cepat naik menggesernya ke ujung awal rentang; harga turun, stok menumpuk, atau volume lambat menggesernya keluar rentang. Hitung skenariomu sendiri di worksheet dari angka lapakmu."
      ],
      "bullets": [
       "Balik modal dihitung dari sisa sesudah biaya tetap dan gaji pemilik yang benar-benar diambil, bukan dari omzet.",
       "Kenaikan volume bertahap dan gaji pemilik bertahap adalah asumsi skenario; tulis asumsimu supaya bisa dievaluasi.",
       "Uang balik modal yang terkumpul dipisah dari modal berputar; jangan habis untuk stok spekulasi menunggu harga naik."
      ]
     },
     {
      "heading": "Naik kelas berdasarkan patokan data",
      "paragraphs": [
       "Naik kelas yang sehat urutannya: perbanyak pemasok tetap dan rute jemput, rapikan pilahan sampai selisih timbangan pengepul kecil, baru kendaraan sendiri, lahan lebih besar, atau menjual lebih dekat ke pabrik. Melompat ke kendaraan dan lahan besar sebelum volume terbukti hanya menaikkan biaya tetap dan titik impasmu.",
       "Patokan data sebelum investasi besar: volume kilo per hari bertahan di atas BEP + gaji pemilik selama beberapa bulan, selisih bersih per kilo stabil, dan modal berputar tidak pernah kosong saat pemasok datang. Bila tiga hal itu belum terbukti, investasi berikutnya adalah waktu untuk rute dan pilahan, bukan aset."
      ],
      "bullets": [
       "Kendaraan sendiri layak dipertimbangkan bila ongkos sewa/jemput per bulan mendekati cicilan + operasionalnya dan tripnya terjadwal penuh.",
       "Lahan lebih besar layak bila stok maksimum tercapai terus dan penjualan ke pengepul tertahan tempat, bukan tertahan modal.",
       "Menjual langsung ke pabrik/agregator besar butuh volume tonase, grade konsisten, dan dokumen usaha yang rapi; siapkan ketiganya sebelum mengejar harganya.",
       "Bank sampah nasabah yang bertumbuh adalah aset kepercayaan: jaga saldo dan jadwal setornya seketat kas lapak."
      ],
      "note": "Dokumen bab ini: Formulir Jual ke Pengepul & Selisih Timbangan dan Formulir Nasabah Bank Sampah. Rekomendasi final worksheet bab ini merangkum BEP dua label dan skenario balik modal dari angkamu sendiri."
     }
    ],
    "documents": [
     "formulir-jual-pengepul",
     "formulir-nasabah-bank-sampah"
    ],
    "checklist": [
     "Tulis target kilo masuk per hari 30/60/90 hari",
     "Review margin per kilo dan jenis barang paling menguntungkan",
     "Tentukan patokan data sebelum investasi kendaraan atau lapak baru",
     "Hitung ulang BEP dua label dan balik modal dari angka worksheet-mu sendiri"
    ]
   }
  ],
  "worksheet": [
   [
    {
     "checklistIndex": 0,
     "hint": "Tulis jenis yang benar-benar diterima pengepul terdekatmu, termasuk yang ditolak. Jangan menyalin daftar dari internet.",
     "fields": [
      {
       "key": "jenis_diterima_pengepul",
       "label": "Jenis barang yang diterima pengepul terdekat",
       "type": "textarea",
       "placeholder": "Contoh:\nBesi tebal, besi tipis/seng, kardus, kertas, botol PET bening, plastik keras, aluminium",
       "required": true
      },
      {
       "key": "jenis_ditolak_pengepul",
       "label": "Jenis yang ditolak / syarat kebersihannya",
       "type": "textarea",
       "placeholder": "Contoh: kresek kotor ditolak; kardus basah dihargai grade bawah",
       "required": true
      },
      {
       "key": "pengepul_terdekat",
       "label": "Nama + lokasi + WA pengepul terdekat",
       "type": "text",
       "placeholder": "Tulis nama pengepul, alamat singkat, nomor WA penanggung jawab harga",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Harga jual ke pengepul per jenis, lengkap dengan tanggal kamu menanyakannya. Harga tanpa tanggal cepat menyesatkan.",
     "fields": [
      {
       "key": "harga_pengepul_per_jenis",
       "label": "Harga jual ke pengepul per jenis (Rp/kg)",
       "type": "textarea",
       "placeholder": "Satu baris satu jenis dari surveimu:\nBesi tebal — Rp..../kg\nKardus — Rp..../kg\nBotol PET bening — Rp..../kg",
       "required": true
      },
      {
       "key": "tanggal_harga_pengepul",
       "label": "Tanggal harga pengepul itu berlaku",
       "type": "text",
       "placeholder": "Contoh: 12 Desember 2026, ditanya langsung di lapak pengepul",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "hint": "Harga beli ke warga selalu di bawah harga pengepul, dengan jarak untuk ongkos dan risiko harga turun.",
     "fields": [
      {
       "key": "harga_beli_per_jenis",
       "label": "Harga beli awal per jenis ke warga (Rp/kg)",
       "type": "textarea",
       "placeholder": "Satu baris satu jenis:\nBesi tebal — Rp..../kg\nKardus — Rp..../kg\nBotol PET bening — Rp..../kg",
       "required": true
      },
      {
       "key": "jarak_aman_harga",
       "label": "Jarak aman yang kamu sisakan dari harga pengepul",
       "type": "text",
       "placeholder": "Contoh: minimal Rp500/kg di bawah harga pengepul untuk jenis utama",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "hint": "Dua pengepul dibandingkan dari harga, ongkos angkut, minimal muatan, dan kecepatan bayar — bukan harga saja.",
     "fields": [
      {
       "key": "banding_dua_pengepul",
       "label": "Perbandingan 2 pengepul besar",
       "type": "textarea",
       "placeholder": "Pengepul A: harga..., angkut..., bayar...\nPengepul B: harga..., angkut..., bayar...",
       "required": true
      },
      {
       "key": "pengepul_pilihan_awal",
       "label": "Pengepul pilihan awal + alasannya",
       "type": "text",
       "placeholder": "Contoh: Pengepul A — harga besi sama, mau jemput, bayar tunai saat bongkar",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 4,
     "hint": "Selisih bersih = harga pengepul − harga beli − ongkos per kilo. Contoh panduan: 5.000 − 3.200 − 600 = sisa Rp1.200/kg rata-rata campuran.",
     "fields": [
      {
       "key": "selisih_bersih_per_jenis",
       "label": "Selisih bersih per kilo untuk 5 jenis utama",
       "type": "textarea",
       "placeholder": "Satu baris satu jenis:\nBesi tebal — sisa Rp..../kg\nKardus — sisa Rp..../kg",
       "required": true
      },
      {
       "key": "sisa_rata_rata_per_kg",
       "label": "Sisa rata-rata campuranmu",
       "type": "number",
       "placeholder": "Contoh preset: 1200",
       "unit": "Rp/kg",
       "required": true
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "hint": "Lokasi dinilai dari akses penjual dan kendaraan, atap untuk kardus/kertas, dan izin lingkungan — bukan cuma murah.",
     "fields": [
      {
       "key": "lokasi_lapak_pilihan",
       "label": "Lokasi lapak pilihan + akses kendaraan",
       "type": "textarea",
       "placeholder": "Alamat singkat, jalan masuk pikap/truk kecil bisa atau tidak, jarak ke pemasok utama",
       "required": true
      },
      {
       "key": "izin_lingkungan_lapak",
       "label": "Izin lingkungan/RT-RW dan aturan daerah",
       "type": "text",
       "placeholder": "Sudah ditanyakan ke siapa, hasilnya apa, syaratnya apa",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Timbangan akurat lebih dulu daripada kendaraan sendiri. Catat yang sudah ada dan yang masih harus dibeli.",
     "fields": [
      {
       "key": "alat_awal_dimiliki",
       "label": "Alat awal yang sudah dimiliki",
       "type": "textarea",
       "placeholder": "Contoh: timbangan duduk 100 kg, 6 karung besar, terpal, magnet, sarung tangan",
       "required": true
      },
      {
       "key": "alat_awal_dibeli",
       "label": "Alat awal yang masih harus dibeli + perkiraan harga surveimu",
       "type": "textarea",
       "placeholder": "Tulis alat dan harga yang kamu lihat sendiri, satu baris satu alat",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "hint": "Modal tunai harian = target kilo masuk x harga beli rata-rata. Contoh preset: 200 kg x Rp3.200 = Rp640.000 keluar per hari.",
     "fields": [
      {
       "key": "target_kilo_masuk_harian",
       "label": "Target kilo masuk per hari (awal)",
       "type": "number",
       "placeholder": "Contoh preset: 200",
       "unit": "kg/hari",
       "required": true
      },
      {
       "key": "modal_tunai_harian",
       "label": "Modal tunai beli per hari",
       "type": "number",
       "placeholder": "Contoh preset: 640000",
       "unit": "Rp/hari",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "hint": "Sewa lahan sangat tergantung daerah; bandingkan tiga calon sebelum memutuskan. Sewa besar menaikkan titik impasmu.",
     "fields": [
      {
       "key": "banding_tiga_lahan",
       "label": "Perbandingan 3 calon lahan",
       "type": "textarea",
       "placeholder": "Lahan A: luas..., sewa.../tahun, akses..., atap...\nLahan B: ...\nLahan C: ...",
       "required": true
      },
      {
       "key": "sewa_lahan_per_bulan",
       "label": "Sewa lahan pilihan per bulan",
       "type": "number",
       "placeholder": "Isi dari calon lahan pilihanmu",
       "unit": "Rp/bulan",
       "required": true
      },
      {
       "key": "lama_sewa_lahan",
       "label": "Lama sewa + syarat perpanjangan/kosongkan",
       "type": "text",
       "placeholder": "Contoh: 2 tahun, kenaikan maksimal ....%, kosongkan 1 bulan sesudah tidak diperpanjang"
      }
     ]
    },
    {
     "checklistIndex": 4,
     "hint": "Kartu katalog: modal Rp5–15 juta, contoh hitungan Rp10 juta. Pisahkan modal alat/lahan dari modal tunai berputar.",
     "fields": [
      {
       "key": "rincian_modal_awal",
       "label": "Rincian modal awalmu",
       "type": "textarea",
       "placeholder": "Alat..., deposit/sewa awal..., papan/nota..., cadangan... — totalkan",
       "required": true
      },
      {
       "key": "modal_tunai_berputar",
       "label": "Modal tunai berputar untuk beli barang",
       "type": "number",
       "placeholder": "Contoh alokasi preset: 5000000",
       "unit": "Rp",
       "required": true
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "hint": "Petakan per kelompok: warga, bengkel, warung/toko/kantor, pemulung. Tiap kelompok beda jenis barang dan beda kebutuhan.",
     "fields": [
      {
       "key": "peta_sumber_barang",
       "label": "Peta bengkel, warung, dan usaha penghasil barang bekas sekitar",
       "type": "textarea",
       "placeholder": "Satu baris satu titik: nama tempat — jenis barang utama — perkiraan volume",
       "required": true
      },
      {
       "key": "radius_sumber_barang",
       "label": "Radius sumber barang dari lapak",
       "type": "text",
       "placeholder": "Contoh: mayoritas dalam 3 km, bengkel terjauh 5 km",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Rute terjadwal per area membuat satu trip mengambil banyak titik. Catat ongkos per kilo tiap rute.",
     "fields": [
      {
       "key": "rute_jadwal_jemput",
       "label": "Rute dan jadwal jemput per area",
       "type": "textarea",
       "placeholder": "Contoh:\nSenin & Kamis — area A: bengkel..., warung...\nSelasa & Jumat — area B: ...",
       "required": true
      },
      {
       "key": "minimal_kilo_jemput",
       "label": "Minimal kilo jemput + harga jemput vs antar lapak",
       "type": "text",
       "placeholder": "Contoh: jemput minimal 30 kg; harga jemput Rp..../kg di bawah harga antar lapak",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "hint": "Pemasok tetap adalah volume yang bisa diramalkan. Catat jenis dan volume biasanya, bukan cuma namanya.",
     "fields": [
      {
       "key": "pemasok_tetap",
       "label": "Pemasok tetap + jenis + volume biasanya",
       "type": "textarea",
       "placeholder": "Satu baris satu pemasok: nama — jenis — ±.... kg/minggu",
       "required": true
      },
      {
       "key": "nasabah_bank_sampah",
       "label": "Rencana nasabah/jadwal setor bank sampah (bila ada)",
       "type": "textarea",
       "placeholder": "Jadwal setor, perkiraan nasabah awal, aturan tarik saldo. Kosongkan bila belum menjalankan bank sampah"
      }
     ]
    },
    {
     "checklistIndex": 3,
     "hint": "Alasan pemasok berhenti menjual adalah data perbaikan paling murah: harga kalah, jemput telat, atau kecewa timbangan.",
     "fields": [
      {
       "key": "kunjungan_ulang_pemasok",
       "label": "Jadwal kunjungan ulang + alasan pemasok berhenti",
       "type": "textarea",
       "placeholder": "Nama pemasok — terakhir menjual kapan — alasannya — tindak lanjutmu",
       "required": true
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "hint": "Patokan grade ditulis dari syarat pengepulmu: tebal-tipis besi, bening-warna botol, kering-basah kardus.",
     "fields": [
      {
       "key": "patokan_grade_harga",
       "label": "Patokan grade dan harga tiap jenis",
       "type": "textarea",
       "placeholder": "Satu baris satu grade:\nBesi tebal bersih — Rp..../kg\nBesi tipis/seng — Rp..../kg\nBotol PET bening bersih — Rp..../kg",
       "required": true
      },
      {
       "key": "aturan_potongan_kotor",
       "label": "Aturan potongan barang kotor/basah/tercampur",
       "type": "text",
       "placeholder": "Contoh: kardus basah grade bawah; botol berisi tanah ditiriskan dulu atau ditolak",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Menolak barang bermasalah melindungi lapak: barang diduga curian, fasilitas umum, dan limbah berbahaya tidak dibeli.",
     "fields": [
      {
       "key": "daftar_barang_ditolak",
       "label": "Daftar barang ditolak / dihargai rendah di lapakmu",
       "type": "textarea",
       "placeholder": "Tulis daftarnya dan kalimat penolakan sopan yang dipakai pekerja",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "hint": "Area pilah dan simpan per jenis supaya barang terpilah tidak tercampur lagi. Label: jenis, grade, tanggal.",
     "fields": [
      {
       "key": "denah_area_pilah",
       "label": "Susunan area pilah dan simpan per jenis",
       "type": "textarea",
       "placeholder": "Contoh: depan timbang, tengah pilah, belakang bak berlabel per jenis, pojok terkunci logam bernilai",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "hint": "Uji satu muatan campuran: berat sebelum pilah, hasil per jenis sesudah pilah, nilai akhir sesudah ongkos.",
     "fields": [
      {
       "key": "hasil_uji_pilah",
       "label": "Hasil uji pilah satu muatan campuran",
       "type": "textarea",
       "placeholder": "Berat awal .... kg; hasil per jenis .... kg; nilai akhir Rp....; residu .... kg",
       "required": true
      },
      {
       "key": "jenis_paling_menguntungkan",
       "label": "Jenis paling menguntungkan dari uji pilah",
       "type": "text",
       "placeholder": "Jenis dengan selisih bersih terbesar sesudah ongkos, menurut hasil ujimu",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 4,
     "hint": "Foto contoh grade dari barang lapakmu sendiri, ditempel di area pilah sebagai patokan pekerja baru.",
     "fields": [
      {
       "key": "foto_contoh_grade",
       "label": "Foto contoh grade yang sudah ditempel",
       "type": "textarea",
       "placeholder": "Daftar jenis/grade yang fotonya sudah ditempel dan tanggal ditempelnya",
       "required": true
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "hint": "Uji timbangan dengan beban patokan yang beratnya diketahui; catat tanggal dan hasil bacaannya.",
     "fields": [
      {
       "key": "hasil_uji_timbangan",
       "label": "Hasil uji/kalibrasi timbangan",
       "type": "textarea",
       "placeholder": "Tanggal — beban uji .... kg — bacaan timbangan .... kg — selisih ....",
       "required": true
      },
      {
       "key": "jadwal_uji_timbangan",
       "label": "Jadwal uji timbangan berkala + penanggung jawab",
       "type": "text",
       "placeholder": "Contoh: tiap Senin pagi sebelum buka, oleh pemilik",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Nota beli dan catatan lapak isinya sama: jenis, berat, harga per kilo, total, tanggal.",
     "fields": [
      {
       "key": "format_nota_beli",
       "label": "Format nota beli lapakmu",
       "type": "textarea",
       "placeholder": "Tulis format finalnya: kop nama lapak/WA, kolom jenis-berat-harga-total, tanda tangan",
       "required": true
      },
      {
       "key": "aturan_tara_potongan",
       "label": "Aturan tara wadah dan potongan terbuka",
       "type": "text",
       "placeholder": "Contoh: berat karung dikurangkan dan disebutkan; potongan kotor disampaikan sebelum total",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "hint": "Harga beli per jenis di aplikasi Rosok mengikuti papan harga hari itu, diperbarui pada hari yang sama saat harga berubah.",
     "fields": [
      {
       "key": "harga_beli_di_aplikasi",
       "label": "Harga beli per jenis yang diisi di aplikasi Rosok",
       "type": "textarea",
       "placeholder": "Satu baris satu jenis, sama dengan papan harga hari ini",
       "required": true
      },
      {
       "key": "tanggal_aktivasi_aplikasi",
       "label": "Tanggal aplikasi Rosok mulai dipakai mencatat",
       "type": "text",
       "placeholder": "Contoh: 15 Desember 2026",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "hint": "Lima transaksi pertama adalah uji alur: nota, catatan aplikasi, dan kas harus nyambung.",
     "fields": [
      {
       "key": "hasil_uji_lima_transaksi",
       "label": "Hasil uji 5 transaksi pertama",
       "type": "textarea",
       "placeholder": "Total kilo masuk ...., uang keluar Rp...., cocok dengan kas atau selisihnya berapa",
       "required": true
      },
      {
       "key": "perbaikan_format_catatan",
       "label": "Perbaikan format nota/catatan dari uji itu",
       "type": "text",
       "placeholder": "Apa yang diubah sesudah uji, atau tulis: tidak ada, format sudah pas"
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "hint": "Stok maksimum per jenis dalam kilo, ditempel di area simpan. Batas tempat untuk kardus/plastik, batas nilai untuk logam.",
     "fields": [
      {
       "key": "stok_maksimum_per_jenis",
       "label": "Stok maksimum per jenis sebelum dijual",
       "type": "textarea",
       "placeholder": "Satu baris satu jenis: kardus maks .... kg, besi maks .... kg, botol maks .... kg",
       "required": true
      },
      {
       "key": "target_hari_jual",
       "label": "Target hari jual ke pengepul",
       "type": "text",
       "placeholder": "Contoh: tiap Rabu dan Sabtu, atau saat satu jenis mencapai batasnya",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Bandingkan harga, ongkos angkut, selisih timbangan, dan kecepatan bayar. Harga tertinggi belum tentu bersih tertinggi.",
     "fields": [
      {
       "key": "banding_syarat_pengepul",
       "label": "Perbandingan harga dan syarat angkut 2 pengepul",
       "type": "textarea",
       "placeholder": "Pengepul A: harga..., angkut..., bayar...\nPengepul B: harga..., angkut..., bayar...",
       "required": true
      },
      {
       "key": "ongkos_angkut_per_trip",
       "label": "Ongkos angkut per trip + kilo per trip",
       "type": "text",
       "placeholder": "Contoh: Rp150.000/trip untuk ±500 kg = Rp300/kg",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "hint": "Catat tiap penjualan: berat lapak, berat pengepul, harga, ongkos, diterima bersih, selisih per kilo.",
     "fields": [
      {
       "key": "catatan_penjualan_pengepul",
       "label": "Catatan penjualan ke pengepul terakhir",
       "type": "textarea",
       "placeholder": "Tanggal — kategori — berat lapak .... kg — berat pengepul .... kg — harga Rp..../kg — bersih Rp....",
       "required": true
      },
      {
       "key": "selisih_timbangan_pengepul",
       "label": "Selisih timbangan lapak vs pengepul",
       "type": "text",
       "placeholder": "Contoh: selisih 1,5% di kardus, 0,5% di besi; penyebabnya ...",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "hint": "Aturan jual saat harga turun ditulis sebelum kejadian, supaya keputusan tidak diambil panik.",
     "fields": [
      {
       "key": "aturan_jual_harga_turun",
       "label": "Aturan jual saat harga pengepul turun",
       "type": "textarea",
       "placeholder": "Batas hari simpan .... hari; batas rugi diterima Rp..../kg; papan harga beli diturunkan hari yang sama",
       "required": true
      },
      {
       "key": "batas_stok_harga_turun",
       "label": "Batas stok khusus saat harga sedang turun",
       "type": "text",
       "placeholder": "Contoh: stok besi maksimal separuh batas normal selama harga turun",
       "required": true
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "hint": "Rekap harian: kilo masuk, uang keluar beli, ongkos, upah, sisa modal tunai. Tiga angka kas harus nyambung tiap tutup lapak.",
     "fields": [
      {
       "key": "format_rekap_kas_harian",
       "label": "Format rekap kas beli–jual harianmu",
       "type": "textarea",
       "placeholder": "Kolom yang kamu pakai tiap tutup lapak, dan siapa yang mengisi/memeriksa",
       "required": true
      },
      {
       "key": "batas_pembelian_besar",
       "label": "Batas pembelian besar yang butuh harga + jadwal jual jelas",
       "type": "number",
       "placeholder": "Contoh: 1000000",
       "unit": "Rp",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Aturan menolak barang mencurigakan berlaku juga saat pemilik tidak di lapak; pekerja berhak menolak tanpa dimarahi.",
     "fields": [
      {
       "key": "aturan_tolak_barang_mencurigakan",
       "label": "Aturan menolak barang asal-usul mencurigakan",
       "type": "textarea",
       "placeholder": "Pertanyaan asal barang, kategori yang wajib ditanya, dan kalimat penolakannya",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "hint": "APD dasar dan penataan stok jauh dari api adalah syarat keselamatan dan izin lingkungan bertahan.",
     "fields": [
      {
       "key": "apd_dan_keamanan_lapak",
       "label": "APD dasar + penataan stok aman dari api",
       "type": "textarea",
       "placeholder": "APD yang tersedia, letak pemadam/P3K, jarak tumpukan kardus-plastik dari sumber api",
       "required": true
      },
      {
       "key": "pemegang_kunci_lapak",
       "label": "Pemegang kunci lapak, logam bernilai, dan modal tunai",
       "type": "text",
       "placeholder": "Nama pemegang kunci utama dan cadangan",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "hint": "Batas stok saat harga turun adalah alat pengendali kas: modal tidak terkunci di stok yang nilainya menyusut.",
     "fields": [
      {
       "key": "batas_stok_saat_harga_turun",
       "label": "Batas stok saat harga pengepul sedang turun",
       "type": "textarea",
       "placeholder": "Per jenis utama: batas kilo dan batas hari simpan selama harga turun",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 4,
     "hint": "Peran penimbang, pekerja pilah, angkut/jemput, dan admin bank sampah ditulis memakai dokumen SDM bab ini.",
     "fields": [
      {
       "key": "pembagian_peran_pekerja",
       "label": "Pembagian peran pekerja lapak",
       "type": "textarea",
       "placeholder": "Nama/peran — tugas utama — batas wewenang harga dan penolakan barang",
       "required": true
      },
      {
       "key": "jadwal_upah_pekerja",
       "label": "Jadwal dan dasar upah pekerja",
       "type": "textarea",
       "placeholder": "Harian Rp.... atau per kilo terpilah bersih Rp....; hari/jam bayar; bonus dari ukuran apa",
       "required": true
      }
     ]
    }
   ],
   [
    {
     "checklistIndex": 0,
     "hint": "Target kilo 30/60/90 hari dibandingkan dengan dua label BEP-mu: biaya tetap saja, dan BEP + gaji pemilik.",
     "fields": [
      {
       "key": "target_kilo_30_60_90",
       "label": "Target kilo masuk per hari 30/60/90 hari",
       "type": "textarea",
       "placeholder": "Contoh pola: 30 hari .... kg/hari, 60 hari .... kg/hari, 90 hari .... kg/hari",
       "required": true
      },
      {
       "key": "target_pemasok_tetap",
       "label": "Target jumlah pemasok tetap 90 hari",
       "type": "number",
       "placeholder": "Contoh: 15",
       "unit": "pemasok",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "hint": "Margin per jenis dari data penjualan nyata ke pengepul, bukan dari contoh panduan.",
     "fields": [
      {
       "key": "margin_per_jenis_nyata",
       "label": "Margin/selisih bersih per jenis dari penjualan nyata",
       "type": "textarea",
       "placeholder": "Satu baris satu jenis: selisih Rp..../kg, total per bulan Rp....",
       "required": true
      },
      {
       "key": "jenis_fokus_berikutnya",
       "label": "Jenis fokus pembelian/jemput berikutnya + alasannya",
       "type": "text",
       "placeholder": "Berdasarkan margin nyata dan volume di daerahmu",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "hint": "Naik kelas berdasarkan patokan data: volume di atas BEP + gaji pemilik bertahan beberapa bulan, selisih stabil, modal tidak kosong.",
     "fields": [
      {
       "key": "patokan_naik_kelas",
       "label": "Patokan data sebelum investasi kendaraan/lapak baru",
       "type": "textarea",
       "placeholder": "Kilo per hari bertahan ...., selisih per kilo ...., selama .... bulan",
       "required": true
      },
      {
       "key": "investasi_berikutnya",
       "label": "Investasi berikutnya yang dipertimbangkan + perkiraan biayanya",
       "type": "text",
       "placeholder": "Kendaraan/lahan/alat pres — biaya dari surveimu, bukan contoh"
      }
     ]
    },
    {
     "checklistIndex": 3,
     "hint": "Hitung ulang dari angkamu: BEP biaya tetap saja, BEP + gaji pemilik, dan skenario balik modal bertahap. Contoh panduan: ±48 dan ±144 kg/hari pada 26 hari buka.",
     "fields": [
      {
       "key": "bep_dua_label_sendiri",
       "label": "BEP dua label dari angka worksheet-mu",
       "type": "textarea",
       "placeholder": "Biaya tetap Rp..../bulan; sisa Rp..../kg; hari buka ....\nBEP biaya tetap saja = .... kg/hari\nBEP + gaji pemilik Rp.... = .... kg/hari",
       "required": true
      },
      {
       "key": "skenario_balik_modal_sendiri",
       "label": "Skenario balik modal bertahapmu",
       "type": "textarea",
       "placeholder": "Modal Rp....; sisa sesudah tetap+gaji per tahap ....; perkiraan kembali bulan ke-.... (skenario, bukan janji)",
       "required": true
      }
     ]
    }
   ]
  ],
  "sop": [
   {
    "id": "sop-terima-timbang-rosok",
    "category": "SOP penerimaan",
    "title": "SOP Terima & Timbang Barang Rosok",
    "purpose": "Setiap barang yang dibeli dari warga tertimbang, terkategori, dan terbayar dengan harga yang jelas di depan penjual. Dokumen ini alat kerja Bab Timbang Transparan & Catatan Masuk.",
    "useWhen": "Dipakai setiap penjual datang ke lapak atau barang dijemput dari bengkel/warung. Alat: timbangan teruji, bak pilah berlabel, papan harga hari ini, nota beli, sarung tangan.",
    "sections": [
     {
      "heading": "Urutan terima dan timbang",
      "items": [
       "Sapa penjual atas nama {{nama_usaha}}, tanyakan jenis barang yang dibawa dan asal barang untuk kategori bernilai atau yang tidak wajar; arahkan ke area timbang per kategori.",
       "Pilah kasar dulu sebelum timbang: besi, kardus, plastik, botol, logam campuran, dan lainnya dipisah. Barang tercampur tidak ditimbang sebagai satu kategori.",
       "Cek timbangan di nol, timbang per kategori di depan penjual; sebutkan berat, harga per kilo hari ini dari papan harga, dan tara wadah sebelum menghitung total.",
       "Kurangi berat kotoran/air/tanah yang menempel sesuai kesepakatan yang disampaikan terbuka sebelum total dihitung; harga yang sudah disepakati tidak diubah sesudah tertimbang.",
       "Hitung total per kategori di depan penjual, bayar tunai/transfer saat itu juga, beri nota, dan catat transaksi di catatan modal tunai serta aplikasi Rosok hari itu.",
       "Barang langsung masuk bak/karung kategorinya dengan label jenis dan tanggal, tidak menumpuk di area timbang."
      ]
     },
     {
      "heading": "Standar lolos dan gagal terima",
      "items": [
       "Lolos: kategori dan grade jelas, berat terbaca penjual, harga sesuai papan, asal barang masuk akal, pembayaran dan nota selesai.",
       "Gagal/tunda: asal barang tidak jelas, kategori tercampur berat, barang basah/kotor melebihi batas ____ yang ditetapkan pemilik, atau modal tunai hari itu tidak cukup — sampaikan alasannya dan jadwal yang bisa dijanjikan, jangan menimbang dulu baru menolak membayar.",
       "Pembelian di atas Rp____________ hanya dengan persetujuan pemilik dan harga pengepul serta jadwal jual yang sudah jelas (isi dari worksheet Bab Kas, Risiko, Keamanan & SDM Lapak).",
       "Pekerja tidak membeli di luar harga papan dan tidak menerima barang mencurigakan di luar sepengetahuan pemilik."
      ]
     },
     {
      "heading": "Barang yang ditolak dan pengecualian",
      "items": [
       "Barang yang diduga hasil curian, fasilitas umum, atau milik orang lain tanpa kejelasan ditolak dengan sopan: \"Mohon maaf, barang seperti ini tidak bisa kami terima karena asal-usulnya harus jelas.\"",
       "Limbah berbahaya, bahan kimia, aki bocor, dan barang berbau menyengat/terkontaminasi tidak diterima di lapak umum; kategori khusus (aki utuh, jelantah) hanya bila ada jalur pengepul dan tempat simpan yang aman.",
       "Barang basah berat karena air ditimbang sesudah ditiriskan/dikeringkan atau dihargai grade bawah secara terbuka, mengikuti patokan worksheet Bab Pilah & Nilai per Jenis.",
       "Penolakan dicatat singkat bila penjualnya pemasok tetap: tanggal, jenis barang, alasan — supaya kunjungan berikutnya tidak mengulang masalah yang sama."
      ]
     },
     {
      "heading": "Catatan dan pemeriksaan",
      "items": [
       "Akhir hari cocokkan: total kilo masuk per kategori, total uang keluar, dan sisa modal tunai harus nyambung dengan nota dan aplikasi Rosok.",
       "Komplain timbangan dicatat (tanggal, penjual, kategori, penyelesaian); timbangan yang sering dikomplain wajib diuji ulang/diganti sebelum dipakai lagi.",
       "Uji timbangan dengan beban patokan minimal seminggu sekali; hasil uji ditulis dan disimpan bersama catatan modal tunai."
      ]
     }
    ]
   },
   {
    "id": "standar-pilah-rosok",
    "category": "Standar pilah",
    "title": "Standar Pilah Rosok per Kategori",
    "purpose": "Pilahan yang rapi menentukan harga jual ke pengepul: kategori tercampur menurunkan nilai seluruh karung. Dokumen ini alat kerja Bab Pilah & Nilai per Jenis.",
    "useWhen": "Ditempel di area pilah dan dipakai melatih pekerja baru. Alat: bak/karung berlabel, magnet, sarung tangan, foto contoh grade, timbangan.",
    "sections": [
     {
      "heading": "Kategori utama dan grade lapak",
      "items": [
       "Besi: besi tebal/padat, besi tipis/seng/kaleng, dan serbuk/gram dipisah; besi dipisah dari aluminium/tembaga/kuningan memakai magnet — logam non-besi yang ikut terjual sebagai besi adalah kerugian.",
       "Kardus & kertas: kardus coklat kering dilipat dan diikat per bundel; kertas putih/HVS, kertas campur, dan duplek dipisah; kertas basah/kotor dipisah karena nilainya turun dan merusak stok kering.",
       "Plastik: botol PET bening bersih, botol warna/campur, gelas PP bening, plastik keras/jerigen/tutup botol, dan plastik lembaran/kresek dipisah sesuai permintaan pengepul {{nama_usaha}}.",
       "Botol kaca dan beling dipisah per warna/utuh-pecah bila pengepul membedakan harganya; kaca pecah disimpan dalam wadah keras, tidak di karung tipis.",
       "Logam campuran bernilai tinggi (tembaga, kuningan, aluminium) dan aki utuh disimpan di area terkunci sejak diterima, tidak menunggu pilah akhir.",
       "Patokan grade dan harga tiap kategori mengikuti worksheet Bab Pilah & Nilai per Jenis dan foto contoh grade yang ditempel di area pilah; bila foto dan syarat pengepul berbeda, syarat pengepul yang berlaku dan foto diperbarui."
      ]
     },
     {
      "heading": "Standar hasil pilah (lolos/gagal)",
      "items": [
       "Lolos: satu bak/karung satu kategori-grade, label jenis dan tanggal terpasang, tidak ada kontaminasi terlihat, kardus kering, botol dipipihkan/dikarungkan rapi.",
       "Gagal: kategori tercampur, kardus/kertas basah tercampur stok kering, logam bernilai tercampur besi, atau karung tanpa label — pilah ulang sebelum masuk area simpan, bukan sebelum jual saja.",
       "Barang tajam (seng, kaca pecah, besi potongan) ditangani dengan sarung tangan dan disimpan tidak menghalangi jalan serta tidak menghadap keluar saat dimuat.",
       "Sampah residu hasil pilah dibuang ke tempatnya pada hari yang sama, tidak dibakar di lapak dan tidak dicampur kembali ke karung jual.",
       "Target pilah bersih pekerja: ____________ kg/hari (isi dari worksheet Bab Kas, Risiko, Keamanan & SDM Lapak); kecepatan tidak boleh menurunkan grade."
      ]
     },
     {
      "heading": "Pengecualian dan pemeriksaan",
      "items": [
       "Muatan campuran besar yang datang sore hari dipilah kasar dan diamankan dari hujan malam itu, pilah halusnya dijadwalkan pagi berikutnya dan dicatat — tidak dibiarkan tercampur berhari-hari.",
       "Kontaminasi yang ditemukan pengepul dicatat per kategori dan dibahas di penilaian pekerja; kategori yang berulang kali dipotong diperketat patokan terimanya.",
       "Pemeriksaan mingguan: pemilik mengambil contoh satu karung per kategori utama dan memeriksa isinya bersama pekerja pilah."
      ]
     }
    ]
   },
   {
    "id": "papan-harga-beli-rosok",
    "category": "Dokumen harga",
    "title": "Papan Harga Beli Harian Rosok",
    "purpose": "Harga beli per kilo yang terpampang dan diperbarui mengikuti harga pengepul, supaya penjual percaya dan margin lapak terjaga. Dokumen ini alat kerja Bab Peta Barang & Harga Pengepul dan Bab Timbang Transparan.",
    "useWhen": "Diperbarui setiap harga pengepul berubah; dicek sebelum lapak buka. Harga beli dihitung dari worksheet Bab Peta Barang & Harga Pengepul (selisih bersih per jenis).",
    "sections": [
     {
      "heading": "Format papan harga {{nama_usaha}}",
      "items": [
       "Berlaku tanggal: ____________  Jam buka: {{jam_operasional}}  WA: {{wa}}  Alamat: {{alamat}}",
       "Besi tebal: Rp____________/kg   Besi tipis/seng: Rp____________/kg   Kardus: Rp____________/kg   Kertas: Rp____________/kg",
       "Botol plastik bening: Rp____________/kg   Plastik keras: Rp____________/kg   Plastik lembaran: Rp____________/kg",
       "Aluminium: Rp____________/kg   Tembaga: Rp____________/kg   Kuningan: Rp____________/kg",
       "Botol kaca: Rp____________/kg/pcs   Lainnya (____________): Rp____________/kg",
       "Harga jemput bisa berbeda dari harga antar ke lapak, disampaikan sebelum penjemputan. Barang basah/kotor/tercampur dihargai grade bawah atau ditolak sesuai standar pilah."
      ]
     },
     {
      "heading": "Aturan harga",
      "items": [
       "Harga beli dihitung dari harga pengepul terakhir yang terkonfirmasi dan bertanggal, dikurangi selisih aman dan ongkos per kilo lapak; jangan menyalin harga lapak lain atau harga internet.",
       "Perubahan harga diumumkan di papan dan status WA pada hari yang sama, sebelum pemasok datang; harga lama yang masih terpampang adalah janji yang harus ditepati hari itu.",
       "Harga yang sudah disepakati sebelum timbang tidak diubah sesudah barang tertimbang, termasuk bila harga pengepul berubah di tengah hari.",
       "Pekerja boleh menawar hanya dalam batas Rp____________/kg dari harga papan untuk kategori ____________; di luar itu hubungi pemilik.",
       "Harga di aplikasi Rosok diperbarui pada hari yang sama dengan papan; papan, aplikasi, dan nota tidak boleh berbeda harga."
      ]
     },
     {
      "heading": "Pemeriksaan dan arsip",
      "items": [
       "Foto papan harga tiap kali berubah dan simpan bertanggal; arsip ini menjawab komplain harga minggu lalu.",
       "Harga pengepul patokan dicatat sumber dan tanggalnya di worksheet; harga patokan yang lebih tua dari ____________ hari wajib dicek ulang sebelum papan dipertahankan.",
       "Kategori yang selisih bersihnya negatif sesudah ongkos dikeluarkan dari papan sampai harga pengepul atau harga belinya masuk akal lagi, dan pemasok tetap diberi tahu alasannya."
      ]
     }
    ]
   },
   {
    "id": "catatan-modal-tunai-rosok",
    "category": "Dokumen modal",
    "title": "Catatan Modal Tunai & Pembelian Harian",
    "purpose": "Modal tunai lapak terpantau: berapa keluar untuk beli barang, berapa kembali dari penjualan ke pengepul, dan berapa sisa untuk besok. Dokumen ini alat kerja Bab Lapak, Timbangan & Modal Tunai dan Bab Kas, Risiko, Keamanan & SDM Lapak.",
    "useWhen": "Diisi setiap transaksi beli dan ditutup setiap akhir hari oleh penimbang/pemilik, diperiksa pemilik bila diisi pekerja.",
    "sections": [
     {
      "heading": "Catatan transaksi beli dan kas harian",
      "items": [
       "Tanggal: ____________  Modal tunai awal hari: Rp____________  Penanggung jawab kas: ____________",
       "Jam | Penjual | Kategori barang | Berat (kg) | Harga/kg | Total bayar | No. nota.",
       "Total pembelian hari ini: Rp____________  Total kilo masuk: ________ kg  Penjualan ke pengepul masuk hari ini: Rp____________",
       "Pengeluaran lain: bensin jemput Rp________, ongkos angkut Rp________, karung/tali Rp________, upah Rp________, lain-lain Rp________.",
       "Suntikan modal pemilik: Rp____________  Pengambilan pemilik/gaji: Rp____________  Sisa modal tunai akhir hari: Rp____________",
       "Selisih kas yang tidak ketemu penyebabnya: Rp____________, dicatat apa adanya dan dibahas hari itu juga, tidak ditutup diam-diam."
      ]
     },
     {
      "heading": "Aturan modal",
      "items": [
       "Modal beli, kas operasional, dan uang pribadi dipisahkan tempat dan catatannya; kekurangan modal dicatat sebagai suntikan, bukan diambil diam-diam.",
       "Pembelian besar di atas Rp____________ hanya bila harga pengepul dan jadwal jualnya sudah jelas (isi batas dari worksheet Bab Kas, Risiko, Keamanan & SDM Lapak).",
       "Stok menumpuk tanpa jadwal jual berarti pembelian kategori itu diperlambat sampai stok berkurang; modal yang terkunci di stok dicatat per kategori tiap akhir minggu.",
       "Modal tunai harian patokan: target kilo masuk ____________ kg x harga beli rata-rata Rp____________ = Rp____________ (isi dari worksheet Bab Lapak, Timbangan & Modal Tunai).",
       "Tempo pembayaran ke penjual hanya bila disepakati tertulis: nama, jumlah, tanggal janji bayar dicatat di halaman yang sama sampai lunas."
      ]
     },
     {
      "heading": "Penutup dan pemeriksaan",
      "items": [
       "Akhir hari tiga angka harus nyambung: modal awal + penjualan masuk + suntikan − pembelian − pengeluaran − pengambilan = sisa modal akhir. Bila tidak nyambung, cari selisihnya sebelum lapak tutup.",
       "Rekap mingguan: kilo masuk, kilo terjual ke pengepul, selisih bersih per kilo, dan stok per kategori; bandingkan dengan target BEP dua label di worksheet Bab Target 90 Hari.",
       "Catatan disimpan minimal ____________ bulan dan bisa ditunjukkan ke pemasok/nasabah untuk transaksi mereka sendiri bila ada komplain."
      ]
     }
    ]
   },
   {
    "id": "sop-simpan-keselamatan-lapak",
    "category": "SOP lapak",
    "title": "SOP Simpan Barang & Keselamatan Lapak",
    "purpose": "Lapak rapi, aman untuk pekerja dan penjual, dan stok terlindung dari hujan serta pencurian. Dokumen ini alat kerja Bab Lapak, Timbangan & Modal Tunai dan Bab Simpan, Padatkan & Jual ke Pengepul.",
    "useWhen": "Checklist harian area lapak, saat menutup lapak, dan sebelum muatan berangkat ke pengepul. Alat: APD, pemadam sederhana, kotak P3K, kunci area logam, terpal.",
    "sections": [
     {
      "heading": "Penataan stok dan batas simpan",
      "items": [
       "Karung dan bak pilah disusun per kategori-grade dengan label jenis dan tanggal; jalan masuk, area timbang, dan akses kendaraan selalu bebas tumpukan.",
       "Kardus dan kertas disimpan di area beratap/tertutup terpal, tidak menyentuh tanah basah dan tidak menempel dinding yang lembap.",
       "Logam bernilai tinggi, timbangan, alat potong, dan modal tunai disimpan terkunci saat lapak tutup; pemegang kunci utama ____________ dan cadangan ____________.",
       "Barang berat ditumpuk stabil dan rendah, tidak miring ke arah jalan atau tempat orang lewat; besi panjang diikat per bundel.",
       "Stok maksimum per jenis mengikuti worksheet Bab Simpan, Padatkan & Jual ke Pengepul; jenis yang mencapai batas dijadwalkan angkut dan pembeliannya diperlambat.",
       "Tumpukan kardus/plastik dijauhkan dari kompor, rokok, dan percikan alat potong; pemadam sederhana diletakkan di ____________ dan diketahui semua pekerja."
      ]
     },
     {
      "heading": "Keselamatan kerja",
      "items": [
       "Sarung tangan dan sepatu tertutup dipakai saat pilah besi, seng, dan kaca; masker debu saat pilah kering berdebu; luka kecil langsung dibersihkan dan ditutup dari kotak P3K di ____________.",
       "Pekerjaan potong besi dan angkut berat tidak dikerjakan sendirian; angkat dengan kaki, bukan punggung, dan jangan mengangkat melebihi kemampuan berdua.",
       "Alat potong dan magnet disimpan di tempat tetap, tidak berserakan di tumpukan barang dan tidak ditinggalkan di area penjual.",
       "Area lapak dibersihkan dari paku, kaca pecah, dan tumpahan oli setiap tutup; genangan air di area stok dikeringkan supaya kardus tidak rusak dan pekerja tidak terpeleset.",
       "Anak kecil tidak bermain di area tumpukan dan timbangan; penjual menunggu di area terima, bukan di area pilah dan muat.",
       "Kecelakaan dan nyaris celaka dicatat: tanggal, kejadian, penyebab, perbaikan. Catatan ini masuk penilaian keselamatan pekerja."
      ]
     },
     {
      "heading": "Checklist tutup lapak",
      "items": [
       "Stok per kategori terlabel, area timbang bersih, residu pilah sudah dibuang, terpal kardus/kertas terpasang.",
       "Logam bernilai, timbangan, alat potong, dan kas terkunci; rekap kas harian selesai dan selisih tercatat.",
       "Tidak ada sumber api menyala, kabel/listrik aman, gerbang/pagar terkunci, dan jadwal jemput/jual besok sudah dikonfirmasi lewat WA {{wa}}.",
       "Pemeriksaan mingguan pemilik: contoh karung per kategori, kondisi tumpukan, APD dan P3K lengkap, pemadam masih layak."
      ]
     }
    ]
   },
   {
    "id": "formulir-jual-pengepul",
    "category": "Formulir",
    "title": "Formulir Jual ke Pengepul & Selisih Timbangan",
    "purpose": "Penjualan stok ke pengepul tercatat per kategori dan harga, dan selisih timbangan lapak vs pengepul bisa dievaluasi. Dokumen ini alat kerja Bab Simpan, Padatkan & Jual ke Pengepul dan Bab Target 90 Hari.",
    "useWhen": "Diisi setiap pengiriman/penjualan stok ke pengepul besar, ditandatangani pengantar dan penerima bila pengepul bersedia.",
    "sections": [
     {
      "heading": "Data penjualan",
      "items": [
       "Tanggal jual: ____________  Pengepul: __________________  Kendaraan/pengantar: __________________  Harga disepakati tanggal: ____________ via WA/lisan.",
       "Kategori-grade | Berat timbang lapak (kg) | Berat timbang pengepul (kg) | Selisih (kg/%) | Harga/kg | Total.",
       "Total penjualan: Rp____________  Biaya angkut: Rp____________  Potongan lain (sebutkan): Rp____________  Diterima bersih: Rp____________",
       "Pembayaran: tunai / transfer, tanggal diterima: ____________, diterima oleh: ____________, masuk catatan modal tunai tanggal: ____________.",
       "Kategori yang ditolak/dipotong pengepul dan alasannya: ________________________________________"
      ]
     },
     {
      "heading": "Evaluasi selisih dan margin",
      "items": [
       "Selisih berat per kategori dicatat persennya; selisih di atas ____________% atau berulang di kategori yang sama ditanyakan penyebabnya ke pengepul sebelum penjualan berikutnya.",
       "Selisih bersih per kilo penjualan ini: (diterima bersih − total harga beli stok yang terjual) / kilo terjual = Rp____________/kg; bandingkan dengan sisa rata-rata worksheet Bab Peta Barang & Harga Pengepul.",
       "Harga pengepul terakhir per kategori menjadi dasar papan harga beli berikutnya; papan dan aplikasi Rosok diperbarui hari yang sama.",
       "Kategori yang marginnya tipis sesudah biaya angkut dievaluasi: naikkan pilahan, cari pengepul lain, gabung muatan, atau kurangi pembelian kategori itu."
      ]
     },
     {
      "heading": "Aturan pengiriman",
      "items": [
       "Muatan disusun per kategori terpisah, berat di bawah dan ringan di atas, barang tajam tidak menghadap keluar; stok ditimbang di lapak sebelum berangkat.",
       "Harga dan jadwal bongkar dikonfirmasi sebelum berangkat; perubahan harga di lokasi bongkar dicatat dan diputuskan pemilik, bukan pengantar sendiri.",
       "Formulir disimpan bersama catatan modal tunai minimal ____________ bulan sebagai bukti penjualan dan bahan review margin Bab Target 90 Hari."
      ]
     }
    ]
   },
   {
    "id": "formulir-nasabah-bank-sampah",
    "category": "Formulir",
    "title": "Formulir Nasabah Bank Sampah",
    "purpose": "Warga yang menabung sampah tercatat saldo kilo dan rupiahnya, sehingga bank sampah berjalan transparan seperti tabungan. Dokumen ini alat kerja Bab Sumber Barang & Jemput Bola dan Bab Target 90 Hari.",
    "useWhen": "Diisi saat warga mendaftar dan setiap setoran sampah ditimbang di {{nama_usaha}}.",
    "sections": [
     {
      "heading": "Data nasabah dan aturan main",
      "items": [
       "Nama nasabah: __________________  Alamat: ________________________________  WA: __________________",
       "No. buku/kartu nasabah: ____________  Tanggal daftar: ____________  Petugas pendaftar: ____________",
       "Jadwal setoran: ____________  Lokasi setoran: {{alamat}}  Jam layanan: {{jam_operasional}}",
       "Harga setoran mengikuti papan harga beli {{nama_usaha}} pada tanggal setoran; barang basah/kotor/tercampur dihargai grade bawah atau diminta dipilah ulang, disampaikan sebelum ditimbang.",
       "Pembagian selisih harga jual ke pengepul untuk operasional bank sampah: ____________% / Rp____________ per kilo (tulis kesepakatannya, sampaikan ke nasabah sejak daftar).",
       "Penarikan saldo: minimal Rp____________, diajukan ____________ hari sebelumnya, dibayar tunai/transfer; saldo tidak ditahan di luar aturan ini."
      ]
     },
     {
      "heading": "Catatan setoran dan penarikan",
      "items": [
       "Tanggal | Jenis sampah | Berat (kg) | Harga/kg hari itu | Nilai setoran | Saldo sesudah | Paraf petugas/nasabah.",
       "Penarikan: tanggal ____________, jumlah Rp____________, sisa saldo Rp____________, tanda tangan nasabah dan petugas.",
       "Saldo nasabah dibacakan/difoto ke WA nasabah setiap selesai setoran; buku/kartu nasabah dan catatan lapak isinya harus sama.",
       "Setoran yang ditolak dan alasannya dicatat singkat supaya nasabah tahu perbaikan untuk setoran berikutnya."
      ]
     },
     {
      "heading": "Pemeriksaan dan penutup",
      "items": [
       "Rekap bulanan: total kilo setoran per jenis, total saldo nasabah beredar, total penarikan, dan penjualan stok bank sampah ke pengepul; saldo beredar adalah kewajiban lapak, bukan modal bebas.",
       "Stok titipan nasabah yang belum terjual dicatat terpisah dari stok beli putus lapak sampai dijual ke pengepul.",
       "Nasabah berhenti: saldo terakhir dibayarkan sesuai aturan, buku ditutup dan ditandatangani kedua pihak, data nasabah tidak dipakai untuk keperluan lain tanpa izin.",
       "Komplain saldo diselesaikan dengan membuka catatan setoran bersama nasabah; selisih yang terbukti salah diperbaiki dan dicatat perbaikannya."
      ]
     }
    ]
   },
   {
    "id": "script-wa-rosok",
    "category": "Script WhatsApp",
    "title": "Script WhatsApp Jemput Rosok, Harga & Komplain Timbangan",
    "purpose": "Contoh pesan untuk menawarkan penjemputan ke bengkel/warung/warga, mengumumkan harga, dan merespons selisih timbangan. Dokumen ini alat kerja Bab Sumber Barang & Jemput Bola.",
    "useWhen": "Dipakai saat penawaran jemput bola, pengumuman harga, konfirmasi rute, dan chat penjual/nasabah langganan.",
    "sections": [
     {
      "heading": "Penawaran jemput dan info harga",
      "items": [
       "Halo Kak, saya dari {{nama_usaha}}. Kami beli rosok: besi, kardus, plastik, botol, dan logam campuran. Harga hari ini bisa saya kirimkan, dan untuk jumlah banyak kami bisa jemput ke lokasi area {{alamat}}. Boleh info barang yang mau dijual?",
       "Info harga: Harga beli {{nama_usaha}} per ____________ — besi tebal Rp________/kg, kardus Rp________/kg, botol plastik bening Rp________/kg. Lapak buka {{jam_operasional}}, WA {{wa}}. Harga mengikuti pengepul dan bisa berubah; harga pasti adalah harga papan pada hari transaksi.",
       "Konfirmasi jemput: Besok kami jemput jam ____________ ke ____________. Barang ditimbang di lokasi di depan Kakak dan langsung dibayar tunai/transfer. Harga jemput hari ini: ____________. Terima kasih Kak.",
       "Pengingat rute: Halo Kak, besok jadwal jemput area Kakak. Bila ada rosok yang mau dijual, boleh disiapkan terpilah supaya timbangnya cepat. Terima kasih.",
       "Perubahan harga: Mohon izin info, mulai hari ini harga beli ____________ berubah menjadi Rp________/kg mengikuti harga pengepul. Harga kategori lain tetap. Terima kasih pengertiannya Kak."
      ]
     },
     {
      "heading": "Nasabah bank sampah dan pemasok tetap",
      "items": [
       "Jadwal setor: Halo Kak, setoran bank sampah {{nama_usaha}} besok jam ____________ di {{alamat}}. Mohon sampahnya terpilah dan kering supaya harganya maksimal. Terima kasih.",
       "Saldo sesudah setor: Terima kasih Kak, setoran hari ini ____________ kg senilai Rp____________. Saldo tabungan sampah Kakak sekarang Rp____________. Foto catatannya kami kirimkan menyusul.",
       "Pemasok berhenti lama tidak menjual: Halo Kak, lama tidak mampir. Bila ada rosok lagi kami siap jemput sesuai jadwal. Bila ada yang kurang berkenan dari layanan kami kemarin, boleh disampaikan supaya kami perbaiki."
      ]
     },
     {
      "heading": "Komplain timbangan/harga dan batas janji",
      "items": [
       "Terima kasih sudah menyampaikan Kak. Timbangan kami bisa dicek ulang bersama di lapak, dan harga per kilo mengikuti papan harga hari transaksi. Boleh datang jam ____________, kami siapkan catatannya.",
       "Bila ada selisih hitung, kami perbaiki dan kekurangannya kami bayarkan. Catatan transaksinya kami buka untuk Kakak.",
       "Komplain dicatat: tanggal, penjual, kategori, masalah, penyelesaian — timbangan yang sering dikomplain wajib diuji ulang/diganti, bukan dibela.",
       "Batas janji: jangan menjanjikan harga minggu depan, jangan menerima barang mencurigakan lewat chat, dan jangan menjanjikan jemput di luar rute/minimal kilo tanpa persetujuan pemilik."
      ]
     }
    ]
   },
   {
    "id": "uraian-tugas-rosok",
    "category": "SDM lapak",
    "title": "Uraian Tugas & Pembagian Peran Agen Rosok & Bank Sampah",
    "purpose": "Pembagian peran lapak yang jelas: siapa menentukan harga, siapa memilah, siapa menjemput, dan siapa mencatat nasabah. Dokumen ini alat kerja Bab Kas, Risiko, Keamanan & SDM Lapak.",
    "useWhen": "Dibaca dan ditandatangani saat pekerja mulai, ditempel ringkasannya di lapak {{nama_usaha}}.",
    "sections": [
     {
      "heading": "Peran dan tugas utama",
      "items": [
       "Pemilik / penimbang utama: menentukan harga beli per jenis dari harga pengepul, memegang modal tunai, menimbang dan membayar penjual, memutuskan kapan menjual ke pengepul, dan memeriksa rekap kas harian.",
       "Pekerja pilah: memilah barang per kategori dan grade, memisahkan kontaminasi, memadatkan kardus/plastik, memberi label stok, dan menjaga stok per jenis tidak tercampur lagi.",
       "Pekerja angkut & jemput: menjalankan rute jemput ke bengkel/warung/warga sesuai jadwal, menimbang di lokasi bila ditugaskan, memuat barang ke kendaraan, dan membantu bongkar muat penjualan ke pengepul.",
       "Admin bank sampah (bila ada): mencatat setoran nasabah, saldo tabungan sampah, jadwal penimbangan warga, dan mengirim foto saldo ke WA nasabah.",
       "Satu orang boleh merangkap peran pada lapak kecil, tetapi pemegang kas dan pemeriksa kas sebaiknya tidak orang yang sama pada hari yang sama."
      ]
     },
     {
      "heading": "Batas wewenang dan aturan yang tidak boleh dilanggar",
      "items": [
       "Pekerja tidak membeli barang atas nama lapak di luar harga papan, di luar batas tawar Rp____________/kg, dan tidak menerima barang yang asal-usulnya mencurigakan — menolak barang seperti itu dilindungi pemilik.",
       "Pekerja tidak mengubah harga papan, harga di aplikasi Rosok, dan saldo nasabah tanpa persetujuan pemilik; perubahan dicatat tanggal dan alasannya.",
       "Modal tunai, kunci area logam, dan kunci lapak hanya dipegang nama yang tertulis di SOP Simpan Barang & Keselamatan Lapak.",
       "Jam lapak {{jam_operasional}}; rute jemput terjadwal per area pada hari ____________ pukul ____________ supaya lapak tidak kosong saat penjual datang. Hari penjualan ke pengepul semua pekerja masuk lebih awal pukul ____________.",
       "Pekerjaan potong besi dan angkut berat tidak dikerjakan sendirian; APD dipakai sesuai SOP keselamatan, tanpa pengecualian karena terburu-buru."
      ]
     },
     {
      "heading": "Serah terima harian antarperan",
      "items": [
       "Penimbang menyerahkan ke pekerja pilah: daftar barang masuk hari itu per kategori yang belum terpilah.",
       "Pekerja pilah menyerahkan ke pemilik: stok terpilah berlabel dan kategori yang mencapai stok maksimum.",
       "Pekerja jemput menyerahkan: nota jemput, kilo per titik, bensin/ongkos trip, dan pemasok yang berhenti menjual beserta alasannya.",
       "Admin bank sampah menyerahkan: setoran hari itu, saldo beredar terbaru, dan penarikan yang harus disiapkan.",
       "Nama pekerja: ____________  Peran: ____________  Tanggal mulai: ____________  Tanda tangan pekerja dan pemilik: ____________"
      ]
     }
    ]
   },
   {
    "id": "jadwal-upah-rosok",
    "category": "SDM lapak",
    "title": "Jadwal Kerja, Upah & Bonus Agen Rosok & Bank Sampah",
    "purpose": "Jadwal, dasar upah, dan bonus pekerja lapak yang tertulis dan nyambung ke hitungan usaha, bukan sekadar kesepakatan lisan. Dokumen ini alat kerja Bab Kas, Risiko, Keamanan & SDM Lapak.",
    "useWhen": "Diisi sebelum pekerja mulai dan ditinjau tiap perubahan volume, harga, atau peran di {{nama_usaha}}.",
    "sections": [
     {
      "heading": "Jadwal dan kehadiran",
      "items": [
       "Jam lapak {{jam_operasional}}; rute jemput per area hari ____________ pukul ____________; hari muat penjualan ke pengepul masuk pukul ____________.",
       "Hari libur pekerja: ____________; pengganti saat pekerja izin/sakit: ____________; lapak tidak ditinggal kosong pada jam buka tanpa pemberitahuan ke pemilik.",
       "Kehadiran dicatat per hari beserta kilo masuk dan kilo terpilah bersih hari itu; catatan ini dasar upah dan bonus, bukan ingatan.",
       "Pekerjaan potong besi dan angkut berat diatur berpasangan; jadwal pasangan kerja berisiko ditulis di papan lapak."
      ]
     },
     {
      "heading": "Dasar upah dan kaitannya ke hitungan usaha",
      "items": [
       "Dasar upah pekerja (pilih satu dan tulis): harian Rp____________ / per kilo terpilah bersih Rp____________ / harian + bonus muat pengepul.",
       "Upah per kilo pilah hanya untuk hasil pilah yang bersih per grade dan lolos pemeriksaan contoh karung, supaya kecepatan tidak menurunkan harga jual ke pengepul.",
       "Kaitan worksheet: upah pekerja tetap masuk biaya tetap pada BEP Bab Lapak, Timbangan & Modal Tunai; upah per kilo pilah masuk ongkos per kilo pada selisih bersih Bab Peta Barang & Harga Pengepul. Tulis pilihanmu di sini supaya tidak terhitung dua kali atau hilang dari keduanya: ____________",
       "Uang makan dan bensin jemput: Rp____________ per hari/rute, dicatat terpisah dari modal tunai pembelian barang dan dibuktikan nota/odometer bila ada.",
       "Pembayaran upah: harian sesudah rekap kas / mingguan hari ____________, tunai/transfer, dicatat tanda terimanya. Keterlambatan upah diberitahukan sebelum hari bayar, bukan sesudah ditagih.",
       "Kasbon pekerja dicatat: tanggal, jumlah, potongan per pembayaran; total kasbon tidak melebihi ____________ kali upah mingguan tanpa persetujuan pemilik."
      ]
     },
     {
      "heading": "Bonus dan peninjauan",
      "items": [
       "Bonus dari ukuran yang bisa dicek: kilo terpilah bersih mencapai target ____________ kg/hari, selisih timbangan dengan pengepul di bawah ____________%, tidak ada kecelakaan kerja, dan tidak ada komplain timbangan dari penjual.",
       "Besar bonus: Rp____________ per ____________, dibayar bersama upah periode ____________, dihitung dari catatan kehadiran, formulir jual pengepul, dan catatan komplain.",
       "Bonus tidak dibayar dari mengorbankan keselamatan atau menerima barang mencurigakan; pelanggaran dua hal itu membatalkan bonus periode berjalan.",
       "Upah dan bonus ditinjau bila volume, harga pengepul, atau peran berubah besar; perubahan ditulis dan disepakati sebelum berlaku, tidak berlaku surut."
      ]
     }
    ]
   },
   {
    "id": "pelatihan-penilaian-serah-terima-rosok",
    "category": "SDM lapak",
    "title": "Checklist Pelatihan, Penilaian & Serah Terima Agen Rosok & Bank Sampah",
    "purpose": "Pekerja baru dilatih sampai bisa bekerja aman dan jujur di timbangan, dinilai dari ukuran nyata, dan serah terima rapi bila berhenti. Dokumen ini alat kerja Bab Kas, Risiko, Keamanan & SDM Lapak.",
    "useWhen": "Dipakai minggu pertama pekerja baru, penilaian berkala, dan hari terakhir pekerja di {{nama_usaha}}.",
    "sections": [
     {
      "heading": "Pelatihan pekerja baru",
      "items": [
       "Standar Pilah Rosok per Kategori: grade besi, plastik, kardus, botol, dan logam campuran, kontaminasi yang menurunkan harga, dan foto contoh grade di area pilah.",
       "SOP Terima & Timbang Barang Rosok: timbang di depan penjual, sebutkan berat dan harga, nota beli, tara wadah, dan pertanyaan asal barang yang mencurigakan.",
       "SOP Simpan Barang & Keselamatan Lapak: APD, cara memotong dan mengangkat besi berpasangan, penataan stok jauh dari sumber api, letak pemadam dan P3K.",
       "Papan Harga Beli Harian: cara membaca harga per jenis, batas pekerja boleh menawar, dan kewajiban memperbarui aplikasi Rosok pada hari yang sama.",
       "Formulir Nasabah Bank Sampah dan cara mencatat setoran serta saldo warga bila lapak melayani bank sampah.",
       "Pekerja baru didampingi ____________ hari dan hanya menimbang sendiri sesudah lulus uji: pilah contoh muatan, timbang lima transaksi didampingi, dan menyebutkan daftar barang yang wajib ditolak."
      ]
     },
     {
      "heading": "Penilaian berkala",
      "items": [
       "Kilo terpilah bersih per hari dan persentase kontaminasi yang ditemukan pengepul pada kategori yang dipilahnya.",
       "Selisih timbangan lapak vs pengepul pada penjualan yang dibantu memuatnya, dan ketepatan catatan nota/kas yang diisinya.",
       "Kecelakaan/nyaris celaka dan kepatuhan memakai APD; pelanggaran keselamatan dinilai lebih berat daripada target kilo yang meleset.",
       "Komplain penjual soal timbangan/harga, ketepatan jam masuk, dan kerapian area kerja yang menjadi tanggung jawabnya.",
       "Hasil penilaian dibahas bersama pekerja: yang sudah baik, yang harus diperbaiki, target periode berikutnya, dan kaitannya ke bonus dokumen Jadwal Kerja, Upah & Bonus."
      ]
     },
     {
      "heading": "Serah terima bila pekerja berhenti",
      "items": [
       "Stok per jenis dihitung/ditimbang bersama, termasuk barang titipan nasabah bank sampah dan saldonya; hasil hitung ditandatangani kedua pihak.",
       "Modal tunai dan catatan pembelian harian direkap dan diserahkan; utang/piutang dan kasbon pekerja dicatat apa adanya dan disepakati penyelesaiannya.",
       "Kunci lapak/gudang, timbangan, alat potong, APD, dan perlengkapan lain yang pernah diserahkan dikembalikan dan dicek kondisinya.",
       "Upah dan bonus terakhir dihitung dari catatan kehadiran dan kilo terpilah, dibayar tanggal ____________, dicatat tanda terimanya.",
       "Akses aplikasi Rosok dan grup WA lapak dicabut/diganti kata sandinya pada hari terakhir; data nasabah dan pemasok tetap milik usaha dan tidak dibawa pergi.",
       "Nama pekerja: ____________  Tanggal berhenti: ____________  Tanda tangan pekerja dan pemilik: ____________"
      ]
     }
    ]
   }
  ],
  "headline": "Dokumen timbangan, pilahan, dan modal tunai lapak",
  "intro": "Set dokumen Agen Rosok & Bank Sampah mengikuti uang yang berputar di timbangan: terima dan timbang barang warga, pilah per kategori, papan harga beli harian, modal tunai, simpan dengan aman, jual ke pengepul, sampai formulir nasabah bank sampah. Kolomnya soal kilo per jenis barang, bukan dokumen dagang umum. Set ini dilengkapi dokumen SDM lapak: uraian tugas pemilik/penimbang–pekerja pilah–pekerja angkut/jemput, jadwal lapak dan upah per hari/kilo pilah, serta pelatihan–penilaian–serah terima pekerja lapak.",
  "coreIntro": "Set dokumen Agen Rosok & Bank Sampah mengikuti uang yang berputar di timbangan: terima dan timbang barang warga, pilah per kategori, papan harga beli harian, modal tunai, simpan dengan aman, jual ke pengepul, sampai formulir nasabah bank sampah. Kolomnya soal kilo per jenis barang, bukan dokumen dagang umum.",
  "sdmIntro": "Set ini dilengkapi dokumen SDM lapak: uraian tugas pemilik/penimbang–pekerja pilah–pekerja angkut/jemput, jadwal lapak dan upah per hari/kilo pilah, serta pelatihan–penilaian–serah terima pekerja lapak."
 },
 "ayam-geprek-rumahan": {
  "chapters": [
   {
    "title": "Riset & Peluang",
    "subtitle": "Siapa pembelinya, jam makannya, dan pesaing geprek di sekitarmu",
    "summary": "Ayam geprek laku di mana-mana, tapi itu juga berarti pesaingnya di mana-mana. Bab ini membantumu membuktikan ada pembeli nyata di radius dekat rumahmu — dan celah apa yang belum diambil penjual lain — sebelum belanja alat.",
    "sections": [
     {
      "heading": "Yang sebenarnya kamu jual",
      "paragraphs": [
       "Pembeli ayam geprek membeli tiga hal: ayam yang masih renyah, sambal yang digeprek dadakan (bukan sambal stok lama), dan harga yang terasa masuk akal untuk makan siang atau malam. Level pedas yang bisa dipilih membuat satu menu melayani yang tidak pedas sampai yang doyan pedas.",
       "Keunggulan rumahanmu bukan harga termurah, tapi jarak dekat dan sambal segar. Tetangga, anak kos, dan pekerja sekitar lebih memilih yang bisa diantar cepat atau diambil jalan kaki daripada warung jauh yang sedikit lebih murah."
      ]
     },
     {
      "heading": "Petakan pembeli dalam radius 1–3 km",
      "bullets": [
       "Kos dan kontrakan — pembeli malam yang malas masak; porsi nasi + ayam adalah menu andalan mereka.",
       "Sekolah, kampus, dan tempat les — jam istirahat dan pulang sekolah adalah gelombang pembeli yang jamnya bisa diramalkan.",
       "Kantor kecil, bengkel, toko, dan gudang — pesanan rombongan makan siang lewat WhatsApp, sering 5–20 porsi sekaligus.",
       "Warga sekitar rumah — pembeli sore/malam dan pesanan keluarga di akhir pekan.",
       "Kantin dan warung yang tidak jual ayam — calon titip paket nasi (dibahas di bab jualan)."
      ],
      "note": "Catat jam ramai tiap titik: geprek rumahan hidup dari dua gelombang, makan siang dan makan malam. Di luar jam itu dapur dipakai persiapan, bukan menunggu pembeli."
     },
     {
      "heading": "Audit 5 pesaing terdekat",
      "paragraphs": [
       "Beli dan cicipi sendiri minimal 3 pesaing; sisanya catat dari menu dan aplikasi pesan-antar:"
      ],
      "bullets": [
       "Harga paket nasi ayam geprek dan ukuran potongan ayamnya (sayap, paha, dada — besar-kecilnya terasa)",
       "Level pedasnya bagaimana: jumlah cabai, atau sekadar label",
       "Ayam digoreng dadakan atau stok etalase yang sudah lama; sambal digeprek saat pesan atau sudah jadi",
       "Harga di aplikasi online dibanding harga di tempat — selisihnya menunjukkan komisi platform",
       "Keluhan pembeli yang sering muncul: ayam kecil, sambal tidak pedas, nasi sedikit, lama antar"
      ],
      "note": "Celah yang sering kosong: sambal benar-benar digeprek dadakan, level pedas yang jujur, dan antar cepat radius dekat tanpa minimal order besar. Satu celah yang jelas lebih baik daripada perang harga."
     },
     {
      "heading": "Validasi sebelum belanja alat",
      "bullets": [
       "Tanya 10 calon pembeli: biasanya beli geprek di mana, berapa harganya, level pedas apa, dan apa yang membuat mereka kapok.",
       "Masak 10–15 porsi tester dari dapur yang ada untuk tetangga/kos terdekat; minta pendapat soal renyah, sambal, dan ukuran porsi.",
       "Catat siapa yang bertanya 'besok jualan lagi tidak, berapa harganya' — itu sinyal beli, bukan sekadar bilang enak."
      ],
      "note": "Tanda lanjut yang sehat: ada calon pembeli yang menyebut hari/jam konkret akan pesan, atau pesanan uji berbayar. Kalau semua masih 'nanti ya', perbaiki rasa/porsi/harga dulu."
     }
    ],
    "documents": [
     "script-wa-ayam-geprek"
    ],
    "checklist": [
     "Daftar 5 pesaing terdekat beserta harga & ukuran porsinya",
     "Petakan pembeli radius 3 km beserta jam ramainya",
     "Tanya 10 calon pembeli soal harga, level pedas, & keluhannya",
     "Bagikan tester dan catat tanggapan + sinyal belinya"
    ]
   },
   {
    "title": "Menu, Level Pedas & Harga",
    "subtitle": "Menu ramping, level pedas yang jujur, harga yang berdiri di atas HPP",
    "summary": "Menu geprek yang sehat itu ramping: satu ayam crispy yang sama jadi geprek atau polos, level pedas dari jumlah cabai, dan add-on sederhana. Bab ini menyusun menu dan harga contohnya.",
    "sections": [
     {
      "heading": "Menu inti yang ramping (contoh awal)",
      "bullets": [
       "Nasi Ayam Geprek Standar (contoh Rp17 ribu/porsi): nasi, 1 potong ayam crispy digeprek sambal bawang, lalapan. Ini porsi andalan yang dihitung di bab modal.",
       "Nasi Ayam Crispy (contoh Rp16–17 ribu/porsi): ayam yang sama tanpa sambal geprek, untuk anak dan yang tidak pedas; saus sambal sachet terpisah.",
       "Ayam Geprek Tanpa Nasi (contoh Rp12–13 ribu/potong): untuk yang masak nasi sendiri di kos/rumah.",
       "Paket Hemat Sayap (contoh Rp13–14 ribu/porsi): potongan sayap lebih kecil, harga lebih ringan — hitung HPP-nya sendiri, jangan asal murah."
      ],
      "note": "Kisaran di atas contoh patokan pasar warung/rumahan, bukan harga final. Harga jualmu ditentukan HPP di Bab 3 dan harga ayam di daerahmu — kalau HPP tidak masuk, ubah ukuran potongan atau isi paketnya secara terbuka, jangan mengecilkan diam-diam."
     },
     {
      "heading": "Level pedas yang jujur dan terukur",
      "paragraphs": [
       "Level pedas bukan hiasan menu: ia janji rasa dan biaya cabai. Tetapkan dari jumlah cabai rawit per porsi, misalnya Level 0 tanpa cabai, Level 1 = 3 cabai, Level 2 = 5 cabai, Level 3 = 8 cabai, Level 5 = 15 cabai — sesuaikan dengan ukuran dan kepedasan cabai di daerahmu, lalu kunci angkanya."
      ],
      "bullets": [
       "Sambal digeprek dadakan per pesanan; level tinggi tidak dibuat dari sambal stok yang ditambah cabai mentah di atasnya.",
       "Harga cabai bisa melonjak berkali lipat. Level 4–5 boleh dikenai tambah biaya kecil yang tertulis di menu, supaya margin tidak habis oleh cabai.",
       "Tulis peringatan sopan untuk level tertinggi dan sediakan pilihan tidak pedas yang sama enaknya — pembeli yang kepedasan kapok tidak kembali."
      ]
     },
     {
      "heading": "Add-on yang marginnya sehat",
      "bullets": [
       "Tambah nasi, telur dadar/ceplok, tempe/tahu crispy, dan es teh — bahan murah, sering dibeli, tidak menambah kerumitan dapur.",
       "Keju leleh/mozzarella di atas geprek untuk segmen yang mau bayar lebih; uji dulu sebelum stok banyak.",
       "Sambal ekstra dalam cup kecil untuk pembeli yang suka sambal banyak."
      ]
     },
     {
      "heading": "Harga di tempat vs harga online",
      "paragraphs": [
       "Aplikasi pesan-antar memotong komisi dari harga yang kamu pasang di aplikasi — besarnya tergantung platform dan program yang kamu ikuti, cek ketentuannya saat mendaftar. Karena itu harga online umumnya dipasang lebih tinggi dari harga WhatsApp/ambil sendiri supaya sisa per porsinya sama. Contoh: porsi Rp17 ribu yang ingin kamu terima utuh perlu dipasang sekitar Rp21–22 ribu di aplikasi bila komisinya sekitar 20% — hitung dengan komisi nyatamu, jangan meniru angka contoh ini mentah-mentah.",
       "Jangan menaikkan harga WhatsApp mengikuti harga online: pembeli dekat yang pesan langsung adalah pelanggan termurahmu, jaga mereka dengan harga tempat."
      ]
     }
    ],
    "documents": [
     "formulir-pesanan-ayam-geprek",
     "script-wa-ayam-geprek"
    ],
    "checklist": [
     "Kunci menu inti: geprek standar, crispy polos, tanpa nasi",
     "Tetapkan level pedas dari jumlah cabai per porsi",
     "Tentukan add-on dan harga tambahannya",
     "Hitung harga online dari komisi platform yang akan dipakai"
    ]
   },
   {
    "title": "Modal & HPP",
    "subtitle": "Belanja awal dapur rumahan dan hitungan per porsi",
    "summary": "Modal ayam geprek rumahan berkisar Rp2,5–6 juta karena dapur rumah yang sudah ada adalah aset utamanya — gerobak dan etalase besar bisa menyusul. Bab ini merinci belanjanya dan menghitung HPP supaya harga jualmu berdiri di atas angka.",
    "sections": [
     {
      "heading": "Contoh rincian modal ±Rp4,5 juta",
      "bullets": [
       "Wajan besar/deep fryer rumahan + kompor dan peniris minyak — ±Rp900 ribu",
       "Etalase/display warmer kecil (baru atau bekas layak pakai) — ±Rp1,2 juta",
       "Rice cooker besar — ±Rp500 ribu",
       "Timbangan, cobek besar, baskom, capitan, wadah marinasi — ±Rp400 ribu",
       "Stok awal ayam, tepung, minyak, cabai, beras, kemasan — ±Rp800 ribu",
       "Dana cadangan operasional — ±Rp700 ribu"
      ],
      "note": "Versi paling hemat ±Rp2,5 juta: pakai kompor dan wajan yang sudah ada, tanpa etalase, jualan murni pesanan WhatsApp. Versi ±Rp6 juta menambah freezer box kecil untuk stok ayam dan booth lipat bila nanti mangkal. Harga alat sangat bervariasi; alat bekas dari penjual yang berhenti sering jauh lebih murah — cek kondisi dan kebersihannya."
     },
     {
      "heading": "Wajib dulu vs bisa menyusul",
      "paragraphs": [
       "Wajib: penggorengan yang suhunya stabil, peniris, timbangan, dan wadah tertutup untuk marinasi di kulkas. Menyusul dari keuntungan: etalase pemanas, freezer khusus ayam, dan gerobak. Aturan praktisnya: alat baru dibeli kalau pesanan yang ditolak atau ayam yang terbuang karena kapasitas sudah berulang, bukan karena terlihat profesional.",
       "Uji kapasitas dapurmu: goreng satu batch penuh (misalnya 15–20 potong) dan catat waktunya dari ayam masuk minyak sampai siap geprek. Angka itu menentukan berapa porsi yang sanggup kamu layani di jam makan siang tanpa membuat pembeli menunggu terlalu lama."
      ]
     },
     {
      "heading": "Hitung HPP per porsi (contoh Geprek Standar)",
      "paragraphs": [
       "HPP adalah semua biaya untuk menghasilkan satu porsi. Contoh dari preset Kalkulator Untung blueprint ini:"
      ],
      "bullets": [
       "Bahan: Rp9.000 — ayam potong + marinasi, tepung crispy, serapan minyak, beras, sambal bawang, lalapan",
       "Kemasan: Rp1.300 — box/kertas nasi, plastik, sendok, tisu",
       "Lain-lain: Rp900 — gas, listrik, air cuci, transport belanja, penyusutan alat",
       "Total HPP: Rp11.200 per porsi → harga jual contoh Rp17.000 → sisa Rp5.800 (margin kotor ±34%)"
      ],
      "note": "Tenaga kamu sendiri belum masuk HPP contoh ini — ia dibayar dari sisa margin sebagai penghasilan pemilik. Kalau memakai helper berbayar, upahnya masuk biaya lain-lain per porsi. Ayam adalah komponen terbesar: harga ayam potong bergerak mengikuti pasar, jadi HPP wajib dihitung ulang tiap harga ayam berubah nyata."
     },
     {
      "heading": "Titik impas, target penghasilan, dan balik modal",
      "paragraphs": [
       "Biaya tetap bulanan contoh Rp900 ribu (listrik, air, data/pulsa, perawatan alat, promosi kecil) tertutup hanya dengan ±155 porsi sebulan pada sisa Rp5.800/porsi. Tapi impas operasional belum berarti kamu bergaji.",
       "Kalau target penghasilan pemilik Rp3,5 juta/bulan dan jualan 26 hari sebulan, total yang harus tertutup Rp4,4 juta → ±759 porsi/bulan → sekitar 30 porsi per hari. Itulah BEP + gaji pemilik di kartu blueprint ini — beda dengan BEP biaya tetap saja di Kalkulator Untung (±6 porsi/hari) yang belum memberimu penghasilan.",
       "Balik modal contoh: modal Rp4,5 juta, penjualan naik bertahap (bulan 1 ±25 porsi/hari, bulan 2 ±35, bulan 3 ke atas target 45 porsi/hari) dengan gaji pemilik tetap diambil — modal contoh kembali sekitar bulan ke-4, sehingga kartu menulis 3–6 bulan untuk memberi ruang bila ramp-up lebih lambat atau modalmu di ujung atas. Ini contoh hitungan, bukan janji: penjualan nyata tergantung lokasi, rasa, dan konsistensimu. Gunakan Kalkulator Untung untuk mengganti semua angka contoh dengan angkamu sendiri."
      ]
     }
    ],
    "documents": [
     "daftar-belanja-ayam-geprek",
     "kartu-stok-ayam-geprek"
    ],
    "checklist": [
     "Buat daftar belanja alat wajib vs menyusul",
     "Uji kapasitas: goreng 1 batch penuh dan catat waktunya",
     "Hitung HPP tiap menu pakai Kalkulator Untung",
     "Tetapkan harga jual, target porsi/hari, & gaji pemilik"
    ]
   },
   {
    "title": "Bahan Ayam & Marinasi",
    "subtitle": "Memilih potongan, supplier, dan marinasi yang konsisten",
    "summary": "Rasa dan margin ayam geprek ditentukan sebelum ayam masuk minyak: potongan yang tepat, harga beli yang terkendali, dan marinasi yang sama setiap hari. Bab ini mengatur ketiganya.",
    "sections": [
     {
      "heading": "Potongan ayam dan ukuran porsi",
      "bullets": [
       "Tentukan potongan andalan (misalnya paha bawah/dada) dan berat target per potong, lalu beli dengan ukuran yang sama setiap kali — ayam yang ukurannya berubah-ubah membuat HPP dan kepuasan pembeli ikut berubah.",
       "Satu ekor utuh yang dipotong sendiri sering lebih murah per potong daripada potongan jadi, tapi hitung waktu dan sisa potongan yang tidak terpakai (leher, sayap kecil) — sayap bisa jadi Paket Hemat, bukan sampah.",
       "Ayam segar hari itu lebih baik untuk tekstur; ayam beku dari supplier yang jelas juga bisa dipakai asal pencairannya benar (bab stok & keamanan pangan)."
      ]
     },
     {
      "heading": "Supplier: dua sumber untuk ayam dan cabai",
      "bullets": [
       "Pasar tradisional pagi hari untuk ayam potong segar — kenali satu-dua pedagang langganan, tanyakan harga per kilo dan per ekor, dan apakah bisa antar atau disiapkan potongannya.",
       "Supplier ayam beku/grosir sebagai cadangan saat pasar kosong atau harga melonjak; bandingkan harga per kilo bersihnya, bukan per bungkus.",
       "Cabai rawit dan bawang putih: beli mengikuti kebutuhan beberapa hari; cabai adalah bahan paling mudah membuat HPP jebol saat harganya naik.",
       "Catat harga beli tiap belanja (ayam per kg, minyak per liter, cabai per kg) — catatan ini yang memberi tahu kapan harga jual harus ditinjau."
      ],
      "note": "Harga daging ayam ras di pasar tradisional bergerak dari minggu ke minggu dan naik menjelang hari besar. Jangan mengunci harga jual berbulan-bulan tanpa meninjau HPP; sebaliknya jangan menaikkan harga tiap ada kenaikan kecil — sesuaikan berkala dan sampaikan ke pelanggan rutin."
     },
     {
      "heading": "Marinasi standar: takaran tertulis, disimpan dingin",
      "bullets": [
       "Tulis resep marinasi per kilo ayam dalam gram/sendok takar: garam, bawang putih, ketumbar/lada, dan bumbu andalanmu — bukan kira-kira segenggam.",
       "Ayam dimarinasi dalam wadah tertutup di kulkas (0–4°C), bukan dibiarkan di suhu ruang. Marinasi semalam di kulkas memberi rasa lebih meresap; marinasi singkat sebelum goreng juga boleh asal takarannya sama.",
       "Sisa cairan marinasi yang sudah menyentuh ayam mentah jangan dipakai jadi saus/sambal kecuali dididihkan dulu — lebih aman dibuang.",
       "Tepung crispy: kunci campuran tepung dan bumbunya per kilo, simpan kering tertutup; tepung sisa penepungan yang sudah kena ayam mentah tidak dipakai ulang untuk batch berikutnya."
      ]
     },
     {
      "heading": "Saat harga ayam/cabai naik",
      "paragraphs": [
       "Tiga langkah berurutan: pertama, hitung ulang HPP dengan harga terbaru dan lihat apakah margin masih aman; kedua, atur komposisi yang jujur (add-on didorong, level pedas tinggi dikenai tambah biaya, paket hemat sayap ditonjolkan); ketiga, naikkan harga menu dengan pemberitahuan ke pelanggan rutin. Mengecilkan potongan ayam diam-diam adalah cara tercepat kehilangan pembeli tetap."
      ]
     }
    ],
    "documents": [
     "sop-marinasi-ayam-geprek",
     "daftar-belanja-ayam-geprek"
    ],
    "checklist": [
     "Kunci potongan andalan dan berat target per potong",
     "Bandingkan harga 2 supplier ayam dan 1 cadangan",
     "Tulis resep marinasi & tepung per kilo ayam",
     "Catat harga ayam, minyak, cabai tiap belanja"
    ]
   },
   {
    "title": "Produksi: Goreng & Sambal",
    "subtitle": "Batch kecil mengikuti jam makan, sambal digeprek dadakan",
    "summary": "Ayam crispy yang menunggu terlalu lama kehilangan renyahnya, dan sambal stok lama kehilangan segarnya. Bab ini mengatur produksi per batch kecil dan urutan geprek supaya porsi ke-1 dan ke-50 sama enaknya.",
    "sections": [
     {
      "heading": "Goreng per batch mengikuti gelombang pembeli",
      "bullets": [
       "Jangan goreng semua stok pagi hari. Goreng batch pertama menjelang jam makan siang, batch berikutnya mengikuti pesanan yang masuk.",
       "Suhu minyak stabil dan ayam tidak berdesakan: wajan yang terlalu penuh menurunkan suhu, tepung menyerap minyak, hasil lembek dan berminyak.",
       "Ayam matang sempurna: daging tidak lagi merah muda, cairan yang keluar bening; bagian dalam ayam harus matang merata (patokan suhu internal aman sekitar 74–75°C bila kamu memakai termometer dapur).",
       "Tiriskan tegak di peniris, jangan ditumpuk panas-panas di wadah tertutup — uapnya membuat tepung lembek."
      ],
      "note": "Ayam yang sudah digoreng dan tidak habis dalam gelombang itu jangan digoreng ulang berkali-kali untuk dijual sebagai baru. Catat jumlah sisa tiap hari: pola sisa adalah bahan mengatur ukuran batch, bukan bahan mengorbankan kualitas."
     },
     {
      "heading": "Sambal bawang digeprek dadakan",
      "bullets": [
       "Siapkan bahan sambal per hari: cabai rawit, bawang putih, garam (dan gula sedikit bila itu resepmu) — ulek/geprek per pesanan sesuai level pedas Bab 2.",
       "Siram minyak panas secukupnya dari penggorengan yang masih bersih untuk mengeluarkan aroma bawang; jangan memakai minyak yang sudah gelap dan berbau tengik untuk sambal.",
       "Ayam digeprek di atas sambal sampai sambal menempel, bukan dihancurkan sampai dagingnya lepas dari tulang semua — pembeli ingin ayam geprek, bukan ayam suwir.",
       "Cobek dan ulekan dicuci berkala di sela pesanan, terutama sesudah level sangat pedas supaya pesanan tidak pedas berikutnya tidak ikut pedas."
      ]
     },
     {
      "heading": "Urutan satu pesanan dari chat sampai bungkus",
      "bullets": [
       "Pesanan masuk → catat menu, level pedas, jumlah, nama, dan cara ambil/antar (formulir pesanan dirujuk bab jualan).",
       "Ambil ayam batch yang paling dulu digoreng (yang masuk etalase duluan, keluar duluan).",
       "Geprek sambal sesuai level, susun nasi–ayam–lalapan, cek kelengkapan sebelum box ditutup.",
       "Tulis level pedas di kemasan untuk pesanan rombongan supaya tidak tertukar antar pembeli."
      ]
     },
     {
      "heading": "Cek kualitas sebelum keluar dapur",
      "bullets": [
       "Renyah: tepung tidak lembek dan tidak berminyak berlebihan.",
       "Rasa: cicip sambal dan satu potong dari batch baru sebelum dijual.",
       "Porsi: ukuran ayam dan nasi sesuai patokan menu, lalapan segar tidak layu.",
       "Kelengkapan: sendok, tisu, saus sachet untuk crispy polos tidak tertinggal."
      ]
     }
    ],
    "documents": [
     "sop-goreng-sambal-ayam-geprek",
     "sop-keamanan-pangan-ayam-geprek"
    ],
    "checklist": [
     "Tetapkan ukuran batch goreng per gelombang makan",
     "Kunci urutan geprek sambal per level pedas",
     "Tulis patokan matang dan cara meniriskan ayam",
     "Catat ayam sisa tiap hari untuk mengatur batch"
    ]
   },
   {
    "title": "Stok & Keamanan Pangan",
    "subtitle": "Ayam mentah, suhu simpan, dan minyak goreng yang aman",
    "summary": "Ayam mentah adalah bahan berisiko tinggi: salah simpan, bakteri berkembang; salah pakai minyak, rasa dan kesehatan pembeli yang kena. Bab ini memasang pagar keamanan pangannya dengan bahasa sederhana.",
    "sections": [
     {
      "heading": "Suhu simpan dan pencairan ayam",
      "bullets": [
       "Ayam segar disimpan di kulkas 0–4°C dalam wadah tertutup, terpisah dan di bawah makanan matang supaya cairannya tidak menetes ke makanan lain.",
       "Ayam beku disimpan di freezer sekitar −18°C; cairkan di kulkas atau air dingin mengalir, bukan dibiarkan di suhu ruang berjam-jam.",
       "Ayam mentah jangan dibiarkan di suhu ruang lebih dari 2 jam (lebih singkat bila dapur sangat panas) — termasuk saat marinasi dan antre penepungan.",
       "Ayam matang yang tidak segera dijual jangan dibiarkan terbuka berjam-jam; sisa yang ragu kualitasnya dibuang, bukan diselamatkan."
      ]
     },
     {
      "heading": "Cegah kontaminasi silang",
      "bullets": [
       "Pisahkan talenan, pisau, dan wadah ayam mentah dari lalapan, nasi, dan makanan matang.",
       "Cuci tangan dengan sabun sebelum produksi, sesudah memegang ayam mentah, uang, dan sampah.",
       "Lalapan dicuci air bersih mengalir dan disimpan terpisah dari ayam mentah.",
       "Rambut diikat, kuku pendek, luka ditutup; yang sedang sakit perut/diare jangan menangani makanan."
      ]
     },
     {
      "heading": "Minyak goreng: saring, batasi, ganti",
      "bullets": [
       "Saring ampas tepung setiap selesai batch; ampas yang mengendap membuat minyak cepat gelap dan pahit.",
       "Minyak bekas pakai ulang ada batasnya: patokan aman yang umum dirujuk adalah maksimal 2–3 kali penggorengan, dan untuk gorengan bertepung minyak lebih cepat kotor — ganti lebih cepat bila tanda rusak muncul.",
       "Tanda minyak harus diganti: warna gelap kehitaman, bau tengik, berbusa, lebih kental, cepat berasap, dan gorengan cepat gosong atau terasa gatal di tenggorokan.",
       "Jangan mencampur minyak bekas dengan minyak baru untuk menyamarkan warna; itu tidak membuat minyak bekas jadi aman.",
       "Minyak jelantah ditampung di jeriken tertutup dan diserahkan ke bank sampah/pengepul resmi bila ada di daerahmu — jangan dibuang ke saluran air atau tanah, dan jangan dijual ke pihak yang mungkin menjualnya lagi sebagai minyak goreng."
      ],
      "note": "Biaya ganti minyak yang jujur sudah harus masuk HPP (komponen serapan minyak di bahan dan lain-lain). Menghemat dengan memakai jelantah tanpa batas memindahkan biaya ke kesehatan pembeli dan reputasimu."
     },
     {
      "heading": "Stok minimum dan FIFO",
      "bullets": [
       "Stok minimum ayam = kebutuhan satu gelombang makan tersibuk; di bawah itu, belanja sebelum membuka pesanan berikutnya.",
       "Bahan kering (tepung, beras, kemasan) boleh stok 1–3 minggu bila kering dan tertutup; beri tanggal pada kemasan yang dibuka.",
       "Pakai urutan FIFO: yang masuk duluan dipakai duluan, untuk ayam, cabai, dan kemasan.",
       "Catat bahan terbuang (ayam sisa, sambal sisa, minyak diganti) — waste yang tercatat bisa dikurangi, waste yang disembunyikan menggerus margin diam-diam."
      ]
     }
    ],
    "documents": [
     "sop-keamanan-pangan-ayam-geprek",
     "kartu-stok-ayam-geprek"
    ],
    "checklist": [
     "Siapkan wadah tertutup & area kulkas khusus ayam mentah",
     "Tetapkan aturan ganti minyak dan tanda-tandanya",
     "Tetapkan stok minimum ayam, cabai, dan kemasan",
     "Biasakan catat waste harian (sisa ayam & bahan terbuang)"
    ]
   },
   {
    "title": "Jualan: WhatsApp, Online & Titip",
    "subtitle": "Tiga jalur penjualan dari dapur rumah",
    "summary": "Dapur rumahan tidak punya etalase jalanan, jadi jalur jualannya harus aktif: WhatsApp untuk pembeli dekat, aplikasi pesan-antar untuk jangkauan, dan titip paket ke kantin/warung untuk gelombang yang sudah pasti.",
    "sections": [
     {
      "heading": "WhatsApp: jalur termurah dan paling setia",
      "bullets": [
       "Katalog WhatsApp berisi foto tiap menu, harga, level pedas, jam buka, radius antar, dan ongkir/minimal order — menjawab sebelum ditanya.",
       "Status WhatsApp tiap gelombang: foto batch ayam baru matang dan sambal digeprek membangun bukti kamu buka dan segar.",
       "Format pesanan yang rapi: nama, menu + level pedas, jumlah, alamat/patokan, jam antar/ambil, pembayaran. Format lengkapnya di dokumen Formulir Pesanan yang dirujuk bab ini.",
       "Pesanan rombongan kantor/kos: minta DP atau pembayaran di muka untuk jumlah besar, dan kunci jam antarnya supaya batch gorengmu terjadwal."
      ]
     },
     {
      "heading": "Contoh script WhatsApp singkat",
      "paragraphs": [
       "Sesuaikan nama dan konteksnya, jangan kirim massal tanpa izin ke nomor yang tidak dikenal:",
       "“Halo Kak, saya [nama] dari [nama usaha] di [lingkungan]. Kami jual nasi ayam geprek sambal bawang digeprek dadakan, level pedas 0–5, mulai Rp[harga] per porsi. Buka jam [jam]–[jam], bisa antar radius [x] km. Boleh saya kirimkan menunya? Hari ini ada batch baru matang jam [jam].”",
       "“Siap Kak, pesanan diterima: [jumlah] Nasi Ayam Geprek Level [x], total Rp[total] termasuk ongkir. Diantar jam [jam] ke [alamat]. Pembayaran bisa tunai/transfer/QRIS. Terima kasih Kak.”"
      ],
      "note": "Script lengkap penawaran, konfirmasi, dan follow-up ada di dokumen Script WhatsApp Ayam Geprek yang dirujuk bab ini."
     },
     {
      "heading": "Aplikasi pesan-antar: jangkauan dengan komisi",
      "bullets": [
       "Daftar sebagai mitra merchant sesuai syarat platform (biasanya butuh identitas usaha/NIB dan rekening/e-wallet); baca ketentuan komisi dan pencairannya sebelum menentukan harga online (Bab 2).",
       "Foto menu terang dan jujur sesuai porsi nyata; nama menu menulis level pedas dengan jelas supaya pembeli tidak salah pesan.",
       "Jaga waktu siapkan pesanan: batch gorengmu harus sanggup mengikuti pesanan online di jam ramai, atau matikan sementara menu saat dapur penuh daripada membuat semua pesanan terlambat.",
       "Rating dan ulasan adalah etalase onlinemu: balas ulasan buruk dengan sopan dan perbaiki penyebabnya, jangan berdebat."
      ]
     },
     {
      "heading": "Titip paket ke kantin/warung",
      "bullets": [
       "Tawarkan paket nasi ayam geprek siap jual ke kantin sekolah/kantor atau warung yang tidak punya menu ayam, dengan harga titip dan jumlah harian yang disepakati tertulis.",
       "Sepakati jam antar pagi/siang, batas jam jual, dan bagaimana sisa yang tidak habis diperlakukan — makanan matang tidak boleh dijual lagi keesokan harinya.",
       "Mulai jumlah kecil untuk menguji habis-tidaknya; naikkan bertahap berdasarkan catatan penjualan titipan, bukan harapan."
      ]
     }
    ],
    "documents": [
     "script-wa-ayam-geprek",
     "formulir-pesanan-ayam-geprek"
    ],
    "checklist": [
     "Siapkan katalog WhatsApp + format pesanan",
     "Tawarkan ke 20 kontak pertama dengan script",
     "Putuskan jalur online dan hitung harga dari komisinya",
     "Uji titip paket ke 1 kantin/warung dengan jumlah kecil"
    ]
   },
   {
    "title": "Operasional, KPI & SDM",
    "subtitle": "Kas rapi, angka mingguan, dan mengelola helper dapur",
    "summary": "Usaha geprek rumahan bocor bukan karena tidak laku, tapi karena uang usaha tercampur uang dapur, ayam sisa tidak tercatat, dan semua pekerjaan menumpuk di satu orang. Bab ini memasang sistem sederhananya, termasuk manajemen SDM skala dapur rumahan dengan tiga dokumen SDM yang dirujuk di bawah.",
    "sections": [
     {
      "heading": "Pisahkan uang dan catat di kaki5",
      "bullets": [
       "Dompet/rekening khusus usaha: semua pembayaran WhatsApp, online, titipan, dan belanja bahan lewat sini.",
       "Menu, harga jual, dan modal per porsi diisi sendiri di aplikasi kaki5 supaya margin tiap menu terbaca; pesanan dan pengeluaran belanja dicatat di sana.",
       "Gaji pemilik diambil terjadwal (misalnya mingguan) sebesar yang direncanakan di Bab 3, bukan mengambil sisa kas setiap hari.",
       "Pencairan aplikasi online dan pembayaran titipan dicatat tanggalnya — uang yang belum cair bukan uang di tangan."
      ]
     },
     {
      "heading": "KPI mingguan yang cukup dilihat 15 menit",
      "bullets": [
       "Porsi terjual per hari vs target Bab 3, dipisah jalur WhatsApp, online, dan titip.",
       "Sisa margin rata-rata per porsi — turun berarti harga ayam/cabai naik atau diskon kebanyakan.",
       "Ayam sisa/waste per hari dan minyak yang diganti — dua kebocoran khas usaha geprek.",
       "Pesanan ditolak/terlambat di jam ramai — sinyal kapan perlu helper atau batch lebih besar.",
       "Komplain dan penyebabnya (kurang pedas, ayam kecil, lama antar)."
      ]
     },
     {
      "heading": "Izin dan legalitas dasar",
      "paragraphs": [
       "Mulai dari Nomor Induk Berusaha (NIB) lewat OSS — gratis dan menjadi identitas usahamu, termasuk untuk daftar aplikasi pesan-antar. Ayam geprek siap saji yang dijual segar hari itu umumnya bukan produk kemasan berlabel P-IRT; P-IRT/SPP-IRT relevan bila kamu menjual produk olahan rumahan dalam kemasan yang tahan lebih dari 7 hari (misalnya sambal botol). Untuk kebersihan tempat pengolahan makanan dan izin lokasi/lapak, tanyakan ketentuan Dinas Kesehatan dan pemerintah setempat — syaratnya bisa berbeda antar daerah, termasuk sertifikat laik higiene sanitasi untuk usaha makanan.",
       "Soal halal: jangan memasang logo atau mengklaim bersertifikat halal sebelum sertifikatnya benar-benar terbit. Bila pelanggan atau platform menanyakannya, urus lewat jalur resmi BPJPH sesuai skala usahamu dan jawab apa adanya selama proses berjalan."
      ]
     },
     {
      "heading": "Manajemen SDM: dari kerja sendiri ke helper",
      "paragraphs": [
       "Skala geprek rumahan tidak butuh struktur karyawan rumit. Yang dibutuhkan pembagian peran tertulis supaya jam ramai tidak bergantung pada tenaga satu orang. Tiga dokumen SDM bab ini adalah alat kerjanya: Uraian Tugas & Pembagian Peran, Jadwal Kerja, Upah & Bonus, dan Checklist Pelatihan, Penilaian & Serah Terima Ayam Geprek Rumahan."
      ],
      "bullets": [
       "Pemilik memegang kas, belanja, resep marinasi/sambal, dan cek kualitas terakhir — bagian penentu reputasi tidak didelegasikan dulu.",
       "Helper goreng membantu penepungan dan penggorengan per batch mengikuti SOP; dipanggil pada jam ramai/hari pesanan besar sebelum digaji tetap.",
       "Helper geprek & packing menggeprek sambal per level, menyusun porsi, dan melayani ambil/antar — tahap yang paling sering salah level justru di sini.",
       "Upah helper ditetapkan tertulis (per jam ramai, per hari, atau per batch) dan masuk hitungan HPP per porsi; bonus hanya untuk ukuran yang bisa dicek: pesanan tepat waktu, level pedas tidak salah, waste rendah.",
       "Helper baru dilatih dari SOP tertulis: keamanan pangan ayam, marinasi, goreng, sambal per level, dan sikap melayani. Penilaian sederhana tiap periode: porsi per jam ramai, kesalahan level/komplain, waste, kebersihan, ketepatan jam masuk.",
       "Bila helper berhenti, serah terima tertulis: resep dan level pedas, stok dihitung bersama, daftar pelanggan tetap milik usaha, upah terakhir dicatat tanda terimanya."
      ],
      "note": "Sinyal waktunya memakai helper: kamu mulai menolak pesanan jam ramai, antrean membuat pembeli pergi, atau kualitas turun saat pesanan besar. Sinyal belum waktunya: penjualan masih sporadis dan margin belum menutup upah helper — perbaiki harga/menu dulu."
     }
    ],
    "documents": [
     "uraian-tugas-ayam-geprek",
     "jadwal-upah-ayam-geprek",
     "pelatihan-penilaian-serah-terima-ayam-geprek",
     "catatan-komplain-ayam-geprek"
    ],
    "checklist": [
     "Pisahkan dompet/rekening usaha dari pribadi",
     "Isi menu, harga, & modal per porsi di kaki5",
     "Urus NIB dan tanyakan syarat higiene/lokasi setempat",
     "Review KPI mingguan dan susun pembagian peran helper"
    ]
   },
   {
    "title": "Target 90 Hari",
    "subtitle": "Milestone 30/60/90 hari dan risiko yang diantisipasi",
    "summary": "Tiga bulan pertama adalah masa membuktikan pasar dan merapikan dapur, bukan mengejar semua pesanan. Bab ini memberi milestone bertahap dan pasangan risiko–pencegahannya.",
    "sections": [
     {
      "heading": "Milestone bertahap (sesuaikan dengan kapasitasmu)",
      "bullets": [
       "30 hari: menu dan level pedas terkunci, katalog WhatsApp jadi, tester dan pesanan uji pertama selesai, HPP terverifikasi dari belanja nyata, ukuran batch per gelombang mulai terbaca dari catatan sisa.",
       "60 hari: ada pembeli yang pesan berulang tiap minggu, satu jalur tambahan (online atau titip) berjalan teruji, SOP goreng–sambal tidak lagi berubah-ubah, rekap kas dan waste berjalan tiap minggu.",
       "90 hari: mendekati target porsi per hari dari Bab 3 pada hari jualan, tahu menu dan level pedas mana yang paling laku dan paling untung, keputusan helper/alat berdasarkan data pesanan ditolak."
      ],
      "note": "Milestone ini alat ukur kemajuan, bukan janji hasil. Pasar tiap lingkungan berbeda; yang penting arahnya naik dan angkanya kamu tahu."
     },
     {
      "heading": "Risiko utama dan pencegahannya",
      "bullets": [
       "Harga ayam, minyak, cabai naik → HPP ditinjau berkala, supplier cadangan, tambah biaya level pedas tinggi tertulis, harga dinaikkan berkala dengan pemberitahuan.",
       "Ayam sisa batch tidak habis → goreng per batch mengikuti gelombang, catat sisa harian, titipan dimulai jumlah kecil.",
       "Kualitas tidak konsisten → marinasi dan level pedas tertulis, cicip batch baru, helper dilatih dari SOP.",
       "Keamanan pangan lengah → suhu simpan, pisah mentah–matang, minyak diganti pada batasnya; satu kejadian keracunan menghabiskan reputasi.",
       "Kelelahan pemilik → batas pesanan per gelombang, helper jam ramai, hari libur terjadwal.",
       "Ketergantungan satu jalur → WhatsApp, online, dan titip dibangun bertahap; komisi dan pencairan online dipahami sejak awal."
      ]
     },
     {
      "heading": "Batas evaluasi yang jujur",
      "paragraphs": [
       "Tetapkan sejak awal berapa lama dan berapa modal uji yang kamu relakan. Contohnya, evaluasi serius di hari ke-90: bila pembeli berulang belum terbentuk padahal tester, penawaran, dan satu jalur tambahan sudah dijalankan, perbaiki menu/harga/sasaran sekali lagi atau berhenti dengan kerugian terbatas. Keputusan berdasarkan catatan penjualan dan waste, bukan perasaan."
      ]
     }
    ],
    "documents": [
     "catatan-komplain-ayam-geprek"
    ],
    "checklist": [
     "Tulis target porsi & pembeli berulang 30/60/90 hari",
     "Siapkan pencegahan risiko utama usaha geprek",
     "Tentukan batas modal uji sebelum evaluasi ulang",
     "Jadwalkan evaluasi hari ke-90 dari sekarang"
    ]
   }
  ],
  "worksheet": [
   [
    {
     "checklistIndex": 0,
     "hint": "Harga dan ukuran porsi pesaing jadi pembanding harga menumu di Bab 2.",
     "fields": [
      {
       "key": "geprek_pesaing",
       "label": "5 pesaing terdekat: nama, harga paket, ukuran ayam",
       "type": "textarea",
       "placeholder": "mis.\nGeprek Bu Sari — Rp15rb, paha kecil, sambal stok\nGeprek Kampus — Rp13rb sayap, level cabai jelas",
       "required": true
      },
      {
       "key": "geprek_celah_pasar",
       "label": "Celah pasar yang kamu ambil",
       "type": "textarea",
       "placeholder": "mis. Sambal digeprek dadakan + antar cepat radius 2 km belum ada",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "fields": [
      {
       "key": "geprek_peta_pembeli",
       "label": "Pembeli radius 3 km + jam ramainya",
       "type": "textarea",
       "placeholder": "mis.\nKos Melati — ramai 18.00–21.00\nBengkel Jaya — makan siang 12.00, rombongan",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "fields": [
      {
       "key": "geprek_budget_pembeli",
       "label": "Harga per porsi yang disebut pembeli",
       "type": "number",
       "placeholder": "17000",
       "unit": "Rp/porsi",
       "required": true
      },
      {
       "key": "geprek_catatan_wawancara",
       "label": "Catatan tanya 10 calon pembeli",
       "type": "textarea",
       "placeholder": "Beli di mana, level pedas, alasan kapok…",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "fields": [
      {
       "key": "geprek_hasil_tester",
       "label": "Hasil tester & sinyal beli",
       "type": "textarea",
       "placeholder": "mis. Anak kos Melati: renyah pas, tanya harga untuk pesan tiap malam…",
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
       "key": "geprek_menu_standar_harga",
       "label": "Nasi Ayam Geprek Standar — harga",
       "type": "number",
       "placeholder": "17000",
       "unit": "Rp/porsi",
       "required": true
      },
      {
       "key": "geprek_menu_crispy_harga",
       "label": "Nasi Ayam Crispy — harga",
       "type": "number",
       "placeholder": "16000",
       "unit": "Rp/porsi",
       "required": true
      },
      {
       "key": "geprek_menu_tanpa_nasi_harga",
       "label": "Ayam Geprek Tanpa Nasi — harga",
       "type": "number",
       "placeholder": "12000",
       "unit": "Rp/potong",
       "required": true
      },
      {
       "key": "geprek_menu_hemat_harga",
       "label": "Paket Hemat Sayap — harga",
       "type": "number",
       "placeholder": "13000",
       "unit": "Rp/porsi"
      }
     ]
    },
    {
     "checklistIndex": 1,
     "fields": [
      {
       "key": "geprek_level_pedas",
       "label": "Level pedas: jumlah cabai per level",
       "type": "textarea",
       "placeholder": "mis. L0 tanpa cabai, L1 3, L2 5, L3 8, L5 15 cabai rawit",
       "required": true
      },
      {
       "key": "geprek_biaya_level_tinggi",
       "label": "Tambah biaya level tertinggi (bila ada)",
       "type": "number",
       "placeholder": "2000",
       "unit": "Rp/porsi"
      }
     ]
    },
    {
     "checklistIndex": 2,
     "fields": [
      {
       "key": "geprek_addon",
       "label": "Add-on + harga",
       "type": "textarea",
       "placeholder": "mis. Tambah nasi Rp4rb, telur Rp4rb, es teh Rp3rb, sambal ekstra Rp2rb",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "fields": [
      {
       "key": "geprek_komisi_online",
       "label": "Komisi platform online yang akan dipakai",
       "type": "number",
       "placeholder": "20",
       "unit": "%",
       "required": true
      },
      {
       "key": "geprek_harga_online",
       "label": "Harga porsi standar di aplikasi online",
       "type": "number",
       "placeholder": "21500",
       "unit": "Rp/porsi",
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
       "key": "geprek_modal_alat",
       "label": "Modal alat wajib",
       "type": "number",
       "placeholder": "2800000",
       "unit": "Rp",
       "required": true
      },
      {
       "key": "geprek_modal_stok_awal",
       "label": "Stok awal bahan & kemasan",
       "type": "number",
       "placeholder": "800000",
       "unit": "Rp",
       "required": true
      },
      {
       "key": "geprek_dana_cadangan",
       "label": "Dana cadangan operasional",
       "type": "number",
       "placeholder": "700000",
       "unit": "Rp",
       "required": true
      },
      {
       "key": "geprek_alat_menyusul",
       "label": "Alat menyusul (dari keuntungan)",
       "type": "text",
       "placeholder": "mis. Freezer box kecil, booth lipat"
      }
     ]
    },
    {
     "checklistIndex": 1,
     "fields": [
      {
       "key": "geprek_uji_batch_potong",
       "label": "Uji 1 batch — jumlah potong",
       "type": "number",
       "placeholder": "20",
       "unit": "potong",
       "required": true
      },
      {
       "key": "geprek_uji_batch_menit",
       "label": "Uji 1 batch — waktu goreng sampai siap",
       "type": "number",
       "placeholder": "25",
       "unit": "menit",
       "required": true
      },
      {
       "key": "geprek_kapasitas_jam_ramai",
       "label": "Kapasitas jujur per jam ramai",
       "type": "number",
       "placeholder": "40",
       "unit": "porsi/jam",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "hint": "HPP Geprek Standar dari belanja nyatamu, menggantikan angka contoh materi.",
     "fields": [
      {
       "key": "geprek_hpp_bahan",
       "label": "Bahan per porsi (ayam, tepung, minyak, beras, sambal)",
       "type": "number",
       "placeholder": "9000",
       "unit": "Rp/porsi",
       "required": true
      },
      {
       "key": "geprek_hpp_kemasan",
       "label": "Kemasan per porsi",
       "type": "number",
       "placeholder": "1300",
       "unit": "Rp/porsi",
       "required": true
      },
      {
       "key": "geprek_hpp_lain",
       "label": "Lain-lain per porsi (gas, listrik, helper)",
       "type": "number",
       "placeholder": "900",
       "unit": "Rp/porsi",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "fields": [
      {
       "key": "geprek_biaya_tetap_bulan",
       "label": "Biaya tetap per bulan",
       "type": "number",
       "placeholder": "900000",
       "unit": "Rp/bln",
       "required": true
      },
      {
       "key": "geprek_target_penghasilan",
       "label": "Target penghasilan pemilik",
       "type": "number",
       "placeholder": "3500000",
       "unit": "Rp/bln",
       "required": true
      },
      {
       "key": "geprek_hari_jualan",
       "label": "Hari jualan per bulan",
       "type": "number",
       "placeholder": "26",
       "unit": "hari",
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
       "key": "geprek_potongan_andalan",
       "label": "Potongan andalan + berat target per potong",
       "type": "text",
       "placeholder": "mis. Paha bawah ±120 gram, 1 ekor potong 10",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "fields": [
      {
       "key": "geprek_supplier_ayam",
       "label": "Supplier ayam utama + cadangan + harga per kg",
       "type": "textarea",
       "placeholder": "mis. Pasar pagi lapak Pak Dedi Rp38rb/kg; cadangan grosir beku Rp36rb/kg (cek 12 Des)",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "fields": [
      {
       "key": "geprek_resep_marinasi",
       "label": "Resep marinasi & tepung per kilo ayam",
       "type": "textarea",
       "placeholder": "Bumbu marinasi per kg…, campuran tepung per kg…",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "fields": [
      {
       "key": "geprek_harga_bahan_terakhir",
       "label": "Harga terakhir: ayam/kg, minyak/liter, cabai/kg",
       "type": "textarea",
       "placeholder": "mis. Ayam Rp38rb/kg, minyak Rp19rb/L, cabai rawit Rp60rb/kg — 12 Des",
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
       "key": "geprek_batch_gelombang",
       "label": "Ukuran batch per gelombang makan",
       "type": "textarea",
       "placeholder": "mis. Siang batch 20 potong jam 11.00, lanjut per pesanan; malam batch 15 jam 17.30",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "fields": [
      {
       "key": "geprek_urutan_geprek",
       "label": "Urutan geprek sambal per level",
       "type": "textarea",
       "placeholder": "Cabai+bawang+garam diulek, siram minyak panas bersih, ayam digeprek di atasnya…",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "fields": [
      {
       "key": "geprek_patokan_matang",
       "label": "Patokan matang & cara meniriskan",
       "type": "textarea",
       "placeholder": "mis. Daging tidak merah muda, cairan bening; tiriskan tegak, tidak ditumpuk tertutup",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "fields": [
      {
       "key": "geprek_catatan_sisa",
       "label": "Catatan ayam sisa harian",
       "type": "textarea",
       "placeholder": "Tanggal — sisa potong — penyebab (hujan, batch kebesaran…)",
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
       "key": "geprek_simpan_ayam",
       "label": "Cara simpan ayam mentah di kulkas/freezer",
       "type": "textarea",
       "placeholder": "mis. Wadah tertutup rak bawah kulkas 0–4°C, terpisah dari lalapan",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "fields": [
      {
       "key": "geprek_aturan_minyak",
       "label": "Aturan ganti minyakmu",
       "type": "textarea",
       "placeholder": "mis. Saring tiap batch; ganti maks 2–3x goreng atau bila gelap/tengik/berbusa",
       "required": true
      },
      {
       "key": "geprek_jelantah",
       "label": "Jelantah diserahkan ke mana",
       "type": "text",
       "placeholder": "mis. Jeriken tertutup ke bank sampah RT"
      }
     ]
    },
    {
     "checklistIndex": 2,
     "fields": [
      {
       "key": "geprek_stok_minimum",
       "label": "Stok minimum ayam, cabai, kemasan",
       "type": "textarea",
       "placeholder": "mis. Ayam 5 kg, cabai 1 kg, box 100 pcs",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "fields": [
      {
       "key": "geprek_waste_harian",
       "label": "Waste harian yang dicatat",
       "type": "textarea",
       "placeholder": "Sisa ayam, sambal terbuang, minyak diganti — cara mencatatnya…",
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
       "key": "geprek_katalog_wa",
       "label": "Katalog WhatsApp",
       "type": "textarea",
       "placeholder": "Foto menu, harga, level pedas, jam buka, radius antar — sudah siap / yang kurang…",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "fields": [
      {
       "key": "geprek_kontak_pertama",
       "label": "20 kontak pertama yang ditawari",
       "type": "textarea",
       "placeholder": "Satu baris satu kontak + tanggal ditawari",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "fields": [
      {
       "key": "geprek_jalur_online",
       "label": "Keputusan jalur online + syaratnya",
       "type": "textarea",
       "placeholder": "Platform, komisi, syarat daftar, harga online…",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "fields": [
      {
       "key": "geprek_titipan",
       "label": "Uji titip paket: tempat, jumlah, hasil",
       "type": "textarea",
       "placeholder": "mis. Kantin SDN 01, titip 15 paket, habis 12 — naikkan/turunkan…",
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
       "key": "geprek_rekening_usaha",
       "label": "Dompet/rekening usaha",
       "type": "text",
       "placeholder": "mis. E-wallet khusus usaha, terpisah dari dapur",
       "required": true
      },
      {
       "key": "geprek_gaji_pemilik",
       "label": "Gaji pemilik terjadwal",
       "type": "number",
       "placeholder": "875000",
       "unit": "Rp/minggu"
      }
     ]
    },
    {
     "checklistIndex": 1,
     "fields": [
      {
       "key": "geprek_menu_di_kaki5",
       "label": "Menu, harga & modal per porsi di kaki5",
       "type": "textarea",
       "placeholder": "Menu yang sudah terisi + modal per porsinya",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "fields": [
      {
       "key": "geprek_status_izin",
       "label": "Status NIB & syarat higiene/lokasi",
       "type": "textarea",
       "placeholder": "NIB sudah/belum; ketentuan dinkes setempat yang sudah ditanyakan…",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "fields": [
      {
       "key": "geprek_kpi_mingguan",
       "label": "KPI minggu ini",
       "type": "textarea",
       "placeholder": "Porsi/hari per jalur, margin rata-rata, waste, komplain",
       "required": true
      },
      {
       "key": "geprek_pembagian_peran",
       "label": "Pembagian peran pemilik & helper",
       "type": "textarea",
       "placeholder": "Siapa pegang kas/resep, siapa goreng, siapa geprek-packing",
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
       "key": "geprek_target_30",
       "label": "Target 30 hari",
       "type": "textarea",
       "placeholder": "mis. Menu terkunci, katalog jadi, HPP terverifikasi",
       "required": true
      },
      {
       "key": "geprek_target_60",
       "label": "Target 60 hari",
       "type": "textarea",
       "placeholder": "mis. Pembeli berulang mingguan, 1 jalur tambahan teruji",
       "required": true
      },
      {
       "key": "geprek_target_90",
       "label": "Target 90 hari",
       "type": "textarea",
       "placeholder": "mis. Mendekati target porsi/hari Bab 3",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 1,
     "fields": [
      {
       "key": "geprek_pencegahan_risiko",
       "label": "Pencegahan risiko utamamu",
       "type": "textarea",
       "placeholder": "Harga ayam/cabai naik, ayam sisa, keamanan pangan — pencegahanmu…",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 2,
     "fields": [
      {
       "key": "geprek_batas_modal_uji",
       "label": "Batas modal uji sebelum evaluasi",
       "type": "number",
       "placeholder": "4500000",
       "unit": "Rp",
       "required": true
      }
     ]
    },
    {
     "checklistIndex": 3,
     "fields": [
      {
       "key": "geprek_tanggal_evaluasi",
       "label": "Tanggal evaluasi hari ke-90",
       "type": "text",
       "placeholder": "mis. 12 Maret 2027",
       "required": true
      }
     ]
    }
   ]
  ],
  "sop": [
   {
    "id": "sop-marinasi-ayam-geprek",
    "category": "SOP produksi",
    "title": "SOP Marinasi & Penepungan Ayam Crispy",
    "purpose": "Memastikan ayam termarinasi merata dengan takaran yang sama setiap hari dan penepungan menghasilkan lapisan renyah yang konsisten.",
    "useWhen": "Dipakai setiap menyiapkan ayam sebelum gelombang goreng, pagi dan sore.",
    "sections": [
     {
      "heading": "Marinasi",
      "items": [
       "Ayam potong ________ kg ditimbang; potongan yang ukurannya jauh dari patokan dipisahkan untuk paket hemat.",
       "Bumbu marinasi per kilo ayam: garam ________, bawang putih ________, bumbu lain ________ — ditakar, bukan kira-kira.",
       "Lumuri merata, masukkan wadah tertutup, simpan di kulkas 0–4°C minimal ________ jam / semalam; jangan marinasi di suhu ruang.",
       "Sisa cairan marinasi yang menyentuh ayam mentah dibuang, tidak dipakai jadi saus kecuali dididihkan."
      ]
     },
     {
      "heading": "Penepungan",
      "items": [
       "Campuran tepung per kilo: tepung ________, bumbu ________, disimpan kering tertutup dan diberi tanggal buka.",
       "Ayam ditiriskan dari marinasi, ditepungi sambil ditekan ringan supaya lapisan menempel dan keritingnya terbentuk.",
       "Tepung sisa penepungan yang sudah kena ayam mentah tidak dipakai ulang untuk batch berikutnya.",
       "Ayam bertepung segera digoreng; jangan dibiarkan menunggu lama sampai tepung lembap."
      ]
     }
    ]
   },
   {
    "id": "sop-goreng-sambal-ayam-geprek",
    "category": "SOP produksi",
    "title": "SOP Goreng Batch & Sambal Geprek Dadakan",
    "purpose": "Mengatur penggorengan per batch mengikuti gelombang pembeli dan penggeprekan sambal per level pedas supaya ayam renyah dan sambal segar di setiap porsi.",
    "useWhen": "Dipakai di setiap gelombang makan siang dan malam.",
    "sections": [
     {
      "heading": "Goreng per batch",
      "items": [
       "Ukuran batch: ________ potong per gelombang; batch berikutnya mengikuti pesanan masuk, bukan digoreng semua di awal.",
       "Minyak panas stabil sebelum ayam masuk; wajan tidak diisi berdesakan supaya suhu tidak jatuh dan tepung tidak menyerap minyak berlebihan.",
       "Ayam matang merata: daging tidak merah muda, cairan bening (patokan suhu internal aman sekitar 74–75°C bila memakai termometer).",
       "Tiriskan tegak di peniris; ayam matang tidak ditumpuk di wadah tertutup dan yang masuk etalase duluan dijual duluan.",
       "Sisa ayam batch dicatat jumlahnya di akhir gelombang untuk mengatur batch berikutnya."
      ]
     },
     {
      "heading": "Sambal geprek per pesanan",
      "items": [
       "Level pedas mengikuti jumlah cabai yang dikunci: L0 tanpa cabai, L1 ________, L2 ________, L3 ________, L5 ________ cabai rawit.",
       "Cabai, bawang putih, dan garam diulek per pesanan; siram minyak panas yang masih bersih secukupnya.",
       "Ayam digeprek di atas sambal sampai sambal menempel; tulis level pedas di kemasan pesanan rombongan.",
       "Cobek dicuci berkala, terutama sesudah level sangat pedas sebelum pesanan tidak pedas."
      ]
     }
    ]
   },
   {
    "id": "sop-keamanan-pangan-ayam-geprek",
    "category": "SOP kebersihan",
    "title": "SOP Keamanan Pangan Ayam & Minyak Goreng",
    "purpose": "Menjaga ayam mentah, makanan matang, dan minyak goreng tetap aman: suhu simpan benar, tidak ada kontaminasi silang, minyak diganti pada batasnya.",
    "useWhen": "Checklist harian sebelum produksi, selama jualan, dan sesudah tutup.",
    "sections": [
     {
      "heading": "Ayam mentah & kontaminasi silang",
      "items": [
       "Ayam segar di kulkas 0–4°C wadah tertutup, terpisah di bawah makanan matang; ayam beku di freezer sekitar −18°C, dicairkan di kulkas/air dingin mengalir.",
       "Ayam mentah tidak dibiarkan di suhu ruang lebih dari 2 jam, termasuk saat marinasi dan antre penepungan.",
       "Talenan, pisau, dan wadah ayam mentah terpisah dari lalapan, nasi, dan makanan matang.",
       "Cuci tangan dengan sabun sebelum produksi dan sesudah memegang ayam mentah, uang, atau sampah.",
       "Lalapan dicuci air bersih mengalir; bahan yang ragu kualitasnya (bau, warna, lendir) tidak dipakai."
      ]
     },
     {
      "heading": "Minyak goreng & jelantah",
      "items": [
       "Saring ampas tepung setiap selesai batch.",
       "Minyak pakai ulang maksimal 2–3 kali penggorengan; ganti lebih cepat bila gelap kehitaman, bau tengik, berbusa, kental, atau cepat berasap.",
       "Jangan mencampur minyak bekas dengan minyak baru untuk menyamarkan warna.",
       "Jelantah ditampung jeriken tertutup, diserahkan ke bank sampah/pengepul resmi bila ada; tidak dibuang ke saluran air/tanah."
      ]
     }
    ]
   },
   {
    "id": "kartu-stok-ayam-geprek",
    "category": "Kartu stok",
    "title": "Kartu Stok Ayam, Bahan & Kemasan Ayam Geprek",
    "purpose": "Mengendalikan stok ayam segar, cabai, bahan kering, dan kemasan supaya tidak kehabisan di jam ramai dan tidak terbuang karena kedaluwarsa.",
    "useWhen": "Diperbarui setiap belanja dan setiap tutup; dicek fisik seminggu sekali.",
    "sections": [
     {
      "heading": "Format kartu stok",
      "items": [
       "Nama bahan: __________________  Satuan: ________  Stok minimum: ________",
       "Tanggal | Masuk | Keluar untuk produksi | Sisa | Harga beli terakhir | Keterangan.",
       "Satu kartu untuk satu bahan: ayam, cabai rawit, bawang putih, tepung, minyak, beras, box/kemasan."
      ]
     },
     {
      "heading": "Aturan stok",
      "items": [
       "FIFO: yang masuk duluan dipakai duluan, terutama ayam dan cabai.",
       "Stok menyentuh minimum langsung masuk daftar belanja berikutnya.",
       "Harga beli ayam per kg, minyak per liter, cabai per kg dicatat tiap belanja sebagai bahan meninjau HPP.",
       "Bahan terbuang (ayam sisa, cabai busuk, kemasan rusak) dicatat jumlahnya sebagai waste."
      ]
     }
    ]
   },
   {
    "id": "daftar-belanja-ayam-geprek",
    "category": "Dokumen belanja",
    "title": "Daftar Belanja Bahan Ayam Geprek",
    "purpose": "Menerjemahkan target porsi menjadi kebutuhan belanja ayam, cabai, dan bahan lain supaya belanja pas: tidak kurang di jam ramai, tidak berlebih sampai terbuang.",
    "useWhen": "Diisi sebelum belanja ke pasar/supplier, berdasarkan target porsi dan sisa stok.",
    "sections": [
     {
      "heading": "Format daftar belanja",
      "items": [
       "Target jualan: ________ porsi untuk tanggal ____________.",
       "Bahan | Kebutuhan | Stok di dapur | Harus beli | Supplier | Harga satuan | Subtotal.",
       "Ayam potong, cabai rawit, bawang putih, tepung, minyak, beras, lalapan, kemasan — masing-masing satu baris.",
       "Total belanja: Rp____________ dibandingkan jatah HPP target porsi: Rp____________."
      ]
     },
     {
      "heading": "Aturan belanja",
      "items": [
       "Ayam dan cabai dibeli sedekat mungkin dengan hari jualan; bahan kering dan kemasan boleh stok lebih lama.",
       "Harga ayam/cabai yang naik di atas patokan HPP dicatat dan jadi bahan peninjauan harga menu, bukan pengecilan potongan diam-diam.",
       "Supplier cadangan ayam dihubungi bila pasar kosong atau harga melonjak tidak wajar.",
       "Nota belanja disimpan sampai rekap mingguan selesai."
      ]
     }
    ]
   },
   {
    "id": "formulir-pesanan-ayam-geprek",
    "category": "Formulir",
    "title": "Formulir Pesanan Ayam Geprek (WhatsApp, Online, Titip)",
    "purpose": "Satu format catatan untuk semua jalur pesanan supaya menu, level pedas, jam antar, dan pembayaran tidak tercecer di chat.",
    "useWhen": "Diisi untuk setiap pesanan masuk dan pesanan rombongan/titipan.",
    "sections": [
     {
      "heading": "Isian pesanan",
      "items": [
       "Nama pemesan: __________________  No. WA: __________________  Jalur: WA / online / titip / ambil sendiri.",
       "Menu & jumlah: ________________________________  Level pedas per porsi: __________________",
       "Add-on: __________________  Total: Rp____________  Ongkir: Rp____________",
       "Jam antar/ambil: ____________  Alamat + patokan: ______________________________________",
       "Pembayaran: tunai / transfer / QRIS / aplikasi / tempo titipan — status: lunas / DP Rp________ / belum.",
       "Catatan khusus (tanpa lalapan, nasi sedikit/banyak, alergi): ______________________________"
      ]
     },
     {
      "heading": "Cek sebelum produksi",
      "items": [
       "Level pedas tiap porsi jelas dan tertulis; pesanan rombongan diberi tanda di kemasan.",
       "Stok ayam batch cukup untuk pesanan ini tanpa mengorbankan gelombang berikutnya.",
       "Pesanan rombongan besar sudah DP/pembayaran di muka sesuai aturan.",
       "Jam antar masuk akal terhadap antrean dapur saat ini."
      ]
     }
    ]
   },
   {
    "id": "script-wa-ayam-geprek",
    "category": "Script WhatsApp",
    "title": "Script WhatsApp Penawaran, Konfirmasi & Follow-up Ayam Geprek",
    "purpose": "Contoh pesan siap sesuaikan untuk menawarkan ke warga/kos/kantor sekitar, mengonfirmasi pesanan, dan menindaklanjuti pembeli.",
    "useWhen": "Dipakai saat penawaran pertama, konfirmasi pesanan, dan follow-up sesudah tester/pembelian.",
    "sections": [
     {
      "heading": "Penawaran pertama",
      "items": [
       "Halo Kak, saya dari {{nama_usaha}} di {{alamat}}. Kami jual nasi ayam geprek sambal bawang digeprek dadakan, level pedas 0–5, mulai Rp________ per porsi. Buka jam {{jam_operasional}}, bisa antar radius ________ km. Boleh saya kirimkan menunya?",
       "Untuk pesanan rombongan kantor/kos ada harga khusus mulai ________ porsi dan jam antar bisa dijadwalkan. Pesan lewat WA {{wa}} ya Kak."
      ]
     },
     {
      "heading": "Konfirmasi & follow-up",
      "items": [
       "Konfirmasi: Siap Kak, pesanan diterima: ________ Nasi Ayam Geprek Level ________, total Rp________ termasuk ongkir. Diantar jam ________ ke ____________. Pembayaran bisa tunai/transfer/QRIS. Terima kasih Kak — {{nama_usaha}}.",
       "Info batch baru: Halo Kak, batch ayam baru matang jam ________ ini. Yang mau pesan untuk makan siang/malam bisa balas pesan ini, level pedasnya sekalian ya Kak.",
       "Follow-up: Terima kasih sudah pesan di {{nama_usaha}} Kak. Level pedas dan porsinya bagaimana? Masukan Kakak membantu kami menjaga rasa. Besok kami buka jam {{jam_operasional}} seperti biasa."
      ]
     }
    ]
   },
   {
    "id": "catatan-komplain-ayam-geprek",
    "category": "Dokumen komplain",
    "title": "Catatan Komplain & Pesanan Bermasalah Ayam Geprek",
    "purpose": "Mencatat setiap komplain beserta penyebab dan penyelesaiannya supaya kesalahan yang sama — terutama salah level pedas dan lama antar — tidak terulang.",
    "useWhen": "Diisi setiap ada komplain, pesanan batal, atau titipan tidak habis.",
    "sections": [
     {
      "heading": "Format catatan",
      "items": [
       "Tanggal: ____________  Pemesan/jalur: __________________  Menu & level: __________________",
       "Masalah: salah level / kurang pedas / ayam kecil / tidak renyah / lama antar / batal / lainnya: ____________",
       "Penyebab menurut dapur: ______________________________________________________",
       "Penyelesaian ke pembeli: ganti / potongan harga / refund / permintaan maaf: ____________",
       "Biaya penyelesaian: Rp____________."
      ]
     },
     {
      "heading": "Tindak lanjut",
      "items": [
       "Komplain yang sama muncul dua kali berarti SOP-nya yang diperbaiki, bukan orangnya yang disalahkan.",
       "Pembeli yang komplainnya diselesaikan dengan baik dihubungi lagi untuk pesanan berikutnya.",
       "Rekap komplain dibaca bersama KPI mingguan: jumlah komplain per 100 porsi jadi angka kualitas dapur."
      ]
     }
    ]
   },
   {
    "id": "uraian-tugas-ayam-geprek",
    "category": "Dokumen SDM",
    "title": "Uraian Tugas & Pembagian Peran Ayam Geprek Rumahan",
    "purpose": "Menuliskan siapa memegang apa di dapur geprek rumahan supaya jam ramai tidak bergantung pada ingatan dan tenaga satu orang.",
    "useWhen": "Diisi saat mulai memakai helper dan ditinjau bila pembagian kerja berubah.",
    "sections": [
     {
      "heading": "Pembagian peran",
      "items": [
       "Pemilik: kas dan pembayaran, belanja ayam/bahan, resep marinasi dan sambal, cek kualitas terakhir, hubungan pelanggan dan titipan.",
       "Helper goreng: penepungan, penggorengan per batch, penirisan, menyaring minyak, mencatat ayam sisa batch.",
       "Helper geprek & packing: menggeprek sambal per level, menyusun porsi, menulis level di kemasan, melayani ambil/antar dekat.",
       "Satu orang boleh merangkap di jam sepi; di jam ramai peran goreng dan geprek-packing tidak dirangkap orang yang sama bila pesanan menumpuk."
      ]
     },
     {
      "heading": "Aturan kerja",
      "items": [
       "Jam masuk dihitung mundur dari gelombang makan: persiapan selesai sebelum pesanan pertama masuk.",
       "Cara izin dan pengganti bila berhalangan disepakati tertulis: ______________________________.",
       "Bahan, alat, dan daftar pelanggan adalah milik usaha; tidak dipakai untuk jualan pribadi.",
       "Kesalahan level, ayam sisa besar, dan komplain wajib dilaporkan hari itu juga, bukan disembunyikan.",
       "Keamanan pangan (cuci tangan, pisah mentah–matang, aturan minyak) berlaku untuk semua peran tanpa kecuali."
      ]
     }
    ]
   },
   {
    "id": "jadwal-upah-ayam-geprek",
    "category": "Dokumen SDM",
    "title": "Jadwal Kerja, Upah & Bonus Ayam Geprek Rumahan",
    "purpose": "Menetapkan jadwal gelombang kerja dan upah helper secara tertulis, dan memastikan upahnya masuk hitungan HPP per porsi.",
    "useWhen": "Diisi sebelum helper mulai bekerja dan dibaca ulang tiap perubahan jadwal/upah.",
    "sections": [
     {
      "heading": "Jadwal & upah",
      "items": [
       "Jadwal kerja: gelombang siang ____________, gelombang malam ____________, hari libur ____________.",
       "Skema upah helper: per jam ramai / per hari / per batch — sebesar Rp____________, dibayar setiap ____________.",
       "Upah helper per porsi (upah periode ÷ porsi terjual periode itu) dicatat dan masuk komponen lain-lain HPP.",
       "Lembur pesanan rombongan di luar jadwal: Rp____________ per jam / per pesanan, disepakati sebelum dikerjakan."
      ]
     },
     {
      "heading": "Bonus yang bisa dicek",
      "items": [
       "Bonus hanya untuk ukuran terukur: pesanan tepat waktu, tidak ada salah level pedas, waste ayam di bawah ________ potong per hari, tidak ada komplain pada gelombang yang dikerjakannya.",
       "Besaran bonus: Rp____________ per periode, dibayar bersama upah periode itu.",
       "Keterlambatan masuk dan ketidakhadiran tanpa kabar dicatat dan dibicarakan, bukan dipotong diam-diam tanpa kesepakatan."
      ]
     }
    ]
   },
   {
    "id": "pelatihan-penilaian-serah-terima-ayam-geprek",
    "category": "Dokumen SDM",
    "title": "Checklist Pelatihan, Penilaian & Serah Terima Ayam Geprek Rumahan",
    "purpose": "Melatih helper dari SOP tertulis, menilai kerjanya dengan ukuran sederhana, dan memastikan ilmu dapur tidak ikut hilang bila helper berhenti.",
    "useWhen": "Dipakai saat helper baru masuk, penilaian berkala, dan saat helper berhenti.",
    "sections": [
     {
      "heading": "Pelatihan helper baru",
      "items": [
       "Keamanan pangan: cuci tangan, pisah ayam mentah–matang, suhu simpan, aturan ganti minyak.",
       "Marinasi dan penepungan mengikuti takaran tertulis per kilo ayam.",
       "Menggoreng per batch: suhu minyak, patokan matang, penirisan, mencatat sisa.",
       "Sambal per level pedas dan urutan geprek; selama pelatihan hasil kerjanya dicek sebelum sampai ke pembeli.",
       "Packing, menulis level di kemasan, dan sikap melayani pembeli/antar."
      ]
     },
     {
      "heading": "Penilaian & serah terima",
      "items": [
       "Penilaian per periode: porsi dilayani per jam ramai, kesalahan level/komplain per 100 porsi, waste ayam, kebersihan dapur, ketepatan jam masuk — dibicarakan langsung dengan helper.",
       "Serah terima bila berhenti: resep marinasi/sambal dan level pedas dikembalikan, stok ayam/bahan dihitung bersama, pesanan dan titipan berjalan diserahkan tertulis.",
       "Daftar pelanggan dan akun WhatsApp usaha tetap milik usaha.",
       "Upah dan bonus terakhir dihitung, dibayar, dan dicatat tanda terimanya: tanggal ____________, jumlah Rp____________."
      ]
     }
    ]
   }
  ],
  "headline": "Dokumen dapur geprek, dari marinasi sampai sambal dadakan",
  "intro": "Set dokumen Ayam Geprek & Ayam Crispy Rumahan mengikuti alur dapur rumahan: marinasi dan penepungan, goreng per gelombang jam makan, sambal bawang digeprek dadakan per level pedas, keamanan pangan ayam, stok dan belanja bahan, pesanan WhatsApp/online/titip, sampai catatan komplain. Ini dokumen operasional di luar kaki5 — menu dan pesanan di aplikasi tetap kamu isi sendiri. Set ini dilengkapi dokumen SDM dapur geprek: uraian tugas pemilik–helper marinasi/goreng–helper sambal/packing/antar, jadwal per gelombang jam makan dan upah helper, serta pelatihan–penilaian–serah terima helper.",
  "coreIntro": "Set dokumen Ayam Geprek & Ayam Crispy Rumahan mengikuti alur dapur rumahan: marinasi dan penepungan, goreng per gelombang jam makan, sambal bawang digeprek dadakan per level pedas, keamanan pangan ayam, stok dan belanja bahan, pesanan WhatsApp/online/titip, sampai catatan komplain. Ini dokumen operasional di luar kaki5 — menu dan pesanan di aplikasi tetap kamu isi sendiri.",
  "sdmIntro": "Set ini dilengkapi dokumen SDM dapur geprek: uraian tugas pemilik–helper marinasi/goreng–helper sambal/packing/antar, jadwal per gelombang jam makan dan upah helper, serta pelatihan–penilaian–serah terima helper."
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
 }
};
