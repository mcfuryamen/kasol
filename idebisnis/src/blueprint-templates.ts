import type { BlueprintSlug } from "./blueprint-chapters";
import { DIMSUM_SOP_DOCUMENTS } from "./dimsum-sop";
import { KOPI_SOP_DOCUMENTS } from "./kopi-sop";
import { LAUNDRY_TEMPLATE_DOCUMENTS } from "./laundry-sop";
import { KELONTONG_SOP_DOCUMENTS } from "./kelontong-sop";
import { ROSOK_SOP_DOCUMENTS } from "./rosok-sop";
import { AYAM_GEPREK_TEMPLATES } from "./ayam-geprek-draft";
import { ES_TEH_JUMBO_SOP_DOCUMENTS } from "./es-teh-jumbo-draft";
import { cmsOverrideFor } from "./cms-content";

/* Template SOP & dokumen operasional paket Blueprint + Aplikasi +
   Template SOP (keputusan pemilik 2026-12-11): isinya dokumen kerja
   di luar aplikasi bundle, dan tiap blueprint punya set dokumennya
   sendiri mengikuti cara usaha itu berjalan — bukan satu template
   umum untuk semua bisnis. Inti proyeknya sistem panduan
   (guidelines) menjalankan bisnis: bab materi menjelaskan urutan
   dan alasannya, lalu merujuk dokumen yang dipakai untuk
   menjalankannya (rujukan per bab ada di field `documents` tiap bab
   di blueprint-chapters.ts / snack-box-content.ts). Karena itu set
   dokumen tiap blueprint dilengkapi dokumen SDM khusus konteks
   usahanya (uraian tugas, jadwal & upah, pelatihan–penilaian–serah
   terima) yang dibahas di bab manajemen/operasional blueprint itu.
   Dokumen dibuka di web sesudah pesanan
   paket template terverifikasi di Control; dokumen pertama tiap
   blueprint terbuka sebagai contoh. Placeholder {{nama_usaha}},
   {{wa}}, {{alamat}}, dan {{jam_operasional}} diisi dari panel
   personalisasi halaman template. Semua dokumen mengikuti satu
   standar tampilan (keputusan pemilik 2026-12-11): kop nomor
   dokumen + kategori, Tujuan dokumen, Kapan dipakai, bagian
   bernomor 1, 2, ... dan poin bertingkat 1.1, 1.2, ... — di
   pembaca web, salin teks, dan unduhan PDF (template-pdf.ts). */

export interface TemplateSection {
  heading: string;
  items: string[];
}

export interface TemplateDocument {
  id: string;
  category: string;
  title: string;
  purpose: string;
  useWhen: string;
  sections: TemplateSection[];
}

export interface BlueprintTemplateSet {
  headline: string;
  /* intro = coreIntro + sdmIntro, dipakai utuh di halaman
     perpustakaan template. Detail blueprint menyusun ulang kedua
     bagian ini ke dalam narasi deskripsi Isi Blueprint di atas
     tab Materi/Template, jadi keduanya diekspos terpisah. */
  intro: string;
  coreIntro: string;
  sdmIntro: string;
  documents: TemplateDocument[];
}

const BASE_BLUEPRINT_TEMPLATES: Record<
  BlueprintSlug,
  Omit<BlueprintTemplateSet, "coreIntro" | "sdmIntro">
> = {
  "snack-box-rumahan": {
    headline: "Dokumen dapur pesanan, dari DP sampai box tiba",
    intro:
      "Set dokumen Snack Box mengikuti alur pesanan acara: terima order dan DP, belanja bahan per pesanan, produksi per batch, pengemasan, pengantaran, sampai menangani komplain. Ini dokumen operasional di luar kaki5 — menu dan pesanan di aplikasi tetap kamu isi sendiri.",
    documents: [
      {
        id: "sop-terima-pesanan-dp",
        category: "SOP pesanan",
        title: "SOP Terima Pesanan & DP Snack Box",
        purpose:
          "Memastikan setiap pesanan acara tercatat lengkap dan tidak diproduksi sebelum DP masuk, supaya dapur tidak menanggung risiko pembatalan mendadak.",
        useWhen: "Dipakai setiap ada pesanan masuk lewat WhatsApp, telepon, atau datang langsung.",
        sections: [
          {
            heading: "Urutan terima pesanan",
            items: [
              "Sapa pelanggan atas nama {{nama_usaha}}, tanyakan tanggal acara, jam box harus tiba, jumlah box, dan alamat pengantaran sebelum menawarkan paket.",
              "Cek kapasitas produksi tanggal itu di catatan pesanan; tolak atau tawarkan jam lain bila kuota box hari itu sudah penuh.",
              "Sebutkan paket yang tersedia, isi box, harga per box, minimal order, dan ongkir ke alamat pelanggan secara tertulis di WhatsApp.",
              "Minta DP sesuai aturanmu (tulis persennya di sini: ____%) sebelum belanja bahan; pesanan baru dikunci sesudah bukti transfer diterima.",
              "Kirim ringkasan pesanan tertulis dan minta pelanggan membalas setuju; ringkasan itu yang jadi patokan produksi.",
              "H-1 kirim konfirmasi ulang: jumlah box, jam tiba, alamat, sisa pembayaran, dan nama penerima di lokasi.",
            ],
          },
          {
            heading: "Aturan yang ditulis ke pelanggan",
            items: [
              "Perubahan jumlah/isi terakhir diterima H-____ jam sebelum produksi; sesudah itu mengikuti kesediaan dapur.",
              "Pembatalan sesudah DP dan belanja bahan: DP dipakai menutup bahan yang sudah dibeli sesuai kesepakatan awal.",
              "Sisa pembayaran dilunasi saat box diterima, kecuali pelanggan rutin yang sudah disepakati temponya.",
              "Catatan alergi atau pantangan makanan wajib disampaikan saat pesan, bukan saat pengantaran.",
            ],
          },
        ],
      },
      {
        id: "formulir-pesanan-snack-box",
        category: "Formulir",
        title: "Formulir Pesanan Snack Box",
        purpose:
          "Satu format isian untuk semua pesanan acara supaya tidak ada detail yang tercecer di chat: isi box, jam tiba, penerima, dan status DP.",
        useWhen: "Diisi untuk setiap pesanan dan ditempel di dapur pada hari produksi.",
        sections: [
          {
            heading: "Isian pesanan",
            items: [
              "Nama pemesan / instansi: __________________  No. WA: __________________",
              "Tanggal acara: ____________  Jam box tiba: ____________  Jumlah box: ________",
              "Paket dipilih: __________________  Isi per box: ______________________________",
              "Harga per box: Rp____________  Ongkir: Rp____________  Total: Rp____________",
              "DP diterima: Rp____________ tanggal ____________  Sisa: Rp____________",
              "Alamat antar + patokan: ______________________________________________________",
              "Nama penerima di lokasi + no. HP: ____________________________________________",
              "Catatan khusus (alergi, tanpa pedas, ucapan di box, dll.): ______________________",
            ],
          },
          {
            heading: "Cek sebelum produksi",
            items: [
              "DP sudah masuk dan bukti tersimpan.",
              "Jumlah box dan isi sesuai ringkasan yang disetujui pelanggan.",
              "Bahan dan kemasan untuk pesanan ini sudah dibelanja / tersedia di stok.",
              "Jadwal produksi dan jam berangkat antar sudah ditentukan.",
            ],
          },
        ],
      },
      {
        id: "sop-produksi-batch-snack-box",
        category: "SOP produksi",
        title: "SOP Produksi Snack Box per Batch Pesanan",
        purpose:
          "Mengatur urutan produksi dari bahan mentah sampai box tertutup berdasarkan jam tiba, supaya kue basah tidak dibuat terlalu awal dan tidak terlambat.",
        useWhen: "Dipakai setiap hari produksi, dihitung mundur dari jam box harus tiba.",
        sections: [
          {
            heading: "Hitung mundur dari jam tiba",
            items: [
              "Tulis jam tiba, lalu tentukan jam berangkat antar, jam selesai packing, dan jam mulai produksi tiap item.",
              "Item yang tahan lama (kue kering, agar-agar cup) dibuat lebih dulu; gorengan dan kue basah dibuat paling akhir mendekati packing.",
              "Siapkan semua bahan dan kemasan per pesanan sebelum kompor menyala (mise en place), pisahkan per pesanan bila ada dua acara di hari yang sama.",
              "Produksi mengikuti resep gram yang sudah dikunci; perubahan takaran hanya boleh dicatat sebagai uji resep, bukan di pesanan pelanggan.",
              "Cicip satu pcs dari tiap batch; batch yang rasanya meleset tidak masuk box pelanggan.",
            ],
          },
          {
            heading: "Standar hasil sebelum packing",
            items: [
              "Ukuran dan berat tiap item seragam sesuai patokan paket.",
              "Gorengan ditiriskan sampai tidak berminyak berlebihan; kue kukus tidak basah di permukaan.",
              "Item panas didinginkan dulu sebelum masuk box supaya box tidak lembap dan kue tidak cepat basi.",
              "Sisa produksi dan item gagal dicatat jumlahnya untuk evaluasi HPP, bukan dibuang diam-diam.",
            ],
          },
        ],
      },
      {
        id: "sop-keamanan-pangan-dapur",
        category: "SOP kebersihan",
        title: "SOP Kebersihan & Keamanan Pangan Dapur Rumahan",
        purpose:
          "Menjaga dapur rumah tetap layak produksi makanan pesanan: tangan, alat, bahan mentah, dan pemisahan bahan mentah dari makanan jadi.",
        useWhen: "Checklist harian sebelum produksi dan sesudah selesai.",
        sections: [
          {
            heading: "Sebelum produksi",
            items: [
              "Cuci tangan dengan sabun, ikat rambut, lepas perhiasan tangan, dan pakai celemek bersih.",
              "Lap meja kerja dan pastikan talenan, pisau, dan wadah bersih; pisahkan alat untuk bahan mentah dan makanan jadi.",
              "Cek bahan: telur, santan, daging/ayam, dan sayur dalam keadaan segar; bahan berbau atau berubah warna tidak dipakai.",
              "Bahan mentah disimpan terpisah dari kue jadi; bahan beku dicairkan di kulkas atau air mengalir, bukan dibiarkan di suhu ruang berjam-jam.",
            ],
          },
          {
            heading: "Selama & sesudah produksi",
            items: [
              "Makanan jadi tidak disentuh tangan kosong; pakai sarung tangan sekali pakai atau penjepit.",
              "Sampah kulit telur dan sisa bahan langsung masuk tempat sampah tertutup, tidak menumpuk di meja.",
              "Air cucian alat diganti bila sudah keruh; spons dan lap dapur dicuci/dijemur setiap hari.",
              "Selesai produksi: kompor dan oven dimatikan, bahan sisa diberi label tanggal, dapur dibersihkan sebelum pesanan berikutnya.",
            ],
          },
        ],
      },
      {
        id: "daftar-belanja-per-pesanan",
        category: "Dokumen belanja",
        title: "Daftar Belanja Bahan per Pesanan",
        purpose:
          "Menerjemahkan jumlah box menjadi kebutuhan bahan dan kemasan supaya belanja tidak kurang di tengah produksi dan tidak berlebih sampai terbuang.",
        useWhen: "Diisi sesudah DP masuk, sebelum belanja ke pasar/supplier.",
        sections: [
          {
            heading: "Format daftar belanja",
            items: [
              "Pesanan: ____________ box paket ____________ untuk tanggal ____________.",
              "Bahan | Kebutuhan | Stok di dapur | Harus beli | Supplier | Harga satuan | Subtotal.",
              "Kemasan | Box | Cup | Plastik | Sendok/tisu | Stiker/ucapan | Jumlah | Subtotal.",
              "Total belanja pesanan ini: Rp____________ dibandingkan jatah HPP: Rp____________.",
            ],
          },
          {
            heading: "Aturan belanja",
            items: [
              "Belanja bahan segar (telur, sayur, santan, isian) sedekat mungkin dengan hari produksi.",
              "Bahan kering dan kemasan dibeli sekaligus untuk beberapa pesanan bila harga grosirnya lebih murah, lalu dicatat ke kartu stok.",
              "Harga bahan yang naik di atas patokan HPP dicatat dan dilaporkan untuk peninjauan harga paket, bukan dikurangi porsinya diam-diam.",
              "Simpan nota belanja per pesanan sampai pesanan selesai dan dibayar lunas.",
            ],
          },
        ],
      },
      {
        id: "kartu-stok-snack-box",
        category: "Kartu stok",
        title: "Kartu Stok Bahan & Kemasan Snack Box",
        purpose:
          "Mencatat keluar-masuk bahan kering dan kemasan supaya stok box/cup tidak habis saat pesanan besar datang dan bahan tidak kedaluwarsa di lemari.",
        useWhen: "Diperbarui setiap belanja dan setiap selesai produksi.",
        sections: [
          {
            heading: "Format kartu stok",
            items: [
              "Nama bahan/kemasan: __________________  Satuan: ________  Stok minimum: ________",
              "Tanggal | Masuk | Keluar untuk pesanan | Sisa | Tanggal kedaluwarsa | Keterangan.",
              "Satu kartu untuk satu bahan: tepung, gula, minyak, box, cup agar, plastik, dan seterusnya.",
            ],
          },
          {
            heading: "Aturan stok",
            items: [
              "Bahan yang masuk lebih dulu dipakai lebih dulu (FIFO), terutama yang ada tanggal kedaluwarsanya.",
              "Stok menyentuh batas minimum langsung masuk daftar belanja berikutnya, tidak menunggu habis.",
              "Kemasan dihitung per pesanan besar; kekurangan box adalah kegagalan produksi yang paling mudah dicegah.",
              "Stok opname bahan kering dan kemasan dilakukan seminggu sekali bersamaan rekap pesanan.",
            ],
          },
        ],
      },
      {
        id: "sop-pengemasan-pengantaran",
        category: "SOP pengantaran",
        title: "SOP Pengemasan & Pengantaran Snack Box",
        purpose:
          "Memastikan box sampai utuh, rapi, dan tepat waktu: isi tidak tertukar antar pesanan dan penerima jelas di lokasi acara.",
        useWhen: "Dipakai dari mulai packing sampai box diserahkan ke penerima.",
        sections: [
          {
            heading: "Pengemasan",
            items: [
              "Susun isi box dengan urutan yang sama di semua box; item berkuah/berminyak dibungkus terpisah.",
              "Hitung box dua kali: saat packing dan saat dimasukkan ke kardus/keranjang antar; cocokkan dengan formulir pesanan.",
              "Tulis nama pemesan dan jumlah box di luar kardus antar, terutama bila ada dua pengantaran di jam berdekatan.",
              "Susun box rata, tidak ditumpuk melebihi batas aman, dan ganjal supaya tidak bergeser di perjalanan.",
            ],
          },
          {
            heading: "Pengantaran",
            items: [
              "Berangkat dengan cadangan waktu dari estimasi perjalanan; kabari pelanggan saat berangkat dan perkiraan tiba.",
              "Serahkan ke nama penerima di formulir, sebutkan jumlah box, dan minta konfirmasi penerimaan.",
              "Sisa pembayaran ditagih sesuai kesepakatan; pembayaran diterima dicatat di formulir pesanan.",
              "Foto box di lokasi bila pelanggan tidak di tempat, kirim ke WA pemesan sebagai bukti serah terima.",
            ],
          },
        ],
      },
      {
        id: "script-wa-snack-box",
        category: "Script WhatsApp",
        title: "Script WhatsApp Penawaran, Konfirmasi & Follow-up",
        purpose:
          "Contoh pesan siap sesuaikan untuk menawarkan paket ke kantor/sekolah/masjid, mengonfirmasi pesanan, dan menindaklanjuti tester.",
        useWhen: "Dipakai saat penawaran pertama, konfirmasi H-1, dan follow-up sesudah tester/acara.",
        sections: [
          {
            heading: "Penawaran pertama",
            items: [
              "Halo Kak, saya dari {{nama_usaha}}. Kami menyediakan snack box untuk rapat, pengajian, dan acara kantor mulai Rp________/box, isi ________. Minimal order ________ box, bisa antar ke area {{alamat}}. Boleh saya kirimkan daftar paket dan fotonya?",
              "Untuk acara rutin mingguan/bulanan ada harga khusus dan jadwal tetap, jadi Kakak tidak perlu pesan ulang tiap kali.",
            ],
          },
          {
            heading: "Konfirmasi & follow-up",
            items: [
              "Konfirmasi H-1: Halo Kak, mengingatkan pesanan besok ________ box paket ________ tiba pukul ________ di ____________. Sisa pembayaran Rp________. Mohon konfirmasi nama penerima di lokasi ya Kak. Terima kasih — {{nama_usaha}} ({{wa}}).",
              "Sesudah acara: Terima kasih sudah pesan di {{nama_usaha}} Kak. Bagaimana isi dan rasanya? Masukan Kakak membantu kami menjaga kualitas. Untuk acara berikutnya, jadwal Kakak bisa kami catat supaya tidak kehabisan kuota produksi.",
              "Follow-up tester: Halo Kak, tester snack box kemarin sudah dicoba? Paket yang kemarin itu Rp________/box. Kalau cocok, kami siap bantu untuk acara terdekat Kakak.",
            ],
          },
        ],
      },
      {
        id: "catatan-komplain-snack-box",
        category: "Dokumen komplain",
        title: "Catatan Komplain & Pesanan Bermasalah",
        purpose:
          "Mencatat setiap komplain snack box beserta penyebab dan penyelesaiannya supaya kesalahan yang sama tidak terulang di pesanan berikutnya.",
        useWhen: "Diisi setiap ada komplain, keterlambatan, atau pesanan batal.",
        sections: [
          {
            heading: "Format catatan",
            items: [
              "Tanggal pesanan: ____________  Pemesan: __________________  Jumlah box: ________",
              "Masalah: terlambat / isi kurang / rasa / box rusak / pembatalan / lainnya: ____________",
              "Penyebab menurut dapur: ______________________________________________________",
              "Penyelesaian ke pelanggan: ganti / potongan harga / refund sebagian / permintaan maaf: ____________",
              "Biaya penyelesaian: Rp____________  Ditanggung: usaha / helper / kurir.",
            ],
          },
          {
            heading: "Tindak lanjut",
            items: [
              "Komplain yang sama muncul dua kali berarti SOP-nya yang diperbaiki, bukan orangnya yang disalahkan.",
              "Pelanggan yang komplainnya diselesaikan dengan baik dihubungi lagi untuk acara berikutnya.",
              "Rekap komplain dibaca bersamaan rekap mingguan: jumlah komplain per 100 box jadi angka kualitas dapur.",
            ],
          },
        ],
      },
    ],
  },
  "dimsum-frozen": {
    headline: "Dokumen batch, freezer, dan dua jalur penjualan",
    intro:
      "Set dokumen Dimsum Frozen mengikuti produksi per batch dan rantai dinginnya: standar adonan, kukus-bekukan, label batch, stok freezer FIFO, pengantaran tanpa mencairkan isi, sampai formulir reseller. Bukan dokumen kuliner umum — semua kolomnya soal pcs, pack, dan suhu simpan.",
    documents: [
      {
        id: "sop-produksi-batch-dimsum",
        category: "SOP produksi",
        title: "SOP Produksi Batch Dimsum",
        purpose:
          "Mengatur satu batch dari adonan sampai masuk freezer supaya hasil tiap batch konsisten dan tidak ada dimsum menunggu terlalu lama di suhu ruang.",
        useWhen: "Dipakai setiap hari produksi batch, sebelum adonan dibuat.",
        sections: [
          {
            heading: "Urutan batch",
            items: [
              "Tentukan target batch hari ini dari stok freezer dan pesanan reseller: varian ________, target ________ pcs / ________ pack.",
              "Timbang bahan sesuai resep standar per batch; ayam dan udang dalam keadaan dingin saat diolah.",
              "Buat adonan, uji rasa dengan mengukus 2–3 pcs contoh sebelum membentuk seluruh batch.",
              "Bentuk dimsum dengan berat isian per pcs yang seragam; pcs yang kulitnya sobek dipisahkan, tidak masuk pack jual.",
              "Kukus per loyang dengan waktu standar, dinginkan, lalu lanjut ke SOP pembekuan tanpa jeda panjang.",
            ],
          },
          {
            heading: "Catatan batch",
            items: [
              "Tanggal & jam produksi: ____________  Penanggung jawab: __________________",
              "Bahan dipakai: ayam ________ kg, udang ________ kg, kulit ________ lembar, lainnya ________.",
              "Hasil: ________ pcs bagus, ________ pcs gagal/sobek, ________ pack jadi.",
              "Waktu mulai–selesai batch: ____________  Catatan rasa/tekstur: __________________",
            ],
          },
        ],
      },
      {
        id: "standar-adonan-qc-dimsum",
        category: "Standar kualitas",
        title: "Standar Adonan & QC per Pcs Dimsum",
        purpose:
          "Menjadi patokan rasa, tekstur, dan ukuran supaya batch kesepuluh sama dengan batch pertama, siapa pun yang membentuknya.",
        useWhen: "Ditempel di area produksi dan dipakai saat cek contoh kukus tiap batch.",
        sections: [
          {
            heading: "Patokan adonan",
            items: [
              "Resep standar per batch (gram): ayam ________, udang ________, tapioka ________, bumbu ________, minyak wijen ________.",
              "Adonan diaduk satu arah sampai kalis dan lengket; adonan terlalu lembek ditambah tapioka sedikit demi sedikit, bukan sekaligus.",
              "Berat isian per pcs: siomay ________ gram, hakau ________ gram, lumpia kulit tahu ________ gram.",
              "Kulit dimsum tidak kering/retak; kulit yang sudah kaku tidak dipakai untuk pack premium.",
            ],
          },
          {
            heading: "Cek kualitas sebelum dibekukan",
            items: [
              "Bentuk rapi, lipatan tertutup, tidak ada isian keluar dari kulit.",
              "Sesudah kukus contoh: tekstur kenyal, tidak lembek, rasa gurih seimbang, tidak amis.",
              "Ukuran antar pcs dalam satu pack terlihat seragam.",
              "Batch yang gagal QC rasa tidak dijual sebagai produk utama; dicatat penyebabnya di catatan batch.",
            ],
          },
        ],
      },
      {
        id: "sop-kukus-dinginkan-bekukan",
        category: "SOP rantai dingin",
        title: "SOP Kukus, Dinginkan & Bekukan Dimsum",
        purpose:
          "Menjaga tekstur dan keamanan dimsum frozen: matang sempurna, didinginkan dengan benar, dan dibekukan tanpa menempel satu sama lain.",
        useWhen: "Dipakai di setiap batch, dari kukusan sampai vacuum dan masuk freezer.",
        sections: [
          {
            heading: "Urutan kerja",
            items: [
              "Kukus dimsum sampai matang merata sesuai waktu standar per varian; jangan membuka kukusan berulang kali.",
              "Angkat dan dinginkan di rak bersih sampai uap hilang; dimsum panas tidak langsung divacuum atau ditumpuk.",
              "Susun dimsum dingin di loyang beralas plastik, beri jarak, bekukan dulu sampai permukaan keras agar tidak menempel.",
              "Sesudah keras, masukkan ke kemasan per pack isi ________ pcs, vacuum/seal rapat, lalu beri label batch.",
              "Pack langsung masuk freezer; catat jumlah pack masuk ke kartu stok freezer hari itu juga.",
            ],
          },
          {
            heading: "Yang tidak boleh terjadi",
            items: [
              "Dimsum matang dibiarkan di suhu ruang berjam-jam sebelum dibekukan.",
              "Pack bocor, seal tidak rapat, atau kemasan berembun berlebihan tetap dijual.",
              "Dimsum yang sudah mencair dibekukan ulang untuk dijual sebagai frozen.",
              "Freezer diisi melebihi kapasitas sampai sirkulasi udara dingin tertutup pack.",
            ],
          },
        ],
      },
      {
        id: "label-batch-kedaluwarsa-dimsum",
        category: "Dokumen label",
        title: "Label Batch & Kedaluwarsa Pack Frozen",
        purpose:
          "Setiap pack bisa dilacak tanggal produksinya, sehingga stok lama keluar lebih dulu dan komplain bisa ditelusuri ke batch-nya.",
        useWhen: "Ditempel di setiap pack sebelum masuk freezer dan sebelum dikirim ke reseller.",
        sections: [
          {
            heading: "Isi label pack",
            items: [
              "{{nama_usaha}} — Dimsum Frozen",
              "Varian: __________________  Isi: ________ pcs  Berat bersih: ________ gram",
              "Tanggal produksi: ____________  Baik digunakan sebelum: ____________",
              "Kode batch: ____________  Cara simpan: simpan beku di freezer.",
              "Cara kukus: kukus dari keadaan beku selama ________ menit / sampai matang merata.",
              "Pesan ulang: WA {{wa}}",
            ],
          },
          {
            heading: "Aturan label",
            items: [
              "Tanggal kedaluwarsa ditetapkan dari uji simpan produkmu sendiri dan aturan yang berlaku, bukan meniru label merek lain.",
              "Pack tanpa label tanggal tidak boleh masuk stok jual.",
              "Pack yang melewati tanggal baik-digunakan ditarik dari stok dan dicatat jumlahnya sebagai waste.",
            ],
          },
        ],
      },
      {
        id: "kartu-stok-freezer-fifo",
        category: "Kartu stok",
        title: "Kartu Stok Freezer & Rotasi FIFO",
        purpose:
          "Mengendalikan stok pack per varian di freezer: tahu jumlah nyata, stok minimum untuk produksi lagi, dan pack tertua selalu keluar pertama.",
        useWhen: "Diperbarui setiap pack masuk/keluar freezer dan dicek fisik seminggu sekali.",
        sections: [
          {
            heading: "Format kartu stok per varian",
            items: [
              "Varian: __________________  Isi per pack: ________ pcs  Stok minimum: ________ pack  Stok maksimum: ________ pack",
              "Tanggal | Batch masuk | Pack masuk | Pack keluar (ecer/reseller) | Sisa pack | Batch tertua di freezer.",
              "Satu kartu untuk satu varian; stok kukus siap makan dicatat terpisah dari stok frozen.",
            ],
          },
          {
            heading: "Aturan freezer",
            items: [
              "Pack batch tertua ditaruh paling depan/atas dan diambil lebih dulu (FIFO).",
              "Stok menyentuh minimum = jadwal produksi batch berikutnya ditentukan hari itu juga.",
              "Suhu freezer dicek dan dicatat pagi dan malam; freezer tidak dingin adalah keadaan darurat stok.",
              "Rencana cadangan listrik padam: freezer tidak dibuka-buka, siapkan es batu/cooler box dan kontak pemilik freezer titipan terdekat.",
            ],
          },
        ],
      },
      {
        id: "sop-antar-rantai-dingin-dimsum",
        category: "SOP pengantaran",
        title: "SOP Pengantaran Dimsum Frozen (Rantai Dingin)",
        purpose:
          "Memastikan pack tetap beku selama perjalanan ke reseller dan pembeli, sehingga kualitas dan tanggal simpan tidak rusak di jalan.",
        useWhen: "Dipakai setiap pengiriman pack frozen, dekat maupun jauh.",
        sections: [
          {
            heading: "Persiapan kirim",
            items: [
              "Pack diambil dari freezer paling akhir, sesudah kendaraan dan cooler box siap.",
              "Cooler box diberi ice gel/es batu secukupnya; pack disusun rapat supaya tidak banyak ruang udara hangat.",
              "Cek label tiap pack: varian, jumlah, dan tanggal produksi sesuai pesanan; ambil batch tertua lebih dulu.",
              "Catat jam pack keluar freezer dan perkiraan jam tiba di tujuan.",
            ],
          },
          {
            heading: "Saat serah terima",
            items: [
              "Minta penerima langsung memasukkan pack ke freezer; sampaikan cara simpan dan cara kukus dari beku.",
              "Pack yang tiba sudah mencair dan lembek tidak dititipkan sebagai stok jual; catat sebagai retur/waste dan evaluasi jarak kirim.",
              "Pembayaran/tempo reseller dicatat di formulir pesanan reseller pada hari yang sama.",
            ],
          },
        ],
      },
      {
        id: "formulir-reseller-dimsum",
        category: "Formulir",
        title: "Formulir Pesanan Reseller & Tempo Pembayaran",
        purpose:
          "Mencatat pesanan pack reseller, harga khusus, minimal order, dan tempo bayar supaya modal bahan tidak terkunci piutang.",
        useWhen: "Diisi untuk setiap reseller dan setiap pengiriman pack.",
        sections: [
          {
            heading: "Data reseller & pesanan",
            items: [
              "Nama toko/reseller: __________________  Penanggung jawab: __________________  WA: __________________",
              "Alamat kirim: ______________________________________________________",
              "Tanggal kirim: ____________  Varian & jumlah pack: ________________________________",
              "Harga reseller per pack: Rp____________  Total: Rp____________  Ongkir: Rp____________",
              "Pembayaran: tunai / transfer / tempo ________ hari, jatuh tempo ____________.",
              "Minimal order berikutnya: ________ pack. Retur pack rusak/mencair: sesuai kesepakatan ____________.",
            ],
          },
          {
            heading: "Aturan tempo",
            items: [
              "Reseller baru membayar tunai/transfer dulu sampai terbukti rutin; tempo hanya untuk reseller yang riwayat bayarnya bersih.",
              "Pengiriman berikutnya ditahan bila tempo sebelumnya lewat jatuh tempo tanpa kabar.",
              "Harga reseller ditinjau bila harga ayam/udang berubah besar; perubahan diumumkan sebelum pengiriman berikutnya, bukan sesudah barang tiba.",
            ],
          },
        ],
      },
      {
        id: "script-wa-dimsum",
        category: "Script WhatsApp",
        title: "Script WhatsApp Eceran, Reseller & Komplain",
        purpose:
          "Contoh pesan untuk dua jalur penjualan dimsum: pembeli kukus siap makan, calon reseller frozen, dan penanganan komplain pack.",
        useWhen: "Dipakai saat penawaran, follow-up tester, dan komplain masuk.",
        sections: [
          {
            heading: "Penawaran",
            items: [
              "Eceran: Halo Kak, {{nama_usaha}} buka kukus dimsum hari ini jam {{jam_operasional}}. Siomay ayam-udang Rp________/porsi, bisa pesan dulu lewat WA {{wa}} biar tidak antre.",
              "Reseller: Halo Kak, kami produsen dimsum frozen {{nama_usaha}}. Pack isi ________ pcs harga reseller Rp________, minimal order ________ pack, label tanggal produksi jelas dan stok rutin. Boleh kami kirimkan daftar varian dan tester untuk dicoba di toko Kakak?",
              "Follow-up tester: Halo Kak, tester dimsum kemarin bagaimana rasanya? Kalau cocok, pengiriman pertama bisa mulai ________ pack dulu untuk uji jual di toko Kakak.",
            ],
          },
          {
            heading: "Komplain & retur",
            items: [
              "Mohon maaf Kak, terima kasih sudah memberi tahu. Boleh kirim foto pack dan label tanggal produksinya? Kami cek batch-nya hari ini juga.",
              "Pack yang rusak/mencair karena pengiriman kami ganti pada pengiriman berikutnya / kami refund sesuai jumlah pack bermasalah.",
              "Catat komplain di catatan batch: tanggal, reseller, kode batch, masalah, dan penyelesaian — komplain yang sama dua kali berarti SOP batch/freezer diperbaiki.",
            ],
          },
        ],
      },
    ],
  },
  "kopi-gerobak": {
    headline: "Dokumen titik mangkal, racikan, dan sesi jualan",
    intro:
      "Set dokumen Kopi Gerobakan mengikuti gerobak yang berpindah titik: setup cepat, takaran racik yang sama di tiap cup, stok es dan susu per sesi, catatan titik dan jam ramai, sampai rekap waste. Dokumennya soal sesi mangkal, bukan dokumen kafe.",
    documents: [
      {
        id: "sop-buka-gerobak",
        category: "SOP mangkal",
        title: "SOP Buka Gerobak & Setup Titik Mangkal",
        purpose:
          "Gerobak siap jualan dalam waktu singkat dan rapi di titik mana pun, tanpa melanggar aturan lokasi mangkal.",
        useWhen: "Dipakai setiap sampai di titik mangkal, pagi maupun sore.",
        sections: [
          {
            heading: "Urutan setup",
            items: [
              "Parkir gerobak di posisi yang disepakati/diizinkan, tidak menutup jalan masuk, trotoar pejalan, atau lapak orang lain.",
              "Pasang penanda menu dan harga yang terbaca dari jarak antrean; tulis jam mangkal hari ini.",
              "Siapkan area racik: base kopi, susu, gula aren, cup, sedotan, es batu, dan air bersih untuk bilas alat.",
              "Cek stok sesi: cup ________, es ________, susu ________, base kopi ________; catat kekurangan sebelum jam ramai mulai.",
              "Racik satu cup uji menu andalan untuk memastikan rasa dan takaran hari ini benar.",
              "Siapkan uang kembalian dan QRIS {{nama_usaha}} di posisi yang mudah dipindai pembeli.",
            ],
          },
          {
            heading: "Aturan titik",
            items: [
              "Retribusi/izin titik dicatat: lokasi ____________, biaya Rp____________ per hari/bulan, dibayar ke ____________.",
              "Sampah cup dan sisa es dibawa pulang atau dibuang ke tempat sampah terdekat; titik ditinggalkan bersih.",
              "Bila titik ditutup petugas/acara, pindah ke titik cadangan yang sudah dicatat, lalu umumkan lewat status WA.",
            ],
          },
        ],
      },
      {
        id: "standar-racik-kopi-gerobak",
        category: "Standar racik",
        title: "Standar Racik Menu Inti Kopi Gerobakan",
        purpose:
          "Takaran tertulis per cup supaya rasa es kopi susu hari ini sama dengan kemarin, siapa pun yang meracik di gerobak.",
        useWhen: "Ditempel di gerobak dan dipakai melatih helper baru.",
        sections: [
          {
            heading: "Takaran per menu (isi sesuai resepmu)",
            items: [
              "Es kopi susu: base kopi ________ ml, susu ________ ml, gula aren ________ ml, krimer ________, es ________ gram, cup ________ oz.",
              "Kopi hitam: base kopi ________ ml, air ________ ml, gula ________, es ________ gram.",
              "Menu non-kopi 1 (____________): bahan ________ ml, susu ________ ml, pemanis ________ ml, es ________ gram.",
              "Menu non-kopi 2 (____________): bahan ________ ml, susu ________ ml, pemanis ________ ml, es ________ gram.",
              "Level gula pembeli: normal = takaran standar; kurang manis = pemanis dikurangi ________; tanpa gula = tanpa pemanis, rasa kopi lebih dominan.",
            ],
          },
          {
            heading: "Standar penyajian",
            items: [
              "Cup disegel rapat, permukaan cup dilap kering sebelum diserahkan.",
              "Sedotan diberikan terpisah dalam plastik; cup yang retak/bocor diganti sebelum diserahkan.",
              "Pesanan rombongan diberi tanda nama/menu di cup supaya tidak tertukar.",
              "Rasa meleset karena base kopi/susu berubah dicatat hari itu juga untuk penyesuaian takaran.",
            ],
          },
        ],
      },
      {
        id: "sop-kebersihan-es-susu",
        category: "SOP kebersihan",
        title: "SOP Kebersihan Es, Susu & Peralatan Gerobak",
        purpose:
          "Menjaga bahan paling rawan di gerobak — es batu, susu terbuka, dan alat takar — tetap bersih selama sesi mangkal di luar ruangan.",
        useWhen: "Checklist sebelum buka, selama jualan, dan saat tutup.",
        sections: [
          {
            heading: "Selama jualan",
            items: [
              "Es batu diambil dengan penjepit/sendok es khusus, tidak dengan tangan dan tidak dengan cup bekas.",
              "Susu UHT yang sudah dibuka ditutup rapat dan disimpan di cooler box; susu berbau asam tidak dipakai.",
              "Sendok takar dan gelas ukur dibilas air bersih berkala, tidak dicelup ke ember yang sama seharian.",
              "Tangan dicuci/dibersihkan sesudah memegang uang, sampah, atau HP sebelum meracik lagi.",
              "Area racik dilap setiap tumpahan susu/gula supaya tidak mengundang semut dan lalat.",
            ],
          },
          {
            heading: "Saat tutup",
            items: [
              "Sisa susu terbuka dan base kopi dicatat jumlahnya sebagai waste/bahan besok sesuai daya tahannya.",
              "Cooler box dan termos es dicuci, dikeringkan, dan dibiarkan terbuka semalaman agar tidak bau.",
              "Cup, sedotan, dan bahan kering disimpan tertutup dari debu dan hujan selama perjalanan pulang.",
            ],
          },
        ],
      },
      {
        id: "checklist-stok-sesi-mangkal",
        category: "Checklist stok",
        title: "Checklist Stok per Sesi Mangkal",
        purpose:
          "Memastikan gerobak berangkat dengan stok cukup untuk satu sesi tanpa membawa berlebihan yang jadi waste susu dan es.",
        useWhen: "Diisi sebelum berangkat dan dicocokkan saat tutup.",
        sections: [
          {
            heading: "Stok berangkat",
            items: [
              "Tanggal/sesi: ____________  Titik: __________________  Target cup sesi ini: ________",
              "Cup + tutup: ________  Sedotan: ________  Plastik kantong: ________",
              "Base kopi: ________ ml  Susu: ________ kotak/ml  Gula aren: ________ ml  Krimer: ________",
              "Es batu: ________ kg  Air bersih: ________ liter  Uang kembalian: Rp____________",
              "QRIS, banner menu, lap, sarung tangan, kantong sampah: siap / belum.",
            ],
          },
          {
            heading: "Stok pulang & waste",
            items: [
              "Sisa cup: ________  Sisa susu terbuka: ________  Sisa base kopi: ________  Es mencair terbuang: ________",
              "Cup terjual sesi ini: ________  Waste bahan senilai kira-kira Rp____________.",
              "Stok yang harus dibeli sebelum sesi berikutnya: ________________________________",
            ],
          },
        ],
      },
      {
        id: "catatan-titik-jam-ramai",
        category: "Dokumen evaluasi",
        title: "Catatan Titik Mangkal, Jam Ramai & Cuaca",
        purpose:
          "Membaca titik mana yang benar-benar menghasilkan: cup per sesi, jam tersibuk, dan pengaruh cuaca, sebagai dasar bertahan atau pindah titik.",
        useWhen: "Diisi setiap selesai sesi mangkal; dibaca ulang tiap akhir minggu.",
        sections: [
          {
            heading: "Format catatan sesi",
            items: [
              "Tanggal: ____________  Titik: __________________  Jam mangkal: ____________",
              "Cuaca: cerah / mendung / hujan ________ jam. Acara khusus di sekitar titik: ____________",
              "Cup terjual: ________  Omzet: Rp____________  Menu terlaris: __________________",
              "Jam tersibuk: ____________  Jam sepi: ____________  Antrean terpanjang kira-kira ________ orang.",
              "Kendala titik: retribusi / ditegur / pesaing baru / jalan ditutup / lainnya: ____________",
            ],
          },
          {
            heading: "Keputusan mingguan",
            items: [
              "Titik dengan cup per jam terendah dua minggu berturut-turut diuji pindah jam dulu, baru pindah titik.",
              "Titik hujan yang selalu sepi disiapkan jadwal cadangan: preorder kantor atau titik beratap.",
              "Jadwal mangkal tetap diumumkan ke pembeli; pindah titik tanpa pengumuman menghilangkan pelanggan rutin.",
            ],
          },
        ],
      },
      {
        id: "sop-antrean-preorder-kantor",
        category: "SOP layanan",
        title: "SOP Antrean & Pesanan Kantor/Rombongan",
        purpose:
          "Menangani jam ramai pendek dan pesanan rombongan tanpa membuat antrean pembeli satuan bubar.",
        useWhen: "Dipakai saat antrean terbentuk dan saat ada preorder WhatsApp.",
        sections: [
          {
            heading: "Antrean di gerobak",
            items: [
              "Sapa dan catat pesanan berurutan; sebutkan perkiraan waktu tunggu bila antrean lebih dari ________ cup.",
              "Racik menu yang sama berurutan untuk mempercepat, tetap dengan takaran standar per cup.",
              "Pembayaran QRIS diarahkan sambil menunggu racikan; uang tunai disiapkan kembaliannya sejak awal sesi.",
              "Cup selesai dipanggil dengan nama/menu, bukan dibiarkan menumpuk tanpa pemilik.",
            ],
          },
          {
            heading: "Preorder kantor/rombongan",
            items: [
              "Format preorder: nama, instansi, jumlah cup per menu, level gula, jam ambil/antar, alamat, pembayaran.",
              "Preorder di atas ________ cup diminta DP/transfer dulu sebelum diracik.",
              "Jam ambil preorder diatur di luar puncak antrean titik bila memungkinkan.",
              "Pesanan rombongan yang batal sesudah diracik dicatat; berikutnya wajib DP penuh.",
            ],
          },
        ],
      },
      {
        id: "rekap-kas-waste-kopi",
        category: "Dokumen kas",
        title: "Rekap Kas, QRIS & Waste Harian Gerobak",
        purpose:
          "Menutup hari dengan angka yang cocok: cup terjual, uang tunai, QRIS, dan waste bahan yang menggerus margin.",
        useWhen: "Diisi setiap tutup gerobak, sebelum pulang atau sesampai rumah.",
        sections: [
          {
            heading: "Rekap hari ini",
            items: [
              "Tanggal: ____________  Titik/sesi: __________________  Cup terjual: ________",
              "Omzet tunai: Rp____________  Omzet QRIS: Rp____________  Total omzet: Rp____________",
              "Belanja hari ini: es Rp________, susu Rp________, bahan lain Rp________, retribusi Rp________, bensin Rp________.",
              "Uang tunai di gerobak: Rp____________  Selisih dari catatan: Rp____________",
              "Waste: susu ________, base kopi ________, es ________, cup rusak ________.",
            ],
          },
          {
            heading: "Cek selisih",
            items: [
              "Selisih kas dicari penyebabnya hari itu juga: cup gratis, salah kembalian, atau lupa catat preorder.",
              "Waste susu/es yang besar dua hari berturut-turut berarti stok berangkat dikurangi atau target sesi diturunkan.",
              "Omzet per titik dipisahkan; titik yang ramai tapi waste-nya besar belum tentu paling untung.",
            ],
          },
        ],
      },
      {
        id: "script-wa-kopi-gerobak",
        category: "Script WhatsApp",
        title: "Script WhatsApp Jadwal Mangkal, Preorder & Komplain",
        purpose:
          "Contoh pesan untuk mengumumkan jadwal titik, menerima preorder kantor, dan menangani cup yang bermasalah.",
        useWhen: "Dipakai di status WA, broadcast pelanggan rutin, dan chat preorder.",
        sections: [
          {
            heading: "Jadwal & preorder",
            items: [
              "Halo Kak, {{nama_usaha}} mangkal hari ini di ____________ jam {{jam_operasional}}. Es kopi susu Rp________, bisa pesan dulu lewat WA {{wa}} biar tinggal ambil.",
              "Untuk kantor/rombongan: preorder minimal ________ cup bisa diantar ke area {{alamat}}. Kirim format: nama, jumlah per menu, level gula, jam antar. Pembayaran bisa QRIS/transfer.",
              "Info pindah titik: Hari ini kami pindah ke ____________ karena ____________. Jadwal besok kembali seperti biasa, terima kasih Kak.",
            ],
          },
          {
            heading: "Komplain cup",
            items: [
              "Mohon maaf Kak, cup-nya kenapa ya? Boleh ceritakan menunya dan jam belinya, kami cek racikan sesi itu.",
              "Cup yang bocor/rasanya meleset kami ganti baru di titik mangkal terdekat, atau kami refund lewat QRIS/transfer.",
              "Catat komplain di rekap harian: menu, masalah, penyelesaian — rasa yang dikomplain berulang berarti takaran standar ditinjau.",
            ],
          },
        ],
      },
    ],
  },
  "laundry-kiloan": {
    headline: "Dokumen alur pakaian, dari terima sampai siap ambil",
    intro:
      "Set dokumen Laundry Kiloan mengikuti perjalanan pakaian pelanggan: terima dan timbang, sortir warna dan noda, cuci-kering-setrika, packing dan rak siap ambil, antar-jemput, sampai catatan pakaian bermasalah. Kolomnya soal kilo, label, dan status cucian — bukan dokumen jasa umum.",
    documents: [
      {
        id: "sop-terima-timbang-laundry",
        category: "SOP penerimaan",
        title: "SOP Terima, Timbang & Catat Pakaian",
        purpose:
          "Setiap order masuk tercatat berat, jumlah potong, dan kondisinya sejak di meja terima, supaya tidak ada sengketa saat pakaian diambil.",
        useWhen: "Dipakai setiap pelanggan datang atau order antar-jemput diterima.",
        sections: [
          {
            heading: "Urutan terima order",
            items: [
              "Sapa pelanggan atas nama {{nama_usaha}}, tanyakan layanan: kiloan reguler / ekspres / satuan, dan target selesai.",
              "Hitung potong pakaian di depan pelanggan untuk order satuan dan pakaian bernilai; kiloan ditimbang di depan pelanggan.",
              "Periksa kantong, noda berat, kancing lepas, dan kerusakan lama; sampaikan dan catat sebelum masuk proses.",
              "Pisahkan pakaian yang tidak bisa dicuci kiloan (jas, gaun, bahan khusus) ke layanan satuan dengan persetujuan harga.",
              "Tulis nota/label: nama, WA, tanggal masuk, berat/jumlah, layanan, estimasi selesai, total dan status bayar.",
              "Sampaikan aturan pengambilan dan batas simpan pakaian selesai sesuai ketentuan {{nama_usaha}}.",
            ],
          },
          {
            heading: "Yang wajib tercatat",
            items: [
              "Nama pelanggan: __________________  WA: __________________  Tanggal masuk: ____________",
              "Berat: ________ kg / Jumlah potong: ________  Layanan: __________________",
              "Kondisi khusus: noda ________, rusak ________, barang tertinggal di kantong ________.",
              "Estimasi selesai: ____________  Total: Rp____________  Bayar: lunas / DP / saat ambil.",
            ],
          },
        ],
      },
      {
        id: "sop-sortir-laundry",
        category: "SOP sortir",
        title: "SOP Sortir Warna, Bahan & Noda",
        purpose:
          "Mencegah pakaian luntur, rusak, atau tertukar sejak sebelum masuk mesin: sortir adalah tahap yang menentukan hasil akhir laundry kiloan.",
        useWhen: "Dipakai untuk setiap order sebelum pencucian, tanpa kecuali.",
        sections: [
          {
            heading: "Kelompok sortir",
            items: [
              "Pisahkan putih, warna terang, dan warna gelap/berisiko luntur; pakaian baru berwarna pekat dicuci terpisah.",
              "Pisahkan bahan halus, berenda, dan yang mudah melar ke kantong cuci khusus.",
              "Pakaian dalam dan kaus kaki dimasukkan kantong jaring per pelanggan supaya tidak hilang di mesin.",
              "Handuk, seprai, dan pakaian sangat kotor dipisahkan dari pakaian harian ringan.",
              "Satu pelanggan satu keranjang/label selama proses; pakaian antar pelanggan tidak dicampur tanpa label pemisah yang jelas.",
            ],
          },
          {
            heading: "Penanganan noda",
            items: [
              "Noda yang ditunjuk pelanggan diberi tanda dan perlakuan awal sesuai jenis noda sebelum cuci utama.",
              "Noda lama/berkarat/getah disampaikan peluang hasilnya ke pelanggan; tidak dijanjikan hilang sempurna.",
              "Pakaian bernoda minyak/oli berat dipisahkan agar tidak mengotori cucian lain dan mesin.",
            ],
          },
        ],
      },
      {
        id: "sop-cuci-kering-setrika",
        category: "SOP proses",
        title: "SOP Cuci, Kering & Setrika",
        purpose:
          "Standar proses tiap tahap supaya hasil bersih, wangi, dan rapi konsisten, serta pakaian tidak rusak karena suhu atau deterjen berlebihan.",
        useWhen: "Dipakai operator di setiap muatan mesin dan meja setrika.",
        sections: [
          {
            heading: "Cuci & kering",
            items: [
              "Muatan mesin mengikuti kapasitas: tidak diisi penuh sesak, pakaian harus bisa berputar bebas.",
              "Deterjen dan pelembut ditakar per muatan sesuai patokan, bukan dituang kira-kira.",
              "Program cuci dipilih per kelompok bahan; bahan halus memakai putaran lembut.",
              "Pengeringan sampai kering merata; pakaian lembap tidak lanjut ke setrika dan packing.",
              "Pakaian yang masih bernoda sesudah cuci diproses ulang sekali dan dicatat, bukan langsung disetrika.",
            ],
          },
          {
            heading: "Setrika & finishing",
            items: [
              "Suhu setrika disesuaikan bahan; bahan sintetis dan sablon tidak disetrika panas langsung.",
              "Kemeja dan pakaian kerja digantung/dilipat rapi sesuai standar {{nama_usaha}}.",
              "Parfum laundry disemprotkan merata secukupnya; pelanggan yang minta tanpa parfum dicatat di label.",
              "Cek akhir: tidak ada pakaian pelanggan lain terselip, jumlah potong cocok dengan catatan terima.",
            ],
          },
        ],
      },
      {
        id: "sop-packing-rak-siap-ambil",
        category: "SOP packing",
        title: "SOP Packing, Label & Rak Siap Ambil",
        purpose:
          "Pakaian selesai terkemas rapi, berlabel jelas, dan mudah ditemukan di rak saat pelanggan datang mengambil.",
        useWhen: "Dipakai setiap order selesai disetrika.",
        sections: [
          {
            heading: "Packing & label",
            items: [
              "Pakaian dilipat seragam, disusun per jenis, dan dimasukkan plastik packing bersih.",
              "Label luar berisi nama pelanggan, tanggal selesai, berat/jumlah, dan status bayar.",
              "Order satuan bernilai (jas, bed cover, gaun) dikemas terpisah dengan label nama yang sama.",
              "Foto hasil packing untuk order bermasalah/bernilai bila diperlukan sebagai bukti kondisi.",
            ],
          },
          {
            heading: "Rak siap ambil",
            items: [
              "Rak disusun per tanggal selesai atau abjad nama; satu sistem saja, semua petugas memakai sistem yang sama.",
              "Pelanggan diberi tahu lewat WA saat pakaian siap, beserta total yang harus dibayar bila belum lunas.",
              "Pakaian selesai yang belum diambil lebih dari ________ hari diingatkan kembali lewat WA.",
              "Pengambilan dicatat: tanggal, nama pengambil, dan pelunasan; nota/label dicocokkan sebelum serah terima.",
            ],
          },
        ],
      },
      {
        id: "sop-antar-jemput-laundry",
        category: "SOP antar-jemput",
        title: "SOP Antar-Jemput Cucian",
        purpose:
          "Mengatur jemput dan antar pakaian pelanggan sekitar lokasi tanpa tertukar, terlambat, atau biaya antar yang tidak jelas.",
        useWhen: "Dipakai untuk order WhatsApp antar-jemput di radius layanan {{nama_usaha}}.",
        sections: [
          {
            heading: "Jemput cucian",
            items: [
              "Konfirmasi alamat, patokan, jumlah kantong, dan jam jemput lewat WA sebelum berangkat.",
              "Di lokasi, sebutkan nama pelanggan dan layanan; kantong diberi label nama sebelum masuk kendaraan.",
              "Berat dan total dikonfirmasi lewat WA sesudah ditimbang di laundry, sebelum proses cuci dimulai.",
              "Biaya antar-jemput disampaikan di awal: gratis minimal ________ kg / Rp____________ per antar.",
            ],
          },
          {
            heading: "Antar pakaian selesai",
            items: [
              "Cek label nama dan status bayar sebelum berangkat; bawa uang kembalian/QRIS bila pembayaran saat antar.",
              "Serahkan ke pelanggan/orang yang ditunjuk, sebutkan jumlah kantong, dan minta konfirmasi penerimaan.",
              "Pelanggan tidak di tempat: hubungi WA, pakaian tidak ditinggalkan tanpa persetujuan dan foto bukti titip.",
              "Rute antar digabung per area dan jam supaya biaya bensin tidak memakan margin kiloan.",
            ],
          },
        ],
      },
      {
        id: "formulir-pelanggan-member-laundry",
        category: "Formulir",
        title: "Formulir Pelanggan & Member Laundry",
        purpose:
          "Mencatat data pelanggan rutin dan ketentuan member supaya layanan, harga khusus, dan preferensi parfum/setrika tidak mengandalkan ingatan petugas.",
        useWhen: "Diisi saat pelanggan pertama kali menjadi pelanggan rutin/member.",
        sections: [
          {
            heading: "Data pelanggan",
            items: [
              "Nama: __________________  WA: __________________  Alamat: ________________________________",
              "Layanan langganan: kiloan reguler / ekspres / satuan. Preferensi: parfum ____________, lipat/gantung ____________.",
              "Catatan khusus: alergi deterjen/parfum, pakaian tertentu selalu satuan, lainnya: ____________",
              "Antar-jemput: ya/tidak, patokan alamat: ____________________________________________",
            ],
          },
          {
            heading: "Ketentuan member (isi sesuai programmu)",
            items: [
              "Paket member: ________ kg seharga Rp____________, berlaku ________ hari/bulan sejak ____________.",
              "Sisa kuota dicatat setiap order: tanggal, kilo dipakai, sisa kuota, petugas.",
              "Kuota habis/kedaluwarsa diingatkan lewat WA sebelum order berikutnya diproses dengan harga normal.",
              "Harga member tidak berlaku untuk layanan satuan/ekspres kecuali ditulis di sini: ____________",
            ],
          },
        ],
      },
      {
        id: "perawatan-mesin-utilitas-laundry",
        category: "Dokumen perawatan",
        title: "Checklist Perawatan Mesin & Utilitas Laundry",
        purpose:
          "Menjaga mesin cuci, pengering, setrika uap, dan air tetap siap kerja; kerusakan kecil ketahuan sebelum menghentikan operasional.",
        useWhen: "Checklist harian ringan dan perawatan berkala mingguan/bulanan.",
        sections: [
          {
            heading: "Harian",
            items: [
              "Bersihkan filter serat pengering dan karet pintu mesin cuci dari sisa kotoran.",
              "Cek tandon dan aliran air; catat bila air keruh, kecil, atau mati.",
              "Lap meja sortir/setrika, kosongkan keranjang pakaian bermasalah, dan rapikan area terima.",
              "Catat kilo cucian hari ini dan pemakaian listrik/air bila meter bisa dibaca.",
            ],
          },
          {
            heading: "Berkala",
            items: [
              "Mingguan: bersihkan dispenser deterjen, cek selang dan sambungan air dari rembes, cek kabel setrika.",
              "Bulanan: servis ringan mesin cuci/pengering, bersihkan filter air, cek tabung/boiler setrika uap sesuai petunjuk alat.",
              "Setiap kerusakan dicatat: tanggal, alat, gejala, tindakan, biaya, dan teknisi yang menangani.",
              "Suku cadang kritis dan nomor teknisi langganan ditempel di area mesin.",
            ],
          },
        ],
      },
      {
        id: "catatan-pakaian-bermasalah",
        category: "Dokumen komplain",
        title: "Catatan Pakaian Tertukar, Hilang & Rusak",
        purpose:
          "Menangani masalah paling sensitif di laundry dengan catatan yang rapi dan penyelesaian yang jelas ke pelanggan.",
        useWhen: "Diisi setiap ada pakaian tertukar, hilang, rusak, atau komplain hasil cucian.",
        sections: [
          {
            heading: "Format catatan",
            items: [
              "Tanggal order: ____________  Pelanggan: __________________  WA: __________________",
              "Pakaian bermasalah: jenis, warna, merek/ciri: ______________________________________",
              "Masalah: tertukar / hilang / rusak / luntur / noda tidak hilang / terlambat: ____________",
              "Hasil penelusuran: cek rak, keranjang sortir, mesin, dan order tanggal yang sama: ____________",
              "Penyelesaian: ditemukan & dikembalikan / ganti rugi Rp____________ / cuci ulang gratis / lainnya: ____________",
              "Ketentuan ganti rugi yang berlaku di {{nama_usaha}} disampaikan tertulis ke pelanggan: ____________",
            ],
          },
          {
            heading: "Pencegahan berikutnya",
            items: [
              "Titik bocornya proses ditulis: terima / sortir / cuci / setrika / packing / rak / antar.",
              "Perbaikan SOP di titik itu diberlakukan mulai order berikutnya dan disampaikan ke semua petugas.",
              "Pelanggan yang masalahnya selesai dihubungi kembali; kepercayaan pelanggan rutin lebih mahal dari satu order.",
            ],
          },
        ],
      },
      {
        id: "script-wa-laundry",
        category: "Script WhatsApp",
        title: "Script WhatsApp Order, Selesai & Komplain Laundry",
        purpose:
          "Contoh pesan untuk menerima order antar-jemput, memberi tahu cucian selesai, dan merespons komplain dengan tenang.",
        useWhen: "Dipakai admin WA {{nama_usaha}} setiap hari operasional {{jam_operasional}}.",
        sections: [
          {
            heading: "Order & selesai",
            items: [
              "Halo Kak, terima kasih sudah menghubungi {{nama_usaha}}. Untuk antar-jemput, boleh kirim alamat + patokan dan perkiraan kilo cucian? Kami jemput jam ____________, harga kiloan Rp____________/kg, selesai ________ hari.",
              "Konfirmasi timbang: Cucian Kakak sudah kami terima, berat ________ kg, total Rp____________, estimasi selesai ____________. Ada pakaian satuan/noda khusus yang perlu kami perhatikan?",
              "Selesai: Halo Kak, cucian atas nama ____________ sudah siap diambil/diantar. Total Rp____________, bisa bayar tunai/QRIS. Terima kasih sudah laundry di {{nama_usaha}}.",
            ],
          },
          {
            heading: "Komplain",
            items: [
              "Mohon maaf atas ketidaknyamanannya Kak. Boleh sebutkan nama di nota dan pakaian yang bermasalah? Kami telusuri hari ini juga dan kabari hasilnya.",
              "Untuk hasil cuci yang belum bersih, kami cuci ulang gratis. Untuk pakaian tertukar/hilang, kami cek rak dan catatan proses dulu sebelum menyimpulkan.",
              "Penyelesaian kami sampaikan tertulis di chat ini supaya jelas untuk Kakak dan untuk catatan kami.",
            ],
          },
        ],
      },
    ],
  },
  "toko-kelontong": {
    headline: "Dokumen rak, stok, piutang, dan kas toko",
    intro:
      "Set dokumen Toko Kelontong Modern mengikuti kebocoran khas warung sembako: barang datang dari supplier, harga rak, stok yang berputar, piutang tetangga, dan kas harian. Kolomnya soal SKU sembako dan tanggal kedaluwarsa, bukan dokumen retail umum.",
    documents: [
      {
        id: "sop-buka-tutup-toko",
        category: "SOP toko",
        title: "SOP Buka & Tutup Toko Kelontong",
        purpose:
          "Toko dibuka dan ditutup dengan urutan yang sama setiap hari: kas awal jelas, rak siap, dan selisih ketahuan di hari yang sama.",
        useWhen: "Checklist pagi sebelum pelanggan pertama dan malam sesudah tutup.",
        sections: [
          {
            heading: "Saat buka",
            items: [
              "Hitung uang modal kembalian di laci: Rp____________, catat di rekap kas harian.",
              "Nyalakan lampu/kulkas minuman, cek suhu kulkas dan barang yang harus segera dijual.",
              "Rapikan rak depan: beras, minyak, gula, telur, mie, kopi sachet, dan barang cepat laku terisi dan berlabel harga.",
              "Cek barang kedaluwarsa dekat di rak roti, susu, dan makanan ringan; pindahkan yang paling dekat kedaluwarsa ke depan.",
              "Siapkan kantong belanja, timbangan, dan QRIS {{nama_usaha}} di meja kasir.",
            ],
          },
          {
            heading: "Saat tutup",
            items: [
              "Hitung kas tunai dan cocokkan dengan catatan penjualan/QRIS hari ini; selisih dicatat, bukan ditutup dari uang pribadi diam-diam.",
              "Catat barang habis yang harus dibelanja besok dan piutang baru hari ini.",
              "Kunci etalase barang bernilai, matikan peralatan yang tidak perlu, dan pastikan kulkas tetap menyala.",
              "Tulis jam buka besok bila ada perubahan, tempel di pintu dan status WA {{wa}}.",
            ],
          },
        ],
      },
      {
        id: "sop-terima-barang-supplier",
        category: "SOP penerimaan",
        title: "SOP Terima Barang dari Supplier",
        purpose:
          "Barang yang masuk toko cocok jumlah, harga, dan tanggal kedaluwarsanya dengan nota, sebelum dibayar dan masuk rak.",
        useWhen: "Dipakai setiap kiriman supplier atau belanja grosir datang.",
        sections: [
          {
            heading: "Cek saat barang datang",
            items: [
              "Cocokkan nota dengan barang fisik: nama barang, varian/ukuran, jumlah, dan harga satuan.",
              "Periksa kemasan rusak, bocor, penyok berat, dan tanggal kedaluwarsa; barang bermasalah dipisahkan sebelum tanda tangan terima.",
              "Timbang ulang barang curah (beras, gula, telur per krat) sesuai satuan belinya.",
              "Catat harga beli terbaru per barang; harga rak ditinjau bila harga beli berubah.",
              "Barang baru masuk gudang/rak belakang; stok lama tetap di depan untuk dijual lebih dulu.",
            ],
          },
          {
            heading: "Catatan penerimaan",
            items: [
              "Tanggal: ____________  Supplier: __________________  No. nota: ____________",
              "Barang | Jumlah nota | Jumlah fisik | Harga beli | Kedaluwarsa | Keterangan.",
              "Total nota: Rp____________  Dibayar: tunai / transfer / tempo sampai ____________.",
              "Barang ditolak/retur saat terima: ________________________________________________",
            ],
          },
        ],
      },
      {
        id: "standar-display-label-harga",
        category: "Standar rak",
        title: "Standar Display, Label Harga & FIFO Rak",
        purpose:
          "Rak rapi dan harga terbaca membuat pelanggan cepat menemukan barang dan petugas tidak salah menyebut harga.",
        useWhen: "Dipakai saat menata ulang rak dan setiap barang baru masuk.",
        sections: [
          {
            heading: "Aturan display",
            items: [
              "Kelompokkan per kebutuhan: sembako pokok, dapur, mandi/cuci, minuman, jajanan, dan kebutuhan bayi bila ada.",
              "Barang cepat laku di area mudah jangkau; barang berat (beras, minyak jeriken, galon) di bawah/dekat pintu.",
              "Setiap barang punya label harga yang sama dengan harga kasir; label lama dicabut saat harga berubah.",
              "Wajah barang menghadap depan, kemasan rusak tidak dipajang sebagai barang utama.",
            ],
          },
          {
            heading: "FIFO & kedaluwarsa",
            items: [
              "Stok baru ditaruh di belakang/bawah, stok lama di depan/atas untuk dijual lebih dulu.",
              "Barang mendekati kedaluwarsa diberi tanda dan diprioritaskan; yang sudah kedaluwarsa ditarik dari rak hari itu juga.",
              "Pemeriksaan kedaluwarsa dilakukan mingguan per kelompok rak, dicatat tanggal pemeriksanya.",
            ],
          },
        ],
      },
      {
        id: "kartu-stok-opname-kelontong",
        category: "Kartu stok",
        title: "Kartu Stok & Stok Opname Barang Cepat Laku",
        purpose:
          "Mengendalikan barang yang paling berputar supaya tidak kehabisan di jam ramai dan tidak menumpuk jadi stok mati.",
        useWhen: "Kartu diperbarui saat barang masuk; opname dilakukan berkala per kelompok barang.",
        sections: [
          {
            heading: "Format kartu stok",
            items: [
              "Nama barang: __________________  Satuan: ________  Stok minimum: ________  Supplier utama: __________________",
              "Tanggal | Masuk | Keluar/terjual | Sisa catatan | Sisa fisik | Selisih.",
              "Prioritaskan kartu untuk 20–30 barang terlaris dulu; barang lambat cukup dicek saat opname.",
            ],
          },
          {
            heading: "Stok opname",
            items: [
              "Hitung fisik per kelompok rak pada jam sepi; dua orang bila memungkinkan: satu menghitung, satu mencatat.",
              "Selisih stok dicari penyebabnya: salah catat, barang rusak, kedaluwarsa, atau hilang.",
              "Barang tidak bergerak lebih dari ________ hari ditandai untuk promo, bundel, atau berhenti dibelanja.",
              "Hasil opname jadi dasar daftar belanja berikutnya, bukan belanja dari ingatan.",
            ],
          },
        ],
      },
      {
        id: "buku-piutang-pelanggan",
        category: "Dokumen piutang",
        title: "Buku Piutang Pelanggan Toko",
        purpose:
          "Piutang tetangga tercatat jelas per orang dan per tanggal, sehingga toko tetap membantu warga tanpa modal terkunci tanpa jejak.",
        useWhen: "Diisi setiap pelanggan mengambil barang belum bayar; dibaca ulang tiap akhir minggu.",
        sections: [
          {
            heading: "Format buku piutang",
            items: [
              "Nama pelanggan: __________________  WA/alamat: ________________________________",
              "Tanggal | Barang diambil | Nilai | Dibayar | Sisa piutang | Petugas.",
              "Satu halaman/kartu untuk satu pelanggan; total sisa selalu terlihat di baris terakhir.",
            ],
          },
          {
            heading: "Aturan piutang {{nama_usaha}}",
            items: [
              "Batas piutang per pelanggan: Rp____________; pelanggan baru mulai dari batas kecil.",
              "Jatuh tempo kesepakatan: ____________; pengingat dikirim lewat WA dengan sopan sebelum jatuh tempo.",
              "Piutang lewat tempo tanpa kabar: pengambilan berikutnya dibayar tunai dulu sampai piutang lama beres.",
              "Pembayaran sebagian dicatat di depan pelanggan dan sisa barunya disebutkan dengan jelas.",
            ],
          },
        ],
      },
      {
        id: "rekap-kas-selisih-toko",
        category: "Dokumen kas",
        title: "Rekap Kas & Selisih Harian Toko",
        purpose:
          "Menutup hari dengan angka omzet, belanja, piutang, dan kas yang bisa ditelusuri, bukan sekadar uang di laci.",
        useWhen: "Diisi setiap tutup toko oleh petugas kasir hari itu.",
        sections: [
          {
            heading: "Rekap hari ini",
            items: [
              "Tanggal: ____________  Petugas: __________________  Jam buka–tutup: ____________",
              "Kas awal: Rp____________  Penjualan tunai: Rp____________  Penjualan QRIS/transfer: Rp____________",
              "Piutang baru hari ini: Rp____________  Pembayaran piutang masuk: Rp____________",
              "Pengeluaran: belanja barang Rp________, operasional Rp________, lainnya Rp________.",
              "Kas akhir fisik: Rp____________  Seharusnya: Rp____________  Selisih: Rp____________",
            ],
          },
          {
            heading: "Cek selisih",
            items: [
              "Selisih ditelusuri dari transaksi besar, kembalian, dan piutang yang lupa dicatat.",
              "Selisih berulang pada petugas/jam yang sama dibahas terbuka dengan catatan, bukan tuduhan.",
              "Omzet harian dibandingkan hari yang sama minggu lalu untuk membaca pola belanja warga.",
            ],
          },
        ],
      },
      {
        id: "formulir-retur-supplier",
        category: "Formulir",
        title: "Formulir Retur Supplier & Barang Rusak/Kedaluwarsa",
        purpose:
          "Barang rusak, bocor, atau kedaluwarsa tercatat dan bisa ditagihkan retur ke supplier sesuai kesepakatan, bukan jadi kerugian diam-diam.",
        useWhen: "Diisi saat barang bermasalah ditemukan di rak/gudang dan saat retur diserahkan.",
        sections: [
          {
            heading: "Data barang bermasalah",
            items: [
              "Tanggal ditemukan: ____________  Nama barang: ________________________________",
              "Jumlah: ________  Harga beli: Rp____________  Total nilai: Rp____________",
              "Masalah: rusak / bocor / kedaluwarsa / salah kirim / kemasan cacat: __________________",
              "Supplier: __________________  Tanggal beli/no. nota: __________________",
              "Foto barang dan label kedaluwarsa disimpan untuk bukti ke supplier.",
            ],
          },
          {
            heading: "Penyelesaian retur",
            items: [
              "Kesepakatan supplier: tukar barang / potong nota berikutnya / refund / ditolak dengan alasan ____________.",
              "Tanggal retur diserahkan: ____________  Diterima oleh: __________________",
              "Barang kedaluwarsa yang tidak bisa diretur dimusnahkan/dibuang aman dan dicatat sebagai waste.",
            ],
          },
        ],
      },
      {
        id: "script-wa-kelontong",
        category: "Script WhatsApp",
        title: "Script WhatsApp Promo, Antar Sekitar & Piutang",
        purpose:
          "Contoh pesan untuk promo sembako, layanan antar lingkungan, dan pengingat piutang yang tetap sopan ke tetangga.",
        useWhen: "Dipakai di status WA, broadcast pelanggan, dan chat antar pesanan.",
        sections: [
          {
            heading: "Promo & antar",
            items: [
              "Halo Bapak/Ibu, {{nama_usaha}} buka jam {{jam_operasional}}. Promo minggu ini: ____________ Rp____________, ____________ Rp____________. Bisa antar sekitar {{alamat}} minimal belanja Rp____________, pesan lewat WA {{wa}}.",
              "Konfirmasi antar: Pesanan Bapak/Ibu sudah kami siapkan, total Rp____________. Kami antar sekitar jam ____________, pembayaran bisa tunai/QRIS saat barang tiba.",
              "Info stok: Barang ____________ sudah ready lagi di toko. Yang kemarin kehabisan, silakan mampir atau pesan lewat WA.",
            ],
          },
          {
            heading: "Pengingat piutang",
            items: [
              "Halo Bapak/Ibu, mengingatkan catatan belanja di {{nama_usaha}} sebesar Rp____________ dari tanggal ____________. Boleh dibayar saat mampir berikutnya atau transfer, terima kasih banyak.",
              "Sesudah dibayar: Terima kasih Bapak/Ibu, pembayaran Rp____________ sudah kami catat, sisa catatan Rp____________. Sehat selalu.",
            ],
          },
        ],
      },
    ],
  },
  "rosok-lapak": {
    headline: "Dokumen timbangan, pilahan, dan modal tunai lapak",
    intro:
      "Set dokumen Agen Rosok & Bank Sampah mengikuti uang yang berputar di timbangan: terima dan timbang barang warga, pilah per kategori, papan harga beli harian, modal tunai, simpan dengan aman, jual ke pengepul, sampai formulir nasabah bank sampah. Kolomnya soal kilo per jenis barang, bukan dokumen dagang umum.",
    documents: [
      {
        id: "sop-terima-timbang-rosok",
        category: "SOP penerimaan",
        title: "SOP Terima & Timbang Barang Rosok",
        purpose:
          "Setiap barang yang dibeli dari warga tertimbang, terkategori, dan terbayar dengan harga yang jelas di depan penjual.",
        useWhen: "Dipakai setiap penjual datang ke lapak atau barang dijemput dari bengkel/warung.",
        sections: [
          {
            heading: "Urutan terima barang",
            items: [
              "Sapa penjual, tanyakan jenis barang yang dibawa, dan arahkan ke area timbang per kategori.",
              "Pilah kasar dulu sebelum timbang: besi, kardus, plastik, botol, logam campuran, dan lainnya dipisah.",
              "Timbang per kategori di depan penjual; sebutkan berat dan harga per kilo hari ini sebelum menghitung total.",
              "Kurangi berat kotoran/air/tanah yang menempel sesuai kesepakatan yang disampaikan terbuka.",
              "Hitung total, bayar tunai/transfer, dan catat transaksi di catatan modal tunai hari itu.",
              "Barang langsung masuk bak/karung kategorinya, tidak menumpuk di area timbang.",
            ],
          },
          {
            heading: "Barang yang ditolak",
            items: [
              "Barang yang diduga hasil curian, fasilitas umum, atau milik orang lain tanpa kejelasan ditolak dengan sopan.",
              "Limbah berbahaya, bahan kimia, dan barang berbau menyengat tidak diterima di lapak.",
              "Barang basah berat karena air ditimbang sesudah ditiriskan/dikeringkan atau harganya disesuaikan terbuka.",
            ],
          },
        ],
      },
      {
        id: "standar-pilah-rosok",
        category: "Standar pilah",
        title: "Standar Pilah Rosok per Kategori",
        purpose:
          "Pilahan yang rapi menentukan harga jual ke pengepul: kategori tercampur menurunkan nilai seluruh karung.",
        useWhen: "Ditempel di area pilah dan dipakai melatih pekerja baru.",
        sections: [
          {
            heading: "Kategori utama lapak",
            items: [
              "Besi: besi tua, seng, kawat, dan logam besi dipisah dari aluminium/tembaga/kuningan.",
              "Kardus & kertas: kardus kering dilipat dan diikat; kertas basah/kotor dipisah karena nilainya turun.",
              "Plastik: botol plastik, plastik keras, dan plastik lembaran dipisah sesuai permintaan pengepul.",
              "Botol kaca dan beling dipisah per warna bila pengepul membedakan harganya.",
              "Logam campuran bernilai tinggi (tembaga, kuningan, aluminium) disimpan di area terkunci.",
            ],
          },
          {
            heading: "Standar hasil pilah",
            items: [
              "Karung/bak diberi label kategori dan tanggal mulai diisi.",
              "Barang tajam (seng, kaca pecah) ditangani dengan sarung tangan dan disimpan tidak menghalangi jalan.",
              "Pilahan ulang dilakukan sebelum jual ke pengepul; kategori tercampur dipisahkan lagi.",
              "Sampah residu hasil pilah dibuang ke tempatnya, tidak dibakar di lapak.",
            ],
          },
        ],
      },
      {
        id: "papan-harga-beli-rosok",
        category: "Dokumen harga",
        title: "Papan Harga Beli Harian Rosok",
        purpose:
          "Harga beli per kilo yang terpampang dan diperbarui mengikuti harga pengepul, supaya penjual percaya dan margin lapak terjaga.",
        useWhen: "Diperbarui setiap harga pengepul berubah; dicek sebelum lapak buka.",
        sections: [
          {
            heading: "Format papan harga {{nama_usaha}}",
            items: [
              "Berlaku tanggal: ____________  Jam buka: {{jam_operasional}}  WA: {{wa}}",
              "Besi: Rp____________/kg   Kardus: Rp____________/kg   Kertas: Rp____________/kg",
              "Botol plastik: Rp____________/kg   Plastik keras: Rp____________/kg   Plastik lembaran: Rp____________/kg",
              "Aluminium: Rp____________/kg   Tembaga: Rp____________/kg   Kuningan: Rp____________/kg",
              "Botol kaca: Rp____________/kg/pcs   Lainnya (____________): Rp____________/kg",
              "Harga jemput bisa berbeda dari harga antar ke lapak, disampaikan sebelum penjemputan.",
            ],
          },
          {
            heading: "Aturan harga",
            items: [
              "Harga beli dihitung dari harga pengepul terakhir dikurangi margin dan biaya angkut lapak.",
              "Perubahan harga diumumkan di papan dan status WA pada hari yang sama.",
              "Harga yang sudah disepakati sebelum timbang tidak diubah sesudah barang tertimbang.",
            ],
          },
        ],
      },
      {
        id: "catatan-modal-tunai-rosok",
        category: "Dokumen modal",
        title: "Catatan Modal Tunai & Pembelian Harian",
        purpose:
          "Modal tunai lapak terpantau: berapa keluar untuk beli barang, berapa kembali dari penjualan ke pengepul, dan berapa sisa untuk besok.",
        useWhen: "Diisi setiap transaksi beli dan ditutup setiap akhir hari.",
        sections: [
          {
            heading: "Catatan transaksi beli",
            items: [
              "Tanggal: ____________  Modal tunai awal hari: Rp____________",
              "Jam | Penjual | Kategori barang | Berat (kg) | Harga/kg | Total bayar.",
              "Total pembelian hari ini: Rp____________  Total kilo masuk: ________ kg",
              "Pengeluaran lain: bensin jemput Rp________, karung/tali Rp________, upah Rp________.",
              "Sisa modal tunai akhir hari: Rp____________",
            ],
          },
          {
            heading: "Aturan modal",
            items: [
              "Modal beli dan uang pribadi dipisahkan; kekurangan modal dicatat sebagai suntikan, bukan diambil diam-diam.",
              "Pembelian besar di atas Rp____________ hanya bila harga pengepul dan jadwal jualnya sudah jelas.",
              "Stok menumpuk tanpa jadwal jual berarti pembelian kategori itu diperlambat sampai stok berkurang.",
            ],
          },
        ],
      },
      {
        id: "sop-simpan-keselamatan-lapak",
        category: "SOP lapak",
        title: "SOP Simpan Barang & Keselamatan Lapak",
        purpose:
          "Lapak rapi, aman untuk pekerja dan penjual, dan stok terlindung dari hujan serta pencurian.",
        useWhen: "Checklist harian area lapak dan saat menutup lapak.",
        sections: [
          {
            heading: "Penataan stok",
            items: [
              "Karung dan bak pilah disusun per kategori dengan label; jalan masuk dan area timbang selalu bebas.",
              "Kardus dan kertas disimpan di area beratap/tertutup terpal, tidak menyentuh tanah basah.",
              "Logam bernilai tinggi dan timbangan disimpan terkunci saat lapak tutup.",
              "Barang berat ditumpuk stabil, tidak miring ke arah jalan atau tempat orang lewat.",
            ],
          },
          {
            heading: "Keselamatan",
            items: [
              "Sarung tangan dipakai saat pilah besi, seng, dan kaca; luka kecil langsung dibersihkan dan ditutup.",
              "Alat potong dan magnet disimpan di tempat tetap, tidak berserakan di tumpukan barang.",
              "Area lapak dibersihkan dari paku, kaca pecah, dan tumpahan oli setiap tutup.",
              "Anak kecil tidak bermain di area tumpukan dan timbangan.",
            ],
          },
        ],
      },
      {
        id: "formulir-jual-pengepul",
        category: "Formulir",
        title: "Formulir Jual ke Pengepul & Selisih Timbangan",
        purpose:
          "Penjualan stok ke pengepul tercatat per kategori dan harga, dan selisih timbangan lapak vs pengepul bisa dievaluasi.",
        useWhen: "Diisi setiap pengiriman/penjualan stok ke pengepul besar.",
        sections: [
          {
            heading: "Data penjualan",
            items: [
              "Tanggal jual: ____________  Pengepul: __________________  Kendaraan: __________________",
              "Kategori | Berat timbang lapak (kg) | Berat timbang pengepul (kg) | Harga/kg | Total.",
              "Total penjualan: Rp____________  Biaya angkut: Rp____________  Diterima bersih: Rp____________",
              "Pembayaran: tunai / transfer, tanggal diterima: ____________",
            ],
          },
          {
            heading: "Evaluasi selisih",
            items: [
              "Selisih berat per kategori dicatat persennya; selisih besar berulang ditanyakan penyebabnya ke pengepul.",
              "Harga pengepul terakhir per kategori menjadi dasar papan harga beli berikutnya.",
              "Kategori yang marginnya tipis sesudah biaya angkut dievaluasi: naikkan pilahan, cari pengepul lain, atau kurangi pembelian.",
            ],
          },
        ],
      },
      {
        id: "formulir-nasabah-bank-sampah",
        category: "Formulir",
        title: "Formulir Nasabah Bank Sampah",
        purpose:
          "Warga yang menabung sampah tercatat saldo kilo dan rupiahnya, sehingga bank sampah berjalan transparan seperti tabungan.",
        useWhen: "Diisi saat warga mendaftar dan setiap setoran sampah ditimbang.",
        sections: [
          {
            heading: "Data nasabah",
            items: [
              "Nama nasabah: __________________  Alamat: ________________________________  WA: __________________",
              "No. buku/kartu nasabah: ____________  Tanggal daftar: ____________",
              "Jadwal setoran: ____________  Lokasi setoran: {{alamat}}",
            ],
          },
          {
            heading: "Catatan setoran & penarikan",
            items: [
              "Tanggal | Jenis sampah | Berat (kg) | Harga/kg | Nilai setoran | Saldo.",
              "Penarikan: tanggal ____________, jumlah Rp____________, tanda tangan nasabah dan petugas.",
              "Harga setoran mengikuti papan harga beli {{nama_usaha}} pada tanggal setoran.",
              "Saldo nasabah dibacakan/difoto ke WA nasabah setiap selesai setoran.",
            ],
          },
        ],
      },
      {
        id: "script-wa-rosok",
        category: "Script WhatsApp",
        title: "Script WhatsApp Jemput Rosok, Harga & Komplain Timbangan",
        purpose:
          "Contoh pesan untuk menawarkan penjemputan ke bengkel/warung/warga, mengumumkan harga, dan merespons selisih timbangan.",
        useWhen: "Dipakai saat penawaran jemput bola dan chat penjual langganan.",
        sections: [
          {
            heading: "Penawaran jemput",
            items: [
              "Halo Kak, saya dari {{nama_usaha}}. Kami beli rosok: besi, kardus, plastik, botol, dan logam campuran. Harga hari ini bisa saya kirimkan, dan untuk jumlah banyak kami bisa jemput ke lokasi area {{alamat}}. Boleh info barang yang mau dijual?",
              "Konfirmasi jemput: Besok kami jemput jam ____________ ke ____________. Barang ditimbang di lokasi dan langsung dibayar tunai/transfer. Terima kasih Kak.",
              "Info harga: Harga beli {{nama_usaha}} per ____________ — besi Rp________/kg, kardus Rp________/kg, botol plastik Rp________/kg. Lapak buka {{jam_operasional}}, WA {{wa}}.",
            ],
          },
          {
            heading: "Komplain timbangan/harga",
            items: [
              "Terima kasih sudah menyampaikan Kak. Timbangan kami bisa dicek ulang bersama di lapak, dan harga per kilo mengikuti papan harga hari ini.",
              "Bila ada selisih hitung, kami perbaiki dan kekurangannya kami bayarkan. Catatan transaksinya kami buka untuk Kakak.",
              "Komplain dicatat: tanggal, penjual, kategori, masalah, penyelesaian — timbangan yang sering dikomplain wajib dikalibrasi/diganti.",
            ],
          },
        ],
      },
    ],
  },
  "ayam-geprek-rumahan": {
    headline: "Dokumen dapur geprek, dari marinasi sampai sambal dadakan",
    intro:
      "Set dokumen Ayam Geprek & Ayam Crispy Rumahan mengikuti alur dapur rumahan: marinasi dan penepungan, goreng per gelombang jam makan, sambal bawang digeprek dadakan per level pedas, keamanan pangan ayam, stok dan belanja bahan, pesanan WhatsApp/online/titip, sampai catatan komplain. Ini dokumen operasional di luar kaki5 — menu dan pesanan di aplikasi tetap kamu isi sendiri.",
    /* 11 dokumen final (termasuk 3 dokumen SDM) ada di
       ayam-geprek-draft.ts dan dipasang lewat THICKENED_DOCUMENTS
       di bawah, sama seperti lima blueprint perdalan. */
    documents: [],
  },
  "es-teh-jumbo": {
    headline: "Dokumen gerobak es teh, dari survei titik sampai serah terima penjaga",
    intro:
      "Set dokumen Es Teh Jumbo Gerobakan mengikuti alur gerobak minuman volume: survei titik dan izin lapak, seduh biang teh dan sirup gula terukur, stok minimum dan belanja bahan, saji cup dan mesin sealer, kebersihan air dan es, buka-tutup dan kas, script WhatsApp pesanan rombongan, sampai dokumen SDM penjaga gerobak. Ini dokumen operasional di luar kaki5 — menu dan penjualan di aplikasi tetap kamu isi sendiri.",
    /* 11 dokumen final (termasuk 3 dokumen SDM) ada di
       es-teh-jumbo-draft.ts dan dipasang lewat
       THICKENED_DOCUMENTS di bawah, sama seperti Ayam Geprek. */
    documents: [],
  },
};

/* Dokumen SDM per blueprint (keputusan pemilik 2026-12-11: manajemen
   SDM masuk bab materi dan dokumennya dirujuk dari bab itu). Tiga
   dokumen yang sama bentuknya — uraian tugas, jadwal & upah,
   pelatihan–penilaian–serah terima — tapi isinya ditulis dari
   konteks tiap usaha: peran, pola jadwal, dasar upah, materi
   pelatihan, dan ukuran penilaian berbeda-beda, bukan satu template
   SDM umum. Skalanya mengikuti bisnisnya: usaha rumahan mulai dari
   helper harian, usaha berlapak/toko dari penjaga shift. */
interface HrContext {
  short: string;
  usaha: string;
  sdmIntro: string;
  roles: string[];
  schedule: string[];
  payBasis: string[];
  bonusBasis: string;
  training: string[];
  metrics: string[];
  handover: string[];
}

const HR_CONTEXTS: Record<BlueprintSlug, HrContext> = {
  "snack-box-rumahan": {
    short: "snack-box",
    usaha: "Snack Box Rumahan",
    sdmIntro:
      "Set ini dilengkapi dokumen SDM dapur pesanan: uraian tugas pemilik–helper produksi–helper packing/antar, jadwal berbasis pesanan dan upah helper, serta pelatihan–penilaian–serah terima helper.",
    roles: [
      "Pemilik / dapur utama: menerima pesanan dan DP, menentukan paket dan harga, belanja bahan, memimpin produksi, cek kualitas terakhir, dan memegang kas usaha.",
      "Helper produksi harian: membantu persiapan bahan, membentuk/menggoreng/mengukus mengikuti resep gram, dan membersihkan dapur sesudah produksi. Dipanggil pada hari ada pesanan besar.",
      "Helper packing & antar: menyusun isi box sesuai paket, menghitung box dua kali, menyiapkan kardus antar, dan mengantar/menemani pengantaran bila pemilik tetap di dapur.",
      "Satu orang boleh merangkap helper produksi dan packing pada pesanan kecil; perangkapan ditulis supaya tidak ada tahap yang terlewat.",
    ],
    schedule: [
      "Jadwal mengikuti pesanan, bukan jam kantor: jam masuk helper dihitung mundur dari jam box harus tiba (lihat SOP Produksi per Batch).",
      "Helper harian dikabari minimal H-1: tanggal, jam masuk, perkiraan jam selesai, jumlah box, dan tugasnya hari itu.",
      "Pesanan pagi berarti helper masuk lebih awal; sepakati batas jam masuk paling pagi dan kompensasinya sejak awal.",
      "Catat kehadiran per hari produksi: nama, jam masuk–pulang, jumlah box yang dikerjakan.",
    ],
    payBasis: [
      "Dasar upah helper (pilih satu dan tulis): per hari produksi Rp________ / per 50 box Rp________ / per jam Rp________.",
      "Upah helper masuk hitungan HPP per box sebagai biaya tenaga; pesanan yang memakai helper tidak boleh dihargai sama persis dengan pesanan dikerjakan sendiri tanpa menghitungnya.",
      "Pembayaran upah: sesudah pesanan selesai dan pelunasan pelanggan diterima, atau mingguan setiap hari ________. Tulis pilihannya.",
      "Uang makan/transport helper antar: Rp________ per hari antar, dibayar terpisah dari upah produksi.",
    ],
    bonusBasis:
      "box selesai tepat waktu, tidak ada isi box yang salah/kurang, dan tidak ada komplain pelanggan pada pesanan yang dikerjakannya",
    training: [
      "Resep standar dalam gram dan cara menimbang adonan/isian per buah sampai ukuran seragam.",
      "SOP Kebersihan & Keamanan Pangan Dapur Rumahan: cuci tangan, pisah bahan mentah–matang, makanan jadi tidak disentuh tangan kosong.",
      "Urutan produksi per batch dan cek kualitas sebelum packing (cicip satu dari tiap batch).",
      "Cara menyusun isi box per paket, menghitung box dua kali, dan menulis nama pemesan di kardus antar.",
      "Sikap saat mengantar: menyerahkan ke nama penerima, menyebutkan jumlah box, dan mengonfirmasi penerimaan.",
    ],
    metrics: [
      "Box selesai per jam produksi dibanding patokan kapasitas dapur.",
      "Ketepatan jam antar pada pesanan yang dibantu/diantarkan.",
      "Jumlah kesalahan isi box, box rusak, dan komplain per 100 box.",
      "Kebersihan dapur sesudah produksi dan ketepatan jam masuk yang disepakati.",
    ],
    handover: [
      "Resep standar, daftar paket dan harga, serta catatan pesanan berjalan diserahkan tertulis, bukan hanya di kepala helper.",
      "Daftar pelanggan rutin dan jadwal acara mereka tetap milik usaha {{nama_usaha}}; helper tidak membawa daftar itu untuk usaha sendiri.",
      "Stok bahan dan kemasan dihitung bersama; kunci dapur/rumah yang pernah dipegang dikembalikan.",
      "Upah dan bonus terakhir dihitung sampai hari kerja terakhir dan dicatat tanda terimanya.",
    ],
  },
  "dimsum-frozen": {
    short: "dimsum",
    usaha: "Dimsum Frozen",
    sdmIntro:
      "Set ini dilengkapi dokumen SDM produksi batch: uraian tugas pemilik–helper bentuk/kukus–helper packing/freezer, jadwal hari produksi dan upah per batch, serta pelatihan–penilaian–serah terima helper.",
    roles: [
      "Pemilik / produksi utama: menentukan target batch dari stok dan pesanan reseller, memegang resep adonan, QC rasa, harga dua jalur, dan kas.",
      "Helper bentuk & kukus: menimbang isian per pcs, membentuk dimsum, mengukus per loyang dengan waktu standar, dan memisahkan pcs sobek/gagal.",
      "Helper packing & freezer: mendinginkan, membekukan, vacuum/seal per pack, memberi label batch, menyusun freezer FIFO, dan mencatat kartu stok.",
      "Admin reseller & antar (bisa pemilik): menerima pesanan reseller, menyiapkan pack sesuai formulir, dan mengantar dengan rantai dingin terjaga.",
    ],
    schedule: [
      "Jadwal mengikuti hari produksi batch: hari ________ dan ________, atau saat stok freezer menyentuh batas minimum.",
      "Jam masuk helper dihitung dari target batch hari itu: target ________ pcs / ________ pack, perkiraan selesai pukul ________.",
      "Hari tanpa produksi dipakai untuk antar reseller, belanja bahan, dan bersih-bersih area produksi — tulis siapa yang masuk.",
      "Catat kehadiran per hari produksi beserta jumlah pcs bagus dan pack jadi hari itu.",
    ],
    payBasis: [
      "Dasar upah helper (pilih satu dan tulis): per hari produksi Rp________ / per batch Rp________ / per 100 pcs bagus Rp________.",
      "Upah per pcs hanya dihitung dari pcs yang lolos QC, supaya kecepatan tidak mengorbankan bentuk dan rasa.",
      "Upah masuk HPP per pcs/pack; jalur reseller yang marginnya lebih tipis tetap harus menutup upah produksi.",
      "Pembayaran upah: mingguan setiap hari ________ / sesudah penjualan pack batch itu. Tulis pilihannya.",
    ],
    bonusBasis:
      "pcs lolos QC mencapai target batch, pack berlabel benar dan tersusun FIFO, serta tidak ada retur reseller karena kualitas/label",
    training: [
      "Standar Adonan & QC per Pcs: resep gram, berat isian per pcs, dan cek contoh kukus sebelum membentuk seluruh batch.",
      "Teknik membentuk siomay, hakau, dan lumpia kulit tahu sampai lipatan tertutup dan ukuran seragam.",
      "SOP Kukus, Dinginkan & Bekukan: waktu kukus per varian, pendinginan, pembekuan sebelum vacuum, dan larangan membekukan ulang yang sudah mencair.",
      "Label batch dan kedaluwarsa, susunan freezer FIFO, dan pengisian kartu stok freezer.",
      "Kebersihan area produksi dan pemisahan bahan mentah ayam/udang dari dimsum matang.",
    ],
    metrics: [
      "Pcs bagus per hari produksi dan persentase pcs gagal/sobek.",
      "Ketepatan label batch, tanggal kedaluwarsa, dan rotasi FIFO di freezer.",
      "Retur dan komplain reseller per batch yang dikerjakannya.",
      "Kebersihan area produksi dan ketepatan jam masuk hari produksi.",
    ],
    handover: [
      "Resep adonan, standar QC, dan catatan batch terakhir diserahkan tertulis; stok freezer dihitung bersama per varian dan tanggal batch.",
      "Daftar reseller, harga reseller, dan tempo pembayaran tetap milik usaha {{nama_usaha}}.",
      "Kunci freezer/ruang produksi dan alat vacuum yang pernah dipegang dikembalikan dalam keadaan bersih.",
      "Upah dan bonus terakhir dihitung sampai batch terakhir yang dikerjakan dan dicatat tanda terimanya.",
    ],
  },
  "kopi-gerobak": {
    short: "kopi-gerobak",
    usaha: "Kopi Gerobakan",
    sdmIntro:
      "Set ini dilengkapi dokumen SDM gerobak: uraian tugas pemilik–penjaga gerobak–helper setup/preorder, jadwal per sesi mangkal dan upah per sesi, serta pelatihan–penilaian–serah terima penjaga gerobak.",
    roles: [
      "Pemilik / operator utama: memilih titik dan jadwal mangkal, belanja bahan, memegang kas dan QRIS, menentukan menu dan harga cup.",
      "Penjaga gerobak per sesi: setup gerobak di titik, meracik sesuai takaran standar, melayani antrean, mencatat penjualan di kaki5, dan rekap kas–waste saat tutup sesi.",
      "Helper setup & preorder (bila ada): membantu angkut dan setup, menyiapkan pesanan kantor/rombongan, dan mengantar preorder dekat titik.",
      "Penjaga gerobak tidak mengubah takaran, harga, atau promo tanpa persetujuan pemilik; perubahan dicatat di catatan titik.",
    ],
    schedule: [
      "Jadwal per sesi mangkal, bukan per hari penuh: sesi pagi pukul ________–________ di titik ________, sesi sore pukul ________–________ di titik ________.",
      "Penjaga datang ________ menit sebelum jam ramai untuk setup; keterlambatan setup adalah kehilangan penjualan, bukan sekadar telat.",
      "Jadwal mingguan ditulis di gerobak dan WhatsApp {{wa}} supaya pembeli tahu titik dan jam yang sama.",
      "Catat kehadiran per sesi beserta titik mangkal dan cuaca hari itu (nyambung ke Catatan Titik Mangkal).",
    ],
    payBasis: [
      "Dasar upah penjaga (pilih satu dan tulis): per sesi mangkal Rp________ / per hari (2 sesi) Rp________ / upah pokok + bonus cup.",
      "Upah per sesi masuk biaya tetap harian; titik yang cup-nya tidak menutup upah + bahan harus dievaluasi jam/titiknya.",
      "Uang transport ke titik mangkal: Rp________ per sesi, dibayar terpisah bila titiknya jauh.",
      "Pembayaran upah: harian sesudah rekap kas / mingguan setiap hari ________. Tulis pilihannya.",
    ],
    bonusBasis:
      "cup terjual per sesi mencapai target titik itu, waste susu/es rendah, dan rekap kas–QRIS cocok tanpa selisih",
    training: [
      "Standar Racik Menu Inti: takaran mililiter/gram tiap menu sampai rasa cup sama siapa pun yang meracik.",
      "SOP Buka Gerobak & Setup Titik Mangkal serta urutan tutup dan rekap.",
      "SOP Kebersihan Es, Susu & Peralatan Gerobak, termasuk batas pakai susu terbuka dan es batu.",
      "Melayani antrean jam ramai dan SOP Antrean & Pesanan Kantor/Rombongan.",
      "Mencatat penjualan di kaki5, menerima QRIS/tunai, dan mengisi Rekap Kas, QRIS & Waste Harian.",
    ],
    metrics: [
      "Cup terjual per sesi dan per titik dibanding target titik itu.",
      "Waste susu, es, dan cup per sesi.",
      "Selisih kas/QRIS dan kelengkapan rekap tutup sesi.",
      "Ketepatan setup sebelum jam ramai dan komplain rasa/pelayanan.",
    ],
    handover: [
      "Takaran standar, jadwal titik, dan catatan titik terakhir diserahkan tertulis; stok bahan, cup, dan es dihitung bersama.",
      "Kas sesi terakhir direkap dan diserahkan; akses QRIS/aplikasi kaki5 usaha diganti kata sandinya bila pernah dibagikan.",
      "Kunci gerobak, cooler box, dan peralatan yang pernah dipegang dikembalikan bersih.",
      "Upah dan bonus sesi terakhir dihitung dan dicatat tanda terimanya.",
    ],
  },
  "laundry-kiloan": {
    short: "laundry",
    usaha: "Laundry Kiloan",
    sdmIntro:
      "Set ini dilengkapi dokumen SDM laundry: uraian tugas penerimaan–produksi–setrika/packing–antar-jemput, jadwal shift dan upah/bonus per kilo, serta pelatihan–penilaian–serah terima karyawan.",
    roles: [
      "Pemilik / kasir utama: memegang kas dan nota, menentukan harga dan garansi, mengecek rekap harian, dan menangani komplain besar.",
      "Petugas penerimaan: menimbang di depan pelanggan, menghitung potong, memberi tag tiap pakaian, mencatat noda/kerusakan, dan menerbitkan nota dari aplikasi Laundry.",
      "Operator cuci–kering: sortir warna/bahan/noda, dosis deterjen per beban, antrean mesin mengikuti janji selesai, dan cek kualitas sebelum setrika.",
      "Operator setrika & packing: menyetrika, melipat, memberi parfum, packing berlabel nama–tanggal, dan menyusun rak siap ambil per tanggal selesai.",
      "Petugas antar-jemput: menjalankan rute terjadwal, mencatat kilo jemput/antar, dan menyerahkan cucian dengan cek jumlah potong dan pembayaran.",
    ],
    schedule: [
      "Shift mengikuti jam operasional {{jam_operasional}}: shift pagi pukul ________–________, shift sore pukul ________–________, dengan serah terima kas dan cucian belum selesai di pergantian shift.",
      "Hari libur karyawan bergiliran supaya laundry tetap buka; jadwal libur ditulis sebulan di depan.",
      "Jam ramai antar-jemput tidak boleh mengosongkan meja penerimaan; atur siapa yang tetap di toko.",
      "Catat kehadiran per shift beserta kilo masuk dan kilo selesai shift itu.",
    ],
    payBasis: [
      "Dasar upah (pilih dan tulis per posisi): bulanan Rp________ / harian Rp________ / per kilo selesai Rp________ untuk operator produksi.",
      "Upah per kilo hanya untuk kilo yang selesai tepat waktu dan lolos cek kualitas, supaya kecepatan tidak mengorbankan hasil.",
      "Tunjangan antar-jemput: Rp________ per rute / per titik antar, di luar upah pokok.",
      "Pembayaran upah: tanggal ________ tiap bulan / mingguan hari ________. Tulis pilihannya dan jangan terlambat tanpa pemberitahuan.",
    ],
    bonusBasis:
      "kilo selesai per shift mencapai target, cucian tepat waktu, tidak ada pakaian tertukar/hilang, dan rekap kas–nota cocok",
    training: [
      "SOP Terima, Timbang & Catat Pakaian, termasuk cara menjelaskan berat dan janji selesai ke pelanggan.",
      "SOP Sortir Warna, Bahan & Noda serta dosis deterjen/pelembut per beban mesin.",
      "SOP Cuci, Kering & Setrika dan cek kualitas sebelum packing.",
      "SOP Packing, Label & Rak Siap Ambil serta serah terima dan penanganan komplain di tempat.",
      "SOP Antar-Jemput Cucian, perawatan dasar mesin, dan pengisian Catatan Pakaian Tertukar, Hilang & Rusak.",
    ],
    metrics: [
      "Kilo masuk dan kilo selesai per shift dibanding target posisi itu.",
      "Persentase cucian selesai tepat waktu dan jumlah komplain per minggu.",
      "Pakaian tertukar, hilang, atau rusak pada shift/tahap yang dikerjakannya.",
      "Selisih kas–nota, kebersihan area kerja, dan ketepatan jam masuk shift.",
    ],
    handover: [
      "Daftar cucian belum selesai, cucian siap ambil belum diambil, dan piutang pelanggan diserahkan tertulis per nama dan tanggal.",
      "Kas, nota berjalan, dan kunci toko dihitung/diserahkan bersama pemilik; akses aplikasi Laundry diganti kata sandinya.",
      "Seragam, tag, dan alat kerja yang pernah dipegang dikembalikan; kondisi mesin yang terakhir dipakai dicatat.",
      "Upah dan bonus terakhir dihitung sampai shift terakhir dan dicatat tanda terimanya.",
    ],
  },
  "toko-kelontong": {
    short: "kelontong",
    usaha: "Toko Kelontong Modern",
    sdmIntro:
      "Set ini dilengkapi dokumen SDM toko: uraian tugas pemilik–penjaga toko/kasir–helper kulakan/antar, jadwal shift dan upah/bonus ketepatan stok-kas, serta pelatihan–penilaian–serah terima penjaga toko.",
    roles: [
      "Pemilik: menentukan kategori dan harga, kulakan ke grosir/distributor, memegang batas piutang, dan membaca laporan perputaran mingguan.",
      "Penjaga toko / kasir shift: melayani pembeli, menjalankan kasir aplikasi Retail, menjaga display dan label harga, mencatat piutang sesuai batas, dan rekap kas tiap tutup shift.",
      "Helper kulakan & antar: membantu menerima dan mengecek barang supplier, menyusun rak FIFO, stok opname barang andalan, dan mengantar order warga sekitar.",
      "Penjaga toko tidak memberi piutang di atas batas, mengubah harga, atau mengambil barang untuk pribadi tanpa dicatat sebagai pembelian.",
    ],
    schedule: [
      "Shift mengikuti jam buka toko {{jam_operasional}}: shift pagi pukul ________–________, shift malam pukul ________–________, serah terima kas dan catatan piutang di pergantian shift.",
      "Jadwal kulakan dan stok opname ditulis tetap (hari ________) supaya tidak mengganggu jam belanja ramai.",
      "Hari libur penjaga bergiliran; toko tidak tutup mendadak karena jadwal libur tidak diatur.",
      "Catat kehadiran per shift beserta omzet dan selisih kas shift itu.",
    ],
    payBasis: [
      "Dasar upah penjaga (pilih satu dan tulis): bulanan Rp________ / harian per shift Rp________.",
      "Upah adalah biaya tetap toko; omzet harian minimum harus menutupnya bersama sewa dan utilitas sebelum bicara untung.",
      "Uang makan/transport shift malam: Rp________ per shift, bila toko buka sampai malam.",
      "Pembayaran upah: tanggal ________ tiap bulan / mingguan hari ________. Tulis pilihannya.",
    ],
    bonusBasis:
      "rekap kas cocok tanpa selisih, stok opname barang andalan sesuai catatan, piutang tercatat rapi, dan rak–label harga terjaga",
    training: [
      "SOP Buka & Tutup Toko Kelontong, termasuk hitung kas awal dan rekap kas tutup shift.",
      "Kasir aplikasi Retail: scan/input barang, kembalian, dan cara mencatat penjualan non-tunai.",
      "Standar Display, Label Harga & FIFO Rak serta cek tanggal kedaluwarsa.",
      "SOP Terima Barang dari Supplier dan Formulir Retur Supplier & Barang Rusak/Kedaluwarsa.",
      "Buku Piutang Pelanggan: batas piutang, cara mencatat, dan bahasa menagih yang sopan ke tetangga.",
    ],
    metrics: [
      "Selisih kas per shift dan kelengkapan rekap tutup shift.",
      "Kesesuaian stok opname barang andalan dengan catatan aplikasi Retail.",
      "Piutang baru yang tercatat benar dan piutang lama yang tertagih.",
      "Kerapian display, label harga, barang kedaluwarsa yang ditemukan, dan komplain pembeli.",
    ],
    handover: [
      "Kas, buku piutang berjalan, dan daftar barang titipan diserahkan dan dihitung bersama pemilik.",
      "Stok barang andalan diopname bersama; selisih yang belum jelas dicatat apa adanya, bukan ditutup diam-diam.",
      "Kunci toko/gudang dikembalikan dan akses aplikasi Retail diganti kata sandinya.",
      "Upah dan bonus terakhir dihitung sampai shift terakhir dan dicatat tanda terimanya.",
    ],
  },
  "ayam-geprek-rumahan": {
    short: "ayam-geprek",
    usaha: "Ayam Geprek & Ayam Crispy Rumahan",
    sdmIntro:
      "Set ini dilengkapi dokumen SDM dapur geprek: uraian tugas pemilik–helper marinasi/goreng–helper sambal/packing/antar, jadwal per gelombang jam makan dan upah helper, serta pelatihan–penilaian–serah terima helper.",
    roles: [
      "Pemilik / dapur utama: menentukan menu, level pedas, dan harga, belanja ayam dan bahan, memegang kas, dan cek kualitas terakhir sebelum porsi keluar.",
      "Helper marinasi & goreng: menyiapkan marinasi dan penepungan sesuai takaran, menggoreng per batch gelombang jam makan, dan meniriskan ayam sampai patokan matang.",
      "Helper sambal, packing & antar: menggeprek sambal bawang dadakan per level, mengemas porsi, dan mengantar pesanan radius dekat.",
    ],
    schedule: [
      "Jadwal mengikuti dua gelombang jam makan: persiapan pagi, goreng menjelang makan siang, persiapan ulang sore, goreng menjelang makan malam.",
      "Helper dikabari minimal H-1: jam masuk, perkiraan jumlah porsi, dan tugasnya di gelombang itu.",
      "Catat kehadiran per gelombang: nama, jam masuk–pulang, jumlah porsi yang dikerjakan.",
    ],
    payBasis: [
      "Dasar upah helper (pilih satu dan tulis): per gelombang Rp________ / per hari Rp________ / per 50 porsi Rp________.",
      "Upah helper masuk biaya lain-lain per porsi di HPP; hari memakai helper tidak dihargai sama tanpa menghitungnya.",
      "Pembayaran upah: sesudah gelombang selesai atau mingguan setiap hari ________. Tulis pilihannya.",
    ],
    bonusBasis:
      "porsi keluar tepat waktu di jam ramai, level pedas sesuai pesanan, dan tidak ada komplain ayam kurang matang atau sambal tidak sesuai level",
    training: [
      "Takaran marinasi dan penepungan standar sampai lapisan crispy konsisten.",
      "Patokan ayam matang, aturan minyak, dan pemisahan ayam mentah dari makanan matang.",
      "Level pedas dari jumlah cabai dan urutan geprek dadakan per pesanan.",
      "Pengemasan porsi dan sikap saat mengantar ke pembeli.",
    ],
    metrics: [
      "Porsi selesai per gelombang dibanding patokan kapasitas dapur.",
      "Ketepatan level pedas dan kelengkapan isi porsi.",
      "Ayam sisa batch dan waste yang tercatat per gelombang.",
    ],
    handover: [
      "Stok ayam, tepung, minyak, dan kemasan dihitung bersama pemilik.",
      "Kas dan catatan pesanan belum selesai diserahkan tertulis.",
      "Kunci dapur dikembalikan dan upah terakhir dicatat tanda terimanya.",
    ],
  },
  "rosok-lapak": {
    short: "rosok",
    usaha: "Agen Rosok & Bank Sampah",
    sdmIntro:
      "Set ini dilengkapi dokumen SDM lapak: uraian tugas pemilik/penimbang–pekerja pilah–pekerja angkut/jemput, jadwal lapak dan upah per hari/kilo pilah, serta pelatihan–penilaian–serah terima pekerja lapak.",
    roles: [
      "Pemilik / penimbang utama: menentukan harga beli per jenis dari harga pengepul, memegang modal tunai, menimbang dan membayar penjual, dan memutuskan kapan menjual ke pengepul.",
      "Pekerja pilah: memilah barang per kategori dan grade, memisahkan kontaminasi, memadatkan kardus/plastik, dan menyusun stok per jenis supaya tidak tercampur lagi.",
      "Pekerja angkut & jemput: menjalankan rute jemput ke bengkel/warung/warga, memuat barang ke kendaraan, dan membantu bongkar muat penjualan ke pengepul.",
      "Admin bank sampah (bila ada): mencatat setoran nasabah, saldo tabungan sampah, dan jadwal penimbangan warga.",
      "Pekerja tidak membeli barang atas nama lapak di luar harga papan dan tidak menerima barang yang asal-usulnya mencurigakan.",
    ],
    schedule: [
      "Jam lapak {{jam_operasional}}; rute jemput terjadwal per area pada hari ________ pukul ________ supaya lapak tidak kosong saat penjual datang.",
      "Hari penjualan ke pengepul adalah hari muat besar: semua pekerja masuk lebih awal, tulis jamnya.",
      "Pekerjaan potong besi dan angkut berat tidak dikerjakan sendirian; atur pasangan kerja per tugas berisiko.",
      "Catat kehadiran per hari beserta kilo masuk dan kilo terpilah hari itu.",
    ],
    payBasis: [
      "Dasar upah pekerja (pilih satu dan tulis): harian Rp________ / per kilo terpilah bersih Rp________ / harian + bonus muat pengepul.",
      "Upah per kilo pilah hanya untuk hasil pilah yang bersih per grade, supaya kecepatan tidak menurunkan harga jual ke pengepul.",
      "Uang makan dan bensin jemput: Rp________ per hari/rute, dicatat terpisah dari modal tunai pembelian barang.",
      "Pembayaran upah: harian sesudah rekap kas / mingguan hari ________. Tulis pilihannya.",
    ],
    bonusBasis:
      "kilo terpilah bersih mencapai target, selisih timbangan dengan pengepul kecil, tidak ada kecelakaan kerja, dan komplain timbangan dari penjual tidak ada",
    training: [
      "Standar Pilah Rosok per Kategori: grade besi, plastik, kardus, botol, dan logam campuran serta kontaminasi yang menurunkan harga.",
      "SOP Terima & Timbang Barang Rosok: timbang di depan penjual, nota beli, dan pertanyaan asal barang yang mencurigakan.",
      "SOP Simpan Barang & Keselamatan Lapak: APD, cara memotong dan mengangkat besi, penataan stok jauh dari sumber api.",
      "Papan Harga Beli Harian: cara membaca harga per jenis dan batas pekerja boleh menawar.",
      "Formulir Nasabah Bank Sampah dan cara mencatat setoran warga bila lapak melayani bank sampah.",
    ],
    metrics: [
      "Kilo terpilah bersih per hari dan persentase kontaminasi yang ditemukan pengepul.",
      "Selisih timbangan lapak vs pengepul pada penjualan yang dibantu memuatnya.",
      "Kecelakaan/nyaris celaka dan kepatuhan memakai APD.",
      "Komplain penjual soal timbangan/harga dan ketepatan jam masuk.",
    ],
    handover: [
      "Stok per jenis dihitung/ditimbang bersama, termasuk barang titipan nasabah bank sampah dan saldonya.",
      "Modal tunai dan catatan pembelian harian direkap dan diserahkan; utang/piutang pekerja dicatat apa adanya.",
      "Kunci lapak/gudang, timbangan, dan alat potong yang pernah dipegang dikembalikan; kondisi alat dicatat.",
      "Upah dan bonus terakhir dihitung sampai hari kerja terakhir dan dicatat tanda terimanya.",
    ],
  },
  "es-teh-jumbo": {
    short: "es-teh-jumbo",
    usaha: "Es Teh Jumbo Gerobakan",
    sdmIntro:
      "Set ini dilengkapi dokumen SDM penjaga gerobak: uraian tugas pemilik–penjaga gerobak, jadwal shift dan upah penjaga, serta pelatihan–penilaian–serah terima penjaga.",
    roles: [
      "Pemilik: menentukan titik mangkal, menu dan harga, takaran biang dan sirup, belanja bahan, dan memegang rekap kas.",
      "Penjaga gerobak: menyeduh biang dan sirup sesuai takaran, menyaji dan men-seal cup, melayani pembeli, mencatat penjualan, dan menjaga kebersihan gerobak, air, dan es.",
      "Penjaga tidak mengubah takaran, harga, atau ukuran cup di luar ketetapan pemilik, dan melaporkan stok yang menipis sebelum jam ramai.",
    ],
    schedule: [
      "Shift mengikuti jam haus titik mangkal: persiapan sebelum jam ramai pertama, jualan, lalu bersih-bersih dan rekap sesudah tutup.",
      "Jadwal penjaga dikabari minimal H-1: titik, jam masuk–pulang, dan target cup hari itu.",
      "Catat kehadiran per shift beserta cup terjual dan sisa biang/sirup hari itu.",
    ],
    payBasis: [
      "Dasar upah penjaga (pilih satu dan tulis): per shift Rp________ / per hari Rp________ / per 50 cup Rp________.",
      "Upah penjaga masuk biaya lain-lain per cup di HPP; hari memakai penjaga tidak dihargai sama tanpa menghitungnya.",
      "Pembayaran upah: sesudah rekap kas tutup / mingguan setiap hari ________. Tulis pilihannya.",
    ],
    bonusBasis:
      "cup terjual mencapai target shift, rasa konsisten tanpa komplain takaran, kas cocok tanpa selisih, dan gerobak bersih saat serah terima",
    training: [
      "Takaran seduh biang teh dan sirup gula standar sampai rasa cup pertama dan terakhir sama.",
      "Urutan saji cup dan pemakaian mesin sealer, termasuk uji seal sebelum jam ramai.",
      "Kebersihan air, es kristal, dan gerobak serta batas simpan biang dan sirup.",
      "Pencatatan penjualan, kas buka-tutup, dan sikap melayani antrean jam haus.",
    ],
    metrics: [
      "Cup terjual per shift dibanding target titik mangkal.",
      "Komplain rasa/takaran dan cup gagal seal yang tercatat.",
      "Selisih kas tutup shift dan kelengkapan catatan stok.",
      "Kebersihan gerobak dan ketepatan jam buka.",
    ],
    handover: [
      "Kas, sisa biang dan sirup, stok cup dan bahan dihitung bersama pemilik.",
      "Catatan penjualan dan pesanan rombongan yang belum selesai diserahkan tertulis.",
      "Kunci gerobak dikembalikan dan upah terakhir dicatat tanda terimanya.",
    ],
  },
};

function hrDocuments(ctx: HrContext): TemplateDocument[] {
  return [
    {
      id: `uraian-tugas-${ctx.short}`,
      category: "Dokumen SDM",
      title: `Uraian Tugas & Pembagian Peran ${ctx.usaha}`,
      purpose: `Menulis siapa mengerjakan apa di ${ctx.usaha} {{nama_usaha}} supaya pekerjaan tidak bergantung pada ingatan pemilik dan orang baru tahu batas tugasnya sejak hari pertama.`,
      useWhen:
        "Dipakai saat mulai memakai helper/karyawan pertama, saat menambah posisi, dan ditempel/dibacakan ulang bila pembagian tugas mulai tumpang tindih.",
      sections: [
        {
          heading: "Peran dan tanggung jawab",
          items: ctx.roles,
        },
        {
          heading: "Aturan kerja yang disepakati di awal",
          items: [
            "Jam masuk, jam pulang, hari libur, dan cara izin tidak masuk ditulis sebelum mulai bekerja; izin mendadak dikabari ke {{wa}} sesegera mungkin.",
            "Uang usaha, stok, dan alat tidak dipakai untuk keperluan pribadi tanpa izin dan catatan.",
            "Masalah dengan pelanggan, barang rusak/hilang, dan selisih kas dilaporkan hari itu juga, bukan ditutup sendiri.",
            "Kesepakatan kerja sederhana ditandatangani dua pihak: nama, posisi, dasar upah, jam kerja, dan tanggal mulai. Sesuaikan isinya dengan ketentuan ketenagakerjaan yang berlaku di daerahmu.",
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
      id: `jadwal-upah-${ctx.short}`,
      category: "Dokumen SDM",
      title: `Jadwal Kerja, Upah & Bonus ${ctx.usaha}`,
      purpose: `Mengatur jadwal kerja, dasar upah, dan bonus ${ctx.usaha} secara tertulis supaya upah masuk hitungan biaya usaha dan tidak jadi sumber salah paham.`,
      useWhen:
        "Diisi sebelum helper/karyawan mulai, ditinjau ulang saat volume usaha berubah, dan dipakai tiap periode pembayaran upah.",
      sections: [
        {
          heading: "Pola jadwal kerja",
          items: ctx.schedule,
        },
        {
          heading: "Dasar upah dan pembayaran",
          items: ctx.payBasis,
        },
        {
          heading: "Bonus dan catatan pembayaran",
          items: [
            `Bonus Rp________ per periode bila ${ctx.bonusBasis}.`,
            "Bonus dihitung dari catatan yang bisa dicek dua pihak (rekap kas, catatan produksi/penjualan, catatan komplain), bukan dari perasaan.",
            "Catatan pembayaran: tanggal | nama | periode/jumlah kerja | upah | bonus | potongan (bila ada, sebutkan alasannya) | total diterima | tanda tangan penerima.",
            "Keterlambatan pembayaran upah dikabari sebelum tanggalnya beserta tanggal pengganti; upah yang sering telat membuat orang bagus pergi lebih dulu.",
          ],
        },
      ],
    },
    {
      id: `pelatihan-penilaian-serah-terima-${ctx.short}`,
      category: "Dokumen SDM",
      title: `Checklist Pelatihan, Penilaian & Serah Terima ${ctx.usaha}`,
      purpose: `Memastikan helper/karyawan baru ${ctx.usaha} dilatih dari SOP tertulis, dinilai dari ukuran yang jelas, dan menyerahkan pekerjaan dengan rapi bila berhenti — supaya ilmu usaha tidak ikut hilang bersama orangnya.`,
      useWhen:
        "Dipakai pada minggu pertama orang baru, penilaian berkala (mingguan/bulanan), dan hari terakhir bila helper/karyawan berhenti.",
      sections: [
        {
          heading: "Pelatihan orang baru (centang bila sudah bisa sendiri)",
          items: [
            ...ctx.training,
            "Selama pelatihan, pekerjaan orang baru dicek pemilik sebelum sampai ke pelanggan; masa pelatihan ________ hari/minggu dengan upah pelatihan Rp________.",
          ],
        },
        {
          heading: "Penilaian berkala",
          items: [
            ...ctx.metrics.map(
              (metric) => `${metric} Nilai: baik / cukup / perlu perbaikan — catatan: ____________`,
            ),
            "Hasil penilaian dibicarakan langsung dengan orangnya: yang sudah baik dipertahankan, yang kurang diberi target dan batas waktu perbaikan yang jelas.",
            "Penilaian yang sama buruknya berulang sesudah dilatih ulang berarti posisinya yang tidak cocok; putuskan dengan data catatan, bukan emosi.",
          ],
        },
        {
          heading: "Serah terima bila berhenti",
          items: [
            ...ctx.handover,
            "Tanggal berhenti dan alasan (bila disampaikan) dicatat; hubungan baik dijaga karena helper/karyawan lama sering jadi sumber rekomendasi pengganti.",
          ],
        },
      ],
    },
  ];
}

/* Set dokumen ditebalkan perdalan 2026-12-12 untuk lima blueprint:
   dokumen inti + 3 dokumen SDM sudah final di file *-sop.ts
   masing-masing (id/judul existing dipertahankan, dirujuk bab
   materi), jadi untuk slug ini set itu menggantikan dokumen dasar
   + generator hrDocuments supaya tidak dobel. Snack Box tetap
   dokumen dasar + generator. */
const THICKENED_DOCUMENTS: Partial<Record<BlueprintSlug, TemplateDocument[]>> = {
  "dimsum-frozen": DIMSUM_SOP_DOCUMENTS,
  "kopi-gerobak": KOPI_SOP_DOCUMENTS,
  "laundry-kiloan": LAUNDRY_TEMPLATE_DOCUMENTS,
  "toko-kelontong": KELONTONG_SOP_DOCUMENTS,
  "rosok-lapak": ROSOK_SOP_DOCUMENTS,
  "ayam-geprek-rumahan": AYAM_GEPREK_TEMPLATES,
  "es-teh-jumbo": ES_TEH_JUMBO_SOP_DOCUMENTS,
};

export const BLUEPRINT_TEMPLATES: Record<BlueprintSlug, BlueprintTemplateSet> =
  Object.fromEntries(
    (Object.entries(BASE_BLUEPRINT_TEMPLATES) as [
      BlueprintSlug,
      Omit<BlueprintTemplateSet, "coreIntro" | "sdmIntro">,
    ][]).map(([slug, set]) => [
      slug,
      {
        ...set,
        intro: `${set.intro} ${HR_CONTEXTS[slug].sdmIntro}`,
        coreIntro: set.intro,
        sdmIntro: HR_CONTEXTS[slug].sdmIntro,
        documents:
          THICKENED_DOCUMENTS[slug] ??
          [...set.documents, ...hrDocuments(HR_CONTEXTS[slug])],
      },
    ]),
  ) as Record<BlueprintSlug, BlueprintTemplateSet>;

/* Dokumen SOP tayang CMS menimpa teks dokumen bawaan bila urutan
   id-nya lolos validasi applyCmsContent (data.ts); headline/intro
   set tetap dari kode. Tanpa override, set bawaan apa adanya. */
export function templatesFor(slug: string): BlueprintTemplateSet {
  const set = BLUEPRINT_TEMPLATES[slug as BlueprintSlug];
  const sopDocuments = cmsOverrideFor(slug)?.sopDocuments;
  if (!set) {
    /* Blueprint dinamis: dokumen hanya dari CMS tayang. */
    return {
      headline: "Template SOP",
      intro: "",
      coreIntro: "",
      sdmIntro: "",
      documents: sopDocuments ?? [],
    };
  }
  return sopDocuments ? { ...set, documents: sopDocuments } : set;
}

export function templateCountFor(slug: string): number {
  return templatesFor(slug).documents.length;
}

/* Dokumen yang dirujuk satu bab materi, lengkap dengan nomor urutnya
   di perpustakaan template blueprint itu (untuk label "Dokumen N"
   yang sama dengan halaman template). Id yang tidak dikenal
   dilewati supaya rujukan bab tidak pernah menunjuk dokumen kosong. */
export function chapterTemplateDocuments(
  slug: string,
  documentIds: string[],
): { doc: TemplateDocument; index: number; total: number }[] {
  const documents = templatesFor(slug).documents;
  return documentIds.flatMap((id) => {
    const index = documents.findIndex((doc) => doc.id === id);
    const doc = documents[index];
    return doc ? [{ doc, index, total: documents.length }] : [];
  });
}
