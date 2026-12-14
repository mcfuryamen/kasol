/* PERINGATAN KEAMANAN ISI (2026-12-14): blueprint ini BELUM
   publik. File ini berisi isi lengkap draft dan SENGAJA tidak
   diimpor data.ts/App.tsx — jangan impor ke bundle publik.
   Publikasi wajib lewat CMS privat ide_bisnis_cms_documents
   (published) + katalog tampil; klien hanya menerima preview
   Bab 1-2 + 1 contoh SOP, isi lengkap dari Edge Function
   ide-bisnis-learning get_paid_content untuk yang berhak. */
/* DRAF LENGKAP Jasa Cuci Sepatu, Helm & Tas — siap builder (2026-12-12).
   Slug usulan: cuci-sepatu-helm. Bundle aplikasi laundry (satuan).
   Belum terpasang ke preview/App/repo dan belum publik. Builder:
   pisahkan tiga export di bawah ke file konten/worksheet/template
   sejajar snack-box-*, sesuaikan path import, daftarkan slug,
   checklistCounts [4,4,4,4,4,4,4,4,4], allowlist worksheet server,
   dan preset kalkulator. Beda dari Laundry Kiloan: satuan per
   pasang/buah, manual per bahan, risiko warna/lem/bentuk.

   USULAN KARTU KATALOG (belum final, menunggu persetujuan nobi):
   modal Rp1,5-5 jt (rumahan, tanpa sewa ruko/franchise),
   margin 40-55%, BEP ±10 pasang/hari, balik modal 3-8 bulan,
   persiapan 1-2 minggu.
   PRESET KALKULATOR: {bahan:4500, kemasan:2000, lain:15500,
   harga:40000, targetHari:7, tetapBulan:1500000, modal:4000000,
   satuan:"pasang"} — satuan contoh satu pasang deep clean.
   Campuran layanan: helm/tas bertarif mirip dihitung setara
   pasang; layanan premium jauh lebih mahal dihitung terpisah.
   Aritmetika: HPP 4500+2000+15500=Rp22.000; sisa Rp18.000;
   margin 45% (dalam rentang kartu 40-55%).
   Lain Rp15.500 = alokasi tenaga Rp13.500 + air/listrik Rp1.000
   + antar/admin Rp1.000 (tenaga tidak dihitung lagi di tetap).
   Tetap Rp1,5 jt = tempat Rp800rb + internet/admin Rp200rb +
   perawatan Rp200rb + promosi Rp300rb.
   BEP DUA LABEL (26 hari kerja): (1) biaya tetap saja
   1.500.000/(18.000x26)=3,2 -> ±4 pasang/hari, belum termasuk
   penghasilan pemilik; (2) +penghasilan pemilik contoh
   Rp3 jt/bln: 4.500.000/(18.000x26)=9,6 -> ±10 pasang/hari
   (angka kartu). Laba contoh @7/hari Rp1.776.000/bln sebelum
   penghasilan pemilik dan pajak; balik modal contoh ±2,3 bulan
   bila target tercapai terus, ramp-up 4 -> 5,5 -> 7 pasang/hari
   ±3,5 bulan, dalam rentang kartu 3-8 bulan. Di bawah target
   balik modal mundur. Semua angka contoh/estimasi bersyarat,
   bukan janji hasil. Sumber dan gap: riset.md folder ini. */

import type { FullChapter } from "./snack-box-content";
import type { WsGroup } from "./snack-box-worksheet";
import type { TemplateDocument } from "./blueprint-templates";

export const CUCI_SEPATU_HELM_CHAPTERS: FullChapter[] = [
  {
    "title": "Pasar & Peluang",
    "subtitle": "Sneakers, helm harian, dan tas yang sayang dicuci sembarangan",
    "summary": "Usaha ini menjual ketelitian per barang, bukan cucian kiloan. Pelanggan membayar karena sepatu, helm, dan tas kesayangannya berisiko rusak bila direndam deterjen pakaian atau disikat kasar. Bab ini membuktikan ada barang dan pembeli nyata di sekitarmu sebelum belanja alat.",
    "sections": [
      {
        "heading": "Beda jelas dari laundry kiloan",
        "paragraphs": [
          "Laundry kiloan menghitung pakaian per kilo dan mengejar volume mesin. Jasa ini menghitung per pasang atau per buah, memeriksa bahan satu per satu, dan bekerja manual dengan sikat serta cairan sesuai bahan. Satu pasang sepatu bisa bernilai ratusan ribu sampai jutaan rupiah, jadi kesalahan kecil — warna luntur, lem terbuka, suede belang — jauh lebih mahal daripada ongkos cucinya.",
          "Yang kamu jual rasa aman: barang difoto, risiko dijelaskan, hasil dicek sebelum dikemas."
        ],
        "bullets": [
          "Sepatu: sneakers kanvas/mesh, sepatu lari, sepatu kulit dan suede, sepatu anak dan sekolah.",
          "Helm: helm harian pengendara motor yang busa dalamnya bau dan kotor, terutama musim hujan.",
          "Tas: ransel, tas sekolah, tas kerja, dan tas kanvas/kulit yang tidak muat atau tidak aman masuk mesin cuci."
        ]
      },
      {
        "heading": "Petakan sumber barang dalam radius 3 km",
        "paragraphs": [
          "Mulai dari lingkungan sendiri: kos mahasiswa dan karyawan, perumahan padat, sekolah, kampus, kantor, komunitas lari dan futsal, serta bengkel dan parkiran motor. Polanya berkala, jadi basis pelanggan harus cukup lebar."
        ],
        "bullets": [
          "Hitung kos, kontrakan, dan perumahan; catat perkiraan penghuni usia sekolah sampai pekerja.",
          "Tandai kampus, sekolah, kantor, tempat futsal/gym, dan komunitas lari atau motor.",
          "Perhatikan jalur pulang kerja dan titik antar-jemput yang searah, supaya ongkos antar tidak memakan margin.",
          "Tulis perkiraan jujur: berapa pasang per hari yang masuk akal dikejar bulan pertama. Angka ini dibandingkan dengan titik impas Bab 3, bukan dijadikan janji."
        ]
      },
      {
        "heading": "Survei pesaing dan tarifnya",
        "paragraphs": [
          "Cari jasa cuci sepatu di sekitarmu lewat peta online, media sosial, dan tanya warga. Daftar harga publik Indonesia menunjukkan deep clean puluhan ribu per pasang; helm dan tas per buah, rentangnya lebar menurut kota dan bahan. Tarif contoh blueprint ini memakai deep clean Rp40.000 per pasang untuk kota kecil-menengah rumahan; kota besar dan bahan premium biasanya lebih tinggi. Selalu cek tarif daerahmu sendiri."
        ],
        "bullets": [
          "Catat tarif fast clean, deep clean, suede/kulit, helm, tas, dan tambahan seperti unyellowing.",
          "Catat janji selesai, antar-jemput gratis atau berbayar, dan minimal order.",
          "Baca keluhan berulang: warna berubah, lem lepas, bau tidak hilang, barang tertukar, atau selesai terlambat.",
          "Tulis celah yang kosong, misalnya antar-jemput terjadwal kos, foto kondisi sebelum-sesudah, atau layanan helm untuk karyawan."
        ]
      },
      {
        "heading": "Validasi sebelum belanja",
        "bullets": [
          "Tanya 10 calon pelanggan: barang apa yang paling ingin mereka cucikan, kapan terakhir dicuci, bayar berapa, dan apa yang membuat mereka kapok.",
          "Tawarkan cuci uji berbayar harga pembuka ke 3–5 orang dengan barang berbahan aman dulu (kanvas/mesh), foto hasilnya dengan izin.",
          "Catat siapa yang bertanya tarif dan jadwal antar — sinyal beli yang lebih kuat daripada sekadar bilang bagus.",
          "Jangan terima suede, kulit premium, atau sepatu mahal di masa uji sebelum teknikmu terbukti di barang sendiri."
        ],
        "note": "Tanda lanjut yang sehat: ada calon pelanggan konkret dan celah yang mereka sebut sendiri. Kalau semua jawaban masih nanti saja, perbaiki layanan dan tarif dulu sebelum membeli stok bahan banyak."
      }
    ],
    "documents": [
      "script-wa-sepatu"
    ],
    "checklist": [
      "Petakan sumber sepatu, helm & tas radius 3 km",
      "Daftar pesaing beserta tarif per layanannya",
      "Tanya 10 calon pelanggan soal kebutuhan & keluhan",
      "Tentukan celah layanan dan target pasang bulan pertama"
    ]
  },
  {
    "title": "Layanan & Tarif",
    "subtitle": "Menu pendek yang jelas, harga mengikuti bahan dan risiko",
    "summary": "Menu yang terlalu banyak membuatmu menerima pekerjaan yang belum kamu kuasai. Mulai dari layanan inti yang aman, beri harga per bahan, dan tulis aturan mainnya supaya pelanggan tidak kaget di akhir.",
    "sections": [
      {
        "heading": "Menu inti contoh",
        "paragraphs": [
          "Contoh susunan untuk usaha rumahan. Angka ini contoh patokan, bukan harga final; sesuaikan dengan tarif pesaing dan hitungan Bab 3 di daerahmu."
        ],
        "bullets": [
          "Fast clean (luar saja: upper dan midsole) contoh Rp30.000/pasang, selesai lebih cepat.",
          "Deep clean (luar-dalam: upper, midsole, outsole, insole, tali) contoh Rp40.000/pasang — layanan andalan dan satuan contoh kalkulator.",
          "Suede/kulit contoh mulai Rp60.000/pasang karena bahan sensitif dan pengerjaan lebih lama.",
          "Cuci helm contoh Rp35.000/buah; tas kecil/ransel contoh Rp40.000–45.000/buah menurut ukuran dan bahan.",
          "Tambahan terpisah, misalnya unyellowing atau anti-air, hanya bila sudah terlatih dan risikonya dijelaskan; jangan digabung diam-diam ke harga dasar."
        ]
      },
      {
        "heading": "Harga ditentukan setelah barang dilihat",
        "paragraphs": [
          "Dua pasang sepatu yang sama-sama kotor bisa beda jauh pekerjaannya: bahan, warna, noda, bau, dan kondisi lem menentukan cara dan lamanya. Karena itu tarif di daftar adalah kisaran atau mulai dari, dan harga pasti disampaikan setelah barang difoto atau dilihat langsung, sebelum pengerjaan dimulai. Kebiasaan ini melindungi pelanggan dari tagihan kejutan dan melindungimu dari pekerjaan rugi."
        ],
        "bullets": [
          "Minta foto terang dari beberapa sisi lewat WhatsApp untuk perkiraan awal.",
          "Sampaikan harga pasti, estimasi selesai, dan risiko bahan dalam satu pesan tertulis.",
          "Bila saat pengerjaan ditemukan kondisi lain, berhenti dan konfirmasi dulu sebelum menambah layanan berbayar.",
          "Barang sangat mahal, rusak berat, atau bahannya tidak kamu kuasai: tolak dengan sopan atau rujuk ke spesialis."
        ]
      },
      {
        "heading": "Aturan order yang melindungi margin",
        "bullets": [
          "Bayar di muka atau DP untuk pelanggan baru dan antar-jemput; pelanggan rutin boleh bayar saat selesai bila sudah disepakati.",
          "Antar-jemput gratis hanya dalam radius dan minimal barang tertentu, misalnya 2 barang; di luar itu tarif antar tetap per jarak.",
          "Janji selesai realistis, contoh 2–3 hari untuk deep clean. Ekspres hanya bila antrean memungkinkan, dengan tambahan biaya yang jelas.",
          "Batas simpan barang selesai, contoh 14 hari, dan cara menghubungimu ditulis di nota.",
          "Pembatalan setelah pengerjaan dimulai tetap membayar pekerjaan yang sudah berjalan sesuai kesepakatan awal."
        ],
        "note": "Tulis aturan yang sama di daftar tarif, nota, aplikasi laundry satuan, dan chat. Aturan yang berubah-ubah adalah sumber komplain."
      },
      {
        "heading": "Campuran layanan dan satuan contoh",
        "paragraphs": [
          "Dalam praktik, order campuran: sebagian deep clean sepatu, sebagian helm dan tas. Kalkulator blueprint ini memakai satu satuan contoh, yaitu satu pasang deep clean Rp40.000, supaya hitungan mudah diikuti. Helm dan tas yang tarifnya mirip bisa dihitung setara pasang; layanan premium yang jauh lebih mahal jangan dipaksa masuk satuan ini — hitung terpisah. Yang penting, rata-rata harga per barang dan biaya per barangmu sendiri yang dipakai, bukan contoh di sini."
        ]
      }
    ],
    "documents": [
      "daftar-tarif-stok-sepatu",
      "script-wa-sepatu"
    ],
    "checklist": [
      "Susun menu inti dan tarif contoh per bahan",
      "Tetapkan aturan harga pasti setelah barang dilihat",
      "Tetapkan DP, antar-jemput, dan janji selesai",
      "Tulis daftar tarif yang sama untuk semua kanal"
    ]
  },
  {
    "title": "Modal & Hitungan",
    "subtitle": "Modal rumahan kecil, yang mahal adalah kesalahan pada barang pelanggan",
    "summary": "Usaha ini bisa mulai dari rumah tanpa mesin besar. Bab ini merinci modal contoh, biaya per pasang, dan titik impas dua label supaya kamu tahu berapa pasang per hari yang harus dikejar — dan apa artinya bila belum tercapai.",
    "sections": [
      {
        "heading": "Contoh rincian modal ±Rp4 juta",
        "bullets": [
          "Set sikat berbagai kekerasan, lap mikrofiber, ember, botol semprot, shoe tree/penyangga bentuk — ±Rp600 ribu.",
          "Cairan pembersih khusus beberapa bahan, pewangi/anti-bakteri, cairan helm/tas — ±Rp800 ribu.",
          "Rak pengering teduh, kipas, lampu kerja, meja cuci sederhana — ±Rp900 ribu.",
          "Stok kemasan plastik zipper, silica gel, label, kartu terima kasih — ±Rp400 ribu.",
          "Timbangan kecil tidak wajib; timbangan barang bukan penentu harga di usaha ini.",
          "Promosi awal, spanduk kecil, contoh sebelum-sesudah — ±Rp300 ribu.",
          "Dana cadangan kerusakan dan operasional — ±Rp1 juta. Cadangan ini wajib, bukan sisa."
        ],
        "note": "Rentang kartu blueprint ini Rp1,5–5 juta untuk model rumahan tanpa sewa ruko dan tanpa franchise. Sewa tempat, pegawai penuh, atau paket kemitraan mengubah modal jauh di atas rentang ini — hitung ulang dari awal."
      },
      {
        "heading": "Contoh biaya per pasang deep clean",
        "paragraphs": [
          "Contoh dari preset Kalkulator Untung blueprint ini, untuk satu pasang deep clean seharga Rp40.000. Ganti tiap angka dengan harga bahan dan upah di daerahmu."
        ],
        "bullets": [
          "Bahan Rp4.500: cairan pembersih khusus ±Rp2.500, pewangi/anti-bakteri ±Rp1.000, aus sikat dan lap ±Rp1.000.",
          "Kemasan Rp2.000: plastik zipper ±Rp1.200, silica gel ±Rp200, label dan kartu ±Rp600.",
          "Lain-lain Rp15.500: alokasi tenaga pengerjaan ±Rp13.500, air dan listrik ±Rp1.000, antar/admin ±Rp1.000.",
          "Total biaya Rp22.000 → sisa Rp18.000 per pasang, margin kotor contoh 45%."
        ]
      },
      {
        "heading": "Titik impas dua label, sebut apa adanya",
        "paragraphs": [
          "Biaya tetap contoh Rp1.500.000/bulan untuk model rumahan: alokasi tempat Rp800 ribu, internet dan administrasi Rp200 ribu, perawatan alat Rp200 ribu, promosi Rp300 ribu. Dengan sisa Rp18.000/pasang dan 26 hari kerja, biaya tetap saja tertutup pada sekitar 4 pasang per hari. Itu impas operasional, belum termasuk penghasilan pemilik.",
          "Bila target penghasilan pemilik contoh Rp3.000.000/bulan ikut ditutup, kebutuhan naik menjadi sekitar 10 pasang per hari. Angka kedua inilah BEP yang ditampilkan di kartu blueprint. Dua-duanya disebut supaya tidak ada kesan usaha sudah menghidupi pemilik padahal baru menutup biaya tetap."
        ],
        "note": "Alokasi tenaga di biaya per pasang: bila kamu mengerjakan sendiri, alokasi itu bagian dari penghasilanmu; bila memakai helper, itu upahnya. Jangan menghitung tenaga dua kali."
      },
      {
        "heading": "Balik modal contoh dan ramp-up",
        "paragraphs": [
          "Pada target contoh 7 pasang setara deep clean per hari, sisa bulanan contoh sekitar Rp1.776.000 sebelum penghasilan pemilik dan pajak, sehingga modal contoh Rp4 juta tertutup sekitar 2,3 bulan bila target itu tercapai terus sejak awal. Kenyataannya order naik bertahap: contoh ramp-up 4 lalu 5,5 lalu 7 pasang per hari memberi balik modal sekitar 3,5 bulan. Rentang kartu 3–8 bulan memberi ruang untuk bulan sepi, sewa, atau helper tambahan. Di bawah target, balik modal mundur; angka ini contoh hitungan bersyarat, bukan janji hasil."
        ]
      }
    ],
    "documents": [
      "daftar-tarif-stok-sepatu"
    ],
    "checklist": [
      "Buat daftar belanja alat wajib vs menyusul",
      "Hitung biaya per pasang pakai Kalkulator Untung",
      "Tetapkan tarif dan target pasang per hari",
      "Siapkan dana cadangan kerusakan terpisah"
    ]
  },
  {
    "title": "Bahan & Alat",
    "subtitle": "Cairan sesuai bahan, sikat sesuai permukaan",
    "summary": "Sepatu dan tas bukan pakaian: deterjen pakaian dan sikat kasar bisa merusak warna, tekstur, dan lem. Bab ini menyusun bahan dan alat minimum serta cara menyimpannya supaya tiap barang ditangani dengan cara yang tepat.",
    "sections": [
      {
        "heading": "Kenali bahan sebelum memilih cairan",
        "bullets": [
          "Kanvas dan mesh: relatif toleran, tetap pakai pembersih lembut dan sikat halus; warna terang mudah kena transfer warna dari panel lain.",
          "Knit/rajut: serat mudah tertarik; sikat sangat lembut, jangan digosok memutar keras.",
          "Suede dan nubuck: sensitif air; utamakan sikat khusus dan pembersih kering, cairan seminimal mungkin.",
          "Kulit asli: jangan direndam; lap lembap dan pembersih khusus kulit, lalu pelembap kulit bila sesuai.",
          "Kulit sintetis: lapisan bisa mengelupas atau lengket; hindari pelarut keras, panas, dan gosokan abrasif.",
          "Helm: busa dan tali menyerap bau; cangkang dan visor jangan kena cairan keras yang membuat kusam atau retak."
        ]
      },
      {
        "heading": "Bahan inti dan cara pakainya",
        "paragraphs": [
          "Beli kemasan kecil dulu untuk uji, baru kemasan besar setelah cocok. Cairan pembersih sepatu kemasan 250 ml sampai 1 liter banyak dijual online dengan harga beragam; yang menentukan biaya per pasang adalah takaran pakaimu, bukan harga botolnya. Catat berapa pasang yang bisa dikerjakan satu botol pada pemakaianmu sendiri, lalu masukkan ke hitungan Bab 3."
        ],
        "bullets": [
          "Pembersih umum lembut untuk kanvas/mesh; pembersih khusus suede, kulit, dan helm/tas terpisah dan diberi label jelas.",
          "Pewangi/anti-bakteri dipakai tipis di akhir; wangi menyengat bukan pengganti bersih dan bisa mengganggu pelanggan sensitif.",
          "Air bersih secukupnya dalam wadah, diganti saat keruh. Merendam lama adalah musuh lem dan bentuk sepatu.",
          "Uji cairan di titik tersembunyi dulu untuk bahan berwarna dan sensitif; tunggu dan lihat perubahan warna."
        ]
      },
      {
        "heading": "Alat minimum yang rapi",
        "bullets": [
          "Sikat halus untuk upper, sikat sedang untuk midsole, sikat keras hanya untuk outsole.",
          "Lap mikrofiber terpisah untuk warna terang dan gelap, dicuci berkala.",
          "Penyangga bentuk sepatu dan pengisi kertas bersih supaya bentuk terjaga saat kering.",
          "Rak kering teduh berventilasi dan kipas; jemur matahari langsung membuat warna pudar dan lem melemah.",
          "Label tahan air, spidol, dan kantong per pelanggan supaya barang tidak tertukar.",
          "Sarung tangan dan masker saat menangani barang sangat kotor atau berbau; cuci tangan sesudahnya."
        ]
      },
      {
        "heading": "Stok, supplier, dan keamanan simpan",
        "paragraphs": [
          "Catat stok cairan, kemasan, dan silica gel dengan batas minimal; jangan sampai kehabisan di tengah antrean. Simpan cairan tegak, tertutup, jauh dari makanan dan jangkauan anak, dengan label nama dan tanggal buka. Cairan tanpa label jangan dipakai pada barang pelanggan. Bila kulitmu iritasi atau bau cairan menyengat, berhenti dan periksa petunjuk produk; keselamatan petugas bagian dari mutu layanan. Air bekas cucian skala rumahan tetap dibuang ke saluran yang mengalir, tidak menggenang dan tidak ke lahan tetangga; aturan lingkungan setempat dicek di Bab 9."
        ]
      }
    ],
    "documents": [
      "daftar-tarif-stok-sepatu",
      "sop-cek-bahan-sepatu"
    ],
    "checklist": [
      "Siapkan bahan per jenis permukaan dan beri label",
      "Siapkan set sikat halus, sedang, dan outsole",
      "Uji cairan di barang sendiri per bahan",
      "Buat kartu stok dan batas minimal bahan"
    ]
  },
  {
    "title": "Risiko Bahan, Warna & Persetujuan",
    "subtitle": "Bab terpenting: jelaskan risiko sebelum barang disentuh",
    "summary": "Sebagian kerusakan sudah ada sebelum barang datang, dan sebagian noda memang tidak bisa hilang tanpa merusak bahan. Bab ini mengatur pemeriksaan, foto, dan persetujuan tertulis supaya pelanggan paham batas hasil dan kamu tidak menanggung semua risiko sendirian.",
    "sections": [
      {
        "heading": "Periksa dan foto saat barang diterima",
        "bullets": [
          "Foto terang semua sisi, sol, bagian dalam, dan kerusakan lama: lem terbuka, retak, luntur, sobek, sol aus, bau, jamur.",
          "Catat merek, warna, ukuran, bahan perkiraan, dan kelengkapan: tali, insole, dust bag, visor, atau aksesori tas.",
          "Tanyakan riwayat: pernah direndam, kena minyak/cat, dicuci deterjen keras, atau disimpan lembap lama.",
          "Sampaikan temuan apa adanya sebelum menyebut harga pasti dan janji selesai."
        ]
      },
      {
        "heading": "Risiko yang wajib dijelaskan",
        "paragraphs": [
          "Jelaskan dengan bahasa sederhana, bukan menakut-nakuti. Contoh: suede bisa belang bila kena air, warna tertentu bisa luntur atau berpindah, lem lama bisa terbuka saat dibersihkan, kulit sintetis yang sudah mengelupas tidak bisa kembali mulus, noda cat dan minyak lama mungkin hanya memudar, dan sol menguning tidak selalu kembali putih. Untuk helm, busa yang sudah rapuh bisa rontok saat dicuci. Pelanggan berhak tahu sebelum memutuskan."
        ],
        "bullets": [
          "Sebutkan hasil yang realistis: bersih dan segar, bukan seperti baru keluar toko.",
          "Tawarkan pilihan aman: pembersihan ringan kering untuk bahan paling sensitif.",
          "Bila risiko terlalu besar dibanding nilai barang, sarankan tidak dikerjakan atau dirujuk ke spesialis.",
          "Jangan menjanjikan noda hilang, warna kembali, atau bau lenyap sepenuhnya."
        ]
      },
      {
        "heading": "Persetujuan tertulis sebelum pengerjaan",
        "paragraphs": [
          "Persetujuan bisa berupa tanda tangan di formulir serah terima atau balasan setuju di WhatsApp yang tersimpan, sesudah risiko dan harga disampaikan. Isinya: kondisi awal, layanan dipilih, harga pasti, estimasi selesai, risiko bahan yang sudah dijelaskan, dan aturan komplain serta ganti rugi Bab 7. Tanpa persetujuan ini, barang jangan dikerjakan, terutama bahan sensitif dan barang mahal."
        ],
        "note": "Persetujuan bukan tameng untuk bekerja sembarangan. Ia mencatat bahwa risiko bawaan sudah dijelaskan; kesalahan pengerjaan tetap tanggung jawabmu."
      },
      {
        "heading": "Kapan harus berhenti di tengah jalan",
        "bullets": [
          "Warna mulai berpindah ke lap secara tidak wajar: berhenti, keringkan perlahan, dan kabari pelanggan.",
          "Lapisan kulit sintetis terangkat atau permukaan jadi lengket: berhenti, jangan ditambah cairan.",
          "Lem membuka lebih lebar atau jahitan lepas: dokumentasikan, konfirmasi pilihan perbaikan berbayar atau berhenti.",
          "Bau kimia, jamur berat, atau kotoran berbahaya: pisahkan barang dan nilai ulang keamanannya.",
          "Setiap perubahan rencana dicatat dan disetujui sebelum dilanjutkan."
        ]
      }
    ],
    "documents": [
      "formulir-serah-terima-sepatu",
      "persetujuan-risiko-sepatu",
      "sop-cek-bahan-sepatu"
    ],
    "checklist": [
      "Foto dan catat kondisi awal setiap barang",
      "Jelaskan risiko bahan dan hasil realistis",
      "Minta persetujuan tertulis sebelum pengerjaan",
      "Tetapkan tanda berhenti dan cara mengabari pelanggan"
    ]
  },
  {
    "title": "Alur Kerja Cuci sampai Kemas",
    "subtitle": "Urutan tetap per barang, tidak mengandalkan ingatan",
    "summary": "Mutu jasa ini lahir dari urutan yang sama setiap kali: terima dan tandai, bersihkan per bagian, keringkan teduh, cek mutu, lalu kemas. Bab ini urutan kerjanya untuk sepatu, helm, dan tas.",
    "sections": [
      {
        "heading": "Terima, tandai, dan antrekan",
        "bullets": [
          "Beri nomor yang sama pada barang, kantong, formulir, dan nota; satu pelanggan satu kantong terpisah.",
          "Lepas tali dan insole yang memang bisa dilepas; simpan bersama barangnya, jangan dicampur.",
          "Kelompokkan antrean menurut bahan dan janji selesai, bukan hanya urutan datang.",
          "Barang sensitif dan mahal dikerjakan saat kamu fokus, bukan di akhir hari saat lelah."
        ]
      },
      {
        "heading": "Bersihkan per bagian, bukan direndam",
        "paragraphs": [
          "Mulai dari kotoran kering dengan sikat kering, lalu bagian paling kotor seperti outsole, baru upper dengan sikat dan cairan sesuai bahan. Kerjakan panel berwarna terpisah dan bilas lap sering-sering supaya kotoran dan warna tidak berpindah. Bagian dalam dibersihkan secukupnya dan tidak dibasahi berlebihan. Helm: lepas busa yang bisa dilepas sesuai petunjuk pabrik, cuci terpisah, cangkang dan visor dilap lembut. Tas: kosongkan dan periksa kantong, bersihkan luar-dalam menurut bahan, jaga bentuknya dengan pengisi."
        ],
        "bullets": [
          "Sedikit cairan, ulangi seperlunya; busa berlebihan sulit dibilas dan meninggalkan residu.",
          "Jangan memakai sikat outsole untuk upper, dan jangan satu lap untuk semua warna.",
          "Noda membandel ditangani bertahap; menggosok lebih keras bukan selalu jawaban."
        ]
      },
      {
        "heading": "Keringkan teduh sampai benar-benar kering",
        "paragraphs": [
          "Pengeringan adalah separuh pekerjaan. Keringkan di tempat teduh berventilasi dengan penyangga bentuk dan pengisi penyerap lembap yang diganti berkala. Panas matahari langsung dan pengering panas berisiko memudarkan warna, menyusutkan bahan, dan melemahkan lem. Bagian dalam sepatu, busa helm, dan lapisan tas paling lama kering; mengemas barang yang masih lembap mengundang bau apek dan jamur, dan pelanggan akan menganggap cucianmu gagal."
        ]
      },
      {
        "heading": "Cek mutu dan kemas",
        "bullets": [
          "Bandingkan hasil dengan foto awal: noda tersisa, warna, bentuk, bau, dan kelengkapan tali/insole/aksesori.",
          "Sikat akhir suede searah, rapikan tali, dan beri pewangi tipis bila pelanggan setuju.",
          "Kemas dalam plastik zipper bersih dengan silica gel dan label nama serta nomor nota.",
          "Foto hasil akhir sebelum diserahkan; foto ini bukti kerja dan bahan promosi bila pelanggan mengizinkan.",
          "Barang belum lolos cek jangan dikemas hanya karena janji selesai mepet; kabari pelanggan lebih awal."
        ]
      }
    ],
    "documents": [
      "sop-cuci-sepatu",
      "sop-kering-qc-kemas-sepatu",
      "formulir-serah-terima-sepatu"
    ],
    "checklist": [
      "Tandai barang, kantong, formulir, dan nota sama",
      "Kerjakan per bagian sesuai bahan tanpa rendam lama",
      "Keringkan teduh sampai bagian dalam kering",
      "Cek mutu lawan foto awal lalu kemas berlabel"
    ]
  },
  {
    "title": "Antar-Jemput, Komplain & Ganti Rugi",
    "subtitle": "Kepercayaan diuji saat ada masalah, bukan saat lancar",
    "summary": "Antar-jemput memperluas pasar tetapi menambah risiko tertukar dan terlambat. Komplain dan kerusakan harus punya aturan tertulis sebelum kejadian pertama, supaya penyelesaian adil dan tidak menguras kas.",
    "sections": [
      {
        "heading": "Antar-jemput yang tertib",
        "bullets": [
          "Jadwalkan rute per area dan jam; kumpulkan beberapa titik searah supaya ongkos per barang kecil.",
          "Foto barang saat dijemput dan saat diserahkan; cocokkan nomor nota dengan nama penerima.",
          "Barang dalam kantong tertutup berlabel selama perjalanan, tidak ditumpuk barang kotor pelanggan lain tanpa pemisah.",
          "Sampaikan tarif antar dan minimal barang sejak awal, tertulis di daftar tarif."
        ]
      },
      {
        "heading": "Terima komplain tanpa defensif",
        "paragraphs": [
          "Dengarkan dulu, lalu periksa barang bersama foto awal dan catatan persetujuan. Bedakan tiga hal: hasil belum bersih sesuai layanan yang dibayar, risiko bawaan yang sudah dijelaskan, dan kesalahan pengerjaanmu. Untuk yang pertama, tawarkan cuci ulang bagian terkait dalam batas waktu yang kamu tetapkan, contoh 3 hari sebelum barang dipakai lagi. Untuk risiko bawaan, tunjukkan catatan dan foto dengan tenang. Untuk kesalahanmu, akui dan selesaikan menurut aturan ganti rugi. Menyalahkan pelanggan di chat adalah cara tercepat kehilangan pelanggan berikutnya."
        ]
      },
      {
        "heading": "Aturan ganti rugi yang masuk akal",
        "paragraphs": [
          "Tulis aturanmu sebelum buka dan sampaikan di formulir. Contoh pola yang banyak dipakai usaha jasa satuan: ganti rugi dibatasi kelipatan ongkos cuci barang itu, misalnya maksimal 5–10 kali tarif layanan, atau nilai yang disepakati tertulis untuk barang mahal sebelum pengerjaan. Angka pastinya keputusanmu; yang penting tertulis, didanai cadangan Bab 3, dan tidak dijanjikan melebihi kemampuan kas. Barang hilang atau tertukar adalah tanggung jawab penuhmu untuk menelusuri dan menyelesaikan sesuai kesepakatan."
        ],
        "bullets": [
          "Catat setiap komplain: tanggal, barang, penyebab, penyelesaian, dan biaya.",
          "Penyebab yang berulang berarti urutan kerja atau pelatihan harus diperbaiki, bukan hanya minta maaf.",
          "Jangan menerima barang yang nilai ganti ruginya jauh di atas cadanganmu tanpa kesepakatan khusus."
        ]
      },
      {
        "heading": "Barang tidak diambil dan pembayaran macet",
        "bullets": [
          "Ingatkan pelanggan saat barang selesai, lalu berkala dengan sopan; catat tanggal pengingat.",
          "Batas simpan dan akibatnya tertulis sejak awal di nota dan formulir.",
          "Pelanggan baru bayar di muka; tempo hanya untuk pelanggan rutin yang riwayatnya jelas.",
          "Simpan barang selesai terpisah dari antrean kotor, berlabel, dan tidak lembap."
        ]
      }
    ],
    "documents": [
      "sop-komplain-ganti-rugi-sepatu",
      "script-wa-sepatu",
      "persetujuan-risiko-sepatu"
    ],
    "checklist": [
      "Tetapkan rute, tarif, dan bukti foto antar-jemput",
      "Tulis batas cuci ulang dan cara terima komplain",
      "Tetapkan batas ganti rugi dan danai cadangannya",
      "Tetapkan batas simpan barang selesai"
    ]
  },
  {
    "title": "SDM: Helper & Pelatihan",
    "subtitle": "Tangan kedua hanya setelah standar tangan pertama jelas",
    "summary": "Pekerjaan ini mengandalkan ketelitian, bukan kecepatan semata. Bab ini mengatur kapan memakai helper, pembagian tugas, upah, dan pelatihan bertahap supaya mutu tidak turun saat order naik.",
    "sections": [
      {
        "heading": "Kapan butuh helper",
        "paragraphs": [
          "Tanda yang sehat: antrean membuat janji selesai sering molor, kamu menolak order berulang, dan hitungan Bab 3 masih masuk setelah alokasi tenaga helper dibayar. Helper paruh waktu untuk tugas aman — terima barang, foto, kemas, antar-jemput, cuci bahan toleran — sering lebih masuk akal daripada pegawai penuh di awal. Bahan sensitif dan barang mahal tetap di tangan yang paling terlatih sampai helper lulus penilaian."
        ],
        "bullets": [
          "Hitung kapasitas jujur: berapa pasang selesai per hari tanpa lembur dan tanpa menurunkan cek mutu.",
          "Jangan menambah orang untuk menambal urutan kerja yang berantakan; rapikan dulu Bab 6.",
          "Siapkan cadangan bila helper berhalangan: janji selesai digeser dan pelanggan dikabari."
        ]
      },
      {
        "heading": "Uraian tugas dan batas wewenang",
        "bullets": [
          "Petugas terima: sapa, foto, catat kondisi, sampaikan kisaran tarif; harga pasti dan risiko bahan dikonfirmasi penanggung jawab.",
          "Petugas cuci: kerjakan sesuai label bahan dan urutan Bab 6; berhenti dan lapor saat tanda risiko Bab 5 muncul.",
          "Petugas kemas/antar: cek kelengkapan, label, foto akhir, dan cocokkan penerima.",
          "Tidak ada petugas yang menjanjikan noda hilang, memberi diskon, atau menyetujui ganti rugi tanpa penanggung jawab."
        ]
      },
      {
        "heading": "Jadwal, upah, dan keselamatan",
        "paragraphs": [
          "Tulis jadwal, jam istirahat, cara hitung upah (harian, bulanan, atau per barang selesai lolos cek mutu), dan tanggal bayar. Upah per barang tanpa cek mutu mendorong kerja terburu-buru pada barang yang justru butuh pelan. Sediakan sarung tangan, masker, dan tempat cuci tangan; cairan disimpan berlabel dan jauh dari makanan. Aturan ketenagakerjaan dan upah minimum daerah dicek ke sumber resmi setempat sebelum merekrut; jangan menyalin angka dari daerah lain."
        ]
      },
      {
        "heading": "Pelatihan dan penilaian bertahap",
        "bullets": [
          "Tahap 1: barang sendiri dan bahan toleran, didampingi penuh.",
          "Tahap 2: barang pelanggan berbahan aman dengan cek mutu penanggung jawab.",
          "Tahap 3: helm dan tas umum; suede, kulit, dan barang mahal hanya setelah penilaian lulus.",
          "Nilai dari foto sebelum-sesudah, ketepatan catatan, komplain, dan kepatuhan berhenti saat risiko muncul.",
          "Serah terima shift memakai daftar antrean dan status tiap barang, bukan pesan lisan."
        ]
      }
    ],
    "documents": [
      "uraian-tugas-sepatu",
      "jadwal-upah-sepatu",
      "pelatihan-penilaian-sepatu"
    ],
    "checklist": [
      "Hitung kapasitas dan tanda butuh helper",
      "Tulis uraian tugas dan batas wewenang",
      "Tetapkan jadwal, upah, dan alat keselamatan",
      "Susun pelatihan bertahap dan penilaian lulus"
    ]
  },
  {
    "title": "Izin, Pemasaran & Evaluasi",
    "subtitle": "Legal dasar, promosi bukti nyata, dan angka mingguan",
    "summary": "Usaha rumahan tetap usaha. Bab terakhir merapikan izin dasar, cara promosi yang menjual ketelitian, dan evaluasi mingguan supaya keputusanmu berdasarkan catatan, bukan perasaan.",
    "sections": [
      {
        "heading": "Izin dan lingkungan skala mikro",
        "paragraphs": [
          "Urus Nomor Induk Berusaha (NIB) lewat OSS dan pilih kode bidang usaha yang tampil sesuai kegiatanmu saat mendaftar; klasifikasi jasa pencucian dan perawatan sepatu/tas pernah berubah antar versi KBLI, jadi jangan menghafal kode dari artikel lama — periksa uraian kode di OSS dan tanyakan ke dinas atau pendamping UMKM setempat bila ragu. Sampaikan juga ke RT/RW bahwa ada usaha rumahan dengan antar-jemput, supaya tidak jadi keluhan tetangga.",
          "Air bekas cucian mengandung sabun: alirkan ke saluran yang lancar, saring kotoran kasar, dan jangan membuang ke lahan tetangga atau selokan yang menggenang. Volume rumahan kecil, tetapi aturan lingkungan tiap daerah berbeda; cek kewajiban setempat, terutama bila nanti menyewa tempat dan volume naik. Simpan NIB dan catatan usaha rapi untuk keperluan bank, kemitraan, dan aplikasi."
        ]
      },
      {
        "heading": "Promosi yang menjual ketelitian",
        "bullets": [
          "Foto sebelum-sesudah dengan izin pelanggan, sebutkan bahan dan layanannya; jangan mengedit hasil sampai tidak jujur.",
          "Tawarkan paket berkala untuk kos dan karyawan, misalnya gabungan sepatu dan helm, dengan harga tertulis.",
          "Titip brosur dan daftar tarif di bengkel, tempat futsal, dan kos dengan izin pemilik.",
          "Minta ulasan dari pelanggan yang puas dan balas semua ulasan dengan sopan, termasuk yang buruk.",
          "Promo diskon jangan di bawah biaya per pasang Bab 3; diskon dari margin, bukan dari cadangan kerusakan."
        ]
      },
      {
        "heading": "Catatan dan evaluasi mingguan",
        "paragraphs": [
          "Catat tiap barang di aplikasi laundry satuan atau buku: tanggal, layanan, bahan, harga, biaya, status, dan komplain. Tiap minggu lihat lima angka: barang masuk, rata-rata harga per barang, ketepatan janji selesai, komplain dan penyebabnya, serta sisa kas setelah cadangan. Bandingkan barang per hari dengan titik impas dua label Bab 3. Bila di bawah impas biaya tetap beberapa minggu, perbaiki pasar dan tarif sebelum menambah alat atau orang."
        ],
        "bullets": [
          "Layanan paling laku dan paling sering komplain dipisah; yang kedua mungkin perlu pelatihan atau dihentikan.",
          "Pelanggan berulang adalah aset; catat jadwal berkala mereka dan ingatkan dengan sopan.",
          "Naikkan tarif bertahap saat antrean penuh terus, bukan saat sepi karena panik."
        ]
      },
      {
        "heading": "Kapan naik kelas, kapan berhenti",
        "paragraphs": [
          "Naik kelas masuk akal bila antrean stabil di atas BEP termasuk penghasilan pemilik, komplain rendah, dan cadangan kerusakan utuh: barulah pertimbangkan helper tetap, tempat sewa, atau layanan tambahan yang sudah terlatih. Sebaliknya, bila pasar radiusmu tipis, tarif daerah di bawah biaya per pasangmu, atau kamu tidak menikmati pekerjaan teliti per barang, berhenti atau ganti model lebih sehat daripada menambal dengan utang. Keputusan akhir memakai catatanmu sendiri dari worksheet."
        ]
      }
    ],
    "documents": [
      "script-wa-sepatu",
      "daftar-tarif-stok-sepatu"
    ],
    "checklist": [
      "Urus NIB via OSS dan cek kode bidang di sistem",
      "Cek aturan lingkungan dan sampaikan ke RT/RW",
      "Siapkan promosi sebelum-sesudah berizin",
      "Evaluasi lima angka mingguan lawan titik impas"
    ]
  }
];

export const CUCI_SEPATU_HELM_WORKSHEET: Record<number, WsGroup[]> = {
  0: [
    {
      "checklistIndex": 0,
      "hint": "Isi dengan angka dan keadaan usahamu sendiri; contoh di kolom hanya patokan awal.",
      "fields": [
        {
          "key": "peta_sumber_barang",
          "label": "Kos, kampus, kantor & komunitas radius 3 km",
          "type": "textarea",
          "placeholder": "Contoh:\nKos putri Jl. Melati — 30 pintu\nKampus — komunitas lari",
          "required": true
        },
        {
          "key": "perkiraan_pasang_radius",
          "label": "Perkiraan pasang setara per hari bulan pertama",
          "type": "number",
          "placeholder": "4",
          "unit": "pasang/hari",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 1,
      "hint": "Isi dengan angka dan keadaan usahamu sendiri; contoh di kolom hanya patokan awal.",
      "fields": [
        {
          "key": "pesaing_cuci_sepatu",
          "label": "Pesaing terdekat + tarif deep clean/helm/tas",
          "type": "textarea",
          "placeholder": "Contoh:\nCuci A — deep Rp45.000, helm Rp35.000\nCuci B — deep Rp35.000, antar gratis 2 barang",
          "required": true
        },
        {
          "key": "tarif_pesaing_tengah",
          "label": "Tarif deep clean tengah pesaing",
          "type": "number",
          "placeholder": "40000",
          "unit": "Rp/pasang"
        }
      ]
    },
    {
      "checklistIndex": 2,
      "hint": "Isi dengan angka dan keadaan usahamu sendiri; contoh di kolom hanya patokan awal.",
      "fields": [
        {
          "key": "catatan_wawancara_sepatu",
          "label": "Catatan tanya 10 calon pelanggan",
          "type": "textarea",
          "placeholder": "Barang apa, kapan terakhir dicuci, bayar berapa, keluhan apa…",
          "required": true
        },
        {
          "key": "kebutuhan_antar_sepatu",
          "label": "Kebutuhan antar-jemput yang disebut calon pelanggan",
          "type": "textarea",
          "placeholder": "Contoh: 6 dari 10 mau antar-jemput kos…"
        }
      ]
    },
    {
      "checklistIndex": 3,
      "hint": "Isi dengan angka dan keadaan usahamu sendiri; contoh di kolom hanya patokan awal.",
      "fields": [
        {
          "key": "celah_layanan_sepatu",
          "label": "Celah layanan pembuka yang kamu ambil",
          "type": "textarea",
          "placeholder": "Contoh: antar-jemput kos + foto kondisi sebelum-sesudah",
          "required": true
        },
        {
          "key": "target_pasang_bulan1",
          "label": "Target pasang setara per hari bulan pertama",
          "type": "number",
          "placeholder": "4",
          "unit": "pasang/hari",
          "required": true
        }
      ]
    }
  ],
  1: [
    {
      "checklistIndex": 0,
      "hint": "Isi dengan angka dan keadaan usahamu sendiri; contoh di kolom hanya patokan awal.",
      "fields": [
        {
          "key": "tarif_fast_clean",
          "label": "Tarif fast clean",
          "type": "number",
          "placeholder": "30000",
          "unit": "Rp/pasang",
          "required": true
        },
        {
          "key": "tarif_deep_clean",
          "label": "Tarif deep clean (satuan contoh)",
          "type": "number",
          "placeholder": "40000",
          "unit": "Rp/pasang",
          "required": true
        },
        {
          "key": "tarif_bahan_premium",
          "label": "Tarif suede/kulit mulai dari",
          "type": "number",
          "placeholder": "60000",
          "unit": "Rp/pasang"
        }
      ]
    },
    {
      "checklistIndex": 1,
      "hint": "Isi dengan angka dan keadaan usahamu sendiri; contoh di kolom hanya patokan awal.",
      "fields": [
        {
          "key": "tarif_helm",
          "label": "Tarif cuci helm",
          "type": "number",
          "placeholder": "35000",
          "unit": "Rp/buah",
          "required": true
        },
        {
          "key": "tarif_tas",
          "label": "Tarif cuci tas kecil/ransel",
          "type": "number",
          "placeholder": "45000",
          "unit": "Rp/buah",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 2,
      "hint": "Isi dengan angka dan keadaan usahamu sendiri; contoh di kolom hanya patokan awal.",
      "fields": [
        {
          "key": "aturan_dp_antar",
          "label": "Aturan DP, antar-jemput & janji selesai",
          "type": "textarea",
          "placeholder": "Contoh: pelanggan baru bayar di muka; gratis antar radius 2 km min 2 barang; deep clean 2–3 hari",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 3,
      "hint": "Isi dengan angka dan keadaan usahamu sendiri; contoh di kolom hanya patokan awal.",
      "fields": [
        {
          "key": "daftar_tarif_final",
          "label": "Daftar tarif tertulis untuk semua kanal",
          "type": "textarea",
          "placeholder": "Fast Rp… / Deep Rp… / Helm Rp… / Tas Rp… / tambahan Rp…",
          "required": true
        },
        {
          "key": "tarif_tambahan_sepatu",
          "label": "Tarif tambahan unyellowing/anti-air/ekspres",
          "type": "textarea",
          "placeholder": "Contoh: ekspres +Rp15.000 bila antrean memungkinkan…"
        }
      ]
    }
  ],
  2: [
    {
      "checklistIndex": 0,
      "hint": "Isi dengan angka dan keadaan usahamu sendiri; contoh di kolom hanya patokan awal.",
      "fields": [
        {
          "key": "daftar_belanja_alat",
          "label": "Belanja alat wajib vs menyusul + harga",
          "type": "textarea",
          "placeholder": "Contoh wajib: sikat set, rak kering, cairan awal…",
          "required": true
        },
        {
          "key": "modal_awal_sepatu",
          "label": "Total modal awal rencanamu",
          "type": "number",
          "placeholder": "4000000",
          "unit": "Rp",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 1,
      "hint": "Isi dengan angka dan keadaan usahamu sendiri; contoh di kolom hanya patokan awal.",
      "fields": [
        {
          "key": "biaya_bahan_pasang",
          "label": "Biaya bahan per pasang deep clean",
          "type": "number",
          "placeholder": "4500",
          "unit": "Rp/pasang",
          "required": true
        },
        {
          "key": "biaya_kemasan_pasang",
          "label": "Biaya kemasan per pasang",
          "type": "number",
          "placeholder": "2000",
          "unit": "Rp/pasang",
          "required": true
        },
        {
          "key": "biaya_lain_pasang",
          "label": "Biaya lain-lain per pasang (termasuk alokasi tenaga)",
          "type": "number",
          "placeholder": "15500",
          "unit": "Rp/pasang",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 2,
      "hint": "Isi dengan angka dan keadaan usahamu sendiri; contoh di kolom hanya patokan awal.",
      "fields": [
        {
          "key": "biaya_tetap_bulan_sepatu",
          "label": "Biaya tetap per bulan",
          "type": "number",
          "placeholder": "1500000",
          "unit": "Rp/bulan",
          "required": true
        },
        {
          "key": "target_penghasilan_sepatu",
          "label": "Target penghasilan pemilik per bulan",
          "type": "number",
          "placeholder": "3000000",
          "unit": "Rp/bulan",
          "required": true
        },
        {
          "key": "target_pasang_hari",
          "label": "Target pasang setara per hari",
          "type": "number",
          "placeholder": "7",
          "unit": "pasang/hari",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 3,
      "hint": "Isi dengan angka dan keadaan usahamu sendiri; contoh di kolom hanya patokan awal.",
      "fields": [
        {
          "key": "dana_cadangan_kerusakan",
          "label": "Dana cadangan kerusakan yang disiapkan",
          "type": "number",
          "placeholder": "1000000",
          "unit": "Rp",
          "required": true
        }
      ]
    }
  ],
  3: [
    {
      "checklistIndex": 0,
      "hint": "Isi dengan angka dan keadaan usahamu sendiri; contoh di kolom hanya patokan awal.",
      "fields": [
        {
          "key": "peta_bahan_cairan",
          "label": "Bahan yang diterima + cairan untuk tiap bahan",
          "type": "textarea",
          "placeholder": "Kanvas/mesh: …\nSuede: …\nKulit: …\nHelm/tas: …",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 1,
      "hint": "Isi dengan angka dan keadaan usahamu sendiri; contoh di kolom hanya patokan awal.",
      "fields": [
        {
          "key": "takaran_cairan_pasang",
          "label": "Takaran & biaya cairan per pasang dari ujimu",
          "type": "textarea",
          "placeholder": "Contoh: 1 botol 250 ml untuk ±20 pasang = ±Rp…/pasang",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 2,
      "hint": "Isi dengan angka dan keadaan usahamu sendiri; contoh di kolom hanya patokan awal.",
      "fields": [
        {
          "key": "set_alat_sikat",
          "label": "Set sikat, lap, rak kering yang disiapkan",
          "type": "textarea",
          "placeholder": "Sikat halus/sedang/outsole, lap terang-gelap, rak teduh…",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 3,
      "hint": "Isi dengan angka dan keadaan usahamu sendiri; contoh di kolom hanya patokan awal.",
      "fields": [
        {
          "key": "kartu_stok_bahan",
          "label": "Stok awal & batas minimal tiap bahan",
          "type": "textarea",
          "placeholder": "Cairan umum: stok … batas …\nKemasan: stok … batas …",
          "required": true
        }
      ]
    }
  ],
  4: [
    {
      "checklistIndex": 0,
      "hint": "Isi dengan angka dan keadaan usahamu sendiri; contoh di kolom hanya patokan awal.",
      "fields": [
        {
          "key": "format_foto_kondisi",
          "label": "Format foto & catatan kondisi awal",
          "type": "textarea",
          "placeholder": "Foto sisi/sol/dalam + kerusakan lama + kelengkapan…",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 1,
      "hint": "Isi dengan angka dan keadaan usahamu sendiri; contoh di kolom hanya patokan awal.",
      "fields": [
        {
          "key": "kalimat_risiko_bahan",
          "label": "Kalimat penjelasan risiko per bahan",
          "type": "textarea",
          "placeholder": "Contoh suede: bisa belang kena air, hasil realistis…",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 2,
      "hint": "Isi dengan angka dan keadaan usahamu sendiri; contoh di kolom hanya patokan awal.",
      "fields": [
        {
          "key": "format_persetujuan",
          "label": "Format persetujuan tertulis yang dipakai",
          "type": "textarea",
          "placeholder": "Formulir tanda tangan / balasan setuju WhatsApp tersimpan…",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 3,
      "hint": "Isi dengan angka dan keadaan usahamu sendiri; contoh di kolom hanya patokan awal.",
      "fields": [
        {
          "key": "tanda_berhenti_kerja",
          "label": "Tanda berhenti & cara mengabari pelanggan",
          "type": "textarea",
          "placeholder": "Warna berpindah, lapisan terangkat, lem membuka…",
          "required": true
        }
      ]
    }
  ],
  5: [
    {
      "checklistIndex": 0,
      "hint": "Isi dengan angka dan keadaan usahamu sendiri; contoh di kolom hanya patokan awal.",
      "fields": [
        {
          "key": "sistem_label_barang",
          "label": "Sistem nomor barang, kantong, formulir, nota",
          "type": "text",
          "placeholder": "Contoh: tanggal-nomor urut, label tahan air",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 1,
      "hint": "Isi dengan angka dan keadaan usahamu sendiri; contoh di kolom hanya patokan awal.",
      "fields": [
        {
          "key": "urutan_cuci_per_bahan",
          "label": "Urutan cuci per bahan yang kamu pakai",
          "type": "textarea",
          "placeholder": "Kering → outsole → upper per panel → dalam…",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 2,
      "hint": "Isi dengan angka dan keadaan usahamu sendiri; contoh di kolom hanya patokan awal.",
      "fields": [
        {
          "key": "area_kering_teduh",
          "label": "Area kering teduh & perkiraan lama kering",
          "type": "textarea",
          "placeholder": "Rak + kipas di …, dalam sepatu kering ±… jam",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 3,
      "hint": "Isi dengan angka dan keadaan usahamu sendiri; contoh di kolom hanya patokan awal.",
      "fields": [
        {
          "key": "cek_mutu_kemas",
          "label": "Daftar cek mutu sebelum kemas",
          "type": "textarea",
          "placeholder": "Noda, warna, bentuk, bau, kelengkapan, label…",
          "required": true
        },
        {
          "key": "foto_hasil_akhir",
          "label": "Kebiasaan foto hasil akhir & izin promosi",
          "type": "text",
          "placeholder": "Contoh: foto tiap barang, promosi hanya yang berizin"
        }
      ]
    }
  ],
  6: [
    {
      "checklistIndex": 0,
      "hint": "Isi dengan angka dan keadaan usahamu sendiri; contoh di kolom hanya patokan awal.",
      "fields": [
        {
          "key": "rute_tarif_antar",
          "label": "Rute, radius & tarif antar-jemput",
          "type": "textarea",
          "placeholder": "Contoh: gratis radius 2 km min 2 barang; luar itu Rp…",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 1,
      "hint": "Isi dengan angka dan keadaan usahamu sendiri; contoh di kolom hanya patokan awal.",
      "fields": [
        {
          "key": "batas_cuci_ulang",
          "label": "Batas waktu & syarat cuci ulang komplain",
          "type": "text",
          "placeholder": "Contoh: 3 hari, sebelum barang dipakai lagi",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 2,
      "hint": "Isi dengan angka dan keadaan usahamu sendiri; contoh di kolom hanya patokan awal.",
      "fields": [
        {
          "key": "batas_ganti_rugi",
          "label": "Batas ganti rugi yang kamu tetapkan",
          "type": "textarea",
          "placeholder": "Contoh: maksimal … kali ongkos cuci, barang mahal kesepakatan tertulis…",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 3,
      "hint": "Isi dengan angka dan keadaan usahamu sendiri; contoh di kolom hanya patokan awal.",
      "fields": [
        {
          "key": "batas_simpan_barang",
          "label": "Batas simpan barang selesai & pengingatnya",
          "type": "text",
          "placeholder": "Contoh: 14 hari, diingatkan hari ke-3 dan ke-10",
          "required": true
        }
      ]
    }
  ],
  7: [
    {
      "checklistIndex": 0,
      "hint": "Isi dengan angka dan keadaan usahamu sendiri; contoh di kolom hanya patokan awal.",
      "fields": [
        {
          "key": "kapasitas_pasang_hari",
          "label": "Kapasitas pasang selesai per hari tanpa lembur",
          "type": "number",
          "placeholder": "7",
          "unit": "pasang/hari",
          "required": true
        },
        {
          "key": "tanda_butuh_helper",
          "label": "Tanda butuh helper dari catatan antrean",
          "type": "textarea",
          "placeholder": "Janji molor … kali, order ditolak … kali…"
        }
      ]
    },
    {
      "checklistIndex": 1,
      "hint": "Isi dengan angka dan keadaan usahamu sendiri; contoh di kolom hanya patokan awal.",
      "fields": [
        {
          "key": "uraian_tugas_helper",
          "label": "Uraian tugas & batas wewenang helper",
          "type": "textarea",
          "placeholder": "Terima/foto/kemas/antar; harga pasti oleh penanggung jawab…",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 2,
      "hint": "Isi dengan angka dan keadaan usahamu sendiri; contoh di kolom hanya patokan awal.",
      "fields": [
        {
          "key": "jadwal_upah_helper",
          "label": "Jadwal, cara hitung upah & tanggal bayar",
          "type": "textarea",
          "placeholder": "Contoh: paruh waktu …, upah …, bayar tanggal …",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 3,
      "hint": "Isi dengan angka dan keadaan usahamu sendiri; contoh di kolom hanya patokan awal.",
      "fields": [
        {
          "key": "tahap_pelatihan_helper",
          "label": "Tahap pelatihan & syarat lulus helper",
          "type": "textarea",
          "placeholder": "Barang sendiri → bahan aman → helm/tas → bahan sensitif…",
          "required": true
        }
      ]
    }
  ],
  8: [
    {
      "checklistIndex": 0,
      "hint": "Isi dengan angka dan keadaan usahamu sendiri; contoh di kolom hanya patokan awal.",
      "fields": [
        {
          "key": "status_nib_oss",
          "label": "Status NIB & kode bidang yang tampil di OSS",
          "type": "textarea",
          "placeholder": "NIB: … Kode bidang di OSS: … dicek tanggal …",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 1,
      "hint": "Isi dengan angka dan keadaan usahamu sendiri; contoh di kolom hanya patokan awal.",
      "fields": [
        {
          "key": "cek_lingkungan_rt",
          "label": "Hasil cek RT/RW & aturan air bekas cucian",
          "type": "textarea",
          "placeholder": "Siapa ditanya, jawabannya apa, saluran ke mana…",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 2,
      "hint": "Isi dengan angka dan keadaan usahamu sendiri; contoh di kolom hanya patokan awal.",
      "fields": [
        {
          "key": "rencana_promosi_sepatu",
          "label": "Rencana promosi sebelum-sesudah & paket berkala",
          "type": "textarea",
          "placeholder": "Foto berizin, paket sepatu+helm, titip brosur di …",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 3,
      "hint": "Isi dengan angka dan keadaan usahamu sendiri; contoh di kolom hanya patokan awal.",
      "fields": [
        {
          "key": "evaluasi_mingguan_sepatu",
          "label": "Lima angka evaluasi minggu ini",
          "type": "textarea",
          "placeholder": "Barang masuk …, rata-rata harga …, tepat waktu …, komplain …, sisa kas …",
          "required": true
        },
        {
          "key": "keputusan_naik_kelas",
          "label": "Keputusan naik kelas/tahan berdasarkan catatan",
          "type": "textarea",
          "placeholder": "Antrean vs BEP, komplain, cadangan utuh…"
        }
      ]
    }
  ]
};

export const CUCI_SEPATU_HELM_SOP_DOCUMENTS: TemplateDocument[] = [
  {
    "id": "script-wa-sepatu",
    "category": "Script WhatsApp",
    "title": "Script WhatsApp Cuci Sepatu, Helm & Tas",
    "purpose": "Menjawab tanya tarif, meminta foto kondisi, dan menangani komplain dengan kalimat yang sama rapi setiap kali.",
    "useWhen": "Dipakai setiap chat masuk ke {{nama_usaha}} di {{wa}}, {{jam_operasional}}.",
    "sections": [
      {
        "heading": "Tanya tarif",
        "items": [
          "Halo kak, terima kasih sudah menghubungi {{nama_usaha}}. Boleh kirim foto barangnya dari beberapa sisi yang terang? Dari foto kami perkirakan bahan, layanan yang cocok, dan kisaran harganya.",
          "Kisaran kami: fast clean Rp____, deep clean Rp____, suede/kulit mulai Rp____, helm Rp____, tas mulai Rp____. Harga pasti kami sampaikan setelah barang dilihat, sebelum dikerjakan.",
          "Estimasi selesai ____ hari. Antar-jemput: ____. Alamat kami {{alamat}}, buka {{jam_operasional}}."
        ]
      },
      {
        "heading": "Foto kondisi dan persetujuan",
        "items": [
          "Dari foto, bahan barang kakak ____ dan kondisinya ____. Layanan yang kami sarankan ____ dengan harga pasti Rp____, estimasi selesai ____.",
          "Perlu kami sampaikan risikonya: ____. Hasil realistisnya bersih dan segar, noda lama mungkin hanya memudar. Bila kakak setuju dengan harga dan risiko itu, balas SETUJU ya, baru kami kerjakan.",
          "Barang kami foto lagi saat diterima sebagai catatan kondisi awal."
        ]
      },
      {
        "heading": "Selesai dan komplain/kerusakan",
        "items": [
          "Halo kak, barang kakak sudah selesai dan lolos cek. Total Rp____. Bisa diambil di {{alamat}} atau kami antar sesuai kesepakatan. Mohon dicek saat serah terima ya.",
          "Bila ada yang kurang bersih, kabari kami maksimal ____ hari dan sebelum barang dipakai lagi; kami periksa dan cuci ulang bagian terkait sesuai aturan kami.",
          "Bila ada kerusakan, kirim foto dan ceritakan kejadiannya. Kami cocokkan dengan foto kondisi awal dan catatan persetujuan, lalu sampaikan penyelesaian sesuai aturan ganti rugi kami. Terima kasih sudah memberi kesempatan kami memeriksa dulu."
        ]
      }
    ]
  },
  {
    "id": "formulir-serah-terima-sepatu",
    "category": "Formulir",
    "title": "Formulir Serah Terima Sepatu, Helm & Tas",
    "purpose": "Satu format isian untuk kondisi awal, layanan, harga pasti, dan kelengkapan barang supaya tidak ada sengketa saat pengambilan.",
    "useWhen": "Diisi untuk setiap barang yang diterima di {{nama_usaha}} dan ditempel pada kantong barangnya.",
    "sections": [
      {
        "heading": "Isian barang dan pelanggan",
        "items": [
          "Nama pelanggan: __________________  No. WA: __________________  Tanggal masuk: ____________",
          "Barang: sepatu / helm / tas  Merek: __________________  Warna: ____________  Ukuran: ____________",
          "Bahan perkiraan: __________________  Kelengkapan (tali/insole/dust bag/visor/aksesori): __________________",
          "Layanan dipilih: __________________  Harga pasti: Rp____________  Estimasi selesai: ____________",
          "Bayar: lunas / DP Rp____________ / saat ambil. Nomor nota: ____________  Petugas terima: ____________"
        ]
      },
      {
        "heading": "Kondisi awal (lingkari dan foto)",
        "items": [
          "Kerusakan lama: lem terbuka / retak / luntur / sobek / sol aus / bau / jamur / lainnya: __________________",
          "Noda khusus: __________________  Riwayat pernah direndam/deterjen keras/kena minyak-cat: __________________",
          "Foto kondisi awal sudah diambil: ya / tidak. Nama file/folder foto: __________________"
        ]
      },
      {
        "heading": "Serah terima selesai",
        "items": [
          "Tanggal selesai: ____________  Cek mutu oleh: ____________  Foto hasil akhir: ya / tidak",
          "Diserahkan kepada: __________________  Tanggal: ____________  Kondisi dicek bersama: ya / tidak",
          "Batas simpan barang selesai ____ hari sejak kabar selesai. Komplain cuci ulang maksimal ____ hari sebelum barang dipakai lagi."
        ]
      }
    ]
  },
  {
    "id": "persetujuan-risiko-sepatu",
    "category": "Persetujuan",
    "title": "Persetujuan Risiko Bahan & Warna",
    "purpose": "Mencatat bahwa risiko bawaan bahan, harga pasti, dan hasil realistis sudah dijelaskan dan disetujui sebelum pengerjaan.",
    "useWhen": "Ditandatangani pelanggan atau disetujui tertulis lewat WhatsApp sebelum barang dikerjakan di {{nama_usaha}}.",
    "sections": [
      {
        "heading": "Risiko yang dijelaskan",
        "items": [
          "Bahan barang: __________________. Risiko yang dijelaskan: warna luntur/berpindah / suede belang / lem lama terbuka / lapisan sintetis mengelupas / noda lama hanya memudar / sol menguning tidak kembali putih / busa helm rapuh rontok / lainnya: __________________",
          "Hasil realistis: bersih dan segar sesuai layanan ____, bukan seperti baru. Noda dan kerusakan lama yang tercatat di formulir serah terima tidak dijanjikan hilang.",
          "Pilihan aman yang ditawarkan: pembersihan ringan kering / layanan penuh / tidak dikerjakan / dirujuk spesialis. Pilihan pelanggan: __________________"
        ]
      },
      {
        "heading": "Harga dan aturan",
        "items": [
          "Harga pasti Rp____________, estimasi selesai ____________. Tambahan layanan hanya dikerjakan sesudah konfirmasi harga baru.",
          "Aturan komplain: cuci ulang bagian terkait maksimal ____ hari sebelum barang dipakai lagi. Ganti rugi kesalahan pengerjaan maksimal ____ kali ongkos cuci barang ini, kecuali kesepakatan tertulis lain: __________________",
          "Batas simpan barang selesai ____ hari. Antar-jemput: __________________"
        ]
      },
      {
        "heading": "Persetujuan",
        "items": [
          "Saya sudah membaca/mendengar penjelasan risiko di atas dan setuju barang dikerjakan oleh {{nama_usaha}}, {{alamat}}, WA {{wa}}, {{jam_operasional}}.",
          "Nama pelanggan: __________________  Tanda tangan / balasan SETUJU WhatsApp tanggal: ____________",
          "Petugas yang menjelaskan: __________________"
        ]
      }
    ]
  },
  {
    "id": "sop-cek-bahan-sepatu",
    "category": "SOP pemeriksaan",
    "title": "SOP Cek Bahan, Warna & Kondisi Awal",
    "purpose": "Memastikan tiap barang dikenali bahannya dan risikonya sebelum cairan apa pun menyentuhnya.",
    "useWhen": "Dipakai saat barang diterima dan sebelum antrean cuci dimulai.",
    "sections": [
      {
        "heading": "Urutan cek",
        "items": [
          "Foto terang semua sisi, sol/bagian dalam, dan kerusakan lama; cocokkan dengan formulir serah terima.",
          "Tentukan bahan: kanvas / mesh / knit / suede / nubuck / kulit asli / kulit sintetis / bahan helm / bahan tas. Bila ragu, perlakukan sebagai bahan paling sensitif.",
          "Periksa lem, jahitan, lapisan, warna panel, bau, jamur, dan kelengkapan aksesori.",
          "Tanyakan riwayat rendam, deterjen keras, minyak/cat, dan simpan lembap kepada pelanggan."
        ]
      },
      {
        "heading": "Uji cairan dan keputusan",
        "items": [
          "Uji cairan pilihan di titik tersembunyi, tunggu, dan lihat perubahan warna atau tekstur sebelum lanjut.",
          "Tentukan layanan aman: kering ringan / deep clean / khusus bahan / tolak / rujuk spesialis, beserta alasannya.",
          "Sampaikan harga pasti, risiko, dan hasil realistis; minta persetujuan tertulis sebelum pengerjaan.",
          "Tandai label bahan dan layanan pada kantong barang supaya petugas cuci tidak menebak."
        ]
      },
      {
        "heading": "Catatan hasil cek",
        "items": [
          "Bahan dan layanan: __________________  Cairan yang dipakai: __________________",
          "Risiko utama: __________________  Persetujuan pelanggan: sudah / belum",
          "Petugas cek: ____________  Tanggal: ____________"
        ]
      }
    ]
  },
  {
    "id": "sop-cuci-sepatu",
    "category": "SOP pengerjaan",
    "title": "SOP Cuci Sepatu, Helm & Tas per Bahan",
    "purpose": "Urutan membersihkan per bagian sesuai bahan tanpa rendam lama yang merusak lem, warna, dan bentuk.",
    "useWhen": "Dipakai setiap pengerjaan di {{nama_usaha}} sesudah cek bahan dan persetujuan selesai.",
    "sections": [
      {
        "heading": "Persiapan",
        "items": [
          "Cocokkan nomor barang, kantong, formulir, dan label bahan/layanan. Lepas tali dan insole yang bisa dilepas, simpan bersama barangnya.",
          "Siapkan sikat halus untuk upper, sikat sedang untuk midsole, sikat keras hanya outsole, lap terang dan gelap terpisah.",
          "Siapkan cairan sesuai label bahan; cairan tanpa label tidak dipakai."
        ]
      },
      {
        "heading": "Urutan cuci",
        "items": [
          "Sikat kering kotoran lepas lebih dulu. Kerjakan outsole, lalu midsole, lalu upper per panel warna dengan sedikit cairan dan lap yang sering dibilas.",
          "Bagian dalam dibersihkan secukupnya, tidak dibasahi berlebihan. Suede/nubuck utamakan cara kering; kulit jangan direndam; knit jangan digosok keras memutar.",
          "Helm: lepas busa yang bisa dilepas sesuai petunjuk pabrik dan cuci terpisah; cangkang dan visor dilap lembut, jangan cairan keras.",
          "Tas: kosongkan dan periksa kantong, bersihkan luar-dalam menurut bahan, jaga bentuk dengan pengisi bersih.",
          "Berhenti dan lapor bila warna berpindah tidak wajar, lapisan terangkat, permukaan lengket, atau lem membuka; kabari pelanggan sebelum lanjut."
        ]
      },
      {
        "heading": "Selesai cuci",
        "items": [
          "Bilas residu secukupnya, peras lap, dan jangan meninggalkan busa di serat.",
          "Pasang penyangga bentuk/pengisi dan pindahkan ke rak kering teduh dengan label status.",
          "Catat petugas, jam mulai-selesai cuci, dan kejadian khusus: __________________"
        ]
      }
    ]
  },
  {
    "id": "sop-kering-qc-kemas-sepatu",
    "category": "SOP pengeringan",
    "title": "SOP Kering Teduh, Cek Mutu & Kemas",
    "purpose": "Memastikan barang benar-benar kering, lolos cek lawan foto awal, dan dikemas berlabel sebelum diserahkan.",
    "useWhen": "Dipakai sesudah cuci sampai barang siap diambil atau diantar dari {{nama_usaha}}.",
    "sections": [
      {
        "heading": "Pengeringan teduh",
        "items": [
          "Keringkan di rak teduh berventilasi dengan kipas dan penyangga bentuk; jangan jemur matahari langsung atau pengering panas.",
          "Ganti pengisi penyerap lembap berkala. Periksa bagian dalam sepatu, busa helm, dan lapisan tas — itu yang paling lama kering.",
          "Barang yang masih lembap tidak dikemas dan tidak diserahkan; geser janji dan kabari pelanggan lebih awal."
        ]
      },
      {
        "heading": "Cek mutu",
        "items": [
          "Bandingkan dengan foto awal: noda tersisa, warna, bentuk, bau, lem, jahitan, dan kelengkapan tali/insole/aksesori.",
          "Sikat akhir suede searah, rapikan tali, pewangi tipis hanya bila pelanggan setuju.",
          "Belum lolos: kembali ke tahap yang perlu dengan catatan, bukan ditutup kemasan."
        ]
      },
      {
        "heading": "Kemas dan serah",
        "items": [
          "Kemas plastik zipper bersih dengan silica gel ____ sachet, label nama dan nomor nota, kartu terima kasih bila ada.",
          "Foto hasil akhir. Kabari pelanggan lewat {{wa}} bahwa barang selesai, total bayar, dan batas simpan ____ hari.",
          "Simpan barang selesai terpisah dari antrean kotor, berlabel, dan tidak lembap di {{alamat}}."
        ]
      }
    ]
  },
  {
    "id": "daftar-tarif-stok-sepatu",
    "category": "Daftar tarif & stok",
    "title": "Daftar Tarif, Aturan Order & Kartu Stok Bahan",
    "purpose": "Satu sumber tarif dan aturan yang sama untuk papan, chat, dan nota, plus stok bahan yang tidak kehabisan di tengah antrean.",
    "useWhen": "Ditempel di {{nama_usaha}}, {{alamat}}, dan dipakai menjawab chat {{wa}} pada {{jam_operasional}}.",
    "sections": [
      {
        "heading": "Daftar tarif contoh isian usaha",
        "items": [
          "Fast clean Rp____/pasang. Deep clean Rp____/pasang. Suede/kulit mulai Rp____/pasang.",
          "Cuci helm Rp____/buah. Tas kecil Rp____, ransel/tas besar mulai Rp____ per buah.",
          "Tambahan: unyellowing Rp____, anti-air Rp____, ekspres +Rp____ bila antrean memungkinkan.",
          "Harga pasti disampaikan setelah barang dilihat/difoto, sebelum pengerjaan."
        ]
      },
      {
        "heading": "Aturan order",
        "items": [
          "Pelanggan baru bayar di muka/DP ____. Antar-jemput gratis radius ____ km minimal ____ barang; di luar itu Rp____ per perjalanan.",
          "Estimasi selesai ____ hari. Batas simpan barang selesai ____ hari. Komplain cuci ulang maksimal ____ hari sebelum barang dipakai lagi.",
          "Barang sangat mahal/sensitif dapat ditolak atau dirujuk demi keamanan barang."
        ]
      },
      {
        "heading": "Kartu stok bahan dan kemasan",
        "items": [
          "Cairan umum: stok ____ batas minimal ____. Cairan suede/kulit: stok ____ batas ____. Cairan helm/tas: stok ____ batas ____.",
          "Pewangi: stok ____ batas ____. Plastik zipper: stok ____ batas ____. Silica gel: stok ____ batas ____. Label/kartu: stok ____ batas ____.",
          "Tanggal cek stok: ____________  Petugas: ____________  Belanja berikutnya: __________________"
        ]
      }
    ]
  },
  {
    "id": "sop-komplain-ganti-rugi-sepatu",
    "category": "SOP komplain",
    "title": "SOP Komplain, Cuci Ulang & Ganti Rugi",
    "purpose": "Menyelesaikan komplain berdasarkan foto awal dan persetujuan, dengan batas ganti rugi yang tertulis dan didanai cadangan.",
    "useWhen": "Dipakai setiap ada komplain hasil, kerusakan, kehilangan, atau keterlambatan di {{nama_usaha}}.",
    "sections": [
      {
        "heading": "Terima dan periksa",
        "items": [
          "Dengarkan pelanggan, minta foto dan cerita kejadian, lalu cocokkan barang dengan foto awal, formulir, dan persetujuan risiko.",
          "Golongan masalah: belum bersih sesuai layanan / risiko bawaan yang sudah dijelaskan / kesalahan pengerjaan / hilang-tertukar / terlambat.",
          "Sampaikan hasil pemeriksaan dan pilihan penyelesaian tertulis lewat {{wa}}; jangan berdebat di chat."
        ]
      },
      {
        "heading": "Penyelesaian",
        "items": [
          "Belum bersih: cuci ulang bagian terkait maksimal ____ hari sebelum barang dipakai lagi, tanpa biaya tambahan untuk bagian itu.",
          "Kesalahan pengerjaan: perbaiki bila bisa, atau ganti rugi maksimal ____ kali ongkos cuci barang ini sesuai persetujuan, dibayar dari dana cadangan.",
          "Hilang/tertukar: telusuri antrean dan rute antar hari itu juga, kabari pelanggan berkala, selesaikan sesuai kesepakatan tertulis.",
          "Terlambat: kabari sebelum janji lewat, beri estimasi baru yang jujur, dan tawarkan keringanan yang sudah kamu tetapkan: __________________"
        ]
      },
      {
        "heading": "Catatan dan perbaikan",
        "items": [
          "Tanggal: ____________ Barang/nomor nota: ____________ Penyebab: __________________",
          "Penyelesaian dan biaya: __________________  Pelanggan menerima: ya / tidak",
          "Perbaikan urutan kerja/pelatihan yang dilakukan: __________________"
        ]
      }
    ]
  },
  {
    "id": "uraian-tugas-sepatu",
    "category": "SDM",
    "title": "Uraian Tugas & Batas Wewenang Petugas",
    "purpose": "Membagi tugas terima, cuci, kemas, dan antar supaya bahan sensitif hanya di tangan yang terlatih.",
    "useWhen": "Dipakai saat merekrut dan membagi shift di {{nama_usaha}}, {{jam_operasional}}.",
    "sections": [
      {
        "heading": "Tugas per peran",
        "items": [
          "Petugas terima: sapa, foto kondisi, catat formulir, sampaikan kisaran tarif; harga pasti dan risiko dikonfirmasi penanggung jawab.",
          "Petugas cuci: kerjakan sesuai label bahan dan SOP cuci; berhenti dan lapor saat tanda risiko muncul.",
          "Petugas kemas/antar: cek kelengkapan, label, foto akhir, cocokkan nama penerima dan nomor nota.",
          "Penanggung jawab: cek bahan sensitif, cek mutu akhir, komplain, dan ganti rugi."
        ]
      },
      {
        "heading": "Batas wewenang",
        "items": [
          "Tidak menjanjikan noda hilang atau warna kembali seperti baru.",
          "Tidak memberi diskon, mengubah harga pasti, atau menyetujui ganti rugi tanpa penanggung jawab.",
          "Tidak mengerjakan suede, kulit, dan barang mahal sebelum lulus penilaian tahapnya.",
          "Barang pelanggan tidak dipakai, dipinjam, atau difoto untuk promosi tanpa izin."
        ]
      },
      {
        "heading": "Serah terima shift",
        "items": [
          "Daftar antrean dan status tiap barang diserahkan tertulis: masuk / dicuci / kering / cek / selesai.",
          "Kejadian khusus dan janji ke pelanggan dicatat: __________________",
          "Petugas keluar: ____________  Petugas masuk: ____________  Tanggal: ____________"
        ]
      }
    ]
  },
  {
    "id": "jadwal-upah-sepatu",
    "category": "SDM",
    "title": "Jadwal, Upah & Keselamatan Petugas",
    "purpose": "Menulis jadwal, cara hitung upah, dan alat keselamatan supaya helper bekerja teliti, bukan terburu-buru.",
    "useWhen": "Diisi sebelum helper mulai dan ditinjau bila jam layanan {{jam_operasional}} berubah.",
    "sections": [
      {
        "heading": "Jadwal dan kehadiran",
        "items": [
          "Hari dan jam kerja: __________________  Jam istirahat: __________________",
          "Cara izin berhalangan dan batas kabar: __________________  Pengganti shift: __________________",
          "Keterlambatan dan ketidakhadiran dicatat apa adanya untuk penilaian."
        ]
      },
      {
        "heading": "Upah dan pembayaran",
        "items": [
          "Cara hitung upah: harian Rp____ / bulanan Rp____ / per barang lolos cek mutu Rp____. Tanggal bayar: ____________",
          "Lembur dan antar-jemput di luar jam dihitung: __________________",
          "Upah tidak dipotong untuk kerusakan tanpa pembicaraan dan catatan kejadian yang jelas.",
          "Cek aturan upah dan ketenagakerjaan daerah setempat ke sumber resmi sebelum menetapkan angka final."
        ]
      },
      {
        "heading": "Keselamatan dan kebersihan",
        "items": [
          "Sarung tangan dan masker tersedia untuk barang sangat kotor/berbau; cuci tangan sesudah menangani barang.",
          "Cairan berlabel, tertutup, jauh dari makanan dan anak. Tumpahan dibersihkan segera.",
          "Lantai area cuci tidak licin menggenang; kabel dan kipas jauh dari air. Lapor iritasi kulit atau bau cairan menyengat ke penanggung jawab."
        ]
      }
    ]
  },
  {
    "id": "pelatihan-penilaian-sepatu",
    "category": "SDM",
    "title": "Pelatihan, Penilaian & Serah Terima Petugas",
    "purpose": "Melatih helper bertahap dari bahan aman sampai bahan sensitif, dinilai dari hasil dan catatan, bukan lama bekerja saja.",
    "useWhen": "Dipakai selama masa pelatihan helper baru di {{nama_usaha}}.",
    "sections": [
      {
        "heading": "Tahap pelatihan",
        "items": [
          "Tahap 1: barang sendiri dan bahan toleran, didampingi penuh, fokus foto, label, dan urutan cuci.",
          "Tahap 2: barang pelanggan berbahan aman dengan cek mutu penanggung jawab sebelum kemas.",
          "Tahap 3: helm dan tas umum. Suede, kulit, dan barang mahal hanya sesudah lulus penilaian tahap ini.",
          "Setiap tahap diajarkan tanda berhenti: warna berpindah, lapisan terangkat, lem membuka, permukaan lengket."
        ]
      },
      {
        "heading": "Penilaian lulus",
        "items": [
          "Dinilai dari foto sebelum-sesudah, ketepatan formulir dan label, ketepatan janji, komplain, dan kepatuhan berhenti saat risiko muncul.",
          "Syarat lulus tahap: __________________ pasang/buah tanpa komplain kesalahan pengerjaan dan catatan lengkap.",
          "Belum lulus: ulangi tahap yang sama dengan pendampingan, bukan naik ke bahan lebih sensitif."
        ]
      },
      {
        "heading": "Catatan pelatihan",
        "items": [
          "Nama petugas: __________________  Tahap saat ini: ____________  Pendamping: ____________",
          "Hasil penilaian tanggal ____________: lulus / ulangi. Catatan: __________________",
          "Serah terima antrean sesudah pelatihan memakai daftar status barang tertulis."
        ]
      }
    ]
  }
];

