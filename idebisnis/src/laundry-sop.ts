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

export const LAUNDRY_TEMPLATE_DOCUMENTS: TemplateDocument[] = [
  {
    "id": "sop-terima-timbang-laundry",
    "category": "SOP penerimaan",
    "title": "SOP Terima, Timbang & Catat Pakaian",
    "purpose": "Setiap order masuk tercatat berat, jumlah potong, dan kondisinya sejak di meja terima, supaya tidak ada sengketa saat pakaian diambil. Dirujuk Bab Penerimaan & Penandaan; standar harga dan garansi diisi dari worksheet Bab Paket Layanan & Harga.",
    "useWhen": "Dipakai setiap pelanggan datang atau order antar-jemput diterima di {{nama_usaha}}, {{jam_operasional}}.",
    "sections": [
      {
        "heading": "Urutan terima order",
        "items": [
          "Sapa pelanggan atas nama {{nama_usaha}}, tanyakan layanan: kiloan reguler / ekspres / satuan, dan target selesai. Ekspres hanya diterima sebelum jam batas ____; sesudah itu tawarkan janji besok dengan sopan.",
          "Timbang kiloan di depan pelanggan dan sebutkan beratnya dengan jelas. Hitung potong di depan pelanggan untuk order satuan dan pakaian bernilai.",
          "Periksa kantong, noda berat, kancing lepas, sobekan, dan kerusakan lama; sampaikan dan catat sebelum masuk proses. Barang tertinggal di kantong dicatat dan dikembalikan/dikonfirmasi ke pelanggan.",
          "Pisahkan pakaian yang tidak bisa dicuci kiloan (jas, gaun, bahan khusus) ke layanan satuan dengan persetujuan harga di tempat.",
          "Beri tag/identitas yang sama pada pakaian, keranjang, dan nota: nama, tanggal masuk, nomor nota. Pakaian kecil masuk kantong jaring per pelanggan.",
          "Terbitkan nota dari aplikasi Laundry dan sampaikan estimasi selesai, total, status bayar, aturan pengambilan, dan batas simpan pakaian selesai ____ hari."
        ]
      },
      {
        "heading": "Yang wajib tercatat",
        "items": [
          "Nama pelanggan: __________________  WA: __________________  Tanggal masuk: ____________",
          "Berat: ________ kg / Jumlah potong: ________  Layanan: __________________  Estimasi selesai: ____________",
          "Kondisi khusus: noda ________, rusak ________, barang tertinggal di kantong ________.",
          "Permintaan khusus: tanpa parfum / lipat / gantung / deterjen khusus: __________________",
          "Total: Rp____________  Bayar: lunas / DP Rp____________ / saat ambil. Petugas terima: ____________"
        ]
      },
      {
        "heading": "Pengecualian & eskalasi",
        "items": [
          "Pelanggan mempersoalkan berat: timbang ulang di depan pelanggan dengan timbangan yang sama; bila selisih karena pakaian basah, jelaskan aturan timbang yang tertulis di papan harga.",
          "Pakaian bernilai tinggi atau bermasalah: foto kondisi seizin pelanggan, arahkan ke satuan, dan catat persetujuan harganya. Ragu soal bahan: tanyakan pemilik/kasir utama sebelum menerima.",
          "Order antar-jemput: berat dan total dikonfirmasi lewat WA sesudah ditimbang, sebelum cuci dimulai. Belum ada konfirmasi, cucian belum diproses.",
          "Catatan hasil: order masuk hari ini ________ kg, order ekspres ________, komplain di meja terima ________. Dicocokkan dengan rekap harian pemilik."
        ]
      }
    ]
  },
  {
    "id": "sop-sortir-laundry",
    "category": "SOP sortir",
    "title": "SOP Sortir Warna, Bahan & Noda",
    "purpose": "Mencegah pakaian luntur, rusak, atau tertukar sejak sebelum masuk mesin: sortir adalah tahap yang menentukan hasil akhir laundry kiloan. Dirujuk Bab Alur Cuci, Kering & Setrika.",
    "useWhen": "Dipakai untuk setiap order sebelum pencucian, tanpa kecuali.",
    "sections": []
  },
  {
    "id": "sop-cuci-kering-setrika",
    "category": "SOP proses",
    "title": "SOP Cuci, Kering & Setrika",
    "purpose": "Standar proses tiap tahap supaya hasil bersih, wangi, dan rapi konsisten, serta pakaian tidak rusak karena suhu atau deterjen berlebihan. Dirujuk Bab Alur Cuci, Kering & Setrika; dosis diisi dari worksheet bab itu dan biaya per kilo Bab Mesin, Modal & Biaya per Kilo.",
    "useWhen": "Dipakai operator di setiap muatan mesin dan meja setrika.",
    "sections": []
  },
  {
    "id": "sop-packing-rak-siap-ambil",
    "category": "SOP packing",
    "title": "SOP Packing, Label & Rak Siap Ambil",
    "purpose": "Pakaian selesai terkemas rapi, berlabel jelas, dan mudah ditemukan di rak saat pelanggan datang mengambil. Dirujuk Bab Packing, Rak & Serah Terima.",
    "useWhen": "Dipakai setiap order selesai disetrika di {{nama_usaha}}.",
    "sections": []
  },
  {
    "id": "sop-antar-jemput-laundry",
    "category": "SOP antar-jemput",
    "title": "SOP Antar-Jemput Cucian",
    "purpose": "Mengatur jemput dan antar pakaian pelanggan sekitar lokasi tanpa tertukar, terlambat, atau biaya antar yang tidak jelas. Dirujuk Bab Antar-Jemput & Pelanggan Berulang; radius dan tarif diisi dari worksheet Bab Paket Layanan & Harga.",
    "useWhen": "Dipakai untuk order WhatsApp antar-jemput di radius layanan {{nama_usaha}} ({{alamat}}).",
    "sections": []
  },
  {
    "id": "formulir-pelanggan-member-laundry",
    "category": "Formulir",
    "title": "Formulir Pelanggan & Member Laundry",
    "purpose": "Mencatat data pelanggan rutin dan ketentuan member supaya layanan, harga khusus, dan preferensi parfum/setrika tidak mengandalkan ingatan petugas. Dirujuk Bab Pasar & Radius Layanan, Paket Layanan & Harga, dan Antar-Jemput & Pelanggan Berulang.",
    "useWhen": "Diisi saat pelanggan pertama kali menjadi pelanggan rutin/member di {{nama_usaha}}.",
    "sections": []
  },
  {
    "id": "perawatan-mesin-utilitas-laundry",
    "category": "Dokumen perawatan",
    "title": "Checklist Perawatan Mesin & Utilitas Laundry",
    "purpose": "Menjaga mesin cuci, pengering, setrika uap, dan air tetap siap kerja; kerusakan kecil ketahuan sebelum menghentikan operasional. Dirujuk Bab Lokasi, Air & Listrik; Mesin, Modal & Biaya per Kilo; dan Perawatan Mesin & Pengendalian Biaya. Biaya utilitas per kilo diisi dari worksheet bab terakhir.",
    "useWhen": "Checklist harian ringan dan perawatan berkala mingguan/bulanan di {{nama_usaha}}.",
    "sections": []
  },
  {
    "id": "catatan-pakaian-bermasalah",
    "category": "Dokumen komplain",
    "title": "Catatan Pakaian Tertukar, Hilang & Rusak",
    "purpose": "Menangani masalah paling sensitif di laundry dengan catatan yang rapi dan penyelesaian yang jelas ke pelanggan. Dirujuk Bab Penerimaan & Penandaan, Packing Rak & Serah Terima, dan Target 90 Hari. Batas ganti rugi diisi dari worksheet Bab Paket Layanan & Harga.",
    "useWhen": "Diisi setiap ada pakaian tertukar, hilang, rusak, atau komplain hasil cucian di {{nama_usaha}}.",
    "sections": []
  },
  {
    "id": "script-wa-laundry",
    "category": "Script WhatsApp",
    "title": "Script WhatsApp Order, Selesai & Komplain Laundry",
    "purpose": "Contoh pesan untuk menerima order antar-jemput, memberi tahu cucian selesai, dan merespons komplain dengan tenang. Dirujuk Bab Pasar & Radius Layanan, Paket Layanan & Harga, dan Antar-Jemput & Pelanggan Berulang.",
    "useWhen": "Dipakai admin WA {{nama_usaha}} ({{wa}}) setiap hari operasional {{jam_operasional}}.",
    "sections": []
  },
  {
    "id": "uraian-tugas-laundry",
    "category": "Dokumen SDM",
    "title": "Uraian Tugas & Pembagian Peran Laundry Kiloan",
    "purpose": "Pembagian tugas penerimaan, produksi, setrika-packing, dan antar-jemput supaya pakaian pelanggan tidak tertukar di perpindahan tangan. Dirujuk Bab Manajemen SDM; target kilo per shift diisi dari worksheet bab itu.",
    "useWhen": "Dipakai pemilik {{nama_usaha}} saat merekrut, melatih, dan menilai karyawan.",
    "sections": []
  },
  {
    "id": "jadwal-upah-laundry",
    "category": "Dokumen SDM",
    "title": "Jadwal Kerja, Upah & Bonus Laundry Kiloan",
    "purpose": "Jadwal shift, dasar upah, dan bonus yang bisa dicek, dikaitkan ke hitungan biaya per kilo supaya upah tidak bocor dari margin. Dirujuk Bab Manajemen SDM; cara mencatat gaji (per kilo atau tetap bulanan) dipilih di worksheet bab itu dan tidak dihitung dua kali.",
    "useWhen": "Dipakai pemilik {{nama_usaha}} untuk semua karyawan; jam operasional {{jam_operasional}}.",
    "sections": []
  },
  {
    "id": "pelatihan-penilaian-serah-terima-laundry",
    "category": "Dokumen SDM",
    "title": "Checklist Pelatihan, Penilaian & Serah Terima Laundry Kiloan",
    "purpose": "Karyawan baru dilatih dari SOP alur pakaian, dinilai dari ukuran yang bisa dicek, dan serah terima tertulis bila berhenti. Dirujuk Bab Manajemen SDM.",
    "useWhen": "Dipakai pemilik {{nama_usaha}} untuk karyawan baru, penilaian berkala, dan karyawan yang berhenti.",
    "sections": []
  }
];
