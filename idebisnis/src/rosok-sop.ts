/* DRAF penebalan 11 dokumen Template SOP Agen Rosok & Bank Sampah —
   siap builder, BELUM terpasang ke blueprint-templates.ts.
   Id, category, title, purpose, useWhen dipertahankan dari existing
   (8 dokumen inti) dan generator SDM existing (3 dokumen: uraian-tugas-
   rosok, jadwal-upah-rosok, pelatihan-penilaian-serah-terima-rosok —
   builder mengganti hasil hrDocuments() khusus rosok-lapak dengan teks
   ini, atau memasukkannya sebagai override; jangan mengubah generator
   blueprint lain). Penebalan mengikuti standar audit: SOP berisiko
   320–420 kata 3–4 section (pemicu, alat, urutan, standar lolos/gagal,
   pengecualian, catatan), formulir 220–300 kata, SDM 300–380 kata
   dengan 1 section spesifik + kaitan upah ke worksheet.
   Placeholder hanya 4 existing: {{nama_usaha}}, {{wa}}, {{alamat}},
   {{jam_operasional}}. Standar angka milik usaha ditulis ____ dan
   dirujuk ke worksheet bab terkait. */

import type { TemplateDocument } from "./blueprint-templates";

export const ROSOK_SOP_DOCUMENTS: TemplateDocument[] = [
  {
    id: "sop-terima-timbang-rosok",
    category: "SOP penerimaan",
    title: "SOP Terima & Timbang Barang Rosok",
    purpose:
      "Setiap barang yang dibeli dari warga tertimbang, terkategori, dan terbayar dengan harga yang jelas di depan penjual. Dokumen ini alat kerja Bab Timbang Transparan & Catatan Masuk.",
    useWhen: "Dipakai setiap penjual datang ke lapak atau barang dijemput dari bengkel/warung. Alat: timbangan teruji, bak pilah berlabel, papan harga hari ini, nota beli, sarung tangan.",
    sections: [
      {
        heading: "Urutan terima dan timbang",
        items: [
          "Sapa penjual atas nama {{nama_usaha}}, tanyakan jenis barang yang dibawa dan asal barang untuk kategori bernilai atau yang tidak wajar; arahkan ke area timbang per kategori.",
          "Pilah kasar dulu sebelum timbang: besi, kardus, plastik, botol, logam campuran, dan lainnya dipisah. Barang tercampur tidak ditimbang sebagai satu kategori.",
          "Cek timbangan di nol, timbang per kategori di depan penjual; sebutkan berat, harga per kilo hari ini dari papan harga, dan tara wadah sebelum menghitung total.",
          "Kurangi berat kotoran/air/tanah yang menempel sesuai kesepakatan yang disampaikan terbuka sebelum total dihitung; harga yang sudah disepakati tidak diubah sesudah tertimbang.",
          "Hitung total per kategori di depan penjual, bayar tunai/transfer saat itu juga, beri nota, dan catat transaksi di catatan modal tunai serta aplikasi Rosok hari itu.",
          "Barang langsung masuk bak/karung kategorinya dengan label jenis dan tanggal, tidak menumpuk di area timbang.",
        ],
      },
      {
        heading: "Standar lolos dan gagal terima",
        items: [
          "Lolos: kategori dan grade jelas, berat terbaca penjual, harga sesuai papan, asal barang masuk akal, pembayaran dan nota selesai.",
          "Gagal/tunda: asal barang tidak jelas, kategori tercampur berat, barang basah/kotor melebihi batas ____ yang ditetapkan pemilik, atau modal tunai hari itu tidak cukup — sampaikan alasannya dan jadwal yang bisa dijanjikan, jangan menimbang dulu baru menolak membayar.",
          "Pembelian di atas Rp____________ hanya dengan persetujuan pemilik dan harga pengepul serta jadwal jual yang sudah jelas (isi dari worksheet Bab Kas, Risiko, Keamanan & SDM Lapak).",
          "Pekerja tidak membeli di luar harga papan dan tidak menerima barang mencurigakan di luar sepengetahuan pemilik.",
        ],
      },
      {
        heading: "Barang yang ditolak dan pengecualian",
        items: [
          "Barang yang diduga hasil curian, fasilitas umum, atau milik orang lain tanpa kejelasan ditolak dengan sopan: \"Mohon maaf, barang seperti ini tidak bisa kami terima karena asal-usulnya harus jelas.\"",
          "Limbah berbahaya, bahan kimia, aki bocor, dan barang berbau menyengat/terkontaminasi tidak diterima di lapak umum; kategori khusus (aki utuh, jelantah) hanya bila ada jalur pengepul dan tempat simpan yang aman.",
          "Barang basah berat karena air ditimbang sesudah ditiriskan/dikeringkan atau dihargai grade bawah secara terbuka, mengikuti patokan worksheet Bab Pilah & Nilai per Jenis.",
          "Penolakan dicatat singkat bila penjualnya pemasok tetap: tanggal, jenis barang, alasan — supaya kunjungan berikutnya tidak mengulang masalah yang sama.",
        ],
      },
      {
        heading: "Catatan dan pemeriksaan",
        items: [
          "Akhir hari cocokkan: total kilo masuk per kategori, total uang keluar, dan sisa modal tunai harus nyambung dengan nota dan aplikasi Rosok.",
          "Komplain timbangan dicatat (tanggal, penjual, kategori, penyelesaian); timbangan yang sering dikomplain wajib diuji ulang/diganti sebelum dipakai lagi.",
          "Uji timbangan dengan beban patokan minimal seminggu sekali; hasil uji ditulis dan disimpan bersama catatan modal tunai.",
        ],
      },
    ],
  },
  {
    id: "standar-pilah-rosok",
    category: "Standar pilah",
    title: "Standar Pilah Rosok per Kategori",
    purpose:
      "Pilahan yang rapi menentukan harga jual ke pengepul: kategori tercampur menurunkan nilai seluruh karung. Dokumen ini alat kerja Bab Pilah & Nilai per Jenis.",
    useWhen: "Ditempel di area pilah dan dipakai melatih pekerja baru. Alat: bak/karung berlabel, magnet, sarung tangan, foto contoh grade, timbangan.",
    sections: [
      {
        heading: "Kategori utama dan grade lapak",
        items: [
          "Besi: besi tebal/padat, besi tipis/seng/kaleng, dan serbuk/gram dipisah; besi dipisah dari aluminium/tembaga/kuningan memakai magnet — logam non-besi yang ikut terjual sebagai besi adalah kerugian.",
          "Kardus & kertas: kardus coklat kering dilipat dan diikat per bundel; kertas putih/HVS, kertas campur, dan duplek dipisah; kertas basah/kotor dipisah karena nilainya turun dan merusak stok kering.",
          "Plastik: botol PET bening bersih, botol warna/campur, gelas PP bening, plastik keras/jerigen/tutup botol, dan plastik lembaran/kresek dipisah sesuai permintaan pengepul {{nama_usaha}}.",
          "Botol kaca dan beling dipisah per warna/utuh-pecah bila pengepul membedakan harganya; kaca pecah disimpan dalam wadah keras, tidak di karung tipis.",
          "Logam campuran bernilai tinggi (tembaga, kuningan, aluminium) dan aki utuh disimpan di area terkunci sejak diterima, tidak menunggu pilah akhir.",
          "Patokan grade dan harga tiap kategori mengikuti worksheet Bab Pilah & Nilai per Jenis dan foto contoh grade yang ditempel di area pilah; bila foto dan syarat pengepul berbeda, syarat pengepul yang berlaku dan foto diperbarui.",
        ],
      },
      {
        heading: "Standar hasil pilah (lolos/gagal)",
        items: [
          "Lolos: satu bak/karung satu kategori-grade, label jenis dan tanggal terpasang, tidak ada kontaminasi terlihat, kardus kering, botol dipipihkan/dikarungkan rapi.",
          "Gagal: kategori tercampur, kardus/kertas basah tercampur stok kering, logam bernilai tercampur besi, atau karung tanpa label — pilah ulang sebelum masuk area simpan, bukan sebelum jual saja.",
          "Barang tajam (seng, kaca pecah, besi potongan) ditangani dengan sarung tangan dan disimpan tidak menghalangi jalan serta tidak menghadap keluar saat dimuat.",
          "Sampah residu hasil pilah dibuang ke tempatnya pada hari yang sama, tidak dibakar di lapak dan tidak dicampur kembali ke karung jual.",
          "Target pilah bersih pekerja: ____________ kg/hari (isi dari worksheet Bab Kas, Risiko, Keamanan & SDM Lapak); kecepatan tidak boleh menurunkan grade.",
        ],
      },
      {
        heading: "Pengecualian dan pemeriksaan",
        items: [
          "Muatan campuran besar yang datang sore hari dipilah kasar dan diamankan dari hujan malam itu, pilah halusnya dijadwalkan pagi berikutnya dan dicatat — tidak dibiarkan tercampur berhari-hari.",
          "Kontaminasi yang ditemukan pengepul dicatat per kategori dan dibahas di penilaian pekerja; kategori yang berulang kali dipotong diperketat patokan terimanya.",
          "Pemeriksaan mingguan: pemilik mengambil contoh satu karung per kategori utama dan memeriksa isinya bersama pekerja pilah.",
        ],
      },
    ],
  },
  {
    id: "papan-harga-beli-rosok",
    category: "Dokumen harga",
    title: "Papan Harga Beli Harian Rosok",
    purpose:
      "Harga beli per kilo yang terpampang dan diperbarui mengikuti harga pengepul, supaya penjual percaya dan margin lapak terjaga. Dokumen ini alat kerja Bab Peta Barang & Harga Pengepul dan Bab Timbang Transparan.",
    useWhen: "Diperbarui setiap harga pengepul berubah; dicek sebelum lapak buka. Harga beli dihitung dari worksheet Bab Peta Barang & Harga Pengepul (selisih bersih per jenis).",
    sections: [
      {
        heading: "Format papan harga {{nama_usaha}}",
        items: [
          "Berlaku tanggal: ____________  Jam buka: {{jam_operasional}}  WA: {{wa}}  Alamat: {{alamat}}",
          "Besi tebal: Rp____________/kg   Besi tipis/seng: Rp____________/kg   Kardus: Rp____________/kg   Kertas: Rp____________/kg",
          "Botol plastik bening: Rp____________/kg   Plastik keras: Rp____________/kg   Plastik lembaran: Rp____________/kg",
          "Aluminium: Rp____________/kg   Tembaga: Rp____________/kg   Kuningan: Rp____________/kg",
          "Botol kaca: Rp____________/kg/pcs   Lainnya (____________): Rp____________/kg",
          "Harga jemput bisa berbeda dari harga antar ke lapak, disampaikan sebelum penjemputan. Barang basah/kotor/tercampur dihargai grade bawah atau ditolak sesuai standar pilah.",
        ],
      },
      {
        heading: "Aturan harga",
        items: [
          "Harga beli dihitung dari harga pengepul terakhir yang terkonfirmasi dan bertanggal, dikurangi selisih aman dan ongkos per kilo lapak; jangan menyalin harga lapak lain atau harga internet.",
          "Perubahan harga diumumkan di papan dan status WA pada hari yang sama, sebelum pemasok datang; harga lama yang masih terpampang adalah janji yang harus ditepati hari itu.",
          "Harga yang sudah disepakati sebelum timbang tidak diubah sesudah barang tertimbang, termasuk bila harga pengepul berubah di tengah hari.",
          "Pekerja boleh menawar hanya dalam batas Rp____________/kg dari harga papan untuk kategori ____________; di luar itu hubungi pemilik.",
          "Harga di aplikasi Rosok diperbarui pada hari yang sama dengan papan; papan, aplikasi, dan nota tidak boleh berbeda harga.",
        ],
      },
      {
        heading: "Pemeriksaan dan arsip",
        items: [
          "Foto papan harga tiap kali berubah dan simpan bertanggal; arsip ini menjawab komplain harga minggu lalu.",
          "Harga pengepul patokan dicatat sumber dan tanggalnya di worksheet; harga patokan yang lebih tua dari ____________ hari wajib dicek ulang sebelum papan dipertahankan.",
          "Kategori yang selisih bersihnya negatif sesudah ongkos dikeluarkan dari papan sampai harga pengepul atau harga belinya masuk akal lagi, dan pemasok tetap diberi tahu alasannya.",
        ],
      },
    ],
  },
  {
    id: "catatan-modal-tunai-rosok",
    category: "Dokumen modal",
    title: "Catatan Modal Tunai & Pembelian Harian",
    purpose:
      "Modal tunai lapak terpantau: berapa keluar untuk beli barang, berapa kembali dari penjualan ke pengepul, dan berapa sisa untuk besok. Dokumen ini alat kerja Bab Lapak, Timbangan & Modal Tunai dan Bab Kas, Risiko, Keamanan & SDM Lapak.",
    useWhen: "Diisi setiap transaksi beli dan ditutup setiap akhir hari oleh penimbang/pemilik, diperiksa pemilik bila diisi pekerja.",
    sections: [
      {
        heading: "Catatan transaksi beli dan kas harian",
        items: [
          "Tanggal: ____________  Modal tunai awal hari: Rp____________  Penanggung jawab kas: ____________",
          "Jam | Penjual | Kategori barang | Berat (kg) | Harga/kg | Total bayar | No. nota.",
          "Total pembelian hari ini: Rp____________  Total kilo masuk: ________ kg  Penjualan ke pengepul masuk hari ini: Rp____________",
          "Pengeluaran lain: bensin jemput Rp________, ongkos angkut Rp________, karung/tali Rp________, upah Rp________, lain-lain Rp________.",
          "Suntikan modal pemilik: Rp____________  Pengambilan pemilik/gaji: Rp____________  Sisa modal tunai akhir hari: Rp____________",
          "Selisih kas yang tidak ketemu penyebabnya: Rp____________, dicatat apa adanya dan dibahas hari itu juga, tidak ditutup diam-diam.",
        ],
      },
      {
        heading: "Aturan modal",
        items: [
          "Modal beli, kas operasional, dan uang pribadi dipisahkan tempat dan catatannya; kekurangan modal dicatat sebagai suntikan, bukan diambil diam-diam.",
          "Pembelian besar di atas Rp____________ hanya bila harga pengepul dan jadwal jualnya sudah jelas (isi batas dari worksheet Bab Kas, Risiko, Keamanan & SDM Lapak).",
          "Stok menumpuk tanpa jadwal jual berarti pembelian kategori itu diperlambat sampai stok berkurang; modal yang terkunci di stok dicatat per kategori tiap akhir minggu.",
          "Modal tunai harian patokan: target kilo masuk ____________ kg x harga beli rata-rata Rp____________ = Rp____________ (isi dari worksheet Bab Lapak, Timbangan & Modal Tunai).",
          "Tempo pembayaran ke penjual hanya bila disepakati tertulis: nama, jumlah, tanggal janji bayar dicatat di halaman yang sama sampai lunas.",
        ],
      },
      {
        heading: "Penutup dan pemeriksaan",
        items: [
          "Akhir hari tiga angka harus nyambung: modal awal + penjualan masuk + suntikan − pembelian − pengeluaran − pengambilan = sisa modal akhir. Bila tidak nyambung, cari selisihnya sebelum lapak tutup.",
          "Rekap mingguan: kilo masuk, kilo terjual ke pengepul, selisih bersih per kilo, dan stok per kategori; bandingkan dengan target BEP dua label di worksheet Bab Target 90 Hari.",
          "Catatan disimpan minimal ____________ bulan dan bisa ditunjukkan ke pemasok/nasabah untuk transaksi mereka sendiri bila ada komplain.",
        ],
      },
    ],
  },
  {
    id: "sop-simpan-keselamatan-lapak",
    category: "SOP lapak",
    title: "SOP Simpan Barang & Keselamatan Lapak",
    purpose:
      "Lapak rapi, aman untuk pekerja dan penjual, dan stok terlindung dari hujan serta pencurian. Dokumen ini alat kerja Bab Lapak, Timbangan & Modal Tunai dan Bab Simpan, Padatkan & Jual ke Pengepul.",
    useWhen: "Checklist harian area lapak, saat menutup lapak, dan sebelum muatan berangkat ke pengepul. Alat: APD, pemadam sederhana, kotak P3K, kunci area logam, terpal.",
    sections: [
      {
        heading: "Penataan stok dan batas simpan",
        items: [
          "Karung dan bak pilah disusun per kategori-grade dengan label jenis dan tanggal; jalan masuk, area timbang, dan akses kendaraan selalu bebas tumpukan.",
          "Kardus dan kertas disimpan di area beratap/tertutup terpal, tidak menyentuh tanah basah dan tidak menempel dinding yang lembap.",
          "Logam bernilai tinggi, timbangan, alat potong, dan modal tunai disimpan terkunci saat lapak tutup; pemegang kunci utama ____________ dan cadangan ____________.",
          "Barang berat ditumpuk stabil dan rendah, tidak miring ke arah jalan atau tempat orang lewat; besi panjang diikat per bundel.",
          "Stok maksimum per jenis mengikuti worksheet Bab Simpan, Padatkan & Jual ke Pengepul; jenis yang mencapai batas dijadwalkan angkut dan pembeliannya diperlambat.",
          "Tumpukan kardus/plastik dijauhkan dari kompor, rokok, dan percikan alat potong; pemadam sederhana diletakkan di ____________ dan diketahui semua pekerja.",
        ],
      },
      {
        heading: "Keselamatan kerja",
        items: [
          "Sarung tangan dan sepatu tertutup dipakai saat pilah besi, seng, dan kaca; masker debu saat pilah kering berdebu; luka kecil langsung dibersihkan dan ditutup dari kotak P3K di ____________.",
          "Pekerjaan potong besi dan angkut berat tidak dikerjakan sendirian; angkat dengan kaki, bukan punggung, dan jangan mengangkat melebihi kemampuan berdua.",
          "Alat potong dan magnet disimpan di tempat tetap, tidak berserakan di tumpukan barang dan tidak ditinggalkan di area penjual.",
          "Area lapak dibersihkan dari paku, kaca pecah, dan tumpahan oli setiap tutup; genangan air di area stok dikeringkan supaya kardus tidak rusak dan pekerja tidak terpeleset.",
          "Anak kecil tidak bermain di area tumpukan dan timbangan; penjual menunggu di area terima, bukan di area pilah dan muat.",
          "Kecelakaan dan nyaris celaka dicatat: tanggal, kejadian, penyebab, perbaikan. Catatan ini masuk penilaian keselamatan pekerja.",
        ],
      },
      {
        heading: "Checklist tutup lapak",
        items: [
          "Stok per kategori terlabel, area timbang bersih, residu pilah sudah dibuang, terpal kardus/kertas terpasang.",
          "Logam bernilai, timbangan, alat potong, dan kas terkunci; rekap kas harian selesai dan selisih tercatat.",
          "Tidak ada sumber api menyala, kabel/listrik aman, gerbang/pagar terkunci, dan jadwal jemput/jual besok sudah dikonfirmasi lewat WA {{wa}}.",
          "Pemeriksaan mingguan pemilik: contoh karung per kategori, kondisi tumpukan, APD dan P3K lengkap, pemadam masih layak.",
        ],
      },
    ],
  },
  {
    id: "formulir-jual-pengepul",
    category: "Formulir",
    title: "Formulir Jual ke Pengepul & Selisih Timbangan",
    purpose:
      "Penjualan stok ke pengepul tercatat per kategori dan harga, dan selisih timbangan lapak vs pengepul bisa dievaluasi. Dokumen ini alat kerja Bab Simpan, Padatkan & Jual ke Pengepul dan Bab Target 90 Hari.",
    useWhen: "Diisi setiap pengiriman/penjualan stok ke pengepul besar, ditandatangani pengantar dan penerima bila pengepul bersedia.",
    sections: [
      {
        heading: "Data penjualan",
        items: [
          "Tanggal jual: ____________  Pengepul: __________________  Kendaraan/pengantar: __________________  Harga disepakati tanggal: ____________ via WA/lisan.",
          "Kategori-grade | Berat timbang lapak (kg) | Berat timbang pengepul (kg) | Selisih (kg/%) | Harga/kg | Total.",
          "Total penjualan: Rp____________  Biaya angkut: Rp____________  Potongan lain (sebutkan): Rp____________  Diterima bersih: Rp____________",
          "Pembayaran: tunai / transfer, tanggal diterima: ____________, diterima oleh: ____________, masuk catatan modal tunai tanggal: ____________.",
          "Kategori yang ditolak/dipotong pengepul dan alasannya: ________________________________________",
        ],
      },
      {
        heading: "Evaluasi selisih dan margin",
        items: [
          "Selisih berat per kategori dicatat persennya; selisih di atas ____________% atau berulang di kategori yang sama ditanyakan penyebabnya ke pengepul sebelum penjualan berikutnya.",
          "Selisih bersih per kilo penjualan ini: (diterima bersih − total harga beli stok yang terjual) / kilo terjual = Rp____________/kg; bandingkan dengan sisa rata-rata worksheet Bab Peta Barang & Harga Pengepul.",
          "Harga pengepul terakhir per kategori menjadi dasar papan harga beli berikutnya; papan dan aplikasi Rosok diperbarui hari yang sama.",
          "Kategori yang marginnya tipis sesudah biaya angkut dievaluasi: naikkan pilahan, cari pengepul lain, gabung muatan, atau kurangi pembelian kategori itu.",
        ],
      },
      {
        heading: "Aturan pengiriman",
        items: [
          "Muatan disusun per kategori terpisah, berat di bawah dan ringan di atas, barang tajam tidak menghadap keluar; stok ditimbang di lapak sebelum berangkat.",
          "Harga dan jadwal bongkar dikonfirmasi sebelum berangkat; perubahan harga di lokasi bongkar dicatat dan diputuskan pemilik, bukan pengantar sendiri.",
          "Formulir disimpan bersama catatan modal tunai minimal ____________ bulan sebagai bukti penjualan dan bahan review margin Bab Target 90 Hari.",
        ],
      },
    ],
  },
  {
    id: "formulir-nasabah-bank-sampah",
    category: "Formulir",
    title: "Formulir Nasabah Bank Sampah",
    purpose:
      "Warga yang menabung sampah tercatat saldo kilo dan rupiahnya, sehingga bank sampah berjalan transparan seperti tabungan. Dokumen ini alat kerja Bab Sumber Barang & Jemput Bola dan Bab Target 90 Hari.",
    useWhen: "Diisi saat warga mendaftar dan setiap setoran sampah ditimbang di {{nama_usaha}}.",
    sections: [
      {
        heading: "Data nasabah dan aturan main",
        items: [
          "Nama nasabah: __________________  Alamat: ________________________________  WA: __________________",
          "No. buku/kartu nasabah: ____________  Tanggal daftar: ____________  Petugas pendaftar: ____________",
          "Jadwal setoran: ____________  Lokasi setoran: {{alamat}}  Jam layanan: {{jam_operasional}}",
          "Harga setoran mengikuti papan harga beli {{nama_usaha}} pada tanggal setoran; barang basah/kotor/tercampur dihargai grade bawah atau diminta dipilah ulang, disampaikan sebelum ditimbang.",
          "Pembagian selisih harga jual ke pengepul untuk operasional bank sampah: ____________% / Rp____________ per kilo (tulis kesepakatannya, sampaikan ke nasabah sejak daftar).",
          "Penarikan saldo: minimal Rp____________, diajukan ____________ hari sebelumnya, dibayar tunai/transfer; saldo tidak ditahan di luar aturan ini.",
        ],
      },
      {
        heading: "Catatan setoran dan penarikan",
        items: [
          "Tanggal | Jenis sampah | Berat (kg) | Harga/kg hari itu | Nilai setoran | Saldo sesudah | Paraf petugas/nasabah.",
          "Penarikan: tanggal ____________, jumlah Rp____________, sisa saldo Rp____________, tanda tangan nasabah dan petugas.",
          "Saldo nasabah dibacakan/difoto ke WA nasabah setiap selesai setoran; buku/kartu nasabah dan catatan lapak isinya harus sama.",
          "Setoran yang ditolak dan alasannya dicatat singkat supaya nasabah tahu perbaikan untuk setoran berikutnya.",
        ],
      },
      {
        heading: "Pemeriksaan dan penutup",
        items: [
          "Rekap bulanan: total kilo setoran per jenis, total saldo nasabah beredar, total penarikan, dan penjualan stok bank sampah ke pengepul; saldo beredar adalah kewajiban lapak, bukan modal bebas.",
          "Stok titipan nasabah yang belum terjual dicatat terpisah dari stok beli putus lapak sampai dijual ke pengepul.",
          "Nasabah berhenti: saldo terakhir dibayarkan sesuai aturan, buku ditutup dan ditandatangani kedua pihak, data nasabah tidak dipakai untuk keperluan lain tanpa izin.",
          "Komplain saldo diselesaikan dengan membuka catatan setoran bersama nasabah; selisih yang terbukti salah diperbaiki dan dicatat perbaikannya.",
        ],
      },
    ],
  },
  {
    id: "script-wa-rosok",
    category: "Script WhatsApp",
    title: "Script WhatsApp Jemput Rosok, Harga & Komplain Timbangan",
    purpose:
      "Contoh pesan untuk menawarkan penjemputan ke bengkel/warung/warga, mengumumkan harga, dan merespons selisih timbangan. Dokumen ini alat kerja Bab Sumber Barang & Jemput Bola.",
    useWhen: "Dipakai saat penawaran jemput bola, pengumuman harga, konfirmasi rute, dan chat penjual/nasabah langganan.",
    sections: [
      {
        heading: "Penawaran jemput dan info harga",
        items: [
          "Halo Kak, saya dari {{nama_usaha}}. Kami beli rosok: besi, kardus, plastik, botol, dan logam campuran. Harga hari ini bisa saya kirimkan, dan untuk jumlah banyak kami bisa jemput ke lokasi area {{alamat}}. Boleh info barang yang mau dijual?",
          "Info harga: Harga beli {{nama_usaha}} per ____________ — besi tebal Rp________/kg, kardus Rp________/kg, botol plastik bening Rp________/kg. Lapak buka {{jam_operasional}}, WA {{wa}}. Harga mengikuti pengepul dan bisa berubah; harga pasti adalah harga papan pada hari transaksi.",
          "Konfirmasi jemput: Besok kami jemput jam ____________ ke ____________. Barang ditimbang di lokasi di depan Kakak dan langsung dibayar tunai/transfer. Harga jemput hari ini: ____________. Terima kasih Kak.",
          "Pengingat rute: Halo Kak, besok jadwal jemput area Kakak. Bila ada rosok yang mau dijual, boleh disiapkan terpilah supaya timbangnya cepat. Terima kasih.",
          "Perubahan harga: Mohon izin info, mulai hari ini harga beli ____________ berubah menjadi Rp________/kg mengikuti harga pengepul. Harga kategori lain tetap. Terima kasih pengertiannya Kak.",
        ],
      },
      {
        heading: "Nasabah bank sampah dan pemasok tetap",
        items: [
          "Jadwal setor: Halo Kak, setoran bank sampah {{nama_usaha}} besok jam ____________ di {{alamat}}. Mohon sampahnya terpilah dan kering supaya harganya maksimal. Terima kasih.",
          "Saldo sesudah setor: Terima kasih Kak, setoran hari ini ____________ kg senilai Rp____________. Saldo tabungan sampah Kakak sekarang Rp____________. Foto catatannya kami kirimkan menyusul.",
          "Pemasok berhenti lama tidak menjual: Halo Kak, lama tidak mampir. Bila ada rosok lagi kami siap jemput sesuai jadwal. Bila ada yang kurang berkenan dari layanan kami kemarin, boleh disampaikan supaya kami perbaiki.",
        ],
      },
      {
        heading: "Komplain timbangan/harga dan batas janji",
        items: [
          "Terima kasih sudah menyampaikan Kak. Timbangan kami bisa dicek ulang bersama di lapak, dan harga per kilo mengikuti papan harga hari transaksi. Boleh datang jam ____________, kami siapkan catatannya.",
          "Bila ada selisih hitung, kami perbaiki dan kekurangannya kami bayarkan. Catatan transaksinya kami buka untuk Kakak.",
          "Komplain dicatat: tanggal, penjual, kategori, masalah, penyelesaian — timbangan yang sering dikomplain wajib diuji ulang/diganti, bukan dibela.",
          "Batas janji: jangan menjanjikan harga minggu depan, jangan menerima barang mencurigakan lewat chat, dan jangan menjanjikan jemput di luar rute/minimal kilo tanpa persetujuan pemilik.",
        ],
      },
    ],
  },
  {
    id: "uraian-tugas-rosok",
    category: "SDM lapak",
    title: "Uraian Tugas & Pembagian Peran Agen Rosok & Bank Sampah",
    purpose:
      "Pembagian peran lapak yang jelas: siapa menentukan harga, siapa memilah, siapa menjemput, dan siapa mencatat nasabah. Dokumen ini alat kerja Bab Kas, Risiko, Keamanan & SDM Lapak.",
    useWhen: "Dibaca dan ditandatangani saat pekerja mulai, ditempel ringkasannya di lapak {{nama_usaha}}.",
    sections: [
      {
        heading: "Peran dan tugas utama",
        items: [
          "Pemilik / penimbang utama: menentukan harga beli per jenis dari harga pengepul, memegang modal tunai, menimbang dan membayar penjual, memutuskan kapan menjual ke pengepul, dan memeriksa rekap kas harian.",
          "Pekerja pilah: memilah barang per kategori dan grade, memisahkan kontaminasi, memadatkan kardus/plastik, memberi label stok, dan menjaga stok per jenis tidak tercampur lagi.",
          "Pekerja angkut & jemput: menjalankan rute jemput ke bengkel/warung/warga sesuai jadwal, menimbang di lokasi bila ditugaskan, memuat barang ke kendaraan, dan membantu bongkar muat penjualan ke pengepul.",
          "Admin bank sampah (bila ada): mencatat setoran nasabah, saldo tabungan sampah, jadwal penimbangan warga, dan mengirim foto saldo ke WA nasabah.",
          "Satu orang boleh merangkap peran pada lapak kecil, tetapi pemegang kas dan pemeriksa kas sebaiknya tidak orang yang sama pada hari yang sama.",
        ],
      },
      {
        heading: "Batas wewenang dan aturan yang tidak boleh dilanggar",
        items: [
          "Pekerja tidak membeli barang atas nama lapak di luar harga papan, di luar batas tawar Rp____________/kg, dan tidak menerima barang yang asal-usulnya mencurigakan — menolak barang seperti itu dilindungi pemilik.",
          "Pekerja tidak mengubah harga papan, harga di aplikasi Rosok, dan saldo nasabah tanpa persetujuan pemilik; perubahan dicatat tanggal dan alasannya.",
          "Modal tunai, kunci area logam, dan kunci lapak hanya dipegang nama yang tertulis di SOP Simpan Barang & Keselamatan Lapak.",
          "Jam lapak {{jam_operasional}}; rute jemput terjadwal per area pada hari ____________ pukul ____________ supaya lapak tidak kosong saat penjual datang. Hari penjualan ke pengepul semua pekerja masuk lebih awal pukul ____________.",
          "Pekerjaan potong besi dan angkut berat tidak dikerjakan sendirian; APD dipakai sesuai SOP keselamatan, tanpa pengecualian karena terburu-buru.",
        ],
      },
      {
        heading: "Serah terima harian antarperan",
        items: [
          "Penimbang menyerahkan ke pekerja pilah: daftar barang masuk hari itu per kategori yang belum terpilah.",
          "Pekerja pilah menyerahkan ke pemilik: stok terpilah berlabel dan kategori yang mencapai stok maksimum.",
          "Pekerja jemput menyerahkan: nota jemput, kilo per titik, bensin/ongkos trip, dan pemasok yang berhenti menjual beserta alasannya.",
          "Admin bank sampah menyerahkan: setoran hari itu, saldo beredar terbaru, dan penarikan yang harus disiapkan.",
          "Nama pekerja: ____________  Peran: ____________  Tanggal mulai: ____________  Tanda tangan pekerja dan pemilik: ____________",
        ],
      },
    ],
  },
  {
    id: "jadwal-upah-rosok",
    category: "SDM lapak",
    title: "Jadwal Kerja, Upah & Bonus Agen Rosok & Bank Sampah",
    purpose:
      "Jadwal, dasar upah, dan bonus pekerja lapak yang tertulis dan nyambung ke hitungan usaha, bukan sekadar kesepakatan lisan. Dokumen ini alat kerja Bab Kas, Risiko, Keamanan & SDM Lapak.",
    useWhen: "Diisi sebelum pekerja mulai dan ditinjau tiap perubahan volume, harga, atau peran di {{nama_usaha}}.",
    sections: [
      {
        heading: "Jadwal dan kehadiran",
        items: [
          "Jam lapak {{jam_operasional}}; rute jemput per area hari ____________ pukul ____________; hari muat penjualan ke pengepul masuk pukul ____________.",
          "Hari libur pekerja: ____________; pengganti saat pekerja izin/sakit: ____________; lapak tidak ditinggal kosong pada jam buka tanpa pemberitahuan ke pemilik.",
          "Kehadiran dicatat per hari beserta kilo masuk dan kilo terpilah bersih hari itu; catatan ini dasar upah dan bonus, bukan ingatan.",
          "Pekerjaan potong besi dan angkut berat diatur berpasangan; jadwal pasangan kerja berisiko ditulis di papan lapak.",
        ],
      },
      {
        heading: "Dasar upah dan kaitannya ke hitungan usaha",
        items: [
          "Dasar upah pekerja (pilih satu dan tulis): harian Rp____________ / per kilo terpilah bersih Rp____________ / harian + bonus muat pengepul.",
          "Upah per kilo pilah hanya untuk hasil pilah yang bersih per grade dan lolos pemeriksaan contoh karung, supaya kecepatan tidak menurunkan harga jual ke pengepul.",
          "Kaitan worksheet: upah pekerja tetap masuk biaya tetap pada BEP Bab Lapak, Timbangan & Modal Tunai; upah per kilo pilah masuk ongkos per kilo pada selisih bersih Bab Peta Barang & Harga Pengepul. Tulis pilihanmu di sini supaya tidak terhitung dua kali atau hilang dari keduanya: ____________",
          "Uang makan dan bensin jemput: Rp____________ per hari/rute, dicatat terpisah dari modal tunai pembelian barang dan dibuktikan nota/odometer bila ada.",
          "Pembayaran upah: harian sesudah rekap kas / mingguan hari ____________, tunai/transfer, dicatat tanda terimanya. Keterlambatan upah diberitahukan sebelum hari bayar, bukan sesudah ditagih.",
          "Kasbon pekerja dicatat: tanggal, jumlah, potongan per pembayaran; total kasbon tidak melebihi ____________ kali upah mingguan tanpa persetujuan pemilik.",
        ],
      },
      {
        heading: "Bonus dan peninjauan",
        items: [
          "Bonus dari ukuran yang bisa dicek: kilo terpilah bersih mencapai target ____________ kg/hari, selisih timbangan dengan pengepul di bawah ____________%, tidak ada kecelakaan kerja, dan tidak ada komplain timbangan dari penjual.",
          "Besar bonus: Rp____________ per ____________, dibayar bersama upah periode ____________, dihitung dari catatan kehadiran, formulir jual pengepul, dan catatan komplain.",
          "Bonus tidak dibayar dari mengorbankan keselamatan atau menerima barang mencurigakan; pelanggaran dua hal itu membatalkan bonus periode berjalan.",
          "Upah dan bonus ditinjau bila volume, harga pengepul, atau peran berubah besar; perubahan ditulis dan disepakati sebelum berlaku, tidak berlaku surut.",
        ],
      },
    ],
  },
  {
    id: "pelatihan-penilaian-serah-terima-rosok",
    category: "SDM lapak",
    title: "Checklist Pelatihan, Penilaian & Serah Terima Agen Rosok & Bank Sampah",
    purpose:
      "Pekerja baru dilatih sampai bisa bekerja aman dan jujur di timbangan, dinilai dari ukuran nyata, dan serah terima rapi bila berhenti. Dokumen ini alat kerja Bab Kas, Risiko, Keamanan & SDM Lapak.",
    useWhen: "Dipakai minggu pertama pekerja baru, penilaian berkala, dan hari terakhir pekerja di {{nama_usaha}}.",
    sections: [
      {
        heading: "Pelatihan pekerja baru",
        items: [
          "Standar Pilah Rosok per Kategori: grade besi, plastik, kardus, botol, dan logam campuran, kontaminasi yang menurunkan harga, dan foto contoh grade di area pilah.",
          "SOP Terima & Timbang Barang Rosok: timbang di depan penjual, sebutkan berat dan harga, nota beli, tara wadah, dan pertanyaan asal barang yang mencurigakan.",
          "SOP Simpan Barang & Keselamatan Lapak: APD, cara memotong dan mengangkat besi berpasangan, penataan stok jauh dari sumber api, letak pemadam dan P3K.",
          "Papan Harga Beli Harian: cara membaca harga per jenis, batas pekerja boleh menawar, dan kewajiban memperbarui aplikasi Rosok pada hari yang sama.",
          "Formulir Nasabah Bank Sampah dan cara mencatat setoran serta saldo warga bila lapak melayani bank sampah.",
          "Pekerja baru didampingi ____________ hari dan hanya menimbang sendiri sesudah lulus uji: pilah contoh muatan, timbang lima transaksi didampingi, dan menyebutkan daftar barang yang wajib ditolak.",
        ],
      },
      {
        heading: "Penilaian berkala",
        items: [
          "Kilo terpilah bersih per hari dan persentase kontaminasi yang ditemukan pengepul pada kategori yang dipilahnya.",
          "Selisih timbangan lapak vs pengepul pada penjualan yang dibantu memuatnya, dan ketepatan catatan nota/kas yang diisinya.",
          "Kecelakaan/nyaris celaka dan kepatuhan memakai APD; pelanggaran keselamatan dinilai lebih berat daripada target kilo yang meleset.",
          "Komplain penjual soal timbangan/harga, ketepatan jam masuk, dan kerapian area kerja yang menjadi tanggung jawabnya.",
          "Hasil penilaian dibahas bersama pekerja: yang sudah baik, yang harus diperbaiki, target periode berikutnya, dan kaitannya ke bonus dokumen Jadwal Kerja, Upah & Bonus.",
        ],
      },
      {
        heading: "Serah terima bila pekerja berhenti",
        items: [
          "Stok per jenis dihitung/ditimbang bersama, termasuk barang titipan nasabah bank sampah dan saldonya; hasil hitung ditandatangani kedua pihak.",
          "Modal tunai dan catatan pembelian harian direkap dan diserahkan; utang/piutang dan kasbon pekerja dicatat apa adanya dan disepakati penyelesaiannya.",
          "Kunci lapak/gudang, timbangan, alat potong, APD, dan perlengkapan lain yang pernah diserahkan dikembalikan dan dicek kondisinya.",
          "Upah dan bonus terakhir dihitung dari catatan kehadiran dan kilo terpilah, dibayar tanggal ____________, dicatat tanda terimanya.",
          "Akses aplikasi Rosok dan grup WA lapak dicabut/diganti kata sandinya pada hari terakhir; data nasabah dan pemasok tetap milik usaha dan tidak dibawa pergi.",
          "Nama pekerja: ____________  Tanggal berhenti: ____________  Tanda tangan pekerja dan pemilik: ____________",
        ],
      },
    ],
  },
];
