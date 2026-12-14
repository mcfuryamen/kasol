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

export const ROSOK_SOP_DOCUMENTS: TemplateDocument[] = [
  {
    "id": "sop-terima-timbang-rosok",
    "category": "SOP penerimaan",
    "title": "SOP Terima & Timbang Barang Rosok",
    "purpose": "Setiap barang yang dibeli dari warga tertimbang, terkategori, dan terbayar dengan harga yang jelas di depan penjual. Dokumen ini alat kerja Bab Timbang Transparan & Catatan Masuk.",
    "useWhen": "Dipakai setiap penjual datang ke lapak atau barang dijemput dari bengkel/warung. Alat: timbangan teruji, bak pilah berlabel, papan harga hari ini, nota beli, sarung tangan.",
    "sections": [
      {
        "heading": "Urutan terima dan timbang",
        "items": [
          "Sapa penjual atas nama {{nama_usaha}}, tanyakan jenis barang yang dibawa dan asal barang untuk kategori bernilai atau yang tidak wajar; arahkan ke area timbang per kategori.",
          "Pilah kasar dulu sebelum timbang: besi, kardus, plastik, botol, logam campuran, dan lainnya dipisah. Barang tercampur tidak ditimbang sebagai satu kategori.",
          "Cek timbangan di nol, timbang per kategori di depan penjual; sebutkan berat, harga per kilo hari ini dari papan harga, dan tara wadah sebelum menghitung total.",
          "Kurangi berat kotoran/air/tanah yang menempel sesuai kesepakatan yang disampaikan terbuka sebelum total dihitung; harga yang sudah disepakati tidak diubah sesudah tertimbang.",
          "Hitung total per kategori di depan penjual, bayar tunai/transfer saat itu juga, beri nota, dan catat transaksi di catatan modal tunai serta aplikasi Rosok hari itu.",
          "Barang langsung masuk bak/karung kategorinya dengan label jenis dan tanggal, tidak menumpuk di area timbang."
        ]
      },
      {
        "heading": "Standar lolos dan gagal terima",
        "items": [
          "Lolos: kategori dan grade jelas, berat terbaca penjual, harga sesuai papan, asal barang masuk akal, pembayaran dan nota selesai.",
          "Gagal/tunda: asal barang tidak jelas, kategori tercampur berat, barang basah/kotor melebihi batas ____ yang ditetapkan pemilik, atau modal tunai hari itu tidak cukup — sampaikan alasannya dan jadwal yang bisa dijanjikan, jangan menimbang dulu baru menolak membayar.",
          "Pembelian di atas Rp____________ hanya dengan persetujuan pemilik dan harga pengepul serta jadwal jual yang sudah jelas (isi dari worksheet Bab Kas, Risiko, Keamanan & SDM Lapak).",
          "Pekerja tidak membeli di luar harga papan dan tidak menerima barang mencurigakan di luar sepengetahuan pemilik."
        ]
      },
      {
        "heading": "Barang yang ditolak dan pengecualian",
        "items": [
          "Barang yang diduga hasil curian, fasilitas umum, atau milik orang lain tanpa kejelasan ditolak dengan sopan: \"Mohon maaf, barang seperti ini tidak bisa kami terima karena asal-usulnya harus jelas.\"",
          "Limbah berbahaya, bahan kimia, aki bocor, dan barang berbau menyengat/terkontaminasi tidak diterima di lapak umum; kategori khusus (aki utuh, jelantah) hanya bila ada jalur pengepul dan tempat simpan yang aman.",
          "Barang basah berat karena air ditimbang sesudah ditiriskan/dikeringkan atau dihargai grade bawah secara terbuka, mengikuti patokan worksheet Bab Pilah & Nilai per Jenis.",
          "Penolakan dicatat singkat bila penjualnya pemasok tetap: tanggal, jenis barang, alasan — supaya kunjungan berikutnya tidak mengulang masalah yang sama."
        ]
      },
      {
        "heading": "Catatan dan pemeriksaan",
        "items": [
          "Akhir hari cocokkan: total kilo masuk per kategori, total uang keluar, dan sisa modal tunai harus nyambung dengan nota dan aplikasi Rosok.",
          "Komplain timbangan dicatat (tanggal, penjual, kategori, penyelesaian); timbangan yang sering dikomplain wajib diuji ulang/diganti sebelum dipakai lagi.",
          "Uji timbangan dengan beban patokan minimal seminggu sekali; hasil uji ditulis dan disimpan bersama catatan modal tunai."
        ]
      }
    ]
  },
  {
    "id": "standar-pilah-rosok",
    "category": "Standar pilah",
    "title": "Standar Pilah Rosok per Kategori",
    "purpose": "Pilahan yang rapi menentukan harga jual ke pengepul: kategori tercampur menurunkan nilai seluruh karung. Dokumen ini alat kerja Bab Pilah & Nilai per Jenis.",
    "useWhen": "Ditempel di area pilah dan dipakai melatih pekerja baru. Alat: bak/karung berlabel, magnet, sarung tangan, foto contoh grade, timbangan.",
    "sections": []
  },
  {
    "id": "papan-harga-beli-rosok",
    "category": "Dokumen harga",
    "title": "Papan Harga Beli Harian Rosok",
    "purpose": "Harga beli per kilo yang terpampang dan diperbarui mengikuti harga pengepul, supaya penjual percaya dan margin lapak terjaga. Dokumen ini alat kerja Bab Peta Barang & Harga Pengepul dan Bab Timbang Transparan.",
    "useWhen": "Diperbarui setiap harga pengepul berubah; dicek sebelum lapak buka. Harga beli dihitung dari worksheet Bab Peta Barang & Harga Pengepul (selisih bersih per jenis).",
    "sections": []
  },
  {
    "id": "catatan-modal-tunai-rosok",
    "category": "Dokumen modal",
    "title": "Catatan Modal Tunai & Pembelian Harian",
    "purpose": "Modal tunai lapak terpantau: berapa keluar untuk beli barang, berapa kembali dari penjualan ke pengepul, dan berapa sisa untuk besok. Dokumen ini alat kerja Bab Lapak, Timbangan & Modal Tunai dan Bab Kas, Risiko, Keamanan & SDM Lapak.",
    "useWhen": "Diisi setiap transaksi beli dan ditutup setiap akhir hari oleh penimbang/pemilik, diperiksa pemilik bila diisi pekerja.",
    "sections": []
  },
  {
    "id": "sop-simpan-keselamatan-lapak",
    "category": "SOP lapak",
    "title": "SOP Simpan Barang & Keselamatan Lapak",
    "purpose": "Lapak rapi, aman untuk pekerja dan penjual, dan stok terlindung dari hujan serta pencurian. Dokumen ini alat kerja Bab Lapak, Timbangan & Modal Tunai dan Bab Simpan, Padatkan & Jual ke Pengepul.",
    "useWhen": "Checklist harian area lapak, saat menutup lapak, dan sebelum muatan berangkat ke pengepul. Alat: APD, pemadam sederhana, kotak P3K, kunci area logam, terpal.",
    "sections": []
  },
  {
    "id": "formulir-jual-pengepul",
    "category": "Formulir",
    "title": "Formulir Jual ke Pengepul & Selisih Timbangan",
    "purpose": "Penjualan stok ke pengepul tercatat per kategori dan harga, dan selisih timbangan lapak vs pengepul bisa dievaluasi. Dokumen ini alat kerja Bab Simpan, Padatkan & Jual ke Pengepul dan Bab Target 90 Hari.",
    "useWhen": "Diisi setiap pengiriman/penjualan stok ke pengepul besar, ditandatangani pengantar dan penerima bila pengepul bersedia.",
    "sections": []
  },
  {
    "id": "formulir-nasabah-bank-sampah",
    "category": "Formulir",
    "title": "Formulir Nasabah Bank Sampah",
    "purpose": "Warga yang menabung sampah tercatat saldo kilo dan rupiahnya, sehingga bank sampah berjalan transparan seperti tabungan. Dokumen ini alat kerja Bab Sumber Barang & Jemput Bola dan Bab Target 90 Hari.",
    "useWhen": "Diisi saat warga mendaftar dan setiap setoran sampah ditimbang di {{nama_usaha}}.",
    "sections": []
  },
  {
    "id": "script-wa-rosok",
    "category": "Script WhatsApp",
    "title": "Script WhatsApp Jemput Rosok, Harga & Komplain Timbangan",
    "purpose": "Contoh pesan untuk menawarkan penjemputan ke bengkel/warung/warga, mengumumkan harga, dan merespons selisih timbangan. Dokumen ini alat kerja Bab Sumber Barang & Jemput Bola.",
    "useWhen": "Dipakai saat penawaran jemput bola, pengumuman harga, konfirmasi rute, dan chat penjual/nasabah langganan.",
    "sections": []
  },
  {
    "id": "uraian-tugas-rosok",
    "category": "SDM lapak",
    "title": "Uraian Tugas & Pembagian Peran Agen Rosok & Bank Sampah",
    "purpose": "Pembagian peran lapak yang jelas: siapa menentukan harga, siapa memilah, siapa menjemput, dan siapa mencatat nasabah. Dokumen ini alat kerja Bab Kas, Risiko, Keamanan & SDM Lapak.",
    "useWhen": "Dibaca dan ditandatangani saat pekerja mulai, ditempel ringkasannya di lapak {{nama_usaha}}.",
    "sections": []
  },
  {
    "id": "jadwal-upah-rosok",
    "category": "SDM lapak",
    "title": "Jadwal Kerja, Upah & Bonus Agen Rosok & Bank Sampah",
    "purpose": "Jadwal, dasar upah, dan bonus pekerja lapak yang tertulis dan nyambung ke hitungan usaha, bukan sekadar kesepakatan lisan. Dokumen ini alat kerja Bab Kas, Risiko, Keamanan & SDM Lapak.",
    "useWhen": "Diisi sebelum pekerja mulai dan ditinjau tiap perubahan volume, harga, atau peran di {{nama_usaha}}.",
    "sections": []
  },
  {
    "id": "pelatihan-penilaian-serah-terima-rosok",
    "category": "SDM lapak",
    "title": "Checklist Pelatihan, Penilaian & Serah Terima Agen Rosok & Bank Sampah",
    "purpose": "Pekerja baru dilatih sampai bisa bekerja aman dan jujur di timbangan, dinilai dari ukuran nyata, dan serah terima rapi bila berhenti. Dokumen ini alat kerja Bab Kas, Risiko, Keamanan & SDM Lapak.",
    "useWhen": "Dipakai minggu pertama pekerja baru, penilaian berkala, dan hari terakhir pekerja di {{nama_usaha}}.",
    "sections": []
  }
];
