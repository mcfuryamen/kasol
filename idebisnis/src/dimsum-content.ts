/* PAKET PERDALAN Dimsum Frozen — siap builder (2026-12-12).
   Belum terpasang ke preview/App/repo; tidak ada publikasi/push/deploy.
   Harga/paket katalog TIDAK diubah di paket ini.
   Saat builder memasang sebagai client/src/dimsum-content.ts, ubah
   import di bawah menjadi "./snack-box-content" dan daftarkan slug
   "dimsum-frozen" memakai DIMSUM_CHAPTERS (pola Snack Box).
   Isi: 9 bab, 37 section, checklist 41 item (29 existing urutan tetap
   + 12 item baru di akhir bab masing-masing). checklistCounts server
   berubah [3,3,3,3,4,3,3,4,3] -> [5,4,5,4,5,4,5,5,4] bersamaan rilis
   materi+worksheet ini, tidak sebelumnya (progress lama tidak bergeser).

   ANGKA CONTOH — KONSISTEN KATALOG-MATERI-KALKULATOR, BUKAN JANJI:
   Katalog: modal Rp2-5 jt, margin 40-55%, BEP kartu +-30 porsi/hari,
   balik modal 2-5 bulan. Preset kalkulator: bahan Rp9.000 + kemasan
   Rp2.000 + lain Rp1.500 = HPP Rp12.500/porsi kukus isi 5, harga
   Rp22.000, sisa Rp9.500 (margin kotor 43%), tetap Rp700rb/bln,
   modal contoh Rp4 jt, target 35 porsi/hari.
   Turunan contoh dua jalur (pack isi 10 = 2 porsi-equivalent):
   HPP pack = bahan Rp18.000 + kemasan vacuum/label/saus Rp2.500 +
   lain/upah batch Rp3.000 = Rp23.500. Ecer contoh Rp42.000 sisa
   Rp18.500 (44%); reseller contoh Rp36.000 sisa Rp12.500 (35%,
   Rp6.250/porsi-equivalent). Margin kartu 40-55% terbaca untuk
   jalur kukus/ecer; jalur reseller memang lebih tipis.
   Campuran contoh 60% kukus + 40% reseller: sisa rata-rata
   Rp8.200/porsi-equivalent.
   BEP DUA LABEL (wajib tampil apa adanya):
   (1) Impas biaya tetap saja (definisi kalkulator): Rp700rb/Rp9.500
       = +-74 porsi/bln (+-3/hari @30 hari; +-3-4/hari @24 hari).
   (2) Impas + target penghasilan pemilik contoh Rp3 jt/bln:
       Rp3,7 jt/Rp9.500 = +-390 porsi/bln kukus murni (+-17/hari
       @24 hari); campuran contoh +-452 porsi-equivalent/bln
       (+-19/hari @24 hari).
   Angka kartu +-30/hari BUKAN dua BEP di atas: itu target
   operasional sehat. Usulan label katalog ada di README/register;
   materi menyebutnya target sehat, bukan BEP.
   Balik modal kartu 2-5 bulan = skenario ramp-up Bab 3, bukan
   hasil kalkulator (kalkulator: 30 hari, kukus murni, tanpa gaji
   pemilik, target penuh sejak hari pertama -> +-0,4 bulan).
   Harga bahan/freezer/listrik terverifikasi dua sumber ada di
   register-angka-dimsum.md; preset HPP hanya masuk akal sebagai
   contoh ekonomis (resep kecil, harga bahan ujung bawah). */

import type { FullChapter } from "./snack-box-content";

export const DIMSUM_CHAPTERS: FullChapter[] = [
  {
    title: "Pasar Dua Jalur",
    subtitle: "Pembeli kukus siap makan dan reseller frozen itu beda kebutuhan",
    summary:
      "Dimsum frozen hidup dari dua jalur sekaligus: pembeli yang mau langsung makan dan reseller yang butuh stok tahan simpan. Bab ini memetakan keduanya di sekitarmu — siapa yang beli per porsi, siapa yang sanggup ambil per pack secara rutin, dan harga pesaing di tiap jalur sebelum kamu produksi batch pertama.",
    sections: [
      {
        heading: "Satu adonan, dua pembeli yang beda",
        paragraphs: [
          "Jalur kukus menjual makanan siap makan: pembeli lapar, pesan per porsi, makan hari itu juga. Jalur frozen menjual stok: reseller dan pembeli rumahan butuh pack yang bisa disimpan di freezer lalu dikukus kapan perlu.",
          "Cara menilai harganya juga beda. Pembeli kukus membandingkan porsimu dengan jajanan siap makan di sekitarnya. Reseller membandingkan harga pack-mu dengan produsen frozen lain, lalu menghitung sisa untuk dirinya. Kalau dua jalur ini dipaksa satu harga, biasanya salah satu bocor: porsi kukus kemurahan, atau pack reseller kemahalan sampai tidak ada yang mau ambil. Karena itu harga, kemasan, dan cara menawarkan dua jalur ini dipisah sejak awal — dibahas di Bab 2 dan Bab 7.",
        ],
        bullets: [
          "Kukus: sisa per porsi lebih tebal, tapi penjualan berhenti saat kamu berhenti mengukus hari itu.",
          "Frozen/reseller: sisa per pack lebih tipis, tapi satu order bisa mengambil banyak pack sekaligus dan produksi bisa dijadwalkan per batch.",
          "Kombinasi keduanya yang membuat usaha ini menarik: kukus untuk uang harian dan tester rasa, frozen untuk volume.",
        ],
      },
      {
        heading: "Petakan pembeli kukus di sekitarmu",
        paragraphs: [
          "Mulai dari radius dekat rumah, karena dimsum kukus paling enak dimakan hangat dan ongkir jauh memakan sisa per porsi. Kelilingi lingkunganmu dan catat titik orang lapar berkumpul:",
        ],
        bullets: [
          "Kos, kontrakan, dan perumahan — pembeli sore–malam yang pesan lewat WhatsApp.",
          "Kantor, sekolah, dan kampus — jam istirahat dan pesanan rombongan.",
          "Pengajian, arisan, dan acara RT — pesanan jumlah sedang yang berulang di hari yang sama.",
          "Warung kopi dan kedai minuman — dimsum kukus jadi pendamping tanpa dapur besar.",
          "Catat jam ramainya: pembeli kukus datang di jam lapar, bukan sepanjang hari. Jadwal kukusmu mengikuti jam itu (Bab 8).",
        ],
      },
      {
        heading: "Petakan calon reseller yang sanggup rutin",
        bullets: [
          "Toko frozen food dan agen nugget/es krim — sudah punya freezer dan pembeli frozen, tinggal menambah varian.",
          "Kantin sekolah, kampus, dan kantor — butuh stok yang tinggal kukus saat jam istirahat.",
          "Penjual online dan grup WhatsApp perumahan — biasanya mulai dari pack sedikit untuk dijual lagi ke tetangga.",
          "Untuk tiap calon catat: punya freezer atau tidak, dimsum apa yang sekarang dijual, harga pack-nya, berapa pack kira-kira habis seminggu, dan siapa yang memutuskan belanja.",
          "Bedakan reseller coba-coba dan reseller rutin. Yang rutin menyebut jumlah pack dan jadwal ambil yang konkret; yang coba-coba hanya bertanya harga lalu hilang. Kejar yang pertama, layani yang kedua tanpa mengunci stokmu.",
        ],
      },
      {
        heading: "Catat harga pesaing, lalu uji dengan tester",
        paragraphs: [
          "Sebelum produksi batch pertama, buat satu tabel sederhana: pesaing kukus (harga per porsi, isi berapa pcs, saus apa) dan pesaing frozen (harga per pack, isi berapa pcs, merek/produsennya). Angka di tabelmu sendiri inilah patokan daerahmu — blueprint ini hanya memberi contoh hitungan dari preset kalkulator, bukan harga pasar daerahmu.",
          "Sesudah itu bagi tester kukus ke calon pembeli dan calon reseller, dengan pertanyaan yang berbeda: pembeli kukus ditanya harga porsi yang wajar menurut mereka, calon reseller ditanya harga pack dan minimal order yang sanggup mereka ambil. Catat juga keluhan mereka soal dimsum yang sekarang dijual — kulit keras setelah beku, isi menyusut, saus tidak enak, stok sering kosong. Di situlah celahmu. Cara menawarkan dan menindaklanjuti tester memakai dokumen Script WhatsApp Eceran, Reseller & Komplain yang dirujuk bab ini.",
        ],
        note: "Tanda lanjut yang sehat: ada calon reseller yang menyebut jumlah pack konkret untuk uji jual, dan pembeli kukus yang mau pesan lagi. Kalau semua jawaban masih 'nanti ya', perbaiki rasa, ukuran, atau harga dulu sebelum membeli freezer besar.",
      },
    ],
    documents: ["script-wa-dimsum"],
    checklist: [
      "Daftar pesaing dimsum kukus dan frozen terdekat beserta harganya",
      "Petakan calon reseller: toko frozen, kantin, dan penjual online sekitar",
      "Bagikan tester kukus dan catat siapa yang bertanya harga pack frozen",
      "Pisahkan daftar calon pembeli kukus dan calon reseller, tandai 5 target pertama tiap jalur",
      "Catat harga pesaing per porsi kukus dan per pack frozen dalam satu tabel",
    ],
  },
  {
    title: "Menu, Kemasan & Harga Dua Jalur",
    subtitle: "Varian inti, isi pack, harga eceran vs harga reseller",
    summary:
      "Menu ramping lebih mudah konsisten: siomay ayam-udang sebagai andalan, hakau dan lumpia kulit tahu sebagai pelengkap. Bab ini menyusun isi pack frozen, saus pendamping, minimal order reseller, dan selisih harga eceran–reseller yang tetap menyisakan margin untukmu.",
    sections: [
      {
        heading: "Tiga varian inti, jangan lebih dulu",
        bullets: [
          "Siomay ayam-udang — andalan utama. Bahan dan adonannya jadi patokan semua hitungan contoh di blueprint ini.",
          "Hakau udang — varian yang udangnya lebih terasa, untuk pembeli yang mau bayar lebih. Harganya memang di atas siomay karena bahannya lebih mahal; hitung HPP-nya sendiri, jangan disamakan.",
          "Lumpia kulit tahu — pelengkap tekstur untuk pembeli yang bosan siomay, dan adonannya bisa berbagi bahan dengan siomay.",
          "Saus pendamping: saus sambal dimsum dan/atau chili oil dalam sachet atau cup kecil. Saus yang enak sering jadi alasan pembeli kembali, jadi takaran dan biayanya ikut distandarkan, bukan asal tuang.",
        ],
        paragraphs: [
          "Tiga varian cukup untuk mulai. Setiap varian tambahan membagi ruang freezer, menambah label, dan menambah risiko stok sepi menumpuk sampai kedaluwarsa. Varian baru ditambah dari data penjualan di Bab 8, bukan karena bosan dengan menu sendiri.",
        ],
      },
      {
        heading: "Isi porsi, isi pack, dan kemasannya",
        paragraphs: [
          "Contoh susunan yang dipakai di seluruh hitungan blueprint ini: satu porsi kukus isi 5 pcs + saus, dan satu pack frozen isi 10 pcs + saus. Pack isi 10 berarti dua porsi — susunan ini dipilih supaya harga dua jalur gampang dibandingkan. Kamu boleh memakai isi lain (mis. pack isi 20), asal HPP dan harganya dihitung ulang dengan cara yang sama di Bab 3.",
        ],
        bullets: [
          "Pack frozen: plastik vacuum khusus makanan yang tersegel rapat, label berisi varian, isi, berat bersih, tanggal produksi, dan tanggal baik digunakan (format label di Bab 5).",
          "Porsi kukus: wadah tahan panas yang tidak membuat dimsum lembap, saus dipisah supaya kulit tidak basah di perjalanan.",
          "Foto katalog harus sama dengan isi aslinya: jumlah pcs, ukuran, dan saus yang didapat. Foto yang melebih-lebihkan adalah sumber komplain yang paling mudah dicegah.",
        ],
      },
      {
        heading: "Harga dua jalur (contoh turunan preset)",
        paragraphs: [
          "Contoh ini diturunkan dari preset Kalkulator Untung, bukan harga pasar: porsi kukus Rp22.000 dengan HPP Rp12.500 menyisakan Rp9.500 per porsi. Pack frozen isi 10 HPP contohnya ±Rp23.500 (hitungannya di Bab 3), lalu contoh harganya:",
        ],
        bullets: [
          "Pack eceran contoh Rp42.000 — sedikit di bawah dua porsi kukus (2 × Rp22.000), sisa ±Rp18.500 per pack (margin kotor 44%).",
          "Pack reseller contoh Rp36.000 — reseller bisa menjualnya lagi sebagai pack eceran di atas harga itu, atau mengukusnya jadi dua porsi. Sisamu ±Rp12.500 per pack (margin kotor 35%), lebih tipis dari jalur kukus. Itu wajar: selisih harga itulah bayaran untuk reseller yang menjualkan stokmu dalam jumlah besar. Margin 40–55% di kartu blueprint terbaca untuk jalur kukus/ecer; jangan memaksa jalur reseller masuk rentang yang sama dengan menaikkan harga pack sampai reseller tidak punya sisa.",
          "Selisih eceran–reseller contoh Rp6.000 per pack. Selisih ini harus cukup membuat reseller semangat, tapi tidak memakan seluruh sisamu. Kalau sisamu habis demi reseller, kamu hanya memindahkan kerja tanpa dibayar.",
        ],
        note: "Kalau harga pesaing di tabel Bab 1 jauh di bawah contoh ini, jangan diam-diam mengecilkan isi atau mengurangi ayam. Pilih dengan sadar: sesuaikan spesifikasi secara jujur (dan tulis isinya apa adanya), atau buktikan lewat tester kenapa produkmu pantas lebih mahal.",
      },
      {
        heading: "Minimal order, ongkir, tempo, dan retur reseller",
        bullets: [
          "Minimal order contoh: 10 pack isi 10 untuk harga reseller. Di bawah itu pakai harga eceran atau harga tengah — tulis di daftar harga supaya tidak nego satu-satu setiap order.",
          "Ongkir: gratis dalam radius dekat dengan minimal order tertentu, selebihnya tarif tetap per jarak. Pack frozen butuh cooler box dan ice gel, jadi ongkir jauh bukan cuma bensin.",
          "Reseller baru bayar tunai/transfer dulu. Tempo hanya untuk yang sudah terbukti rutin dan bayarnya bersih, dengan jatuh tempo tertulis di dokumen Formulir Pesanan Reseller & Tempo Pembayaran yang dirujuk bab ini.",
          "Retur hanya untuk pack rusak/mencair karena pengiriman atau cacat produksi yang terbukti dari label batch — bukan pack yang tidak laku di toko reseller. Sampaikan sejak order pertama, dengan bahasa sopan.",
        ],
      },
    ],
    documents: ["formulir-reseller-dimsum"],
    checklist: [
      "Kunci 3 varian inti dan isi tiap pack frozen",
      "Tetapkan harga eceran per porsi dan harga reseller per pack",
      "Tulis minimal order dan aturan ongkir untuk reseller",
      "Hitung margin yang diterima reseller per pack dan pastikan masih layak jual",
    ],
  },
  {
    title: "Modal, Freezer & HPP",
    subtitle: "Kapasitas simpan menentukan berapa banyak yang bisa kamu produksi",
    summary:
      "Freezer adalah pabrik sekaligus gudangmu: kapasitasnya menentukan ukuran batch dan berapa lama stok bisa menunggu pembeli. Bab ini menghitung modal alat, biaya listrik freezer, dan HPP per pcs, per porsi kukus, dan per pack frozen supaya dua jalur harganya sama-sama masuk akal.",
    sections: [
      {
        heading: "Contoh alokasi modal Rp4 juta",
        paragraphs: [
          "Kartu blueprint ini menyebut modal Rp2–5 juta dan preset Kalkulator Untung memakai contoh Rp4 juta. Jujur soal freezer: freezer box 100 liter baru teramati ±Rp2,0–2,8 juta (cek harga Desember 2026 di dua platform belanja; harga daerah, promo, dan ongkir bisa beda). Jadi contoh Rp4 juta hanya masuk akal bila freezer sudah punya, dapat bekas yang sehat, atau sebagian alat sudah ada di dapurmu. Bila semua beli baru, total contoh di bawah menjadi ±Rp4,1–4,9 juta — masih di dalam rentang kartu, tapi bukan Rp4 juta persis. Alokasi selain freezer adalah anggaran contoh, bukan daftar harga pasar:",
        ],
        bullets: [
          "Freezer box 100 liter — baru ±Rp2,0–2,8 juta; alokasi contoh preset ±Rp1,9 juta berarti freezer bekas/sudah punya. Freezer bekas hanya diambil asal terbukti sanggup dingin beku stabil di sekitar −18°C (cek dengan termometer, bukan kata penjual) dan karet pintunya masih rapat.",
          "Vacuum sealer rumahan — alokasi contoh ±Rp350 ribu (model rumahan teramati mulai ±Rp130–380 ribu; model semi-otomatis jauh di atas itu dan belum perlu di awal).",
          "Chopper daging 2 liter — alokasi contoh ±Rp350 ribu (model ekonomis teramati ±Rp105–305 ribu).",
          "Kukusan bertingkat — ±Rp250 ribu.",
          "Timbangan digital — ±Rp150 ribu. Kecil harganya, besar gunanya: adonan dan isian ditimbang, bukan dikira-kira.",
          "Cooler box + ice gel untuk antar — ±Rp200 ribu.",
          "Stok awal kemasan vacuum, label, dan saus — ±Rp300 ribu.",
          "Bahan uji resep dan batch pertama — ±Rp500 ribu.",
        ],
        note: "Ujung bawah rentang modal (mendekati Rp2 juta) hanya masuk akal bila freezer dan sebagian alat sudah punya. Ujung atas (mendekati Rp5 juta) bila freezer 100 liter dan alat lain beli baru. Jangan memangkas dana cadangan demi terlihat masuk modal preset — cadangan itulah yang menahan usaha saat batch pertama belum berputar. Alat menyusul Alat menyusul — freezer kedua, sealer lebih besar, chopper lebih kuat — dibeli dari keuntungan saat stok sering kosong karena kapasitas, bukan karena terlihat profesional.",
      },
      {
        heading: "Freezer: kapasitas nyata dan biaya listriknya",
        paragraphs: [
          "Kapasitas freezer menentukan ukuran batch dan berapa lama stok bisa menunggu pembeli. Jangan percaya angka brosur saja: susun pack contohmu sendiri di dalam freezer dan catat berapa pack yang muat rapi tanpa menutup aliran udara dingin. Angka itu batas stokmu, dan dari situ ukuran batch di Bab 5 ditentukan.",
          "Biaya listrik freezer juga jangan ditebak. Cara jujurnya: catat pemakaian token atau meteran seminggu sebelum freezer jalan dan seminggu sesudahnya, lalu selisihnya masuk biaya tetap bulanan. Contoh biaya tetap di blueprint ini Rp700.000/bulan sudah termasuk listrik freezer, air, transport belanja/antar dekat, pulsa/data, dan perawatan alat — ganti dengan angka hasil ukurmu sendiri.",
        ],
        bullets: [
          "Suhu simpan target freezer ≤−18°C, dicek pagi dan malam dan dicatat di dokumen Kartu Stok Freezer & Rotasi FIFO yang dirujuk bab ini. Bahan mentah dingin (chiller) dijaga <4°C dan terpisah dari makanan matang.",
          "Listrik freezer contoh: freezer 100 liter umumnya berdaya nama 80–110 watt. Kalau kompresor menarik daya itu terus 24 jam (batas atas kasar, bukan konsumsi nyata), biayanya ±Rp83–114 ribu/bulan pada tarif rumah tangga 1.300–2.200 VA Desember 2026. Konsumsi nyatamu bisa lebih rendah dan wajib diukur dari token/meteranmu sendiri.",
          "Freezer di kulkas rumah tangga biasa umumnya tidak stabil untuk stok jualan dalam jumlah banyak — untuk tester boleh, untuk stok reseller jangan.",
          "Pintu freezer yang sering dibuka lama-lama membuat suhu naik dan listrik boros. Ambil pack dengan rencana, bukan bolak-balik membuka.",
        ],
      },
      {
        heading: "HPP per porsi dan per pack (contoh preset)",
        paragraphs: [
          "HPP adalah semua biaya untuk menghasilkan satu porsi atau satu pack. Preset Kalkulator Untung blueprint ini adalah jalur kukus, satu porsi isi 5:",
        ],
        bullets: [
          "Bahan (ayam, udang, kulit, tapioka, bumbu, saus): Rp9.000",
          "Kemasan porsi: Rp2.000",
          "Lain-lain (gas kukus, listrik, transport belanja): Rp1.500",
          "Total HPP porsi kukus: Rp12.500 → harga contoh Rp22.000 → sisa Rp9.500 per porsi (margin kotor 43%, di dalam rentang kartu 40–55%). Per pcs berarti HPP ±Rp2.500.",
          "Pack frozen isi 10 (= dua porsi): bahan Rp18.000 + kemasan vacuum/label/saus diasumsikan Rp2.500 + lain-lain/upah batch diasumsikan Rp3.000 = HPP contoh ±Rp23.500. Plastik vacuum emboss isi 100 teramati ±Rp43–173 ribu tergantung ukuran (sekitar Rp430–1.730 per lembar); sisanya label dan saus sachet — ganti dengan belanjamu.",
          "Pack eceran contoh Rp42.000 → sisa ±Rp18.500 (44%). Pack reseller contoh Rp36.000 → sisa ±Rp12.500 (35%), atau ±Rp6.250 per porsi-equivalent.",
        ],
        note: "Sisa per porsi-equivalent jalur reseller memang lebih tipis dari jalur kukus. Pada contoh campuran 60% kukus + 40% reseller, sisa rata-rata ±Rp8.200 per porsi-equivalent. HPP preset ini contoh ekonomis: resep kecil (mis. ayam ±75 gram + udang ±25 gram per porsi isi 5) dan harga bahan ujung bawah. Harga fillet dada teramati Desember 2026 ±Rp55–85 ribu/kg dan udang kupas ±Rp88–180 ribu/kg (perhatikan kadar air/glazing), jadi resep lebih besar atau bahan harga tengah membuat HPP naik cepat: HPP Rp14.500 pada harga Rp22.000 marginnya tinggal 34%, HPP Rp16.500 tinggal 25%. Margin kartu 40–55% hanya tercapai bila HPP porsimu ≤±Rp13.200. Tenaga pemilik belum masuk HPP contoh — ia dibayar dari sisa sebagai penghasilan pemilik. Helper berbayar upahnya masuk HPP (Bab 8) dan hitungan diulang.",
      },
      {
        heading: "BEP ada dua arti — dan balik modal dibaca jujur",
        paragraphs: [
          "Label pertama — impas biaya tetap saja (definisi Kalkulator Untung): biaya tetap Rp700.000 ÷ sisa Rp9.500 ≈ 74 porsi/bulan, sekitar ±3 porsi/hari bila jualan 30 hari atau ±3–4 porsi/hari bila 24 hari. Itu titik usaha tidak rugi operasional jalur kukus — belum termasuk penghasilan pemilik dan belum memperhitungkan campuran reseller yang sisanya lebih tipis. Jangan jadikan angka itu target jualan; impas biaya tetap belum berarti kamu bergaji.",
          "Label kedua — impas + target penghasilan pemilik: kalau target penghasilanmu contoh Rp3 juta/bulan, yang harus tertutup Rp3,7 juta → ±390 porsi/bulan atau ±17 porsi/hari jalur kukus murni selama 24 hari, dan ±452 porsi-equivalent/bulan atau ±19/hari pada contoh campuran 60/40. Adapun angka ±30 porsi/hari di kartu blueprint adalah target operasional sehat di atas dua label itu — menyisakan ruang untuk waste, retur, ongkir, helper, dan tabungan balik modal — bukan BEP. Target preset kalkulator 35 porsi/hari berada di atas target sehat itu. Tulis dua label ini terpisah di worksheet Bab 3; mencampurnya membuat target terlihat jauh lebih ringan atau jauh lebih berat dari sebenarnya.",
          "Balik modal 2–5 bulan di kartu juga bukan dari penjualan penuh sejak hari pertama, dan bukan angka Kalkulator Untung (kalkulator mengandaikan 30 hari, jalur kukus murni, tanpa penghasilan pemilik, target 35/hari sejak hari pertama — hasilnya ±0,4 bulan, terlalu optimistis untuk dibaca sebagai rencana). Contoh skenario modal Rp4 juta, campuran 60/40, 24 hari/bulan: bulan pertama 15 porsi-equivalent/hari menyisakan ±Rp2,25 juta sesudah biaya tetap; bulan kedua 25/hari menyisakan ±Rp4,22 juta; bulan ketiga 35/hari menyisakan ±Rp6,19 juta. Kalau penghasilan pemilik diambil bertahap (Rp1,5 jt → Rp2,5 jt → Rp3,5 jt), uang tertahan kumulatif melewati modal di sekitar bulan ketiga. Kalau penghasilan pemilik langsung Rp3 juta sejak bulan pertama, tertahannya lebih lambat dan modal contoh baru tertutup sekitar bulan keempat. Modal mendekati Rp5 juta, penjualan naik lebih lambat, atau reseller lebih dominan menggesernya ke 4–5 bulan; penjualan di bawah contoh membuatnya lebih lama lagi.",
        ],
        note: "Semua angka bab ini contoh hitungan dari preset, bukan janji hasil. Penjualan di bawah contoh membuat balik modal mundur. Gunakan Kalkulator Untung untuk mengganti bahan, kemasan, harga, biaya tetap, dan modal dengan angkamu sendiri sebelum memutuskan harga final.",
      },
    ],
    documents: ["kartu-stok-freezer-fifo"],
    checklist: [
      "Hitung kapasitas freezer dalam pack dan kebutuhan listriknya",
      "Hitung HPP per pcs, per porsi, dan per pack pakai Kalkulator Untung",
      "Pisahkan belanja alat wajib dari yang bisa menyusul",
      "Tulis BEP biaya tetap dan BEP termasuk target penghasilan pemilik sebagai dua angka terpisah",
      "Cek margin jalur kukus dan jalur reseller sama-sama sehat menurut hitunganmu",
    ],
  },
  {
    title: "Bahan & Konsistensi Adonan",
    subtitle: "Ayam, udang, dan kulit yang hasilnya sama di tiap batch",
    summary:
      "Rasa dimsum runtuh kalau kualitas ayam dan udang berubah-ubah atau takaran adonan mengandalkan perasaan. Bab ini membahas patokan memilih bahan, supplier cadangan, dan standar timbangan adonan serta isian per pcs supaya batch kesepuluh rasanya sama dengan batch pertama.",
    sections: [
      {
        heading: "Patokan memilih ayam, udang, dan kulit",
        bullets: [
          "Ayam: daging segar, tidak berbau, tidak berlendir, warna wajar. Ayam yang sudah ragu kualitasnya jangan 'diselamatkan' dengan bumbu lebih banyak — rasa dan keamanan tidak bisa ditawar.",
          "Udang: segar, tidak berbau menyengat, dagingnya kenyal. Udang adalah bahan termahal di adonanmu; porsinya di resep menentukan rasa sekaligus HPP, jadi jangan diubah diam-diam saat harga naik.",
          "Kulit dimsum: lentur, tidak kering, tidak retak saat dilipat. Kulit yang kaku membuat lipatan sobek dan pack terlihat jelek sesudah beku.",
          "Tapioka, bumbu, minyak wijen, dan bahan saus: merek dan takaran yang sama dari batch ke batch. Ganti merek berarti uji rasa ulang, bukan langsung produksi untuk dijual.",
        ],
        paragraphs: [
          "Patokan tertulis ini diringkas di dokumen Standar Adonan & QC per Pcs Dimsum yang dirujuk bab ini — tempel di area produksi supaya siapa pun yang belanja dan mengadon memakai patokan yang sama.",
        ],
      },
      {
        heading: "Supplier: bandingkan, lalu siapkan cadangan",
        bullets: [
          "Bandingkan 2–3 supplier untuk ayam, udang, dan kulit: harga per kilo/pak, kualitas nyata (beli sedikit dulu untuk uji), jarak, dan apakah bisa antar.",
          "Untuk tiap bahan kritis punya satu supplier cadangan. Order reseller tidak boleh batal karena satu toko kehabisan kulit atau udang.",
          "Kenali pola harga bahanmu: catat harga tiap belanja. Kenaikan kecil yang tidak dicatat lama-lama memakan sisa per porsi tanpa terasa.",
          "Nego yang realistis untuk usaha rumahan: harga lebih baik untuk pembelian rutin dan kepastian jadwal ambil. Jangan menekan harga sampai kualitas turun — pembeli merasakan bedanya sebelum kamu.",
        ],
      },
      {
        heading: "Resep standar: gram, bukan perasaan",
        paragraphs: [
          "Tulis resep per batch dalam gram: ayam, udang, tapioka, bumbu, dan bahan lain, plus hasil jadinya (satu batch jadi berapa pcs). Tulis juga berat isian per pcs untuk tiap varian. Dua angka ini yang membuat batch kesepuluh sama dengan batch pertama, dan membuat HPP di Bab 3 bisa dipercaya.",
        ],
        bullets: [
          "Timbang isian per pcs di awal sampai tangan terbiasa; cek ulang tiap ganti bahan, ganti kulit, atau ganti helper.",
          "Uji satu batch penuh sebelum jualan: kukus, bekukan, lalu kukus lagi dari beku seperti pembeli. Dimsum yang enak saat baru dikukus belum tentu enak sesudah dibekukan dan dikukus ulang — yang dijual adalah pengalaman kedua itu.",
          "Catat hasil uji: rasa, tekstur, kulit sobek berapa pcs, dan waktu pengerjaan. Catatan ini patokan kapasitas dan kualitasmu.",
          "Perubahan resep dicatat sebagai versi baru dan diuji dulu. Jangan eksperimen di batch yang akan dikirim ke reseller.",
        ],
      },
      {
        heading: "Menyimpan bahan mentah dengan aman",
        bullets: [
          "Ayam dan udang mentah disimpan dingin terpisah dari dimsum matang dan pack jadi; jangan satu wadah, jangan saling menetes.",
          "Bahan beku dicairkan dengan cara yang benar (di kulkas atau air mengalir), bukan dibiarkan di suhu ruang berjam-jam.",
          "Bahan yang dibuka diberi label tanggal; yang masuk duluan dipakai duluan.",
          "Bahan segar dibeli sedekat mungkin dengan hari produksi. Stok bahan mentah besar di kulkas rumah adalah risiko basi, bukan penghematan.",
          "Saat harga ayam/udang naik besar: cek HPP terbaru dulu, lalu pilih dengan sadar — sesuaikan harga, sesuaikan komposisi secara jujur, atau tahan varian yang paling terpengaruh. Mengurangi isi diam-diam merusak kepercayaan reseller dan pembeli kukus sekaligus.",
        ],
      },
    ],
    documents: ["standar-adonan-qc-dimsum"],
    checklist: [
      "Bandingkan harga dan kualitas 2–3 supplier ayam, udang, dan kulit",
      "Tulis resep standar per batch dengan timbangan gram",
      "Uji satu batch penuh dan catat hasil rasa serta teksturnya",
      "Tetapkan berat isian per pcs dan jumlah pcs hasil per batch sebagai standar",
    ],
  },
  {
    title: "Produksi Batch & Pembekuan",
    subtitle: "Dari adonan, kukus, dinginkan, sampai vacuum dan label tanggal",
    summary:
      "Produksi dimsum berjalan per batch, bukan per pesanan. Urutannya menentukan keamanan dan tekstur: bentuk, kukus, dinginkan dengan benar, bekukan, vacuum, lalu labeli tanggal produksi. Bab ini menyusun alur batch yang bisa dikerjakan sendiri tanpa stok menumpuk di suhu ruang.",
    sections: [
      {
        heading: "Urutan satu batch, dari target sampai freezer",
        paragraphs: [
          "Produksi dimsum berjalan per batch, bukan per pesanan, karena stok frozen memang dibuat untuk menunggu pembeli. Urutan lengkapnya mengikuti dokumen SOP Produksi Batch Dimsum yang dirujuk bab ini. Ringkasnya:",
        ],
        bullets: [
          "Tentukan target batch dari stok freezer dan pesanan reseller (Bab 6 dan 8): varian apa, berapa pcs, berapa pack. Produksi tanpa target adalah cara tercepat memenuhi freezer dengan stok yang tidak bergerak.",
          "Timbang bahan sesuai resep gram Bab 4; ayam dan udang dalam keadaan dingin saat diolah.",
          "Buat adonan, lalu kukus 2–3 pcs contoh untuk uji rasa sebelum membentuk seluruh batch. Adonan yang rasanya meleset diperbaiki di tahap ini, bukan sesudah jadi ratusan pcs.",
          "Bentuk dengan berat isian per pcs yang seragam; pcs yang kulitnya sobek dipisahkan dan tidak masuk pack jual.",
          "Kukus per loyang dengan waktu standar tiap varian, lalu lanjut ke pendinginan dan pembekuan tanpa jeda panjang di suhu ruang.",
        ],
      },
      {
        heading: "Kukus, dinginkan, bekukan — tahap penentu tekstur",
        paragraphs: [
          "Tahap ini mengikuti dokumen SOP Kukus, Dinginkan & Bekukan Dimsum. Kesalahan di sini tidak terlihat saat produksi, tapi terasa saat pembeli mengukus ulang: kulit lembek, pcs menempel jadi satu, atau rasa berubah.",
        ],
        bullets: [
          "Kukus sampai matang merata sesuai waktu standar; jangan membuka kukusan berulang kali karena penasaran.",
          "Angkat dan dinginkan di rak bersih sampai uap hilang. Dimsum panas tidak langsung divacuum atau ditumpuk — uap yang terperangkap membuat kemasan berembun dan tekstur rusak.",
          "Susun dimsum dingin berjarak di loyang beralas plastik, bekukan dulu sampai permukaannya keras supaya tidak menempel satu sama lain.",
          "Sesudah keras, masukkan ke kemasan per pack, vacuum/seal rapat, beri label batch, lalu langsung masuk freezer dan catat ke kartu stok hari itu juga.",
          "Dimsum yang sudah mencair tidak dibekukan ulang untuk dijual sebagai frozen. Pack bocor atau seal tidak rapat tidak masuk stok jual.",
        ],
      },
      {
        heading: "Cek kualitas dan label batch",
        bullets: [
          "Sebelum dibekukan: bentuk rapi, lipatan tertutup, isian tidak keluar, ukuran antar pcs dalam satu pack terlihat seragam.",
          "Sesudah kukus contoh: tekstur kenyal, tidak lembek, rasa gurih seimbang, tidak amis. Batch yang gagal rasa tidak dijual sebagai produk utama; penyebabnya dicatat di catatan batch.",
          "Label tiap pack mengikuti dokumen Label Batch & Kedaluwarsa Pack Frozen: nama usaha, varian, isi, berat bersih, tanggal produksi, tanggal baik digunakan, kode batch, cara simpan beku, dan cara kukus dari beku.",
          "Tanggal baik digunakan ditetapkan dari uji simpan produkmu sendiri (kukus ulang pack simpananmu berkala dan catat kapan kualitas turun) dan aturan yang berlaku — bukan meniru label merek lain.",
          "Pack tanpa label tanggal tidak boleh masuk stok jual. Tanpa tanggal, rotasi FIFO di Bab 6 mustahil dan komplain tidak bisa ditelusuri ke batch-nya.",
        ],
      },
      {
        heading: "Keamanan pangan dan izin: cek aturan daerahmu",
        paragraphs: [
          "Dimsum adalah makanan olahan daging yang dijual beku, jadi kebersihan dan izin bukan hiasan. Dasar hariannya sederhana: cuci tangan sebelum produksi dan sesudah memegang bahan mentah, rambut diikat, alat bahan mentah dipisah dari makanan matang, meja dan wadah bersih, sampah langsung ke tempat tertutup, dan bahan yang ragu kualitasnya tidak dipakai.",
          "Soal izin, jangan samakan tiga model ini. Dimsum frozen kemasan eceran yang diedarkan ke reseller/toko pada prinsipnya bukan jalur SPP-IRT/PIRT — pangan olahan beku kemasan diarahkan memeriksa izin edar BPOM MD dan syarat fasilitasnya. Dimsum matang siap saji yang dijual langsung rezimnya higiene sanitasi dan aturan daerah. Menjual kembali produk berizin pihak lain juga beda lagi. Mulai dari NIB lewat OSS sebagai identitas usaha, lalu cek KBLI, tingkat risiko, dan izin lanjutan yang ditampilkan OSS serta konsultasikan model produkmu ke BPOM/dinas kesehatan/DPMPTSP setempat sebelum produksi massal, titip toko, atau masuk marketplace. Biaya dan waktu izin MD tidak dijanjikan di blueprint ini karena tergantung produk dan fasilitasmu.",
          "Sertifikasi halal juga jangan dianggap otomatis. Penahapan kewajiban halal produk makanan/minuman UMK disesuaikan sampai 17 Oktober 2028, dan jalur self declare hanya untuk yang memenuhi kriteria (daftar produk, bahan hewani dan bahan tambahan dipastikan halal, proses sederhana, diverifikasi pendamping). Cek kelayakanmu di SIHALAL/BPJPH; jangan memakai logo atau klaim halal sebelum sertifikatnya benar-benar terbit.",
        ],
        note: "Satu kejadian makanan bermasalah bisa menghabiskan kepercayaan reseller dan pembeli sekaligus. Freezer ≤−18°C, label tanggal yang jujur, rantai dingin yang tidak putus, dan dapur yang bersih adalah perlindungan termurahmu. Umur simpan pack tidak disalin dari merek lain: tetapkan dari uji simpan produkmu dan ketentuan izin edarmu.",
      },
    ],
    documents: ["sop-produksi-batch-dimsum", "sop-kukus-dinginkan-bekukan", "label-batch-kedaluwarsa-dimsum"],
    checklist: [
      "Tulis urutan produksi batch dari adonan sampai masuk freezer",
      "Tetapkan standar cek kualitas sebelum dimsum dibekukan",
      "Buat format label: varian, isi, tanggal produksi, dan tanggal kedaluwarsa",
      "Catat waktu dan hasil satu batch penuh sebagai patokan kapasitas",
      "Catat persentase pcs gagal per batch dan batas maksimalnya",
    ],
  },
  {
    title: "Stok Frozen & Rantai Dingin",
    subtitle: "Rotasi FIFO, stok pengaman, dan rencana kalau freezer bermasalah",
    summary:
      "Stok frozen hanya bernilai selama rantai dinginnya tidak putus. Bab ini mengatur rotasi first-in-first-out, stok pengaman per varian, cara mengantar tanpa mencairkan isi pack, dan rencana cadangan bila listrik padam atau freezer rusak saat stok sedang penuh.",
    sections: [
      {
        heading: "Rotasi FIFO: yang masuk duluan, keluar duluan",
        paragraphs: [
          "FIFO artinya pack batch tertua selalu dijual lebih dulu. Tanpa rotasi ini, pack lama terkubur di belakang freezer sampai lewat tanggal baik digunakan, sementara pack baru terus terjual — stok terlihat banyak, tapi sebagian sebenarnya sudah jadi kerugian.",
        ],
        bullets: [
          "Susun rak freezer per varian; pack tertua di depan/atas dan diambil lebih dulu, pack baru masuk di belakang/bawah.",
          "Setiap pack masuk dan keluar dicatat di dokumen Kartu Stok Freezer & Rotasi FIFO yang dirujuk bab ini: tanggal, batch, jumlah masuk, jumlah keluar (ecer/reseller), sisa, dan batch tertua yang masih ada.",
          "Cek fisik stok seminggu sekali dan cocokkan dengan kartu. Selisih yang dibiarkan membuat jadwal produksi Bab 8 berdasarkan angka bohong.",
          "Pack yang melewati tanggal baik digunakan ditarik dari stok jual dan dicatat sebagai waste, bukan didiskon diam-diam.",
        ],
      },
      {
        heading: "Stok minimum, stok maksimum, dan stok pengaman",
        paragraphs: [
          "Stok minimum adalah batas bawah: menyentuh angka ini berarti jadwal produksi batch berikutnya ditentukan hari itu juga. Stok maksimum adalah batas atas dari kapasitas freezer nyatamu di Bab 3: memproduksi melewatinya berarti pack menumpuk, udara dingin tidak berputar, dan modal terkunci di stok yang belum tentu bergerak.",
        ],
        bullets: [
          "Tetapkan minimum dan maksimum per varian, bukan total freezer saja — varian andalan butuh pengaman lebih besar daripada varian pelengkap.",
          "Stok pengaman dihitung dari penjualan nyata: berapa pack varian itu habis dalam seminggu, ditambah cadangan untuk order reseller mendadak. Di awal, pakai perkiraan dari tester dan order pertama, lalu perbaiki tiap minggu dari catatan Bab 8.",
          "Stok kukus siap makan hari itu dicatat terpisah dari stok frozen. Mencampur dua catatan ini membuat stok frozen terlihat aman padahal sudah terpakai untuk kukusan harian.",
          "Varian yang stoknya tidak bergerak mendekati tanggal baik digunakan adalah sinyal evaluasi (Bab 9), bukan alasan memproduksi lebih banyak dengan harapan laku.",
        ],
      },
      {
        heading: "Mengantar tanpa memutus rantai dingin",
        paragraphs: [
          "Rantai dingin adalah perjalanan suhu beku yang tidak putus dari freezer-mu sampai freezer pembeli. Setiap pack yang mencair di jalan kehilangan kualitas dan sisa umur simpannya, walaupun dibekukan lagi sesudahnya. Pengantaran mengikuti dokumen SOP Pengantaran Dimsum Frozen (Rantai Dingin) yang dirujuk bab ini:",
        ],
        bullets: [
          "Pack diambil dari freezer paling akhir, sesudah kendaraan dan cooler box siap — bukan dikeluarkan dulu lalu ditinggal menyiapkan hal lain.",
          "Cooler box diberi ice gel/es batu secukupnya dan pack disusun rapat supaya tidak banyak ruang udara hangat.",
          "Ambil batch tertua lebih dulu (FIFO), cek label varian, jumlah, dan tanggalnya sesuai pesanan, dan catat jam pack keluar freezer.",
          "Saat serah terima, minta penerima langsung memasukkan pack ke freezer dan sampaikan cara simpan serta cara kukus dari beku.",
          "Pack yang tiba sudah mencair dan lembek tidak dititipkan sebagai stok jual; catat sebagai retur/waste dan evaluasi jarak serta cara kirimmu. Jarak antar yang terlalu jauh untuk peralatanmu harus dipersempit atau ongkirnya menutup biaya pendingin yang lebih baik.",
        ],
      },
      {
        heading: "Rencana cadangan: listrik padam dan freezer rusak",
        bullets: [
          "Listrik padam: freezer jangan dibuka-buka. Freezer tertutup rapat menahan dingin jauh lebih lama daripada yang sering dibuka untuk mengecek. Catat jam padam dan jam menyala lagi.",
          "Siapkan dari sekarang: es batu/cooler box cadangan dan kontak pemilik freezer titipan terdekat (toko frozen, tetangga usaha) yang bisa dititipi stok saat darurat. Kenalan ini dicari sebelum darurat, bukan saat stok mulai mencair.",
          "Freezer rusak: pindahkan pack ke cooler box ber-es atau freezer titipan secepatnya, urutkan dari batch tertua dan varian termahal. Hubungi teknisi di hari yang sama; jangan menunggu sambil berharap dingin lagi sendiri.",
          "Sesudah kejadian, periksa kondisi pack sebelum dijual lagi. Pack yang sudah mencair lembek, kemasannya rusak, atau ragu keamanannya ditarik dan dicatat waste — menjualnya mempertaruhkan seluruh reputasi demi beberapa pack.",
          "Catat kejadian dan kerugiannya. Pola listrik padam berulang di daerahmu adalah bahan keputusan: tambah cadangan es, kurangi stok maksimum, atau siapkan dana freezer pengganti dari keuntungan.",
        ],
      },
    ],
    documents: ["kartu-stok-freezer-fifo", "sop-antar-rantai-dingin-dimsum"],
    checklist: [
      "Susun rak freezer per varian dengan rotasi FIFO",
      "Tetapkan stok minimum dan stok maksimum tiap varian",
      "Siapkan rencana cadangan listrik padam dan freezer rusak",
      "Uji satu pengantaran terjauh dan catat kondisi pack saat tiba",
    ],
  },
  {
    title: "Jualan Kukus & Reseller",
    subtitle: "WhatsApp, marketplace, titip toko frozen, dan script penawaran",
    summary:
      "Jalur kukus menangkap pembeli harian, jalur reseller menghabiskan stok dalam jumlah besar. Bab ini berisi cara menawarkan pack ke toko frozen dan kantin, script WhatsApp untuk dua jenis pembeli itu, serta aturan tempo pembayaran yang tidak mengunci modal bahanmu.",
    sections: [
      {
        heading: "Katalog dua jalur yang menjawab sebelum ditanya",
        bullets: [
          "Bagian kukus: foto porsi asli, isi pcs, harga per porsi, jam kukus/buka, cara pesan, dan ongkir radius dekat.",
          "Bagian frozen/reseller: foto pack dengan label terbaca, varian dan isi pack, harga eceran, harga reseller, minimal order, cara simpan, dan cara kukus dari beku.",
          "Dua daftar harga dipisah jelas. Pembeli kukus tidak perlu melihat harga reseller, dan reseller harus melihat syarat minimal ordernya sejak awal — campur aduk di sini sumber nego dan salah paham.",
          "Tulis aturan retur pack rusak/mencair dan aturan tempo secara ringkas di katalog reseller, sesuai Bab 2.",
        ],
        paragraphs: [
          "Katalog ini yang dikirim setiap ada yang bertanya. Menjawab pertanyaan yang sama satu-satu lewat chat menghabiskan jam produksimu; katalog yang jelas menyaring pembeli yang memang cocok.",
        ],
      },
      {
        heading: "Jalur kukus: uang harian dari WhatsApp",
        bullets: [
          "Umumkan jam kukus tetap lewat status WhatsApp dan katalog: pembeli datang karena tahu kamu buka jam berapa, bukan karena kebetulan lewat.",
          "Terima pesan dulu lewat WhatsApp supaya pembeli tidak antre dan kamu mengukus sesuai jumlah nyata, bukan menebak lalu membuang sisa.",
          "Format pesan sederhana: nama, varian dan jumlah porsi, jam ambil/antar, alamat bila diantar, pembayaran tunai/transfer/QRIS.",
          "Foto kukusan mengepul dan pack yang baru masuk freezer (tanpa data pembeli) membangun bukti usaha ini aktif dan stoknya segar.",
          "Catat sumber tiap order kukus: tetangga, kantor, grup WhatsApp, marketplace, atau titipan. Sumber yang berulang adalah tempat promosi berikutnya, bukan tebakan.",
        ],
      },
      {
        heading: "Jalur reseller: dari tester ke order rutin",
        paragraphs: [
          "Menawarkan ke reseller memakai dokumen Script WhatsApp Eceran, Reseller & Komplain yang dirujuk bab ini: perkenalkan diri sebagai produsen, sebut isi pack, harga reseller, minimal order, label tanggal yang jelas, dan stok yang rutin, lalu tawarkan tester. Jangan kirim penawaran massal ke nomor yang tidak dikenal tanpa izin; mulai dari daftar calon hasil pemetaan Bab 1.",
        ],
        bullets: [
          "Tawarkan pack tester ke 10 calon reseller pertama dari peta Bab 1, lalu tindak lanjuti beberapa hari sesudahnya: bagaimana rasanya, harga pack-nya masuk atau tidak, dan berapa pack untuk uji jual pertama.",
          "Order pertama boleh kecil untuk uji jual, tapi harga reseller tetap mengikuti minimal order Bab 2 atau harga tengah yang tertulis — jangan memberi harga reseller untuk order eceran karena tidak enak menolak.",
          "Setiap pengiriman dicatat di dokumen Formulir Pesanan Reseller & Tempo Pembayaran: varian, jumlah pack, harga, ongkir, cara bayar, dan jatuh tempo bila tempo.",
          "Pengiriman berikutnya ditahan bila tempo sebelumnya lewat jatuh tempo tanpa kabar. Modal bahanmu tidak boleh terkunci piutang reseller yang tidak disiplin.",
          "Kunjungi atau hubungi reseller rutin berkala: stok mereka sisa berapa, varian mana yang bergerak, ada komplain apa. Reseller yang merasa diperhatikan tidak mudah pindah produsen.",
        ],
      },
      {
        heading: "Marketplace, titip toko, dan menangani komplain",
        bullets: [
          "Marketplace frozen: pastikan label, izin yang diminta platform/daerahmu (Bab 5), dan kemasan pendingin pengiriman sanggup menjaga pack tetap beku sampai tujuan. Radius kirim yang terlalu jauh untuk cooler box-mu adalah komplain yang menunggu terjadi.",
          "Titip di toko frozen/kantin: sepakati tertulis harga titip, siapa menanggung pack rusak/kedaluwarsa, jadwal cek stok, dan cara bayar hasil penjualan. Stok titipan tetap dicatat di kartu stokmu sampai terjual.",
          "Komplain pack: minta foto pack dan label tanggal produksinya, cek batch-nya hari itu juga, lalu ganti atau refund pack yang terbukti bermasalah karena produksi/pengirimanmu — script-nya ada di dokumen Script WhatsApp bab ini.",
          "Catat setiap komplain: tanggal, pembeli/reseller, kode batch, masalah, penyelesaian. Komplain yang sama muncul dua kali berarti SOP batch atau rantai dinginmu yang diperbaiki, bukan pembelinya yang disalahkan.",
        ],
      },
    ],
    documents: ["formulir-reseller-dimsum", "script-wa-dimsum"],
    checklist: [
      "Siapkan katalog dua jalur: menu kukus dan daftar harga reseller",
      "Tawarkan pack tester ke 10 calon reseller pertama",
      "Catat sumber tiap order dan syarat bayar tiap reseller",
      "Tulis aturan titip jual: cek stok, retur, dan pack kedaluwarsa ditanggung siapa",
      "Tetapkan batas piutang per reseller dan syarat naik tempo",
    ],
  },
  {
    title: "Operasional, KPI & SDM",
    subtitle: "Jadwal produksi, stok di kaki5, margin per jalur, dan mengelola helper batch",
    summary:
      "Dua jalur penjualan harus dibaca terpisah: margin kukus bisa sehat sementara margin reseller bocor, atau sebaliknya. Bab ini mengatur jadwal produksi mengikuti stok, pencatatan varian dan stok frozen di kaki5, KPI mingguan per jalur termasuk retur dan komplain, serta manajemen SDM produksi batch: kapan memakai helper bentuk/packing, pembagian tugasnya, upah per batch, pelatihan dari standar adonan, sampai serah terima stok freezer bila helper berhenti. Alat kerjanya tiga dokumen SDM yang dirujuk bab ini: Uraian Tugas & Pembagian Peran, Jadwal Kerja, Upah & Bonus, dan Checklist Pelatihan, Penilaian & Serah Terima Dimsum Frozen.",
    sections: [
      {
        heading: "Jadwal produksi mengikuti stok, bukan tebakan",
        paragraphs: [
          "Hari produksi ditentukan oleh kartu stok Bab 6 dan pesanan reseller yang sudah pasti, bukan oleh perasaan 'sepertinya stok kurang' atau 'mumpung ada waktu'. Produksi berlebih mengunci modal di freezer; produksi kurang membuat reseller kehabisan dan pindah ke produsen lain.",
        ],
        bullets: [
          "Cek stok per varian terhadap stok minimum/maksimum sebelum menentukan batch berikutnya: varian yang menyentuh minimum diproduksi, varian yang mendekati maksimum ditahan.",
          "Gabungkan kebutuhan kukus harian dan order reseller terdekat ke dalam satu target batch, lalu sesuaikan dengan kapasitas freezer dan kemampuan pengerjaanmu dari catatan uji batch Bab 5.",
          "Belanja bahan segar mengikuti jadwal batch, bukan sebaliknya. Ayam dan udang yang dibeli tanpa jadwal produksi adalah risiko basi.",
          "Tulis jadwal batch mingguan yang tetap (mis. dua–tiga hari produksi) dan umumkan ke reseller rutin, supaya mereka tahu kapan stok segar tersedia dan kapan order terakhir diterima.",
        ],
      },
      {
        heading: "Yang dicatat di aplikasi kaki5",
        bullets: [
          "Varian menu dengan harga dua jalur terpisah: porsi kukus, pack eceran, dan pack reseller adalah tiga harga berbeda untuk adonan yang sama — jangan dicatat sebagai satu harga rata-rata.",
          "Modal/HPP per porsi dan per pack dari Bab 3, supaya sisa per jalur terbaca, bukan hanya omzetnya.",
          "Stok frozen per varian yang cocok dengan kartu stok freezer; stok yang beda antara aplikasi dan freezer nyata harus dicari selisihnya minggu itu juga.",
          "Penjualan per jalur dan per sumber order (WhatsApp, reseller, marketplace, titipan), termasuk retur dan pack waste.",
          "Piutang reseller dan jatuh temponya. Order besar yang belum dibayar bukan keuntungan, itu modal yang sedang di luar.",
        ],
        paragraphs: [
          "Menu, harga, dan stok awal di kaki5 kamu isi sendiri dari keputusan Bab 2–3; blueprint ini tidak mengisinya otomatis. Pisahkan juga uang usaha dari uang dapur sejak hari pertama: gaji pemilik diambil terjadwal, bukan mengambil sisa kas setiap hari.",
        ],
      },
      {
        heading: "KPI mingguan per jalur (cukup 15 menit)",
        bullets: [
          "Porsi kukus terjual dan pack frozen terjual (ecer vs reseller) minggu ini, dibandingkan target Bab 3 dan Bab 9. Dua jalur dibaca terpisah: margin kukus bisa sehat sementara margin reseller bocor, atau sebaliknya.",
          "Sisa rata-rata per porsi-equivalent: turun berarti HPP naik, diskon/tempo kebanyakan, atau campuran penjualan bergeser ke jalur yang lebih tipis tanpa volume yang menutupinya.",
          "Stok per varian dan umur batch tertua: ada yang mendekati tanggal baik digunakan atau tidak bergerak.",
          "Retur, waste, dan komplain per batch: jumlah pack dan penyebabnya.",
          "Piutang reseller yang lewat jatuh tempo, dan order yang ditolak karena stok/kapasitas — sinyal kapan perlu helper atau freezer tambahan.",
        ],
        note: "Angka mingguan ini bahan keputusan Bab 9. Usaha yang tidak mencatat akan memutuskan menambah varian, freezer, atau helper dari perasaan — dan perasaan hampir selalu lebih optimistis daripada freezer yang penuh stok mati.",
      },
      {
        heading: "Manajemen SDM: helper batch, bukan karyawan tetap dulu",
        paragraphs: [
          "Produksi dimsum berjalan per batch, jadi kebutuhan orangnya naik-turun mengikuti hari produksi. Mulai dari helper harian pada hari batch besar sebelum memikirkan karyawan tetap. Pembagian perannya ditulis memakai dokumen Uraian Tugas & Pembagian Peran Dimsum Frozen:",
        ],
        bullets: [
          "Pemilik memegang resep adonan, QC rasa, target batch dari stok dan pesanan reseller, harga dua jalur, dan kas.",
          "Helper bentuk & kukus menimbang isian per pcs, membentuk, dan mengukus per loyang; pcs sobek/gagal dipisahkan, tidak masuk pack jual.",
          "Helper packing & freezer mendinginkan, membekukan, vacuum, memberi label batch, menyusun freezer FIFO, dan mencatat kartu stok.",
          "Sinyal waktunya menambah helper: batch sering terlambat masuk freezer, stok kosong saat reseller pesan, atau kualitas bentuk mulai tidak seragam karena dikejar waktu.",
          "Aturan kerja ditulis sebelum mulai: jam masuk mengikuti jadwal batch, cara izin, larangan membawa pulang bahan/pack tanpa dicatat, dan kewajiban melapor bila ada pack rusak, label salah, atau freezer tidak dingin.",
        ],
      },
      {
        heading: "Upah, pelatihan, penilaian & serah terima",
        bullets: [
          "Upah ditetapkan tertulis di dokumen Jadwal Kerja, Upah & Bonus Dimsum Frozen: per hari produksi, per batch, atau per 100 pcs bagus — dihitung dari pcs yang lolos QC supaya kecepatan tidak mengorbankan bentuk dan rasa, dan masuk HPP per pcs/pack.",
          "Bonus hanya untuk ukuran yang bisa dicek: batch selesai masuk freezer tepat waktu, pcs gagal/sobek rendah, label dan FIFO tidak salah, dan tidak ada retur dari batch yang dikerjakannya.",
          "Helper baru dilatih memakai Checklist Pelatihan, Penilaian & Serah Terima Dimsum Frozen: standar adonan dan berat isian, teknik membentuk, SOP kukus–dinginkan–bekukan, label batch, dan rotasi FIFO. Selama pelatihan hasil kerjanya dicek sebelum masuk pack jual.",
          "Penilaian dari angka batch: pcs bagus per hari, persentase gagal/sobek, ketepatan label dan FIFO, serta retur reseller per batch yang dikerjakannya. Dibicarakan langsung dengan target perbaikan yang jelas.",
          "Bila helper berhenti, stok freezer dihitung bersama per varian dan tanggal batch, resep dan daftar reseller tetap milik usaha, akses aplikasi/kas diganti kata sandinya bila pernah dibagikan, dan upah terakhir dicatat tanda terimanya.",
        ],
        note: "Dokumen yang dipakai di bab ini: Uraian Tugas & Pembagian Peran Dimsum Frozen, Jadwal Kerja, Upah & Bonus Dimsum Frozen, dan Checklist Pelatihan, Penilaian & Serah Terima Dimsum Frozen.",
      },
    ],
    documents: ["uraian-tugas-dimsum", "jadwal-upah-dimsum", "pelatihan-penilaian-serah-terima-dimsum"],
    checklist: [
      "Buat jadwal produksi berdasarkan stok, bukan tebakan",
      "Aktifkan kaki5 dan isi varian, harga dua jalur, serta stok awal",
      "Review margin, retur, dan stok kedaluwarsa tiap akhir minggu",
      "Susun pembagian peran, jadwal batch & upah helper memakai dokumen SDM bab ini",
      "Pisahkan laporan penjualan dan margin jalur kukus vs reseller tiap minggu",
    ],
  },
  {
    title: "Target 90 Hari & Checklist Jalan",
    subtitle: "Milestone reseller, risiko rantai dingin, dan keputusan varian",
    summary:
      "Tiga bulan pertama dipakai membuktikan jalur mana yang benar-benar menghidupi usaha: kukus harian, reseller, atau kombinasi keduanya. Bab penutup ini menyusun target bertahap, pencegahan risiko utama, dan checklist eksekusi sampai keputusan menambah freezer atau varian diambil dari data.",
    sections: [
      {
        heading: "Milestone 30/60/90 hari (sesuaikan dengan kapasitasmu)",
        bullets: [
          "30 hari: katalog dua jalur jadi, tester ke calon reseller pertama selesai ditindaklanjuti, HPP terverifikasi dari belanja nyata, dan batch pertama terjual di minimal satu jalur tanpa komplain kualitas.",
          "60 hari: ada reseller yang order lebih dari sekali atau pembeli kukus rutin yang pola pesanannya terbaca; jadwal batch dan kartu stok berjalan tanpa diingatkan; retur/waste tercatat penyebabnya.",
          "90 hari: mendekati target operasional sehat Bab 3 (kartu ±30 porsi-equivalent/hari — target sehat, bukan BEP; preset kalkulator 35/hari) pada hari-hari jualan, tahu jalur dan varian mana yang paling bergerak dan paling menyisakan, dan keputusan helper/freezer/varian diambil dari data penolakan order dan stok mati.",
        ],
        note: "Milestone ini alat ukur kemajuan, bukan janji hasil. Pasar tiap lingkungan berbeda; yang penting arahnya naik dan angkanya kamu tahu dari catatan Bab 8.",
      },
      {
        heading: "Risiko utama dan pencegahannya",
        bullets: [
          "Freezer mati/listrik padam saat stok penuh → rencana cadangan Bab 6: cooler box, es cadangan, kontak freezer titipan, dan stok maksimum yang tidak berlebihan.",
          "Bahan tidak konsisten (ayam/udang/kulit berubah) → patokan bahan dan supplier cadangan Bab 4, uji kukus contoh tiap batch.",
          "Rantai dingin putus saat antar → cooler box dan ice gel, radius antar yang sanggup peralatanmu, pack mencair tidak dijual lagi (Bab 6).",
          "Reseller tempo macet → bayar dulu untuk reseller baru, jatuh tempo tertulis, pengiriman ditahan bila lewat tempo (Bab 2 dan 7).",
          "Stok varian sepi kedaluwarsa → stok minimum/maksimum per varian, FIFO, dan batas stok mati di section berikutnya.",
          "Harga bahan naik → HPP ditinjau berkala dari catatan harga supplier; sesuaikan harga/komposisi secara jujur, jangan mengecilkan isi diam-diam.",
        ],
      },
      {
        heading: "Batas evaluasi: varian, freezer kedua, dan lanjut/berhenti",
        paragraphs: [
          "Tetapkan sejak awal batas yang memicu evaluasi, supaya keputusan tidak diambil saat panik atau saat sedang semangat-semangatnya. Contohnya: varian yang stoknya tidak bergerak sampai mendekati tanggal baik digunakan dua batch berturut-turut dievaluasi ulang — perbaiki rasa/harga sekali, atau hentikan varian itu dan alihkan ruang freezer ke varian yang bergerak.",
          "Freezer kedua dan helper tetap hanya ditambah bila data menunjukkan order berulang ditolak karena kapasitas, dan tambahan porsi/pack yang realistis menutup biaya tetap barunya. Evaluasi serius di hari ke-90: bila penawaran, tester, dan tindak lanjut sudah dijalankan tapi order berulang belum terbentuk di kedua jalur, perbaiki sasaran/harga/produk sekali lagi dengan batas modal uji yang jelas, atau berhenti dengan kerugian terbatas. Keputusan berdasarkan catatan, bukan perasaan.",
        ],
      },
      {
        heading: "Format dasar siap salin",
        bullets: [
          "Tabel harga dua jalur: Varian / Isi porsi & harga kukus / Isi pack & harga eceran / Harga reseller & minimal order / Ongkir.",
          "Tabel HPP: Bahan / Kemasan / Lain-lain / Total HPP / Harga jual / Sisa — dibuat terpisah untuk porsi kukus, pack eceran, dan pack reseller.",
          "Kartu stok freezer ringkas per varian: Tanggal / Batch masuk / Pack masuk / Pack keluar / Sisa / Batch tertua (format lengkapnya dokumen Kartu Stok Freezer & Rotasi FIFO).",
          "Catatan batch: Tanggal / Varian / Target pcs / Pcs bagus / Pcs gagal / Pack jadi / Waktu mulai–selesai / Catatan rasa.",
          "Rekap mingguan per jalur: Porsi kukus / Pack ecer / Pack reseller / Sisa rata-rata / Retur & waste / Komplain / Piutang lewat tempo / Order ditolak.",
          "Target 30/60/90 hari: Porsi kukus per hari / Pack reseller per minggu / Jumlah reseller rutin / Batas stok mati.",
        ],
        note: "Salin format dasar ini ke catatan atau spreadsheet-mu. Dokumen operasional lengkap khusus Dimsum Frozen — SOP batch, rantai dingin, label, kartu stok, formulir reseller, script WhatsApp, dan dokumen SDM — ada di paket Template SOP dan dirujuk di tiap bab blueprint ini. Menu, harga, dan stok harian di aplikasi kaki5 kamu isi sendiri, tidak terisi otomatis dari blueprint ini.",
      },
    ],
    documents: ["kartu-stok-freezer-fifo"],
    checklist: [
      "Tulis target porsi kukus dan pack reseller 30/60/90 hari",
      "Siapkan pencegahan risiko freezer dan bahan tidak konsisten",
      "Tentukan batas stok mati sebelum varian dievaluasi ulang",
      "Tulis syarat data untuk menambah freezer atau varian baru",
    ],
  },
];
