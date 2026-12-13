/* DRAF worksheet Toko Kelontong Modern — siap builder, BELUM terpasang.
   Pola snack-box-worksheet.ts: kunci Record = indeks bab (0=Bab 1),
   satu WsGroup per item checklist, checklistIndex 0-based sesuai
   kelontong-content.draft.ts. Counts checklist [5,5,5,4,5,5,4,4,4]
   = 41 grup, 77 field.
   Angka placeholder adalah CONTOH preset kalkulator (modal Rp20 jt,
   transaksi Rp20.000, sisa Rp2.500, biaya tetap Rp2 jt/bulan) dan
   wajib diganti angka usaha sendiri; placeholder tidak disimpan.
   Integrasi builder: allowlist field per bab + required per item di
   Edge Function ide-bisnis-learning untuk slug toko-kelontong
   (pola SNACK_FIELDS_BY_CHAPTER + SNACK_REQUIRED_FIELDS),
   CHECKLIST_COUNTS server disinkronkan ke counts di atas, gerbang
   checklist client/server digeneralisasi dari khusus Snack Box.
   Key regex ^[a-z0-9_]{1,60}$; grup terbesar 3 field, aman dari
   batas 80 entri per panggilan simpan. */

import type { WsField, WsFieldType, WsGroup } from "./snack-box-worksheet";

const f = (
  key: string,
  label: string,
  type: WsFieldType,
  placeholder: string,
  extra?: Partial<WsField>,
): WsField => ({ key, label, type, placeholder, ...extra });

/** Kunci = indeks bab (0 = Bab 1 Pasar Sekitar & Kebutuhan Harian). */
export const KELONTONG_WORKSHEET: Record<number, WsGroup[]> = {
  // Bab 1 — Pasar Sekitar & Kebutuhan Harian
  0: [
    {
      checklistIndex: 0,
      hint: "Perkiraanmu sendiri untuk menakar ukuran toko, bukan janji jumlah pembeli.",
      fields: [
        f("peta_warga_sekitar", "Rumah, kos, dan usaha kecil di sekitar lokasi", "textarea", "Contoh:\n±150 rumah, 2 kos putri, 3 warung makan, 1 laundry", { required: true }),
        f("jalur_lewat", "Jalur lewat dekat lokasi (sekolah, masjid, pasar, halte)", "textarea", "Contoh: Jalan ke SD dan masjid, ramai pagi dan magrib"),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Catat jarak, jam buka, dan keluhan warga — bukan hanya nama pesaingnya.",
      fields: [
        f("daftar_pesaing", "Pesaing warung dan minimarket + jam buka", "textarea", "Contoh:\nWarung Bu Sari 100 m, buka 06.00–21.00\nMinimarket 700 m, buka 07.00–22.00", { required: true }),
        f("harga_pesaing_andalan", "Harga 10 barang andalan di pesaing terdekat", "textarea", "Tulis harga yang kamu lihat sendiri: beras, minyak, gula, telur, mie, gas, galon", { required: true }),
      ],
    },
    {
      checklistIndex: 2,
      hint: "Jawaban warga lebih berguna daripada menebak isi rak.",
      fields: [
        f("barang_dicari_mendadak", "20 barang yang paling sering dicari warga mendadak", "textarea", "Contoh: gas 3 kg, telur, minyak, mie, kopi sachet, sabun, galon", { required: true }),
        f("keluhan_warga", "Keluhan warga soal toko yang sudah ada", "textarea", "Contoh: Sering kehabisan gas malam hari; tidak bisa antar"),
      ],
    },
    {
      checklistIndex: 3,
      hint: "Jam buka dan jadwal kulakan mengikuti jam belanja ini.",
      fields: [
        f("jam_ramai_belanja", "Jam ramai belanja pagi, sore, malam", "textarea", "Contoh:\nPagi 06.00–08.00 bahan sarapan\nMalam 19.00–21.00 gas, mie, jajanan", { required: true }),
        f("jam_buka_rencana", "Rencana jam buka tokomu", "text", "Contoh: 06.00–21.30 setiap hari"),
      ],
    },
    {
      checklistIndex: 4,
      hint: "Celah layanan adalah alasan warga memilih tokomu selain harga.",
      fields: [
        f("celah_layanan", "Celah layanan yang kamu ambil", "textarea", "Contoh: Antar gas/galon malam hari radius lingkungan; order WA", { required: true }),
      ],
    },
  ],
  // Bab 2 — Susunan Barang & Rak
  1: [
    {
      checklistIndex: 0,
      hint: "Mulai dari kategori dan barang andalan hasil survei Bab 1, bukan daftar barang panjang.",
      fields: [
        f("kategori_awal", "Kategori awal tokomu", "textarea", "Contoh: Sembako pokok, dapur cepat, minuman, jajanan, rumah tangga, gas/galon", { required: true }),
        f("barang_andalan_kategori", "Barang andalan tiap kategori", "textarea", "Contoh:\nSembako: beras, minyak, gula, telur\nMinuman: air mineral, teh kemasan, minuman dingin", { required: true }),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Barang harian mudah dijangkau, barang berat di bawah/dekat pintu.",
      fields: [
        f("layout_rak", "Layout rak dan etalase tokomu", "textarea", "Contoh: Sembako dekat pintu, jajanan dekat kasir, kulkas minuman di samping kasir", { required: true }),
        f("ruang_barang_masuk", "Ruang barang masuk dan gudang kecil", "text", "Contoh: Area belakang rak untuk karton masuk, tidak menutup jalan"),
      ],
    },
    {
      checklistIndex: 2,
      hint: "Barang pancingan menarik orang masuk; barang penyumbang sisa yang ikut terbeli.",
      fields: [
        f("barang_pancingan", "Barang pancingan tokomu", "textarea", "Contoh: Beras, minyak, gula, telur, gas, galon", { required: true }),
        f("barang_penyumbang_sisa", "Barang penyumbang sisa tokomu", "textarea", "Contoh: Minuman dingin, jajanan, bumbu sachet, sabun", { required: true }),
      ],
    },
    {
      checklistIndex: 3,
      hint: "Harga label, harga kasir, dan harga yang disebut petugas harus sama.",
      fields: [
        f("label_harga_terpasang", "Barang andalan yang label harganya sudah terpasang", "textarea", "Tulis daftarnya, atau tulis: semua barang andalan sudah berlabel", { required: true }),
      ],
    },
    {
      checklistIndex: 4,
      hint: "Permintaan tercatat adalah calon kategori berikutnya.",
      fields: [
        f("barang_ditanyakan", "Barang ditanyakan pembeli tapi belum dijual", "textarea", "Contoh: Susu UHT kecil ditanyakan 3 kali minggu ini"),
      ],
    },
  ],
  // Bab 3 — Modal Stok & Harga Jual
  2: [
    {
      checklistIndex: 0,
      hint: "Contoh preset modal Rp20 juta: stok awal Rp12 juta, rak Rp2,5 juta, kulkas Rp2 juta, timbangan/kasir Rp1 juta, deposit gas/galon Rp500 ribu, papan/perizinan Rp500 ribu, cadangan kas Rp1,5 juta. Ganti dengan harga daerahmu.",
      fields: [
        f("modal_total", "Modal total yang kamu siapkan", "number", "Contoh preset: 20000000", { unit: "Rp", required: true }),
        f("modal_stok_awal", "Modal stok awal barang andalan", "number", "Contoh: 12000000", { unit: "Rp", required: true }),
        f("cadangan_kas", "Cadangan kas untuk kulakan kedua", "number", "Contoh: 1500000", { unit: "Rp", required: true }),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Margin = sisa kotor ÷ harga jual. Contoh campuran materi rata-rata tertimbangnya 12,5%; hitung dari harga kulakanmu sendiri.",
      fields: [
        f("margin_sembako", "Margin target sembako pokok", "number", "Contoh materi: 7", { unit: "%", required: true }),
        f("margin_minuman_jajanan", "Margin target minuman dan jajanan", "number", "Contoh materi: minuman 20, jajanan 22 — tulis angkamu", { unit: "%", required: true }),
        f("margin_campuran_toko", "Margin rata-rata tertimbang tokomu", "number", "Contoh preset: 12.5", { unit: "%", required: true }),
      ],
    },
    {
      checklistIndex: 2,
      hint: "Biaya tetap contoh preset Rp2 juta/bulan: sewa, listrik, upah penjaga, transport kulakan, pulsa/data.",
      fields: [
        f("biaya_tetap_bulan", "Biaya tetap per bulan tokomu", "number", "Contoh preset: 2000000", { unit: "Rp/bln", required: true }),
        f("nilai_transaksi_rata", "Nilai transaksi rata-rata", "number", "Contoh preset: 20000", { unit: "Rp/transaksi", required: true }),
      ],
    },
    {
      checklistIndex: 3,
      hint: "Dua label jangan dicampur. Contoh preset: titik impas biaya tetap saja ±27 transaksi = ±Rp540 ribu omzet/hari; + penghasilan pemilik Rp3 juta = ±67 transaksi = ±Rp1,34 juta omzet/hari (30 hari jualan).",
      fields: [
        f("bep_biaya_tetap", "Titik impas biaya tetap saja", "number", "Contoh preset: 540000", { unit: "Rp omzet/hari", required: true }),
        f("bep_penghasilan_pemilik", "Titik impas + penghasilan pemilik yang kamu targetkan", "number", "Contoh preset: 1340000", { unit: "Rp omzet/hari", required: true }),
      ],
    },
    {
      checklistIndex: 4,
      hint: "Tanpa pemisahan ini kamu tidak tahu toko untung atau modalnya yang terpakai.",
      fields: [
        f("cara_pisah_uang", "Cara memisahkan uang toko dan uang pribadi", "textarea", "Contoh: Laci dan rekening/e-wallet khusus toko; pengambilan pemilik dicatat", { required: true }),
      ],
    },
  ],
  // Bab 4 — Supplier, Tempo & Kulakan
  3: [
    {
      checklistIndex: 0,
      hint: "Bandingkan barang yang sama persis, termasuk ongkos ambil/antar dan minimal belanja.",
      fields: [
        f("perbandingan_supplier", "Perbandingan harga barang andalan di 2–3 supplier", "textarea", "Contoh:\nMinyak 1L — Grosir A Rp…, Distributor B Rp…\nTelur per krat — Agen C Rp…", { required: true }),
        f("supplier_per_kategori", "Supplier utama per kategori", "textarea", "Contoh: Sembako di Grosir A, minuman di Distributor B, gas di pangkalan resmi", { required: true }),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Jadwal tetap lebih mudah dijaga; jumlahnya dari sisa stok dan penjualan minggu lalu.",
      fields: [
        f("jadwal_kulakan", "Jadwal kulakan per supplier utama", "textarea", "Contoh: Grosir A Senin & Kamis; distributor minuman Rabu", { required: true }),
        f("daftar_belanja_tetap", "Daftar belanja tetap per supplier", "textarea", "Tulis barang andalan yang selalu dicek tiap kulakan"),
      ],
    },
    {
      checklistIndex: 2,
      hint: "Batas utang supplier adalah keputusanmu berdasarkan kas toko, bukan tawaran supplier.",
      fields: [
        f("syarat_tempo_supplier", "Syarat tempo tiap supplier", "textarea", "Contoh: Distributor B tempo 14 hari, jatuh tempo ditulis per nota", { required: true }),
        f("batas_utang_supplier", "Batas utang supplier yang aman untuk tokomu", "number", "Tulis batas totalmu", { unit: "Rp", required: true }),
      ],
    },
    {
      checklistIndex: 3,
      hint: "Supplier yang tidak menerima retur kedaluwarsa berarti risiko barang lambat di kamu.",
      fields: [
        f("aturan_retur_supplier", "Aturan retur rusak/kedaluwarsa tiap supplier", "textarea", "Contoh: Grosir A tukar barang rusak 7 hari dengan nota; kedaluwarsa tidak diretur", { required: true }),
        f("simpan_nota", "Cara menyimpan nota kulakan", "text", "Contoh: Map per supplier + foto nota di HP"),
      ],
    },
  ],
  // Bab 5 — Penerimaan & Stok Minimum
  4: [
    {
      checklistIndex: 0,
      hint: "Cocokkan nota dengan barang fisik sebelum tanda tangan terima.",
      fields: [
        f("langkah_cek_barang_masuk", "Langkah cek barang masuk di tokomu", "textarea", "Contoh: Cocokkan nota, periksa kemasan & kedaluwarsa, timbang curah, catat harga beli terbaru", { required: true }),
        f("petugas_terima_barang", "Siapa yang boleh menerima dan menandatangani barang masuk", "text", "Contoh: Pemilik atau penjaga shift pagi"),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Stok lama di depan, stok baru di belakang. Cek kedaluwarsa mingguan per kelompok rak.",
      fields: [
        f("jadwal_cek_kedaluwarsa", "Jadwal cek kedaluwarsa per kelompok rak", "textarea", "Contoh: Senin sembako, Rabu minuman/jajanan, roti & susu tiap pagi", { required: true }),
        f("tanda_kedaluwarsa_dekat", "Tanda barang mendekati kedaluwarsa", "text", "Contoh: Stiker kuning dan dipindah ke area depan"),
      ],
    },
    {
      checklistIndex: 2,
      hint: "Stok minimum contoh: penjualan per hari × hari sampai kulakan berikutnya + cadangan 1 hari. Hanya 20–30 barang terlaris dulu.",
      fields: [
        f("stok_minimum_andalan", "Stok minimum barang andalan", "textarea", "Contoh:\nTelur 5 krat, minyak 2 karton, mie 3 karton, gas 10 tabung", { required: true }),
      ],
    },
    {
      checklistIndex: 3,
      hint: "Barang lewat tanggal ditarik hari itu juga dan tidak dijual, walau terlihat masih baik.",
      fields: [
        f("tempat_barang_ditarik", "Tempat khusus barang kedaluwarsa yang ditarik", "text", "Contoh: Kardus bertanda di gudang, terpisah dari stok jual", { required: true }),
        f("catatan_waste", "Cara mencatat barang ditarik/waste", "textarea", "Contoh: Formulir retur supplier; yang tidak bisa diretur dicatat nilai kerugiannya"),
      ],
    },
    {
      checklistIndex: 4,
      hint: "Contoh awal materi: tidak terjual 30 hari (barang cepat) / 60 hari (barang lambat); batas evaluasi contoh nilai stok mati di atas 5% nilai total stok. Ini aturan internalmu, sesuaikan.",
      fields: [
        f("definisi_stok_mati", "Definisi stok mati untuk tokomu", "textarea", "Contoh: Barang cepat tidak terjual 30 hari; barang lambat 60 hari", { required: true }),
        f("batas_nilai_stok_mati", "Batas nilai stok mati sebelum evaluasi", "number", "Contoh awal: 5", { unit: "% nilai stok", required: true }),
      ],
    },
  ],
  // Bab 6 — Kasir, Piutang & Kebocoran
  5: [
    {
      checklistIndex: 0,
      hint: "Harga aplikasi Retail, label rak, dan yang disebut petugas harus sama.",
      fields: [
        f("status_aplikasi_retail", "Status aplikasi Retail dan stok/harga awal", "textarea", "Contoh: Retail aktif, 60 barang andalan terisi stok dan harga", { required: true }),
        f("cara_bayar_diterima", "Cara bayar yang diterima", "text", "Contoh: Tunai dan QRIS di kasir"),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Contoh awal panduan warung: pelanggan baru Rp100–200 ribu, tidak ambil baru sebelum lunas, jatuh tempo ditulis. Sesuaikan dengan modalmu.",
      fields: [
        f("batas_piutang_per_pelanggan", "Batas piutang per pelanggan", "number", "Contoh awal: 200000", { unit: "Rp/orang", required: true }),
        f("aturan_jatuh_tempo_piutang", "Aturan jatuh tempo dan pengingat piutang", "textarea", "Contoh: Jatuh tempo tanggal gajian pelanggan; diingatkan WA sopan sebelumnya", { required: true }),
        f("cara_catat_piutang", "Cara mencatat piutang per pelanggan", "textarea", "Contoh: Buku piutang satu kartu per orang + dicatat di Retail", { required: true }),
      ],
    },
    {
      checklistIndex: 2,
      hint: "Opname per kelompok rak pada jam sepi; selisih dicari penyebabnya.",
      fields: [
        f("jadwal_opname", "Jadwal stok opname barang andalan", "textarea", "Contoh: Minggu malam, bergilir per kelompok rak", { required: true }),
      ],
    },
    {
      checklistIndex: 3,
      hint: "Selisih dicatat apa adanya, bukan ditutup dari uang pribadi diam-diam.",
      fields: [
        f("petugas_rekap_kas", "Siapa merekap kas tiap tutup", "text", "Contoh: Penjaga shift malam, dicek pemilik", { required: true }),
        f("batas_selisih_lapor", "Batas selisih kas yang wajib lapor hari itu juga", "number", "Tulis angkamu", { unit: "Rp", required: true }),
      ],
    },
    {
      checklistIndex: 4,
      hint: "Contoh keputusan internal materi: total piutang berjalan maksimal 10% modal stok. Lewat batas itu piutang baru berhenti.",
      fields: [
        f("batas_total_piutang", "Batas total piutang berjalan", "number", "Contoh: 10% modal stok Rp12 juta = 1200000", { unit: "Rp", required: true }),
        f("piutang_berjalan_saat_ini", "Total piutang berjalan saat ini", "number", "Isi dari buku piutangmu", { unit: "Rp" }),
      ],
    },
  ],
  // Bab 7 — Layanan Antar & Pelanggan Tetangga
  6: [
    {
      checklistIndex: 0,
      hint: "Di bawah minimal belanja, pembeli ambil sendiri atau membayar ongkos antar yang disebutkan di depan.",
      fields: [
        f("radius_antar", "Radius layanan antar", "text", "Contoh: Lingkungan RT 01–04, maksimal ±1 km", { required: true }),
        f("minimal_belanja_antar", "Minimal belanja antar gratis", "number", "Tulis angkamu", { unit: "Rp", required: true }),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Format rapi mencegah salah barang dan total tidak jelas.",
      fields: [
        f("format_order_wa", "Format order WhatsApp tokomu", "textarea", "Contoh: Nama, alamat/patokan, daftar barang, cara bayar; toko membalas total dan jam tiba", { required: true }),
        f("nomor_wa_toko", "Nomor WA toko untuk order", "text", "Tulis nomor yang dipakai pelanggan"),
      ],
    },
    {
      checklistIndex: 2,
      hint: "Jam buka dari jam belanja warga Bab 1, bukan meniru minimarket.",
      fields: [
        f("jam_buka_final", "Jam buka final dan hari libur", "text", "Contoh: 06.00–21.30 setiap hari", { required: true }),
        f("aturan_gas_galon", "Aturan gas dan galon di tokomu", "textarea", "Contoh: Harga mengikuti aturan daerah; galon kosong pinjaman dicatat per pelanggan"),
      ],
    },
    {
      checklistIndex: 3,
      hint: "Biaya antar sebenarnya: bensin, waktu, dan risiko kasir kosong.",
      fields: [
        f("biaya_dan_petugas_antar", "Biaya antar sebenarnya dan petugas antar", "textarea", "Contoh: Helper antar jam 10.00 dan 16.00; kasir tidak ditinggal saat jam ramai", { required: true }),
      ],
    },
  ],
  // Bab 8 — Laporan Perputaran, KPI & SDM
  7: [
    {
      checklistIndex: 0,
      hint: "Yang terlaris dijaga stok minimumnya; yang lambat masuk evaluasi stok mati.",
      fields: [
        f("barang_terlaris_minggu_ini", "20 barang terlaris minggu ini", "textarea", "Tulis dari laporan aplikasi Retail", { required: true }),
        f("stok_paling_lambat", "20 stok paling lambat minggu ini", "textarea", "Tulis dari laporan aplikasi Retail", { required: true }),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Bandingkan margin kategori nyata dengan contoh campuran Bab 3 dan piutang dengan batas Bab 6.",
      fields: [
        f("margin_kategori_nyata", "Margin per kategori dari penjualan nyata", "textarea", "Contoh:\nSembako …%, minuman …%, jajanan …%", { required: true }),
        f("piutang_lewat_tempo", "Piutang lewat jatuh tempo minggu ini", "textarea", "Tulis nama dan nilainya, atau tulis: tidak ada"),
      ],
    },
    {
      checklistIndex: 2,
      hint: "Urutan tindakan: pindah posisi → bundel → promo selama layak → berhenti kulakan.",
      fields: [
        f("daftar_stok_mati", "Stok mati yang ditandai minggu ini", "textarea", "Tulis barang, jumlah, dan nilai harga belinya", { required: true }),
        f("tindakan_stok_mati", "Tindakan untuk stok mati itu", "textarea", "Contoh: Bundel dengan mie; berhenti kulakan varian X"),
      ],
    },
    {
      checklistIndex: 3,
      hint: "Upah di sini harus sama dengan biaya tetap di hitungan titik impas Bab 3.",
      fields: [
        f("pembagian_peran_toko", "Pembagian peran pemilik, penjaga, helper", "textarea", "Contoh: Pemilik kulakan dan harga; penjaga kasir dan rak; helper antar", { required: true }),
        f("jadwal_shift_upah", "Jadwal shift dan upah penjaga", "textarea", "Contoh: Dua shift, upah Rp…/bulan, bonus ketepatan kas-stok", { required: true }),
      ],
    },
  ],
  // Bab 9 — Target 90 Hari & Putaran Modal
  8: [
    {
      checklistIndex: 0,
      hint: "Contoh materi: 30 hari ±Rp800 ribu, 60 hari ±Rp1 juta, 90 hari ±Rp1,2 juta omzet/hari. Ganti dengan targetmu.",
      fields: [
        f("target_omzet_30_60_90", "Target omzet harian 30/60/90 hari", "textarea", "Contoh:\n30 hari Rp800 ribu\n60 hari Rp1 juta\n90 hari Rp1,2 juta", { required: true }),
        f("target_transaksi_harian", "Target transaksi per hari di hari ke-90", "number", "Contoh preset: 60", { unit: "transaksi/hari" }),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Kategori baru dari permintaan tercatat, bukan tawaran supplier.",
      fields: [
        f("syarat_tambah_kategori", "Syarat data sebelum menambah kategori", "textarea", "Contoh: Ditanyakan pembeli berulang, margin terhitung, stok mati di bawah batas", { required: true }),
        f("kategori_calon_berikutnya", "Calon kategori berikutnya dari permintaan pembeli", "textarea", "Tulis dari catatan Bab 2"),
      ],
    },
    {
      checklistIndex: 2,
      hint: "Batas ini sama dengan yang kamu tetapkan di Bab 5; pakai konsisten.",
      fields: [
        f("evaluasi_batas_stok_mati", "Nilai stok mati saat evaluasi 90 hari", "number", "Isi dari opname: jumlah × harga beli", { unit: "Rp", required: true }),
      ],
    },
    {
      checklistIndex: 3,
      hint: "Keputusan dari data: lanjut menambah, perbaiki dulu, atau berhenti menambah dan evaluasi lokasi/model.",
      fields: [
        f("keputusan_evaluasi_90_hari", "Keputusan evaluasi 90 hari", "textarea", "Contoh: Lanjut; perbaiki stok andalan yang sering kosong dulu", { required: true }),
        f("target_90_hari_berikutnya", "Target 90 hari berikutnya", "textarea", "Tulis dari data penjualan dan worksheetmu"),
      ],
    },
  ],
};
