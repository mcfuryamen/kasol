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

export const KELONTONG_SOP_DOCUMENTS: TemplateDocument[] = [
  {
    "id": "sop-buka-tutup-toko",
    "category": "SOP toko",
    "title": "SOP Buka & Tutup Toko Kelontong",
    "purpose": "Toko {{nama_usaha}} dibuka dan ditutup dengan urutan yang sama setiap hari: kas awal jelas, rak siap, barang kedaluwarsa dekat terlihat, dan selisih ketahuan di hari yang sama. Dokumen ini alat kerja Bab Layanan Antar & Pelanggan Tetangga dan Bab Kasir, Piutang & Kebocoran.",
    "useWhen": "Checklist pagi sebelum pelanggan pertama dan malam sesudah tutup, oleh petugas shift yang bertugas. Jam buka mengikuti worksheet Bab 1 dan Bab 7.",
    "sections": [
      {
        "heading": "Saat buka",
        "items": [
          "Hitung uang modal kembalian di laci: Rp____________, catat sebagai kas awal di Rekap Kas & Selisih Harian Toko. Selisih dari kas akhir semalam dilaporkan ke pemilik sebelum toko buka, bukan ditutup diam-diam.",
          "Nyalakan lampu dan kulkas minuman; cek kulkas dingin normal dan minuman dingin yang harus segera dijual. Kulkas tidak dingin dilaporkan hari itu juga karena minuman dan susu cepat rusak.",
          "Rapikan rak depan: beras, minyak, gula, telur, mie, kopi sachet, gas, dan galon terisi dan berlabel harga. Barang andalan yang kosong dicatat untuk daftar kulakan hari ini.",
          "Cek barang kedaluwarsa dekat di rak roti, susu, dan makanan ringan; pindahkan yang paling dekat kedaluwarsa ke depan (FIFO). Yang sudah lewat tanggal ditarik ke tempat khusus, tidak dijual.",
          "Siapkan kantong belanja, timbangan, uang kembalian pecahan kecil, dan QRIS {{nama_usaha}} di meja kasir. Pastikan aplikasi Retail bisa dibuka dengan akun petugas shift ini."
        ]
      },
      {
        "heading": "Selama toko buka",
        "items": [
          "Semua penjualan dicatat di kasir, termasuk piutang dan antar. Barang keluar tanpa catatan membuat stok dan kas tidak bisa ditelusuri.",
          "Piutang hanya untuk pelanggan dikenal, di bawah batas per pelanggan dan batas total piutang worksheet Bab 6, dengan jatuh tempo tertulis di Buku Piutang Pelanggan Toko.",
          "Antar sekitar hanya pada jam dan radius worksheet Bab 7; kasir tidak ditinggal kosong di jam ramai.",
          "Barang rusak, bocor, atau kedaluwarsa yang ditemukan pembeli/petugas dipisahkan dan dicatat di Formulir Retur Supplier, bukan dikembalikan ke rak."
        ]
      },
      {
        "heading": "Saat tutup",
        "items": [
          "Hitung kas tunai dan cocokkan dengan catatan penjualan tunai, QRIS/transfer, piutang baru, dan pembayaran piutang hari ini di Rekap Kas & Selisih Harian Toko; selisih dicatat apa adanya dan ditelusuri dari transaksi besar, kembalian, dan piutang yang lupa dicatat.",
          "Catat barang andalan yang habis untuk kulakan besok, piutang baru hari ini, dan barang kedaluwarsa yang ditarik hari ini.",
          "Kunci etalase barang bernilai dan laci kas, matikan peralatan yang tidak perlu, pastikan kulkas minuman tetap menyala, dan periksa pintu serta tabung gas tersimpan aman.",
          "Tulis jam buka besok bila ada perubahan dari jam {{jam_operasional}}, tempel di pintu dan status WA {{wa}} sebelum pulang.",
          "Serah terima ke shift berikutnya/pemilik: kas akhir, piutang baru, barang kosong, dan kejadian hari ini disebutkan tertulis, bukan hanya lisan."
        ]
      }
    ]
  },
  {
    "id": "sop-terima-barang-supplier",
    "category": "SOP penerimaan",
    "title": "SOP Terima Barang dari Supplier",
    "purpose": "Barang yang masuk {{nama_usaha}} cocok jumlah, harga, dan tanggal kedaluwarsanya dengan nota sebelum dibayar dan masuk rak. Dokumen ini alat kerja Bab Supplier, Tempo & Kulakan dan Bab Penerimaan & Stok Minimum.",
    "useWhen": "Dipakai setiap kiriman supplier atau belanja grosir datang, oleh petugas yang ditunjuk di worksheet Bab 5.",
    "sections": []
  },
  {
    "id": "standar-display-label-harga",
    "category": "Standar rak",
    "title": "Standar Display, Label Harga & FIFO Rak",
    "purpose": "Rak {{nama_usaha}} rapi dan harga terbaca membuat pelanggan cepat menemukan barang dan petugas tidak salah menyebut harga, sekaligus stok lama terjual sebelum kedaluwarsa. Dokumen ini alat kerja Bab Susunan Barang & Rak dan Bab Penerimaan & Stok Minimum.",
    "useWhen": "Dipakai saat menata ulang rak, setiap barang baru masuk, dan pada jadwal cek kedaluwarsa worksheet Bab 5.",
    "sections": []
  },
  {
    "id": "kartu-stok-opname-kelontong",
    "category": "Kartu stok",
    "title": "Kartu Stok & Stok Opname Barang Cepat Laku",
    "purpose": "Mengendalikan barang yang paling berputar di {{nama_usaha}} supaya tidak kehabisan di jam ramai dan tidak menumpuk jadi stok mati. Dokumen ini alat kerja Bab Modal Stok & Harga Jual, Bab Penerimaan & Stok Minimum, dan Bab Target 90 Hari & Putaran Modal.",
    "useWhen": "Kartu diperbarui saat barang masuk; opname dilakukan berkala per kelompok barang sesuai jadwal worksheet Bab 6. Stok minimum diambil dari worksheet Bab 5.",
    "sections": []
  },
  {
    "id": "buku-piutang-pelanggan",
    "category": "Dokumen piutang",
    "title": "Buku Piutang Pelanggan Toko",
    "purpose": "Piutang tetangga di {{nama_usaha}} tercatat jelas per orang, per tanggal, dan per jatuh tempo, sehingga toko tetap membantu warga tanpa modal terkunci tanpa jejak. Dokumen ini alat kerja Bab Kasir, Piutang & Kebocoran; batasnya diambil dari worksheet Bab 6.",
    "useWhen": "Diisi setiap pelanggan mengambil barang belum bayar; dibaca ulang tiap akhir minggu bersama rekap kas.",
    "sections": []
  },
  {
    "id": "rekap-kas-selisih-toko",
    "category": "Dokumen kas",
    "title": "Rekap Kas & Selisih Harian Toko",
    "purpose": "Menutup hari di {{nama_usaha}} dengan angka omzet, belanja, piutang, dan kas yang bisa ditelusuri, bukan sekadar uang di laci. Dokumen ini alat kerja Bab Kasir, Piutang & Kebocoran dan Bab Laporan Perputaran, KPI & SDM.",
    "useWhen": "Diisi setiap tutup toko/shift oleh petugas kasir hari itu dan dicek pemilik. Batas selisih wajib lapor diambil dari worksheet Bab 6.",
    "sections": []
  },
  {
    "id": "formulir-retur-supplier",
    "category": "Formulir",
    "title": "Formulir Retur Supplier & Barang Rusak/Kedaluwarsa",
    "purpose": "Barang rusak, bocor, atau kedaluwarsa di {{nama_usaha}} tercatat dan bisa ditagihkan retur ke supplier sesuai kesepakatan worksheet Bab 4, bukan jadi kerugian diam-diam. Dokumen ini alat kerja Bab Supplier, Tempo & Kulakan dan Bab Penerimaan & Stok Minimum.",
    "useWhen": "Diisi saat barang bermasalah ditemukan di rak/gudang dan saat retur diserahkan ke supplier.",
    "sections": []
  },
  {
    "id": "script-wa-kelontong",
    "category": "Script WhatsApp",
    "title": "Script WhatsApp Promo, Antar Sekitar & Piutang",
    "purpose": "Contoh pesan {{nama_usaha}} untuk promo sembako, layanan antar lingkungan, konfirmasi order, dan pengingat piutang yang tetap sopan ke tetangga. Dokumen ini alat kerja Bab Pasar Sekitar & Kebutuhan Harian, Bab Kasir, Piutang & Kebocoran, dan Bab Layanan Antar & Pelanggan Tetangga.",
    "useWhen": "Dipakai di status WA, broadcast pelanggan seizin mereka, dan chat order antar. Radius, minimal belanja, dan jam antar mengikuti worksheet Bab 7; batas piutang mengikuti worksheet Bab 6.",
    "sections": []
  },
  {
    "id": "uraian-tugas-kelontong",
    "category": "SDM toko",
    "title": "Uraian Tugas & Pembagian Peran Toko Kelontong Modern",
    "purpose": "Membagi peran pemilik, penjaga toko/kasir shift, dan helper kulakan/antar di {{nama_usaha}} beserta batas wewenangnya, supaya kas, piutang, dan stok tidak bocor karena semua orang merasa itu tugas orang lain. Dokumen SDM ini dibahas di Bab Laporan Perputaran, KPI & SDM.",
    "useWhen": "Dibaca dan disepakati saat penjaga/helper mulai bekerja, dan ditinjau ulang bila jam buka, layanan antar, atau jumlah petugas berubah.",
    "sections": []
  },
  {
    "id": "jadwal-upah-kelontong",
    "category": "SDM toko",
    "title": "Jadwal Kerja, Upah & Bonus Toko Kelontong Modern",
    "purpose": "Menulis jadwal shift, dasar upah, dan bonus penjaga/helper {{nama_usaha}} dari ukuran yang bisa dicek: ketepatan kas, stok, piutang, dan rak. Dokumen SDM ini dibahas di Bab Laporan Perputaran, KPI & SDM; upahnya adalah biaya tetap di hitungan titik impas Bab Modal Stok & Harga Jual.",
    "useWhen": "Disepakati tertulis sebelum penjaga/helper mulai bekerja dan ditinjau ulang bila jam buka atau beban shift berubah. Angka upah di dokumen ini harus sama dengan biaya tetap worksheet Bab 3 dan Bab 8.",
    "sections": []
  },
  {
    "id": "pelatihan-penilaian-serah-terima-kelontong",
    "category": "SDM toko",
    "title": "Checklist Pelatihan, Penilaian & Serah Terima Toko Kelontong Modern",
    "purpose": "Melatih penjaga/helper baru {{nama_usaha}} sampai sanggup menjaga kas, rak, piutang, dan stok tanpa diawasi terus, menilai kinerjanya dari catatan, dan menyerahterimakan toko dengan bersih bila petugas berhenti. Dokumen SDM ini dibahas di Bab Laporan Perputaran, KPI & SDM.",
    "useWhen": "Dipakai pada masa pelatihan petugas baru, penilaian berkala, dan hari terakhir petugas yang berhenti.",
    "sections": []
  }
];
