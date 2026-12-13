/* DRAF blueprint BARU Es Teh Jumbo Gerobakan (slug usulan es-teh-jumbo,
   bundle aplikasi kaki5) — batch 2, 12 Des 2026. Draf siap builder,
   BELUM publik: tanpa publikasi, harga/paket final, push, atau deploy.
   Saat builder memasang, file ini dipecah mengikuti pola existing
   (content/worksheet/templates) dan slug didaftarkan atas persetujuan nobi.

   USULAN KARTU (contoh estimasi bersyarat, bukan janji hasil):
   modal Rp4-7 jt, margin kotor 40-58%, BEP/target sehat 80 cup/hari,
   balik modal 2-6 bulan (skenario), persiapan 1-2 minggu.
   Preset kalkulator: { bahan: 1000, kemasan: 550, lain: 150,
   harga: 4000, targetHari: 80, tetapBulan: 900000, modal: 5500000,
   satuan: "cup" }.
   Aritmetika konsisten kartu-materi-kalkulator:
   HPP = 1000+550+150 = Rp1.700/cup; sisa = 4000-1700 = Rp2.300/cup;
   margin kotor contoh 57,5% (di dalam rentang kartu 40-58%; pada
   harga Rp3.000 sisa Rp1.300 = 43,3%, juga di dalam rentang).
   BEP DUA LABEL (26 hari jualan/bulan, pemilik menjaga sendiri):
   (1) impas biaya tetap saja: 900.000/2.300 = +-392 cup/bln
       (+-16 cup/hari).
   (2) impas + target penghasilan pemilik contoh Rp3 jt/bln:
       3.900.000/2.300 = +-1.696 cup/bln (+-66 cup/hari).
   Angka kartu 80 cup/hari adalah target operasional sehat di atas
   label (2), bukan BEP itu sendiri.
   Balik modal skenario ramp-up (modal contoh Rp5,5 jt, sebelum
   penghasilan pemilik diambil terpisah): bln1 50 cup/hari sisa
   sesudah tetap +-Rp2,09 jt; bln2 65 cup/hari +-Rp2,99 jt
   (kumulatif +-Rp5,08 jt); bln3 80 cup/hari +-Rp3,88 jt, sehingga
   contoh balik modal +-2,1 bulan. Rentang kartu 2-6 bulan mencakup
   volume lebih rendah, hujan, sewa lebih mahal, atau penjaga
   berbayar. Semua angka contoh/estimasi bersyarat. */

import type { FullChapter } from "./snack-box-content";
import type { WsGroup } from "./snack-box-worksheet";
import type { TemplateDocument } from "./blueprint-templates";

export const ES_TEH_JUMBO_CHAPTERS: FullChapter[] = [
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
];

export const ES_TEH_JUMBO_WORKSHEET: Record<number, WsGroup[]> = {
  "0": [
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
  "1": [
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
  "2": [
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
  "3": [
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
  "4": [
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
  "5": [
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
  "6": [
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
  "7": [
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
  "8": [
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
};

export const ES_TEH_JUMBO_SOP_DOCUMENTS: TemplateDocument[] = [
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
];
