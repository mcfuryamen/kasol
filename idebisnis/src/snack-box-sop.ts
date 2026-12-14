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

export const SNACK_BOX_SOP_DOCUMENTS: TemplateDocument[] = [
  {
    "id": "sop-terima-pesanan-dp",
    "category": "SOP pesanan",
    "title": "SOP Terima Pesanan & DP Snack Box",
    "purpose": "Memastikan setiap pesanan acara tercatat lengkap dan tidak diproduksi sebelum DP masuk, supaya dapur tidak menanggung risiko pembatalan mendadak.",
    "useWhen": "Dipakai setiap ada pesanan masuk lewat WhatsApp, telepon, atau datang langsung.",
    "sections": [
      {
        "heading": "Urutan terima pesanan",
        "items": [
          "Sapa pelanggan atas nama {{nama_usaha}}, tanyakan tanggal acara, jam box harus tiba, jumlah box, dan alamat pengantaran sebelum menawarkan paket.",
          "Cek kapasitas produksi tanggal itu di catatan pesanan; tolak atau tawarkan jam lain bila kuota box hari itu sudah penuh.",
          "Sebutkan paket yang tersedia, isi box, harga per box, minimal order, dan ongkir ke alamat pelanggan secara tertulis di WhatsApp.",
          "Minta DP sesuai aturanmu (tulis persennya di sini: ____%) sebelum belanja bahan; pesanan baru dikunci sesudah bukti transfer diterima.",
          "Kirim ringkasan pesanan tertulis dan minta pelanggan membalas setuju; ringkasan itu yang jadi patokan produksi.",
          "H-1 kirim konfirmasi ulang: jumlah box, jam tiba, alamat, sisa pembayaran, dan nama penerima di lokasi."
        ]
      },
      {
        "heading": "Aturan yang ditulis ke pelanggan",
        "items": [
          "Perubahan jumlah/isi terakhir diterima H-____ jam sebelum produksi; sesudah itu mengikuti kesediaan dapur.",
          "Pembatalan sesudah DP dan belanja bahan: DP dipakai menutup bahan yang sudah dibeli sesuai kesepakatan awal.",
          "Sisa pembayaran dilunasi saat box diterima, kecuali pelanggan rutin yang sudah disepakati temponya.",
          "Catatan alergi atau pantangan makanan wajib disampaikan saat pesan, bukan saat pengantaran."
        ]
      }
    ]
  },
  {
    "id": "formulir-pesanan-snack-box",
    "category": "Formulir",
    "title": "Formulir Pesanan Snack Box",
    "purpose": "Satu format isian untuk semua pesanan acara supaya tidak ada detail yang tercecer di chat: isi box, jam tiba, penerima, dan status DP.",
    "useWhen": "Diisi untuk setiap pesanan dan ditempel di dapur pada hari produksi.",
    "sections": []
  },
  {
    "id": "sop-produksi-batch-snack-box",
    "category": "SOP produksi",
    "title": "SOP Produksi Snack Box per Batch Pesanan",
    "purpose": "Mengatur urutan produksi dari bahan mentah sampai box tertutup berdasarkan jam tiba, supaya kue basah tidak dibuat terlalu awal dan tidak terlambat.",
    "useWhen": "Dipakai setiap hari produksi, dihitung mundur dari jam box harus tiba.",
    "sections": []
  },
  {
    "id": "sop-keamanan-pangan-dapur",
    "category": "SOP kebersihan",
    "title": "SOP Kebersihan & Keamanan Pangan Dapur Rumahan",
    "purpose": "Menjaga dapur rumah tetap layak produksi makanan pesanan: tangan, alat, bahan mentah, dan pemisahan bahan mentah dari makanan jadi.",
    "useWhen": "Checklist harian sebelum produksi dan sesudah selesai.",
    "sections": []
  },
  {
    "id": "daftar-belanja-per-pesanan",
    "category": "Dokumen belanja",
    "title": "Daftar Belanja Bahan per Pesanan",
    "purpose": "Menerjemahkan jumlah box menjadi kebutuhan bahan dan kemasan supaya belanja tidak kurang di tengah produksi dan tidak berlebih sampai terbuang.",
    "useWhen": "Diisi sesudah DP masuk, sebelum belanja ke pasar/supplier.",
    "sections": []
  },
  {
    "id": "kartu-stok-snack-box",
    "category": "Kartu stok",
    "title": "Kartu Stok Bahan & Kemasan Snack Box",
    "purpose": "Mencatat keluar-masuk bahan kering dan kemasan supaya stok box/cup tidak habis saat pesanan besar datang dan bahan tidak kedaluwarsa di lemari.",
    "useWhen": "Diperbarui setiap belanja dan setiap selesai produksi.",
    "sections": []
  },
  {
    "id": "sop-pengemasan-pengantaran",
    "category": "SOP pengantaran",
    "title": "SOP Pengemasan & Pengantaran Snack Box",
    "purpose": "Memastikan box sampai utuh, rapi, dan tepat waktu: isi tidak tertukar antar pesanan dan penerima jelas di lokasi acara.",
    "useWhen": "Dipakai dari mulai packing sampai box diserahkan ke penerima.",
    "sections": []
  },
  {
    "id": "script-wa-snack-box",
    "category": "Script WhatsApp",
    "title": "Script WhatsApp Penawaran, Konfirmasi & Follow-up",
    "purpose": "Contoh pesan siap sesuaikan untuk menawarkan paket ke kantor/sekolah/masjid, mengonfirmasi pesanan, dan menindaklanjuti tester.",
    "useWhen": "Dipakai saat penawaran pertama, konfirmasi H-1, dan follow-up sesudah tester/acara.",
    "sections": []
  },
  {
    "id": "catatan-komplain-snack-box",
    "category": "Dokumen komplain",
    "title": "Catatan Komplain & Pesanan Bermasalah",
    "purpose": "Mencatat setiap komplain snack box beserta penyebab dan penyelesaiannya supaya kesalahan yang sama tidak terulang di pesanan berikutnya.",
    "useWhen": "Diisi setiap ada komplain, keterlambatan, atau pesanan batal.",
    "sections": []
  },
  {
    "id": "uraian-tugas-snack-box",
    "category": "Dokumen SDM",
    "title": "Uraian Tugas & Pembagian Peran Snack Box Rumahan",
    "purpose": "Menulis siapa mengerjakan apa di Snack Box Rumahan {{nama_usaha}} supaya pekerjaan tidak bergantung pada ingatan pemilik dan orang baru tahu batas tugasnya sejak hari pertama.",
    "useWhen": "Dipakai saat mulai memakai helper/karyawan pertama, saat menambah posisi, dan ditempel/dibacakan ulang bila pembagian tugas mulai tumpang tindih.",
    "sections": []
  },
  {
    "id": "jadwal-upah-snack-box",
    "category": "Dokumen SDM",
    "title": "Jadwal Kerja, Upah & Bonus Snack Box Rumahan",
    "purpose": "Mengatur jadwal kerja, dasar upah, dan bonus Snack Box Rumahan secara tertulis supaya upah masuk hitungan biaya usaha dan tidak jadi sumber salah paham.",
    "useWhen": "Diisi sebelum helper/karyawan mulai, ditinjau ulang saat volume usaha berubah, dan dipakai tiap periode pembayaran upah.",
    "sections": []
  },
  {
    "id": "pelatihan-penilaian-serah-terima-snack-box",
    "category": "Dokumen SDM",
    "title": "Checklist Pelatihan, Penilaian & Serah Terima Snack Box Rumahan",
    "purpose": "Memastikan helper/karyawan baru Snack Box Rumahan dilatih dari SOP tertulis, dinilai dari ukuran yang jelas, dan menyerahkan pekerjaan dengan rapi bila berhenti — supaya ilmu usaha tidak ikut hilang bersama orangnya.",
    "useWhen": "Dipakai pada minggu pertama orang baru, penilaian berkala (mingguan/bulanan), dan hari terakhir bila helper/karyawan berhenti.",
    "sections": []
  }
];
