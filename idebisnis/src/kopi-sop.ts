/* PREVIEW PUBLIK saja (keamanan isi berbayar, 2026-12-14): file ini
   hanya memuat metadata + Bab 1-2 + worksheet Bab 1-2 + 1 dokumen
   contoh. Isi lengkap Bab 3+, checklist/worksheet penuh, dan set
   Template SOP lengkap TIDAK ada di bundle publik; server
   (Edge Function ide-bisnis-learning aksi get_paid_content) yang
   melayani isi lengkap sesudah JWT valid + pesanan terverifikasi
   paket yang sesuai, atau blueprint gratis katalog tampil.
   Sumber kebenaran isi lengkap: CMS privat
   ide_bisnis_cms_documents (+ salinan server bundled-content.ts
   di Edge Function untuk blueprint bawaan). Jangan tempel isi
   berbayar ke file ini lagi. */

import type { TemplateDocument } from "./blueprint-templates";

export const KOPI_SOP_DOCUMENTS: TemplateDocument[] = [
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
    "sections": []
  },
  {
    "id": "sop-kebersihan-es-susu",
    "category": "SOP kebersihan",
    "title": "SOP Kebersihan Es, Susu & Peralatan Gerobak",
    "purpose": "Menjaga bahan paling rawan di gerobak {{nama_usaha}} — es batu, susu terbuka, base kopi, dan alat takar — tetap bersih dan aman selama sesi mangkal di luar ruangan (Bab Bahan & Standar Rasa dan Bab SOP Buka, Seduh & Tutup).",
    "useWhen": "Checklist sebelum buka, selama jualan, dan saat tutup, setiap sesi. Batas simpan diisi dari worksheet Bab 4 (kopi_batas_simpan).",
    "sections": []
  },
  {
    "id": "checklist-stok-sesi-mangkal",
    "category": "Checklist stok",
    "title": "Checklist Stok per Sesi Mangkal",
    "purpose": "Memastikan gerobak {{nama_usaha}} berangkat dengan stok cukup untuk satu sesi tanpa membawa berlebihan yang jadi waste susu dan es (Bab Gerobak, Modal & HPP dan Bab SOP Buka, Seduh & Tutup).",
    "useWhen": "Diisi sebelum berangkat dan dicocokkan saat tutup. Target cup sesi dari worksheet Bab 5 (kopi_target_cup_sesi); kebutuhan bahan = target cup × takaran Bab 4.",
    "sections": []
  },
  {
    "id": "catatan-titik-jam-ramai",
    "category": "Dokumen evaluasi",
    "title": "Catatan Titik Mangkal, Jam Ramai & Cuaca",
    "purpose": "Membaca titik {{nama_usaha}} mana yang benar-benar menghasilkan: cup per sesi, jam tersibuk, waste, dan pengaruh cuaca, sebagai dasar bertahan, pindah jam, atau pindah titik (Bab Titik Mangkal dan Bab Catatan Titik, KPI & SDM).",
    "useWhen": "Diisi setiap selesai sesi mangkal; dibaca ulang tiap akhir minggu bersama worksheet Bab 7 (kopi_cup_per_titik, kopi_keputusan_titik).",
    "sections": []
  },
  {
    "id": "sop-antrean-preorder-kantor",
    "category": "SOP layanan",
    "title": "SOP Antrean & Pesanan Kantor/Rombongan",
    "purpose": "Menangani jam ramai pendek dan pesanan rombongan {{nama_usaha}} tanpa membuat antrean pembeli satuan bubar dan tanpa mengorbankan takaran standar (Bab Jualan di Titik & Pesanan Kantor).",
    "useWhen": "Dipakai saat antrean terbentuk dan saat ada preorder WhatsApp. Batas DP diisi dari worksheet Bab 6 (kopi_batas_dp).",
    "sections": []
  },
  {
    "id": "rekap-kas-waste-kopi",
    "category": "Dokumen kas",
    "title": "Rekap Kas, QRIS & Waste Harian Gerobak",
    "purpose": "Menutup hari {{nama_usaha}} dengan angka yang cocok: cup terjual, uang tunai, QRIS, belanja sesi, dan waste bahan yang menggerus sisa per cup (Bab SOP Buka, Seduh & Tutup dan Bab Catatan Titik, KPI & SDM).",
    "useWhen": "Diisi setiap tutup gerobak, sebelum pulang atau sesampai rumah, selagi ingatan segar. Ringkasan mingguannya masuk worksheet Bab 7 (kopi_waste_minggu, kopi_cup_terjual_minggu).",
    "sections": []
  },
  {
    "id": "script-wa-kopi-gerobak",
    "category": "Script WhatsApp",
    "title": "Script WhatsApp Jadwal Mangkal, Preorder & Komplain",
    "purpose": "Contoh pesan {{nama_usaha}} untuk mengumumkan jadwal titik, menerima preorder kantor, mengabarkan pindah titik, dan menangani cup yang bermasalah (Bab Jualan di Titik & Pesanan Kantor).",
    "useWhen": "Dipakai di status/katalog WA, pesan ke pelanggan rutin yang memang kenal/pernah membeli, dan chat preorder. Berhenti mengirim penawaran bila diminta.",
    "sections": []
  },
  {
    "id": "uraian-tugas-kopi-gerobak",
    "category": "Dokumen SDM",
    "title": "Uraian Tugas & Pembagian Peran Kopi Gerobakan",
    "purpose": "Menulis siapa mengerjakan apa di Kopi Gerobakan {{nama_usaha}} supaya pekerjaan tidak bergantung pada ingatan pemilik dan penjaga baru tahu batas tugasnya sejak hari pertama (Bab Catatan Titik, KPI & SDM).",
    "useWhen": "Dipakai saat mulai memakai penjaga gerobak pertama, saat menambah helper, dan dibacakan ulang bila pembagian tugas mulai tumpang tindih. Peran diisi dari worksheet Bab 7 (kopi_peran_penjaga).",
    "sections": []
  },
  {
    "id": "jadwal-upah-kopi-gerobak",
    "category": "Dokumen SDM",
    "title": "Jadwal Kerja, Upah & Bonus Kopi Gerobakan",
    "purpose": "Mengatur jadwal per sesi, dasar upah, dan bonus Kopi Gerobakan {{nama_usaha}} secara tertulis supaya upah masuk hitungan target jualan sehat dan tidak jadi sumber salah paham (Bab Catatan Titik, KPI & SDM).",
    "useWhen": "Diisi sebelum penjaga mulai, ditinjau ulang saat titik/sesi berubah, dan dipakai tiap pembayaran upah. Upah dan sesi diisi dari worksheet Bab 7 (kopi_upah_sesi, kopi_sesi_sebulan) lalu target sehat dihitung ulang.",
    "sections": []
  },
  {
    "id": "pelatihan-penilaian-serah-terima-kopi-gerobak",
    "category": "Dokumen SDM",
    "title": "Checklist Pelatihan, Penilaian & Serah Terima Kopi Gerobakan",
    "purpose": "Memastikan penjaga baru Kopi Gerobakan {{nama_usaha}} dilatih dari SOP tertulis, dinilai dari ukuran yang jelas, dan menyerahkan pekerjaan dengan rapi bila berhenti — supaya rasa, kas, dan jadwal titik tidak ikut hilang bersama orangnya (Bab Catatan Titik, KPI & SDM).",
    "useWhen": "Dipakai pada sesi-sesi pertama penjaga baru, penilaian berkala per sesi/mingguan, dan hari terakhir bila penjaga berhenti. Isiannya nyambung worksheet Bab 7 (kopi_pelatihan_penjaga).",
    "sections": []
  }
];
