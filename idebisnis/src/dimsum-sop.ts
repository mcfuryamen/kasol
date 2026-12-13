/* 11 dokumen Template SOP Dimsum Frozen yang DITEBALKAN — paket
   perdalan siap builder (2026-12-12). Belum terpasang ke app.
   Menggantikan 8 dokumen inti + 3 dokumen SDM Dimsum existing di
   blueprint-templates.ts (id, judul, dan placeholder existing
   dipertahankan; isi diperdalam: pemicu, urutan, standar lolos/gagal,
   pengecualian, catatan, rujukan bab dan field worksheet).
   Rujukan bab (documents di dimsum-content.ts):
   - script-wa-dimsum: Bab 1, 7
   - formulir-reseller-dimsum: Bab 2, 7
   - kartu-stok-freezer-fifo: Bab 3, 6, 9
   - standar-adonan-qc-dimsum: Bab 4
   - sop-produksi-batch-dimsum, sop-kukus-dinginkan-bekukan,
     label-batch-kedaluwarsa-dimsum: Bab 5
   - sop-antar-rantai-dingin-dimsum: Bab 6
   - uraian-tugas-dimsum, jadwal-upah-dimsum,
     pelatihan-penilaian-serah-terima-dimsum: Bab 8
   Semua 11 dokumen terujuk minimal satu bab; tidak ada dokumen yatim.
   Placeholder hanya empat existing: {{nama_usaha}}, {{wa}},
   {{alamat}}, {{jam_operasional}}. Standar angka usaha sendiri
   ditulis di isian ____ dan diisi dari worksheet bab terkait. */

import type { TemplateDocument } from "./blueprint-templates";

export const DIMSUM_SOP_DOCUMENTS: TemplateDocument[] = [
  {
    id: "sop-produksi-batch-dimsum",
    category: "SOP produksi",
    title: "SOP Produksi Batch Dimsum",
    purpose:
      "Mengatur satu batch {{nama_usaha}} dari target sampai masuk freezer supaya hasil tiap batch konsisten, tidak ada dimsum menunggu lama di suhu ruang, dan pcs gagal tercatat — bukan hilang diam-diam. Standar rasa dan ukuran mengikuti dokumen Standar Adonan & QC per Pcs Dimsum (Bab 4).",
    useWhen:
      "Dipakai setiap hari produksi batch (Bab 5), sebelum adonan dibuat. Target batch diambil dari kartu stok dan pesanan reseller, bukan tebakan.",
    sections: [
      {
        heading: "Tentukan target sebelum mengadon",
        items: [
          "Cek kartu stok freezer: varian yang menyentuh stok minimum (worksheet Bab 6: stok_min_pack) dan pesanan reseller yang sudah pasti hari ini. Tulis target: varian ________, target ________ pcs / ________ pack.",
          "Target tidak melebihi sisa kapasitas freezer (worksheet Bab 3: kapasitas_freezer_pack dikurangi stok sekarang) dan kemampuan pengerjaan dari catatan batch patokan (worksheet Bab 5: kapasitas_batch_pcs).",
          "Siapkan bahan dan alat sebelum mulai (mise en place): bahan tertimbang sesuai resep gram Bab 4, kulit tidak kering, loyang dan alas bersih, kemasan vacuum dan label siap. Ayam dan udang tetap dingin sampai diolah; jangan dikeluarkan semua sekaligus bila batch besar.",
          "Cuci tangan, ikat rambut, pisahkan alat bahan mentah dari makanan matang. Orang yang sedang sakit perut/demam tidak memegang makanan jadi.",
        ],
      },
      {
        heading: "Urutan batch yang tidak boleh dilompati",
        items: [
          "Timbang bahan sesuai resep standar per batch; catat bila ada bahan pengganti — penggantian tanpa catatan membuat rasa batch berikutnya tidak bisa ditelusuri.",
          "Buat adonan, lalu kukus 2–3 pcs contoh untuk uji rasa dan tekstur sebelum membentuk seluruh batch. Adonan yang rasanya meleset diperbaiki di tahap ini.",
          "Adonan yang menunggu dibentuk ditutup dan dijaga dingin; batas tunggu usaha ini ________ menit. Melewati batas itu adonan dicek ulang rasa dan suhunya sebelum dilanjut.",
          "Bentuk dengan berat isian per pcs sesuai standar (worksheet Bab 4: berat_isian_pcs). Pcs kulit sobek, lipatan terbuka, atau isian keluar dipisahkan saat itu juga — tidak masuk pack jual, tidak dicampur lagi ke adonan matang.",
          "Kukus per loyang dengan waktu standar tiap varian, lalu lanjut ke SOP Kukus, Dinginkan & Bekukan tanpa jeda panjang di suhu ruang.",
        ],
      },
      {
        heading: "Standar lolos, gagal, dan pengecualian",
        items: [
          "Batch lolos bila contoh kukus kenyal, tidak lembek, gurih seimbang, tidak amis, dan bentuk antar pcs dalam satu pack terlihat seragam.",
          "Batch gagal rasa tidak dijual sebagai produk utama dan tidak dioplos ke batch bagus. Penyebabnya ditulis di catatan batch; keputusan buang/olah ulang hanya oleh pemilik.",
          "Pcs gagal dipakai untuk tester/konsumsi sendiri sesuai aturan usaha ini: __________________. Jumlahnya tetap dicatat karena ikut menanggung HPP per pcs bagus.",
          "Bila persen pcs gagal melewati batas (worksheet Bab 5: batas_pcs_gagal), produksi berikutnya berhenti dulu untuk mencari penyebab: kulit kering, isian terlalu basah, tangan belum terlatih, atau target terlalu besar untuk waktu yang ada.",
        ],
      },
      {
        heading: "Catatan batch (diisi hari itu juga)",
        items: [
          "Tanggal & jam produksi: ____________  Varian: ____________  Target pcs: ________",
          "Hasil: pcs bagus ________, pcs gagal/sobek ________ (________ %), pack jadi ________, kode batch ____________.",
          "Waktu mulai–selesai: ____________  Yang mengerjakan: __________________",
          "Catatan rasa/tekstur contoh kukus dan masalah batch ini: ________________________________________",
          "Pack masuk freezer dicatat ke Kartu Stok Freezer & Rotasi FIFO pada hari yang sama; stok di aplikasi kaki5 disamakan sesudahnya.",
        ],
      },
    ],
  },
  {
    id: "standar-adonan-qc-dimsum",
    category: "Standar kualitas",
    title: "Standar Adonan & QC per Pcs Dimsum",
    purpose:
      "Menjadi patokan bahan, rasa, tekstur, dan ukuran {{nama_usaha}} supaya batch kesepuluh sama dengan batch pertama, siapa pun yang membentuknya. Isian gram diisi dari worksheet Bab 4 (resep_batch_gram, berat_isian_pcs).",
    useWhen:
      "Ditempel di area produksi (Bab 4) dan dipakai saat belanja bahan, membuat adonan, dan cek contoh kukus tiap batch.",
    sections: [
      {
        heading: "Patokan bahan diterima / ditolak",
        items: [
          "Ayam diterima: segar, tidak berbau, tidak berlendir, warna wajar. Ditolak: bau asam/amis menyengat, berlendir, atau sudah ragu kesegarannya — bahan ragu tidak 'diselamatkan' dengan bumbu lebih banyak.",
          "Udang diterima: segar, daging kenyal, tidak berbau menyengat. Udang kupas beku dicek kadar air/glazing-nya; berat yang dibayar harus sebanding dengan daging yang benar-benar dipakai, dan itu dicatat untuk HPP Bab 3.",
          "Kulit dimsum diterima: lentur, tidak kering, tidak retak saat dilipat. Kulit kaku/retak tidak dipakai untuk pack jual karena lipatan mudah sobek sesudah beku.",
          "Tapioka, bumbu, minyak wijen, dan bahan saus memakai merek dan takaran yang sama. Ganti merek berarti uji rasa batch kecil dulu, bukan langsung produksi untuk dijual.",
          "Supplier utama dan cadangan tiap bahan kritis tertulis di worksheet Bab 4; harga patokan dicatat beserta tanggal ceknya.",
        ],
      },
      {
        heading: "Resep standar dan cara mengadon",
        items: [
          "Resep standar per batch (gram): ayam ________, udang ________, tapioka ________, bumbu ________, minyak wijen ________, bahan lain ________. Hasil standar: ________ pcs bagus per batch.",
          "Berat isian per pcs: siomay ________ gram, hakau ________ gram, lumpia kulit tahu ________ gram. Timbang di awal sampai tangan terbiasa; cek ulang tiap ganti bahan, kulit, atau helper.",
          "Bahan dingin saat diolah. Adonan diaduk satu arah sampai kalis dan lengket; terlalu lembek ditambah tapioka sedikit demi sedikit, bukan sekaligus, dan tambahan itu dicatat sebagai versi resep baru bila permanen.",
          "Perubahan resep dicatat sebagai versi baru bertanggal dan diuji dulu. Jangan eksperimen di batch yang akan dikirim ke reseller.",
        ],
      },
      {
        heading: "QC sebelum dibekukan",
        items: [
          "Uji kukus 2–3 pcs contoh dari adonan sebelum membentuk seluruh batch: tekstur kenyal tidak lembek, rasa gurih seimbang, tidak amis, kulit tidak keras.",
          "Pcs lolos: bentuk rapi, lipatan tertutup, isian tidak keluar, ukuran seragam dalam satu pack. Pcs gagal: sobek, terbuka, ukuran jauh menyimpang — dipisahkan, dihitung, dan tidak masuk pack jual.",
          "Yang wajib dibuang, bukan diperbaiki: pcs yang jatuh, terkena bahan mentah sesudah matang, atau ragu kebersihannya. Yang bisa diperbaiki hanya cacat bentuk sebelum dikukus.",
          "Foto/patokan ukuran pcs standar ditempel di area bentuk: __________________. Helper baru membandingkan hasil bentuknya ke patokan ini selama pelatihan.",
          "Hasil QC batch (pcs bagus, pcs gagal, catatan rasa) ditulis di catatan batch SOP Produksi Batch; persen gagal di atas batas worksheet Bab 5 memicu evaluasi penyebab.",
        ],
      },
    ],
  },
  {
    id: "sop-kukus-dinginkan-bekukan",
    category: "SOP rantai dingin",
    title: "SOP Kukus, Dinginkan & Bekukan Dimsum",
    purpose:
      "Menjaga tekstur dan keamanan dimsum frozen {{nama_usaha}}: matang sempurna, didinginkan dengan benar, dibekukan tidak menempel, tersegel rapat, dan langsung masuk freezer ≤−18°C.",
    useWhen:
      "Dipakai di setiap batch (Bab 5), dari kukusan sampai vacuum, label, dan masuk freezer.",
    sections: [
      {
        heading: "Urutan kerja",
        items: [
          "Kukus sampai matang merata sesuai waktu standar per varian — siomay ________ menit, hakau ________ menit, lumpia kulit tahu ________ menit. Jangan membuka kukusan berulang kali; uap yang hilang membuat matang tidak merata.",
          "Angkat dan dinginkan di rak bersih sampai uap hilang. Dimsum panas tidak langsung divacuum, ditumpuk, atau dimasukkan freezer dalam keadaan beruap — embun yang terperangkap merusak tekstur dan kemasan.",
          "Pendinginan dilakukan di area bersih terlindung dari bahan mentah dan lalat; jangan membiarkan dimsum matang menunggu lama di suhu ruang. Batas tunggu sebelum bekukan usaha ini: ________ menit.",
          "Susun dimsum dingin berjarak di loyang beralas plastik, bekukan dulu sampai permukaan keras agar tidak menempel satu sama lain.",
          "Sesudah keras, masukkan ke kemasan per pack isi ________ pcs, vacuum/seal rapat, cek seal tiap pack (tidak ada jalur udara, tidak bocor saat ditekan ringan), lalu beri label batch.",
          "Pack langsung masuk freezer dan jumlahnya dicatat ke kartu stok hari itu juga. Susun tanpa menutup aliran udara dingin; freezer tidak diisi melebihi kapasitas nyatanya.",
        ],
      },
      {
        heading: "Yang tidak boleh terjadi",
        items: [
          "Dimsum yang sudah mencair tidak dibekukan ulang untuk dijual sebagai frozen. Pack yang tiba/kembali dalam keadaan mencair lembek ditarik dari stok jual dan dicatat sebagai waste/retur.",
          "Pack bocor, seal tidak rapat, atau tanpa label tanggal tidak masuk stok jual.",
          "Bahan mentah ayam/udang tidak disimpan menetes di atas dimsum matang atau pack jadi, di kulkas maupun freezer.",
          "Mencairkan bahan beku di suhu ruang berjam-jam. Cairkan di chiller (<4°C), air mengalir dingin, atau cara aman lain, lalu segera diolah.",
        ],
      },
      {
        heading: "Cek akhir dan catatan",
        items: [
          "Cek suhu freezer sesudah pack masuk: target ≤−18°C, dicatat pagi dan malam di kartu stok. Suhu yang tidak tercapai berulang dilaporkan ke pemilik hari itu juga.",
          "Umur simpan pack mengikuti worksheet Bab 5 (umur_simpan_hari) hasil uji simpan sendiri dan ketentuan izin edar yang berlaku — bukan meniru label merek lain.",
          "Catat per batch: jam kukus selesai ________, jam masuk freezer ________, pack jadi ________, pack gagal seal ________, kode batch ____________.",
          "Bila listrik padam di tengah pembekuan, ikuti rencana cadangan di Kartu Stok Freezer & Rotasi FIFO: freezer jangan dibuka-buka, catat jam padam dan menyala lagi.",
        ],
      },
    ],
  },
  {
    id: "label-batch-kedaluwarsa-dimsum",
    category: "Dokumen label",
    title: "Label Batch & Kedaluwarsa Pack Frozen",
    purpose:
      "Setiap pack {{nama_usaha}} bisa dilacak tanggal produksinya, sehingga stok lama keluar lebih dulu, komplain bisa ditelusuri ke batch-nya, dan pack kedaluwarsa tidak ikut terjual.",
    useWhen:
      "Ditempel di setiap pack sebelum masuk freezer dan sebelum dikirim ke reseller (Bab 5). Isi pack dan umur simpan diisi dari worksheet Bab 2 dan Bab 5.",
    sections: [
      {
        heading: "Isi label pack",
        items: [
          "{{nama_usaha}} — Dimsum Frozen",
          "Varian: __________________  Isi: ________ pcs  Berat bersih: ________ gram",
          "Tanggal produksi: ____________  Baik digunakan sebelum: ____________",
          "Kode batch: ____________  Cara simpan: simpan beku di freezer (≤−18°C).",
          "Cara kukus: kukus dari keadaan beku selama ________ menit / sampai matang merata.",
          "Pesan ulang: WA {{wa}}",
        ],
      },
      {
        heading: "Aturan kode batch dan umur simpan",
        items: [
          "Kode batch dibuat konsisten dan bisa ditelusuri ke catatan batch, contoh format usaha ini: tanggal-varian-urutan (mis. 1212-SIO-01). Kode yang sama ditulis di catatan batch dan kartu stok.",
          "Tanggal baik digunakan ditetapkan dari uji simpan produk sendiri (kukus ulang pack simpanan berkala, catat kapan kualitas turun) dan aturan izin edar yang berlaku. Jangan menyalin umur simpan merek lain atau mengarang angka bulan.",
          "Label pack titip toko dan pack kirim langsung memakai format yang sama; stok titipan tetap tercatat di kartu stok sampai terjual.",
          "Klaim pada label hanya yang terbukti: nama produk, isi, berat, cara simpan/kukus. Logo atau klaim halal/izin hanya dicantumkan bila sertifikat/izinnya benar-benar sudah terbit untuk produk itu.",
        ],
      },
      {
        heading: "Penarikan pack kedaluwarsa",
        items: [
          "Pack tanpa label tanggal tidak boleh masuk stok jual dan tidak boleh dikirim ke reseller.",
          "Pack melewati tanggal baik digunakan ditarik dari stok, dipisahkan fisiknya dari stok jual, dan dicatat jumlah serta kode batch-nya sebagai waste di kartu stok dan KPI mingguan Bab 8.",
          "Pack kedaluwarsa tidak didiskon diam-diam, tidak dioplos, dan tidak diberikan sebagai tester.",
          "Komplain pembeli/reseller selalu meminta foto label dan kode batch; batch yang sama dicek stok sisanya hari itu juga sebelum pack lain dari batch itu terjual lagi.",
        ],
      },
    ],
  },
  {
    id: "kartu-stok-freezer-fifo",
    category: "Kartu stok",
    title: "Kartu Stok Freezer & Rotasi FIFO",
    purpose:
      "Mengendalikan stok pack per varian di freezer {{nama_usaha}}: tahu jumlah nyata, stok minimum untuk produksi lagi, batch tertua selalu keluar pertama, dan suhu freezer tercatat. Angka stok diisi dari worksheet Bab 3 dan Bab 6.",
    useWhen:
      "Diperbarui setiap pack masuk/keluar freezer (Bab 3, 6, 9), dicek fisik seminggu sekali, dan jadi pemicu jadwal produksi Bab 8.",
    sections: [
      {
        heading: "Format kartu stok per varian",
        items: [
          "Varian: __________________  Isi per pack: ________ pcs  Stok minimum: ________ pack  Stok maksimum: ________ pack  Kapasitas freezer: ________ pack.",
          "Kolom: Tanggal | Kode batch masuk | Pack masuk | Pack keluar ecer | Pack keluar reseller | Pack waste/retur | Sisa pack | Batch tertua di freezer.",
          "Satu kartu untuk satu varian. Stok kukus siap makan hari itu dicatat terpisah dari stok frozen.",
          "Suhu freezer pagi: ________ °C  Malam: ________ °C  (target ≤−18°C). Suhu tidak tercapai dicatat beserta tindakannya, bukan dikosongkan.",
        ],
      },
      {
        heading: "Aturan FIFO dan pemicu produksi",
        items: [
          "Pack batch tertua ditaruh paling depan/atas dan diambil lebih dulu (FIFO), untuk ecer, reseller, maupun titip toko. Pack baru masuk di belakang/bawah.",
          "Stok menyentuh minimum = jadwal produksi batch berikutnya ditentukan hari itu juga (Bab 8), dengan target dari SOP Produksi Batch.",
          "Stok mendekati maksimum = produksi varian itu ditahan. Memproduksi melewati kapasitas freezer menutup aliran udara dingin dan mengunci modal di stok yang belum tentu bergerak.",
          "Batch tertua yang mendekati tanggal baik digunakan ditandai di kartu dan diprioritaskan jual; yang melewati tanggal ditarik dan dicatat waste mengikuti dokumen Label Batch & Kedaluwarsa.",
        ],
      },
      {
        heading: "Cek fisik, selisih, dan darurat freezer",
        items: [
          "Cek fisik seminggu sekali: hitung pack per varian dan per batch, cocokkan dengan kartu dan stok di aplikasi kaki5. Selisih dicari penyebabnya minggu itu juga — salah catat, waste belum tercatat, atau pack keluar tanpa catatan — lalu kartu dikoreksi dengan catatan, bukan dihapus diam-diam.",
          "Listrik padam: freezer jangan dibuka-buka, catat jam padam dan menyala lagi. Siapkan cooler box, es/ice gel, dan kontak freezer titipan terdekat: __________________ (worksheet Bab 6).",
          "Freezer rusak: pindahkan pack ke cooler ber-es atau freezer titipan secepatnya, urut dari batch tertua dan varian termahal; hubungi teknisi di hari yang sama.",
          "Sesudah darurat, periksa kondisi pack sebelum dijual lagi. Pack mencair lembek, kemasan rusak, atau ragu keamanannya ditarik dan dicatat waste; kejadian dan kerugiannya ditulis untuk keputusan stok maksimum berikutnya.",
        ],
      },
    ],
  },
  {
    id: "sop-antar-rantai-dingin-dimsum",
    category: "SOP pengantaran",
    title: "SOP Pengantaran Dimsum Frozen (Rantai Dingin)",
    purpose:
      "Memastikan pack {{nama_usaha}} tetap beku selama perjalanan ke reseller dan pembeli, sehingga kualitas dan sisa umur simpan tidak rusak di jalan. Radius antar ditetapkan dari uji pengantaran worksheet Bab 6.",
    useWhen:
      "Dipakai setiap pengiriman pack frozen (Bab 6), dekat maupun jauh, termasuk titip toko dan kirim marketplace.",
    sections: [
      {
        heading: "Persiapan kirim",
        items: [
          "Siapkan kendaraan, cooler box, dan ice gel/es lebih dulu. Pack diambil dari freezer paling akhir, bukan dikeluarkan lalu ditinggal menyiapkan hal lain.",
          "Jumlah ice gel/es mengikuti jarak dan lama perjalanan usaha ini: radius dekat ________, radius terjauh ________. Cooler disusun rapat supaya tidak banyak ruang udara hangat.",
          "Cek label tiap pack: varian, jumlah, kode batch, dan tanggal sesuai pesanan; ambil batch tertua lebih dulu (FIFO).",
          "Catat jam pack keluar freezer dan perkiraan jam tiba. Kabari penerima lewat WA {{wa}} saat berangkat dan perkiraan tiba, supaya penerima siap langsung memasukkan ke freezer.",
          "Rute banyak reseller disusun sebelum berangkat; pack tujuan terakhir tidak boleh jadi yang paling lama menunggu di cooler yang sering dibuka.",
        ],
      },
      {
        heading: "Serah terima",
        items: [
          "Minta penerima mengecek jumlah dan kondisi pack di depan pengantar, lalu langsung memasukkan ke freezer. Sampaikan cara simpan beku dan cara kukus dari beku sesuai label.",
          "Pembayaran/tempo dicatat di Formulir Pesanan Reseller & Tempo Pembayaran pada hari yang sama; pack titipan dicatat jumlah dan kode batch-nya.",
          "Batas waktu pack di jalan untuk peralatan usaha ini: ________ menit. Melewati batas itu pengiriman dievaluasi, bukan diteruskan jadi kebiasaan.",
        ],
      },
      {
        heading: "Pack bermasalah di jalan",
        items: [
          "Pack yang tiba sudah mencair dan lembek tidak dititipkan/dijual sebagai stok frozen. Catat sebagai retur/waste, foto kondisinya, dan evaluasi jarak, pendingin, atau jam berangkatnya.",
          "Pack bocor/rusak kemasan diganti atau direfund sesuai kesepakatan Bab 2, dan kode batch-nya dicatat untuk cek batch yang sama di freezer.",
          "Kejadian rantai dingin putus yang berulang berarti radius antar dipersempit atau ongkir menutup pendingin yang lebih baik — bukan pack-nya yang dibekukan ulang lalu dijual lagi.",
        ],
      },
    ],
  },
  {
    id: "formulir-reseller-dimsum",
    category: "Formulir",
    title: "Formulir Pesanan Reseller & Tempo Pembayaran",
    purpose:
      "Mencatat pesanan pack reseller {{nama_usaha}}, harga khusus, minimal order, ongkir, dan tempo bayar supaya modal bahan tidak terkunci piutang dan syaratnya sama untuk semua reseller. Angka harga/minimal order/tempo diisi dari worksheet Bab 2 dan Bab 7.",
    useWhen:
      "Diisi untuk setiap reseller baru dan setiap pengiriman pack (Bab 2 dan 7). Satu reseller satu riwayat, bukan catatan tercecer di chat.",
    sections: [
      {
        heading: "Data reseller & pesanan",
        items: [
          "Nama toko/reseller: __________________  Penanggung jawab: __________________  WA: __________________",
          "Alamat kirim: ______________________________________________________  Punya freezer: ya/tidak, kapasitas kira-kira ________ pack.",
          "Tanggal kirim: ____________  Varian & jumlah pack: ________________________________  Kode batch: ____________",
          "Harga reseller per pack: Rp____________  Total: Rp____________  Ongkir: Rp____________",
          "Pembayaran: tunai / transfer / tempo ________ hari, jatuh tempo ____________. Minimal order berikutnya: ________ pack.",
          "Retur pack rusak/mencair karena pengiriman/produksi: sesuai kesepakatan __________________. Pack tidak laku di toko bukan retur, kecuali disepakati tertulis di sini.",
        ],
      },
      {
        heading: "Aturan tempo bertingkat",
        items: [
          "Reseller baru membayar tunai/transfer dulu sebelum atau saat barang diterima. Tempo hanya untuk reseller yang sudah terbukti rutin dan tepat bayar, dengan syarat naik tempo tertulis (worksheet Bab 7: syarat_naik_tempo).",
          "Batas piutang per reseller: Rp____________ (worksheet Bab 7: batas_piutang_reseller). Order baru yang melewati batas itu ditahan sampai piutang lama turun.",
          "Pengiriman berikutnya ditahan bila tempo sebelumnya lewat jatuh tempo tanpa kabar. Pengingat jatuh tempo memakai script WhatsApp, disampaikan sopan dan tertulis.",
          "Riwayat order dan bayar dicatat per pengiriman: tanggal, pack, total, dibayar tanggal berapa, sisa piutang. Reseller yang pola bayarnya memburuk turun kembali ke tunai.",
        ],
      },
      {
        heading: "Perubahan harga dan penutupan catatan",
        items: [
          "Harga reseller ditinjau bila harga ayam/udang berubah besar; perubahan diumumkan sebelum pengiriman berikutnya, bukan sesudah barang tiba. Harga lama yang sudah dipesan tidak diubah sepihak.",
          "Setiap akhir minggu piutang reseller direkap bersama KPI Bab 8: siapa lewat tempo, berapa total piutang, dan order mana yang ditahan.",
          "Reseller berhenti: stok titipan dan pack belum terjual dihitung bersama, piutang diselesaikan tertulis, dan daftar harga khusus reseller tidak lagi berlaku.",
          "Hubungi {{nama_usaha}} di WA {{wa}} untuk order dan konfirmasi pembayaran; bukti transfer disimpan bersama formulir ini.",
        ],
      },
    ],
  },
  {
    id: "script-wa-dimsum",
    category: "Script WhatsApp",
    title: "Script WhatsApp Eceran, Reseller & Komplain",
    purpose:
      "Contoh pesan {{nama_usaha}} untuk dua jalur penjualan dimsum: pembeli kukus siap makan, calon reseller frozen, tindak lanjut tester, pengingat tempo, stok kosong, dan komplain pack. Harga dan minimal order diisi dari worksheet Bab 2.",
    useWhen:
      "Dipakai saat penawaran ke daftar calon Bab 1, follow-up tester, order harian, dan komplain masuk (Bab 1 dan 7). Kirim ke kontak yang memang dikenal/disetujui, bukan spam massal ke nomor asing.",
    sections: [
      {
        heading: "Penawaran dua jalur",
        items: [
          "Eceran: Halo Kak, {{nama_usaha}} buka kukus dimsum hari ini jam {{jam_operasional}}. Siomay ayam-udang Rp________/porsi isi ________ pcs, bisa pesan dulu lewat WA {{wa}} biar tidak antre.",
          "Reseller: Halo Kak, kami produsen dimsum frozen {{nama_usaha}}. Pack isi ________ pcs harga reseller Rp________, minimal order ________ pack, label tanggal produksi dan kode batch jelas, stok produksi rutin hari ____________. Boleh kami kirimkan daftar varian dan tester untuk dicoba di toko Kakak?",
          "Follow-up tester: Halo Kak, tester dimsum kemarin bagaimana rasanya? Kalau cocok, pengiriman pertama bisa mulai ________ pack dulu untuk uji jual di toko Kakak, bayar tunai dulu sesuai aturan kami. Kalau belum cocok, boleh tahu kurangnya di rasa, ukuran, atau harga pack?",
          "Repeat order reseller: Halo Kak, stok dimsum di toko sisa berapa pack? Jadwal produksi kami berikutnya hari ____________, order sebelum jam ________ bisa ikut pengiriman yang sama.",
        ],
      },
      {
        heading: "Stok kosong, tempo, dan batas janji",
        items: [
          "Stok kosong: Mohon maaf Kak, varian ____________ sedang habis. Produksi berikutnya hari ____________ dan pack siap kirim jam ________. Boleh kami catat pesanannya dari sekarang supaya tidak kehabisan lagi?",
          "Pengingat tempo: Halo Kak, mengingatkan pembayaran pengiriman tanggal ____________ sebesar Rp____________ jatuh tempo hari ____________. Mohon konfirmasinya ya Kak, supaya pengiriman berikutnya bisa kami siapkan. Terima kasih.",
          "Jangan menjanjikan yang belum pasti: stok yang belum diproduksi, jam tiba yang tidak sanggup ditepati, umur simpan di luar label, atau klaim halal/izin yang belum terbit. Janji yang meleset dicatat dan diperbaiki, bukan ditutup janji baru.",
        ],
      },
      {
        heading: "Komplain & retur",
        items: [
          "Komplain rasa: Terima kasih sudah memberi tahu, Kak. Boleh kirim foto pack dan label tanggal produksinya? Kami cek batch-nya hari ini juga. Pack yang terbukti bermasalah dari produksi kami ganti/refund sesuai kesepakatan.",
          "Pack mencair/rusak: Mohon maaf pack-nya tiba tidak beku, Kak. Jangan dijual/dikonsumsi dulu ya. Kirim foto kondisi pack dan labelnya, kami catat sebagai retur dan ganti/refund pack yang bermasalah, sekalian kami perbaiki cara kirimnya.",
          "Setiap komplain dicatat: tanggal, pembeli/reseller, kode batch, masalah, penyelesaian. Komplain yang sama muncul dua kali berarti SOP batch atau rantai dingin yang diperbaiki — sampaikan tindak lanjutnya ke pembeli, jangan menyalahkan pembeli.",
        ],
      },
    ],
  },
  {
    id: "uraian-tugas-dimsum",
    category: "Dokumen SDM",
    title: "Uraian Tugas & Pembagian Peran Dimsum Frozen",
    purpose:
      "Menulis siapa mengerjakan apa di Dimsum Frozen {{nama_usaha}} supaya produksi batch tidak bergantung pada ingatan pemilik dan helper baru tahu batas tugasnya sejak hari pertama, termasuk siapa memutuskan batch gagal QC.",
    useWhen:
      "Dipakai saat mulai memakai helper pertama, saat menambah posisi, dan dibacakan ulang bila pembagian tugas mulai tumpang tindih (Bab 8).",
    sections: [
      {
        heading: "Peran dan tanggung jawab",
        items: [
          "Pemilik / produksi utama: menentukan target batch dari stok dan pesanan reseller, memegang resep adonan, QC rasa, harga dua jalur, keputusan batch gagal, dan kas.",
          "Helper bentuk & kukus: menimbang isian per pcs sesuai standar, membentuk dimsum, mengukus per loyang dengan waktu standar, dan memisahkan pcs sobek/gagal.",
          "Helper packing & freezer: mendinginkan, membekukan, vacuum/seal per pack, memberi label batch, menyusun freezer FIFO, mencatat kartu stok, dan mengecek suhu pagi–malam.",
          "Admin reseller & antar (bisa pemilik): menerima pesanan reseller, menyiapkan pack sesuai formulir, mengantar dengan rantai dingin terjaga, dan mencatat pembayaran/tempo.",
        ],
      },
      {
        heading: "Batas wewenang yang tidak boleh dilanggar",
        items: [
          "Helper tidak mengubah resep, berat isian, harga ecer/reseller, minimal order, atau syarat tempo tanpa persetujuan pemilik. Usulan perubahan disampaikan dan diuji dulu, bukan diterapkan di batch jualan.",
          "Keputusan batch gagal QC, pack waste, dan retur reseller ada di pemilik. Pcs gagal yang dipisahkan helper dihitung apa adanya; menyembunyikan pcs gagal atau memasukkannya ke pack jual adalah pelanggaran serius.",
          "Uang usaha, stok pack, dan bahan tidak dipakai/dibawa pulang untuk keperluan pribadi tanpa izin dan catatan. Resep dan daftar reseller adalah milik usaha.",
          "Masalah dengan pelanggan, pack rusak/hilang, freezer tidak dingin, dan selisih stok/kas dilaporkan hari itu juga ke pemilik, bukan ditutup sendiri.",
        ],
      },
      {
        heading: "Aturan kerja yang disepakati di awal",
        items: [
          "Hari dan jam masuk mengikuti jadwal batch: hari ____________, jam masuk ________, perkiraan selesai mengikuti target batch. Cara izin tidak masuk: kabari ke {{wa}} sesegera mungkin sebelum hari produksi.",
          "Kebersihan produksi wajib: cuci tangan, rambut diikat, alat bahan mentah dipisah dari makanan matang, area kerja dibersihkan sesudah batch selesai.",
          "Kesepakatan kerja sederhana ditandatangani dua pihak: nama, posisi, dasar upah, jadwal, dan tanggal mulai. Sesuaikan isinya dengan ketentuan ketenagakerjaan yang berlaku di daerahmu.",
        ],
      },
      {
        heading: "Data helper/karyawan",
        items: [
          "Nama lengkap: __________________  No. WA aktif: __________________",
          "Alamat tinggal: ______________________________________________________",
          "Kontak darurat (nama + hubungan + no. HP): ______________________________",
          "Posisi: __________________  Tanggal mulai: ____________  Dasar upah: ____________",
          "Catatan keahlian/pengalaman sebelumnya: __________________________________",
        ],
      },
    ],
  },
  {
    id: "jadwal-upah-dimsum",
    category: "Dokumen SDM",
    title: "Jadwal Kerja, Upah & Bonus Dimsum Frozen",
    purpose:
      "Menetapkan jadwal hari produksi, dasar upah helper batch, dan bonus Dimsum Frozen {{nama_usaha}} secara tertulis, terhubung ke HPP per pcs/pack Bab 3 supaya jalur reseller yang lebih tipis tetap menutup upah produksi.",
    useWhen:
      "Disepakati sebelum helper mulai bekerja dan ditinjau bila target batch, harga, atau HPP berubah (Bab 8). Upah per batch diisi juga ke worksheet Bab 8 (upah_helper_batch).",
    sections: [
      {
        heading: "Jadwal mengikuti hari produksi",
        items: [
          "Jadwal mengikuti hari produksi batch: hari ____________ dan ____________, atau saat stok freezer menyentuh batas minimum.",
          "Jam masuk helper dihitung dari target batch hari itu: target ________ pcs / ________ pack, perkiraan selesai pukul ________.",
          "Hari tanpa produksi dipakai untuk antar reseller, belanja bahan, cek stok fisik, dan bersih-bersih area produksi — tulis siapa yang masuk dan tugasnya.",
          "Kehadiran dicatat per hari produksi beserta pcs bagus, pcs gagal, dan pack jadi hari itu; catatan ini dasar upah dan penilaian.",
        ],
      },
      {
        heading: "Dasar upah dan contoh hitung",
        items: [
          "Dasar upah helper (pilih satu dan tulis): per hari produksi Rp____________ / per batch Rp____________ / per 100 pcs bagus Rp____________.",
          "Upah per pcs hanya dihitung dari pcs yang lolos QC, supaya kecepatan tidak mengorbankan bentuk dan rasa. Contoh: target 200 pcs bagus, hasil lolos QC 190 pcs, upah per 100 pcs bagus Rp____________, maka upah batch itu 190/100 × Rp____________ = Rp____________.",
          "Upah per batch hasil hitungan itu dimasukkan ke HPP: upah_helper_batch di worksheet Bab 8, lalu HPP per pcs/porsi/pack Bab 3 dihitung ulang. Bila dikerjakan pemilik sendiri, upah kosong dan margin dibaca termasuk upah pemilik.",
          "Pembayaran upah: mingguan setiap hari ____________ / sesudah batch selesai. Tulis pilihannya dan tepati; upah yang sering terlambat membuat helper bagus pergi.",
          "Uang makan/transport antar bila ada: Rp____________ per hari antar, dibayar terpisah dari upah produksi dan dicatat.",
        ],
      },
      {
        heading: "Bonus yang bisa dicek",
        items: [
          "Bonus hanya untuk ukuran yang bisa dicek dari catatan batch: pcs lolos QC mencapai target, persen gagal di bawah batas, label dan FIFO tidak salah, batch masuk freezer tepat waktu, dan tidak ada retur reseller karena kualitas/label dari batch yang dikerjakannya.",
          "Besaran bonus: Rp____________ per batch/hari produksi yang memenuhi ukuran di atas. Bonus tidak diambil dari memotong upah dasar yang sudah disepakati.",
          "Pcs gagal karena bahan/alat bermasalah yang sudah dilaporkan helper hari itu juga tidak otomatis menghapus bonus; penyebabnya dinilai pemilik dari catatan batch.",
        ],
      },
    ],
  },
  {
    id: "pelatihan-penilaian-serah-terima-dimsum",
    category: "Dokumen SDM",
    title: "Checklist Pelatihan, Penilaian & Serah Terima Dimsum Frozen",
    purpose:
      "Melatih helper Dimsum Frozen {{nama_usaha}} dari SOP yang sudah ditebalkan, menilai dari angka batch, dan menyerahterimakan stok freezer per varian dan batch bila helper berhenti.",
    useWhen:
      "Dipakai selama pelatihan helper baru, penilaian berkala, dan hari terakhir helper bekerja (Bab 8).",
    sections: [
      {
        heading: "Pelatihan dari SOP usaha ini",
        items: [
          "Standar Adonan & QC per Pcs Dimsum: patokan bahan diterima/ditolak, resep gram, berat isian per pcs, dan uji kukus contoh sebelum membentuk seluruh batch.",
          "SOP Produksi Batch Dimsum: urutan target–adon–bentuk–kukus, batas tunggu adonan, pemisahan pcs gagal, dan catatan batch.",
          "SOP Kukus, Dinginkan & Bekukan Dimsum: waktu kukus per varian, pendinginan sampai uap hilang, pembekuan sebelum vacuum, cek seal, dan larangan membekukan ulang yang sudah mencair.",
          "Label Batch & Kedaluwarsa serta Kartu Stok Freezer & Rotasi FIFO: kode batch, tanggal baik digunakan, susunan FIFO, cek suhu ≤−18°C pagi–malam, dan pengisian kartu stok.",
          "SOP Pengantaran Rantai Dingin dan kebersihan area produksi: cooler/ice gel, serah terima pack, pemisahan bahan mentah ayam/udang dari dimsum matang.",
          "Selama pelatihan hasil kerja helper dicek pemilik sebelum masuk pack jual. Helper dinyatakan bisa sendiri untuk tahap: ____________, tanggal ____________, dicek oleh ____________.",
        ],
      },
      {
        heading: "Penilaian dari angka batch",
        items: [
          "Pcs bagus per hari produksi dan persentase pcs gagal/sobek dibandingkan batas worksheet Bab 5.",
          "Ketepatan label batch, tanggal kedaluwarsa, susunan FIFO, dan catatan kartu stok/suhu freezer.",
          "Retur dan komplain reseller per batch yang dikerjakannya, beserta penyebabnya.",
          "Kebersihan area produksi sesudah batch, ketepatan jam masuk hari produksi, dan kecepatan melapor masalah (freezer, bahan, pack rusak).",
          "Hasil penilaian dibicarakan langsung dengan target perbaikan yang jelas dan batas waktunya: ________________________________________. Penilaian tidak hanya berdasarkan perasaan atau kecepatan membentuk.",
        ],
      },
      {
        heading: "Serah terima bila helper berhenti",
        items: [
          "Stok freezer dihitung bersama per varian dan kode batch, dicocokkan dengan kartu stok dan aplikasi kaki5; selisih dicatat apa adanya.",
          "Resep adonan, standar QC, daftar harga dua jalur, dan daftar reseller tetap milik usaha {{nama_usaha}}; helper tidak membawa daftar itu untuk usaha sendiri.",
          "Kunci, alat, dan akses aplikasi/kas yang pernah dipegang dikembalikan; kata sandi yang pernah dibagikan diganti pemilik.",
          "Piutang/tempo reseller yang pernah ditangani helper direkap tertulis; tidak ada pembayaran reseller yang berhenti di helper.",
          "Upah dan bonus terakhir dihitung sampai hari kerja terakhir dari catatan batch dan dicatat tanda terimanya: Rp____________, tanggal ____________, tanda tangan ____________.",
        ],
      },
    ],
  },
];
