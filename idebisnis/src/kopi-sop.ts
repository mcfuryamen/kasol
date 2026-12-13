/* DRAF Penebalan 11 Dokumen SOP Kopi Gerobakan — siap builder.
   Belum terpasang; tidak ada publikasi/push/deploy dari file ini.
   Id/kategori/judul 8 dokumen inti + 3 dokumen SDM persis existing
   blueprint-templates.ts (SDM: uraian-tugas-kopi-gerobak,
   jadwal-upah-kopi-gerobak,
   pelatihan-penilaian-serah-terima-kopi-gerobak) supaya rujukan
   documents per bab tidak berubah. Penebalan mengikuti standar
   audit: dokumen berisiko 320-420 kata/3-4 section (pemicu, alat,
   urutan, standar lolos/gagal, pengecualian, catatan), layanan/
   script 260-340, formulir/rekap 220-300, SDM 300-380 dengan
   kaitan upah ke worksheet. Placeholder hanya 4 existing:
   {{nama_usaha}}, {{wa}}, {{alamat}}, {{jam_operasional}};
   standar angka usaha ditulis ____ terstruktur dan dirujuk ke
   field worksheet bab terkait. Builder: ganti set dokumen
   "kopi-gerobak" dengan array ini (SDM tidak lagi dari generator
   hrDocuments untuk slug ini, atau pindahkan isinya ke konteks
   generator) dan pastikan urutan dokumen tidak menggeser label
   "Dokumen N" contoh gratis tanpa keputusan pemilik. */

import type { TemplateDocument } from "./blueprint-templates";

export const KOPI_SOP_DOCUMENTS: TemplateDocument[] = [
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
