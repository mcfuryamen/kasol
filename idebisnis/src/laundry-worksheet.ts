/* DRAF worksheet Laundry Kiloan — siap builder, BELUM terpasang ke app.
   Pola mengikuti snack-box-worksheet.ts: kunci Record = indeks bab
   (0 = Bab 1), satu WsGroup per item checklist, checklistIndex 0-based
   sesuai checklist laundry-content.draft.ts (44 grup = 4 per bab,
   94 field). Saat dipindah builder ke src/ (mis. laundry-worksheet.ts),
   import type di bawah tetap "./snack-box-worksheet" bila sejajar.
   Angka placeholder adalah CONTOH isian dari preset baru (bahan
   Rp1.000 + kemasan Rp200 + lain Rp2.800 = HPP Rp4.000/kg, harga
   Rp7.000/kg, tetap Rp3,5 jt/bln, target penghasilan contoh
   Rp3 jt/bln) dan wajib diganti angka usaha sendiri; placeholder
   tidak pernah tersimpan sebagai data pengguna.
   Integrasi server (di luar file ini, untuk builder): allowlist field
   per bab + field required per item di Edge Function
   ide-bisnis-learning ditambah untuk slug laundry-kiloan (pola
   SNACK_FIELDS_BY_CHAPTER + SNACK_REQUIRED_FIELDS), checklistCounts
   Laundry [3,4,3,3,4,4,3,3,4,3,3] -> [4,4,4,4,4,4,4,4,4,4,4]
   bersamaan rilis worksheet, gerbang checklist client/server yang
   kini khusus Snack Box digeneralisasi, dan rekomendasi final
   menghitung HPP, margin, BEP dua label (biaya tetap saja dan
   + penghasilan pemilik dari target_penghasilan_laundry), laba,
   dan balik modal dari field Bab 3-4. Key regex ^[a-z0-9_]{1,60}$;
   simpan per item checklist (maks 80 entri/panggilan, grup terbesar
   di sini 4 field). */

import type { WsField, WsFieldType, WsGroup } from "./snack-box-worksheet";

const f = (
  key: string,
  label: string,
  type: WsFieldType,
  placeholder: string,
  extra?: Partial<WsField>,
): WsField => ({ key, label, type, placeholder, ...extra });

/** Kunci = indeks bab (0 = Bab 1 Pasar & Radius Layanan). */
export const LAUNDRY_WORKSHEET: Record<number, WsGroup[]> = {
  0: [
    {
      checklistIndex: 0,
      hint: "Satu baris satu titik sumber cucian. Angka pintu/penghuni adalah perkiraan lapanganmu, tulis apa adanya.",
      fields: [
        f("peta_kos_kontrakan", "Kos, kontrakan & perumahan radius 2 km", "textarea", "Contoh:\nKos putri Jl. Melati — 30 pintu, tanpa mesin bersama\nKontrakan RT 04 — 12 pintu", { required: true }),
        f("perkiraan_kilo_radius", "Perkiraan kilo per hari yang bisa dikejar bulan pertama", "number", "40", { unit: "kg/hari", required: true }),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Tulis harga yang kamu lihat sendiri dari papan/chat pesaing, jangan mengarang.",
      fields: [
        f("pesaing_laundry", "Pesaing terdekat + harga reguler/ekspres", "textarea", "Contoh:\nLaundry A — reguler Rp7.500, ekspres Rp11.000, min 3 kg\nLaundry B — reguler Rp7.000, antar gratis min 5 kg", { required: true }),
        f("harga_pesaing_tengah", "Harga tengah reguler pesaing (kalau data cukup)", "number", "7500", { unit: "Rp/kg" }),
      ],
    },
    {
      checklistIndex: 2,
      hint: "Catat jawaban nyata calon pelanggan, bukan tebakan.",
      fields: [
        f("catatan_wawancara_laundry", "Catatan tanya 10 calon pelanggan", "textarea", "Kilo per minggu, laundry sekarang di mana, bayar berapa, keluhan apa…", { required: true }),
        f("kebutuhan_ekspres_antar", "Kebutuhan ekspres & antar-jemput yang disebut", "textarea", "Contoh: 6 dari 10 mau antar-jemput; ekspres diminta saat seragam kerja"),
      ],
    },
    {
      checklistIndex: 3,
      hint: "Satu celah yang jelas dari jawaban Bab 1, bukan meniru semua pesaing.",
      fields: [
        f("celah_layanan", "Celah layanan pembuka yang kamu ambil", "textarea", "Contoh: antar-jemput terjadwal kos + ekspres tepat waktu", { required: true }),
        f("target_kilo_bulan1", "Target kilo per hari bulan pertama", "number", "40", { unit: "kg/hari", required: true }),
        f("alasan_lanjut_laundry", "Alasan lanjut/tunda berdasarkan data Bab 1", "textarea", "Sumber cucian nyata apa, celahnya apa, risikonya apa…"),
      ],
    },
  ],
  1: [
    {
      checklistIndex: 0,
      hint: "Ukur di jam sibuk. Ember 20 liter dan stopwatch HP cukup.",
      fields: [
        f("debit_air", "Debit air terukur + jam pengukuran", "text", "Contoh: ember 20 L penuh 2 menit, diukur jam 07.00", { required: true }),
        f("kebutuhan_tandon_filter", "Kebutuhan tandon & filter", "text", "Contoh: tandon 1000 L + filter sedimen", { required: true }),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Jumlahkan watt alat yang menyala bersamaan dari labelnya.",
      fields: [
        f("total_daya_watt", "Total daya alat yang menyala bersamaan", "number", "3500", { unit: "watt", required: true }),
        f("daya_sambungan", "Daya sambungan & golongan tarif tempat", "text", "Contoh: 5500 VA, golongan tertulis di rekening/token", { required: true }),
      ],
    },
    {
      checklistIndex: 2,
      hint: "Aturan daerah berbeda-beda; tulis hasil cekmu, bukan kata internet.",
      fields: [
        f("cek_drainase_ventilasi", "Hasil cek drainase & ventilasi", "textarea", "Saluran ke mana, genangan/busa, ventilasi pengering…", { required: true }),
        f("cek_aturan_lingkungan", "Hasil cek RT/RW/kelurahan/dinas + rencana NIB OSS", "textarea", "Siapa yang ditanya, jawabannya apa, kode bidang di OSS apa…", { required: true }),
      ],
    },
    {
      checklistIndex: 3,
      hint: "Bandingkan total biaya, bukan sewa saja.",
      fields: [
        f("banding_lokasi", "Perbandingan 2–3 lokasi: sewa + utilitas + jarak ke kos", "textarea", "Contoh:\nLokasi A — sewa Rp2,5 jt/bln, air PDAM niaga, 300 m dari kos\nLokasi B — sewa Rp1,8 jt/bln, air kecil, 1,5 km dari kos", { required: true }),
        f("sewa_pilihan", "Sewa lokasi pilihan + cara bayar/deposit", "number", "2500000", { unit: "Rp/bulan", required: true }),
      ],
    },
  ],
  2: [
    {
      checklistIndex: 0,
      hint: "Angka contoh blueprint: reguler Rp7.000, ekspres Rp10.000. Ganti dengan harga daerahmu.",
      fields: [
        f("harga_reguler", "Harga cuci-setrika reguler", "number", "7000", { unit: "Rp/kg", required: true }),
        f("harga_ekspres", "Harga ekspres", "number", "10000", { unit: "Rp/kg", required: true }),
        f("harga_layanan_lain", "Cuci-lipat, setrika saja & satuan (bed cover/jas)", "textarea", "Contoh: cuci-lipat Rp6.000/kg, setrika saja Rp5.500/kg, bed cover dari survei lokal"),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Aturan yang sama di papan, nota, aplikasi, dan chat.",
      fields: [
        f("minimal_kilo", "Minimal order", "number", "3", { unit: "kg", required: true }),
        f("aturan_antar_jemput", "Radius gratis antar + tarif di luar radius", "text", "Contoh: gratis radius 1 km min 5 kg; selebihnya tarif per zona", { required: true }),
      ],
    },
    {
      checklistIndex: 2,
      hint: "Batas ganti rugi adalah keputusan pemilik sesuai kemampuan usaha.",
      fields: [
        f("aturan_garansi", "Garansi cuci ulang + batas waktunya", "textarea", "Contoh: cuci ulang gratis bila dilaporkan maks 2 hari sesudah ambil, bawa nota", { required: true }),
        f("batas_ganti_rugi", "Batas ganti rugi pakaian hilang/rusak", "textarea", "Tulis cara hitung dan batas maksimum yang kamu sanggupi", { required: true }),
      ],
    },
    {
      checklistIndex: 3,
      hint: "Harga final sesudah dicek HPP Bab 4 boleh berubah; samakan semua medianya.",
      fields: [
        f("daftar_harga_final", "Daftar harga final + janji selesai tiap layanan", "textarea", "Reguler …/kg selesai … hari; ekspres …/kg selesai …; satuan …", { required: true }),
        f("status_harga_media", "Harga sudah sama di papan, nota, aplikasi & WA?", "text", "Contoh: sudah, dicek tanggal …"),
      ],
    },
  ],
  3: [
    {
      checklistIndex: 0,
      hint: "Kapasitas dari siklus nyata, bukan brosur. Setrika sering jadi leher botol.",
      fields: [
        f("muatan_efektif", "Muatan efektif sekali cuci", "number", "7", { unit: "kg/muatan", required: true }),
        f("siklus_per_hari", "Muatan selesai per hari (cuci-kering-setrika-packing)", "number", "10", { unit: "muatan/hari", required: true }),
        f("kapasitas_kg_hari", "Kapasitas jujur per hari", "number", "65", { unit: "kg/hari", required: true }),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Preset contoh: bahan 1.000 + kemasan 200 + lain 2.800 = HPP Rp4.000/kg. Lain-lain berisi gas, listrik/air, dan alokasi tenaga produksi. Jangan hitung tenaga dua kali.",
      fields: [
        f("hpp_bahan_kg", "Bahan per kg (deterjen, pelembut, parfum)", "number", "1000", { unit: "Rp/kg", required: true }),
        f("hpp_kemasan_kg", "Kemasan per kg (plastik, label)", "number", "200", { unit: "Rp/kg", required: true }),
        f("hpp_lain_kg", "Lain-lain per kg (gas + listrik/air + tenaga produksi)", "number", "2800", { unit: "Rp/kg", required: true }),
      ],
    },
    {
      checklistIndex: 2,
      hint: "Pisahkan wajib, menyusul, dan cadangan. Sewa tahunan di muka ditulis terpisah.",
      fields: [
        f("modal_mesin_wajib", "Modal mesin & perlengkapan wajib", "number", "19900000", { unit: "Rp", required: true }),
        f("modal_instalasi_stok", "Instalasi air/listrik + stok awal + papan nama", "number", "3600000", { unit: "Rp", required: true }),
        f("dana_cadangan_laundry", "Dana cadangan operasional", "number", "1500000", { unit: "Rp", required: true }),
      ],
    },
    {
      checklistIndex: 3,
      hint: "Dua label: biaya tetap saja, lalu + penghasilan pemilik versimu.",
      fields: [
        f("biaya_tetap_bulan_laundry", "Biaya tetap per bulan (sewa, internet, cadangan perawatan)", "number", "3500000", { unit: "Rp/bulan", required: true }),
        f("target_penghasilan_laundry", "Target penghasilan pemilik per bulan", "number", "3000000", { unit: "Rp/bulan", required: true }),
        f("hari_operasional_laundry", "Hari operasional per bulan", "number", "30", { unit: "hari/bulan" }),
      ],
    },
  ],
  4: [
    {
      checklistIndex: 0,
      hint: "Urutan yang sama untuk setiap order dan setiap petugas.",
      fields: [
        f("alur_terima_laundry", "Alur terima final tokomu", "textarea", "Timbang di depan pelanggan → hitung potong → cek kantong/kondisi → tag → nota", { required: true }),
        f("cara_bulat_berat", "Cara membulatkan berat & menimbang pakaian basah", "text", "Tulis aturan yang disampaikan ke semua pelanggan"),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Catatan awal membedakan kerusakan lama dari kerusakan di tempatmu.",
      fields: [
        f("format_catatan_kondisi", "Format catatan noda, kerusakan & permintaan khusus", "textarea", "Noda …, rusak …, tanpa parfum / lipat / gantung …", { required: true }),
        f("aturan_foto_kondisi", "Kapan foto kondisi pakaian bernilai diambil", "text", "Contoh: satuan bernilai + noda berat, seizin pelanggan"),
      ],
    },
    {
      checklistIndex: 2,
      hint: "Harga aplikasi sama dengan daftar harga final Bab 3.",
      fields: [
        f("status_aplikasi_laundry", "Layanan & harga di aplikasi Laundry sudah diisi?", "text", "Contoh: sudah, reguler/ekspres/satuan sesuai Bab 3", { required: true }),
        f("petugas_akses_aplikasi", "Siapa saja yang punya akses aplikasi", "text", "Nama petugas + perannya"),
      ],
    },
    {
      checklistIndex: 3,
      hint: "Uji sampai nota terbit dan status bisa dilacak.",
      fields: [
        f("hasil_uji_terima", "Hasil uji alur penerimaan cucian contoh", "textarea", "Yang macet apa, diperbaiki bagaimana…", { required: true }),
        f("waktu_terima_order", "Waktu rata-rata menerima satu order", "number", "5", { unit: "menit/order" }),
      ],
    },
  ],
  5: [
    {
      checklistIndex: 0,
      hint: "Standar sortir tertulis, bukan kebiasaan petugas.",
      fields: [
        f("standar_sortir", "Standar sortir warna, bahan & tingkat kotor", "textarea", "Putih / terang / gelap-luntur; halus kantong khusus; sangat kotor pisah…", { required: true }),
        f("aturan_kantong_jaring", "Aturan kantong jaring pakaian kecil", "text", "Contoh: kaus kaki & pakaian dalam per pelanggan sejak terima"),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Dosis dari uji hasil + biaya Bab 4. Takaran yang sama setiap muatan.",
      fields: [
        f("dosis_deterjen", "Dosis deterjen per muatan", "text", "Contoh: … ml per muatan 7 kg, diukur gelas takar", { required: true }),
        f("dosis_pelembut_parfum", "Dosis pelembut & parfum per muatan/kg", "text", "Tulis takaran dan kapan diberikan", { required: true }),
      ],
    },
    {
      checklistIndex: 2,
      hint: "Antrean dari janji selesai, bukan siapa paling keras meminta.",
      fields: [
        f("sistem_antrean_mesin", "Sistem antrean mesin & papan janji selesai", "textarea", "Nama, layanan, janji selesai, tahap sekarang…", { required: true }),
        f("jam_batas_ekspres", "Jam terima terakhir untuk ekspres besok", "text", "Contoh: diterima maks jam …"),
      ],
    },
    {
      checklistIndex: 3,
      hint: "Yang gagal cek kembali ke tahap yang benar.",
      fields: [
        f("cek_kualitas_packing", "Daftar cek kualitas sebelum packing", "textarea", "Bersih, kering, tidak apek, jumlah potong cocok, tidak ada pakaian lain terselip", { required: true }),
        f("aturan_cuci_ulang", "Aturan proses ulang pakaian masih bernoda", "text", "Contoh: ulang sekali + dicatat, tidak langsung disetrika"),
      ],
    },
  ],
  6: [
    {
      checklistIndex: 0,
      hint: "Label dibaca dari luar tanpa membuka plastik.",
      fields: [
        f("format_label_packing", "Format label packing", "text", "Nama, tanggal masuk, tanggal selesai, berat/jumlah, status bayar", { required: true }),
        f("standar_lipat_packing", "Standar lipat & packing per jenis pakaian", "textarea", "Kemeja digantung/dilipat …, satuan bernilai kemas terpisah…"),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Satu sistem rak untuk semua petugas.",
      fields: [
        f("sistem_rak", "Sistem rak siap ambil yang dipilih", "text", "Contoh: per tanggal selesai, pisah siap ambil / belum selesai / bermasalah", { required: true }),
        f("jadwal_hitung_rak", "Jadwal hitung pakaian siap ambil vs catatan", "text", "Contoh: tiap Sabtu tutup, dicocokkan aplikasi"),
      ],
    },
    {
      checklistIndex: 2,
      hint: "Tenang, tercatat, ada tindak lanjut hari itu juga.",
      fields: [
        f("langkah_serah_terima", "Langkah serah terima & cek pengambil", "textarea", "Cocokkan nota/label, sebut jumlah kantong & total, catat pengambil…", { required: true }),
        f("tindak_lanjut_komplain", "Tindak lanjut komplain di tempat", "textarea", "Cuci ulang / telusuri / ganti rugi sesuai aturan Bab 3…"),
      ],
    },
    {
      checklistIndex: 3,
      hint: "Batas simpan disampaikan sejak nota pertama.",
      fields: [
        f("batas_simpan_selesai", "Batas simpan pakaian selesai", "number", "14", { unit: "hari", required: true }),
        f("pengingat_wa_selesai", "Kalimat pengingat WhatsApp pakaian belum diambil", "textarea", "Tulis kalimat sopan versimu"),
      ],
    },
  ],
  7: [
    {
      checklistIndex: 0,
      hint: "Rute per area dan jam tetap; meja terima tidak kosong di jam ramai.",
      fields: [
        f("jadwal_rute_antar", "Jadwal & rute antar-jemput per area", "textarea", "Contoh:\nArea kos — jemput 07.00 & 17.00\nArea perumahan — jemput 16.00", { required: true }),
        f("petugas_tetap_toko", "Siapa tetap di toko saat antar-jemput", "text", "Nama/peran per jam rute"),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Format tetap mengurangi tanya-jawab dan salah alamat.",
      fields: [
        f("format_order_wa", "Format order WhatsApp final", "textarea", "Nama / alamat+patokan / perkiraan kilo / reguler-ekspres / permintaan khusus", { required: true }),
        f("jam_balas_wa", "Jam operasional balas WhatsApp", "text", "Contoh: 07.00–21.00, di luar itu dibalas pagi berikutnya"),
      ],
    },
    {
      checklistIndex: 2,
      hint: "Diskon member dihitung dari sisa per kilo Bab 4.",
      fields: [
        f("paket_langganan", "Paket langganan: kuota, harga, masa berlaku", "textarea", "Contoh: kuota … kg, Rp…/kg, berlaku … hari, hanya reguler", { required: true }),
        f("hasil_tawaran_langganan", "Hasil tawaran ke 10 pelanggan pertama", "textarea", "Siapa ambil, siapa menolak dan alasannya…"),
      ],
    },
    {
      checklistIndex: 3,
      hint: "Pelanggan rutin dicatat preferensinya, bukan dihafal petugas.",
      fields: [
        f("daftar_pelanggan_rutin", "Pelanggan rutin + jadwal order ulangnya", "textarea", "Nama — biasanya order hari apa, berapa kilo, antar/ambil sendiri", { required: true }),
        f("preferensi_pelanggan", "Preferensi khusus pelanggan rutin", "textarea", "Parfum, lipat/gantung, alergi, patokan alamat…"),
      ],
    },
  ],
  8: [
    {
      checklistIndex: 0,
      hint: "Peran tertulis di dokumen Uraian Tugas bab ini.",
      fields: [
        f("peta_tugas_posisi", "Tugas per posisi di tokomu", "textarea", "Pemilik/kasir …, penerimaan …, cuci-kering …, setrika-packing …, antar-jemput …", { required: true }),
        f("target_kilo_shift", "Target kilo per shift", "number", "35", { unit: "kg/shift", required: true }),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Standar kerja mengikuti SOP alur pakaian Bab 5–8.",
      fields: [
        f("standar_kerja_posisi", "Standar kerja tiap posisi", "textarea", "Penerimaan …, produksi …, antar-jemput …", { required: true }),
        f("jadwal_shift_libur", "Jadwal shift & libur bergilir", "textarea", "Shift pagi …–…, sore …–…, libur ditulis sebulan di depan"),
      ],
    },
    {
      checklistIndex: 2,
      hint: "Pemilik mengecek rekap setiap hari.",
      fields: [
        f("format_rekap_harian", "Format rekap kas & nota harian", "textarea", "Kilo masuk/selesai, omzet tunai & non-tunai, piutang baru, selisih kas–nota", { required: true }),
      ],
    },
    {
      checklistIndex: 3,
      hint: "Upah nyambung HPP: contoh alokasi tenaga Rp1.500/kg di Bab 4. Pilih satu cara catat gaji.",
      fields: [
        f("dasar_upah_laundry", "Dasar upah per posisi + tanggal bayar", "textarea", "Bulanan/harian/per kilo selesai lolos cek …, dibayar tanggal …", { required: true }),
        f("cara_catat_gaji", "Gaji dicatat per kilo atau tetap bulanan?", "text", "Pilih satu; jangan dihitung di dua tempat", { required: true }),
        f("rencana_pelatihan_karyawan", "Rencana pelatihan karyawan baru dari SOP", "textarea", "Urutan SOP yang dilatih + siapa mendampingi + kapan dinilai"),
      ],
    },
  ],
  9: [
    {
      checklistIndex: 0,
      hint: "Jadwal tertulis di Checklist Perawatan Mesin & Utilitas.",
      fields: [
        f("jadwal_perawatan_mesin", "Jadwal perawatan harian/mingguan/bulanan", "textarea", "Harian filter …, mingguan selang …, bulanan servis …", { required: true }),
        f("teknisi_langganan", "Teknisi langganan + suku cadang kritis", "text", "Nama, nomor WA, suku cadang yang distok"),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Yang dipantau biaya per kilo, bukan tagihan total saja.",
      fields: [
        f("utilitas_per_kilo", "Biaya gas + listrik + air per kilo bulan ini", "number", "1300", { unit: "Rp/kg", required: true }),
        f("catatan_meteran_kilo", "Cara mencatat meteran/token & kilo harian", "textarea", "Dicatat kapan, oleh siapa, dibandingkan bulan lalu bagaimana…"),
      ],
    },
    {
      checklistIndex: 2,
      hint: "Cadangan tidak dipakai belanja bahan.",
      fields: [
        f("cadangan_perbaikan_bulan", "Sisihan cadangan perbaikan per bulan", "number", "800000", { unit: "Rp/bulan", required: true }),
        f("rencana_mesin_berhenti", "Rencana bila mesin utama berhenti", "textarea", "Mitra titipan …, pelanggan yang dihubungi duluan …, layanan yang ditutup sementara …"),
      ],
    },
    {
      checklistIndex: 3,
      hint: "Pesan ulang saat stok minimum, bukan saat jerigen kosong.",
      fields: [
        f("stok_minimum_bahan", "Stok minimum deterjen, parfum, plastik, label", "textarea", "Contoh: deterjen min 1 jerigen 5 L, plastik min … pak", { required: true }),
        f("pemasok_bahan_cadangan", "Pemasok bahan utama & cadangan + harga terakhir", "textarea", "Nama pemasok — bahan — harga + ongkir — tanggal cek", { required: true }),
      ],
    },
  ],
  10: [
    {
      checklistIndex: 0,
      hint: "Contoh ramp-up: 40 → 55 → 65 kg/hari. Sesuaikan kapasitas jujurmu.",
      fields: [
        f("target_30_laundry", "Target 30 hari: kilo/hari + mutu layanan", "text", "Contoh: 40 kg/hari, tepat waktu, tanpa pakaian hilang", { required: true }),
        f("target_60_laundry", "Target 60 hari: kilo/hari + mutu layanan", "text", "Contoh: 55 kg/hari", { required: true }),
        f("target_90_laundry", "Target 90 hari: kilo/hari + mutu layanan", "text", "Contoh: 65 kg/hari", { required: true }),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Lima angka yang benar-benar dibaca tiap minggu.",
      fields: [
        f("kpi_mingguan_laundry", "KPI minggu ini: kilo, tepat waktu, komplain, biaya/kg, selisih kas", "textarea", "Kilo/hari …, tepat waktu …%, komplain …, biaya/kg Rp…, selisih Rp…", { required: true }),
      ],
    },
    {
      checklistIndex: 2,
      hint: "Ekspansi dari data, lalu HPP/BEP dihitung ulang.",
      fields: [
        f("patokan_ekspansi_laundry", "Patokan tambah mesin/karyawan/jam buka", "textarea", "Contoh: tambah karyawan bila >65 kg/hari konsisten 4 minggu & tepat waktu turun", { required: true }),
        f("leher_botol_laundry", "Tahap paling lambat saat ini + buktinya", "text", "Sortir/cuci/kering/setrika/packing — dari catatan waktu siklus"),
      ],
    },
    {
      checklistIndex: 3,
      hint: "Keputusan dari data tiga bulan, bukan perasaan minggu terakhir.",
      fields: [
        f("tanggal_evaluasi_laundry", "Tanggal evaluasi 90 hari", "text", "Tanggal sejak hari pertama buka", { required: true }),
        f("keputusan_90_hari", "Keputusan lanjut/perbaiki/berhenti + alasannya", "textarea", "Berdasarkan kilo vs BEP dua label, komplain, dan cadangan tersisa…", { required: true }),
      ],
    },
  ],
};
