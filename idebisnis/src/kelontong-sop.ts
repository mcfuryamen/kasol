/* DRAF penebalan 11 dokumen Template SOP Toko Kelontong Modern
   (8 inti + 3 SDM) — siap builder, BELUM terpasang.
   Id, category, title inti persis blueprint-templates.ts existing;
   id SDM persis rujukan bab 8 (uraian-tugas-kelontong,
   jadwal-upah-kelontong, pelatihan-penilaian-serah-terima-kelontong).
   Placeholder hanya 4 existing: {{nama_usaha}}, {{wa}}, {{alamat}},
   {{jam_operasional}}. Standar toko sendiri ditulis ____ untuk
   diisi/diedit pemilik paket +Template.
   Rujukan bab ditulis naratif di purpose/useWhen; standar angka
   menunjuk worksheet bab terkait supaya materi → worksheet → SOP
   satu sistem. Target audit: SOP berisiko 320–420 kata, layanan/
   script 260–340, formulir/kartu/rekap 220–300, SDM 300–380. */

import type { TemplateDocument } from "./blueprint-templates";

export const KELONTONG_SOP_DOCUMENTS: TemplateDocument[] = [
  {
    id: "sop-buka-tutup-toko",
    category: "SOP toko",
    title: "SOP Buka & Tutup Toko Kelontong",
    purpose:
      "Toko {{nama_usaha}} dibuka dan ditutup dengan urutan yang sama setiap hari: kas awal jelas, rak siap, barang kedaluwarsa dekat terlihat, dan selisih ketahuan di hari yang sama. Dokumen ini alat kerja Bab Layanan Antar & Pelanggan Tetangga dan Bab Kasir, Piutang & Kebocoran.",
    useWhen:
      "Checklist pagi sebelum pelanggan pertama dan malam sesudah tutup, oleh petugas shift yang bertugas. Jam buka mengikuti worksheet Bab 1 dan Bab 7.",
    sections: [
      {
        heading: "Saat buka",
        items: [
          "Hitung uang modal kembalian di laci: Rp____________, catat sebagai kas awal di Rekap Kas & Selisih Harian Toko. Selisih dari kas akhir semalam dilaporkan ke pemilik sebelum toko buka, bukan ditutup diam-diam.",
          "Nyalakan lampu dan kulkas minuman; cek kulkas dingin normal dan minuman dingin yang harus segera dijual. Kulkas tidak dingin dilaporkan hari itu juga karena minuman dan susu cepat rusak.",
          "Rapikan rak depan: beras, minyak, gula, telur, mie, kopi sachet, gas, dan galon terisi dan berlabel harga. Barang andalan yang kosong dicatat untuk daftar kulakan hari ini.",
          "Cek barang kedaluwarsa dekat di rak roti, susu, dan makanan ringan; pindahkan yang paling dekat kedaluwarsa ke depan (FIFO). Yang sudah lewat tanggal ditarik ke tempat khusus, tidak dijual.",
          "Siapkan kantong belanja, timbangan, uang kembalian pecahan kecil, dan QRIS {{nama_usaha}} di meja kasir. Pastikan aplikasi Retail bisa dibuka dengan akun petugas shift ini.",
        ],
      },
      {
        heading: "Selama toko buka",
        items: [
          "Semua penjualan dicatat di kasir, termasuk piutang dan antar. Barang keluar tanpa catatan membuat stok dan kas tidak bisa ditelusuri.",
          "Piutang hanya untuk pelanggan dikenal, di bawah batas per pelanggan dan batas total piutang worksheet Bab 6, dengan jatuh tempo tertulis di Buku Piutang Pelanggan Toko.",
          "Antar sekitar hanya pada jam dan radius worksheet Bab 7; kasir tidak ditinggal kosong di jam ramai.",
          "Barang rusak, bocor, atau kedaluwarsa yang ditemukan pembeli/petugas dipisahkan dan dicatat di Formulir Retur Supplier, bukan dikembalikan ke rak.",
        ],
      },
      {
        heading: "Saat tutup",
        items: [
          "Hitung kas tunai dan cocokkan dengan catatan penjualan tunai, QRIS/transfer, piutang baru, dan pembayaran piutang hari ini di Rekap Kas & Selisih Harian Toko; selisih dicatat apa adanya dan ditelusuri dari transaksi besar, kembalian, dan piutang yang lupa dicatat.",
          "Catat barang andalan yang habis untuk kulakan besok, piutang baru hari ini, dan barang kedaluwarsa yang ditarik hari ini.",
          "Kunci etalase barang bernilai dan laci kas, matikan peralatan yang tidak perlu, pastikan kulkas minuman tetap menyala, dan periksa pintu serta tabung gas tersimpan aman.",
          "Tulis jam buka besok bila ada perubahan dari jam {{jam_operasional}}, tempel di pintu dan status WA {{wa}} sebelum pulang.",
          "Serah terima ke shift berikutnya/pemilik: kas akhir, piutang baru, barang kosong, dan kejadian hari ini disebutkan tertulis, bukan hanya lisan.",
        ],
      },
    ],
  },
  {
    id: "sop-terima-barang-supplier",
    category: "SOP penerimaan",
    title: "SOP Terima Barang dari Supplier",
    purpose:
      "Barang yang masuk {{nama_usaha}} cocok jumlah, harga, dan tanggal kedaluwarsanya dengan nota sebelum dibayar dan masuk rak. Dokumen ini alat kerja Bab Supplier, Tempo & Kulakan dan Bab Penerimaan & Stok Minimum.",
    useWhen:
      "Dipakai setiap kiriman supplier atau belanja grosir datang, oleh petugas yang ditunjuk di worksheet Bab 5.",
    sections: [
      {
        heading: "Cek saat barang datang",
        items: [
          "Cocokkan nota dengan barang fisik satu per satu: nama barang, varian/ukuran, jumlah, dan harga satuan. Barang yang tidak ada di nota atau nota yang barangnya tidak ada ditanyakan sebelum tanda tangan terima.",
          "Periksa kemasan rusak, bocor, penyok berat, dan tanggal kedaluwarsa tiap kelompok barang. Barang bermasalah dipisahkan di area khusus dan dicatat; jangan diterima diam-diam lalu baru komplain sesudah supplier pulang.",
          "Tolak atau kurangi barang kedaluwarsa dekat dalam jumlah besar kecuali pemilik menyetujui tertulis dan aturan retur supplier worksheet Bab 4 jelas.",
          "Timbang ulang barang curah (beras, gula) dan hitung telur per krat sesuai satuan belinya. Selisih timbangan dicatat di nota penerimaan.",
          "Catat harga beli terbaru per barang dan bandingkan dengan harga beli sebelumnya. Bila berubah, harga rak dan label ditinjau hari itu juga mengikuti margin kategori worksheet Bab 3.",
        ],
      },
      {
        heading: "Masuk stok dan rak",
        items: [
          "Barang baru masuk gudang/rak belakang; stok lama tetap di depan untuk dijual lebih dulu (FIFO). Jangan menimbun stok lama dengan stok baru.",
          "Perbarui stok dan harga beli di aplikasi Retail serta Kartu Stok & Stok Opname Barang Cepat Laku untuk barang andalan pada hari yang sama.",
          "Barang titipan dan barang promo supplier dicatat masuk stok seperti barang kulakan biasa, dengan aturan bagi hasil dan retur tertulis.",
        ],
      },
      {
        heading: "Catatan penerimaan dan pembayaran",
        items: [
          "Tanggal: ____________  Supplier: __________________  No. nota: ____________  Petugas terima: __________________",
          "Barang | Jumlah nota | Jumlah fisik | Harga beli | Kedaluwarsa terdekat | Keterangan.",
          "Total nota: Rp____________  Dibayar: tunai / transfer / tempo sampai ____________. Utang supplier sesudah nota ini: Rp____________ (batas aman worksheet Bab 4: Rp____________).",
          "Barang ditolak/retur saat terima: ________________________________________________  Alasan: __________________",
          "Foto nota dan barang bermasalah disimpan; nota asli masuk map supplier untuk retur dan cek harga berikutnya.",
        ],
      },
    ],
  },
  {
    id: "standar-display-label-harga",
    category: "Standar rak",
    title: "Standar Display, Label Harga & FIFO Rak",
    purpose:
      "Rak {{nama_usaha}} rapi dan harga terbaca membuat pelanggan cepat menemukan barang dan petugas tidak salah menyebut harga, sekaligus stok lama terjual sebelum kedaluwarsa. Dokumen ini alat kerja Bab Susunan Barang & Rak dan Bab Penerimaan & Stok Minimum.",
    useWhen:
      "Dipakai saat menata ulang rak, setiap barang baru masuk, dan pada jadwal cek kedaluwarsa worksheet Bab 5.",
    sections: [
      {
        heading: "Aturan display",
        items: [
          "Kelompokkan per kebutuhan: sembako pokok, dapur cepat, minuman, jajanan, mandi/cuci, dan kebutuhan bayi bila ada. Barang sejenis berdekatan supaya pembeli menemukan tanpa bertanya.",
          "Barang cepat laku di area mudah jangkau dan terlihat dari pintu; barang berat (beras, minyak jeriken, galon) di bawah/dekat pintu; kulkas minuman dekat kasir.",
          "Wajah kemasan menghadap depan dan rak barang andalan tidak dibiarkan kosong tanpa catatan. Kemasan rusak tidak dipajang sebagai barang utama.",
          "Sisakan jalan gerak dan ruang barang masuk. Rak yang sesak membuat stok lama tertimbun dan kedaluwarsa tidak ketahuan.",
        ],
      },
      {
        heading: "Label harga",
        items: [
          "Setiap barang punya label harga yang sama persis dengan harga di aplikasi Retail dan harga yang disebut petugas. Label lama dicabut hari itu juga saat harga berubah karena harga kulakan berubah.",
          "Label ditulis besar dan terbaca dari jarak pembeli berdiri: nama barang, ukuran, harga. Harga per satuan kecil (per pcs/sachet) ditulis bila barang dijual eceran dari kemasan besar.",
          "Barang promo/bundel diberi tanda terpisah dengan harga dan masa promonya; sesudah promo selesai tandanya dicabut hari itu juga.",
          "Petugas yang menemukan label dan harga kasir beda menghentikan penjualan barang itu sampai pemilik/petugas senior memastikan harga yang benar.",
        ],
      },
      {
        heading: "FIFO dan kedaluwarsa",
        items: [
          "Stok baru ditaruh di belakang/bawah, stok lama di depan/atas untuk dijual lebih dulu. Saat menata ulang, stok lama tidak dipindah ke belakang demi rak terlihat baru.",
          "Barang mendekati kedaluwarsa diberi tanda terlihat (stiker/warna sesuai worksheet Bab 5) dan diprioritaskan dijual selama masih layak dan tanggalnya jelas.",
          "Barang yang sudah lewat tanggal kedaluwarsa ditarik dari rak hari itu juga ke tempat khusus bertanda, dicatat di Formulir Retur Supplier, dan tidak dijual atau dijadikan bonus.",
          "Pemeriksaan kedaluwarsa dilakukan mingguan per kelompok rak sesuai jadwal worksheet Bab 5 dan dicatat tanggal serta petugas pemeriksanya; roti, susu, dan makanan ringan dicek lebih sering.",
        ],
      },
    ],
  },
  {
    id: "kartu-stok-opname-kelontong",
    category: "Kartu stok",
    title: "Kartu Stok & Stok Opname Barang Cepat Laku",
    purpose:
      "Mengendalikan barang yang paling berputar di {{nama_usaha}} supaya tidak kehabisan di jam ramai dan tidak menumpuk jadi stok mati. Dokumen ini alat kerja Bab Modal Stok & Harga Jual, Bab Penerimaan & Stok Minimum, dan Bab Target 90 Hari & Putaran Modal.",
    useWhen:
      "Kartu diperbarui saat barang masuk; opname dilakukan berkala per kelompok barang sesuai jadwal worksheet Bab 6. Stok minimum diambil dari worksheet Bab 5.",
    sections: [
      {
        heading: "Format kartu stok",
        items: [
          "Nama barang: __________________  Satuan: ________  Stok minimum: ________  Supplier utama: __________________  Harga beli terakhir: Rp____________",
          "Tanggal | Masuk | Keluar/terjual | Sisa catatan | Sisa fisik | Selisih | Petugas.",
          "Prioritaskan kartu untuk 20–30 barang terlaris dulu; barang lambat cukup dicek saat opname. Kartu kertas dan stok aplikasi Retail harus menunjukkan angka yang sama sesudah opname.",
          "Sisa menyentuh stok minimum berarti masuk daftar kulakan berikutnya hari itu juga, bukan menunggu rak kosong.",
        ],
      },
      {
        heading: "Stok opname",
        items: [
          "Hitung fisik per kelompok rak pada jam sepi; dua orang bila memungkinkan: satu menghitung, satu mencatat. Barang di gudang, etalase, kulkas, dan area antar ikut dihitung.",
          "Selisih stok dicari penyebabnya sebelum angka disesuaikan: salah catat penjualan/piutang, barang rusak, kedaluwarsa ditarik, atau hilang. Penyebabnya ditulis di kartu.",
          "Selisih berulang pada barang atau shift yang sama dilaporkan ke pemilik dengan catatan opname, bukan diselesaikan diam-diam antar petugas.",
          "Hasil opname jadi dasar daftar kulakan berikutnya dan nilai stok untuk evaluasi Bab 9, bukan belanja dari ingatan.",
        ],
      },
      {
        heading: "Stok mati dan kedaluwarsa dari opname",
        items: [
          "Barang tidak bergerak melewati definisi stok mati worksheet Bab 5 (contoh awal: barang cepat 30 hari, barang lambat 60 hari) ditandai untuk pindah posisi, bundel, promo selama masih layak, atau berhenti kulakan.",
          "Nilai stok mati dihitung jumlah × harga beli dan dibandingkan dengan batas worksheet Bab 5/Bab 9. Nilainya dilaporkan di review mingguan Bab Laporan Perputaran, KPI & SDM.",
          "Barang kedaluwarsa yang ditemukan saat opname ditarik hari itu juga, dicatat di Formulir Retur Supplier, dan tidak kembali ke rak.",
          "Tanggal opname: ____________  Kelompok rak: __________________  Petugas hitung: __________________  Petugas catat: __________________  Nilai stok mati ditemukan: Rp____________",
        ],
      },
    ],
  },
  {
    id: "buku-piutang-pelanggan",
    category: "Dokumen piutang",
    title: "Buku Piutang Pelanggan Toko",
    purpose:
      "Piutang tetangga di {{nama_usaha}} tercatat jelas per orang, per tanggal, dan per jatuh tempo, sehingga toko tetap membantu warga tanpa modal terkunci tanpa jejak. Dokumen ini alat kerja Bab Kasir, Piutang & Kebocoran; batasnya diambil dari worksheet Bab 6.",
    useWhen:
      "Diisi setiap pelanggan mengambil barang belum bayar; dibaca ulang tiap akhir minggu bersama rekap kas.",
    sections: [
      {
        heading: "Format buku piutang",
        items: [
          "Nama pelanggan: __________________  WA/alamat: ________________________________  Batas piutang orang ini: Rp____________",
          "Tanggal | Barang diambil | Nilai | Jatuh tempo | Dibayar | Sisa piutang | Petugas.",
          "Satu halaman/kartu untuk satu pelanggan; total sisa selalu terlihat di baris terakhir dan sama dengan catatan piutang di aplikasi Retail.",
          "Setiap pengambilan dan pembayaran sebagian dicatat di depan pelanggan, sisa barunya disebutkan jelas, dan pelanggan diberi tahu total catatannya.",
        ],
      },
      {
        heading: "Aturan piutang {{nama_usaha}}",
        items: [
          "Batas piutang per pelanggan: Rp____________ (worksheet Bab 6); pelanggan baru mulai dari batas kecil dan hanya pelanggan yang dikenal petugas/pemilik.",
          "Batas total piutang berjalan toko: Rp____________ (worksheet Bab 6). Bila total sudah menyentuh batas, piutang baru berhenti sampai ada catatan yang lunas, siapa pun yang meminta.",
          "Jatuh tempo disepakati saat barang diambil dan ditulis tanggalnya, misalnya tanggal gajian pelanggan. Pengingat dikirim lewat WA {{wa}} dengan sopan sebelum jatuh tempo memakai Script WhatsApp Promo, Antar Sekitar & Piutang.",
          "Pelanggan tidak mengambil piutang baru sebelum catatan lama lunas, kecuali pemilik menyetujui tertulis di buku ini.",
          "Piutang lewat tempo tanpa kabar: pengambilan berikutnya dibayar tunai/QRIS dulu sampai piutang lama beres. Petugas tidak menagih dengan marah atau mempermalukan pelanggan di depan pembeli lain.",
        ],
      },
      {
        heading: "Review mingguan dan piutang macet",
        items: [
          "Tiap akhir minggu jumlahkan: total piutang berjalan, yang jatuh tempo minggu depan, dan yang sudah lewat tempo. Tiga angka ini masuk review mingguan Bab Laporan Perputaran, KPI & SDM.",
          "Piutang lewat tempo dihubungi sopan dengan rincian tanggal dan nilai dari buku ini. Janji bayar baru ditulis tanggalnya; janji lisan tanpa tanggal tidak mengubah catatan.",
          "Piutang yang diputuskan pemilik tidak tertagih dicatat sebagai kerugian dengan tanggal dan alasan, bukan dihapus diam-diam, supaya kebocoran terlihat dan batas piutang bisa diperketat.",
          "Buku piutang disimpan di tempat aman dan tidak ditunjukkan ke pelanggan lain. Isinya urusan toko dan pelanggan yang bersangkutan.",
        ],
      },
    ],
  },
  {
    id: "rekap-kas-selisih-toko",
    category: "Dokumen kas",
    title: "Rekap Kas & Selisih Harian Toko",
    purpose:
      "Menutup hari di {{nama_usaha}} dengan angka omzet, belanja, piutang, dan kas yang bisa ditelusuri, bukan sekadar uang di laci. Dokumen ini alat kerja Bab Kasir, Piutang & Kebocoran dan Bab Laporan Perputaran, KPI & SDM.",
    useWhen:
      "Diisi setiap tutup toko/shift oleh petugas kasir hari itu dan dicek pemilik. Batas selisih wajib lapor diambil dari worksheet Bab 6.",
    sections: [
      {
        heading: "Rekap hari ini",
        items: [
          "Tanggal: ____________  Petugas: __________________  Jam buka–tutup: ____________ (jam operasional {{jam_operasional}})",
          "Kas awal: Rp____________  Penjualan tunai: Rp____________  Penjualan QRIS/transfer: Rp____________  Jumlah transaksi: ________",
          "Piutang baru hari ini: Rp____________  Pembayaran piutang masuk: Rp____________  Total piutang berjalan: Rp____________",
          "Pengeluaran: belanja barang Rp________, operasional Rp________, pengambilan pemilik Rp________, lainnya Rp________ (tulis keterangannya).",
          "Kas akhir fisik: Rp____________  Seharusnya menurut catatan: Rp____________  Selisih: Rp____________",
        ],
      },
      {
        heading: "Cek selisih",
        items: [
          "Selisih ditelusuri hari itu juga dari transaksi besar, kembalian, penjualan antar, dan piutang yang lupa dicatat. Hasil penelusurannya ditulis, termasuk bila penyebabnya belum ketemu.",
          "Selisih tidak ditutup dari uang pribadi petugas atau pemilik diam-diam. Penutupan tanpa catatan membuat penyebabnya tidak pernah ketahuan.",
          "Selisih di atas batas worksheet Bab 6 (Rp____________) wajib dilaporkan ke pemilik hari itu juga. Selisih berulang pada petugas/jam yang sama dibahas terbuka dengan catatan rekap, bukan tuduhan.",
          "Uang pribadi tidak dicampur di laci toko. Pengambilan pemilik dicatat sebagai pengambilan, bukan dibiarkan menjadi selisih.",
        ],
      },
      {
        heading: "Baca pola mingguan",
        items: [
          "Omzet harian dibandingkan hari yang sama minggu lalu untuk membaca pola belanja warga dan menilai jam buka serta jadwal kulakan.",
          "Jumlah transaksi dan nilai transaksi rata-rata dibandingkan dengan target worksheet Bab 3 dan Bab 9. Omzet naik karena transaksi bertambah beda artinya dengan omzet naik karena harga naik.",
          "Rekap seminggu diringkas ke review Bab Laporan Perputaran, KPI & SDM: omzet, piutang berjalan dan lewat tempo, selisih kas, dan utang supplier yang akan jatuh tempo.",
          "Rekap disimpan berurutan per tanggal; foto rekap dikirim ke pemilik bila pemilik tidak menutup toko sendiri.",
        ],
      },
    ],
  },
  {
    id: "formulir-retur-supplier",
    category: "Formulir",
    title: "Formulir Retur Supplier & Barang Rusak/Kedaluwarsa",
    purpose:
      "Barang rusak, bocor, atau kedaluwarsa di {{nama_usaha}} tercatat dan bisa ditagihkan retur ke supplier sesuai kesepakatan worksheet Bab 4, bukan jadi kerugian diam-diam. Dokumen ini alat kerja Bab Supplier, Tempo & Kulakan dan Bab Penerimaan & Stok Minimum.",
    useWhen:
      "Diisi saat barang bermasalah ditemukan di rak/gudang dan saat retur diserahkan ke supplier.",
    sections: [
      {
        heading: "Data barang bermasalah",
        items: [
          "Tanggal ditemukan: ____________  Ditemukan oleh: __________________  Nama barang dan ukuran: ________________________________",
          "Jumlah: ________  Harga beli per satuan: Rp____________  Total nilai: Rp____________",
          "Masalah: rusak / bocor / kedaluwarsa / mendekati kedaluwarsa / salah kirim / kemasan cacat: __________________  Tanggal kedaluwarsa pada label: ____________",
          "Supplier: __________________  Tanggal beli/no. nota: __________________  Aturan retur supplier ini (worksheet Bab 4): ________________________________",
          "Foto barang, kemasan, dan label kedaluwarsa disimpan untuk bukti ke supplier. Barang dipisahkan di tempat khusus bertanda dan tidak dijual selama menunggu keputusan retur.",
        ],
      },
      {
        heading: "Penyelesaian retur",
        items: [
          "Kesepakatan supplier: tukar barang / potong nota berikutnya / refund / ditolak dengan alasan ____________. Nama petugas supplier yang menyepakati: __________________",
          "Tanggal retur diserahkan: ____________  Diterima oleh: __________________  Tanda tangan/paraf penerima: ____________",
          "Barang pengganti/potongan nota diterima tanggal: ____________  Nilai: Rp____________  Dicatat di stok dan rekap kas tanggal: ____________",
          "Retur yang belum selesai lebih dari ________ hari ditagih ulang ke supplier dengan formulir ini dan foto buktinya.",
        ],
      },
      {
        heading: "Barang tidak bisa diretur",
        items: [
          "Barang kedaluwarsa yang tidak bisa diretur dibuang aman/dimusnahkan dan dicatat sebagai kerugian (waste): tanggal ____________, nilai Rp____________, disaksikan ____________.",
          "Barang kedaluwarsa tidak dijual diskon, tidak dijadikan bonus, dan tidak diberikan untuk dikonsumsi. Tanggal pada label adalah batas mutu yang dijamin produsen.",
          "Nilai waste bulan ini dijumlahkan dan masuk review mingguan Bab Laporan Perputaran, KPI & SDM. Waste berulang pada barang yang sama berarti jumlah kulakannya dikurangi atau suppliernya diganti.",
          "Barang rusak karena penyimpanan toko (basah, tertindih, digigit hama) dicatat penyebabnya terpisah dari kesalahan supplier supaya perbaikan rak/gudangnya jelas.",
        ],
      },
    ],
  },
  {
    id: "script-wa-kelontong",
    category: "Script WhatsApp",
    title: "Script WhatsApp Promo, Antar Sekitar & Piutang",
    purpose:
      "Contoh pesan {{nama_usaha}} untuk promo sembako, layanan antar lingkungan, konfirmasi order, dan pengingat piutang yang tetap sopan ke tetangga. Dokumen ini alat kerja Bab Pasar Sekitar & Kebutuhan Harian, Bab Kasir, Piutang & Kebocoran, dan Bab Layanan Antar & Pelanggan Tetangga.",
    useWhen:
      "Dipakai di status WA, broadcast pelanggan seizin mereka, dan chat order antar. Radius, minimal belanja, dan jam antar mengikuti worksheet Bab 7; batas piutang mengikuti worksheet Bab 6.",
    sections: [
      {
        heading: "Promo dan info stok",
        items: [
          "Halo Bapak/Ibu, {{nama_usaha}} buka jam {{jam_operasional}}. Promo minggu ini: ____________ Rp____________, ____________ Rp____________ selama stok masih ada. Bisa antar sekitar {{alamat}} minimal belanja Rp____________, pesan lewat WA {{wa}}.",
          "Info stok: Barang ____________ sudah ready lagi di toko. Yang kemarin kehabisan, silakan mampir atau pesan lewat WA. Harga Rp____________, stok terbatas.",
          "Promo hanya untuk barang yang masih layak dan tanggal kedaluwarsanya jelas. Jangan mengiklankan barang yang stoknya sudah habis atau harga yang berbeda dengan label rak.",
          "Broadcast secukupnya pada jam wajar dan hanya ke pelanggan yang bersedia menerima info. Warga yang meminta berhenti dikirimi promo dikeluarkan dari daftar hari itu juga.",
        ],
      },
      {
        heading: "Order dan antar sekitar",
        items: [
          "Format order untuk pelanggan: Nama, alamat/patokan, daftar barang dan jumlah, cara bayar (tunai/QRIS saat tiba atau transfer).",
          "Konfirmasi toko: Terima kasih Bapak/Ibu, pesanan kami siapkan: ____________. Total Rp____________ termasuk ongkos antar Rp____________. Kami antar sekitar jam ____________, pembayaran bisa tunai/QRIS saat barang tiba.",
          "Barang kosong: Mohon maaf Bapak/Ibu, ____________ sedang kosong. Penggantinya ____________ seharga Rp____________, berkenan diganti atau dihapus dari pesanan? Kami tunggu kabarnya sebelum berangkat.",
          "Di luar radius/minimal belanja: Mohon maaf, antar kami hanya sekitar ____________ dengan minimal belanja Rp____________. Pesanan Bapak/Ibu bisa kami siapkan untuk diambil di toko, atau ditambah sampai minimal belanjanya.",
          "Sesudah antar: Pesanan sudah kami antar dan diterima ____________. Terima kasih sudah belanja di {{nama_usaha}}.",
        ],
      },
      {
        heading: "Pengingat piutang dan komplain",
        items: [
          "Pengingat sebelum jatuh tempo: Halo Bapak/Ibu, mengingatkan catatan belanja di {{nama_usaha}} sebesar Rp____________ dari tanggal ____________, jatuh tempo ____________. Boleh dibayar saat mampir berikutnya atau transfer, terima kasih banyak.",
          "Lewat jatuh tempo: Halo Bapak/Ibu, catatan belanja sebesar Rp____________ sudah lewat tanggal ____________. Bila ada kendala, kabari kami ya, supaya bisa diatur tanggal bayarnya. Terima kasih.",
          "Sesudah dibayar sebagian/lunas: Terima kasih Bapak/Ibu, pembayaran Rp____________ sudah kami catat, sisa catatan Rp____________. Sehat selalu.",
          "Komplain barang rusak/kedaluwarsa: Mohon maaf atas ketidaknyamanannya, Bapak/Ibu. Barang ____________ bisa ditukar atau uangnya kembali di toko dengan membawa barangnya. Kami catat supaya tidak terulang.",
          "Petugas tidak mengancam, mempermalukan, atau menyebarkan catatan piutang pelanggan ke grup/warga lain. Urusan piutang hanya antara toko dan pelanggan yang bersangkutan.",
        ],
      },
    ],
  },
  {
    id: "uraian-tugas-kelontong",
    category: "SDM toko",
    title: "Uraian Tugas & Pembagian Peran Toko Kelontong Modern",
    purpose:
      "Membagi peran pemilik, penjaga toko/kasir shift, dan helper kulakan/antar di {{nama_usaha}} beserta batas wewenangnya, supaya kas, piutang, dan stok tidak bocor karena semua orang merasa itu tugas orang lain. Dokumen SDM ini dibahas di Bab Laporan Perputaran, KPI & SDM.",
    useWhen:
      "Dibaca dan disepakati saat penjaga/helper mulai bekerja, dan ditinjau ulang bila jam buka, layanan antar, atau jumlah petugas berubah.",
    sections: [
      {
        heading: "Pemilik",
        items: [
          "Menentukan kategori dan barang andalan, harga jual dan margin per kategori (worksheet Bab 2 dan Bab 3), supplier dan jadwal kulakan (Bab 4), serta batas piutang per pelanggan dan batas total piutang (worksheet Bab 6).",
          "Membaca review mingguan Bab Laporan Perputaran, KPI & SDM: barang terlaris dan paling lambat, margin kategori, piutang berjalan dan lewat tempo, nilai stok mati, selisih kas/stok, dan utang supplier yang akan jatuh tempo.",
          "Memutuskan promo/bundel, retur yang ditolak supplier, piutang yang dianggap tidak tertagih, penambahan kategori, dan penambahan penjaga/jam buka berdasarkan data worksheet Bab 8 dan Bab 9.",
          "Pengambilan uang pemilik dicatat di Rekap Kas & Selisih Harian Toko; uang pribadi tidak dicampur di laci toko.",
        ],
      },
      {
        heading: "Penjaga toko / kasir shift",
        items: [
          "Membuka dan menutup toko mengikuti SOP Buka & Tutup Toko Kelontong: kas awal, rak dan label harga siap, cek kedaluwarsa dekat, rekap kas dan serah terima tiap tutup shift.",
          "Melayani pembeli dan menjalankan kasir aplikasi Retail dengan akunnya sendiri: semua penjualan tunai, QRIS/transfer, antar, dan piutang dicatat; kembalian dihitung di depan pembeli.",
          "Menjaga display, label harga, dan FIFO rak mengikuti Standar Display, Label Harga & FIFO Rak; barang kedaluwarsa ditarik dan dicatat, tidak dijual.",
          "Mencatat piutang hanya untuk pelanggan dikenal, di bawah batas worksheet Bab 6, dengan jatuh tempo tertulis di Buku Piutang Pelanggan Toko. Di atas batas itu wajib persetujuan pemilik.",
          "Menerima barang supplier hanya bila ditunjuk, mengikuti SOP Terima Barang dari Supplier, dan melaporkan selisih kas di atas batas worksheet Bab 6 hari itu juga.",
        ],
      },
      {
        heading: "Helper kulakan & antar",
        items: [
          "Membantu menerima dan menata barang masuk: stok baru di belakang, stok lama di depan (FIFO), karton tidak menutup jalan dan label harga.",
          "Mengantar pesanan sekitar pada jam dan radius worksheet Bab 7, membawa total dan cara bayar yang sudah dikonfirmasi, dan menyerahkan uang/QRIS hasil antar ke kasir dengan catatan.",
          "Membantu opname barang andalan dan cek kedaluwarsa mingguan sesuai jadwal worksheet Bab 5 dan Bab 6.",
          "Tidak memberi piutang, diskon, atau mengganti barang pesanan tanpa persetujuan penjaga/pemilik, dan tidak meninggalkan kasir kosong di jam ramai untuk antar.",
        ],
      },
      {
        heading: "Batas wewenang dan aturan bersama",
        items: [
          "Diskon yang boleh diputuskan penjaga tanpa pemilik: ____________. Piutang maksimal yang boleh diberikan penjaga: Rp____________. Selisih kas wajib lapor: di atas Rp____________.",
          "Akun aplikasi Retail tiap petugas terpisah dan kata sandinya tidak dibagikan. Kunci toko dan laci kas hanya dipegang petugas yang ditunjuk pemilik.",
          "Catatan piutang pelanggan bersifat pribadi: tidak ditunjukkan ke pelanggan lain, tidak disebar ke grup, dan penagihan selalu sopan.",
          "Perubahan peran dan batas wewenang ditulis di dokumen ini dengan tanggalnya, bukan hanya disampaikan lisan.",
        ],
      },
    ],
  },
  {
    id: "jadwal-upah-kelontong",
    category: "SDM toko",
    title: "Jadwal Kerja, Upah & Bonus Toko Kelontong Modern",
    purpose:
      "Menulis jadwal shift, dasar upah, dan bonus penjaga/helper {{nama_usaha}} dari ukuran yang bisa dicek: ketepatan kas, stok, piutang, dan rak. Dokumen SDM ini dibahas di Bab Laporan Perputaran, KPI & SDM; upahnya adalah biaya tetap di hitungan titik impas Bab Modal Stok & Harga Jual.",
    useWhen:
      "Disepakati tertulis sebelum penjaga/helper mulai bekerja dan ditinjau ulang bila jam buka atau beban shift berubah. Angka upah di dokumen ini harus sama dengan biaya tetap worksheet Bab 3 dan Bab 8.",
    sections: [
      {
        heading: "Jadwal shift",
        items: [
          "Jam operasional toko {{jam_operasional}} dibagi shift: shift pagi ____________–____________, shift sore/malam ____________–____________. Nama petugas tiap shift ditulis di jadwal mingguan yang ditempel di toko.",
          "Serah terima antar shift wajib tertulis: kas, piutang baru, barang andalan yang kosong, barang kedaluwarsa yang ditarik, dan pesanan antar yang belum berangkat.",
          "Hari libur dan tukar shift disepakati di depan dengan pemilik. Toko tidak ditinggal kosong karena petugas berhalangan tanpa pengganti yang ditunjuk.",
          "Jam antar sekitar mengikuti worksheet Bab 7 dan tidak mengambil petugas kasir di jam ramai; helper antar dijadwalkan terpisah bila ada.",
        ],
      },
      {
        heading: "Upah dan pembayaran",
        items: [
          "Upah penjaga: Rp____________ per ____________ (bulan/shift), dibayar tiap ____________. Upah helper: Rp____________ per ____________, dibayar tiap ____________.",
          "Upah adalah biaya tetap toko. Kenaikan upah atau penambahan petugas dihitung dulu terhadap titik impas worksheet Bab 3: tambahan biaya tetap dibagi margin campuran toko adalah tambahan omzet minimum yang harus dicapai.",
          "Lembur/perpanjangan jam buka dibayar ____________ dan hanya bila disetujui pemilik sebelumnya. Uji perpanjangan jam buka dibaca omzet dan selisih kasnya sebelum dijadikan jadwal tetap.",
          "Potongan upah karena selisih kas/stok hanya bila disepakati tertulis sejak awal, berdasarkan catatan rekap kas dan opname, dan tidak melebihi aturan yang berlaku. Selisih dibahas terbuka dengan catatan, bukan tuduhan.",
          "Tanda terima upah dan bonus dicatat per pembayaran dan ditandatangani penerima.",
        ],
      },
      {
        heading: "Bonus ketepatan kas-stok",
        items: [
          "Bonus contoh dihitung dari ukuran yang bisa dicek selama ____________ (minggu/bulan): rekap kas cocok tanpa selisih di atas batas worksheet Bab 6, stok opname barang andalan sesuai catatan, piutang tercatat rapi dan pengingat terkirim, rak serta label harga terjaga, dan tidak ada barang kedaluwarsa ditemukan di rak.",
          "Besaran bonus: Rp____________ bila semua ukuran tercapai; ____________ bila sebagian tercapai. Ukuran dan besarannya ditulis sebelum periode bonus berjalan, bukan diputuskan sesudahnya.",
          "Bonus tidak dihitung dari omzet saja. Omzet besar dengan piutang macet dan stok mati bukan kinerja yang diberi bonus di toko ini.",
          "Hasil penilaian bonus dibacakan dari catatan rekap kas, kartu stok/opname, dan buku piutang pada review Bab Laporan Perputaran, KPI & SDM.",
        ],
      },
    ],
  },
  {
    id: "pelatihan-penilaian-serah-terima-kelontong",
    category: "SDM toko",
    title: "Checklist Pelatihan, Penilaian & Serah Terima Toko Kelontong Modern",
    purpose:
      "Melatih penjaga/helper baru {{nama_usaha}} sampai sanggup menjaga kas, rak, piutang, dan stok tanpa diawasi terus, menilai kinerjanya dari catatan, dan menyerahterimakan toko dengan bersih bila petugas berhenti. Dokumen SDM ini dibahas di Bab Laporan Perputaran, KPI & SDM.",
    useWhen:
      "Dipakai pada masa pelatihan petugas baru, penilaian berkala, dan hari terakhir petugas yang berhenti.",
    sections: [
      {
        heading: "Pelatihan petugas baru",
        items: [
          "SOP Buka & Tutup Toko Kelontong: kas awal, rak dan label siap, cek kedaluwarsa dekat, rekap kas dan serah terima tertulis tiap tutup shift.",
          "Kasir aplikasi Retail dengan akun sendiri: penjualan tunai, QRIS/transfer, antar, piutang, retur pembeli, dan cara menghitung kembalian di depan pembeli.",
          "Standar Display, Label Harga & FIFO Rak: kelompok kategori, label sama dengan harga kasir, stok lama di depan, tanda kedaluwarsa dekat, dan menarik barang lewat tanggal.",
          "SOP Terima Barang dari Supplier dan Formulir Retur Supplier: cocokkan nota, periksa kemasan dan kedaluwarsa, pisahkan barang bermasalah, catat harga beli terbaru.",
          "Buku Piutang Pelanggan Toko dan Script WhatsApp: batas per pelanggan dan batas total worksheet Bab 6, jatuh tempo tertulis, pengingat sopan, dan larangan menyebar catatan piutang.",
          "Petugas baru didampingi sampai ____________ shift dan baru menjaga toko sendiri sesudah pemilik menandatangani checklist ini.",
        ],
      },
      {
        heading: "Penilaian berkala",
        items: [
          "Dinilai dari catatan, bukan kesan: selisih kas per shift, kesesuaian stok opname barang andalan, piutang tercatat dan tertagih, barang kedaluwarsa yang ditemukan di rak, label harga yang tidak cocok, dan komplain pembeli.",
          "Penilaian dilakukan tiap ____________ bersama review Bab Laporan Perputaran, KPI & SDM dan hasilnya ditulis: yang sudah baik, yang harus diperbaiki, dan batas waktu perbaikannya.",
          "Bonus ketepatan kas-stok mengikuti ukuran dokumen Jadwal Kerja, Upah & Bonus Toko Kelontong Modern; penilaian ini adalah bukti angkanya.",
          "Kesalahan berulang yang sama sesudah dilatih ulang dibahas sebagai masalah penempatan tugas atau kedisiplinan, dengan catatan kejadiannya, bukan dengan tuduhan tanpa bukti.",
        ],
      },
      {
        heading: "Serah terima bila petugas berhenti",
        items: [
          "Kas laci dihitung bersama pemilik/pengganti dan dicocokkan dengan Rekap Kas & Selisih Harian Toko terakhir; selisih dicatat dan diselesaikan tertulis hari itu juga.",
          "Buku Piutang Pelanggan Toko dibaca bersama: total piutang berjalan, yang lewat tempo, dan janji bayar yang sudah dibuat pelanggan.",
          "Stok barang andalan diopname bersama memakai Kartu Stok & Stok Opname Barang Cepat Laku; barang kedaluwarsa yang ditarik dan retur supplier yang belum selesai diserahkan daftarnya.",
          "Kunci toko, kunci laci/etalase, dan perlengkapan toko dikembalikan; akses aplikasi Retail petugas itu dinonaktifkan/diganti kata sandinya dan nomor WA toko dialihkan ke petugas berikutnya.",
          "Upah dan bonus terakhir dihitung sampai shift terakhir, dicatat tanda terimanya, dan kedua pihak menandatangani serah terima ini: petugas ____________, pemilik/pengganti ____________, tanggal ____________.",
        ],
      },
    ],
  },
];
