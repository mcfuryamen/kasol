/* DRAF 12 dokumen SOP/template Laundry Kiloan yang DITEBALKAN —
   siap builder, BELUM terpasang ke app. Id, kategori, dan judul
   persis dokumen existing blueprint-templates.ts entri
   "laundry-kiloan" (9 dokumen inti) + 3 dokumen SDM generator
   hrDocuments() (uraian-tugas-laundry, jadwal-upah-laundry,
   pelatihan-penilaian-serah-terima-laundry), supaya rujukan
   documents per bab di laundry-content.draft.ts tidak berubah.
   Penebalan mengikuti audit SOP: tiap dokumen 3 section dengan
   pemicu/urutan, standar lolos-gagal, pengecualian/eskalasi, dan
   catatan hasil; placeholder personalisasi existing saja
   ({{nama_usaha}}, {{wa}}, {{alamat}}, {{jam_operasional}}) +
   isian ____ untuk standar usaha sendiri yang diisi dari
   worksheet. Builder: ganti documents laundry-kiloan di
   blueprint-templates.ts dengan array ini dan pastikan dokumen
   SDM hasil generator tidak dobel tampil untuk slug ini. */

import type { TemplateDocument } from "./blueprint-templates";

export const LAUNDRY_TEMPLATE_DOCUMENTS: TemplateDocument[] = [
  {
    id: "sop-terima-timbang-laundry",
    category: "SOP penerimaan",
    title: "SOP Terima, Timbang & Catat Pakaian",
    purpose: "Setiap order masuk tercatat berat, jumlah potong, dan kondisinya sejak di meja terima, supaya tidak ada sengketa saat pakaian diambil. Dirujuk Bab Penerimaan & Penandaan; standar harga dan garansi diisi dari worksheet Bab Paket Layanan & Harga.",
    useWhen: "Dipakai setiap pelanggan datang atau order antar-jemput diterima di {{nama_usaha}}, {{jam_operasional}}.",
    sections: [
      {
        heading: "Urutan terima order",
        items: [
          "Sapa pelanggan atas nama {{nama_usaha}}, tanyakan layanan: kiloan reguler / ekspres / satuan, dan target selesai. Ekspres hanya diterima sebelum jam batas ____; sesudah itu tawarkan janji besok dengan sopan.",
          "Timbang kiloan di depan pelanggan dan sebutkan beratnya dengan jelas. Hitung potong di depan pelanggan untuk order satuan dan pakaian bernilai.",
          "Periksa kantong, noda berat, kancing lepas, sobekan, dan kerusakan lama; sampaikan dan catat sebelum masuk proses. Barang tertinggal di kantong dicatat dan dikembalikan/dikonfirmasi ke pelanggan.",
          "Pisahkan pakaian yang tidak bisa dicuci kiloan (jas, gaun, bahan khusus) ke layanan satuan dengan persetujuan harga di tempat.",
          "Beri tag/identitas yang sama pada pakaian, keranjang, dan nota: nama, tanggal masuk, nomor nota. Pakaian kecil masuk kantong jaring per pelanggan.",
          "Terbitkan nota dari aplikasi Laundry dan sampaikan estimasi selesai, total, status bayar, aturan pengambilan, dan batas simpan pakaian selesai ____ hari.",
        ],
      },
      {
        heading: "Yang wajib tercatat",
        items: [
          "Nama pelanggan: __________________  WA: __________________  Tanggal masuk: ____________",
          "Berat: ________ kg / Jumlah potong: ________  Layanan: __________________  Estimasi selesai: ____________",
          "Kondisi khusus: noda ________, rusak ________, barang tertinggal di kantong ________.",
          "Permintaan khusus: tanpa parfum / lipat / gantung / deterjen khusus: __________________",
          "Total: Rp____________  Bayar: lunas / DP Rp____________ / saat ambil. Petugas terima: ____________",
        ],
      },
      {
        heading: "Pengecualian & eskalasi",
        items: [
          "Pelanggan mempersoalkan berat: timbang ulang di depan pelanggan dengan timbangan yang sama; bila selisih karena pakaian basah, jelaskan aturan timbang yang tertulis di papan harga.",
          "Pakaian bernilai tinggi atau bermasalah: foto kondisi seizin pelanggan, arahkan ke satuan, dan catat persetujuan harganya. Ragu soal bahan: tanyakan pemilik/kasir utama sebelum menerima.",
          "Order antar-jemput: berat dan total dikonfirmasi lewat WA sesudah ditimbang, sebelum cuci dimulai. Belum ada konfirmasi, cucian belum diproses.",
          "Catatan hasil: order masuk hari ini ________ kg, order ekspres ________, komplain di meja terima ________. Dicocokkan dengan rekap harian pemilik.",
        ],
      },
    ],
  },
  {
    id: "sop-sortir-laundry",
    category: "SOP sortir",
    title: "SOP Sortir Warna, Bahan & Noda",
    purpose: "Mencegah pakaian luntur, rusak, atau tertukar sejak sebelum masuk mesin: sortir adalah tahap yang menentukan hasil akhir laundry kiloan. Dirujuk Bab Alur Cuci, Kering & Setrika.",
    useWhen: "Dipakai untuk setiap order sebelum pencucian, tanpa kecuali.",
    sections: [
      {
        heading: "Kelompok sortir",
        items: [
          "Pisahkan putih, warna terang, dan warna gelap/berisiko luntur; pakaian baru berwarna pekat dicuci terpisah. Uji luntur di bagian tersembunyi bila ragu.",
          "Pisahkan bahan halus, berenda, dan yang mudah melar ke kantong cuci khusus.",
          "Pakaian dalam dan kaus kaki dimasukkan kantong jaring per pelanggan supaya tidak hilang di mesin.",
          "Handuk, seprai, dan pakaian sangat kotor dipisahkan dari pakaian harian ringan.",
          "Satu pelanggan satu keranjang/label selama proses; pakaian antar pelanggan tidak dicampur tanpa label pemisah yang jelas. Identitas pemilik mengikuti pakaian ke tahap berikutnya.",
        ],
      },
      {
        heading: "Penanganan noda",
        items: [
          "Noda yang ditunjuk pelanggan diberi tanda dan perlakuan awal sesuai jenis noda sebelum cuci utama: minyak/lemak, tinta, karat, getah, dan noda makanan perlakuannya beda.",
          "Noda lama/berkarat/getah disampaikan peluang hasilnya ke pelanggan; tidak dijanjikan hilang sempurna.",
          "Pakaian bernoda minyak/oli berat dipisahkan agar tidak mengotori cucian lain dan mesin.",
          "Ritsleting ditutup, pakaian bersablon dibalik, dan benda tajam/koin yang tertinggal dikeluarkan dan dicatat.",
        ],
      },
      {
        heading: "Standar lolos & catatan",
        items: [
          "Lolos sortir bila: kelompok warna/bahan jelas, noda bertanda, kantong jaring terpasang, label keranjang cocok dengan nota.",
          "Pakaian yang bahannya tidak dikenal atau rawan rusak ditahan dan ditanyakan ke pemilik/kasir utama, tidak ditebak masuk mesin.",
          "Catat muatan sortir hari ini: ________ muatan, pakaian ditahan/ditanyakan ________ potong, alasan: __________________",
          "Pakaian yang sangat kotor atau berbau menyengat (misalnya bekas banjir atau muntah) dipisah, dibilas awal, dan tidak dicampur pakaian harian; bila perlu persetujuan pelanggan untuk biaya tambahan disampaikan sebelum diproses.",
          "Hasil sortir yang meragukan ditunjukkan ke petugas senior sebelum mesin jalan. Memperbaiki sortir lima menit jauh lebih murah daripada mengganti pakaian luntur.",
        ],
      },
    ],
  },
  {
    id: "sop-cuci-kering-setrika",
    category: "SOP proses",
    title: "SOP Cuci, Kering & Setrika",
    purpose: "Standar proses tiap tahap supaya hasil bersih, wangi, dan rapi konsisten, serta pakaian tidak rusak karena suhu atau deterjen berlebihan. Dirujuk Bab Alur Cuci, Kering & Setrika; dosis diisi dari worksheet bab itu dan biaya per kilo Bab Mesin, Modal & Biaya per Kilo.",
    useWhen: "Dipakai operator di setiap muatan mesin dan meja setrika.",
    sections: [
      {
        heading: "Cuci & kering",
        items: [
          "Muatan mesin mengikuti kapasitas efektif ________ kg: tidak diisi penuh sesak, pakaian harus bisa berputar bebas.",
          "Deterjen ditakar ________ ml dan pelembut ________ ml per muatan dengan takaran yang sama, bukan dituang kira-kira. Dosis ini standar {{nama_usaha}} hasil uji; mengubahnya dicatat alasannya.",
          "Program cuci dipilih per kelompok bahan; bahan halus memakai putaran lembut, pakaian sangat kotor program lebih lama.",
          "Antrean mesin mengikuti janji selesai: ekspres sebelum jam batas didahulukan, reguler urut tanggal janji. Papan antrean diperbarui tiap tahap berubah.",
          "Pengeringan sampai kering merata; pakaian lembap tidak lanjut ke setrika dan packing.",
          "Pakaian yang masih bernoda sesudah cuci diproses ulang sekali dan dicatat, bukan langsung disetrika.",
        ],
      },
      {
        heading: "Setrika & finishing",
        items: [
          "Suhu setrika disesuaikan bahan; bahan sintetis dan sablon tidak disetrika panas langsung. Boiler setrika uap dipakai mengikuti petunjuk alat.",
          "Kemeja dan pakaian kerja digantung/dilipat rapi sesuai permintaan di nota dan standar {{nama_usaha}}.",
          "Parfum laundry disemprotkan merata secukupnya; pelanggan yang minta tanpa parfum dicatat di label dan dipatuhi.",
          "Cek akhir: bersih, kering, tidak bau apek, jumlah potong cocok dengan catatan terima, tidak ada pakaian pelanggan lain terselip. Yang gagal cek kembali ke tahap yang benar.",
        ],
      },
      {
        heading: "Gangguan & catatan",
        items: [
          "Mesin berhenti/air mati/gas habis: catat jam dan muatan terdampak, kabari pemilik, dan hubungi pelanggan yang janjinya bergeser sebelum mereka datang.",
          "Catat hasil shift: kilo selesai ________, muatan ________, cuci ulang ________ potong, pakaian bermasalah ________. Angka ini masuk penilaian shift dan KPI mingguan.",
          "Muatan yang gagal kering merata dikeringkan ulang sebelum setrika; jangan menaikkan suhu setrika untuk menutupi pakaian lembap karena hasilnya bau apek di dalam plastik.",
          "Deterjen, pelembut, dan parfum yang hampir habis dilaporkan ke pemilik di shift yang sama, bukan saat jerigen benar-benar kosong di tengah antrean ekspres.",
        ],
      },
    ],
  },
  {
    id: "sop-packing-rak-siap-ambil",
    category: "SOP packing",
    title: "SOP Packing, Label & Rak Siap Ambil",
    purpose: "Pakaian selesai terkemas rapi, berlabel jelas, dan mudah ditemukan di rak saat pelanggan datang mengambil. Dirujuk Bab Packing, Rak & Serah Terima.",
    useWhen: "Dipakai setiap order selesai disetrika di {{nama_usaha}}.",
    sections: [
      {
        heading: "Packing & label",
        items: [
          "Pakaian yang lolos cek kualitas dilipat seragam, disusun per jenis, dan dimasukkan plastik packing bersih. Pakaian belum lolos cek tidak dipacking.",
          "Label luar berisi nama pelanggan, tanggal masuk, tanggal selesai, berat/jumlah, dan status bayar; terbaca tanpa membuka plastik.",
          "Order satuan bernilai (jas, bed cover, gaun) dikemas terpisah dengan label nama yang sama.",
          "Foto hasil packing untuk order bermasalah/bernilai bila diperlukan sebagai bukti kondisi.",
        ],
      },
      {
        heading: "Rak siap ambil",
        items: [
          "Rak disusun per tanggal selesai / abjad nama (pilih satu: ____________); satu sistem saja, semua petugas memakai sistem yang sama. Siap ambil, belum selesai, dan bermasalah dipisah tempatnya.",
          "Pelanggan diberi tahu lewat WA saat pakaian siap, beserta total yang harus dibayar bila belum lunas.",
          "Pakaian selesai yang belum diambil lebih dari ________ hari diingatkan kembali lewat WA; batas simpan ____ hari sesuai aturan yang disampaikan di nota pertama.",
          "Hitung pakaian siap ambil tiap ____________ dan cocokkan dengan catatan aplikasi; selisih ditelusuri hari itu juga.",
          "Pakaian siap ambil yang plastiknya sobek atau labelnya lepas dikemas dan dilabeli ulang dari catatan nota sebelum pelanggan datang, bukan di depan antrean pengambilan.",
          "Area rak dijaga kering dan jauh dari bahan kimia serta pakaian kotor, supaya pakaian bersih tidak menyerap bau dan lembap selama menunggu diambil.",
        ],
      },
      {
        heading: "Serah terima",
        items: [
          "Cocokkan nota/label dengan nama pengambil sebelum menyerahkan; pengambil bukan pemilik dicatat namanya dan hubungannya.",
          "Sebutkan jumlah kantong dan total bayar; sediakan tunai dan QRIS. Pengambilan dicatat: tanggal, nama pengambil, pelunasan, petugas.",
          "Komplain di tempat didengarkan, dicatat di Catatan Pakaian Bermasalah, dan tindak lanjutnya disampaikan hari itu juga, tidak dibantah di depan pelanggan lain.",
        ],
      },
    ],
  },
  {
    id: "sop-antar-jemput-laundry",
    category: "SOP antar-jemput",
    title: "SOP Antar-Jemput Cucian",
    purpose: "Mengatur jemput dan antar pakaian pelanggan sekitar lokasi tanpa tertukar, terlambat, atau biaya antar yang tidak jelas. Dirujuk Bab Antar-Jemput & Pelanggan Berulang; radius dan tarif diisi dari worksheet Bab Paket Layanan & Harga.",
    useWhen: "Dipakai untuk order WhatsApp antar-jemput di radius layanan {{nama_usaha}} ({{alamat}}).",
    sections: [
      {
        heading: "Jemput cucian",
        items: [
          "Konfirmasi alamat, patokan, jumlah kantong, layanan, dan jam jemput lewat WA sebelum berangkat, mengikuti jadwal rute per area: __________________",
          "Di lokasi, sebutkan nama pelanggan dan layanan; kantong diberi label nama sebelum masuk kendaraan. Cucian kotor dan pakaian bersih memakai wadah terpisah.",
          "Berat dan total dikonfirmasi lewat WA sesudah ditimbang di laundry, sebelum proses cuci dimulai.",
          "Biaya antar-jemput disampaikan di awal: gratis minimal ________ kg radius ________ km / Rp____________ per antar di luar itu.",
        ],
      },
      {
        heading: "Antar pakaian selesai",
        items: [
          "Cek label nama dan status bayar sebelum berangkat; bawa uang kembalian/QRIS bila pembayaran saat antar.",
          "Serahkan ke pelanggan/orang yang ditunjuk, sebutkan jumlah kantong, dan minta konfirmasi penerimaan. Catat nama penerima dan pelunasan.",
          "Pelanggan tidak di tempat: hubungi WA, pakaian tidak ditinggalkan tanpa persetujuan dan foto bukti titip.",
          "Rute antar digabung per area dan jam supaya biaya bensin tidak memakan margin kiloan; meja penerimaan tidak kosong selama rute berjalan.",
        ],
      },
      {
        heading: "Catatan rute",
        items: [
          "Catat per rute: titik jemput ________, kilo jemput ________, titik antar ________, kilo antar ________, ongkos antar terkumpul Rp____________.",
          "Rute yang selalu sepi dilaporkan ke pemilik untuk digabung/dijadwal ulang. Keluhan antar-jemput dicatat dan ditindaklanjuti hari itu juga.",
          "Kendaraan dan wadah antar dibersihkan berkala; pakaian bersih tidak diantar dengan wadah yang baru dipakai membawa cucian sangat kotor tanpa dibersihkan dulu.",
          "Bila alamat tidak ditemukan atau pelanggan tidak bisa dihubungi, petugas kembali ke toko dan mencatatnya; cucian tidak dititipkan ke orang yang tidak dikenal.",
        ],
      },
    ],
  },
  {
    id: "formulir-pelanggan-member-laundry",
    category: "Formulir",
    title: "Formulir Pelanggan & Member Laundry",
    purpose: "Mencatat data pelanggan rutin dan ketentuan member supaya layanan, harga khusus, dan preferensi parfum/setrika tidak mengandalkan ingatan petugas. Dirujuk Bab Pasar & Radius Layanan, Paket Layanan & Harga, dan Antar-Jemput & Pelanggan Berulang.",
    useWhen: "Diisi saat pelanggan pertama kali menjadi pelanggan rutin/member di {{nama_usaha}}.",
    sections: [
      {
        heading: "Data pelanggan",
        items: [
          "Nama: __________________  WA: __________________  Alamat: ________________________________",
          "Layanan langganan: kiloan reguler / ekspres / satuan. Preferensi: parfum ____________, lipat/gantung ____________.",
          "Catatan khusus: alergi deterjen/parfum, pakaian tertentu selalu satuan, lainnya: ____________",
          "Antar-jemput: ya/tidak, patokan alamat: ____________________________________________  Jadwal order biasanya: ____________",
        ],
      },
      {
        heading: "Ketentuan member (isi sesuai programmu)",
        items: [
          "Paket member: ________ kg seharga Rp____________, berlaku ________ hari/bulan sejak ____________. Harga member sudah dicek terhadap HPP per kilo, bukan asal diskon.",
          "Sisa kuota dicatat setiap order: tanggal, kilo dipakai, sisa kuota, petugas. Pelanggan boleh meminta catatan sisanya kapan pun.",
          "Kuota habis/kedaluwarsa diingatkan lewat WA sebelum order berikutnya diproses dengan harga normal.",
          "Harga member tidak berlaku untuk layanan satuan/ekspres kecuali ditulis di sini: ____________",
        ],
      },
      {
        heading: "Aturan isi & pemeriksaan",
        items: [
          "Formulir diisi petugas bersama pelanggan; data WA dicek dengan mengirim pesan konfirmasi ke nomor itu.",
          "Perubahan alamat/preferensi dicoret, ditulis baru, dan diberi tanggal; tidak menghapus catatan lama.",
          "Pemilik memeriksa daftar member aktif tiap bulan: kuota berjalan, yang kedaluwarsa, dan pelanggan rutin yang lama tidak order untuk disapa kembali.",
          "Data pelanggan hanya dipakai untuk layanan laundry dan pengingat order/member; tidak dibagikan ke pihak lain tanpa izin pelanggan.",
          "Pelanggan yang meminta datanya diubah atau dihapus dilayani dan dicatat tanggalnya, sambil menyelesaikan kuota/piutang yang masih berjalan secara jelas.",
        ],
      },
    ],
  },
  {
    id: "perawatan-mesin-utilitas-laundry",
    category: "Dokumen perawatan",
    title: "Checklist Perawatan Mesin & Utilitas Laundry",
    purpose: "Menjaga mesin cuci, pengering, setrika uap, dan air tetap siap kerja; kerusakan kecil ketahuan sebelum menghentikan operasional. Dirujuk Bab Lokasi, Air & Listrik; Mesin, Modal & Biaya per Kilo; dan Perawatan Mesin & Pengendalian Biaya. Biaya utilitas per kilo diisi dari worksheet bab terakhir.",
    useWhen: "Checklist harian ringan dan perawatan berkala mingguan/bulanan di {{nama_usaha}}.",
    sections: [
      {
        heading: "Harian",
        items: [
          "Bersihkan filter serat pengering dan karet pintu mesin cuci dari sisa kotoran.",
          "Cek tandon dan aliran air; catat bila air keruh, kecil, atau mati, dan muatan yang terdampak.",
          "Lap meja sortir/setrika, kosongkan keranjang pakaian bermasalah, dan rapikan area terima.",
          "Catat kilo cucian hari ini ________ kg dan pemakaian listrik/air/gas bila meter bisa dibaca: __________________",
        ],
      },
      {
        heading: "Berkala",
        items: [
          "Mingguan: bersihkan dispenser deterjen, cek selang dan sambungan air dari rembes, cek kabel setrika, selang dan regulator gas.",
          "Bulanan: servis ringan mesin cuci/pengering, bersihkan filter air, cek tabung/boiler setrika uap sesuai petunjuk alat. Boiler bertekanan hanya ditangani teknisi yang paham.",
          "Tabung gas nonsubsidi disimpan tegak jauh dari sumber api; usaha laundry tidak memakai LPG 3 kg bersubsidi.",
          "Stok minimum bahan dicek: deterjen ________, parfum ________, plastik ________, label ________. Pesan ulang saat menyentuh stok minimum.",
        ],
      },
      {
        heading: "Kerusakan & biaya",
        items: [
          "Setiap kerusakan dicatat: tanggal, alat, gejala, tindakan, biaya, dan teknisi yang menangani. Catatan dipakai memutuskan servis vs ganti mesin.",
          "Suku cadang kritis dan nomor teknisi langganan ditempel di area mesin: __________________",
          "Biaya utilitas bulan ini: listrik Rp____________ + air Rp____________ + gas Rp____________, dibagi kilo selesai ________ kg = Rp____________/kg. Bandingkan dengan bulan lalu dan anggaran HPP.",
          "Kenaikan biaya per kilo ditelusuri sebabnya satu per satu: muatan setengah kosong, dosis berlebih, kebocoran, tarif berubah, atau kilo selesai yang turun. Jangan langsung menaikkan harga sebelum sebabnya ketahuan.",
          "Perawatan yang tertunda karena order ramai dijadwalkan ulang tertulis minggu itu juga, bukan dihapus dari jadwal.",
        ],
      },
    ],
  },
  {
    id: "catatan-pakaian-bermasalah",
    category: "Dokumen komplain",
    title: "Catatan Pakaian Tertukar, Hilang & Rusak",
    purpose: "Menangani masalah paling sensitif di laundry dengan catatan yang rapi dan penyelesaian yang jelas ke pelanggan. Dirujuk Bab Penerimaan & Penandaan, Packing Rak & Serah Terima, dan Target 90 Hari. Batas ganti rugi diisi dari worksheet Bab Paket Layanan & Harga.",
    useWhen: "Diisi setiap ada pakaian tertukar, hilang, rusak, atau komplain hasil cucian di {{nama_usaha}}.",
    sections: [
      {
        heading: "Format catatan",
        items: [
          "Tanggal order: ____________  Pelanggan: __________________  WA: __________________  Nomor nota: ____________",
          "Pakaian bermasalah: jenis, warna, merek/ciri: ______________________________________",
          "Masalah: tertukar / hilang / rusak / luntur / noda tidak hilang / terlambat: ____________",
          "Kondisi awal yang tercatat di meja terima: ______________________________________",
          "Hasil penelusuran: cek rak, keranjang sortir, mesin, dan order tanggal yang sama: ____________",
          "Penyelesaian: ditemukan & dikembalikan / cuci ulang gratis / ganti rugi Rp____________ / lainnya: ____________, disampaikan tertulis ke pelanggan tanggal ____________.",
        ],
      },
      {
        heading: "Penelusuran & batas tanggung jawab",
        items: [
          "Penelusuran dilakukan hari komplain diterima; pelanggan dikabari hasilnya pada jam yang dijanjikan: ____________, walau belum ditemukan.",
          "Ketentuan ganti rugi yang berlaku di {{nama_usaha}} disampaikan tertulis ke pelanggan sesuai aturan Bab Paket Layanan & Harga: ____________",
          "Pakaian tertukar yang ditemukan di pelanggan lain ditukar kembali dengan izin dan permintaan maaf ke dua pihak; tidak menyalahkan pelanggan.",
        ],
      },
      {
        heading: "Pencegahan berikutnya",
        items: [
          "Titik bocornya proses ditulis: terima / sortir / cuci / setrika / packing / rak / antar, dan shift/tahap yang mengerjakannya.",
          "Perbaikan SOP di titik itu diberlakukan mulai order berikutnya dan disampaikan ke semua petugas.",
          "Pelanggan yang masalahnya selesai dihubungi kembali; kepercayaan pelanggan rutin lebih mahal dari satu order.",
          "Rekap bulanan: komplain ________, tertukar/hilang ________, ganti rugi Rp____________. Dibaca pemilik bersama KPI mingguan.",
          "Pola komplain yang berulang tiga kali atau lebih dalam sebulan wajib jadi perbaikan SOP tertulis dan bahan pelatihan, bukan hanya penyelesaian per kasus.",
          "Ganti rugi dibayar dari pos yang jelas dan dicatat; tidak diambil diam-diam dari kas harian tanpa catatan.",
        ],
      },
    ],
  },
  {
    id: "script-wa-laundry",
    category: "Script WhatsApp",
    title: "Script WhatsApp Order, Selesai & Komplain Laundry",
    purpose: "Contoh pesan untuk menerima order antar-jemput, memberi tahu cucian selesai, dan merespons komplain dengan tenang. Dirujuk Bab Pasar & Radius Layanan, Paket Layanan & Harga, dan Antar-Jemput & Pelanggan Berulang.",
    useWhen: "Dipakai admin WA {{nama_usaha}} ({{wa}}) setiap hari operasional {{jam_operasional}}.",
    sections: [
      {
        heading: "Order & konfirmasi",
        items: [
          "Halo Kak, terima kasih sudah menghubungi {{nama_usaha}}. Untuk antar-jemput, boleh kirim nama, alamat + patokan, perkiraan kilo, dan layanan reguler/ekspres? Kami jemput jam ____________, harga kiloan Rp____________/kg, selesai ________ hari.",
          "Konfirmasi timbang: Cucian Kakak sudah kami terima, berat ________ kg, total Rp____________, estimasi selesai ____________. Ada pakaian satuan/noda khusus yang perlu kami perhatikan?",
          "Bila ekspres penuh hari ini: Mohon maaf Kak, kuota ekspres hari ini sudah penuh supaya janji pelanggan lain tetap kami tepati. Kami bisa terima reguler selesai ____________, atau ekspres besok. Kakak pilih yang mana?",
        ],
      },
      {
        heading: "Selesai & pengingat",
        items: [
          "Selesai: Halo Kak, cucian atas nama ____________ sudah siap diambil/diantar. Total Rp____________, bisa bayar tunai/QRIS. Terima kasih sudah laundry di {{nama_usaha}}.",
          "Pengingat belum diambil: Halo Kak, cucian atas nama ____________ sudah siap sejak ____________ dan kami simpan sampai ____________. Boleh kami antar, atau Kakak ambil sendiri?",
          "Pengingat kuota member: Halo Kak, sisa kuota member Kakak ________ kg dan berlaku sampai ____________. Mau kami jadwalkan jemput minggu ini?",
        ],
      },
      {
        heading: "Komplain & keterlambatan",
        items: [
          "Mohon maaf atas ketidaknyamanannya Kak. Boleh sebutkan nama di nota dan pakaian yang bermasalah? Kami telusuri hari ini juga dan kabari hasilnya jam ____________.",
          "Untuk hasil cuci yang belum bersih, kami cuci ulang gratis sesuai garansi. Untuk pakaian tertukar/hilang, kami cek rak dan catatan proses dulu sebelum menyimpulkan.",
          "Keterlambatan: Mohon maaf Kak, cucian atas nama ____________ bergeser selesai menjadi ____________ karena ____________. Kami kabari lagi begitu siap, dan terima kasih atas pengertiannya.",
          "Penyelesaian kami sampaikan tertulis di chat ini supaya jelas untuk Kakak dan untuk catatan kami.",
        ],
      },
    ],
  },
  {
    id: "uraian-tugas-laundry",
    category: "Dokumen SDM",
    title: "Uraian Tugas & Pembagian Peran Laundry Kiloan",
    purpose: "Pembagian tugas penerimaan, produksi, setrika-packing, dan antar-jemput supaya pakaian pelanggan tidak tertukar di perpindahan tangan. Dirujuk Bab Manajemen SDM; target kilo per shift diisi dari worksheet bab itu.",
    useWhen: "Dipakai pemilik {{nama_usaha}} saat merekrut, melatih, dan menilai karyawan.",
    sections: [
      {
        heading: "Peran & tanggung jawab",
        items: [
          "Pemilik / kasir utama: memegang kas dan nota, menentukan harga dan garansi, mengecek rekap harian, dan menangani komplain besar.",
          "Petugas penerimaan: menimbang di depan pelanggan, menghitung potong, memberi tag tiap pakaian, mencatat noda/kerusakan, dan menerbitkan nota dari aplikasi Laundry.",
          "Operator cuci–kering: sortir warna/bahan/noda, dosis deterjen per beban, antrean mesin mengikuti janji selesai, dan cek kualitas sebelum setrika.",
          "Operator setrika & packing: menyetrika, melipat, memberi parfum, packing berlabel nama–tanggal, dan menyusun rak siap ambil.",
          "Petugas antar-jemput: menjalankan rute terjadwal, mencatat kilo jemput/antar, dan menyerahkan cucian dengan cek jumlah potong dan pembayaran.",
        ],
      },
      {
        heading: "Batas kewenangan",
        items: [
          "Petugas tidak mengubah harga, memberi diskon di luar program member, atau menjanjikan ganti rugi di atas batas ____ tanpa persetujuan pemilik/kasir utama.",
          "Pakaian hilang/rusak pada tahap dan shift siapa ditelusuri dari catatan proses untuk memperbaiki titik bocornya dan membagi tanggung jawab sesuai aturan tertulis, bukan hukuman sepihak.",
          "Akses aplikasi Laundry per petugas dibedakan bila memungkinkan; kata sandi diganti saat petugas berhenti atau berganti peran.",
        ],
      },
      {
        heading: "Kebutuhan karyawan",
        items: [
          "Target kilo per shift: ________ kg. Tambah karyawan bila kilo konsisten melewati kapasitas shift dan ketepatan waktu turun, dengan anggaran upah yang masih masuk HPP per kilo.",
          "Satu orang boleh merangkap peran di volume kecil, asal urutan terima–sortir–cuci–setrika–packing–rak tidak dilompati dan catatan tetap lengkap.",
          "Uraian tugas ini dibaca bersama karyawan baru dan ditandatangani/dikonfirmasi sebagai kesepakatan kerja awal, lalu ditinjau bila volume atau peran berubah.",
          "Pemilik tetap memegang keputusan harga, garansi, dan ganti rugi besar; pendelegasian harian tidak menghapus kendali pemilik atas kas dan nota.",
        ],
      },
    ],
  },
  {
    id: "jadwal-upah-laundry",
    category: "Dokumen SDM",
    title: "Jadwal Kerja, Upah & Bonus Laundry Kiloan",
    purpose: "Jadwal shift, dasar upah, dan bonus yang bisa dicek, dikaitkan ke hitungan biaya per kilo supaya upah tidak bocor dari margin. Dirujuk Bab Manajemen SDM; cara mencatat gaji (per kilo atau tetap bulanan) dipilih di worksheet bab itu dan tidak dihitung dua kali.",
    useWhen: "Dipakai pemilik {{nama_usaha}} untuk semua karyawan; jam operasional {{jam_operasional}}.",
    sections: [
      {
        heading: "Jadwal shift",
        items: [
          "Shift mengikuti jam operasional {{jam_operasional}}: shift pagi pukul ________–________, shift sore pukul ________–________, dengan serah terima kas dan cucian belum selesai di pergantian shift.",
          "Hari libur karyawan bergiliran supaya laundry tetap buka; jadwal libur ditulis sebulan di depan.",
          "Jam ramai antar-jemput tidak boleh mengosongkan meja penerimaan; atur siapa yang tetap di toko.",
          "Catat kehadiran per shift beserta kilo masuk dan kilo selesai shift itu.",
        ],
      },
      {
        heading: "Upah & kaitan ke HPP",
        items: [
          "Dasar upah (pilih dan tulis per posisi): bulanan Rp________ / harian Rp________ / per kilo selesai Rp________ untuk operator produksi.",
          "Upah per kilo hanya untuk kilo yang selesai tepat waktu dan lolos cek kualitas, supaya kecepatan tidak mengorbankan hasil.",
          "Anggaran tenaga contoh blueprint Rp1.500/kg di dalam HPP; upah nyata tim dibandingkan dengan anggaran itu pada volume yang sama. Selisih besar dibahas sebagai keputusan harga/volume, bukan dibiarkan.",
          "Tunjangan antar-jemput: Rp________ per rute / per titik antar, di luar upah pokok. Pembayaran upah: tanggal ________ tiap bulan / mingguan hari ________, dijaga ketepatannya.",
        ],
      },
      {
        heading: "Bonus yang bisa dicek",
        items: [
          "Bonus dari ukuran yang bisa dicek: kilo selesai per shift mencapai target, cucian tepat waktu, tidak ada pakaian tertukar/hilang, dan rekap kas–nota cocok.",
          "Besar bonus dan cara hitungnya ditulis sebelum periode berjalan: __________________",
          "Bonus dibayar bersama upah periode itu dan dicatat tanda terimanya; penilaian shift dibicarakan langsung dengan target perbaikan yang jelas.",
          "Karyawan yang sakit atau izin sesuai kesepakatan tidak kehilangan seluruh bonus hanya karena satu hari; cara hitung proporsionalnya ditulis sebelum periode berjalan.",
          "Perubahan dasar upah atau bonus diumumkan sebelum periode baru dimulai, tidak berlaku surut untuk pekerjaan yang sudah selesai.",
        ],
      },
    ],
  },
  {
    id: "pelatihan-penilaian-serah-terima-laundry",
    category: "Dokumen SDM",
    title: "Checklist Pelatihan, Penilaian & Serah Terima Laundry Kiloan",
    purpose: "Karyawan baru dilatih dari SOP alur pakaian, dinilai dari ukuran yang bisa dicek, dan serah terima tertulis bila berhenti. Dirujuk Bab Manajemen SDM.",
    useWhen: "Dipakai pemilik {{nama_usaha}} untuk karyawan baru, penilaian berkala, dan karyawan yang berhenti.",
    sections: [
      {
        heading: "Pelatihan karyawan baru",
        items: [
          "SOP Terima, Timbang & Catat Pakaian, termasuk cara menjelaskan berat dan janji selesai ke pelanggan.",
          "SOP Sortir Warna, Bahan & Noda serta dosis deterjen/pelembut per beban mesin.",
          "SOP Cuci, Kering & Setrika dan cek kualitas sebelum packing.",
          "SOP Packing, Label & Rak Siap Ambil serta serah terima dan penanganan komplain di tempat.",
          "SOP Antar-Jemput Cucian, perawatan dasar mesin, dan pengisian Catatan Pakaian Tertukar, Hilang & Rusak.",
          "Karyawan baru didampingi ________ hari/shift dan baru bekerja sendiri sesudah lolos cek tiap tahap oleh pemilik/kasir utama.",
        ],
      },
      {
        heading: "Penilaian per shift/periode",
        items: [
          "Kilo masuk dan kilo selesai per shift dibanding target posisi itu.",
          "Persentase cucian selesai tepat waktu dan jumlah komplain per minggu.",
          "Pakaian tertukar, hilang, atau rusak pada shift/tahap yang dikerjakannya.",
          "Selisih kas–nota, kebersihan area kerja, dan ketepatan jam masuk shift.",
          "Hasil penilaian dibicarakan langsung: yang sudah bagus, yang diperbaiki, target periode berikutnya, dan dukungan pelatihan yang diberikan.",
          "Penilaian memakai catatan shift, komplain, dan rekap kas, bukan kesan sesaat. Karyawan berhak menjelaskan sebab angka yang buruk sebelum target perbaikan ditetapkan.",
          "Karyawan yang konsisten bagus diberi jalan naik peran (misalnya kasir utama atau penanggung jawab shift) dengan uraian tugas dan upah yang diperbarui tertulis.",
        ],
      },
      {
        heading: "Serah terima bila berhenti",
        items: [
          "Daftar cucian belum selesai, cucian siap ambil belum diambil, dan piutang pelanggan diserahkan tertulis per nama dan tanggal.",
          "Kas, nota berjalan, dan kunci toko dihitung/diserahkan bersama pemilik; akses aplikasi Laundry diganti kata sandinya.",
          "Seragam, tag, dan alat kerja yang pernah dipegang dikembalikan; kondisi mesin yang terakhir dipakai dicatat.",
          "Upah dan bonus terakhir dihitung sampai shift terakhir dan dicatat tanda terimanya.",
        ],
      },
    ],
  },
];
