import type { ChapterSection } from "./snack-box-content";

/* Jumlah dan urutan bab mengikuti cara tiap usaha benar-benar berjalan,
   bukan template seragam. Snack Box Rumahan memakai konten lengkapnya
   sendiri (10 bab + worksheet); outline di bawah untuk blueprint lain
   disusun dari konteks bisnisnya masing-masing:
   Dimsum Frozen 9 bab, Kopi Gerobakan 8 bab, Laundry Kiloan 11 bab,
   Toko Kelontong Modern 9 bab, Agen Rosok & Bank Sampah 8 bab.
   Jumlah checklist per bab di sini harus sinkron dengan
   CHECKLIST_COUNTS di server/src/actions.ts.
   Inti proyeknya sistem panduan (guidelines) menjalankan bisnis
   (keputusan pemilik 2026-12-11): tiap bab yang relevan butuh
   dokumen merujuk dokumen Template SOP yang dipakai menjalankannya
   lewat field `documents` (id dokumen di blueprint-templates.ts),
   ditampilkan di halaman belajar dan daftar bab detail. Manajemen
   SDM dibahas di bab manajemen/operasional tiap blueprint dengan
   skala mengikuti bisnisnya, dan merujuk dokumen SDM blueprint
   itu. */

export type BlueprintSlug =
  | "snack-box-rumahan"
  | "dimsum-frozen"
  | "kopi-gerobak"
  | "laundry-kiloan"
  | "toko-kelontong"
  | "rosok-lapak"
  | "ayam-geprek-rumahan"
  | "es-teh-jumbo";

export interface Chapter {
  title: string;
  subtitle: string;
  summary: string;
  sections?: ChapterSection[];
  /* Id dokumen Template SOP yang dirujuk bab ini (blueprint-
     templates.ts); kosong bila bab ini tidak butuh dokumen. */
  documents: string[];
  checklist: string[];
}

export const CHAPTER_OUTLINES: Record<
  Exclude<
    BlueprintSlug,
    "snack-box-rumahan" | "ayam-geprek-rumahan" | "es-teh-jumbo"
  >,
  Chapter[]
> = {
  "dimsum-frozen": [
    {
      title: "Pasar Dua Jalur",
      subtitle: "Pembeli kukus siap makan dan reseller frozen itu beda kebutuhan",
      summary:
        "Dimsum frozen hidup dari dua jalur sekaligus: pembeli yang mau langsung makan dan reseller yang butuh stok tahan simpan. Bab ini memetakan keduanya di sekitarmu — siapa yang beli per porsi, siapa yang sanggup ambil per pack secara rutin, dan harga pesaing di tiap jalur sebelum kamu produksi batch pertama.",
      documents: ["script-wa-dimsum"],
      checklist: [
        "Daftar pesaing dimsum kukus dan frozen terdekat beserta harganya",
        "Petakan calon reseller: toko frozen, kantin, dan penjual online sekitar",
        "Bagikan tester kukus dan catat siapa yang bertanya harga pack frozen",
      ],
    },
    {
      title: "Menu, Kemasan & Harga Dua Jalur",
      subtitle: "Varian inti, isi pack, harga eceran vs harga reseller",
      summary:
        "Menu ramping lebih mudah konsisten: siomay ayam-udang sebagai andalan, hakau dan lumpia kulit tahu sebagai pelengkap. Bab ini menyusun isi pack frozen, saus pendamping, minimal order reseller, dan selisih harga eceran–reseller yang tetap menyisakan margin untukmu.",
      documents: ["formulir-reseller-dimsum"],
      checklist: [
        "Kunci 3 varian inti dan isi tiap pack frozen",
        "Tetapkan harga eceran per porsi dan harga reseller per pack",
        "Tulis minimal order dan aturan ongkir untuk reseller",
      ],
    },
    {
      title: "Modal, Freezer & HPP",
      subtitle: "Kapasitas simpan menentukan berapa banyak yang bisa kamu produksi",
      summary:
        "Freezer adalah pabrik sekaligus gudangmu: kapasitasnya menentukan ukuran batch dan berapa lama stok bisa menunggu pembeli. Bab ini menghitung modal alat, biaya listrik freezer, dan HPP per pcs, per porsi kukus, dan per pack frozen supaya dua jalur harganya sama-sama masuk akal.",
      documents: ["kartu-stok-freezer-fifo"],
      checklist: [
        "Hitung kapasitas freezer dalam pack dan kebutuhan listriknya",
        "Hitung HPP per pcs, per porsi, dan per pack pakai Kalkulator Untung",
        "Pisahkan belanja alat wajib dari yang bisa menyusul",
      ],
    },
    {
      title: "Bahan & Konsistensi Adonan",
      subtitle: "Ayam, udang, dan kulit yang hasilnya sama di tiap batch",
      summary:
        "Rasa dimsum runtuh kalau kualitas ayam dan udang berubah-ubah atau takaran adonan mengandalkan perasaan. Bab ini membahas patokan memilih bahan, supplier cadangan, dan standar timbangan adonan serta isian per pcs supaya batch kesepuluh rasanya sama dengan batch pertama.",
      documents: ["standar-adonan-qc-dimsum"],
      checklist: [
        "Bandingkan harga dan kualitas 2–3 supplier ayam, udang, dan kulit",
        "Tulis resep standar per batch dengan timbangan gram",
        "Uji satu batch penuh dan catat hasil rasa serta teksturnya",
      ],
    },
    {
      title: "Produksi Batch & Pembekuan",
      subtitle: "Dari adonan, kukus, dinginkan, sampai vacuum dan label tanggal",
      summary:
        "Produksi dimsum berjalan per batch, bukan per pesanan. Urutannya menentukan keamanan dan tekstur: bentuk, kukus, dinginkan dengan benar, bekukan, vacuum, lalu labeli tanggal produksi. Bab ini menyusun alur batch yang bisa dikerjakan sendiri tanpa stok menumpuk di suhu ruang.",
      documents: ["sop-produksi-batch-dimsum", "sop-kukus-dinginkan-bekukan", "label-batch-kedaluwarsa-dimsum"],
      checklist: [
        "Tulis urutan produksi batch dari adonan sampai masuk freezer",
        "Tetapkan standar cek kualitas sebelum dimsum dibekukan",
        "Buat format label: varian, isi, tanggal produksi, dan tanggal kedaluwarsa",
        "Catat waktu dan hasil satu batch penuh sebagai patokan kapasitas",
      ],
    },
    {
      title: "Stok Frozen & Rantai Dingin",
      subtitle: "Rotasi FIFO, stok pengaman, dan rencana kalau freezer bermasalah",
      summary:
        "Stok frozen hanya bernilai selama rantai dinginnya tidak putus. Bab ini mengatur rotasi first-in-first-out, stok pengaman per varian, cara mengantar tanpa mencairkan isi pack, dan rencana cadangan bila listrik padam atau freezer rusak saat stok sedang penuh.",
      documents: ["kartu-stok-freezer-fifo", "sop-antar-rantai-dingin-dimsum"],
      checklist: [
        "Susun rak freezer per varian dengan rotasi FIFO",
        "Tetapkan stok minimum dan stok maksimum tiap varian",
        "Siapkan rencana cadangan listrik padam dan freezer rusak",
      ],
    },
    {
      title: "Jualan Kukus & Reseller",
      subtitle: "WhatsApp, marketplace, titip toko frozen, dan script penawaran",
      summary:
        "Jalur kukus menangkap pembeli harian, jalur reseller menghabiskan stok dalam jumlah besar. Bab ini berisi cara menawarkan pack ke toko frozen dan kantin, script WhatsApp untuk dua jenis pembeli itu, serta aturan tempo pembayaran yang tidak mengunci modal bahanmu.",
      documents: ["formulir-reseller-dimsum", "script-wa-dimsum"],
      checklist: [
        "Siapkan katalog dua jalur: menu kukus dan daftar harga reseller",
        "Tawarkan pack tester ke 10 calon reseller pertama",
        "Catat sumber tiap order dan syarat bayar tiap reseller",
      ],
    },
    {
      title: "Operasional, KPI & SDM",
      subtitle: "Jadwal produksi, stok di kaki5, margin per jalur, dan mengelola helper batch",
      summary:
        "Dua jalur penjualan harus dibaca terpisah: margin kukus bisa sehat sementara margin reseller bocor, atau sebaliknya. Bab ini mengatur jadwal produksi mengikuti stok, pencatatan varian dan stok frozen di kaki5, KPI mingguan per jalur termasuk retur dan komplain, serta manajemen SDM produksi batch: kapan memakai helper bentuk/packing, pembagian tugasnya, upah per batch, pelatihan dari standar adonan, sampai serah terima stok freezer bila helper berhenti. Alat kerjanya tiga dokumen SDM yang dirujuk bab ini: Uraian Tugas & Pembagian Peran, Jadwal Kerja, Upah & Bonus, dan Checklist Pelatihan, Penilaian & Serah Terima Dimsum Frozen.",
      sections: [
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
          ],
        },
        {
          heading: "Upah, pelatihan, penilaian & serah terima",
          bullets: [
            "Upah ditetapkan tertulis di dokumen Jadwal Kerja, Upah & Bonus Dimsum Frozen: per hari produksi, per batch, atau per 100 pcs bagus — dihitung dari pcs yang lolos QC supaya kecepatan tidak mengorbankan bentuk dan rasa, dan masuk HPP per pcs/pack.",
            "Helper baru dilatih memakai Checklist Pelatihan, Penilaian & Serah Terima Dimsum Frozen: standar adonan dan berat isian, teknik membentuk, SOP kukus–dinginkan–bekukan, label batch, dan rotasi FIFO.",
            "Penilaian dari angka batch: pcs bagus per hari, persentase gagal/sobek, ketepatan label dan FIFO, serta retur reseller per batch yang dikerjakannya.",
            "Bila helper berhenti, stok freezer dihitung bersama per varian dan tanggal batch, resep dan daftar reseller tetap milik usaha, dan upah terakhir dicatat tanda terimanya.",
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
      ],
    },
    {
      title: "Target 90 Hari & Checklist Jalan",
      subtitle: "Milestone reseller, risiko rantai dingin, dan keputusan varian",
      summary:
        "Tiga bulan pertama dipakai membuktikan jalur mana yang benar-benar menghidupi usaha: kukus harian, reseller, atau kombinasi keduanya. Bab penutup ini menyusun target bertahap, pencegahan risiko utama, dan checklist eksekusi sampai keputusan menambah freezer atau varian diambil dari data.",
      documents: ["kartu-stok-freezer-fifo"],
      checklist: [
        "Tulis target porsi kukus dan pack reseller 30/60/90 hari",
        "Siapkan pencegahan risiko freezer dan bahan tidak konsisten",
        "Tentukan batas stok mati sebelum varian dievaluasi ulang",
      ],
    },
  ],
  "kopi-gerobak": [
    {
      title: "Titik Mangkal & Jam Ramai",
      subtitle: "Lokasi dan jam menentukan jualan kopi gerobak lebih dari menu",
      summary:
        "Kopi gerobakan menang di titik dan jam yang tepat: gerbang sekolah pagi hari, area kantor saat istirahat, lapangan olahraga sore hari. Bab ini membantumu mengamati arus orang di beberapa titik calon mangkal, mengecek izin dan retribusi setempat, dan memilih jadwal mangkal yang realistis.",
      documents: ["catatan-titik-jam-ramai", "sop-buka-gerobak"],
      checklist: [
        "Amati 3 titik calon mangkal pada jam pagi, siang, dan sore",
        "Catat pesaing minuman di tiap titik beserta harganya",
        "Cek izin mangkal dan biaya retribusi di titik pilihan",
        "Pilih 2 titik utama dan 1 titik cadangan",
      ],
    },
    {
      title: "Menu Ramping & Harga Cup",
      subtitle: "Satu menu andalan, sedikit varian, harga kaki lima",
      summary:
        "Gerobak kecil tidak sanggup membawa menu kafe. Es kopi susu jadi andalan, ditemani kopi hitam dan dua–tiga varian non-kopi untuk pembeli yang tidak minum kopi. Bab ini menyusun menu, ukuran cup, dan harga yang tetap terjangkau pelajar dan pekerja tanpa mengorbankan margin.",
      documents: ["standar-racik-kopi-gerobak"],
      checklist: [
        "Kunci menu andalan dan maksimal 4 varian pendamping",
        "Tetapkan ukuran cup dan harga tiap menu",
        "Tentukan promo pembuka yang tidak membakar margin",
      ],
    },
    {
      title: "Gerobak, Modal & HPP per Cup",
      subtitle: "Booth lipat, cooler box, sealer, dan titik impas harian",
      summary:
        "Modal kopi gerobakan habis di gerobak atau booth lipat, dispenser, cooler box, dan cup sealer — bukan di mesin espresso mahal. Bab ini merinci belanja awal, menghitung HPP per cup termasuk es dan cup, lalu menerjemahkannya jadi target cup per hari supaya titik mangkalmu terbukti layak.",
      documents: ["checklist-stok-sesi-mangkal"],
      checklist: [
        "Buat daftar belanja gerobak wajib vs menyusul",
        "Hitung HPP per cup dan BEP cup per hari pakai Kalkulator Untung",
        "Siapkan dana cadangan bahan dan es untuk 2 minggu pertama",
      ],
    },
    {
      title: "Bahan & Standar Rasa",
      subtitle: "Base kopi, susu, gula aren, dan takaran yang tidak berubah-ubah",
      summary:
        "Pembeli kembali karena rasa cup hari ini sama dengan kemarin. Bab ini membahas pilihan base kopi, susu dan krimer, gula aren cair, kualitas es batu, serta takaran standar per cup yang ditulis dan ditempel di gerobak supaya siapa pun yang meracik hasilnya sama.",
      documents: ["standar-racik-kopi-gerobak", "sop-kebersihan-es-susu"],
      checklist: [
        "Bandingkan harga kopi, susu, dan gula aren dari 2–3 supplier",
        "Tulis takaran standar tiap menu dalam mililiter dan gram",
        "Uji rasa menu andalan ke 10 calon pembeli di titik mangkal",
      ],
    },
    {
      title: "SOP Buka, Seduh & Tutup",
      subtitle: "Setup cepat, antrean rapi, stok es dan cup terkendali",
      summary:
        "Jam ramai kopi gerobakan pendek, jadi kecepatan setup dan meracik menentukan berapa cup terjual. Bab ini menyusun urutan buka gerobak, standar kebersihan, cara menangani antrean, pencatatan penjualan di kaki5, sampai rekap kas dan sisa bahan saat tutup.",
      documents: ["sop-buka-gerobak", "sop-kebersihan-es-susu", "checklist-stok-sesi-mangkal", "rekap-kas-waste-kopi"],
      checklist: [
        "Tulis urutan setup gerobak sampai siap jualan",
        "Tetapkan stok minimum es, cup, susu, dan base kopi per sesi",
        "Aktifkan kaki5 dan isi menu serta harga cup",
        "Biasakan rekap kas dan sisa bahan tiap tutup",
      ],
    },
    {
      title: "Jualan di Titik & Pesanan Kantor",
      subtitle: "Jadwal mangkal yang dikenal pembeli dan preorder WhatsApp",
      summary:
        "Pembeli gerobak datang karena tahu kamu mangkal di mana dan jam berapa. Bab ini mengatur jadwal mangkal yang konsisten, penanda gerobak yang mudah dikenali, serta pesanan WhatsApp untuk kantor dan rombongan olahraga yang mengisi jam sepi tanpa menambah titik.",
      documents: ["sop-antrean-preorder-kantor", "script-wa-kopi-gerobak"],
      checklist: [
        "Umumkan jadwal mangkal tetap di gerobak dan WhatsApp",
        "Siapkan format preorder untuk pesanan kantor/rombongan",
        "Catat sumber penjualan: titik mangkal atau preorder",
      ],
    },
    {
      title: "Catatan Titik, KPI & SDM",
      subtitle: "Cup per titik, waste susu-es, dan mengelola penjaga gerobak",
      summary:
        "Titik yang ramai belum tentu menguntungkan kalau waste susu dan esnya besar atau jam ramainya terlalu pendek. Bab ini membaca penjualan per titik dan per jam dari kaki5, menghitung waste, memberi patokan kapan bertahan, pindah jam, atau pindah titik, serta manajemen SDM gerobak: kapan memakai penjaga gerobak per sesi, pembagian tugasnya, upah per sesi dan bonus cup, pelatihan takaran standar, sampai serah terima kas dan stok bila penjaga berhenti. Alat kerjanya dokumen Rekap Kas, QRIS & Waste Harian Gerobak dan tiga dokumen SDM yang dirujuk bab ini.",
      sections: [
        {
          heading: "Manajemen SDM: penjaga gerobak per sesi",
          paragraphs: [
            "Kopi gerobakan dijual per sesi mangkal, jadi orangnya pun diatur per sesi — bukan karyawan harian penuh sejak awal. Pembagian perannya ditulis memakai dokumen Uraian Tugas & Pembagian Peran Kopi Gerobakan:",
          ],
          bullets: [
            "Pemilik memilih titik dan jadwal mangkal, belanja bahan, memegang kas/QRIS, dan menentukan menu serta harga cup.",
            "Penjaga gerobak per sesi melakukan setup sebelum jam ramai, meracik sesuai takaran standar, melayani antrean, mencatat penjualan di kaki5, dan rekap kas–waste saat tutup sesi.",
            "Penjaga tidak mengubah takaran, harga, atau promo tanpa persetujuan pemilik; rasa yang berubah-ubah adalah alasan pembeli tidak kembali.",
            "Sinyal waktunya memakai penjaga: dua titik/sesi tidak terpegang sendiri, preorder kantor sering ditolak, atau kamu kelelahan sampai setup sering terlambat.",
          ],
        },
        {
          heading: "Upah per sesi, pelatihan, penilaian & serah terima",
          bullets: [
            "Upah ditetapkan tertulis di dokumen Jadwal Kerja, Upah & Bonus Kopi Gerobakan: per sesi mangkal atau per hari dua sesi, masuk biaya tetap harian — titik yang cup-nya tidak menutup upah dan bahan harus dievaluasi jam/titiknya.",
            "Bonus dari ukuran yang bisa dicek: cup per sesi mencapai target titik itu, waste susu/es rendah, dan rekap kas–QRIS cocok tanpa selisih.",
            "Penjaga baru dilatih memakai Checklist Pelatihan, Penilaian & Serah Terima Kopi Gerobakan: standar racik, SOP buka–tutup gerobak, kebersihan es dan susu, antrean/preorder, dan rekap kas harian.",
            "Penilaian per sesi: cup terjual, waste, selisih kas, ketepatan setup sebelum jam ramai, dan komplain rasa. Bila penjaga berhenti, kas dan stok direkap bersama, akses QRIS/kaki5 diganti kata sandinya, dan upah sesi terakhir dicatat.",
          ],
          note: "Dokumen yang dipakai di bab ini: Rekap Kas, QRIS & Waste Harian Gerobak, Uraian Tugas & Pembagian Peran Kopi Gerobakan, Jadwal Kerja, Upah & Bonus Kopi Gerobakan, dan Checklist Pelatihan, Penilaian & Serah Terima Kopi Gerobakan.",
        },
      ],
      documents: ["rekap-kas-waste-kopi", "uraian-tugas-kopi-gerobak", "jadwal-upah-kopi-gerobak", "pelatihan-penilaian-serah-terima-kopi-gerobak"],
      checklist: [
        "Catat cup terjual per titik dan per sesi mangkal",
        "Hitung waste susu, es, dan cup tiap minggu",
        "Review titik terlemah dan putuskan pindah jam atau pindah titik",
        "Susun pembagian peran, jadwal sesi & upah penjaga memakai dokumen SDM bab ini",
      ],
    },
    {
      title: "30 Hari Pertama & Rencana Hujan",
      subtitle: "Uji titik, target cup, dan cadangan saat cuaca buruk",
      summary:
        "Sebulan pertama adalah masa uji titik, bukan masa membuktikan menu. Bab penutup ini menyusun target cup bertahap, rencana cadangan saat hujan berkepanjangan atau titik ditutup, dan batas waktu evaluasi sebelum modal tambahan dikeluarkan untuk gerobak kedua.",
      documents: ["catatan-titik-jam-ramai"],
      checklist: [
        "Tulis target cup per hari untuk minggu 1–4",
        "Siapkan titik dan jadwal cadangan untuk musim hujan",
        "Tentukan batas rugi sebelum titik dievaluasi ulang",
      ],
    },
  ],
  "laundry-kiloan": [
    {
      title: "Pasar & Radius Layanan",
      subtitle: "Kos, kontrakan, dan keluarga sibuk dalam radius 1–2 km",
      summary:
        "Laundry kiloan hidup dari pelanggan berulang di radius dekat: penghuni kos dan kontrakan, keluarga sibuk, dan usaha kecil yang butuh cucian bersih tepat waktu. Bab ini memetakan kepadatan calon pelanggan, harga pesaing per kilo, dan celah layanan seperti antar-jemput atau ekspres.",
      documents: ["formulir-pelanggan-member-laundry", "script-wa-laundry"],
      checklist: [
        "Petakan kos, kontrakan, dan perumahan dalam radius 2 km",
        "Daftar pesaing laundry beserta harga kiloan dan ekspresnya",
        "Tanya 10 calon pelanggan soal frekuensi dan keluhan laundry lama",
      ],
    },
    {
      title: "Lokasi, Air & Listrik",
      subtitle: "Sewa tempat, debit air, daya listrik, dan pembuangan",
      summary:
        "Laundry gagal sering bukan karena sepi, tapi karena air kecil, listrik tidak kuat, atau biaya sewa memakan margin. Bab ini mengecek kelayakan lokasi sebelum tanda tangan sewa: debit dan kualitas air, daya listrik untuk mesin dan pengering, drainase, serta aturan lingkungan setempat.",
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
      documents: ["formulir-pelanggan-member-laundry", "script-wa-laundry"],
      checklist: [
        "Tetapkan harga reguler, ekspres, dan layanan satuan",
        "Tulis minimal kilo, tarif antar-jemput, dan radius gratis antar",
        "Susun aturan garansi dan batas tanggung jawab cucian",
      ],
    },
    {
      title: "Mesin, Modal & Biaya per Kilo",
      subtitle: "Kapasitas cuci-kering dan HPP utilitas yang sering bocor",
      summary:
        "Modal laundry terkonsentrasi di mesin cuci, pengering, dan setrika uap, sementara biaya jalanannya habis di air, listrik, deterjen, dan gas. Bab ini menghitung kapasitas kilo per hari dari mesin yang dipilih dan biaya per kilo supaya harga jual tidak sekadar meniru pesaing.",
      documents: ["perawatan-mesin-utilitas-laundry"],
      checklist: [
        "Hitung kapasitas cuci dan kering per hari dari mesin pilihan",
        "Hitung biaya air, listrik, deterjen, dan gas per kilo",
        "Pisahkan mesin wajib dari tambahan yang menunggu order stabil",
      ],
    },
    {
      title: "Penerimaan & Penandaan",
      subtitle: "Timbang di depan pelanggan, tag pakaian, dan nota yang jelas",
      summary:
        "Sengketa laundry hampir selalu mulai di meja penerimaan: berat dipersoalkan, pakaian tertukar, atau noda lama diklaim baru. Bab ini menyusun cara menimbang di depan pelanggan, memberi tag tiap pakaian, mencatat kondisi khusus, dan menerbitkan nota dari aplikasi Laundry.",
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
      documents: ["sop-packing-rak-siap-ambil", "catatan-pakaian-bermasalah"],
      checklist: [
        "Buat format label packing: nama, tanggal masuk, tanggal selesai",
        "Susun rak berdasarkan tanggal selesai dan status bayar",
        "Tulis langkah serah terima dan penanganan komplain di tempat",
      ],
    },
    {
      title: "Antar-Jemput & Pelanggan Berulang",
      subtitle: "Rute jemput, jadwal WhatsApp, dan langganan kos",
      summary:
        "Antar-jemput memperluas radius tanpa membuka cabang, asal rutenya terjadwal dan tidak memakan jam produksi. Bab ini mengatur jadwal jemput per area, format order WhatsApp, penawaran langganan untuk kos dan keluarga, serta cara menjaga pelanggan tetap kembali tiap minggu.",
      documents: ["sop-antar-jemput-laundry", "script-wa-laundry"],
      checklist: [
        "Buat jadwal dan rute antar-jemput per area",
        "Siapkan format order WhatsApp: nama, alamat, estimasi kilo",
        "Tawarkan paket langganan ke 10 pelanggan pertama",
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
      documents: ["perawatan-mesin-utilitas-laundry"],
      checklist: [
        "Buat jadwal bersihkan filter dan servis berkala tiap mesin",
        "Catat biaya air dan listrik per kilo tiap bulan",
        "Siapkan dana cadangan perbaikan mesin",
      ],
    },
    {
      title: "Target 90 Hari & Ekspansi Kapasitas",
      subtitle: "BEP kilo per hari, KPI layanan, dan kapan tambah mesin",
      summary:
        "Tiga bulan pertama membuktikan apakah volume kilo dan ketepatan waktu cukup menutup sewa dan utilitas. Bab penutup ini menyusun target bertahap, KPI mingguan seperti kilo per hari dan komplain, serta patokan data untuk menambah mesin, karyawan, atau jam operasional.",
      documents: ["catatan-pakaian-bermasalah"],
      checklist: [
        "Tulis target kilo per hari 30/60/90 hari",
        "Review KPI: kilo masuk, tepat waktu, komplain, dan biaya per kilo",
        "Tentukan patokan data sebelum menambah mesin atau karyawan",
      ],
    },
  ],
  "toko-kelontong": [
    {
      title: "Pasar Sekitar & Kebutuhan Harian",
      subtitle: "Warga sekitar, jam belanja, dan celah dari minimarket",
      summary:
        "Toko kelontong menjual kedekatan: kebutuhan harian yang dicari warga tanpa mau jauh-jauh ke minimarket. Bab ini memetakan warga dan jam belanja di sekitar lokasi, barang yang paling sering dicari, serta celah layanan seperti antar sekitar, gas, dan galon.",
      documents: ["script-wa-kelontong"],
      checklist: [
        "Petakan rumah, kos, dan usaha kecil di sekitar lokasi toko",
        "Daftar pesaing warung dan minimarket beserta jam bukanya",
        "Tanya warga barang apa yang paling sering mereka cari mendadak",
      ],
    },
    {
      title: "Susunan Barang & Rak",
      subtitle: "Kategori cepat berputar, barang pancingan, dan layout toko",
      summary:
        "Rak yang penuh belum tentu menghasilkan: yang penting barang cepat berputar mudah ditemukan dan barang lambat tidak mengunci modal. Bab ini menyusun kategori awal, barang pancingan yang menarik orang masuk, dan layout rak serta etalase untuk toko kecil.",
      documents: ["standar-display-label-harga"],
      checklist: [
        "Tentukan kategori awal dan barang andalan tiap kategori",
        "Susun layout rak: barang harian di jalur yang mudah dijangkau",
        "Tandai barang pancingan dan barang margin tinggi",
      ],
    },
    {
      title: "Modal Stok & Harga Jual",
      subtitle: "Belanja stok bertahap dan margin berbeda per kategori",
      summary:
        "Modal toko kelontong habis di stok, jadi belanja awal harus bertahap mengikuti perputaran, bukan memenuhi rak. Bab ini membagi modal per kategori, menetapkan margin berbeda untuk sembako dan barang lain, serta harga yang tetap bersaing tanpa perang harga.",
      documents: ["kartu-stok-opname-kelontong"],
      checklist: [
        "Bagi modal stok awal per kategori barang",
        "Tetapkan margin target per kategori dan harga barang andalan",
        "Hitung omzet harian minimum untuk menutup biaya toko",
      ],
    },
    {
      title: "Supplier, Tempo & Kulakan",
      subtitle: "Grosir, distributor, jadwal kulakan, dan cek harga berkala",
      summary:
        "Selisih harga kulakan menentukan untung toko yang marginnya tipis. Bab ini membandingkan grosir dan distributor, mengatur jadwal kulakan supaya ongkos transport tidak memakan selisih, memanfaatkan tempo pembayaran dengan hati-hati, dan mengecek harga secara berkala.",
      documents: ["sop-terima-barang-supplier", "formulir-retur-supplier"],
      checklist: [
        "Bandingkan harga barang andalan di 2–3 grosir/distributor",
        "Buat jadwal kulakan dan daftar belanja tetap per supplier",
        "Catat syarat tempo dan batas utang supplier yang aman",
      ],
    },
    {
      title: "Penerimaan & Stok Minimum",
      subtitle: "Cek nota, FIFO barang kedaluwarsa, dan stok pengaman",
      summary:
        "Kebocoran toko sering mulai dari barang masuk yang tidak dicek dan stok kedaluwarsa yang menumpuk di belakang rak. Bab ini menyusun cara menerima barang dari supplier, rotasi first-in-first-out, dan stok minimum barang andalan supaya rak tidak kosong di jam ramai.",
      documents: ["sop-terima-barang-supplier", "standar-display-label-harga", "kartu-stok-opname-kelontong"],
      checklist: [
        "Buat langkah cek barang masuk terhadap nota supplier",
        "Susun rotasi FIFO dan jadwal cek tanggal kedaluwarsa",
        "Tetapkan stok minimum barang andalan di aplikasi Retail",
      ],
    },
    {
      title: "Kasir, Piutang & Kebocoran",
      subtitle: "Pencatatan kas, utang tetangga, retur, dan selisih stok",
      summary:
        "Toko kelontong bocor lewat piutang yang tidak tercatat, kembalian yang keliru, dan stok yang hilang tanpa ketahuan. Bab ini mengatur kasir dan rekap kas di aplikasi Retail, batas dan catatan piutang tetangga, penanganan retur, serta stok opname berkala.",
      documents: ["sop-buka-tutup-toko", "buku-piutang-pelanggan", "rekap-kas-selisih-toko"],
      checklist: [
        "Aktifkan aplikasi Retail dan isi stok serta harga awal",
        "Tetapkan batas piutang per pelanggan dan cara mencatatnya",
        "Buat jadwal stok opname barang andalan",
        "Biasakan rekap kas tiap tutup toko",
      ],
    },
    {
      title: "Layanan Antar & Pelanggan Tetangga",
      subtitle: "Order WhatsApp, titipan, jam buka, gas dan galon",
      summary:
        "Kedekatan adalah keunggulan toko kelontong atas minimarket: antar ke rumah sekitar, menerima titipan, dan buka di jam warga butuh. Bab ini mengatur layanan antar dan order WhatsApp tanpa mengganggu kasir, serta peran gas dan galon sebagai penarik pelanggan.",
      documents: ["script-wa-kelontong", "sop-buka-tutup-toko"],
      checklist: [
        "Tentukan radius dan minimal belanja layanan antar",
        "Siapkan format order WhatsApp untuk warga sekitar",
        "Putuskan jam buka berdasarkan jam belanja warga",
      ],
    },
    {
      title: "Laporan Perputaran, KPI & SDM",
      subtitle: "Barang laris, stok mati, kas mingguan, dan mengelola penjaga toko",
      summary:
        "Data penjualan menunjukkan barang mana yang benar-benar berputar dan mana yang hanya memenuhi rak. Bab ini membaca laporan aplikasi Retail tiap minggu — barang terlaris, stok mati, margin per kategori, dan piutang berjalan — lalu mengubahnya jadi keputusan kulakan berikutnya. Di bab yang sama dibahas manajemen SDM toko: kapan memakai penjaga toko/kasir shift, pembagian tugas dan batas piutang yang boleh ia berikan, upah dan bonus ketepatan kas-stok, pelatihan kasir dan FIFO, sampai serah terima kas, piutang, dan stok bila penjaga berhenti. Alat kerjanya dokumen Rekap Kas & Selisih Harian Toko dan tiga dokumen SDM yang dirujuk bab ini.",
      sections: [
        {
          heading: "Manajemen SDM: penjaga toko adalah pemegang kepercayaan",
          paragraphs: [
            "Toko kelontong yang dijaga orang lain bocor bukan di rak, tapi di kas, piutang, dan stok yang tidak tercatat. Karena itu pembagian peran dan batas wewenangnya ditulis memakai dokumen Uraian Tugas & Pembagian Peran Toko Kelontong Modern:",
          ],
          bullets: [
            "Pemilik menentukan kategori dan harga, kulakan, batas piutang, dan membaca laporan perputaran mingguan.",
            "Penjaga toko/kasir shift melayani pembeli, menjalankan kasir Retail, menjaga display dan label harga, mencatat piutang sesuai batas, dan rekap kas tiap tutup shift.",
            "Helper kulakan & antar membantu menerima barang supplier, menyusun rak FIFO, stok opname, dan mengantar order warga.",
            "Penjaga tidak memberi piutang di atas batas, mengubah harga, atau mengambil barang untuk pribadi tanpa dicatat sebagai pembelian — tiga aturan ini ditulis, bukan dihafalkan.",
          ],
        },
        {
          heading: "Shift, upah, pelatihan, penilaian & serah terima",
          bullets: [
            "Jadwal shift dan upah ditulis di dokumen Jadwal Kerja, Upah & Bonus Toko Kelontong Modern; upah adalah biaya tetap yang harus ditutup omzet harian minimum bersama sewa dan utilitas.",
            "Bonus dari ukuran yang bisa dicek: rekap kas cocok, stok opname barang andalan sesuai catatan, piutang tercatat rapi, dan rak serta label harga terjaga.",
            "Penjaga baru dilatih memakai Checklist Pelatihan, Penilaian & Serah Terima Toko Kelontong Modern: SOP buka–tutup toko, kasir Retail, display dan FIFO, terima barang supplier, dan buku piutang.",
            "Penilaian per shift: selisih kas, kesesuaian stok opname, piutang tercatat dan tertagih, barang kedaluwarsa yang ditemukan, dan komplain pembeli.",
            "Bila penjaga berhenti, kas dan buku piutang dihitung bersama, stok barang andalan diopname, kunci toko dikembalikan, dan akses aplikasi Retail diganti kata sandinya.",
          ],
          note: "Dokumen yang dipakai di bab ini: Rekap Kas & Selisih Harian Toko, Uraian Tugas & Pembagian Peran Toko Kelontong Modern, Jadwal Kerja, Upah & Bonus Toko Kelontong Modern, dan Checklist Pelatihan, Penilaian & Serah Terima Toko Kelontong Modern.",
        },
      ],
      documents: ["rekap-kas-selisih-toko", "uraian-tugas-kelontong", "jadwal-upah-kelontong", "pelatihan-penilaian-serah-terima-kelontong"],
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
      documents: ["kartu-stok-opname-kelontong"],
      checklist: [
        "Tulis target omzet harian 30/60/90 hari",
        "Tentukan syarat data sebelum menambah kategori barang",
        "Tetapkan batas nilai stok mati sebelum evaluasi ulang",
      ],
    },
  ],
  "rosok-lapak": [
    {
      title: "Peta Barang & Harga Pengepul",
      subtitle: "Jenis barang bernilai dan selisih harga beli–jualnya",
      summary:
        "Usaha rosok untung dari selisih harga beli di lapak dan harga jual ke pengepul besar, per jenis barang. Bab ini memetakan jenis yang bernilai di daerahmu — besi, kardus, plastik, botol, logam campuran — dan harga pengepul terbaru sebagai patokan harga beli ke warga.",
      documents: ["papan-harga-beli-rosok", "formulir-jual-pengepul"],
      checklist: [
        "Daftar jenis barang yang diterima pengepul besar terdekat",
        "Catat harga jual ke pengepul per jenis barang",
        "Tetapkan harga beli awal per jenis dengan selisih yang aman",
      ],
    },
    {
      title: "Lapak, Timbangan & Modal Tunai",
      subtitle: "Lokasi, bak pilah, keamanan stok, dan uang beli harian",
      summary:
        "Lapak rosok butuh tempat yang mudah dijangkau penjual, ruang memilah dan menyimpan per jenis, timbangan yang akurat, dan modal tunai yang siap setiap hari. Bab ini menyusun kebutuhan lapak awal dan besarnya modal berputar supaya kamu tidak kehabisan uang saat barang bagus datang.",
      documents: ["catatan-modal-tunai-rosok", "sop-simpan-keselamatan-lapak"],
      checklist: [
        "Pilih lokasi lapak yang mudah dijangkau warga dan kendaraan angkut",
        "Siapkan timbangan, bak pilah, karung, dan alat potong dasar",
        "Hitung modal tunai harian untuk membeli barang",
      ],
    },
    {
      title: "Sumber Barang & Jemput Bola",
      subtitle: "Warga, bengkel, warung, dan rute jemput yang terjadwal",
      summary:
        "Barang tidak datang sendiri: pemasok tetap seperti bengkel, warung, kantor, dan warga yang rutin bersih-bersih adalah sumber volume. Bab ini memetakan sumber barang di sekitar lapak, menyusun rute dan jadwal jemput, serta cara menjaga pemasok tetap menjual ke lapakmu.",
      documents: ["script-wa-rosok", "formulir-nasabah-bank-sampah"],
      checklist: [
        "Petakan bengkel, warung, dan usaha penghasil barang bekas sekitar",
        "Buat rute dan jadwal jemput barang per area",
        "Catat pemasok tetap beserta jenis dan volume biasanya",
      ],
    },
    {
      title: "Pilah & Nilai per Jenis",
      subtitle: "Grade besi, plastik, kardus, dan logam yang menentukan harga",
      summary:
        "Barang campuran dihargai murah; barang terpilah bersih dihargai jauh lebih baik. Bab ini membahas cara memilah dan menilai tiap jenis — termasuk kontaminasi yang menurunkan harga, barang yang harus ditolak, dan pemadatan sederhana yang menghemat ongkos angkut.",
      documents: ["standar-pilah-rosok"],
      checklist: [
        "Buat patokan grade dan harga untuk tiap jenis barang",
        "Tulis daftar barang yang ditolak atau dihargai rendah",
        "Susun area pilah per jenis supaya tidak tercampur lagi",
        "Uji pilah satu muatan campuran dan hitung nilai akhirnya",
      ],
    },
    {
      title: "Timbang Transparan & Catatan Masuk",
      subtitle: "Kalibrasi timbangan, nota beli, dan asal barang",
      summary:
        "Kepercayaan penjual dibangun di timbangan: berat yang terlihat, harga per kilo yang jelas, dan nota yang rapi. Bab ini mengatur cara menimbang di depan penjual, mencatat barang masuk di aplikasi Rosok, dan menanyakan asal barang yang mencurigakan sebelum dibeli.",
      documents: ["sop-terima-timbang-rosok", "papan-harga-beli-rosok"],
      checklist: [
        "Kalibrasi dan uji timbangan dengan beban patokan",
        "Buat format nota beli: jenis, berat, harga per kilo, total",
        "Aktifkan aplikasi Rosok dan isi harga beli per jenis",
      ],
    },
    {
      title: "Simpan, Padatkan & Jual ke Pengepul",
      subtitle: "Stok maksimum, ongkos angkut, dan timing harga",
      summary:
        "Stok yang menumpuk terlalu lama mengunci modal dan berisiko turun harga. Bab ini mengatur batas stok per jenis sebelum diangkut, cara memadatkan dan memuat barang, negosiasi dengan pengepul, serta membaca kapan menjual sekarang lebih baik daripada menunggu harga naik.",
      documents: ["sop-simpan-keselamatan-lapak", "formulir-jual-pengepul"],
      checklist: [
        "Tetapkan stok maksimum per jenis sebelum dijual ke pengepul",
        "Bandingkan harga dan syarat angkut 2 pengepul besar",
        "Catat selisih harga beli–jual tiap penjualan ke pengepul",
      ],
    },
    {
      title: "Kas, Risiko, Keamanan & SDM Lapak",
      subtitle: "Modal berputar, barang curian, APD, dan mengelola pekerja lapak",
      summary:
        "Risiko rosok bukan cuma harga turun: barang curian yang ikut terbeli, kecelakaan kerja saat memotong besi, dan tumpukan kardus-plastik yang mudah terbakar. Bab ini mengatur pengendalian kas harian, penolakan barang mencurigakan, alat pelindung diri, dan keamanan lapak, sekaligus manajemen SDM-nya: pembagian peran penimbang–pekerja pilah–pekerja angkut/jemput, upah per hari atau per kilo pilah bersih, pelatihan grade dan keselamatan, penilaian dari kilo terpilah dan selisih timbangan, sampai serah terima stok dan modal tunai bila pekerja berhenti. Alat kerjanya dokumen Catatan Modal Tunai & Pembelian Harian dan tiga dokumen SDM yang dirujuk bab ini.",
      sections: [
        {
          heading: "Manajemen SDM: orang lapak menentukan grade dan keselamatan",
          paragraphs: [
            "Nilai barang rosok ditentukan tangan yang memilah dan kejujuran yang menimbang. Pembagian perannya ditulis memakai dokumen Uraian Tugas & Pembagian Peran Agen Rosok & Bank Sampah:",
          ],
          bullets: [
            "Pemilik/penimbang utama menentukan harga beli dari harga pengepul, memegang modal tunai, menimbang dan membayar penjual, dan memutuskan kapan menjual ke pengepul.",
            "Pekerja pilah memilah per kategori dan grade, memisahkan kontaminasi, memadatkan kardus/plastik, dan menjaga stok per jenis tidak tercampur lagi.",
            "Pekerja angkut & jemput menjalankan rute ke bengkel/warung/warga dan bongkar muat penjualan ke pengepul; admin bank sampah mencatat setoran dan saldo nasabah bila ada.",
            "Pekerja tidak membeli di luar harga papan dan tidak menerima barang yang asal-usulnya mencurigakan — aturan ini melindungi lapak dari barang curian.",
          ],
        },
        {
          heading: "Upah, pelatihan, penilaian & serah terima",
          bullets: [
            "Upah ditulis di dokumen Jadwal Kerja, Upah & Bonus Agen Rosok & Bank Sampah: harian atau per kilo terpilah bersih, supaya kecepatan memilah tidak menurunkan grade dan harga jual ke pengepul.",
            "Bonus dari ukuran yang bisa dicek: kilo terpilah bersih mencapai target, selisih timbangan dengan pengepul kecil, tidak ada kecelakaan kerja, dan tidak ada komplain timbangan dari penjual.",
            "Pekerja baru dilatih memakai Checklist Pelatihan, Penilaian & Serah Terima Agen Rosok & Bank Sampah: standar pilah per kategori, SOP terima dan timbang, keselamatan lapak dan APD, papan harga beli, dan formulir nasabah bank sampah.",
            "Pekerjaan potong besi dan angkut berat tidak dikerjakan sendirian; penilaian mencakup kilo terpilah, kontaminasi yang ditemukan pengepul, kepatuhan APD, dan komplain penjual.",
            "Bila pekerja berhenti, stok per jenis dan titipan nasabah dihitung bersama, modal tunai direkap, kunci dan alat dikembalikan, dan upah terakhir dicatat tanda terimanya.",
          ],
          note: "Dokumen yang dipakai di bab ini: Catatan Modal Tunai & Pembelian Harian, Uraian Tugas & Pembagian Peran Agen Rosok & Bank Sampah, Jadwal Kerja, Upah & Bonus Agen Rosok & Bank Sampah, dan Checklist Pelatihan, Penilaian & Serah Terima Agen Rosok & Bank Sampah.",
        },
      ],
      documents: ["catatan-modal-tunai-rosok", "uraian-tugas-rosok", "jadwal-upah-rosok", "pelatihan-penilaian-serah-terima-rosok"],
      checklist: [
        "Buat rekap kas beli–jual harian dan pisahkan modal tunai",
        "Tulis aturan menolak barang yang asal-usulnya mencurigakan",
        "Siapkan APD dasar dan penataan stok yang aman dari api",
        "Tentukan batas stok saat harga pengepul sedang turun",
        "Susun pembagian peran, jadwal & upah pekerja memakai dokumen SDM bab ini",
      ],
    },
    {
      title: "Target 90 Hari & Naik Kelas",
      subtitle: "Kilo per hari, margin per kilo, dan pemasok tetap",
      summary:
        "Tiga bulan pertama membuktikan volume dan selisih harga cukup menghidupi lapak. Bab penutup ini menyusun target kilo per hari, membaca margin per kilo per jenis, dan patokan data untuk naik kelas: kendaraan sendiri, lapak lebih besar, atau langsung menjual ke pabrik.",
      documents: ["formulir-jual-pengepul", "formulir-nasabah-bank-sampah"],
      checklist: [
        "Tulis target kilo masuk per hari 30/60/90 hari",
        "Review margin per kilo dan jenis barang paling menguntungkan",
        "Tentukan patokan data sebelum investasi kendaraan atau lapak baru",
      ],
    },
  ],
};

/* Alasan jumlah bab tiap blueprint, ditampilkan di halaman detail supaya
   pembaca tahu strukturnya memang mengikuti konteks usahanya. */
export const CHAPTER_RATIONALE: Record<BlueprintSlug, string> = {
  "snack-box-rumahan":
    "10 bab karena pesanan paket perlu riset acara, susunan paket, kapasitas dapur, keamanan pangan, mengelola helper, dan rekomendasi final dari worksheet-mu. Tiap bab yang butuh dokumen merujuk dokumen panduannya, jadi blueprint ini sistem panduan menjalankan usaha, bukan sekadar bacaan.",
  "dimsum-frozen":
    "9 bab karena satu produksi melayani dua jalur — kukus siap makan dan frozen reseller — jadi rantai dingin, harga dua jalur, dan helper batch dibahas khusus. Tiap bab yang butuh dokumen merujuk dokumen panduannya, jadi blueprint ini sistem panduan menjalankan usaha, bukan sekadar bacaan.",
  "kopi-gerobak":
    "8 bab karena menunya ramping; penentunya titik mangkal, jam ramai, rasa cup yang konsisten, dan penjaga gerobak per sesi. Tiap bab yang butuh dokumen merujuk dokumen panduannya, jadi blueprint ini sistem panduan menjalankan usaha, bukan sekadar bacaan.",
  "laundry-kiloan":
    "11 bab karena lokasi, air-listrik, alur pakaian, kualitas, antar-jemput, manajemen SDM karyawan, dan perawatan mesin masing-masing bisa jadi sumber bocor. Tiap bab yang butuh dokumen merujuk dokumen panduannya, jadi blueprint ini sistem panduan menjalankan usaha, bukan sekadar bacaan.",
  "toko-kelontong":
    "9 bab karena fokusnya perputaran stok, harga per kategori, supplier, piutang, kebocoran kas, dan penjaga toko yang memegang kepercayaan itu. Tiap bab yang butuh dokumen merujuk dokumen panduannya, jadi blueprint ini sistem panduan menjalankan usaha, bukan sekadar bacaan.",
  "ayam-geprek-rumahan":
    "9 bab karena satu dapur melayani dua jualan — geprek sambal bawang dan crispy polos — jadi level pedas terukur, batch mengikuti jam makan, keamanan pangan ayam, dan helper dapur dibahas khusus. Tiap bab yang butuh dokumen merujuk dokumen panduannya, jadi blueprint ini sistem panduan menjalankan usaha, bukan sekadar bacaan.",
  "es-teh-jumbo":
    "9 bab karena usaha volume ini ditentukan titik jualan dan jam haus, takaran biang dan sirup yang konsisten, stok bahan yang berputar cepat, kebersihan air dan es, dan penjaga gerobak yang memegang takaran serta kas. Tiap bab yang butuh dokumen merujuk dokumen panduannya, jadi blueprint ini sistem panduan menjalankan usaha, bukan sekadar bacaan.",
  "rosok-lapak":
    "8 bab karena inti bisnisnya memilah, menimbang transparan, menjaga modal tunai, mengelola pekerja lapak, dan menjual ke pengepul pada harga yang tepat. Tiap bab yang butuh dokumen merujuk dokumen panduannya, jadi blueprint ini sistem panduan menjalankan usaha, bukan sekadar bacaan.",
};
