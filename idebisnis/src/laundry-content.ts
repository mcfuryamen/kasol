/* DRAF LENGKAP Laundry Kiloan — siap builder (2026-12-12).
   Belum terpasang ke preview/App/repo. Saat builder memasang file ini
   sebagai client/src/laundry-content.ts, ubah path import di bawah
   menjadi "./snack-box-content" dan daftarkan di chaptersFor().
   Title/subtitle/summary/documents 11 bab persis outline
   blueprint-chapters.ts entri "laundry-kiloan". Checklist: 37 item
   existing dipertahankan urutannya (kunci progress lama aman) +
   7 item baru di AKHIR bab 1, 3, 4, 7, 8, 10, 11 = 44 item.
   checklistCounts server Laundry berubah [3,4,3,3,4,4,3,3,4,3,3]
   menjadi [4,4,4,4,4,4,4,4,4,4,4] bersamaan rilis worksheet-nya.
   Bab 9 mempertahankan + memperdalam dua section SDM outline,
   ditambah dua section operasional/KPI.

   ANGKA CONTOH — SATU SET, KONSISTEN KARTU–MATERI–KALKULATOR:
   Kartu katalog (tidak diubah): modal Rp15–35 jt, margin 30–45%,
   BEP ±40 kg/hari, balik modal 8–14 bulan, persiapan 3–5 minggu.
   Preset kalkulator BARU (mengganti preset lama margin 57%):
   bahan Rp1.000 + kemasan Rp200 + lain-lain Rp2.800 = HPP
   Rp4.000/kg, harga Rp7.000/kg, sisa Rp3.000/kg, margin 43%
   (di dalam rentang kartu), target contoh 65 kg/hari, biaya tetap
   Rp3.500.000/bulan, modal contoh Rp25.000.000.
   - Lain-lain Rp2.800 = gas contoh Rp700 + listrik/air contoh
     Rp600 + alokasi tenaga produksi contoh Rp1.500 per kg.
     Tenaga TIDAK dihitung lagi di biaya tetap (anti dobel).
   - Biaya tetap contoh Rp3,5 jt = sewa Rp2,5 jt + internet/
     administrasi Rp200 rb + cadangan perawatan Rp800 rb.
   - BEP dua label: (1) BEP biaya tetap saja 39 kg/hari
     (angka kartu ±40; belum termasuk penghasilan pemilik);
     (2) BEP + penghasilan pemilik contoh Rp3 jt/bulan
     73 kg/hari. Dua-duanya disebut apa adanya di materi.
   - Laba contoh @65 kg/hari Rp2.350.000/bulan sebelum
     penghasilan pemilik dan pajak; balik modal contoh ±10,6
     bulan bila target itu tercapai terus. Contoh ramp-up
     40 → 55 → 65 kg/hari memberi balik modal ±12 bulan.
     Di bawah target, balik modal mundur — bukan janji hasil.
   - Harga contoh lain: ekspres Rp10.000/kg, cuci-lipat
     Rp6.000/kg, setrika saja Rp5.500/kg, minimal 3 kg.
     Sumber dua lapis + gap ada di 00-register-angka-klaim.md.
   Pembaca diarahkan mengganti semua angka contoh dengan tarif,
   sewa, upah, dan harga bahan di daerahnya lewat worksheet dan
   Kalkulator Untung. Bahasa gaptek: istilah teknis dijelaskan
   saat pertama muncul, tanpa janji untung/balik modal. */

import type { FullChapter } from "./snack-box-content";

export const LAUNDRY_CHAPTERS: FullChapter[] = [
  {
    title: "Pasar & Radius Layanan",
    subtitle: "Kos, kontrakan, dan keluarga sibuk dalam radius 1–2 km",
    summary:
      "Laundry kiloan hidup dari pelanggan berulang di radius dekat: penghuni kos dan kontrakan, keluarga sibuk, dan usaha kecil yang butuh cucian bersih tepat waktu. Bab ini memetakan kepadatan calon pelanggan, harga pesaing per kilo, dan celah layanan seperti antar-jemput atau ekspres.",
    sections: [
      {
        heading: "Yang sebenarnya kamu jual: waktu dan kepastian",
        paragraphs: [
          "Pelanggan laundry kiloan jarang membeli 'cucian bersih' saja. Penghuni kos membeli waktu: tidak perlu antre mesin, menjemur, dan menyetrika di kamar sempit. Keluarga sibuk membeli kepastian: pakaian kerja dan seragam anak siap pada hari yang dijanjikan. Karena itu hasil bersih saja belum cukup; yang membuat pelanggan yang cocok biasanya kembali tiap minggu adalah tiga hal sekaligus: bersih dan wangi yang konsisten, selesai tepat waktu, dan tidak ada pakaian tertukar.",
          "Sifat berulangnya ini kekuatan sekaligus jebakan. Kekuatan, karena satu pelanggan rutin bisa memberi order tiap minggu tanpa kamu iklankan lagi. Jebakan, karena satu kali pakaian hilang atau telat di hari penting bisa membuat pelanggan itu pindah dan bercerita ke tetangga kosnya. Bab-bab berikutnya menjaga tiga hal itu dengan urutan kerja yang tertulis, bukan mengandalkan ingatan petugas.",
        ],
        bullets: [
          "Pelanggan inti contoh: penghuni kos/kontrakan, keluarga dengan dua orang bekerja, dan usaha kecil (warung, salon, penginapan kecil) di radius 1–2 km.",
          "Order satuan (bed cover, jas, gaun) biasanya lebih jarang tetapi nilainya per potong lebih besar; jangan sampai mengorbankan janji kiloan reguler.",
          "Ekspres menjual kecepatan, bukan cucian yang berbeda. Harganya harus menutup antrean yang kamu dahulukan.",
        ],
      },
      {
        heading: "Petakan radius 2 km sebelum memilih tempat",
        paragraphs: [
          "Laundry kiloan adalah bisnis radius dekat. Pelanggan enggan membawa kantong cucian jauh-jauh, dan antar-jemput yang terlalu jauh memakan bensin dan jam kerja. Sebelum bicara sewa, kelilingi calon lokasi dan catat sumber cucian yang nyata, bukan sekadar 'daerahnya ramai'.",
        ],
        bullets: [
          "Hitung kos dan kontrakan: berapa pintu, perkiraan penghuni, dan apakah kosnya menyediakan mesin cuci bersama (kalau ada, kebutuhan laundry luar biasanya lebih kecil).",
          "Catat perumahan dan gang padat: keluarga muda dan pekerja biasanya pelanggan cuci-setrika paling rutin.",
          "Tandai titik berkumpul: kampus, sekolah, kantor, pasar, terminal, dan tempat ibadah — sumber pelanggan sekaligus tempat spanduk dan brosur bekerja.",
          "Perhatikan jalan yang dilewati orang pulang kerja. Laundry yang terlihat dari jalur pulang lebih mudah dicoba daripada yang masuk gang sempit tanpa penanda.",
          "Tulis perkiraan kasar: dari titik-titik itu, berapa kilo per hari yang masuk akal dikejar di bulan pertama? Angka ini dibandingkan dengan titik impas di Bab 4, bukan dijadikan janji.",
        ],
        note: "Radius di peta tidak sama dengan radius jalan. Sungai, jalan raya besar, dan rel bisa memotong pasar yang terlihat dekat. Ukur dengan rute yang benar-benar dilewati pelanggan.",
      },
      {
        heading: "Survei pesaing: harga saja tidak cukup",
        paragraphs: [
          "Datangi atau hubungi laundry di radiusmu dan catat daftar harganya seperti pelanggan. Contoh patokan dari data outlet Indonesia November 2026: tarif tengah cuci-setrika reguler sekitar Rp7.500/kg, dengan separuh outlet di kisaran Rp7.000–8.500; ekspres umumnya sekitar 40% di atas reguler. Angka itu hanya pembanding awal — tarif di daerahmu bisa di bawah atau di atasnya, dan harga contoh di blueprint ini memakai Rp7.000/kg.",
        ],
        bullets: [
          "Harga reguler, ekspres, cuci-lipat, setrika saja, dan satuan; minimal kilo per order (contoh umum 3 kg).",
          "Janji selesai: reguler berapa hari, ekspres berapa jam, dan apakah janji itu ditepati menurut ulasan pelanggan.",
          "Antar-jemput: gratis atau berbayar, radiusnya, dan minimal kilo untuk gratis antar.",
          "Keluhan yang berulang di ulasan: telat, tertukar, kurang wangi, setrika kurang rapi, atau timbangan terasa tidak jujur. Di situlah celahmu.",
          "Jam buka dan hari libur pesaing. Buka lebih pagi atau tetap buka di hari mereka tutup bisa jadi alasan pelanggan mencoba tempatmu.",
        ],
      },
      {
        heading: "Tanya 10 calon pelanggan, lalu tentukan celahmu",
        bullets: [
          "Tanya penghuni kos dan keluarga dekat lokasi: berapa kilo cucian per minggu, sekarang laundry di mana, bayar berapa per kilo, dan apa yang membuat mereka kapok.",
          "Tanya soal kecepatan: seberapa sering mereka butuh ekspres, dan berapa mereka rela membayar lebih untuk selesai besok.",
          "Tanya soal antar-jemput: apakah mereka mau membayar ongkos antar, atau hanya mau kalau gratis dengan minimal kilo tertentu.",
          "Catat jawaban apa adanya di worksheet. 'Katanya ramai' bukan data; nama kos, jumlah pintu, dan keluhan konkret adalah data.",
          "Tentukan satu celah pembuka yang jelas, misalnya antar-jemput terjadwal untuk kos, ekspres yang benar-benar tepat waktu, atau setrika rapi untuk pakaian kerja. Satu celah yang dijaga lebih baik daripada meniru semua layanan pesaing.",
        ],
        note: "Tanda lanjut yang sehat: ada sumber cucian nyata di radius dekat dan celah yang disebut calon pelanggan sendiri. Kalau radiusmu sepi kos dan keluarga, atau pesaing sudah sangat murah dengan kualitas bagus, hitung ulang sebelum tanda tangan sewa — Bab 2 dan Bab 4 membantumu memutuskan dengan angka.",
      },
    ],
    documents: ["formulir-pelanggan-member-laundry", "script-wa-laundry"],
    checklist: [
      "Petakan kos, kontrakan, dan perumahan dalam radius 2 km",
      "Daftar pesaing laundry beserta harga kiloan dan ekspresnya",
      "Tanya 10 calon pelanggan soal frekuensi dan keluhan laundry lama",
      "Tentukan celah layanan pembuka dan target kilo bulan pertama",
    ],
  },
  {
    title: "Lokasi, Air & Listrik",
    subtitle: "Sewa tempat, debit air, daya listrik, dan pembuangan",
    summary:
      "Laundry gagal sering bukan karena sepi, tapi karena air kecil, listrik tidak kuat, atau biaya sewa memakan margin. Bab ini mengecek kelayakan lokasi sebelum tanda tangan sewa: debit dan kualitas air, daya listrik untuk mesin dan pengering, drainase, serta aturan lingkungan setempat.",
    sections: [
      {
        heading: "Cek air dulu, baru bicara harga sewa",
        paragraphs: [
          "Mesin cuci yang kekurangan air mencuci tidak bersih dan siklusnya molor. Sebelum menyewa, uji air di jam sibuk pagi dan sore: buka keran, ukur berapa menit mengisi ember 20 liter, dan lihat warna serta endapannya. Air yang keruh atau berkarat meninggalkan noda dan membuat pelanggan menyalahkan cucianmu.",
        ],
        bullets: [
          "Debit kecil tetapi stabil bisa ditolong tandon dan pompa; debit yang sering mati berjam-jam adalah masalah yang lebih mahal.",
          "Tandon menyimpan air untuk jam ramai; filter membantu air keruh. Keduanya masuk modal awal di Bab 4, bukan belanja menyusul yang terlupakan.",
          "Tanyakan sumber airnya: PDAM golongan apa, sumur, atau campuran. Tarif PDAM golongan niaga berbeda jauh antar kota, jadi cek tarif kota sendiri sebelum menghitung biaya per kilo.",
          "Siapkan rencana saat air mati: stok tandon untuk berapa muatan, dan kalimat apa yang disampaikan ke pelanggan bila janji selesai bergeser.",
        ],
      },
      {
        heading: "Listrik: hitung daya sebelum mesin datang",
        paragraphs: [
          "Mesin cuci, pengering, setrika uap, pompa air, lampu, dan kipas bisa menyala bersamaan di jam ramai. Jumlahkan daya (watt) dari label tiap alat yang akan menyala bersamaan, lalu bandingkan dengan daya sambungan tempat itu. Sambungan yang kurang membuat listrik jeglek di tengah siklus dan cucian pelanggan tertahan basah.",
        ],
        bullets: [
          "Pengering gas memakai listrik kecil untuk motornya tetapi butuh gas nonsubsidi; pengering listrik penuh memakan daya jauh lebih besar. Pilihan ini mengubah kebutuhan daya dan biaya per kilo sekaligus (Bab 4).",
          "Tanyakan golongan tarif listrik tempat itu dan lihat rekening atau struk token terakhir. Tarif per kWh berbeda menurut golongan dan daya; jangan menghitung dari tarif rumah tetangga.",
          "Kabel dan stopkontak area basah harus aman: tidak ada kabel terkelupas, sambungan tidak di lantai yang tergenang, dan ada pemutus arus yang jelas.",
          "Kalau perlu tambah daya atau pindah golongan, tanyakan biaya dan waktunya ke PLN sebelum sewa berjalan, bukan sesudah mesin terpasang.",
        ],
      },
      {
        heading: "Pembuangan, ventilasi, dan tetangga",
        bullets: [
          "Air bekas cucian mengandung deterjen. Pastikan salurannya mengalir lancar, tidak menggenang, dan tidak membuang ke lahan tetangga. Bak kontrol atau penyaring sederhana sebelum saluran umum membantu mengurangi busa dan keluhan.",
          "Tanyakan aturan lingkungan setempat (RT/RW, kelurahan, dinas lingkungan) soal usaha laundry dan air limbahnya. Aturan tiap daerah berbeda; urus izin usaha lewat OSS dan periksa kode bidang usaha yang tampil saat mendaftar, jangan menghafal kode dari internet.",
          "Pengering dan boiler membuat ruangan panas dan lembap. Ventilasi yang baik menjaga pakaian selesai tidak bau apek dan petugas tidak kepanasan sepanjang shift.",
          "Tabung gas disimpan tegak, jauh dari sumber api, dengan selang dan regulator yang dicek berkala. Usaha laundry tidak boleh memakai LPG 3 kg bersubsidi; hitunganmu wajib memakai gas nonsubsidi.",
          "Bicarakan jam operasional dan suara mesin dengan tetangga terdekat sebelum buka. Keluhan tetangga adalah risiko usaha yang nyata, bukan sekadar urusan sopan santun.",
        ],
      },
      {
        heading: "Bandingkan total biaya lokasi, bukan sewa saja",
        paragraphs: [
          "Tempat yang sewanya murah bisa jadi paling mahal kalau airnya harus dibeli, listriknya harus ditambah dayanya, atau lokasinya jauh dari kos sehingga antar-jemputmu panjang. Bandingkan 2–3 calon lokasi dengan total biaya yang sama: sewa per bulan, perkiraan air dan listrik, biaya perbaikan awal, dan jarak ke sumber pelanggan Bab 1.",
        ],
        bullets: [
          "Tulis masa sewa, cara bayar (bulanan/tahunan di muka), deposit, dan siapa menanggung perbaikan air/listrik. Sewa tahunan di muka mengubah kebutuhan modal awal secara besar.",
          "Pastikan izin memasang tandon, papan nama, dan saluran pembuangan disebut jelas, supaya tidak jadi sengketa di tengah jalan.",
          "Contoh hitungan blueprint ini memakai sewa Rp2,5 juta/bulan di dalam biaya tetap Rp3,5 juta. Kalau sewamu jauh di atas itu, titik impasmu naik — hitung ulang di Bab 4 sebelum memutuskan.",
          "Jangan tanda tangan karena takut tempat diambil orang. Satu minggu survei tambahan lebih murah daripada setahun sewa di lokasi yang airnya tidak cukup.",
        ],
      },
    ],
    documents: ["perawatan-mesin-utilitas-laundry"],
    checklist: [
      "Ukur debit air dan cek kebutuhan tandon serta filter",
      "Hitung total daya mesin cuci, pengering, dan setrika uap",
      "Cek drainase, ventilasi, dan aturan lingkungan untuk usaha laundry",
      "Bandingkan total biaya sewa + utilitas 2–3 lokasi calon",
    ],
  },
  {
    title: "Paket Layanan & Harga",
    subtitle: "Reguler, ekspres, satuan, minimal kilo, dan antar-jemput",
    summary:
      "Harga per kilo saja tidak cukup: pelanggan membandingkan kecepatan, hasil setrika, dan kemudahan antar-jemput. Bab ini menyusun paket reguler dan ekspres, harga satuan untuk bed cover dan jas, minimal order, serta aturan garansi cucian yang jelas sejak awal.",
    sections: [
      {
        heading: "Susun layanan inti yang sederhana",
        paragraphs: [
          "Mulai dari sedikit layanan yang bisa kamu jaga kualitasnya. Contoh susunan awal blueprint ini: cuci-setrika reguler Rp7.000/kg selesai 2–3 hari, ekspres Rp10.000/kg selesai besok, cuci-lipat tanpa setrika Rp6.000/kg, setrika saja Rp5.500/kg, dan layanan satuan untuk bed cover, jas, dan gaun dengan harga per potong hasil survei daerahmu. Minimal order contoh 3 kg. Semua angka itu contoh pembanding, bukan perintah harga — Bab 4 memeriksa apakah harga pilihanmu menutup biaya per kilo.",
        ],
        bullets: [
          "Reguler adalah tulang punggung volume. Janji harinya harus sanggup kamu tepati di hari ramai, bukan hanya hari sepi.",
          "Ekspres sekitar 40% di atas reguler adalah pola umum di data outlet; contoh di sini Rp10.000 dari reguler Rp7.000. Ekspres yang terlalu murah membuat semua orang minta ekspres dan antrean reguler berantakan.",
          "Cuci-lipat melayani pelanggan yang tidak butuh setrika; setrika saja melayani yang mencuci sendiri. Keduanya memakai kapasitas berbeda, jadi harganya jangan disamakan dengan cuci-setrika.",
          "Satuan dihargai per potong karena risiko dan waktu pengerjaannya beda. Tulis daftar satuan yang kamu terima dan yang kamu tolak (misalnya bahan yang butuh dry clean khusus).",
        ],
      },
      {
        heading: "Aturan main yang ditulis sebelum order pertama",
        bullets: [
          "Minimal kilo dan cara menghitung berat: ditimbang di depan pelanggan, dibulatkan bagaimana, dan pakaian basah ditimbang sesudah diperas atau apa adanya — tulis dan sampaikan sama ke semua pelanggan.",
          "Antar-jemput: radius gratis antar dengan minimal kilo tertentu, atau tarif per zona. Contoh pembanding outlet lain: ongkos antar per perjalanan bisa Rp8.000–22.000 menurut jarak. Gratis antar tanpa minimal kilo diam-diam memakan sisa per kilo.",
          "Cara bayar: tunai, QRIS, transfer; bayar di muka, DP, atau saat ambil. Untuk pelanggan rutin/member, aturan kuota dan masa berlaku ditulis di formulir member.",
          "Batas simpan pakaian selesai: berapa hari disimpan, bagaimana pengingatnya, dan apa yang terjadi sesudah batas itu. Sampaikan sejak nota pertama, bukan saat rak penuh.",
          "Jam terima terakhir untuk janji selesai besok. Ekspres yang diterima terlalu sore adalah janji yang kamu buat untuk dilanggar.",
        ],
      },
      {
        heading: "Garansi dan batas tanggung jawab yang jujur",
        paragraphs: [
          "Garansi laundry yang sehat itu spesifik: misalnya cuci ulang gratis bila hasil belum bersih dan dilaporkan dalam batas hari tertentu, dan tata cara penelusuran bila pakaian tertukar atau hilang. Yang berbahaya adalah janji umum seperti 'semua noda pasti hilang' atau 'semua kerusakan diganti penuh' tanpa batas — noda lama dan bahan rapuh memang tidak selalu bisa diselamatkan, dan satu pakaian bermerek bisa bernilai jauh di atas ongkos cucinya.",
        ],
        bullets: [
          "Tulis apa yang dijamin (cuci ulang, penelusuran pakaian tertukar), batas waktunya, dan bukti yang dibutuhkan (nota/label).",
          "Tulis batas ganti rugi yang kamu sanggupi, misalnya dihitung dari ongkos cuci item itu dengan batas maksimum tertentu. Angkanya keputusan pemilik: sesuaikan dengan kemampuan usahamu dan sampaikan tertulis sebelum pelanggan menitipkan pakaian bernilai.",
          "Pakaian bernilai tinggi diarahkan ke layanan satuan dengan catatan kondisi dan persetujuan harga, bukan masuk kiloan diam-diam.",
          "Noda dan kerusakan lama dicatat di meja terima (Bab 5). Garansi yang jelas plus catatan awal adalah perlindungan dua arah: pelanggan dan kamu.",
        ],
        note: "Aturan garansi bukan untuk menakut-nakuti pelanggan. Bahasa yang tenang dan tertulis justru membuat pelanggan berani menitipkan pakaian bagusnya.",
      },
      {
        heading: "Harga boleh beda dari pesaing, asal hitungannya masuk",
        bullets: [
          "Jangan perang harga di bawah biaya per kilo. Tarif promo Rp5.000/kg hanya masuk akal bila HPP-mu memang di bawah itu sesudah tenaga dan utilitas dihitung — Bab 4 menunjukkan caranya.",
          "Kalau harga pesaing lebih murah, lawan dengan kepastian: tepat waktu, timbangan terbuka, antar-jemput terjadwal, dan hasil setrika yang rapi. Itu celah dari Bab 1.",
          "Member/langganan kos: paket kuota kilo dengan masa berlaku jelas. Diskon member diambil dari sisa per kilo, jadi hitung dulu sebelum menawarkan.",
          "Naikkan harga dengan pemberitahuan dan alasan yang sopan (biaya gas/listrik/bahan), bukan diam-diam mengurangi dosis deterjen sampai hasil turun.",
          "Tulis daftar harga finalmu di worksheet dan papan harga. Harga yang sama di papan, nota, aplikasi Laundry, dan chat WhatsApp mencegah sengketa.",
        ],
      },
    ],
    documents: ["formulir-pelanggan-member-laundry", "script-wa-laundry"],
    checklist: [
      "Tetapkan harga reguler, ekspres, dan layanan satuan",
      "Tulis minimal kilo, tarif antar-jemput, dan radius gratis antar",
      "Susun aturan garansi dan batas tanggung jawab cucian",
      "Kunci daftar harga final dan samakan di papan, nota, dan aplikasi",
    ],
  },
  {
    title: "Mesin, Modal & Biaya per Kilo",
    subtitle: "Kapasitas cuci-kering dan HPP utilitas yang sering bocor",
    summary:
      "Modal laundry terkonsentrasi di mesin cuci, pengering, dan setrika uap, sementara biaya jalanannya habis di air, listrik, deterjen, dan gas. Bab ini menghitung kapasitas kilo per hari dari mesin yang dipilih dan biaya per kilo supaya harga jual tidak sekadar meniru pesaing.",
    sections: [
      {
        heading: "Modal contoh Rp25 juta: ke mana saja uangnya",
        paragraphs: [
          "Kartu blueprint ini menyebut modal Rp15–35 juta. Contoh alokasi Rp25 juta di tengah rentang itu: paket mesin dan perlengkapan (mesin cuci, pengering, setrika uap, meja setrika, timbangan, rak, keranjang) sekitar Rp19,9 juta, instalasi air dan listrik Rp1,6 juta, stok awal deterjen/parfum/plastik Rp1,5 juta, papan nama dan spanduk Rp500 ribu, dan cadangan operasional Rp1,5 juta. Ini alokasi contoh untuk membayangkan susunannya, bukan daftar harga toko — harga paket mesin kiloan yang beredar memang mulai belasan juta untuk satu set dan naik untuk dua set mesin.",
        ],
        bullets: [
          "Mesin wajib dulu: cuci, kering, setrika, timbangan, rak siap ambil. Mesin tambahan menunggu order stabil, bukan dibeli karena promo.",
          "Sewa dibayar tahunan di muka dan deposit tidak termasuk contoh di atas. Kalau tempatmu begitu, kebutuhan modal awalmu lebih besar dari contoh — tulis terpisah di worksheet.",
          "Cadangan operasional menutup bulan-bulan awal saat kilo per hari masih di bawah titik impas. Tanpa cadangan, bulan sepi dibayar dari uang bahan.",
          "Bandingkan paket mesin dari minimal dua penjual: kapasitas nyata, garansi, ketersediaan suku cadang, dan siapa teknisi terdekatnya. Mesin murah tanpa teknisi bisa berhenti berminggu-minggu.",
        ],
      },
      {
        heading: "Kapasitas jujur: kilo per hari dari siklus mesin",
        paragraphs: [
          "Kapasitas bukan angka di brosur. Hitung dari muatan efektif sekali cuci (pakaian harus bisa berputar bebas, tidak diisi sesak), waktu satu siklus cuci dan kering, dan jam operasionalmu. Contoh: muatan efektif 7 kg dan 10 muatan selesai dalam sehari berarti kapasitas sekitar 70 kg/hari — tetapi setrika dan packing sering jadi leher botolnya, bukan mesin cuci.",
        ],
        bullets: [
          "Ukur waktu nyata: sortir, cuci, kering, setrika, packing untuk satu muatan penuh. Tahap paling lambat menentukan kapasitas harianmu.",
          "Target contoh blueprint ini 65 kg/hari sesudah masa ramp-up. Kalau kapasitas jujurmu hanya 40 kg/hari, target dan hitungan balik modal harus mengikuti kapasitas itu.",
          "Sisakan ruang untuk ekspres dan hari ramai. Kapasitas yang dijual 100% setiap hari berarti satu mesin rusak langsung membuat semua janji telat.",
          "Tambah mesin atau karyawan berdasarkan kilo yang konsisten melewati kapasitas, bukan satu hari ramai (patokannya di Bab 11).",
        ],
      },
      {
        heading: "Biaya per kilo (HPP): contoh Rp4.000 dari harga Rp7.000",
        paragraphs: [
          "HPP adalah biaya untuk menyelesaikan satu kilo cucian. Contoh blueprint ini: bahan (deterjen, pelembut, parfum) Rp1.000 + kemasan (plastik dan label) Rp200 + lain-lain Rp2.800 = HPP Rp4.000/kg. Lain-lain itu berisi gas pengering dan boiler contoh Rp700, listrik dan air contoh Rp600, dan alokasi tenaga produksi contoh Rp1.500 per kilo. Dari harga contoh Rp7.000, sisanya Rp3.000/kg atau margin 43% — di dalam rentang kartu 30–45%. Margin di sini artinya sisa sesudah biaya per kilo, sebelum biaya tetap bulanan seperti sewa.",
        ],
        bullets: [
          "Hitung bahan dari dosis nyata: harga jerigen dibagi isi, dikali dosis per muatan, dibagi kilo muatan. Deterjen dituang kira-kira membuat HPP tidak pernah ketahuan.",
          "Gas dihitung dari harga tabung nonsubsidi dibagi jumlah siklus kering per tabung. Jangan menghitung dengan harga LPG 3 kg bersubsidi; usaha laundry tidak boleh memakainya.",
          "Listrik dan air dihitung dari meteran/token dan tagihan dibagi kilo bulan itu. Bulan pertama adalah bulan mengukur, bukan bulan menebak.",
          "Tenaga produksi harus masuk hitungan, entah sebagai alokasi per kilo seperti contoh ini, entah sebagai gaji tetap bulanan di biaya tetap. Yang tidak boleh: tidak dihitung sama sekali, atau dihitung dua kali.",
          "Kalau HPP-mu ternyata Rp5.500/kg, harga Rp7.000 menyisakan margin sekitar 21% — di bawah rentang kartu. Pilihannya menaikkan harga, menekan biaya yang bocor, atau mengejar volume satuan/ekspres; bukan berharap volume menutup rugi per kilo.",
        ],
        note: "Klaim HPP sangat murah dari penjual mesin biasanya belum memasukkan tenaga dan sewa. Bandingkan selalu dengan daftar pos yang sama.",
      },
      {
        heading: "Titik impas dua label dan balik modal yang jujur",
        paragraphs: [
          "Titik impas (BEP) adalah kilo per hari agar biaya tertutup. Blueprint ini memakai dua label supaya tidak membingungkan. Label pertama, BEP biaya tetap saja: biaya tetap contoh Rp3,5 juta/bulan (sewa Rp2,5 juta + internet/administrasi Rp200 ribu + cadangan perawatan Rp800 ribu) dibagi 30 hari, lalu dibagi sisa Rp3.000/kg, hasilnya 39 kg/hari — itulah angka kartu ±40 kg/hari. Pada titik itu sewa dan biaya tetap tertutup, tetapi pemilik belum membawa pulang penghasilan.",
          "Label kedua, BEP + penghasilan pemilik: tambahkan target penghasilan pemilik contoh Rp3 juta/bulan, maka (Rp3,5 juta + Rp3 juta) dibagi 30 dibagi Rp3.000 = 73 kg/hari. Target contoh 65 kg/hari berada di antara dua label itu: laba contohnya Rp2.350.000/bulan sebelum penghasilan pemilik dan pajak, dan balik modal contohnya sekitar 10,6 bulan bila 65 kg/hari tercapai terus — di dalam rentang kartu 8–14 bulan, dengan syarat targetnya tercapai.",
        ],
        bullets: [
          "Contoh ramp-up yang lebih masuk akal daripada langsung ramai: bulan 1 sekitar 40, bulan 2 sekitar 55, bulan 3 dan sesudahnya sekitar 65 kg/hari. Pada contoh itu balik modalnya sekitar 12 bulan.",
          "Kalau bertahan di 50 kg/hari, laba contoh Rp1 juta/bulan dan balik modal mundur ke sekitar 25 bulan. Angka ini disebut apa adanya supaya kamu tahu volume adalah penentunya.",
          "Ganti target penghasilan pemilik Rp3 juta dengan kebutuhanmu sendiri di worksheet. BEP label kedua akan bergerak mengikuti angka itu.",
          "Masukkan angkamu ke Kalkulator Untung dan worksheet Bab ini. Keputusan buka/tunda diambil dari HPP dan BEP versimu, bukan dari contoh blueprint.",
        ],
      },
    ],
    documents: ["perawatan-mesin-utilitas-laundry"],
    checklist: [
      "Hitung kapasitas cuci dan kering per hari dari mesin pilihan",
      "Hitung biaya air, listrik, deterjen, dan gas per kilo",
      "Pisahkan mesin wajib dari tambahan yang menunggu order stabil",
      "Hitung BEP dua label: biaya tetap saja dan + penghasilan pemilik",
    ],
  },
  {
    title: "Penerimaan & Penandaan",
    subtitle: "Timbang di depan pelanggan, tag pakaian, dan nota yang jelas",
    summary:
      "Sengketa laundry hampir selalu mulai di meja penerimaan: berat dipersoalkan, pakaian tertukar, atau noda lama diklaim baru. Bab ini menyusun cara menimbang di depan pelanggan, memberi tag tiap pakaian, mencatat kondisi khusus, dan menerbitkan nota dari aplikasi Laundry.",
    sections: [
      {
        heading: "Urutan terima yang tidak dilompati",
        paragraphs: [
          "Meja terima adalah tempat kepercayaan dibuat. Urutannya tetap sama untuk setiap order: sapa dan tanyakan layanan serta target selesai, timbang kiloan di depan pelanggan, hitung potong untuk satuan dan pakaian bernilai, periksa kantong dan kondisi khusus, beri tag, lalu terbitkan nota. Urutan yang sama membuat petugas baru pun menghasilkan catatan yang sama lengkapnya.",
        ],
        bullets: [
          "Sebutkan berat dan total harga dengan suara jelas sebelum nota dicetak. Pelanggan yang mendengar angkanya jarang mempersoalkannya saat mengambil.",
          "Pakaian yang tidak bisa kiloan (jas, gaun, bahan khusus) dipisahkan ke satuan dengan persetujuan harga di tempat, bukan diputuskan diam-diam di belakang.",
          "Barang tertinggal di kantong dicatat dan disampaikan ke pelanggan. Uang, kartu, dan kunci yang ditemukan adalah momen kepercayaan yang besar.",
          "Sampaikan estimasi selesai, aturan pengambilan, dan batas simpan pakaian selesai. Janji yang disampaikan di awal lebih mudah ditepati.",
        ],
      },
      {
        heading: "Tag dan label: identitas pakaian selama proses",
        bullets: [
          "Setiap order punya satu identitas yang sama dari terima sampai rak: nama pelanggan, tanggal masuk, dan nomor nota. Tag pakaian, label keranjang, dan label packing memakai identitas itu.",
          "Pakaian kecil yang mudah hilang (kaus kaki, pakaian dalam, saputangan) masuk kantong jaring per pelanggan sejak di meja terima.",
          "Satu pelanggan satu keranjang selama proses. Mencampur pakaian antar pelanggan tanpa label pemisah yang jelas adalah sumber tertukar yang paling umum.",
          "Tag yang lepas di tengah proses diganti dari catatan nota, bukan dari tebakan petugas. Karena itu jumlah potong dicatat untuk order yang rawan.",
        ],
      },
      {
        heading: "Catat kondisi khusus sebelum dicuci",
        paragraphs: [
          "Noda berat, kancing lepas, sobekan lama, dan warna yang sudah pudar dicatat dan disampaikan sebelum cucian masuk mesin. Catatan ini bukan untuk menolak tanggung jawab, melainkan membedakan kerusakan lama dari kerusakan yang terjadi di tempatmu. Tanpa catatan awal, semua kerusakan terlihat seperti kesalahan laundry.",
        ],
        bullets: [
          "Tanyakan noda yang ingin diperhatikan pelanggan dan jenis nodanya bila tahu (minyak, tinta, karat, getah). Perlakuan nodanya beda-beda di Bab 6.",
          "Sampaikan peluang hasil noda lama dengan jujur: diusahakan, tidak dijanjikan hilang sempurna.",
          "Permintaan khusus dicatat di nota: tanpa parfum, lipat atau gantung, deterjen khusus karena alergi, setrika lipatan tertentu.",
          "Foto kondisi pakaian bernilai atau bermasalah bila perlu, dengan izin pelanggan, sebagai bukti awal yang adil untuk dua pihak.",
        ],
      },
      {
        heading: "Nota dan aplikasi Laundry sebagai catatan resmi",
        bullets: [
          "Aktifkan aplikasi Laundry dan isi layanan serta harga final dari Bab 3 sebelum order pertama. Harga di aplikasi, papan, dan nota harus sama.",
          "Nota memuat nama, nomor WhatsApp, tanggal masuk, berat/jumlah, layanan, estimasi selesai, total, dan status bayar. Pelanggan memegang bukti yang sama dengan catatanmu.",
          "Uji alur penerimaan dengan cucian contoh sampai nota terbit dan statusnya bisa dilacak. Perbaiki yang macet sebelum pelanggan sungguhan datang.",
          "Order antar-jemput yang ditimbang di laundry dikonfirmasi berat dan totalnya lewat WhatsApp sebelum dicuci, supaya tidak ada kejutan harga saat antar.",
        ],
        note: "Dokumen kerja bab ini: SOP Terima, Timbang & Catat Pakaian dan Catatan Pakaian Tertukar, Hilang & Rusak. Materi menjelaskan alasannya; dokumennya yang dipakai petugas setiap hari.",
      },
    ],
    documents: ["sop-terima-timbang-laundry", "catatan-pakaian-bermasalah"],
    checklist: [
      "Buat alur terima: timbang, hitung potong, tag, lalu nota",
      "Siapkan format catatan noda, kerusakan, dan permintaan khusus",
      "Aktifkan aplikasi Laundry dan isi layanan serta harga awal",
      "Uji alur penerimaan dengan cucian contoh sampai nota terbit",
    ],
  },
  {
    title: "Alur Cuci, Kering & Setrika",
    subtitle: "Sortir, dosis deterjen, antrean mesin, dan cek kualitas",
    summary:
      "Kualitas laundry ditentukan urutan kerja yang tidak dilompati: sortir warna dan bahan, dosis deterjen sesuai beban, pengeringan tuntas, setrika, lalu cek akhir. Bab ini menyusun alur per batch cucian supaya hasil konsisten dan pakaian tidak tertukar antar pelanggan.",
    sections: [
      {
        heading: "Sortir: tahap yang menentukan hasil akhir",
        paragraphs: [
          "Sortir memisahkan pakaian sebelum air dan deterjen menyentuhnya. Putih, warna terang, dan warna gelap atau berisiko luntur dipisah; pakaian baru berwarna pekat dicuci terpisah; bahan halus dan berenda masuk kantong cuci khusus; handuk, seprai, dan pakaian sangat kotor dipisah dari pakaian harian ringan. Kesalahan sortir tidak bisa diperbaiki sesudah mesin berputar.",
        ],
        bullets: [
          "Uji luntur pakaian berwarna pekat yang meragukan di bagian tersembunyi sebelum dicampur.",
          "Pakaian bernoda minyak atau oli berat dipisah agar tidak mengotori cucian lain dan mesin.",
          "Ritsleting ditutup, kancing dibuka sesuai bahan, dan pakaian dibalik bila sablon atau bordirnya rawan.",
          "Label keranjang mengikuti pakaian ke tahap berikutnya. Sortir memisahkan kelompok cuci, bukan memisahkan pakaian dari identitas pemiliknya.",
        ],
      },
      {
        heading: "Dosis dan program cuci per beban",
        bullets: [
          "Deterjen dan pelembut ditakar per muatan dengan sendok atau gelas takar yang sama, mengikuti standar dosis yang kamu tulis dari uji hasil dan biaya Bab 4. Menuang kira-kira membuat hasil dan HPP sama-sama tidak stabil.",
          "Muatan mengikuti kapasitas efektif: pakaian harus bisa berputar bebas. Mesin yang diisi sesak menghemat satu siklus tetapi mengorbankan kebersihan semua pakaian di dalamnya.",
          "Program cuci dipilih per kelompok bahan; bahan halus memakai putaran lembut, pakaian sangat kotor memakai program yang lebih lama.",
          "Noda yang ditandai di meja terima diberi perlakuan awal sesuai jenisnya sebelum cuci utama, bukan sesudah noda 'matang' oleh pengering.",
          "Catat dosis dan program yang memberi hasil bagus untuk tiap kelompok. Standar tertulis membuat hasil tidak tergantung siapa operatornya.",
        ],
      },
      {
        heading: "Antrean mesin mengikuti janji selesai",
        paragraphs: [
          "Antrean disusun dari janji selesai pelanggan, bukan dari siapa yang paling keras meminta. Ekspres yang diterima sebelum jam batas masuk antrean terdepan; reguler dikerjakan urut tanggal janji. Papan antrean sederhana — nama, layanan, janji selesai, tahap sekarang — membuat semua petugas melihat pekerjaan yang sama.",
        ],
        bullets: [
          "Jangan menerima ekspres melebihi kapasitas hari itu. Menolak dengan sopan dan menawarkan janji besok lebih baik daripada menerima lalu telat.",
          "Pengeringan sampai kering merata. Pakaian lembap yang lanjut ke setrika dan packing akan bau apek dan harus diulang dari awal.",
          "Pakaian yang masih bernoda sesudah cuci diproses ulang sekali dan dicatat, bukan langsung disetrika supaya nodanya tersembunyi.",
          "Bila mesin berhenti atau air mati, urutan janji yang terdampak dihubungi lebih dulu lewat WhatsApp, sebelum mereka datang mengambil.",
        ],
      },
      {
        heading: "Setrika, parfum, dan cek kualitas",
        bullets: [
          "Suhu setrika disesuaikan bahan; bahan sintetis dan sablon tidak disetrika panas langsung. Setrika uap mempercepat pekerjaan, tetapi tetap butuh kehati-hatian pada bahan rapuh.",
          "Kemeja dan pakaian kerja dilipat atau digantung rapi sesuai permintaan yang tercatat di nota.",
          "Parfum disemprotkan merata secukupnya; pelanggan yang minta tanpa parfum dipatuhi dari catatan label, bukan diingat-ingat.",
          "Cek akhir sebelum packing: bersih, kering, tidak bau apek, jumlah potong cocok dengan catatan terima, dan tidak ada pakaian pelanggan lain terselip. Yang gagal cek kembali ke tahap yang benar, bukan diteruskan.",
        ],
        note: "Dokumen kerja bab ini: SOP Sortir Warna, Bahan & Noda dan SOP Cuci, Kering & Setrika. Dosis dan standar kelompok bahan yang kamu uji ditulis ke dokumen itu.",
      },
    ],
    documents: ["sop-sortir-laundry", "sop-cuci-kering-setrika"],
    checklist: [
      "Tulis standar sortir warna, bahan, dan tingkat kotor",
      "Tetapkan dosis deterjen dan pelembut per beban mesin",
      "Susun antrean mesin berdasarkan janji selesai pelanggan",
      "Buat cek kualitas sebelum cucian masuk tahap packing",
    ],
  },
  {
    title: "Packing, Rak & Serah Terima",
    subtitle: "Label nama, rak per tanggal selesai, dan cek jumlah potong",
    summary:
      "Cucian bersih yang salah rak sama buruknya dengan cucian kotor. Bab ini mengatur packing dan parfum, pelabelan nama dan tanggal, susunan rak supaya mudah ditemukan, serta cek jumlah potong dan pembayaran saat serah terima ke pelanggan.",
    sections: [
      {
        heading: "Packing yang rapi dan berlabel jelas",
        bullets: [
          "Pakaian dilipat seragam, disusun per jenis, dan dimasukkan plastik packing bersih. Packing yang rapi adalah bukti hasil kerja yang pertama dilihat pelanggan.",
          "Label luar berisi nama pelanggan, tanggal masuk, tanggal selesai, berat atau jumlah potong, dan status bayar. Label dibaca dari luar tanpa membuka plastik.",
          "Order satuan bernilai dikemas terpisah dengan label nama yang sama, supaya tidak tertukar dengan kiloan pelanggan yang sama.",
          "Jangan mempacking pakaian yang belum lolos cek kualitas Bab 6. Plastik menyembunyikan masalah hanya sampai pelanggan membuka di rumah.",
        ],
      },
      {
        heading: "Rak siap ambil: satu sistem untuk semua petugas",
        paragraphs: [
          "Pilih satu sistem rak dan patuhi bersama: per tanggal selesai atau abjad nama. Sistem yang berganti-ganti menurut petugas membuat pakaian 'hilang' padahal hanya salah rak. Rak dipisahkan antara siap ambil, belum selesai, dan pakaian bermasalah, supaya status terlihat dari tempatnya.",
        ],
        bullets: [
          "Pakaian selesai yang belum diambil melewati batas hari yang kamu tetapkan diingatkan kembali lewat WhatsApp dengan sopan.",
          "Rak yang penuh pakaian lama adalah modal dan ruang yang terkunci. Batas simpan dari Bab 3 dijalankan konsisten, bukan hanya saat rak penuh.",
          "Setiap perpindahan dari rak dicatat: tanggal diambil, nama pengambil, dan pelunasan. Catatan ini penutup order di aplikasi Laundry.",
          "Hitung pakaian siap ambil secara berkala dan cocokkan dengan catatan. Selisih kecil yang ditemukan cepat lebih mudah ditelusuri.",
        ],
      },
      {
        heading: "Serah terima di depan pelanggan",
        bullets: [
          "Cocokkan nota atau label dengan nama pengambil sebelum menyerahkan. Pengambil yang bukan pemilik ditanyakan hubungannya dan dicatat namanya.",
          "Sebutkan jumlah kantong dan total yang harus dibayar bila belum lunas. Sediakan pembayaran tunai dan QRIS supaya tidak ada alasan menunda pelunasan.",
          "Bila pelanggan memeriksa dan menemukan masalah di tempat, dengarkan dulu, catat di Catatan Pakaian Bermasalah, dan sampaikan langkah penelusurannya hari itu juga.",
          "Ucapkan terima kasih dan ingatkan layanan berikutnya dengan ringan. Momen serah terima yang rapi adalah iklan paling murah untuk order minggu depan.",
        ],
      },
      {
        heading: "Komplain di tempat: tenang, tercatat, ada tindak lanjut",
        paragraphs: [
          "Komplain yang ditangani tenang dan tercatat sering berakhir dengan pelanggan tetap kembali. Yang membuat pelanggan pergi adalah dibantah di depan orang lain atau dijanjikan tanpa kabar. Pisahkan tiga jenis masalah karena tindak lanjutnya beda: hasil belum bersih (cuci ulang sesuai garansi), pakaian tertukar atau hilang (telusuri rak, keranjang sortir, mesin, dan order tanggal yang sama), dan kerusakan (cocokkan dengan catatan kondisi awal Bab 5).",
        ],
        bullets: [
          "Tulis masalahnya di dokumen komplain saat itu juga: pakaian apa, masalahnya apa, dan janji tindak lanjutnya kapan.",
          "Sampaikan penyelesaian tertulis, termasuk ganti rugi bila berlaku menurut aturan Bab 3, supaya jelas untuk pelanggan dan catatanmu.",
          "Titik bocor prosesnya ditulis: terima, sortir, cuci, setrika, packing, rak, atau antar. Perbaikan SOP di titik itu berlaku mulai order berikutnya.",
          "Hubungi kembali pelanggan yang masalahnya selesai. Kepercayaan pelanggan rutin lebih mahal dari satu order.",
        ],
      },
    ],
    documents: ["sop-packing-rak-siap-ambil", "catatan-pakaian-bermasalah"],
    checklist: [
      "Buat format label packing: nama, tanggal masuk, tanggal selesai",
      "Susun rak berdasarkan tanggal selesai dan status bayar",
      "Tulis langkah serah terima dan penanganan komplain di tempat",
      "Tetapkan batas simpan pakaian selesai dan pengingat WhatsApp-nya",
    ],
  },
  {
    title: "Antar-Jemput & Pelanggan Berulang",
    subtitle: "Rute jemput, jadwal WhatsApp, dan langganan kos",
    summary:
      "Antar-jemput memperluas radius tanpa membuka cabang, asal rutenya terjadwal dan tidak memakan jam produksi. Bab ini mengatur jadwal jemput per area, format order WhatsApp, penawaran langganan untuk kos dan keluarga, serta cara menjaga pelanggan tetap kembali tiap minggu.",
    sections: [
      {
        heading: "Rute terjadwal, bukan jemput setiap ada chat",
        paragraphs: [
          "Antar-jemput yang berangkat setiap ada pesan akan menghabiskan bensin dan mengosongkan meja terima di jam ramai. Susun rute per area dan jam tetap, misalnya area kos pagi dan sore, area perumahan sore. Pelanggan yang tahu jadwal jemput akan menyiapkan kantongnya; kamu yang tahu rute bisa menggabungkan beberapa titik dalam satu perjalanan.",
        ],
        bullets: [
          "Tetapkan radius layanan dan syarat gratis antar dari Bab 3. Di luar radius, tawarkan tarif per zona atau titik temu, bukan gratis tanpa batas.",
          "Jam antar-jemput tidak boleh mengosongkan meja penerimaan. Atur siapa yang tetap di toko saat petugas antar berangkat.",
          "Kantong diberi label nama sebelum masuk kendaraan. Cucian kotor dan pakaian bersih diantar dalam wadah terpisah.",
          "Catat kilo jemput dan antar per rute. Rute yang selalu sepi digabung atau dijadwal ulang, bukan dipertahankan karena kebiasaan.",
        ],
      },
      {
        heading: "Format order WhatsApp yang mengurangi tanya-jawab",
        bullets: [
          "Minta format tetap: nama, alamat dan patokan, perkiraan kilo, layanan (reguler/ekspres), dan permintaan khusus. Format yang sama membuat admin cepat dan catatan rapi.",
          "Konfirmasi jam jemput dan perkiraan harga sebelum berangkat; berat dan total final dikonfirmasi sesudah ditimbang di laundry, sebelum dicuci.",
          "Kabar selesai dikirim dengan total dan pilihan ambil sendiri atau diantar. Pesan contohnya ada di Script WhatsApp bab ini; sesuaikan nama usaha dan jam operasionalmu.",
          "Simpan data pelanggan rutin di Formulir Pelanggan & Member: preferensi parfum, lipat atau gantung, alergi, dan patokan alamat. Pelanggan merasa dikenal tanpa petugas menghafal.",
          "Balas chat di jam operasional yang kamu janjikan. Di luar jam itu, pesan otomatis atau balasan pagi berikutnya lebih jujur daripada janji dibalas cepat yang tidak dijaga.",
        ],
      },
      {
        heading: "Langganan kos dan keluarga: kuota yang jelas",
        paragraphs: [
          "Paket langganan menukar diskon dengan kepastian volume. Contoh pola: kuota kilo tertentu dengan harga per kilo lebih rendah dari reguler, masa berlaku jelas, dan sisa kuota dicatat setiap order. Diskonnya dihitung dari sisa per kilo Bab 4; member yang harganya di bawah HPP hanya mempercepat kerugian dengan volume besar.",
        ],
        bullets: [
          "Tulis apakah kuota berlaku untuk ekspres dan satuan atau hanya reguler, dan apa yang terjadi saat kuota kedaluwarsa.",
          "Ingatkan sisa kuota dan masa berlaku sebelum habis, lewat WhatsApp yang sopan, bukan saat pelanggan sudah menitipkan cucian.",
          "Tawarkan langganan ke pelanggan yang sudah rutin dulu, misalnya 10 pelanggan pertama yang puas. Mereka bukti dan sumber cerita ke tetangga kos.",
          "Untuk kos atau penginapan kecil, tawarkan jadwal jemput tetap mingguan. Volume yang terjadwal lebih mudah direncanakan kapasitasnya daripada order acak.",
        ],
      },
      {
        heading: "Menjaga pelanggan kembali tanpa perang harga",
        bullets: [
          "Ketepatan waktu adalah promosi utama laundry. Catat persentase selesai tepat waktu tiap minggu (Bab 11) dan perbaiki penyebab telatnya.",
          "Sapa pelanggan rutin yang lama tidak order dengan pesan ringan dan tawarkan jadwal jemput. Jangan langsung memberi diskon besar untuk pelanggan yang mungkin hanya sedang pulang kampung.",
          "Minta ulasan dari pelanggan yang puas dan balas ulasan dengan sopan, termasuk yang kurang baik, dengan tindak lanjut nyata.",
          "Promo musiman (awal semester kos, menjelang lebaran) direncanakan kapasitasnya dulu. Promo yang membuat antrean meledak dan janji telat merusak nama lebih besar dari tambahan ordernya.",
        ],
        note: "Dokumen kerja bab ini: SOP Antar-Jemput Cucian dan Script WhatsApp Order, Selesai & Komplain Laundry.",
      },
    ],
    documents: ["sop-antar-jemput-laundry", "script-wa-laundry"],
    checklist: [
      "Buat jadwal dan rute antar-jemput per area",
      "Siapkan format order WhatsApp: nama, alamat, estimasi kilo",
      "Tawarkan paket langganan ke 10 pelanggan pertama",
      "Catat pelanggan rutin dan jadwal order ulangnya di formulir member",
    ],
  },
  {
    title: "Manajemen SDM: Karyawan, Shift & Standar Kerja",
    subtitle: "Pembagian tugas, target kilo per shift, upah, pelatihan, dan serah terima",
    summary:
      "Begitu order melewati kemampuan satu orang, laundry butuh pembagian tugas yang jelas antara penerimaan, produksi, setrika-packing, dan antar-jemput. Bab ini menyusun kebutuhan karyawan per volume kilo, standar kerja tiap posisi, jadwal shift dan upah/bonus per kilo, pelatihan karyawan baru dari SOP alur pakaian, penilaian dari ketepatan waktu dan komplain, pengendalian kas serta nota, sampai serah terima cucian dan kas bila karyawan berhenti. Alat kerjanya tiga dokumen SDM yang dirujuk bab ini: Uraian Tugas & Pembagian Peran, Jadwal Kerja, Upah & Bonus, dan Checklist Pelatihan, Penilaian & Serah Terima Laundry Kiloan.",
    sections: [
      {
        heading: "Pembagian peran dan kebutuhan karyawan per volume",
        paragraphs: [
          "Laundry adalah bisnis orang: pakaian pelanggan berpindah tangan berkali-kali, dan setiap perpindahan adalah titik tertukar. Pembagian perannya ditulis memakai dokumen Uraian Tugas & Pembagian Peran Laundry Kiloan:",
        ],
        bullets: [
          "Pemilik/kasir utama memegang kas dan nota, harga dan garansi, rekap harian, dan komplain besar.",
          "Petugas penerimaan menimbang di depan pelanggan, memberi tag tiap pakaian, dan mencatat noda/kerusakan sebelum cucian masuk produksi.",
          "Operator cuci–kering mengerjakan sortir, dosis deterjen, dan antrean mesin mengikuti janji selesai; operator setrika & packing menyelesaikan, melabeli, dan menyusun rak siap ambil.",
          "Petugas antar-jemput menjalankan rute terjadwal tanpa mengosongkan meja penerimaan di jam ramai.",
          "Tambah karyawan berdasarkan kilo per hari yang konsisten melewati kapasitas shift, bukan berdasarkan satu hari ramai.",
        ],
      },
      {
        heading: "Shift, upah, pelatihan, penilaian & serah terima",
        bullets: [
          "Jadwal shift dan dasar upah ditulis di dokumen Jadwal Kerja, Upah & Bonus Laundry Kiloan: bulanan, harian, atau per kilo selesai tepat waktu dan lolos cek kualitas untuk operator produksi, plus tunjangan antar-jemput per rute.",
          "Bonus dari ukuran yang bisa dicek: kilo selesai per shift mencapai target, cucian tepat waktu, tidak ada pakaian tertukar/hilang, dan rekap kas–nota cocok.",
          "Karyawan baru dilatih memakai Checklist Pelatihan, Penilaian & Serah Terima Laundry Kiloan mengikuti SOP terima-timbang, sortir, cuci-kering-setrika, packing-rak, dan antar-jemput — bukan hanya mengikuti kebiasaan karyawan lama.",
          "Penilaian per shift: kilo masuk/selesai, persentase tepat waktu, komplain, pakaian bermasalah, dan selisih kas–nota. Dibicarakan langsung dengan target perbaikan yang jelas.",
          "Bila karyawan berhenti, serah terima tertulis: cucian belum selesai dan siap ambil per nama-tanggal, piutang pelanggan, kas dan nota berjalan, kunci toko, dan akses aplikasi Laundry diganti kata sandinya.",
        ],
        note: "Dokumen yang dipakai di bab ini: Uraian Tugas & Pembagian Peran Laundry Kiloan, Jadwal Kerja, Upah & Bonus Laundry Kiloan, dan Checklist Pelatihan, Penilaian & Serah Terima Laundry Kiloan.",
      },
      {
        heading: "Upah harus nyambung ke hitungan per kilo",
        paragraphs: [
          "Upah bukan pos yang berdiri sendiri. Contoh blueprint ini memasukkan alokasi tenaga produksi Rp1.500/kg ke dalam HPP Bab 4. Artinya, pada 65 kg/hari selama 30 hari, anggaran tenaga produksinya sekitar Rp2,9 juta/bulan. Kalau upah nyata timmu jauh di atas anggaran itu pada volume yang sama, pilihannya menaikkan volume, menaikkan harga, atau menerima margin lebih tipis — bukan membiarkan hitungan contoh terlihat bagus padahal kasnya bocor.",
        ],
        bullets: [
          "Pilih satu cara mencatat gaji: alokasi per kilo selesai, atau gaji tetap bulanan di biaya tetap. Tulis pilihannya di worksheet dan dokumen upah supaya tidak dobel hitung.",
          "Upah per kilo hanya untuk kilo yang selesai tepat waktu dan lolos cek kualitas, supaya kecepatan tidak mengorbankan hasil dan pakaian tidak asal selesai.",
          "Pakaian hilang pada shift siapa harus bisa ditelusuri dari catatan tahap dan shift, bukan untuk menghukum membabi buta, melainkan memperbaiki titik bocornya dan membagi tanggung jawab secara adil sesuai aturan tertulis.",
          "Tanggal pembayaran upah ditulis dan dijaga. Upah yang terlambat tanpa kabar membuat standar kerja apa pun sulit ditegakkan.",
        ],
      },
      {
        heading: "Kas, nota, dan kendali pemilik",
        bullets: [
          "Rekap harian sederhana: kilo masuk, kilo selesai, omzet tunai dan non-tunai, piutang baru, dan selisih kas–nota. Pemilik mengeceknya setiap hari, bukan menunggu akhir bulan.",
          "Harga, diskon member, dan ganti rugi di atas batas tertentu hanya diputuskan pemilik atau kasir utama. Petugas tidak mengubah harga diam-diam untuk kenalan.",
          "Akses aplikasi Laundry per petugas dibedakan bila memungkinkan; kata sandi diganti saat petugas berhenti atau berganti peran.",
          "Kehadiran per shift dicatat bersama kilo masuk dan selesai shift itu. Data ini bahan penilaian dan keputusan tambah karyawan yang adil.",
        ],
      },
    ],
    documents: ["uraian-tugas-laundry", "jadwal-upah-laundry", "pelatihan-penilaian-serah-terima-laundry"],
    checklist: [
      "Petakan tugas per posisi dan target kilo per shift",
      "Tulis standar kerja penerimaan, produksi, dan antar-jemput",
      "Buat rekap kas dan nota harian yang dicek pemilik",
      "Susun jadwal shift, upah/bonus & pelatihan karyawan memakai dokumen SDM bab ini",
    ],
  },
  {
    title: "Perawatan Mesin & Pengendalian Biaya",
    subtitle: "Filter, servis berkala, dan utilitas per kilo yang terpantau",
    summary:
      "Mesin yang berhenti di hari ramai menghapus keuntungan seminggu. Bab ini menyusun perawatan berkala mesin cuci, pengering, dan setrika uap, pemantauan biaya air dan listrik per kilo, serta dana cadangan perbaikan supaya kerusakan tidak dibayar dari modal bahan.",
    sections: [
      {
        heading: "Perawatan harian dan berkala yang terjadwal",
        bullets: [
          "Harian: bersihkan filter serat pengering dan karet pintu mesin cuci, cek tandon dan aliran air, lap meja sortir dan setrika, kosongkan keranjang pakaian bermasalah.",
          "Mingguan: bersihkan dispenser deterjen, cek selang dan sambungan air dari rembes, cek kabel setrika dan kondisi selang gas.",
          "Bulanan: servis ringan mesin cuci dan pengering, bersihkan filter air, cek boiler setrika uap mengikuti petunjuk alatnya. Boiler bertekanan tidak diutak-atik di luar petunjuk dan kemampuan teknisi.",
          "Setiap kerusakan dicatat: tanggal, alat, gejala, tindakan, biaya, dan teknisi yang menangani. Catatan ini menunjukkan mesin mana yang mulai tidak ekonomis dipertahankan.",
          "Nomor teknisi langganan dan suku cadang kritis ditempel di area mesin, supaya petugas shift mana pun tahu harus menghubungi siapa.",
        ],
      },
      {
        heading: "Pantau utilitas per kilo, bukan hanya tagihan total",
        paragraphs: [
          "Tagihan listrik yang naik belum tentu boros; bisa jadi kilo cucianmu memang naik. Yang dipantau adalah biaya per kilo: total listrik, air, dan gas sebulan dibagi total kilo selesai bulan itu. Contoh blueprint ini menganggarkan gas Rp700 + listrik/air Rp600 = Rp1.300/kg. Angka nyatamu boleh beda, tetapi harus diketahui dan dibandingkan bulan ke bulan.",
        ],
        bullets: [
          "Catat kilo selesai harian dan bacaan meteran/token secara berkala. Tanpa kilo harian, biaya per kilo tidak bisa dihitung.",
          "Muatan setengah kosong adalah pemborosan utilitas paling umum. Gabungkan antrean sekelompok bahan yang aman dicampur sesuai sortir, tanpa melanggar identitas pelanggan.",
          "Dosis deterjen berlebih menaikkan biaya bahan dan kebutuhan bilas. Standar dosis Bab 6 adalah pengendalian biaya sekaligus kualitas.",
          "Kebocoran air, selang gas, dan keran yang menetes diperbaiki segera. Bocor kecil yang dibiarkan sebulan bisa melebihi biaya servisnya.",
        ],
      },
      {
        heading: "Dana cadangan perbaikan dan rencana mesin berhenti",
        bullets: [
          "Sisihkan cadangan perawatan dari biaya tetap contoh Rp800 ribu/bulan di Bab 4, atau angka versimu sendiri, ke pos yang tidak dipakai belanja bahan.",
          "Tulis rencana saat mesin utama berhenti: laundry mitra titipan terdekat, urutan janji pelanggan yang dihubungi, dan layanan yang sementara ditutup (misalnya ekspres) supaya janji yang tersisa tetap ditepati.",
          "Keputusan ganti mesin dibandingkan dari catatan kerusakan: biaya perbaikan berulang + order hilang saat berhenti, melawan harga mesin pengganti dan cicilannya.",
          "Jangan menunda servis karena order sedang ramai terus. Jadwalkan di jam paling sepi dan kabari pelanggan ekspres hari itu.",
        ],
      },
      {
        heading: "Stok bahan: tidak kehabisan, tidak menumpuk",
        bullets: [
          "Tetapkan stok minimum deterjen, pelembut, parfum, plastik, dan label berdasarkan pemakaian per minggu. Pesan ulang saat menyentuh stok minimum, bukan saat jerigen kosong.",
          "Beli jerigen besar biasanya lebih hemat per liter daripada kemasan kecil, asal dosis dan penyimpanannya benar dan tidak kedaluwarsa menumpuk.",
          "Bandingkan harga bahan dari dua pemasok secara berkala, termasuk ongkos kirimnya. Pemasok cadangan ditulis supaya tidak panik saat pemasok utama kosong.",
          "Bahan kimia disimpan berlabel, jauh dari pakaian bersih dan jangkauan anak, dengan takaran yang jelas. Tumpahan dibersihkan segera agar lantai tidak licin.",
        ],
        note: "Dokumen kerja bab ini: Checklist Perawatan Mesin & Utilitas Laundry. Jadwal dan catatan kerusakan ditulis di dokumen itu, bukan di ingatan.",
      },
    ],
    documents: ["perawatan-mesin-utilitas-laundry"],
    checklist: [
      "Buat jadwal bersihkan filter dan servis berkala tiap mesin",
      "Catat biaya air dan listrik per kilo tiap bulan",
      "Siapkan dana cadangan perbaikan mesin",
      "Tetapkan stok minimum bahan dan pemasok cadangan",
    ],
  },
  {
    title: "Target 90 Hari & Ekspansi Kapasitas",
    subtitle: "BEP kilo per hari, KPI layanan, dan kapan tambah mesin",
    summary:
      "Tiga bulan pertama membuktikan apakah volume kilo dan ketepatan waktu cukup menutup sewa dan utilitas. Bab penutup ini menyusun target bertahap, KPI mingguan seperti kilo per hari dan komplain, serta patokan data untuk menambah mesin, karyawan, atau jam operasional.",
    sections: [
      {
        heading: "Target bertahap 30/60/90 hari yang bisa dicek",
        paragraphs: [
          "Target ditulis sebagai kilo per hari dan mutu layanan, bukan hanya omzet. Contoh ramp-up blueprint ini: 30 hari pertama sekitar 40 kg/hari (di sekitar BEP biaya tetap saja), hari ke-60 sekitar 55 kg/hari, hari ke-90 sekitar 65 kg/hari. Di antara BEP biaya tetap saja 39 dan BEP + penghasilan pemilik contoh 73 kg/hari, kamu tahu persis posisi usahamu: biaya tetap tertutup, penghasilan pemilik sedang dikejar.",
        ],
        bullets: [
          "Target bulan pertama juga berisi mutu: selesai tepat waktu, tidak ada pakaian hilang, dan rekap kas–nota cocok setiap hari.",
          "Kalau kilo tercapai tetapi komplain naik, itu bukan pertumbuhan yang sehat. Perbaiki alur sebelum mengejar volume berikutnya.",
          "Kalau kilo jauh di bawah target, periksa sebabnya satu per satu: lokasi dan radius, harga dibanding pesaing, jam buka, antar-jemput, atau hasil cucian. Jangan langsung menurunkan harga di bawah HPP.",
          "Tulis tanggal evaluasi 90 hari sejak buka. Keputusan lanjut, perbaiki, atau berhenti diambil dari data tiga bulan, bukan perasaan minggu terakhir.",
        ],
      },
      {
        heading: "KPI mingguan yang cukup lima angka",
        bullets: [
          "Kilo masuk dan kilo selesai per hari, dibandingkan dengan BEP dua label Bab 4.",
          "Persentase selesai tepat waktu dan jumlah komplain per minggu, dipisah menurut jenis masalahnya.",
          "Pelanggan rutin aktif: berapa pelanggan order lagi minggu ini, dan berapa member yang kuotanya berjalan.",
          "Biaya per kilo bulan berjalan: bahan, kemasan, gas, listrik, air, dan tenaga, dibandingkan dengan HPP contoh atau HPP versimu.",
          "Selisih kas–nota dan piutang pelanggan yang belum tertagih. Omzet besar dengan piutang macet bukan uang yang bisa dipakai belanja bahan.",
        ],
        note: "KPI adalah angka penunjuk arah yang dicek berkala. Lima angka yang benar-benar dibaca tiap minggu lebih berguna daripada dua puluh angka yang tidak pernah dibuka.",
      },
      {
        heading: "Patokan menambah mesin, karyawan, atau jam buka",
        bullets: [
          "Tambah karyawan bila kilo konsisten melewati kapasitas shift dan ketepatan waktu mulai turun, dengan anggaran upah yang masih masuk hitungan per kilo Bab 9.",
          "Tambah mesin bila antrean cuci-kering adalah leher botol yang terbukti dari catatan waktu siklus, bukan karena setrika yang lambat atau sortir yang berantakan.",
          "Perpanjang jam buka bila ada permintaan nyata di jam itu (chat masuk, pelanggan datang) dan shift tambahannya menutup biaya tenaganya.",
          "Buka titik atau cabang baru hanya sesudah titik pertama melewati BEP + penghasilan pemilik secara konsisten dan alurnya bisa dijalankan petugas tanpa pemilik selalu hadir.",
          "Setiap ekspansi dihitung ulang HPP dan BEP-nya. Kapasitas yang lebih besar dengan volume yang sama hanya menaikkan biaya tetap.",
        ],
      },
      {
        heading: "Keputusan akhir: lanjut, perbaiki, atau berhenti dengan rapi",
        paragraphs: [
          "Blueprint ini tidak menjanjikan hasil. Ia memberimu urutan kerja dan hitungan untuk memutuskan dengan data usahamu sendiri. Lanjut bila volume dan mutu bergerak menuju BEP + penghasilan pemilik versimu. Perbaiki bila masalahnya spesifik dan bisa ditunjuk: harga, rute antar, dosis, antrean, atau satu tahap alur yang bocor. Berhenti atau pindah lokasi dipertimbangkan bila sesudah perbaikan yang wajar volume tetap jauh di bawah BEP biaya tetap saja dan cadangan operasional habis.",
        ],
        bullets: [
          "Selesaikan kewajiban ke pelanggan dan karyawan secara rapi apa pun keputusannya: cucian dikembalikan, piutang dan upah dicatat dan dibayar sesuai kesepakatan.",
          "Simpan catatan 90 hari: kilo, biaya per kilo, komplain, dan keputusan yang diambil. Catatan itu modal pengetahuan untuk usaha berikutnya.",
          "Bandingkan hasil nyatamu dengan contoh blueprint tanpa menyalahkan diri berlebihan. Contoh adalah alat hitung, bukan vonis.",
        ],
      },
    ],
    documents: ["catatan-pakaian-bermasalah"],
    checklist: [
      "Tulis target kilo per hari 30/60/90 hari",
      "Review KPI: kilo masuk, tepat waktu, komplain, dan biaya per kilo",
      "Tentukan patokan data sebelum menambah mesin atau karyawan",
      "Tulis tanggal evaluasi 90 hari dan keputusan lanjut/perbaiki/berhenti",
    ],
  },
];
