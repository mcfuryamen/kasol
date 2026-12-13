/* Worksheet interaktif Dimsum Frozen — paket perdalan siap builder
   (2026-12-12). Belum terpasang ke app; tidak ada publikasi/push/deploy.
   Pola mengikuti snack-box-worksheet.ts (WsField/WsGroup): kunci Record
   = indeks bab (0 = Bab 1), satu grup per item checklist.
   Isi: 41 grup = 41 checklist (counts [5,4,5,4,5,4,5,5,4]), 77 field.
   Item checklist existing tetap di urutan lama; 12 item baru di akhir
   bab masing-masing supaya kunci progress lama tidak bergeser.
   Angka placeholder adalah CONTOH isian yang konsisten dengan preset
   katalog/kalkulator (porsi isi 5 HPP Rp12.500 harga Rp22.000; pack
   isi 10 HPP contoh Rp23.500, ecer Rp42.000, reseller Rp36.000),
   bukan patokan harga dan tidak pernah tersimpan sebagai data pengguna.

   Integrasi builder (di luar file ini):
   - Generalisasi registri worksheet per slug; jangan cabang if-slug baru
     untuk gerbang checklist/wizard/mentor. Snack Box tidak berubah.
   - api.saveWorksheet + Edge Function ide-bisnis-learning: whitelist
     field Dimsum per bab + field required per item harus sinkron persis
     dengan file ini; hapus worksheet_not_available khusus Dimsum;
     checklistCounts Dimsum -> [5,4,5,4,5,4,5,5,4] bersamaan rilis.
   - Key regex ^[a-z0-9_]{1,60}$, nilai maks 2.000 karakter, simpan per
     item checklist (grup terbesar 5 field, jauh di bawah batas 80).
   - Rekomendasi final memakai buildDimsumRecommendation di bawah;
     pembagian nol / margin <= 0 ditampilkan sebagai "belum bisa
     dihitung, isi Bab X" atau peringatan jalur rugi, bukan angka 0. */

import type { WsField, WsFieldType, WsGroup } from "./snack-box-worksheet";

const f = (
  key: string,
  label: string,
  type: WsFieldType,
  placeholder: string,
  extra?: Partial<WsField>,
): WsField => ({ key, label, type, placeholder, ...extra });

/** Kunci = indeks bab (0 = Bab 1 Pasar Dua Jalur). */
export const DIMSUM_WORKSHEET: Record<number, WsGroup[]> = {
  // Bab 1 — Pasar Dua Jalur (5 grup, 8 field)
  0: [
    {
      checklistIndex: 0,
      hint: "Pisahkan dua jalur: pesaing kukus dijual per porsi siap makan, pesaing frozen per pack. Tulis harga yang kamu lihat sendiri, jangan mengarang.",
      fields: [
        f("pesaing_dimsum", "Pesaing kukus & frozen terdekat (satu baris satu pesaing)", "textarea", "Contoh:\nDimsum Bu Ani — kukus 5 pcs Rp18.000\nToko Frozen Berkah — pack isi 10 Rp38.000", { required: true }),
        f("pesaing_harga_porsi", "Harga tengah pesaing kukus", "number", "Contoh: 18000", { unit: "Rp/porsi", required: true }),
        f("pesaing_harga_pack", "Harga tengah pesaing pack frozen", "number", "Contoh: 38000", { unit: "Rp/pack", required: true }),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Toko frozen, kantin, penjual online. Catat freezer mereka dan perkiraan kebutuhan pack-nya.",
      fields: [
        f("calon_reseller_dimsum", "Calon reseller di sekitarmu", "textarea", "Contoh:\nToko Frozen Berkah — punya freezer box\nKantin sekolah — jualan hari sekolah", { required: true }),
        f("calon_reseller_kebutuhan", "Perkiraan kebutuhan calon reseller", "text", "Contoh: kantin ±20 pack/minggu, toko frozen belum tahu"),
      ],
    },
    {
      checklistIndex: 2,
      hint: "Tester kukus membuktikan rasa. Yang bertanya harga pack adalah sinyal calon reseller — catat namanya.",
      fields: [
        f("hasil_tester_dimsum", "Hasil tester & siapa yang bertanya harga pack", "textarea", "Contoh: Bu Ani saus enak, isian kurang padat. Pemilik kantin tanya harga pack isi 10.", { required: true }),
      ],
    },
    {
      checklistIndex: 3,
      hint: "Dua daftar terpisah supaya tawaran kukus dan tawaran reseller tidak tercampur.",
      fields: [
        f("daftar_kukus_reseller", "Daftar pembeli kukus vs calon reseller + 5 target pertama tiap jalur", "textarea", "Kukus: kos, kantor, pengajian…\nReseller: toko frozen, kantin…", { required: true }),
      ],
    },
    {
      checklistIndex: 4,
      hint: "Satu tabel pembanding untuk menentukan harga Bab 2. Isi pcs-nya juga, harga tanpa isi tidak bisa dibandingkan.",
      fields: [
        f("tabel_harga_pesaing", "Tabel harga pesaing per porsi & per pack", "textarea", "Nama — kukus/frozen — isi pcs — harga — saus/keterangan", { required: true }),
      ],
    },
  ],
  // Bab 2 — Menu, Kemasan & Harga Dua Jalur (4 grup, 9 field)
  1: [
    {
      checklistIndex: 0,
      hint: "Menu ramping lebih gampang konsisten. Kunci 3 varian inti, saus pendamping, isi porsi, dan isi pack.",
      fields: [
        f("varian_inti_dimsum", "3 varian inti + saus pendamping", "textarea", "Contoh:\nSiomay ayam-udang (andalan) + saus sambal\nHakau\nLumpia kulit tahu", { required: true }),
        f("isi_porsi_pcs", "Isi 1 porsi kukus", "number", "Contoh preset: 5", { unit: "pcs/porsi", required: true }),
        f("isi_pack_pcs", "Isi 1 pack frozen", "number", "Contoh: 10", { unit: "pcs/pack", required: true }),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Harga reseller harus menyisakan untung untuk reseller dan untukmu. Bandingkan dengan harga pesaing Bab 1.",
      fields: [
        f("harga_porsi_kukus", "Harga eceran per porsi kukus", "number", "Contoh preset: 22000", { unit: "Rp/porsi", required: true }),
        f("harga_pack_ecer", "Harga eceran per pack frozen", "number", "Contoh: 42000", { unit: "Rp/pack", required: true }),
        f("harga_pack_reseller", "Harga reseller per pack frozen", "number", "Contoh: 36000", { unit: "Rp/pack", required: true }),
      ],
    },
    {
      checklistIndex: 2,
      hint: "Aturan tertulis sebelum order pertama, supaya ongkir dan tempo tidak jadi ribut belakangan.",
      fields: [
        f("min_order_reseller", "Minimal order harga reseller", "number", "Contoh: 10", { unit: "pack", required: true }),
        f("aturan_ongkir_reseller", "Aturan ongkir & bayar order pertama", "textarea", "Contoh: Gratis antar radius 3 km minimal 20 pack. Reseller baru bayar dulu, tempo menyusul bila rutin.", { required: true }),
      ],
    },
    {
      checklistIndex: 3,
      hint: "Reseller menjual lagi di harga ecer pack-mu. Selisihnya adalah ruang untung mereka.",
      fields: [
        f("margin_reseller_pack", "Ruang untung reseller per pack (harga ecer pack dikurangi harga reseller)", "number", "Contoh: 42000 - 36000 = 6000", { unit: "Rp/pack", required: true }),
      ],
    },
  ],
  // Bab 3 — Modal, Freezer & HPP (5 grup, 14 field)
  2: [
    {
      checklistIndex: 0,
      hint: "Kapasitas nyata dihitung dengan pack kemasanmu sendiri, bukan cuma liter brosur. Listrik freezer diukur dari token/meteran.",
      fields: [
        f("kapasitas_freezer_pack", "Kapasitas freezer dalam pack", "number", "Contoh: 80", { unit: "pack", required: true }),
        f("listrik_freezer_bulan", "Listrik freezer per bulan (hasil ukurmu)", "number", "Contoh: 100000", { unit: "Rp/bln", required: true }),
        f("modal_freezer_alat", "Modal freezer + alat inti", "number", "Contoh preset total modal 4000000; freezer baru 100L saja ±2,0–2,8 jt", { unit: "Rp", required: true }),
      ],
    },
    {
      checklistIndex: 1,
      hint: "HPP dihitung per batch lalu diturunkan ke pcs, porsi, dan pack. Biaya lain batch = gas/listrik produksi + transport bahan, di luar upah helper (Bab 8) supaya tidak dobel.",
      fields: [
        f("hpp_bahan_batch", "Biaya bahan 1 batch (ayam, udang, kulit, tapioka, bumbu)", "number", "Contoh: 180000 untuk 100 pcs bagus", { unit: "Rp/batch", required: true }),
        f("hasil_pcs_batch", "Hasil pcs bagus 1 batch", "number", "Contoh: 100", { unit: "pcs/batch", required: true }),
        f("hpp_lain_batch", "Biaya lain 1 batch di luar upah (gas, listrik produksi, transport)", "number", "Contoh: 10000", { unit: "Rp/batch", required: true }),
        f("hpp_kemasan_pack", "Kemasan per pack (vacuum + label + saus sachet)", "number", "Contoh: 2500", { unit: "Rp/pack", required: true }),
        f("hpp_saus_kemasan_porsi", "Saus + kemasan per porsi kukus", "number", "Contoh preset: 2000", { unit: "Rp/porsi", required: true }),
      ],
    },
    {
      checklistIndex: 2,
      hint: "Alat wajib dibeli dulu, yang menyusul dari keuntungan. Cadangan jangan dipangkas demi terlihat masuk modal contoh.",
      fields: [
        f("modal_wajib_dimsum", "Modal wajib di luar freezer/alat inti (stok awal bahan & kemasan)", "number", "Contoh: 800000", { unit: "Rp", required: true }),
        f("dana_cadangan_dimsum", "Dana cadangan operasional", "number", "Contoh: 500000", { unit: "Rp", required: true }),
      ],
    },
    {
      checklistIndex: 3,
      hint: "Dua label BEP: impas biaya tetap saja, dan impas + target penghasilan pemilik. Biaya tetap di sini di luar listrik freezer (sudah di grup pertama) supaya tidak dobel.",
      fields: [
        f("biaya_tetap_bulan_dimsum", "Biaya tetap per bulan di luar listrik freezer (air, transport, pulsa/data, perawatan)", "number", "Contoh: 600000 (dengan listrik ±100000 total tetap ±700000)", { unit: "Rp/bln", required: true }),
        f("target_penghasilan_dimsum", "Target penghasilan pemilik per bulan", "number", "Contoh: 3000000", { unit: "Rp/bln", required: true }),
        f("hari_operasional_bulan", "Hari jualan per bulan", "number", "Contoh: 24 (kalkulator memakai 30)", { unit: "hari/bln", required: true }),
      ],
    },
    {
      checklistIndex: 4,
      hint: "Jalur reseller memang lebih tipis dari kukus. Yang dicek: dua-duanya masih menyisakan untung sesudah HPP dan upah.",
      fields: [
        f("cek_margin_dua_jalur", "Hasil cek margin kukus vs reseller menurut hitunganmu", "textarea", "Contoh: kukus sisa Rp9.500/porsi (43%), reseller sisa Rp12.500/pack (35%)", { required: true }),
      ],
    },
  ],
  // Bab 4 — Bahan & Konsistensi Adonan (4 grup, 7 field)
  3: [
    {
      checklistIndex: 0,
      hint: "Bandingkan 2–3 supplier, sekalian catat cadangan tiap bahan kritis. Tulis tanggal cek harganya.",
      fields: [
        f("supplier_bahan_dimsum", "Supplier ayam, udang, kulit + cadangan tiap bahan", "textarea", "Contoh: Pasar pagi Pak Dedi — fillet Rp…/kg (cek 12 Des). Cadangan: pasar sore.", { required: true }),
        f("harga_ayam_udang", "Harga patokan ayam fillet & udang kupas", "text", "Contoh: fillet Rp…/kg, udang kupas Rp…/kg (perhatikan glazing)", { required: true }),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Resep dalam gram, bukan kira-kira. Hasil pcs resep harus cocok dengan hasil pcs batch Bab 3.",
      fields: [
        f("resep_batch_gram", "Resep standar 1 batch (bahan + gram)", "textarea", "Ayam fillet … g\nUdang … g\nTapioka … g\nBumbu … g", { required: true }),
      ],
    },
    {
      checklistIndex: 2,
      hint: "Uji kukus langsung dan sesudah dibekukan lalu dikukus lagi. Yang dijual adalah pengalaman kedua itu.",
      fields: [
        f("hasil_uji_batch_dimsum", "Hasil uji batch: rasa & tekstur", "textarea", "Contoh: kukus langsung kenyal; sesudah beku-cair kulit agak sobek", { required: true }),
        f("pcs_gagal_uji", "Pcs gagal pada uji batch", "number", "Contoh: 5", { unit: "pcs" }),
      ],
    },
    {
      checklistIndex: 3,
      hint: "Dua angka standar ini membuat batch kesepuluh sama dengan batch pertama dan HPP bisa dipercaya.",
      fields: [
        f("berat_isian_pcs", "Berat isian per pcs", "number", "Contoh: 20", { unit: "gram/pcs", required: true }),
        f("pcs_per_batch_standar", "Pcs hasil standar per batch", "number", "Contoh: 100", { unit: "pcs/batch", required: true }),
      ],
    },
  ],
  // Bab 5 — Produksi Batch & Pembekuan (5 grup, 8 field)
  4: [
    {
      checklistIndex: 0,
      hint: "Urutan tidak boleh dilompati: adonan, bentuk, kukus, dinginkan, bekukan, vacuum, label, freezer.",
      fields: [
        f("urutan_batch_dimsum", "Urutan produksi batch versimu", "textarea", "1. Adonan sesuai resep Bab 4\n2. Timbang isian, bentuk\n3. Kukus\n4. Dinginkan sampai uap hilang\n5. Bekukan, vacuum, label", { required: true }),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Pcs sobek/gagal tidak masuk pack jual. Standar ini dirujuk SOP Produksi dan dokumen SDM.",
      fields: [
        f("standar_qc_pcs", "Standar cek kualitas sebelum dibekukan", "textarea", "Contoh: bentuk utuh tidak sobek, berat isian sesuai standar, cicip 1 pcs per batch", { required: true }),
      ],
    },
    {
      checklistIndex: 2,
      hint: "Umur simpan ditetapkan dari uji simpan produkmu dan ketentuan izin edarmu, bukan meniru label merek lain.",
      fields: [
        f("format_label_batch", "Format label pack", "textarea", "Nama usaha — varian — isi pcs — berat bersih — tanggal produksi — baik digunakan sebelum — kode batch — cara simpan & kukus", { required: true }),
        f("umur_simpan_hari", "Umur simpan frozen hasil ujimu", "number", "Isi dari uji simpanmu sendiri", { unit: "hari", required: true }),
      ],
    },
    {
      checklistIndex: 3,
      hint: "Satu batch penuh dari mulai sampai masuk freezer adalah patokan kapasitas harianmu.",
      fields: [
        f("waktu_batch_menit", "Waktu 1 batch penuh", "number", "Contoh: 180", { unit: "menit", required: true }),
        f("kapasitas_batch_pcs", "Kapasitas produksi per hari produksi", "number", "Contoh: 200", { unit: "pcs/hari", required: true }),
      ],
    },
    {
      checklistIndex: 4,
      hint: "Pcs gagal ikut ditanggung HPP per pcs bagus. Persentase yang naik adalah sinyal QC, bukan sinyal menaikkan harga dulu.",
      fields: [
        f("persen_pcs_gagal", "Persentase pcs gagal per batch terakhir", "number", "Contoh: 5", { unit: "%", required: true }),
        f("batas_pcs_gagal", "Batas maksimal pcs gagal per batch", "number", "Contoh: 10", { unit: "%", required: true }),
      ],
    },
  ],
  // Bab 6 — Stok Frozen & Rantai Dingin (4 grup, 7 field)
  5: [
    {
      checklistIndex: 0,
      hint: "FIFO: pack masuk duluan keluar duluan. Target freezer ≤−18°C, dicek pagi dan malam.",
      fields: [
        f("susunan_freezer_fifo", "Susunan rak freezer per varian + jadwal cek suhu", "textarea", "Contoh: siomay rak atas batch tertua di depan; cek suhu pagi & malam", { required: true }),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Stok minimum memicu produksi lagi. Stok maksimum tidak boleh melebihi kapasitas freezer Bab 3.",
      fields: [
        f("stok_min_pack", "Stok minimum total", "number", "Contoh: 20", { unit: "pack", required: true }),
        f("stok_maks_pack", "Stok maksimum total", "number", "Contoh: 70", { unit: "pack", required: true }),
      ],
    },
    {
      checklistIndex: 2,
      hint: "Listrik padam: freezer jangan dibuka-buka. Kontak freezer titipan dicari sebelum darurat.",
      fields: [
        f("rencana_freezer_mati", "Rencana listrik padam & freezer rusak", "textarea", "Contoh: jangan buka freezer, siapkan cooler + es, pindah batch tertua dulu", { required: true }),
        f("freezer_titipan_cadangan", "Freezer titipan terdekat", "text", "Contoh: Toko Frozen Berkah, kontak …"),
      ],
    },
    {
      checklistIndex: 3,
      hint: "Uji rute terjauhmu sekali sebelum menjanjikannya ke reseller. Pack tiba mencair berarti radius atau pendinginmu belum sanggup.",
      fields: [
        f("uji_antar_terjauh", "Hasil uji pengantaran terjauh", "textarea", "Contoh: 45 menit perjalanan, pack tiba masih keras beku", { required: true }),
        f("kondisi_pack_tiba", "Kondisi pack saat tiba & keputusan radius antar", "text", "Contoh: masih beku; radius antar maksimal … km"),
      ],
    },
  ],
  // Bab 7 — Jualan Kukus & Reseller (5 grup, 8 field)
  6: [
    {
      checklistIndex: 0,
      hint: "Dua daftar harga dipisah jelas: menu kukus untuk pembeli harian, daftar pack untuk reseller.",
      fields: [
        f("katalog_dua_jalur", "Katalog dua jalur (menu kukus + daftar harga reseller)", "textarea", "Kukus: varian, isi, harga, jam buka\nReseller: isi pack, harga, minimal order, ongkir, retur", { required: true }),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Nama, tanggal tawar, dan jawabannya — bukan sekadar niat menawarkan.",
      fields: [
        f("daftar_10_reseller", "10 calon reseller pertama yang ditawari tester", "textarea", "Satu baris satu nama tempat", { required: true }),
        f("hasil_penawaran_reseller", "Hasil penawaran & tindak lanjutnya", "textarea", "Contoh: kantin sekolah coba 10 pack; toko frozen minta harga turun, ditahan di harga tertulis", { required: true }),
      ],
    },
    {
      checklistIndex: 2,
      hint: "Pisahkan order kukus dan reseller. Syarat bayar tiap reseller tertulis, bukan diingat-ingat.",
      fields: [
        f("catatan_sumber_order", "Sumber tiap order (kukus vs reseller)", "textarea", "Contoh: kukus dari grup WA perumahan; pack dari kantin & toko frozen", { required: true }),
        f("syarat_bayar_reseller", "Syarat bayar tiap reseller", "text", "Contoh: kantin tunai; toko frozen tempo 7 hari sesudah 3x order bersih", { required: true }),
      ],
    },
    {
      checklistIndex: 3,
      hint: "Titip jual tanpa aturan tertulis adalah stokmu yang berisiko kedaluwarsa di toko orang.",
      fields: [
        f("aturan_titip_jual", "Aturan titip jual: cek stok, retur, pack kedaluwarsa ditanggung siapa", "textarea", "Contoh: cek stok tiap Senin; pack rusak karena kirim diganti; pack kedaluwarsa di toko ditanggung …", { required: true }),
      ],
    },
    {
      checklistIndex: 4,
      hint: "Piutang reseller tidak boleh mengunci modal bahan batch berikutnya.",
      fields: [
        f("batas_piutang_reseller", "Batas piutang per reseller", "number", "Contoh: 500000", { unit: "Rp/reseller", required: true }),
        f("syarat_naik_tempo", "Syarat reseller boleh naik tempo", "text", "Contoh: 3x order tunai tepat waktu, lalu tempo 7 hari", { required: true }),
      ],
    },
  ],
  // Bab 8 — Operasional, KPI & SDM (5 grup, 7 field)
  7: [
    {
      checklistIndex: 0,
      hint: "Hari produksi mengikuti stok minimum dan pesanan reseller pasti, bukan tebakan.",
      fields: [
        f("jadwal_produksi_dimsum", "Jadwal produksi / pemicu batch", "text", "Contoh: produksi Selasa & Jumat, atau saat stok menyentuh minimum", { required: true }),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Varian, tiga harga dua jalur, dan stok awal kamu isi sendiri di kaki5; blueprint tidak mengisinya otomatis.",
      fields: [
        f("status_kaki5_dimsum", "Status kaki5: varian, harga dua jalur, stok awal", "text", "Contoh: 3 varian terisi, harga kukus/ecer/reseller terpisah, stok awal cocok kartu stok", { required: true }),
      ],
    },
    {
      checklistIndex: 2,
      hint: "Review mingguan cukup 15 menit: margin per jalur, retur, waste, batch tertua, piutang lewat tempo.",
      fields: [
        f("kpi_mingguan_dimsum", "KPI mingguan terakhir", "textarea", "Porsi kukus … pack ecer … pack reseller … retur … waste … piutang lewat tempo …", { required: true }),
      ],
    },
    {
      checklistIndex: 3,
      hint: "Upah helper masuk HPP. Kosong/0 berarti dikerjakan pemilik dan margin masih termasuk upah pemilik.",
      fields: [
        f("peran_helper_dimsum", "Pembagian peran, jadwal batch & dasar upah helper", "textarea", "Contoh: pemilik adonan+QC; helper bentuk/kukus; upah per 100 pcs lolos QC", { required: true }),
        f("upah_helper_batch", "Upah helper per batch", "number", "Contoh: 20000; kosongkan bila dikerjakan pemilik", { unit: "Rp/batch" }),
      ],
    },
    {
      checklistIndex: 4,
      hint: "Dua jalur dibaca terpisah: margin kukus bisa sehat sementara margin reseller bocor, atau sebaliknya.",
      fields: [
        f("laporan_dua_jalur", "Laporan penjualan & margin kukus vs reseller minggu ini", "textarea", "Kukus: … porsi, sisa …\nReseller: … pack, sisa …", { required: true }),
        f("target_reseller_aktif", "Target reseller aktif", "number", "Contoh: 5", { unit: "reseller" }),
      ],
    },
  ],
  // Bab 9 — Target 90 Hari & Checklist Jalan (4 grup, 9 field)
  8: [
    {
      checklistIndex: 0,
      hint: "Target diturunkan dari BEP dua label Bab 3 dan kapasitas batch Bab 5, bukan angka motivasi.",
      fields: [
        f("target_30_dimsum", "Target 30 hari (porsi kukus & pack reseller)", "text", "Contoh: 15 porsi-equivalent/hari, 2 reseller uji jual", { required: true }),
        f("target_60_dimsum", "Target 60 hari", "text", "Contoh: 25 porsi-equivalent/hari, reseller order ulang", { required: true }),
        f("target_90_dimsum", "Target 90 hari", "text", "Contoh: mendekati target sehat 30 porsi-equivalent/hari", { required: true }),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Satu pencegahan konkret per risiko: freezer, bahan, rantai dingin, tempo macet, stok mati.",
      fields: [
        f("pencegahan_risiko_dimsum", "Pencegahan risiko utama", "textarea", "Freezer: …\nBahan: …\nTempo macet: …", { required: true }),
      ],
    },
    {
      checklistIndex: 2,
      hint: "Batas ditetapkan sebelum panik: kapan varian dievaluasi dan berapa modal uji maksimalmu.",
      fields: [
        f("batas_stok_mati", "Batas stok mati pemicu evaluasi varian", "text", "Contoh: tidak bergerak mendekati kedaluwarsa 2 batch berturut-turut", { required: true }),
        f("batas_modal_uji_dimsum", "Batas modal uji sebelum berhenti/evaluasi besar", "number", "Contoh: 1000000", { unit: "Rp" }),
      ],
    },
    {
      checklistIndex: 3,
      hint: "Freezer/varian/helper ditambah dari data order ditolak dan stok mentok, bukan sekali ramai.",
      fields: [
        f("syarat_tambah_freezer_varian", "Syarat data menambah freezer atau varian", "textarea", "Contoh: stok maksimum mentok + order ditolak berulang 4 minggu", { required: true }),
        f("keputusan_ekspansi_dimsum", "Keputusan ekspansi & alasannya dari data", "textarea", "Contoh: tunda freezer kedua sampai reseller aktif 5", { required: true }),
        f("tanggal_evaluasi_dimsum", "Tanggal evaluasi 90 hari", "text", "Contoh: 12 Maret 2027", { required: true }),
      ],
    },
  ],
};

/* ---------- Rekomendasi final (rumus, bukan janji hasil) ----------
   Golden test (contoh preset konsisten):
   bahan batch 180.000, lain batch 10.000, upah helper 20.000,
   hasil 100 pcs -> HPP/pcs 2.100. Porsi isi 5 + saus/kemasan 2.000
   -> HPP porsi 12.500, harga 22.000, sisa 9.500 (43%).
   Pack isi 10 + kemasan 2.500 -> HPP pack 23.500, ecer 42.000
   sisa 18.500 (44%), reseller 36.000 sisa 12.500 (35%).
   Beban tetap 600.000 + listrik 100.000 = 700.000; + target
   penghasilan 3.000.000 = 3.700.000.
   Impas biaya tetap kukus murni: ceil(700.000/9.500)=74 porsi/bln.
   Impas + penghasilan kukus murni: ceil(3.700.000/9.500)=390/bln.
   Impas + penghasilan reseller murni: ceil(3.700.000/12.500)=296 pack/bln.
   Hari operasional 24 -> 17 porsi/hari dan 13 pack/hari (ceil). */

export interface DimsumRecommendationInput {
  hppBahanBatch: number;
  hppLainBatch: number;
  upahHelperBatch: number; // 0 = dikerjakan pemilik
  hasilPcsBatch: number;
  isiPorsiPcs: number;
  isiPackPcs: number;
  hppSausKemasanPorsi: number;
  hppKemasanPack: number;
  hargaPorsiKukus: number;
  hargaPackEcer: number;
  hargaPackReseller: number;
  biayaTetapBulan: number; // di luar listrik freezer
  listrikFreezerBulan: number;
  targetPenghasilanBulan: number;
  hariOperasionalBulan: number;
  kapasitasFreezerPack: number;
  stokMaksPack: number;
  umurSimpanHari: number;
  kapasitasBatchPcsPerHari: number;
  targetResellerAktif: number;
  modalFreezerAlat: number;
  modalWajib: number;
  danaCadangan: number;
  pesaingHargaPorsi: number;
  pesaingHargaPack: number;
  persenPcsGagal: number;
}

export interface DimsumRecommendation {
  hppPcs: number | null;
  hppPorsi: number | null;
  hppPack: number | null;
  sisaPorsi: number | null;
  sisaPackEcer: number | null;
  sisaPackReseller: number | null;
  marginPorsiPct: number | null;
  marginPackEcerPct: number | null;
  marginPackResellerPct: number | null;
  ruangUntungReseller: number | null;
  bebanTetapBulan: number;
  /* Label 1: impas biaya tetap saja (definisi kalkulator). */
  impasBiayaTetapKukusPerBulan: number | null;
  impasBiayaTetapResellerPerBulan: number | null;
  /* Label 2: impas + target penghasilan pemilik. */
  impasPlusPenghasilanKukusPerBulan: number | null;
  impasPlusPenghasilanKukusPerHari: number | null;
  impasPlusPenghasilanResellerPerBulan: number | null;
  impasPlusPenghasilanResellerPerHari: number | null;
  packPerResellerPerBulan: number | null;
  /* Skenario campuran dari beban label 2: [70/30, 50/50, 30/70]
     kukus/reseller, dalam porsi dan pack per bulan. */
  skenarioCampuran: { porsi: number; pack: number; pcsPerBulan: number }[];
  totalModal: number;
  selisihHargaPorsiVsPesaingPct: number | null;
  selisihHargaPackVsPesaingPct: number | null;
  peringatan: string[];
}

const ceilDiv = (a: number, b: number): number | null =>
  b > 0 ? Math.ceil(a / b) : null;

export function buildDimsumRecommendation(
  i: DimsumRecommendationInput,
): DimsumRecommendation {
  const peringatan: string[] = [];
  const hppPcs =
    i.hasilPcsBatch > 0
      ? (i.hppBahanBatch + i.hppLainBatch + i.upahHelperBatch) /
        i.hasilPcsBatch
      : null;
  const hppPorsi =
    hppPcs === null ? null : hppPcs * i.isiPorsiPcs + i.hppSausKemasanPorsi;
  const hppPack =
    hppPcs === null ? null : hppPcs * i.isiPackPcs + i.hppKemasanPack;
  const sisaPorsi = hppPorsi === null ? null : i.hargaPorsiKukus - hppPorsi;
  const sisaPackEcer = hppPack === null ? null : i.hargaPackEcer - hppPack;
  const sisaPackReseller =
    hppPack === null ? null : i.hargaPackReseller - hppPack;
  const pct = (sisa: number | null, harga: number) =>
    sisa === null || harga <= 0 ? null : (sisa / harga) * 100;

  if (sisaPorsi !== null && sisaPorsi <= 0)
    peringatan.push(
      "Jalur kukus rugi di tiap porsi (harga tidak menutup HPP). BEP jalur ini tidak ditampilkan; perbaiki HPP atau harga dulu.",
    );
  if (sisaPackReseller !== null && sisaPackReseller <= 0)
    peringatan.push(
      "Jalur reseller rugi di tiap pack (harga reseller tidak menutup HPP pack). BEP jalur ini tidak ditampilkan.",
    );
  if (i.hargaPackReseller >= i.hargaPackEcer)
    peringatan.push(
      "Harga reseller tidak di bawah harga ecer pack: reseller tidak punya ruang untung.",
    );
  if (i.stokMaksPack > i.kapasitasFreezerPack)
    peringatan.push("Stok maksimum melebihi kapasitas freezer.");
  if (i.upahHelperBatch <= 0)
    peringatan.push(
      "Upah helper kosong/0: margin masih termasuk upah pemilik, belum upah orang lain.",
    );
  if (i.persenPcsGagal > 10)
    peringatan.push(
      "Pcs gagal di atas 10%: HPP per pcs bagus sudah menanggung kegagalan itu; perbaiki QC sebelum menaikkan harga.",
    );

  const bebanTetapBulan = i.biayaTetapBulan + i.listrikFreezerBulan;
  const bebanPlusPenghasilan = bebanTetapBulan + i.targetPenghasilanBulan;
  const perHari = (perBulan: number | null) =>
    perBulan === null ? null : ceilDiv(perBulan, i.hariOperasionalBulan);

  const impasPlusKukus = ceilDiv(bebanPlusPenghasilan, sisaPorsi ?? 0);
  const impasPlusReseller = ceilDiv(
    bebanPlusPenghasilan,
    sisaPackReseller ?? 0,
  );

  const skenarioCampuran = [0.7, 0.5, 0.3].map((porsiShare) => {
    const porsi = ceilDiv(bebanPlusPenghasilan * porsiShare, sisaPorsi ?? 0);
    const pack = ceilDiv(
      bebanPlusPenghasilan * (1 - porsiShare),
      sisaPackReseller ?? 0,
    );
    return {
      porsi: porsi ?? 0,
      pack: pack ?? 0,
      pcsPerBulan:
        (porsi ?? 0) * i.isiPorsiPcs + (pack ?? 0) * i.isiPackPcs,
    };
  });
  const pcsKebutuhanMaks = Math.max(
    ...skenarioCampuran.map((s) => s.pcsPerBulan),
  );
  if (
    i.kapasitasBatchPcsPerHari > 0 &&
    pcsKebutuhanMaks >
      i.kapasitasBatchPcsPerHari * i.hariOperasionalBulan
  )
    peringatan.push(
      "Kebutuhan pcs skenario campuran melebihi kapasitas produksi saat ini; lihat keputusan ekspansi Bab 9 sebelum menaikkan target.",
    );
  const packPerHariReseller = perHari(impasPlusReseller);
  if (
    packPerHariReseller !== null &&
    packPerHariReseller > 0 &&
    i.stokMaksPack / packPerHariReseller > i.umurSimpanHari
  )
    peringatan.push(
      "Stok maksimum berisiko kedaluwarsa sebelum habis pada laju penjualan impas reseller; turunkan stok maksimum atau naikkan perputaran.",
    );

  return {
    hppPcs,
    hppPorsi,
    hppPack,
    sisaPorsi,
    sisaPackEcer,
    sisaPackReseller,
    marginPorsiPct: pct(sisaPorsi, i.hargaPorsiKukus),
    marginPackEcerPct: pct(sisaPackEcer, i.hargaPackEcer),
    marginPackResellerPct: pct(sisaPackReseller, i.hargaPackReseller),
    ruangUntungReseller: i.hargaPackEcer - i.hargaPackReseller,
    bebanTetapBulan,
    impasBiayaTetapKukusPerBulan: ceilDiv(bebanTetapBulan, sisaPorsi ?? 0),
    impasBiayaTetapResellerPerBulan: ceilDiv(
      bebanTetapBulan,
      sisaPackReseller ?? 0,
    ),
    impasPlusPenghasilanKukusPerBulan: impasPlusKukus,
    impasPlusPenghasilanKukusPerHari: perHari(impasPlusKukus),
    impasPlusPenghasilanResellerPerBulan: impasPlusReseller,
    impasPlusPenghasilanResellerPerHari: packPerHariReseller,
    packPerResellerPerBulan:
      impasPlusReseller === null
        ? null
        : ceilDiv(impasPlusReseller, i.targetResellerAktif),
    skenarioCampuran,
    totalModal: i.modalFreezerAlat + i.modalWajib + i.danaCadangan,
    selisihHargaPorsiVsPesaingPct:
      i.pesaingHargaPorsi > 0
        ? ((i.hargaPorsiKukus - i.pesaingHargaPorsi) /
            i.pesaingHargaPorsi) *
          100
        : null,
    selisihHargaPackVsPesaingPct:
      i.pesaingHargaPack > 0
        ? ((i.hargaPackEcer - i.pesaingHargaPack) / i.pesaingHargaPack) * 100
        : null,
    peringatan,
  };
}
