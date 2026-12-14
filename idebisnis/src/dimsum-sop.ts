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

export const DIMSUM_SOP_DOCUMENTS: TemplateDocument[] = [
  {
    "id": "sop-produksi-batch-dimsum",
    "category": "SOP produksi",
    "title": "SOP Produksi Batch Dimsum",
    "purpose": "Mengatur satu batch {{nama_usaha}} dari target sampai masuk freezer supaya hasil tiap batch konsisten, tidak ada dimsum menunggu lama di suhu ruang, dan pcs gagal tercatat — bukan hilang diam-diam. Standar rasa dan ukuran mengikuti dokumen Standar Adonan & QC per Pcs Dimsum (Bab 4).",
    "useWhen": "Dipakai setiap hari produksi batch (Bab 5), sebelum adonan dibuat. Target batch diambil dari kartu stok dan pesanan reseller, bukan tebakan.",
    "sections": [
      {
        "heading": "Tentukan target sebelum mengadon",
        "items": [
          "Cek kartu stok freezer: varian yang menyentuh stok minimum (worksheet Bab 6: stok_min_pack) dan pesanan reseller yang sudah pasti hari ini. Tulis target: varian ________, target ________ pcs / ________ pack.",
          "Target tidak melebihi sisa kapasitas freezer (worksheet Bab 3: kapasitas_freezer_pack dikurangi stok sekarang) dan kemampuan pengerjaan dari catatan batch patokan (worksheet Bab 5: kapasitas_batch_pcs).",
          "Siapkan bahan dan alat sebelum mulai (mise en place): bahan tertimbang sesuai resep gram Bab 4, kulit tidak kering, loyang dan alas bersih, kemasan vacuum dan label siap. Ayam dan udang tetap dingin sampai diolah; jangan dikeluarkan semua sekaligus bila batch besar.",
          "Cuci tangan, ikat rambut, pisahkan alat bahan mentah dari makanan matang. Orang yang sedang sakit perut/demam tidak memegang makanan jadi."
        ]
      },
      {
        "heading": "Urutan batch yang tidak boleh dilompati",
        "items": [
          "Timbang bahan sesuai resep standar per batch; catat bila ada bahan pengganti — penggantian tanpa catatan membuat rasa batch berikutnya tidak bisa ditelusuri.",
          "Buat adonan, lalu kukus 2–3 pcs contoh untuk uji rasa dan tekstur sebelum membentuk seluruh batch. Adonan yang rasanya meleset diperbaiki di tahap ini.",
          "Adonan yang menunggu dibentuk ditutup dan dijaga dingin; batas tunggu usaha ini ________ menit. Melewati batas itu adonan dicek ulang rasa dan suhunya sebelum dilanjut.",
          "Bentuk dengan berat isian per pcs sesuai standar (worksheet Bab 4: berat_isian_pcs). Pcs kulit sobek, lipatan terbuka, atau isian keluar dipisahkan saat itu juga — tidak masuk pack jual, tidak dicampur lagi ke adonan matang.",
          "Kukus per loyang dengan waktu standar tiap varian, lalu lanjut ke SOP Kukus, Dinginkan & Bekukan tanpa jeda panjang di suhu ruang."
        ]
      },
      {
        "heading": "Standar lolos, gagal, dan pengecualian",
        "items": [
          "Batch lolos bila contoh kukus kenyal, tidak lembek, gurih seimbang, tidak amis, dan bentuk antar pcs dalam satu pack terlihat seragam.",
          "Batch gagal rasa tidak dijual sebagai produk utama dan tidak dioplos ke batch bagus. Penyebabnya ditulis di catatan batch; keputusan buang/olah ulang hanya oleh pemilik.",
          "Pcs gagal dipakai untuk tester/konsumsi sendiri sesuai aturan usaha ini: __________________. Jumlahnya tetap dicatat karena ikut menanggung HPP per pcs bagus.",
          "Bila persen pcs gagal melewati batas (worksheet Bab 5: batas_pcs_gagal), produksi berikutnya berhenti dulu untuk mencari penyebab: kulit kering, isian terlalu basah, tangan belum terlatih, atau target terlalu besar untuk waktu yang ada."
        ]
      },
      {
        "heading": "Catatan batch (diisi hari itu juga)",
        "items": [
          "Tanggal & jam produksi: ____________  Varian: ____________  Target pcs: ________",
          "Hasil: pcs bagus ________, pcs gagal/sobek ________ (________ %), pack jadi ________, kode batch ____________.",
          "Waktu mulai–selesai: ____________  Yang mengerjakan: __________________",
          "Catatan rasa/tekstur contoh kukus dan masalah batch ini: ________________________________________",
          "Pack masuk freezer dicatat ke Kartu Stok Freezer & Rotasi FIFO pada hari yang sama; stok di aplikasi kaki5 disamakan sesudahnya."
        ]
      }
    ]
  },
  {
    "id": "standar-adonan-qc-dimsum",
    "category": "Standar kualitas",
    "title": "Standar Adonan & QC per Pcs Dimsum",
    "purpose": "Menjadi patokan bahan, rasa, tekstur, dan ukuran {{nama_usaha}} supaya batch kesepuluh sama dengan batch pertama, siapa pun yang membentuknya. Isian gram diisi dari worksheet Bab 4 (resep_batch_gram, berat_isian_pcs).",
    "useWhen": "Ditempel di area produksi (Bab 4) dan dipakai saat belanja bahan, membuat adonan, dan cek contoh kukus tiap batch.",
    "sections": []
  },
  {
    "id": "sop-kukus-dinginkan-bekukan",
    "category": "SOP rantai dingin",
    "title": "SOP Kukus, Dinginkan & Bekukan Dimsum",
    "purpose": "Menjaga tekstur dan keamanan dimsum frozen {{nama_usaha}}: matang sempurna, didinginkan dengan benar, dibekukan tidak menempel, tersegel rapat, dan langsung masuk freezer ≤−18°C.",
    "useWhen": "Dipakai di setiap batch (Bab 5), dari kukusan sampai vacuum, label, dan masuk freezer.",
    "sections": []
  },
  {
    "id": "label-batch-kedaluwarsa-dimsum",
    "category": "Dokumen label",
    "title": "Label Batch & Kedaluwarsa Pack Frozen",
    "purpose": "Setiap pack {{nama_usaha}} bisa dilacak tanggal produksinya, sehingga stok lama keluar lebih dulu, komplain bisa ditelusuri ke batch-nya, dan pack kedaluwarsa tidak ikut terjual.",
    "useWhen": "Ditempel di setiap pack sebelum masuk freezer dan sebelum dikirim ke reseller (Bab 5). Isi pack dan umur simpan diisi dari worksheet Bab 2 dan Bab 5.",
    "sections": []
  },
  {
    "id": "kartu-stok-freezer-fifo",
    "category": "Kartu stok",
    "title": "Kartu Stok Freezer & Rotasi FIFO",
    "purpose": "Mengendalikan stok pack per varian di freezer {{nama_usaha}}: tahu jumlah nyata, stok minimum untuk produksi lagi, batch tertua selalu keluar pertama, dan suhu freezer tercatat. Angka stok diisi dari worksheet Bab 3 dan Bab 6.",
    "useWhen": "Diperbarui setiap pack masuk/keluar freezer (Bab 3, 6, 9), dicek fisik seminggu sekali, dan jadi pemicu jadwal produksi Bab 8.",
    "sections": []
  },
  {
    "id": "sop-antar-rantai-dingin-dimsum",
    "category": "SOP pengantaran",
    "title": "SOP Pengantaran Dimsum Frozen (Rantai Dingin)",
    "purpose": "Memastikan pack {{nama_usaha}} tetap beku selama perjalanan ke reseller dan pembeli, sehingga kualitas dan sisa umur simpan tidak rusak di jalan. Radius antar ditetapkan dari uji pengantaran worksheet Bab 6.",
    "useWhen": "Dipakai setiap pengiriman pack frozen (Bab 6), dekat maupun jauh, termasuk titip toko dan kirim marketplace.",
    "sections": []
  },
  {
    "id": "formulir-reseller-dimsum",
    "category": "Formulir",
    "title": "Formulir Pesanan Reseller & Tempo Pembayaran",
    "purpose": "Mencatat pesanan pack reseller {{nama_usaha}}, harga khusus, minimal order, ongkir, dan tempo bayar supaya modal bahan tidak terkunci piutang dan syaratnya sama untuk semua reseller. Angka harga/minimal order/tempo diisi dari worksheet Bab 2 dan Bab 7.",
    "useWhen": "Diisi untuk setiap reseller baru dan setiap pengiriman pack (Bab 2 dan 7). Satu reseller satu riwayat, bukan catatan tercecer di chat.",
    "sections": []
  },
  {
    "id": "script-wa-dimsum",
    "category": "Script WhatsApp",
    "title": "Script WhatsApp Eceran, Reseller & Komplain",
    "purpose": "Contoh pesan {{nama_usaha}} untuk dua jalur penjualan dimsum: pembeli kukus siap makan, calon reseller frozen, tindak lanjut tester, pengingat tempo, stok kosong, dan komplain pack. Harga dan minimal order diisi dari worksheet Bab 2.",
    "useWhen": "Dipakai saat penawaran ke daftar calon Bab 1, follow-up tester, order harian, dan komplain masuk (Bab 1 dan 7). Kirim ke kontak yang memang dikenal/disetujui, bukan spam massal ke nomor asing.",
    "sections": []
  },
  {
    "id": "uraian-tugas-dimsum",
    "category": "Dokumen SDM",
    "title": "Uraian Tugas & Pembagian Peran Dimsum Frozen",
    "purpose": "Menulis siapa mengerjakan apa di Dimsum Frozen {{nama_usaha}} supaya produksi batch tidak bergantung pada ingatan pemilik dan helper baru tahu batas tugasnya sejak hari pertama, termasuk siapa memutuskan batch gagal QC.",
    "useWhen": "Dipakai saat mulai memakai helper pertama, saat menambah posisi, dan dibacakan ulang bila pembagian tugas mulai tumpang tindih (Bab 8).",
    "sections": []
  },
  {
    "id": "jadwal-upah-dimsum",
    "category": "Dokumen SDM",
    "title": "Jadwal Kerja, Upah & Bonus Dimsum Frozen",
    "purpose": "Menetapkan jadwal hari produksi, dasar upah helper batch, dan bonus Dimsum Frozen {{nama_usaha}} secara tertulis, terhubung ke HPP per pcs/pack Bab 3 supaya jalur reseller yang lebih tipis tetap menutup upah produksi.",
    "useWhen": "Disepakati sebelum helper mulai bekerja dan ditinjau bila target batch, harga, atau HPP berubah (Bab 8). Upah per batch diisi juga ke worksheet Bab 8 (upah_helper_batch).",
    "sections": []
  },
  {
    "id": "pelatihan-penilaian-serah-terima-dimsum",
    "category": "Dokumen SDM",
    "title": "Checklist Pelatihan, Penilaian & Serah Terima Dimsum Frozen",
    "purpose": "Melatih helper Dimsum Frozen {{nama_usaha}} dari SOP yang sudah ditebalkan, menilai dari angka batch, dan menyerahterimakan stok freezer per varian dan batch bila helper berhenti.",
    "useWhen": "Dipakai selama pelatihan helper baru, penilaian berkala, dan hari terakhir helper bekerja (Bab 8).",
    "sections": []
  }
];
