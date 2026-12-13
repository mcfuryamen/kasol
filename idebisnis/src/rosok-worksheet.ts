/* DRAF worksheet Agen Rosok & Bank Sampah — siap builder, BELUM terpasang.
   Pola snack-box-worksheet.ts: kunci Record = indeks bab (0 = Bab 1),
   satu WsGroup per item checklist, checklistIndex 0-based sesuai urutan
   checklist rosok-content.draft.ts (counts [5,5,4,5,4,4,5,4] = 36 grup,
   68 field). Item checklist lama 27 dipertahankan urutannya; 9 item baru
   di akhir bab masing-masing, jadi kunci progress lama tidak bergeser.
   Integrasi server (di luar file ini, untuk builder): CHECKLIST_COUNTS
   rosok-lapak diubah ke [5,5,4,5,4,4,5,4] bersamaan dengan client,
   allowlist field per bab + field required per item ditambah di Edge
   Function ide-bisnis-learning untuk slug rosok-lapak (pola
   SNACK_FIELDS_BY_CHAPTER + SNACK_REQUIRED_FIELDS), gerbang checklist
   yang kini khusus Snack Box digeneralisasi, dan Mentor AI worksheet
   digeneralisasi dari isSnack. Key regex ^[a-z0-9_]{1,60}$; simpan per
   item checklist (maks 80 entri/panggilan, grup terbesar 3 field).
   Angka placeholder adalah CONTOH isian dari preset katalog/kalkulator
   (beli rata-rata Rp3.200, jual rata-rata Rp5.000, sisa Rp1.200/kg,
   tetap Rp1.500.000, modal Rp10 jt, target 200 kg/hari) dan wajib
   diganti angka usaha sendiri. Harga per jenis sengaja tanpa contoh
   jadi: diisi dari survei 2 pengepul pengguna, bertanggal. */

import type { WsField, WsFieldType, WsGroup } from "./snack-box-worksheet";

const f = (
  key: string,
  label: string,
  type: WsFieldType,
  placeholder: string,
  extra?: Partial<WsField>,
): WsField => ({ key, label, type, placeholder, ...extra });

/** Kunci = indeks bab (0 = Bab 1 Peta Barang & Harga Pengepul). */
export const ROSOK_WORKSHEET: Record<number, WsGroup[]> = {
  // Bab 1 — Peta Barang & Harga Pengepul (11 field)
  0: [
    {
      checklistIndex: 0,
      hint: "Tulis jenis yang benar-benar diterima pengepul terdekatmu, termasuk yang ditolak. Jangan menyalin daftar dari internet.",
      fields: [
        f("jenis_diterima_pengepul", "Jenis barang yang diterima pengepul terdekat", "textarea", "Contoh:\nBesi tebal, besi tipis/seng, kardus, kertas, botol PET bening, plastik keras, aluminium", { required: true }),
        f("jenis_ditolak_pengepul", "Jenis yang ditolak / syarat kebersihannya", "textarea", "Contoh: kresek kotor ditolak; kardus basah dihargai grade bawah", { required: true }),
        f("pengepul_terdekat", "Nama + lokasi + WA pengepul terdekat", "text", "Tulis nama pengepul, alamat singkat, nomor WA penanggung jawab harga", { required: true }),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Harga jual ke pengepul per jenis, lengkap dengan tanggal kamu menanyakannya. Harga tanpa tanggal cepat menyesatkan.",
      fields: [
        f("harga_pengepul_per_jenis", "Harga jual ke pengepul per jenis (Rp/kg)", "textarea", "Satu baris satu jenis dari surveimu:\nBesi tebal — Rp..../kg\nKardus — Rp..../kg\nBotol PET bening — Rp..../kg", { required: true }),
        f("tanggal_harga_pengepul", "Tanggal harga pengepul itu berlaku", "text", "Contoh: 12 Desember 2026, ditanya langsung di lapak pengepul", { required: true }),
      ],
    },
    {
      checklistIndex: 2,
      hint: "Harga beli ke warga selalu di bawah harga pengepul, dengan jarak untuk ongkos dan risiko harga turun.",
      fields: [
        f("harga_beli_per_jenis", "Harga beli awal per jenis ke warga (Rp/kg)", "textarea", "Satu baris satu jenis:\nBesi tebal — Rp..../kg\nKardus — Rp..../kg\nBotol PET bening — Rp..../kg", { required: true }),
        f("jarak_aman_harga", "Jarak aman yang kamu sisakan dari harga pengepul", "text", "Contoh: minimal Rp500/kg di bawah harga pengepul untuk jenis utama", { required: true }),
      ],
    },
    {
      checklistIndex: 3,
      hint: "Dua pengepul dibandingkan dari harga, ongkos angkut, minimal muatan, dan kecepatan bayar — bukan harga saja.",
      fields: [
        f("banding_dua_pengepul", "Perbandingan 2 pengepul besar", "textarea", "Pengepul A: harga..., angkut..., bayar...\nPengepul B: harga..., angkut..., bayar...", { required: true }),
        f("pengepul_pilihan_awal", "Pengepul pilihan awal + alasannya", "text", "Contoh: Pengepul A — harga besi sama, mau jemput, bayar tunai saat bongkar", { required: true }),
      ],
    },
    {
      checklistIndex: 4,
      hint: "Selisih bersih = harga pengepul − harga beli − ongkos per kilo. Contoh panduan: 5.000 − 3.200 − 600 = sisa Rp1.200/kg rata-rata campuran.",
      fields: [
        f("selisih_bersih_per_jenis", "Selisih bersih per kilo untuk 5 jenis utama", "textarea", "Satu baris satu jenis:\nBesi tebal — sisa Rp..../kg\nKardus — sisa Rp..../kg", { required: true }),
        f("sisa_rata_rata_per_kg", "Sisa rata-rata campuranmu", "number", "Contoh preset: 1200", { unit: "Rp/kg", required: true }),
      ],
    },
  ],
  // Bab 2 — Lapak, Timbangan & Modal Tunai (11 field)
  1: [
    {
      checklistIndex: 0,
      hint: "Lokasi dinilai dari akses penjual dan kendaraan, atap untuk kardus/kertas, dan izin lingkungan — bukan cuma murah.",
      fields: [
        f("lokasi_lapak_pilihan", "Lokasi lapak pilihan + akses kendaraan", "textarea", "Alamat singkat, jalan masuk pikap/truk kecil bisa atau tidak, jarak ke pemasok utama", { required: true }),
        f("izin_lingkungan_lapak", "Izin lingkungan/RT-RW dan aturan daerah", "text", "Sudah ditanyakan ke siapa, hasilnya apa, syaratnya apa", { required: true }),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Timbangan akurat lebih dulu daripada kendaraan sendiri. Catat yang sudah ada dan yang masih harus dibeli.",
      fields: [
        f("alat_awal_dimiliki", "Alat awal yang sudah dimiliki", "textarea", "Contoh: timbangan duduk 100 kg, 6 karung besar, terpal, magnet, sarung tangan", { required: true }),
        f("alat_awal_dibeli", "Alat awal yang masih harus dibeli + perkiraan harga surveimu", "textarea", "Tulis alat dan harga yang kamu lihat sendiri, satu baris satu alat", { required: true }),
      ],
    },
    {
      checklistIndex: 2,
      hint: "Modal tunai harian = target kilo masuk x harga beli rata-rata. Contoh preset: 200 kg x Rp3.200 = Rp640.000 keluar per hari.",
      fields: [
        f("target_kilo_masuk_harian", "Target kilo masuk per hari (awal)", "number", "Contoh preset: 200", { unit: "kg/hari", required: true }),
        f("modal_tunai_harian", "Modal tunai beli per hari", "number", "Contoh preset: 640000", { unit: "Rp/hari", required: true }),
      ],
    },
    {
      checklistIndex: 3,
      hint: "Sewa lahan sangat tergantung daerah; bandingkan tiga calon sebelum memutuskan. Sewa besar menaikkan titik impasmu.",
      fields: [
        f("banding_tiga_lahan", "Perbandingan 3 calon lahan", "textarea", "Lahan A: luas..., sewa.../tahun, akses..., atap...\nLahan B: ...\nLahan C: ...", { required: true }),
        f("sewa_lahan_per_bulan", "Sewa lahan pilihan per bulan", "number", "Isi dari calon lahan pilihanmu", { unit: "Rp/bulan", required: true }),
        f("lama_sewa_lahan", "Lama sewa + syarat perpanjangan/kosongkan", "text", "Contoh: 2 tahun, kenaikan maksimal ....%, kosongkan 1 bulan sesudah tidak diperpanjang"),
      ],
    },
    {
      checklistIndex: 4,
      hint: "Kartu katalog: modal Rp5–15 juta, contoh hitungan Rp10 juta. Pisahkan modal alat/lahan dari modal tunai berputar.",
      fields: [
        f("rincian_modal_awal", "Rincian modal awalmu", "textarea", "Alat..., deposit/sewa awal..., papan/nota..., cadangan... — totalkan", { required: true }),
        f("modal_tunai_berputar", "Modal tunai berputar untuk beli barang", "number", "Contoh alokasi preset: 5000000", { unit: "Rp", required: true }),
      ],
    },
  ],
  // Bab 3 — Sumber Barang & Jemput Bola (7 field)
  2: [
    {
      checklistIndex: 0,
      hint: "Petakan per kelompok: warga, bengkel, warung/toko/kantor, pemulung. Tiap kelompok beda jenis barang dan beda kebutuhan.",
      fields: [
        f("peta_sumber_barang", "Peta bengkel, warung, dan usaha penghasil barang bekas sekitar", "textarea", "Satu baris satu titik: nama tempat — jenis barang utama — perkiraan volume", { required: true }),
        f("radius_sumber_barang", "Radius sumber barang dari lapak", "text", "Contoh: mayoritas dalam 3 km, bengkel terjauh 5 km", { required: true }),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Rute terjadwal per area membuat satu trip mengambil banyak titik. Catat ongkos per kilo tiap rute.",
      fields: [
        f("rute_jadwal_jemput", "Rute dan jadwal jemput per area", "textarea", "Contoh:\nSenin & Kamis — area A: bengkel..., warung...\nSelasa & Jumat — area B: ...", { required: true }),
        f("minimal_kilo_jemput", "Minimal kilo jemput + harga jemput vs antar lapak", "text", "Contoh: jemput minimal 30 kg; harga jemput Rp..../kg di bawah harga antar lapak", { required: true }),
      ],
    },
    {
      checklistIndex: 2,
      hint: "Pemasok tetap adalah volume yang bisa diramalkan. Catat jenis dan volume biasanya, bukan cuma namanya.",
      fields: [
        f("pemasok_tetap", "Pemasok tetap + jenis + volume biasanya", "textarea", "Satu baris satu pemasok: nama — jenis — ±.... kg/minggu", { required: true }),
        f("nasabah_bank_sampah", "Rencana nasabah/jadwal setor bank sampah (bila ada)", "textarea", "Jadwal setor, perkiraan nasabah awal, aturan tarik saldo. Kosongkan bila belum menjalankan bank sampah"),
      ],
    },
    {
      checklistIndex: 3,
      hint: "Alasan pemasok berhenti menjual adalah data perbaikan paling murah: harga kalah, jemput telat, atau kecewa timbangan.",
      fields: [
        f("kunjungan_ulang_pemasok", "Jadwal kunjungan ulang + alasan pemasok berhenti", "textarea", "Nama pemasok — terakhir menjual kapan — alasannya — tindak lanjutmu", { required: true }),
      ],
    },
  ],
  // Bab 4 — Pilah & Nilai per Jenis (7 field)
  3: [
    {
      checklistIndex: 0,
      hint: "Patokan grade ditulis dari syarat pengepulmu: tebal-tipis besi, bening-warna botol, kering-basah kardus.",
      fields: [
        f("patokan_grade_harga", "Patokan grade dan harga tiap jenis", "textarea", "Satu baris satu grade:\nBesi tebal bersih — Rp..../kg\nBesi tipis/seng — Rp..../kg\nBotol PET bening bersih — Rp..../kg", { required: true }),
        f("aturan_potongan_kotor", "Aturan potongan barang kotor/basah/tercampur", "text", "Contoh: kardus basah grade bawah; botol berisi tanah ditiriskan dulu atau ditolak", { required: true }),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Menolak barang bermasalah melindungi lapak: barang diduga curian, fasilitas umum, dan limbah berbahaya tidak dibeli.",
      fields: [
        f("daftar_barang_ditolak", "Daftar barang ditolak / dihargai rendah di lapakmu", "textarea", "Tulis daftarnya dan kalimat penolakan sopan yang dipakai pekerja", { required: true }),
      ],
    },
    {
      checklistIndex: 2,
      hint: "Area pilah dan simpan per jenis supaya barang terpilah tidak tercampur lagi. Label: jenis, grade, tanggal.",
      fields: [
        f("denah_area_pilah", "Susunan area pilah dan simpan per jenis", "textarea", "Contoh: depan timbang, tengah pilah, belakang bak berlabel per jenis, pojok terkunci logam bernilai", { required: true }),
      ],
    },
    {
      checklistIndex: 3,
      hint: "Uji satu muatan campuran: berat sebelum pilah, hasil per jenis sesudah pilah, nilai akhir sesudah ongkos.",
      fields: [
        f("hasil_uji_pilah", "Hasil uji pilah satu muatan campuran", "textarea", "Berat awal .... kg; hasil per jenis .... kg; nilai akhir Rp....; residu .... kg", { required: true }),
        f("jenis_paling_menguntungkan", "Jenis paling menguntungkan dari uji pilah", "text", "Jenis dengan selisih bersih terbesar sesudah ongkos, menurut hasil ujimu", { required: true }),
      ],
    },
    {
      checklistIndex: 4,
      hint: "Foto contoh grade dari barang lapakmu sendiri, ditempel di area pilah sebagai patokan pekerja baru.",
      fields: [
        f("foto_contoh_grade", "Foto contoh grade yang sudah ditempel", "textarea", "Daftar jenis/grade yang fotonya sudah ditempel dan tanggal ditempelnya", { required: true }),
      ],
    },
  ],
  // Bab 5 — Timbang Transparan & Catatan Masuk (8 field)
  4: [
    {
      checklistIndex: 0,
      hint: "Uji timbangan dengan beban patokan yang beratnya diketahui; catat tanggal dan hasil bacaannya.",
      fields: [
        f("hasil_uji_timbangan", "Hasil uji/kalibrasi timbangan", "textarea", "Tanggal — beban uji .... kg — bacaan timbangan .... kg — selisih ....", { required: true }),
        f("jadwal_uji_timbangan", "Jadwal uji timbangan berkala + penanggung jawab", "text", "Contoh: tiap Senin pagi sebelum buka, oleh pemilik", { required: true }),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Nota beli dan catatan lapak isinya sama: jenis, berat, harga per kilo, total, tanggal.",
      fields: [
        f("format_nota_beli", "Format nota beli lapakmu", "textarea", "Tulis format finalnya: kop nama lapak/WA, kolom jenis-berat-harga-total, tanda tangan", { required: true }),
        f("aturan_tara_potongan", "Aturan tara wadah dan potongan terbuka", "text", "Contoh: berat karung dikurangkan dan disebutkan; potongan kotor disampaikan sebelum total", { required: true }),
      ],
    },
    {
      checklistIndex: 2,
      hint: "Harga beli per jenis di aplikasi Rosok mengikuti papan harga hari itu, diperbarui pada hari yang sama saat harga berubah.",
      fields: [
        f("harga_beli_di_aplikasi", "Harga beli per jenis yang diisi di aplikasi Rosok", "textarea", "Satu baris satu jenis, sama dengan papan harga hari ini", { required: true }),
        f("tanggal_aktivasi_aplikasi", "Tanggal aplikasi Rosok mulai dipakai mencatat", "text", "Contoh: 15 Desember 2026", { required: true }),
      ],
    },
    {
      checklistIndex: 3,
      hint: "Lima transaksi pertama adalah uji alur: nota, catatan aplikasi, dan kas harus nyambung.",
      fields: [
        f("hasil_uji_lima_transaksi", "Hasil uji 5 transaksi pertama", "textarea", "Total kilo masuk ...., uang keluar Rp...., cocok dengan kas atau selisihnya berapa", { required: true }),
        f("perbaikan_format_catatan", "Perbaikan format nota/catatan dari uji itu", "text", "Apa yang diubah sesudah uji, atau tulis: tidak ada, format sudah pas"),
      ],
    },
  ],
  // Bab 6 — Simpan, Padatkan & Jual ke Pengepul (8 field)
  5: [
    {
      checklistIndex: 0,
      hint: "Stok maksimum per jenis dalam kilo, ditempel di area simpan. Batas tempat untuk kardus/plastik, batas nilai untuk logam.",
      fields: [
        f("stok_maksimum_per_jenis", "Stok maksimum per jenis sebelum dijual", "textarea", "Satu baris satu jenis: kardus maks .... kg, besi maks .... kg, botol maks .... kg", { required: true }),
        f("target_hari_jual", "Target hari jual ke pengepul", "text", "Contoh: tiap Rabu dan Sabtu, atau saat satu jenis mencapai batasnya", { required: true }),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Bandingkan harga, ongkos angkut, selisih timbangan, dan kecepatan bayar. Harga tertinggi belum tentu bersih tertinggi.",
      fields: [
        f("banding_syarat_pengepul", "Perbandingan harga dan syarat angkut 2 pengepul", "textarea", "Pengepul A: harga..., angkut..., bayar...\nPengepul B: harga..., angkut..., bayar...", { required: true }),
        f("ongkos_angkut_per_trip", "Ongkos angkut per trip + kilo per trip", "text", "Contoh: Rp150.000/trip untuk ±500 kg = Rp300/kg", { required: true }),
      ],
    },
    {
      checklistIndex: 2,
      hint: "Catat tiap penjualan: berat lapak, berat pengepul, harga, ongkos, diterima bersih, selisih per kilo.",
      fields: [
        f("catatan_penjualan_pengepul", "Catatan penjualan ke pengepul terakhir", "textarea", "Tanggal — kategori — berat lapak .... kg — berat pengepul .... kg — harga Rp..../kg — bersih Rp....", { required: true }),
        f("selisih_timbangan_pengepul", "Selisih timbangan lapak vs pengepul", "text", "Contoh: selisih 1,5% di kardus, 0,5% di besi; penyebabnya ...", { required: true }),
      ],
    },
    {
      checklistIndex: 3,
      hint: "Aturan jual saat harga turun ditulis sebelum kejadian, supaya keputusan tidak diambil panik.",
      fields: [
        f("aturan_jual_harga_turun", "Aturan jual saat harga pengepul turun", "textarea", "Batas hari simpan .... hari; batas rugi diterima Rp..../kg; papan harga beli diturunkan hari yang sama", { required: true }),
        f("batas_stok_harga_turun", "Batas stok khusus saat harga sedang turun", "text", "Contoh: stok besi maksimal separuh batas normal selama harga turun", { required: true }),
      ],
    },
  ],
  // Bab 7 — Kas, Risiko, Keamanan & SDM Lapak (8 field)
  6: [
    {
      checklistIndex: 0,
      hint: "Rekap harian: kilo masuk, uang keluar beli, ongkos, upah, sisa modal tunai. Tiga angka kas harus nyambung tiap tutup lapak.",
      fields: [
        f("format_rekap_kas_harian", "Format rekap kas beli–jual harianmu", "textarea", "Kolom yang kamu pakai tiap tutup lapak, dan siapa yang mengisi/memeriksa", { required: true }),
        f("batas_pembelian_besar", "Batas pembelian besar yang butuh harga + jadwal jual jelas", "number", "Contoh: 1000000", { unit: "Rp", required: true }),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Aturan menolak barang mencurigakan berlaku juga saat pemilik tidak di lapak; pekerja berhak menolak tanpa dimarahi.",
      fields: [
        f("aturan_tolak_barang_mencurigakan", "Aturan menolak barang asal-usul mencurigakan", "textarea", "Pertanyaan asal barang, kategori yang wajib ditanya, dan kalimat penolakannya", { required: true }),
      ],
    },
    {
      checklistIndex: 2,
      hint: "APD dasar dan penataan stok jauh dari api adalah syarat keselamatan dan izin lingkungan bertahan.",
      fields: [
        f("apd_dan_keamanan_lapak", "APD dasar + penataan stok aman dari api", "textarea", "APD yang tersedia, letak pemadam/P3K, jarak tumpukan kardus-plastik dari sumber api", { required: true }),
        f("pemegang_kunci_lapak", "Pemegang kunci lapak, logam bernilai, dan modal tunai", "text", "Nama pemegang kunci utama dan cadangan", { required: true }),
      ],
    },
    {
      checklistIndex: 3,
      hint: "Batas stok saat harga turun adalah alat pengendali kas: modal tidak terkunci di stok yang nilainya menyusut.",
      fields: [
        f("batas_stok_saat_harga_turun", "Batas stok saat harga pengepul sedang turun", "textarea", "Per jenis utama: batas kilo dan batas hari simpan selama harga turun", { required: true }),
      ],
    },
    {
      checklistIndex: 4,
      hint: "Peran penimbang, pekerja pilah, angkut/jemput, dan admin bank sampah ditulis memakai dokumen SDM bab ini.",
      fields: [
        f("pembagian_peran_pekerja", "Pembagian peran pekerja lapak", "textarea", "Nama/peran — tugas utama — batas wewenang harga dan penolakan barang", { required: true }),
        f("jadwal_upah_pekerja", "Jadwal dan dasar upah pekerja", "textarea", "Harian Rp.... atau per kilo terpilah bersih Rp....; hari/jam bayar; bonus dari ukuran apa", { required: true }),
      ],
    },
  ],
  // Bab 8 — Target 90 Hari & Naik Kelas (8 field)
  7: [
    {
      checklistIndex: 0,
      hint: "Target kilo 30/60/90 hari dibandingkan dengan dua label BEP-mu: biaya tetap saja, dan BEP + gaji pemilik.",
      fields: [
        f("target_kilo_30_60_90", "Target kilo masuk per hari 30/60/90 hari", "textarea", "Contoh pola: 30 hari .... kg/hari, 60 hari .... kg/hari, 90 hari .... kg/hari", { required: true }),
        f("target_pemasok_tetap", "Target jumlah pemasok tetap 90 hari", "number", "Contoh: 15", { unit: "pemasok", required: true }),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Margin per jenis dari data penjualan nyata ke pengepul, bukan dari contoh panduan.",
      fields: [
        f("margin_per_jenis_nyata", "Margin/selisih bersih per jenis dari penjualan nyata", "textarea", "Satu baris satu jenis: selisih Rp..../kg, total per bulan Rp....", { required: true }),
        f("jenis_fokus_berikutnya", "Jenis fokus pembelian/jemput berikutnya + alasannya", "text", "Berdasarkan margin nyata dan volume di daerahmu", { required: true }),
      ],
    },
    {
      checklistIndex: 2,
      hint: "Naik kelas berdasarkan patokan data: volume di atas BEP + gaji pemilik bertahan beberapa bulan, selisih stabil, modal tidak kosong.",
      fields: [
        f("patokan_naik_kelas", "Patokan data sebelum investasi kendaraan/lapak baru", "textarea", "Kilo per hari bertahan ...., selisih per kilo ...., selama .... bulan", { required: true }),
        f("investasi_berikutnya", "Investasi berikutnya yang dipertimbangkan + perkiraan biayanya", "text", "Kendaraan/lahan/alat pres — biaya dari surveimu, bukan contoh"),
      ],
    },
    {
      checklistIndex: 3,
      hint: "Hitung ulang dari angkamu: BEP biaya tetap saja, BEP + gaji pemilik, dan skenario balik modal bertahap. Contoh panduan: ±48 dan ±144 kg/hari pada 26 hari buka.",
      fields: [
        f("bep_dua_label_sendiri", "BEP dua label dari angka worksheet-mu", "textarea", "Biaya tetap Rp..../bulan; sisa Rp..../kg; hari buka ....\nBEP biaya tetap saja = .... kg/hari\nBEP + gaji pemilik Rp.... = .... kg/hari", { required: true }),
        f("skenario_balik_modal_sendiri", "Skenario balik modal bertahapmu", "textarea", "Modal Rp....; sisa sesudah tetap+gaji per tahap ....; perkiraan kembali bulan ke-.... (skenario, bukan janji)", { required: true }),
      ],
    },
  ],
};
