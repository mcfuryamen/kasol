/* PERINGATAN KEAMANAN ISI (2026-12-14): blueprint ini BELUM
   publik. File ini berisi isi lengkap draft dan SENGAJA tidak
   diimpor data.ts/App.tsx — jangan impor ke bundle publik.
   Publikasi wajib lewat CMS privat ide_bisnis_cms_documents
   (published) + katalog tampil; klien hanya menerima preview
   Bab 1-2 + 1 contoh SOP, isi lengkap dari Edge Function
   ide-bisnis-learning get_paid_content untuk yang berhak. */
/* DRAF blueprint BARU Seblak Prasmanan Rumahan — siap builder
   (12 Des 2026, regu produksi 2 batch 2). Belum terpasang ke
   preview/App/repo; tanpa publikasi, harga/paket final, push, deploy.
   Slug usulan "seblak-prasmanan", bundle aplikasi kaki5.
   Builder: pasang sebagai file sendiri di src, import di bawah sudah
   memakai "./snack-box-content", "./snack-box-worksheet", dan
   "./blueprint-templates". Daftarkan slug, preset kalkulator, kartu,
   checklistCounts, worksheet, dan set SOP bersamaan saat rilis draf
   disetujui pemilik; jangan separuh-separuh.

   USULAN KARTU (contoh/estimasi bersyarat, bukan janji hasil):
   modal Rp2,5-5,5 jt, margin kotor 40-55%, BEP +-20 porsi/hari,
   balik modal 4-8 bulan, persiapan 1-2 minggu.
   Modal contoh Rp3,5 jt mengandaikan kulkas/freezer rumahan sudah ada;
   freezer box 100 liter baru +-Rp2,0-2,4 jt membuat total mendekati
   ujung atas kartu. Tanpa sewa tempat dan gaji karyawan di contoh.

   PRESET KALKULATOR: { bahan: 6700, kemasan: 1000, lain: 800,
   harga: 15000, targetHari: 30, tetapBulan: 900000, modal: 3500000,
   satuan: "porsi" }
   Porsi contoh Rp15.000 = base Rp6.000 (kuah+kerupuk+makaroni+sayur)
   + telur Rp3.000 + sosis Rp2.000 + bakso ayam 2xRp1.000 + cuanki
   Rp1.000 + pilus Rp1.000. Bahan Rp6.700 = base Rp2.600 + telur
   Rp1.800 + sosis Rp900 + bakso Rp900 + cuanki Rp300 + pilus Rp200.
   HPP Rp8.500, sisa Rp6.500, margin kotor 43% (di dalam kartu 40-55%).
   BEP DUA LABEL: (1) impas biaya tetap saja Rp900rb/Rp6.500 =
   +-139 porsi/bln (+-5/hari @30 hari, +-6/hari @26 hari).
   (2) impas + target penghasilan pemilik contoh Rp3 jt/bln:
   Rp3,9 jt/Rp6.500 = 600 porsi/bln (20/hari @30 hari, +-24/hari
   @26 hari). BEP kartu +-20/hari memakai label (2) @30 hari.
   Balik modal kartu 4-8 bulan = skenario ramp-up 26 hari/bln sesudah
   ambilan pemilik Rp3 jt/bln (modal Rp3,5 jt, 20->28->35 porsi/hari
   tertutup bulan ke-4; modal Rp5,5 jt, 18->24->30 tertutup bulan
   ke-8), bukan hasil kalkulator (30 hari, target penuh hari pertama,
   tanpa ambilan pemilik -> +-0,7 bulan). Riset dan sumber dua lapis
   ada di riset.md folder produksi yang sama; gap HPP sosis/bakso
   per butir dan volume penjualan dinyatakan jujur di sana. */

import type { FullChapter } from "./snack-box-content";
import type { WsField, WsFieldType, WsGroup } from "./snack-box-worksheet";
import type { TemplateDocument } from "./blueprint-templates";


export const SEBLAK_PRASMANAN_CHAPTERS: FullChapter[] = [
  {
    title: "Pasar & Pesaing Prasmanan",
    subtitle: "Siapa yang beli, jam berapa, dan harga siapa yang kamu lawan",
    summary: "Seblak prasmanan menjual kebebasan memilih: pembeli mengambil topping sendiri, kamu yang memasakkan dengan bumbu kencur dan level pedas pilihannya. Bab ini membuktikan ada pembeli nyata di sekitarmu dan memetakan harga pesaing sebelum kamu belanja stok pertama.",
    sections: [
      {
        heading: "Yang sebenarnya kamu jual",
        paragraphs: ["Pembeli seblak prasmanan tidak hanya membeli makanan pedas. Mereka membeli rasa bisa mengatur sendiri: isi sesuai kantong, pedas sesuai berani, dan porsi yang terlihat sebelum dimasak. Anak sekolah bisa berhenti di belasan ribu, pembeli dewasa bisa menambah telur, ceker, dan dumpling sampai jauh di atas itu — dari etalase yang sama.", "Kekuatan model ini ada di bahan kering dan frozen: kerupuk, makaroni, cuanki, dan pilus tidak cepat rusak, topping frozen menunggu di freezer. Kelemahannya juga jelas: tren jajanan pedas bisa naik-turun, dan harga cabai serta telur bergerak. Karena itu stok awal dijaga ramping dan harga per item dihitung, bukan dikira-kira."],
      },
      {
        heading: "Petakan pembeli dekat rumah",
        bullets: ["Sekolah, kampus, dan kos — pembeli sore sampai malam, sensitif harga, suka topping seribuan dan level pedas.", "Perumahan dan kontrakan — pesanan WhatsApp untuk keluarga, biasanya porsi lebih besar dan ada yang minta tidak pedas.", "Kantor, bengkel, dan toko — jam istirahat dan lembur, butuh cepat dan bisa pesan dulu.", "Pengajian, arisan, dan acara RT — pesanan rombongan sesekali; tawarkan paket porsi tetap supaya dapur tidak kewalahan.", "Catat jam ramainya. Seblak rumahan biasanya hidup di jam lapar sore–malam, bukan sepanjang hari; jam buka dan jadwal masakmu mengikuti catatan itu."],
      },
      {
        heading: "Audit pesaing dengan cara yang sama",
        paragraphs: ["Datangi atau lihat menu 5 penjual seblak dan jajanan pedas terdekat. Catat harga base-nya (kuah plus isi dasar), harga tiap topping, minimal belanja bila ada, harga level pedas tinggi, dan porsi yang paling sering dibeli orang. Harga tanpa isi tidak bisa dibandingkan: base Rp6.000 yang sudah berisi kerupuk dan sayur beda dengan base Rp5.000 yang isinya lebih sedikit.", "Sebagai gambaran awal dari menu nyata yang teramati Desember 2026, base prasmanan ada di sekitar Rp5.000–6.000, topping kering sekitar Rp1.000–1.500, sosis sekitar Rp2.000, telur dan ceker sekitar Rp2.500–3.000, dan porsi komplit bisa belasan sampai puluhan ribu. Itu gambaran, bukan harga daerahmu — tabel auditmu sendiri yang menentukan."],
      },
      {
        heading: "Uji dengan tester kecil",
        paragraphs: ["Sebelum etalase penuh, masak tester untuk 10–15 calon pembeli dari titik yang kamu petakan. Tanyakan tiga hal saja: rasa bumbu kencurnya bagaimana, level pedasnya pas atau tidak, dan dengan isi seperti itu harga berapa yang wajar menurut mereka. Catat siapa yang bertanya jam buka dan nomor WhatsApp — itu sinyal lebih kuat daripada sekadar bilang enak.", "Kalau tester sepi peminat, jangan langsung menambah varian topping. Perbaiki dulu bumbu, harga base, atau titik jualannya. Etalase ramai tidak menolong bumbu yang belum diterima lidah sekitar."],
        note: "Tanda lanjut yang sehat: ada pembeli tester yang mau pesan lagi dan menyebut isi favoritnya. Simpan daftar mereka untuk kabar buka pertama memakai dokumen Script WhatsApp Seblak.",
      },
    ],
    documents: ["script-wa-seblak"],
    checklist: ["Daftar 5 pesaing seblak/jajanan pedas terdekat beserta harga base dan toppingnya", "Petakan titik pembeli: sekolah/kos/perumahan/kantor dan jam ramainya", "Bagikan tester dan catat rasa, level pedas, dan harga wajar menurut calon pembeli", "Tentukan jam buka awal dan radius antar yang sanggup kamu layani", "Simpan daftar calon pembeli pertama untuk kabar buka"],
  },
  {
    title: "Menu Base, Topping & Harga per Item",
    subtitle: "Base yang menutup biaya kuah, topping yang menyumbang sisa",
    summary: "Di prasmanan, harga tidak ditentukan satu porsi tetap melainkan base ditambah topping pilihan pembeli. Bab ini menyusun base, daftar topping ramping, harga per item, dan minimal belanja supaya porsi kecil tetap menutup biaya kuah, gas, dan kemasan.",
    sections: [
      {
        heading: "Base: satu harga untuk kuah dan isi dasar",
        paragraphs: ["Contoh base di seluruh blueprint ini Rp6.000 berisi kuah bumbu kencur, kerupuk, makaroni, dan sayur. Base bukan sekadar pintu masuk murah: dari base inilah biaya bumbu, sambal, sayur, gas masak satuan, dan sebagian kemasan harus tertutup. Kalau base terlalu murah, pembeli yang hanya mengambil sedikit topping membuatmu menombok biaya masak.", "Tulis isi base apa adanya di daftar harga. Pembeli yang tahu base sudah berisi apa akan lebih tenang menambah topping, dan kamu terhindar dari protes porsi terasa kosong."],
      },
      {
        heading: "Topping ramping dulu, jangan etalase penuh",
        bullets: ["Kering seribuan: cuanki lidah, pilus cikur, batagor kering, siomay kering — contoh Rp1.000 per item/porsi kecil.", "Tengah: bakso ayam contoh Rp1.000 per butir, sosis dan otak-otak sekitar Rp1.500–2.000, mie/kwetiau sekitar Rp2.000.", "Protein: telur contoh Rp3.000, ceker sekitar Rp2.500–3.000, tulangan lebih tinggi sesuai harga beli.", "Premium frozen: dumpling, fish roll, crab stick — harga per butir di atas topping tengah karena harga belinya memang lebih mahal; hitung HPP-nya sendiri.", "Sayur tambahan dan kerupuk tambahan boleh murah, tapi tetap diberi harga supaya tidak diambil tanpa batas."],
        note: "Setiap topping tambahan membagi ruang freezer dan menambah risiko stok sepi. Tambah varian dari catatan penjualan, bukan karena etalase terlihat kosong.",
      },
      {
        heading: "Porsi contoh Rp15.000 dan minimal belanja",
        paragraphs: ["Porsi contoh yang dipakai di kalkulator dan Bab 3: base Rp6.000 + telur Rp3.000 + sosis Rp2.000 + bakso ayam 2 butir Rp2.000 + cuanki Rp1.000 + pilus Rp1.000 = Rp15.000. Ini porsi tengah yang mudah dibayangkan pembeli: ada protein, ada topping kering, totalnya bulat.", "Tetapkan minimal belanja contoh Rp12.000 untuk pesanan antar dan pertimbangkan untuk makan di tempat pada jam ramai. Alasannya sederhana dan bisa dijelaskan sopan: setiap porsi tetap memakai bumbu, gas, dan kemasan yang sama. Minimal belanja melindungi porsi terlalu kecil tanpa melarang pembeli hemat — mereka tinggal menambah satu-dua topping seribuan."],
      },
      {
        heading: "Level pedas dan pilihan tidak pedas",
        paragraphs: ["Buat skala yang jelas, misalnya tidak pedas, level 1, 2, 3, dan level ekstra. Level dasar termasuk harga base; level ekstra boleh tambah Rp1.000–2.000 karena cabai memang bahan yang harganya bergerak — pada Desember 2026 cabai rawit merah teramati di kisaran delapan puluhan ribu rupiah per kg di beberapa pantauan harga. Sampaikan tambahannya di daftar harga, bukan di kasir sebagai kejutan.", "Selalu sediakan pilihan tidak pedas atau pedas sedikit. Pembeli keluarga dan anak adalah pasar nyata, dan memaksa semua orang pedas hanya mengecilkan pembelimu."],
      },
    ],
    documents: ["daftar-harga-topping-seblak"],
    checklist: ["Kunci isi dan harga base (contoh Rp6.000: kuah, kerupuk, makaroni, sayur)", "Susun daftar topping ramping beserta harga per item", "Tetapkan minimal belanja dan tambah harga level pedas ekstra", "Tulis daftar harga yang bisa dibaca pembeli sebelum mengambil topping", "Foto etalase dan porsi contoh sesuai isi aslinya"],
  },
  {
    title: "Modal, HPP & Titik Impas",
    subtitle: "Hitung per item, baru percaya pada sisa per porsi",
    summary: "Prasmanan terlihat ramai belum tentu menyisakan uang. Bab ini menghitung modal awal, HPP porsi contoh dari base dan toppingnya, titik impas dua label, dan skenario balik modal yang jujur soal ambilan pemilik.",
    sections: [
      {
        heading: "Contoh alokasi modal Rp3,5 juta",
        paragraphs: ["Kartu blueprint ini menyebut modal Rp2,5–5,5 juta dan preset kalkulator memakai contoh Rp3,5 juta. Contoh itu mengandaikan kulkas atau freezer rumahan sudah ada. Freezer box 100 liter baru teramati sekitar Rp2,0–2,4 juta pada akhir 2026, jadi bila harus membeli freezer baru totalmu bisa mendekati ujung atas kartu. Alokasi selain itu adalah anggaran contoh, sesuaikan dengan harga daerahmu:"],
        bullets: ["Meja/etalase topping sederhana — anggaran contoh Rp650 ribu.", "Kompor, tabung, wajan, blender bumbu, panci — anggaran contoh Rp700 ribu.", "Wadah topping, toples, timbangan kecil, mangkuk dan alat saji — anggaran contoh Rp350 ribu.", "Stok awal kering, frozen, telur, bumbu, sayur — anggaran contoh Rp1 juta.", "Kemasan, label harga, promosi awal — anggaran contoh Rp300 ribu.", "Cadangan operasional — anggaran contoh Rp500 ribu. Jangan habiskan semua modal untuk alat."],
      },
      {
        heading: "HPP porsi contoh Rp15.000",
        paragraphs: ["HPP dihitung per pesanan: biaya base sekali, ditambah tiap topping, ditambah kemasan dan biaya lain per porsi. Contoh porsi Rp15.000 di Bab 2 hitungannya begini — bahan Rp6.700 terdiri dari base (kerupuk, makaroni, bumbu kencur, sambal, sayur) anggaran contoh Rp2.600, telur Rp1.800, sosis Rp900, bakso ayam 2 butir Rp900, cuanki Rp300, pilus Rp200. Lalu kemasan Rp1.000 dan lain-lain (gas, listrik, susut) Rp800. Total HPP Rp8.500, sisa Rp6.500 per porsi, margin kotor 43%.", "Angka telur punya pijakan: telur ayam ras teramati sekitar Rp28–30 ribu per kg pada Desember 2026, kira-kira Rp1.750–1.900 per butir. Harga beli sosis dan bakso per butir beda-beda antar merek dan grosir, jadi bagian itu anggaran contoh — ganti dengan nota belanjamu sendiri di worksheet. Margin kartu 40–55% terbaca untuk campuran porsi seperti contoh ini; porsi yang isinya topping seribuan semua sisanya lebih tipis, porsi premium bisa lebih tebal."],
      },
      {
        heading: "Titik impas dua label, jangan dicampur",
        paragraphs: ["Biaya tetap contoh Rp900 ribu per bulan: listrik freezer/kulkas, internet dan pulsa, kebersihan, penyusutan alat kecil, tanpa sewa tempat dan tanpa gaji karyawan. Dari sisa Rp6.500 per porsi ada dua angka impas yang berbeda arti dan keduanya harus dibaca apa adanya."],
        bullets: ["Impas biaya tetap saja: Rp900 ribu dibagi Rp6.500 = sekitar 139 porsi per bulan, kira-kira 5 porsi per hari pada 30 hari buka. Ini definisi kalkulator.", "Impas ditambah target penghasilan pemilik contoh Rp3 juta per bulan: Rp3,9 juta dibagi Rp6.500 = 600 porsi per bulan, yaitu 20 porsi per hari pada 30 hari atau sekitar 24 per hari pada 26 hari buka.", "Angka BEP sekitar 20 porsi per hari di kartu memakai label kedua. Target operasional contoh 30 porsi per hari memberi ruang di atasnya, bukan janji penjualan."],
      },
      {
        heading: "Balik modal skenario naik bertahap",
        paragraphs: ["Balik modal kartu 4–8 bulan adalah skenario, bukan hasil kalkulator. Kalkulator mengandaikan target penuh sejak hari pertama, 30 hari, tanpa ambilan pemilik, sehingga keluar angka sekitar 0,7 bulan yang terlalu indah untuk dijadikan pegangan.", "Skenario yang dipakai kartu, dengan 26 hari buka dan sesudah ambilan pemilik Rp3 juta per bulan: modal contoh Rp3,5 juta dengan penjualan naik 20, lalu 28, lalu 35 porsi per hari tertutup pada bulan keempat. Modal Rp5,5 juta karena membeli freezer baru, dengan naik lebih lambat 18, 24, lalu 30 porsi per hari, tertutup pada bulan kedelapan. Bila penjualanmu di bawah skenario itu, balik modalnya lebih lama — catatan harian Bab 9 yang memberi tahu, bukan harapan."],
      },
    ],
    documents: ["catatan-harian-kas-seblak"],
    checklist: ["Hitung modal alat dan stok awal dari harga daerahmu, pisahkan yang sudah punya", "Hitung HPP base dan tiap topping dari nota belanja sendiri", "Tetapkan harga per item dan cek margin porsi contoh", "Hitung titik impas biaya tetap dan impas plus penghasilan pemilik", "Tulis skenario penjualan bertahap dan target porsi harianmu"],
  },
  {
    title: "Bumbu Kencur, Level Pedas & Standar Rasa",
    subtitle: "Rasa yang sama di porsi pertama dan porsi kelima puluh",
    summary: "Pembeli kembali karena bumbu yang konsisten, bukan karena etalase paling ramai. Bab ini menstandarkan bumbu dasar kencur, sambal level pedas, takaran per porsi, dan cara menjaga rasa saat bahan berubah harga.",
    sections: [
      {
        heading: "Bumbu dasar dibuat per batch, ditakar per porsi",
        paragraphs: ["Buat bumbu halus kencur, bawang putih, dan bumbu pendamping dalam satu batch, lalu takar pemakaiannya per porsi dengan sendok takar atau timbangan. Bumbu yang dituang kira-kira membuat porsi pagi dan porsi malam beda rasa, dan membuat HPP base tidak bisa dihitung.", "Catat resep batch dalam gram di worksheet: berapa gram kencur, bawang, dan bahan lain untuk berapa porsi. Bila rasa perlu diubah, ubah satu bahan sekali waktu dan catat hasilnya, supaya kamu tahu perubahan mana yang bekerja."],
      },
      {
        heading: "Sambal level pedas yang terukur",
        bullets: ["Sambal cabai dibuat terpisah dari bumbu dasar, supaya level pedas tinggal menambah takaran sambal yang jelas: misalnya level 1 satu sendok takar, level 2 dua, level 3 tiga, level ekstra di atas itu dengan tambah harga.", "Tidak pedas berarti tanpa sambal, bukan sambal dikurangi asal-asalan. Pembeli yang minta tidak pedas untuk anak harus bisa percaya.", "Cabai mahal bukan alasan diam-diam mengencerkan sambal. Pilih dengan sadar: naikkan tambah harga level ekstra, sesuaikan takaran secara terbuka di standar, atau terima sisa lebih tipis sementara — dan tulis keputusanmu.", "Cicipi sambal batch baru sebelum dijual. Pedas tiap batch cabai bisa beda walau gramnya sama."],
      },
      {
        heading: "Standar masak per porsi",
        paragraphs: ["Urutan masak yang sama menjaga kerupuk kenyal tidak lembek dan topping frozen matang merata: kuah dan bumbu mendidih, bahan yang lama matang masuk dulu, kerupuk dan makaroni menyusul, sayur dan telur di akhir sesuai standar waktumu. Topping kering seperti cuanki dan pilus cukup direndam kuah panas sebentar supaya tidak hancur.", "Porsi yang menunggu terlalu lama sebelum disajikan akan menyerap kuah dan berubah tekstur. Masak mengikuti urutan pesanan dan panggil pembeli saat porsinya siap; untuk antar, kuah dipisah bila perjalanan jauh."],
      },
      {
        heading: "Alergi dan permintaan khusus",
        paragraphs: ["Tanyakan alergi saat pesanan diterima, terutama udang dan seafood frozen, telur, dan bahan bumbu yang mengandung kacang bila resepmu memakainya. Untuk pesanan alergi, bersihkan wajan dan alat, masak terpisah, dan jangan memakai kuah sisa porsi lain.", "Jangan menjanjikan bebas alergen secara mutlak di dapur rumahan yang alatnya bergantian. Sampaikan apa adanya bahan yang dipakai dan cara kamu memasaknya, lalu biarkan pembeli memutuskan. Keluhan kesehatan yang berat bukan urusan dapur: arahkan pembeli ke layanan kesehatan terdekat."],
        note: "Dokumen Standar Bumbu & Level Pedas Seblak dan SOP Masak & Saji Seblak dirujuk bab ini sebagai alat kerja hariannya.",
      },
    ],
    documents: ["standar-bumbu-level-pedas-seblak", "sop-masak-saji-seblak", "kebersihan-alergi-seblak"],
    checklist: ["Tulis resep bumbu dasar per batch dalam gram dan takaran per porsi", "Tetapkan takaran sambal tiap level pedas termasuk tidak pedas", "Tetapkan urutan dan waktu masak standar per porsi", "Tulis cara menangani pesanan alergi dan permintaan khusus"],
  },
  {
    title: "Stok Kering, Frozen & Rotasi FIFO",
    subtitle: "Etalase boleh ramai, gudang tidak boleh menumpuk",
    summary: "Bahan seblak terbagi tiga sifat: kering yang awet, frozen yang butuh rantai dingin, dan segar yang cepat rusak. Bab ini mengatur stok minimum, cara menerima bahan, rotasi FIFO, dan kapan harus berhenti belanja.",
    sections: [
      {
        heading: "Tiga kelompok stok, tiga cara simpan",
        bullets: ["Kering: kerupuk, makaroni, cuanki, pilus, batagor kering, siomay kering — simpan tertutup, kering, jauh dari lantai dan bau menyengat. Kelembapan membuat topping melempem dan berjamur.", "Frozen: bakso, sosis, dumpling, fish roll, crab stick, ceker dan tulangan olahan — simpan beku, jangan cair-beku berulang. Ambil seperlunya untuk etalase harian.", "Segar: telur, sayur, cabai, kencur, bawang — beli mengikuti kecepatan pakai, bukan mengikuti promo. Sayur layu dan telur retak adalah sisa yang bocor diam-diam."],
      },
      {
        heading: "Terima bahan dengan cek, bukan asal taruh",
        paragraphs: ["Setiap belanja dicatat: tanggal, pemasok, jumlah, harga, dan tanggal kedaluwarsa untuk produk kemasan frozen dan kering. Tolak kemasan sobek, frozen yang sudah mencair dan berbau, telur retak banyak, dan sayur busuk — lebih murah menolak di awal daripada membuang belakangan.", "Bandingkan harga grosir lokal dan toko online termasuk ongkir. Kerupuk mentah dan topping kering memang terlihat murah per kg atau per bal, tapi ongkir jauh dan stok menumpuk bisa menghapus selisihnya."],
      },
      {
        heading: "FIFO dan stok minimum",
        paragraphs: ["Pakai yang datang duluan: stok lama di depan, stok baru di belakang, untuk kering maupun frozen. Beri label tanggal terima pada wadah yang dibuka. Etalase topping diisi dari stok tertua, bukan membuka kemasan baru karena terlihat lebih bagus.", "Tetapkan stok minimum tiap item dari pemakaian harianmu, misalnya cukup untuk dua sampai tiga hari jualan untuk item laris. Di bawah minimum berarti masuk daftar belanja; jauh di atas maksimum berarti berhenti belanja item itu walau sedang promo. Kartu stok di dokumen yang dirujuk bab ini adalah alatnya, dan stok di aplikasi kaki5 disamakan sesudahnya."],
      },
      {
        heading: "Bahan rusak dan sisa etalase",
        paragraphs: ["Topping etalase yang sudah seharian terbuka, terkena tangan pembeli, atau berubah bau tidak dikembalikan ke stok jual. Sediakan capitan per wadah dan aturan ambil memakai capitan; ini melindungi pembeli berikutnya dan usahamu.", "Catat bahan buang tiap hari beserta sebabnya. Buang yang berulang di item yang sama adalah tanda stok kebanyakan, varian tidak laku, atau cara simpan salah — perbaiki sebabnya, bukan hanya membuangnya."],
      },
    ],
    documents: ["kartu-stok-fifo-seblak", "cek-terima-bahan-seblak"],
    checklist: ["Kelompokkan stok kering, frozen, dan segar beserta cara simpannya", "Catat pemasok, harga, dan kedaluwarsa tiap belanja bahan", "Tetapkan stok minimum dan maksimum tiap topping laris", "Jalankan FIFO: stok lama dipakai duluan, beri label tanggal", "Catat bahan buang harian beserta sebabnya"],
  },
  {
    title: "Operasional Harian & Kecepatan Saji",
    subtitle: "Alur ambil, timbang hitung, masak, saji yang tidak macet",
    summary: "Jam ramai seblak datang bersamaan dan pembeli menunggu sambil lapar. Bab ini menyusun alur harian dari buka, menyiapkan etalase, melayani antrean, sampai tutup dan bersih-bersih, supaya cepat tanpa mengorbankan hitungan dan kebersihan.",
    sections: [
      {
        heading: "Siapkan sebelum jam ramai",
        paragraphs: ["Bumbu batch, sambal level, sayur terpotong, telur, dan topping etalase disiapkan sebelum jam buka, bukan saat antrean sudah berdiri. Cek gas, kemasan, uang kembalian, dan alat pembayaran di awal. Persiapan yang rapi adalah separuh kecepatan saji.", "Etalase ditata mengikuti urutan pembeli memilih: wadah bersih, capitan tiap wadah, label nama dan harga terbaca dari sisi pembeli. Label harga yang jelas mengurangi pertanyaan dan mengurangi salah hitung di kasir."],
      },
      {
        heading: "Alur satu pesanan dari ambil sampai saji",
        bullets: ["Pembeli mengambil topping dengan capitan ke mangkuk/wadah yang disediakan, atau menyebut pilihannya untuk pesanan WhatsApp.", "Kasir menghitung base ditambah tiap topping di depan pembeli, menyebut total dan level pedasnya, lalu pembayaran dicatat di kaki5.", "Dapur memasak mengikuti urutan nomor pesanan; pesanan alergi dan tidak pedas diberi tanda yang terlihat.", "Porsi disajikan panas, nama atau nomor dipanggil, dan tambahan level pedas tidak diubah tanpa persetujuan pembeli."],
      },
      {
        heading: "Antrean, pesanan WhatsApp, dan antar",
        paragraphs: ["Pisahkan jalur antrean di tempat dan pesanan WhatsApp supaya yang pesan dari rumah tidak menyerobot dan yang datang tidak merasa dilangkahi. Beri perkiraan waktu tunggu yang jujur; pembeli lebih tenang menunggu dengan kepastian daripada dijanjikan cepat lalu kecewa.", "Untuk antar, tetapkan radius, ongkir, dan minimal belanja sejak awal. Kuah dipisah untuk perjalanan yang tidak sebentar, kemasan tertutup rapat dan tahan panas, dan level pedas ditulis di kemasan."],
      },
      {
        heading: "Tutup hari dengan bersih dan tercatat",
        paragraphs: ["Sisa etalase dinilai: yang masih layak simpan sesuai standar, yang tidak layak dibuang dan dicatat. Wajan, wadah topping, dan etalase dicuci; bahan kering ditutup rapat; frozen kembali beku. Kas hari itu disamakan dengan catatan kaki5 sebelum pulang, bukan besok pagi dari ingatan.", "Catatan tutup yang sama tiap hari membuat Bab 9 bisa membaca pola: item laris, jam ramai, bahan buang, dan porsi terjual. Tanpa catatan itu, keputusan menambah varian atau menaikkan harga hanya tebakan."],
      },
    ],
    documents: ["sop-masak-saji-seblak", "kebersihan-alergi-seblak", "catatan-harian-kas-seblak"],
    checklist: ["Buat daftar persiapan sebelum buka: bumbu, sambal, etalase, gas, kemasan", "Tata etalase dengan label nama dan harga terbaca pembeli", "Tetapkan alur hitung, bayar, masak, dan panggil pesanan", "Tetapkan aturan antrean WhatsApp, radius antar, dan ongkir"],
  },
  {
    title: "Jualan WhatsApp, Ojol & Promo yang Masuk Akal",
    subtitle: "Kanal tambahan tanpa menggerus sisa per porsi",
    summary: "WhatsApp dan aplikasi antar bisa menambah pembeli, tapi komisi dan ongkir mengubah hitungan. Bab ini menyusun katalog, script pesanan, harga kanal, dan promo yang tetap menyisakan margin.",
    sections: [
      {
        heading: "Katalog WhatsApp yang mudah dipesan",
        paragraphs: ["Foto etalase, daftar harga base dan topping, contoh porsi Rp15.000 beserta isinya, pilihan level pedas, jam buka, dan cara pesan. Pembeli prasmanan dari rumah tidak bisa mengambil sendiri, jadi bantu mereka dengan contoh susunan: porsi hemat, porsi contoh, porsi komplit — masing-masing ditulis isinya dan totalnya.", "Script di dokumen yang dirujuk bab ini mencakup sapaan, menanyakan level pedas dan alergi, mengulang total, dan menangani komplain. Pakai apa adanya lalu sesuaikan bahasamu."],
      },
      {
        heading: "Harga ojol dihitung, bukan disamakan",
        paragraphs: ["Di aplikasi antar ada komisi dan kadang potongan promo yang ditanggung penjual. Harga porsi yang sama dengan di tempat bisa menyisakan jauh lebih sedikit, bahkan tekor pada porsi kecil. Hitung harga kanal sendiri: HPP ditambah kemasan antar, lalu pastikan sesudah komisi sisanya masih layak. Bila tidak layak, buat paket khusus kanal antar dengan isi dan harga yang jelas, bukan diam-diam mengurangi isi porsi yang sama.", "Minimal belanja di kanal antar juga melindungi biaya kemasan dan waktu masak. Sampaikan di menu aplikasi supaya pembeli tidak kaget."],
      },
      {
        heading: "Promo yang tidak membakar margin",
        bullets: ["Paket berdua atau keluarga dengan isi tetap — lebih mudah dihitung daripada diskon persen untuk semua topping.", "Gratis topping seribuan untuk pembelian di atas nilai tertentu — biayanya kecil dan terlihat, hitung dulu HPP-nya.", "Promo jam sepi untuk menggeser antrean, bukan promo jam ramai yang hanya memotong sisa.", "Setiap promo punya tanggal selesai dan dicatat hasilnya: berapa porsi tambahan yang benar-benar datang."],
        note: "Jangan ikut perang harga dengan base di bawah biaya kuahmu. Pembeli yang datang hanya karena paling murah akan pergi ke yang lebih murah berikutnya.",
      },
      {
        heading: "Komplain ditangani cepat dan tercatat",
        paragraphs: ["Komplain paling sering: level pedas tidak sesuai, isi kurang, kuah tumpah, menunggu lama. Dengarkan, ulangi masalahnya, tawarkan perbaikan yang masuk akal — masak ulang, tambah isi yang kurang, atau ganti kemasan — sesuai aturan yang kamu tulis di script. Catat komplain dan sebabnya; komplain yang berulang adalah perbaikan operasional, bukan sekadar pembeli cerewet."],
      },
    ],
    documents: ["script-wa-seblak", "daftar-harga-topping-seblak"],
    checklist: ["Susun katalog WhatsApp: daftar harga, contoh porsi, level pedas, jam buka", "Hitung harga kanal antar sesudah komisi dan kemasan", "Tetapkan satu promo terhitung dengan tanggal selesai", "Tulis aturan perbaikan komplain dan catat tiap komplain"],
  },
  {
    title: "SDM: Tugas, Jadwal, Upah & Latihan",
    subtitle: "Dari kerja sendiri sampai dibantu orang tanpa rasa berubah",
    summary: "Seblak rumahan sering mulai dikerjakan sendiri, lalu kewalahan di jam ramai. Bab ini membagi tugas dapur, kasir, dan antar; menyusun jadwal dan upah yang tercatat; dan melatih pembantu sampai rasa serta hitungannya sama.",
    sections: [
      {
        heading: "Bagi tugas mengikuti alur pesanan",
        bullets: ["Dapur: bumbu batch, masak per porsi, standar level pedas dan alergi. Ini tugas yang paling menentukan rasa.", "Kasir/etalase: menyambut, menghitung base dan topping, pembayaran di kaki5, memanggil pesanan.", "Persiapan dan bersih-bersih: potong sayur, isi etalase, cuci wadah, catat stok dan bahan buang.", "Antar: hanya bila radius dan jumlah pesanan memang membutuhkan; jangan sampai dapur kosong karena semua pergi mengantar."],
        note: "Satu orang boleh merangkap di awal, tapi tugasnya tetap ditulis terpisah supaya saat dibantu orang, pembagiannya jelas. Dokumen uraian tugas yang dirujuk bab ini alatnya.",
      },
      {
        heading: "Jadwal mengikuti jam ramai",
        paragraphs: ["Susun jadwal dari catatan jam ramai Bab 1 dan 6, bukan dari kebiasaan. Pembantu paruh waktu di jam sore–malam sering lebih berguna daripada karyawan seharian yang sepi di jam kosong. Tulis jam masuk, jam istirahat, dan siapa memegang kasir di tiap giliran.", "Upah, uang makan/transport bila ada, dan cara bayarnya ditulis dan disepakati sebelum mulai, lalu dicatat tiap pembayaran di dokumen jadwal dan upah. Upah yang jelas dan tepat waktu lebih menjaga orang baik daripada janji bonus yang tidak pernah dihitung."],
      },
      {
        heading: "Latihan sampai bisa dilepas",
        paragraphs: ["Latih berurutan: kebersihan dan capitan etalase, menghitung topping, takaran bumbu dan sambal, urutan masak, menangani alergi dan komplain. Pembantu baru memasak porsi pembeli sesudah porsi latihannya dicicipi dan lolos standar rasa Bab 4.", "Nilai dengan daftar cek yang sama untuk semua orang: rasa, kecepatan, hitungan kasir, kebersihan, sikap ke pembeli. Serah terima giliran dicatat: stok etalase, kas, pesanan berjalan, dan masalah hari itu. Dokumen pelatihan, penilaian, dan serah terima yang dirujuk bab ini memuat formatnya."],
      },
      {
        heading: "Keamanan kerja di dapur pedas",
        paragraphs: ["Wajan panas, minyak, dan sambal cabai adalah risiko harian: pegangan wajan menghadap aman, lap kering untuk memegang yang panas, sarung tangan atau cuci tangan sesudah memegang cabai dan jangan menggosok mata. Orang yang sedang sakit perut atau demam tidak memegang makanan jadi.", "Anak kecil dan hewan peliharaan dijauhkan dari area masak dan etalase. Aturan sederhana ini melindungi keluarga, pembantu, dan pembeli sekaligus."],
      },
    ],
    documents: ["uraian-tugas-seblak", "jadwal-upah-seblak", "pelatihan-penilaian-serah-terima-seblak"],
    checklist: ["Tulis uraian tugas dapur, kasir/etalase, persiapan, dan antar", "Susun jadwal mengikuti jam ramai dan sepakati upah tertulis", "Latih pembantu berurutan sampai lolos standar rasa dan hitungan", "Jalankan penilaian dan serah terima giliran tercatat", "Tetapkan aturan keamanan dapur dan kebersihan pekerja"],
  },
  {
    title: "Catatan, Evaluasi & Naik Kelas",
    subtitle: "Dua minggu catatan mengalahkan sebulan tebakan",
    summary: "Usaha prasmanan membaik dari catatan kecil yang konsisten: porsi terjual, topping laris, bahan buang, dan kas. Bab ini menutup blueprint dengan evaluasi berkala, izin yang perlu diurus, dan tanda kapan layak naik kelas.",
    sections: [
      {
        heading: "Catatan harian yang cukup lima menit",
        paragraphs: ["Tiap tutup catat: porsi terjual, omzet, topping paling laris dan paling sepi, bahan buang, komplain, dan jam paling ramai. Aplikasi kaki5 memegang transaksi dan stok; catatan harian memegang sebab di balik angkanya. Dokumen catatan harian dan kas yang dirujuk bab ini formatnya.", "Sesudah dua minggu, baca polanya: apakah rata-rata porsi harian mendekati titik impas label kedua di Bab 3, topping mana yang hanya memakan ruang freezer, dan level pedas mana yang paling sering dipesan."],
      },
      {
        heading: "Evaluasi harga dan menu berkala",
        paragraphs: ["Harga cabai, telur, dan frozen bergerak. Tiap bulan atau saat harga bahan naik terasa, hitung ulang HPP base dan topping utama. Penyesuaian bisa berupa harga item naik sedikit, isi base disusun ulang secara terbuka, atau minimal belanja disesuaikan — yang tidak boleh adalah mengurangi isi diam-diam.", "Varian baru hanya masuk bila ada ruang stok dan bukti permintaan; varian sepi dikeluarkan tanpa sentimental. Etalase yang ramping tapi semua berputar lebih sehat daripada etalase penuh yang separuh kedaluwarsa."],
      },
      {
        heading: "Izin dan legalitas bertahap",
        paragraphs: ["Urus NIB melalui OSS sebagai identitas usaha, lalu tanyakan ke dinas setempat syarat higiene sanitasi untuk usaha makanan siap saji di daerahmu. Seblak siap saji yang dimakan hari itu jalurnya bukan SPP-IRT; izin itu untuk pangan olahan kemasan rumahan berumur simpan lebih dari tujuh hari pada suhu ruang. Bila nanti kamu menjual bumbu kemasan atau seblak kering kemasan, barulah pelajari SPP-IRT, dan produk frozen kemasan buatan sendiri jangan dianggap cukup dengan jalur itu.", "Soal halal, cek kewajiban dan jadwal untuk skala usahamu melalui kanal resmi, dan jangan mencantumkan klaim halal sebelum sertifikatnya ada. Bahan frozen dan bumbu kemasan yang kamu beli pilih yang label dan izin edarnya jelas."],
      },
      {
        heading: "Tanda naik kelas, dan tanda berhenti sejenak",
        bullets: ["Naik kelas layak dipertimbangkan bila antrean jam ramai konsisten menolak pembeli, catatan menunjukkan sisa sehat sesudah ambilan pemilik, dan stok berputar tanpa banyak buang.", "Tambah jam buka, pembantu jam ramai, atau freezer lebih besar satu per satu, lalu ukur lagi. Jangan menambah semuanya sekaligus dari utang.", "Berhenti sejenak untuk berbenah bila bahan buang tinggi, komplain rasa berulang, atau porsi harian jauh di bawah impas berminggu-minggu. Perbaiki bumbu, harga, atau titik jual sebelum menambah modal.", "Tren bisa turun. Usaha yang catatannya rapi bisa mengecil dengan tertib — mengurangi varian dan stok — tanpa menumpuk bahan kedaluwarsa."],
      },
    ],
    documents: ["catatan-harian-kas-seblak", "kartu-stok-fifo-seblak"],
    checklist: ["Catat porsi, omzet, topping laris/sepi, bahan buang, dan komplain tiap hari", "Evaluasi dua mingguan: porsi harian terhadap titik impas dan stok berputar", "Hitung ulang HPP saat harga bahan utama berubah", "Urus NIB dan tanyakan syarat higiene setempat; pelajari SPP-IRT hanya bila menjual kemasan", "Tetapkan tanda naik kelas dan tanda berbenah dari catatanmu"],
  },
];

const f = (
  key: string,
  label: string,
  type: WsFieldType,
  placeholder: string,
  extra?: Partial<WsField>,
): WsField => ({ key, label, type, placeholder, ...extra });

/** Kunci = indeks bab (0 = Bab 1). Satu grup per item checklist. */
export const SEBLAK_PRASMANAN_WORKSHEET: Record<number, WsGroup[]> = {
  0: [
    { checklistIndex: 0, fields: [
      f("pesaing_seblak", "Pesaing terdekat: nama, base, topping, harga", "textarea", "Contoh:\nSeblak Bu Ani — base Rp6.000, telur Rp3.000\nJajanan pedas Pak Budi — base Rp5.000", { required: true }),
      f("pesaing_harga_base", "Harga tengah base pesaing", "number", "Contoh: 6000", { unit: "Rp", required: true }),
      f("pesaing_harga_telur", "Harga telur pesaing", "number", "Contoh: 3000", { unit: "Rp" }),
    ] },
    { checklistIndex: 1, fields: [
      f("titik_pembeli", "Titik pembeli dan jam ramainya", "textarea", "Contoh: kos sore-malam, sekolah jam pulang", { required: true }),
      f("jam_buka_awal", "Jam buka awal yang diuji", "text", "Contoh: 15.00-21.00", { required: true }),
    ] },
    { checklistIndex: 2, fields: [
      f("hasil_tester", "Hasil tester: rasa, pedas, harga wajar", "textarea", "Contoh: bumbu pas, level 2 cukup, Rp15.000 wajar", { required: true }),
    ] },
    { checklistIndex: 3, fields: [
      f("radius_antar", "Radius antar yang sanggup dilayani", "text", "Contoh: 2 km, ongkir Rp3.000", { required: true }),
    ] },
    { checklistIndex: 4, fields: [
      f("calon_pembeli_awal", "Daftar calon pembeli pertama", "textarea", "Nama/no WA yang mau dikabari saat buka", { required: true }),
    ] },
  ],
  1: [
    { checklistIndex: 0, fields: [
      f("isi_base", "Isi base dan harganya", "text", "Contoh: kuah+kerupuk+makaroni+sayur Rp6.000", { required: true }),
      f("harga_base", "Harga base", "number", "Contoh: 6000", { unit: "Rp/porsi", required: true }),
    ] },
    { checklistIndex: 1, fields: [
      f("daftar_topping_harga", "Daftar topping dan harga per item", "textarea", "Contoh:\nTelur Rp3.000\nSosis Rp2.000\nBakso ayam Rp1.000\nCuanki Rp1.000\nPilus Rp1.000", { required: true }),
    ] },
    { checklistIndex: 2, fields: [
      f("minimal_belanja", "Minimal belanja", "number", "Contoh: 12000", { unit: "Rp", required: true }),
      f("tambah_level_ekstra", "Tambah harga level pedas ekstra", "number", "Contoh: 1000", { unit: "Rp" }),
    ] },
    { checklistIndex: 3, fields: [
      f("teks_daftar_harga", "Teks daftar harga untuk pembeli", "textarea", "Base, topping, level pedas, minimal belanja", { required: true }),
    ] },
    { checklistIndex: 4, fields: [
      f("foto_porsi_contoh", "Foto etalase dan porsi contoh sudah sesuai isi?", "text", "Contoh: sudah, porsi contoh Rp15.000", { required: true }),
    ] },
  ],
  2: [
    { checklistIndex: 0, fields: [
      f("modal_alat", "Modal alat dari harga daerahmu", "number", "Contoh: 2000000", { unit: "Rp", required: true }),
      f("modal_stok_awal", "Modal stok awal", "number", "Contoh: 1000000", { unit: "Rp", required: true }),
      f("modal_total", "Modal total contoh", "number", "Contoh: 3500000", { unit: "Rp", required: true }),
    ] },
    { checklistIndex: 1, fields: [
      f("hpp_base", "HPP base per porsi", "number", "Contoh: 2600", { unit: "Rp", required: true }),
      f("hpp_topping_utama", "HPP topping utama per item", "textarea", "Contoh:\nTelur Rp1.800\nSosis Rp900\nBakso ayam Rp450/butir", { required: true }),
    ] },
    { checklistIndex: 2, fields: [
      f("hpp_porsi_contoh", "HPP porsi contoh (bahan+kemasan+lain)", "number", "Contoh: 8500", { unit: "Rp/porsi", required: true }),
      f("harga_porsi_contoh", "Harga porsi contoh", "number", "Contoh: 15000", { unit: "Rp/porsi", required: true }),
      f("margin_porsi_contoh", "Margin kotor porsi contoh", "number", "Contoh: 43", { unit: "%" }),
    ] },
    { checklistIndex: 3, fields: [
      f("biaya_tetap_bulan", "Biaya tetap per bulan", "number", "Contoh: 900000", { unit: "Rp/bln", required: true }),
      f("bep_tetap_hari", "Impas biaya tetap saja", "number", "Contoh: 5", { unit: "porsi/hari", required: true }),
      f("bep_plus_pemilik_hari", "Impas + penghasilan pemilik contoh Rp3 jt", "number", "Contoh: 20", { unit: "porsi/hari", required: true }),
    ] },
    { checklistIndex: 4, fields: [
      f("target_porsi_hari", "Target porsi per hari", "number", "Contoh: 30", { unit: "porsi/hari", required: true }),
      f("skenario_rampup", "Skenario penjualan bertahap per bulan", "textarea", "Contoh: bln1 20/hari, bln2 28/hari, bln3 35/hari", { required: true }),
    ] },
  ],
  3: [
    { checklistIndex: 0, fields: [
      f("resep_bumbu_batch", "Resep bumbu dasar per batch (gram)", "textarea", "Kencur, bawang putih, bahan lain untuk berapa porsi", { required: true }),
      f("takaran_bumbu_porsi", "Takaran bumbu per porsi", "text", "Contoh: 1 sendok takar / 30 gram", { required: true }),
    ] },
    { checklistIndex: 1, fields: [
      f("takaran_sambal_level", "Takaran sambal tiap level pedas", "textarea", "Contoh:\nTidak pedas: tanpa sambal\nLevel 1: 1 sendok\nLevel 2: 2 sendok\nLevel 3: 3 sendok", { required: true }),
    ] },
    { checklistIndex: 2, fields: [
      f("urutan_masak", "Urutan dan waktu masak standar", "textarea", "Kuah mendidih, bahan lama matang dulu, sayur/telur akhir", { required: true }),
    ] },
    { checklistIndex: 3, fields: [
      f("aturan_alergi", "Cara menangani pesanan alergi", "textarea", "Tanya alergi, cuci wajan/alat, masak terpisah", { required: true }),
    ] },
  ],
  4: [
    { checklistIndex: 0, fields: [
      f("kelompok_stok", "Kelompok stok kering/frozen/segar dan simpanannya", "textarea", "Kering tertutup, frozen beku, segar cepat pakai", { required: true }),
    ] },
    { checklistIndex: 1, fields: [
      f("pemasok_bahan", "Pemasok, harga, kedaluwarsa tiap belanja", "textarea", "Tanggal, pemasok, item, harga, kedaluwarsa", { required: true }),
    ] },
    { checklistIndex: 2, fields: [
      f("stok_min_maks", "Stok minimum dan maksimum topping laris", "textarea", "Contoh: telur min 2 hari pakai, maks 5 hari pakai", { required: true }),
    ] },
    { checklistIndex: 3, fields: [
      f("aturan_fifo", "Aturan FIFO dan label tanggal", "text", "Stok lama di depan, label tanggal terima", { required: true }),
    ] },
    { checklistIndex: 4, fields: [
      f("bahan_buang", "Bahan buang dan sebabnya", "textarea", "Tanggal, item, jumlah, sebab"),
    ] },
  ],
  5: [
    { checklistIndex: 0, fields: [
      f("daftar_persiapan_buka", "Daftar persiapan sebelum buka", "textarea", "Bumbu, sambal, etalase, gas, kemasan, kembalian", { required: true }),
    ] },
    { checklistIndex: 1, fields: [
      f("tata_etalase", "Tata etalase dan label harga", "text", "Capitan tiap wadah, label terbaca pembeli", { required: true }),
    ] },
    { checklistIndex: 2, fields: [
      f("alur_pesanan", "Alur hitung, bayar, masak, panggil", "textarea", "Hitung di depan pembeli, catat kaki5, urutan nomor", { required: true }),
    ] },
    { checklistIndex: 3, fields: [
      f("aturan_antar", "Aturan WhatsApp, radius, ongkir", "textarea", "Contoh: radius 2 km, ongkir Rp3.000, kuah dipisah", { required: true }),
    ] },
  ],
  6: [
    { checklistIndex: 0, fields: [
      f("katalog_wa", "Katalog WhatsApp: harga, contoh porsi, jam buka", "textarea", "Porsi hemat/contoh/komplit beserta isi dan total", { required: true }),
    ] },
    { checklistIndex: 1, fields: [
      f("harga_kanal_antar", "Harga kanal antar sesudah komisi", "textarea", "HPP + kemasan antar, sisa sesudah komisi", { required: true }),
      f("komisi_ojol", "Komisi aplikasi antar yang dipakai", "number", "Contoh: 20", { unit: "%" }),
    ] },
    { checklistIndex: 2, fields: [
      f("promo_terhitung", "Promo terhitung dan tanggal selesai", "textarea", "Isi promo, biaya HPP-nya, tanggal selesai", { required: true }),
    ] },
    { checklistIndex: 3, fields: [
      f("aturan_komplain", "Aturan perbaikan komplain", "textarea", "Masak ulang/tambah isi/ganti kemasan, catat sebab", { required: true }),
    ] },
  ],
  7: [
    { checklistIndex: 0, fields: [
      f("uraian_tugas", "Uraian tugas dapur, kasir, persiapan, antar", "textarea", "Siapa mengerjakan apa di tiap giliran", { required: true }),
    ] },
    { checklistIndex: 1, fields: [
      f("jadwal_upah", "Jadwal dan upah tertulis", "textarea", "Jam masuk, istirahat, upah, cara dan tanggal bayar", { required: true }),
    ] },
    { checklistIndex: 2, fields: [
      f("latihan_pembantu", "Latihan pembantu sampai lolos standar", "textarea", "Kebersihan, hitung topping, takaran, masak, alergi", { required: true }),
    ] },
    { checklistIndex: 3, fields: [
      f("penilaian_serah_terima", "Penilaian dan serah terima giliran", "textarea", "Rasa, kecepatan, kas, stok etalase, pesanan berjalan", { required: true }),
    ] },
    { checklistIndex: 4, fields: [
      f("aturan_keamanan_dapur", "Aturan keamanan dapur dan kebersihan pekerja", "textarea", "Wajan panas, cabai, sakit tidak pegang makanan", { required: true }),
    ] },
  ],
  8: [
    { checklistIndex: 0, fields: [
      f("catatan_harian", "Catatan harian: porsi, omzet, laris/sepi, buang, komplain", "textarea", "Diisi tiap tutup, lima menit", { required: true }),
    ] },
    { checklistIndex: 1, fields: [
      f("evaluasi_dua_minggu", "Evaluasi dua mingguan terhadap titik impas", "textarea", "Rata-rata porsi/hari vs impas +pemilik contoh 20/hari", { required: true }),
    ] },
    { checklistIndex: 2, fields: [
      f("hitung_ulang_hpp", "Hitung ulang HPP saat harga bahan berubah", "textarea", "Tanggal, bahan yang naik, HPP dan harga baru"),
    ] },
    { checklistIndex: 3, fields: [
      f("status_izin", "Status NIB dan syarat higiene setempat", "textarea", "NIB, dinas yang ditanya, syarat yang berlaku", { required: true }),
    ] },
    { checklistIndex: 4, fields: [
      f("tanda_naik_kelas", "Tanda naik kelas dan tanda berbenah", "textarea", "Antrean konsisten, sisa sehat, stok berputar", { required: true }),
    ] },
  ],
};

export const SEBLAK_PRASMANAN_SOP_DOCUMENTS: TemplateDocument[] = [
  {
    id: "daftar-harga-topping-seblak",
    category: "Daftar harga",
    title: "Daftar Harga Base & Topping Seblak",
    purpose: "Menjadi satu-satunya patokan harga {{nama_usaha}} supaya pembeli bisa menghitung sendiri sebelum mengambil topping dan kasir tidak mengarang harga di tempat.",
    useWhen: "Dipakai di etalase, katalog WhatsApp {{wa}}, dan menu aplikasi antar. Diperbarui setiap harga item berubah, sesudah HPP dihitung ulang.",
    sections: [
      { heading: "Base dan isi dasar", items: ["Base kuah bumbu kencur + kerupuk + makaroni + sayur: Rp________ (contoh awal Rp6.000).", "Isi base ditulis apa adanya. Tambahan di luar isi base dihitung sebagai topping.", "Minimal belanja: Rp________ (contoh Rp12.000), berlaku untuk: __________________."] },
      { heading: "Harga topping per item", items: ["Kering: cuanki Rp____, pilus Rp____, batagor kering Rp____, siomay kering Rp____ per item/porsi kecil.", "Tengah: bakso ayam Rp____/butir, sosis Rp____, otak-otak Rp____, mie/kwetiau Rp____.", "Protein: telur Rp____, ceker Rp____, tulangan Rp____.", "Premium frozen: dumpling Rp____, fish roll Rp____, crab stick Rp____ per butir.", "Contoh susunan: base Rp6.000 + telur Rp3.000 + sosis Rp2.000 + bakso ayam 2 × Rp1.000 + cuanki Rp1.000 + pilus Rp1.000 = Rp15.000."] },
      { heading: "Level pedas dan ketentuan", items: ["Tidak pedas dan level 1–3 termasuk harga base. Level ekstra tambah Rp________.", "Jam operasional {{jam_operasional}}, alamat {{alamat}}, pesan lewat {{wa}}.", "Harga dapat berubah mengikuti harga bahan; harga yang berlaku adalah daftar terbaru di etalase/katalog."] },
    ],
  },
  {
    id: "standar-bumbu-level-pedas-seblak",
    category: "Standar kualitas",
    title: "Standar Bumbu Kencur & Level Pedas Seblak",
    purpose: "Menjaga rasa {{nama_usaha}} sama di setiap porsi: bumbu dasar ditakar, sambal level pedas terukur, dan perubahan resep tercatat.",
    useWhen: "Dipakai setiap membuat batch bumbu/sambal dan setiap memasak porsi. Resep gram diisi dari worksheet Bab 4.",
    sections: [
      { heading: "Bumbu dasar per batch", items: ["Resep batch untuk ________ porsi: kencur ________ gram, bawang putih ________ gram, bahan lain ________________________________________.", "Takaran per porsi: ________ sendok takar / ________ gram. Bumbu dituang memakai takaran, bukan kira-kira.", "Batch baru dicicipi sebelum dijual. Rasa yang meleset diperbaiki di batch, bukan ditambal per porsi."] },
      { heading: "Sambal dan level pedas", items: ["Tidak pedas: tanpa sambal. Level 1: ________ takaran. Level 2: ________. Level 3: ________. Level ekstra: ________ + tambah harga Rp________.", "Sambal dibuat terpisah dari bumbu dasar dan dicicipi tiap batch; pedas cabai bisa beda walau gramnya sama.", "Dilarang mengencerkan sambal diam-diam saat cabai mahal. Keputusan takaran/harga ditulis di dokumen ini."] },
      { heading: "Perubahan resep", items: ["Tanggal ________, bahan yang diubah __________________, alasan __________________, hasil cicip __________________.", "Ubah satu bahan sekali waktu. Resep lama tidak dihapus, dicoret dan diberi tanggal supaya bisa kembali bila hasil baru lebih buruk."] },
    ],
  },
  {
    id: "sop-masak-saji-seblak",
    category: "SOP operasional",
    title: "SOP Masak & Saji Seblak Prasmanan",
    purpose: "Mengatur satu pesanan {{nama_usaha}} dari hitung topping sampai saji panas, dengan urutan masak yang menjaga tekstur dan hitungan yang bisa dicek pembeli.",
    useWhen: "Dipakai setiap pesanan makan di tempat, bungkus, dan antar pada jam operasional {{jam_operasional}}.",
    sections: [
      { heading: "Hitung dan terima pesanan", items: ["Hitung base + tiap topping di depan pembeli, sebut total dan level pedasnya, catat pembayaran di aplikasi kaki5.", "Tanyakan alergi dan pilihan tidak pedas. Pesanan alergi diberi tanda terlihat dan dimasak terpisah sesudah wajan/alat dibersihkan.", "Pesanan masuk urutan nomor. Perkiraan waktu tunggu disampaikan apa adanya."] },
      { heading: "Urutan masak standar", items: ["Kuah dan bumbu takaran standar dididihkan. Bahan yang lama matang masuk dulu: __________________.", "Kerupuk dan makaroni menyusul sampai kenyal, tidak lembek. Sayur dan telur masuk di akhir: __________________.", "Topping kering (cuanki/pilus/batagor) direndam kuah panas sebentar di akhir supaya tidak hancur.", "Cek rasa kuah dan level pedas sebelum saji. Porsi tidak menunggu lama; panggil nama/nomor saat siap."] },
      { heading: "Bungkus dan antar", items: ["Kemasan tertutup rapat dan tahan panas. Kuah dipisah bila perjalanan lebih dari ________ menit.", "Level pedas dan nama pembeli ditulis di kemasan. Radius antar ________ km, ongkir Rp________, minimal belanja Rp________.", "Pesanan yang salah isi/level ditangani mengikuti aturan komplain di Script WhatsApp Seblak."] },
    ],
  },
  {
    id: "kartu-stok-fifo-seblak",
    category: "Stok",
    title: "Kartu Stok & Rotasi FIFO Bahan Seblak",
    purpose: "Mencatat stok kering, frozen, dan segar {{nama_usaha}} supaya yang lama dipakai duluan, belanja mengikuti stok minimum, dan bahan kedaluwarsa tidak terjual.",
    useWhen: "Diisi setiap bahan datang, etalase diisi, dan bahan dibuang. Disamakan dengan stok aplikasi kaki5 pada hari yang sama.",
    sections: [
      { heading: "Catatan masuk dan keluar", items: ["Tanggal ________, item __________________, masuk ________, keluar ________, sisa ________, kedaluwarsa ____________.", "Stok lama di depan, stok baru di belakang. Wadah yang dibuka diberi label tanggal terima.", "Etalase diisi dari stok tertua. Dilarang membuka kemasan baru mendahului stok lama yang masih layak."] },
      { heading: "Stok minimum dan maksimum", items: ["Item laris ________: minimum ________ (cukup ____ hari), maksimum ________. Di bawah minimum masuk daftar belanja; di atas maksimum berhenti belanja item itu.", "Bahan segar (sayur, telur, cabai) dibeli mengikuti kecepatan pakai, bukan promo.", "Frozen yang mencair dan berbau, kemasan sobek, dan bahan lewat kedaluwarsa tidak dijual; dicatat sebagai buang."] },
      { heading: "Bahan buang", items: ["Tanggal ________, item __________________, jumlah ________, sebab: kedaluwarsa / rusak / sisa etalase / lain ____________.", "Buang berulang di item yang sama dibahas di evaluasi: kurangi stok, keluarkan varian, atau perbaiki cara simpan."] },
    ],
  },
  {
    id: "cek-terima-bahan-seblak",
    category: "Stok",
    title: "Cek Terima Bahan & Pemasok Seblak",
    purpose: "Memastikan bahan yang masuk ke {{nama_usaha}} layak, harganya tercatat untuk HPP, dan pemasok dibandingkan termasuk ongkirnya.",
    useWhen: "Dipakai setiap belanja kering, frozen, telur, sayur, dan bumbu, dari pasar, grosir, maupun toko online.",
    sections: [
      { heading: "Cek saat bahan datang", items: ["Kemasan utuh, label dan kedaluwarsa terbaca untuk produk kemasan. Frozen masih beku keras dan tidak berbau; yang sudah mencair ditolak/dikembalikan sesuai kesepakatan pemasok.", "Telur retak, sayur busuk, kerupuk/topping kering lembap atau berjamur tidak diterima sebagai stok jual.", "Timbang/hitung jumlah di depan pengantar bila memungkinkan; selisih dicatat saat itu juga."] },
      { heading: "Catat harga untuk HPP", items: ["Tanggal ________, pemasok __________________, item __________________, jumlah ________, harga Rp________, ongkir Rp________, kedaluwarsa ____________.", "Harga per butir/per gram dihitung dari nota ini dan dipakai memperbarui HPP Bab 3 serta daftar harga bila perlu.", "Bandingkan pemasok lokal dan online termasuk ongkir dan risiko stok menumpuk, bukan harga satuan saja."] },
      { heading: "Simpan sesuai kelompok", items: ["Kering: tertutup, kering, jauh dari lantai. Frozen: langsung beku. Segar: dipakai lebih dulu mengikuti FIFO.", "Bahan baru tidak menimbun bahan lama; label tanggal terima ditempel sebelum masuk rak/freezer."] },
    ],
  },
  {
    id: "kebersihan-alergi-seblak",
    category: "Keamanan pangan",
    title: "Kebersihan Etalase, Alergi & Keamanan Dapur Seblak",
    purpose: "Menjaga etalase prasmanan {{nama_usaha}} bersih, pesanan alergi ditangani terpisah, dan dapur pedas aman untuk pekerja dan keluarga.",
    useWhen: "Dipakai setiap buka, selama jam operasional {{jam_operasional}}, dan setiap menerima pesanan alergi/tidak pedas.",
    sections: [
      { heading: "Etalase dan tangan pembeli", items: ["Capitan bersih di tiap wadah; pembeli mengambil memakai capitan, bukan tangan. Wadah dan capitan dicuci berkala dan saat kotor.", "Topping etalase yang terkena tangan, berubah bau, atau seharian terbuka tidak dikembalikan ke stok jual; dicatat sebagai buang.", "Pekerja cuci tangan sebelum memegang makanan, sesudah memegang uang/sampah/cabai, dan sesudah dari toilet. Yang sakit perut/demam tidak memegang makanan jadi."] },
      { heading: "Alergi dan tidak pedas", items: ["Tanyakan alergi udang/seafood, telur, dan bahan bumbu lain yang dipakai. Sampaikan bahan apa adanya; jangan menjanjikan bebas alergen mutlak.", "Pesanan alergi: wajan dan alat dibersihkan, masak terpisah, kuah baru. Tidak pedas berarti tanpa sambal.", "Keluhan kesehatan berat diarahkan ke layanan kesehatan terdekat; catat pesanan dan bahannya untuk ditelusuri."] },
      { heading: "Keamanan dapur", items: ["Pegangan wajan panas menghadap aman, lap kering untuk memegang yang panas, jauhkan anak dan hewan dari area masak/etalase.", "Sesudah memegang cabai cuci tangan dan jangan menggosok mata. Pisau dan blender dipakai serta disimpan dengan aman."] },
    ],
  },
  {
    id: "script-wa-seblak",
    category: "Penjualan",
    title: "Script WhatsApp Order, Level Pedas & Komplain Seblak",
    purpose: "Membantu {{nama_usaha}} menerima pesanan WhatsApp yang lengkap sejak chat pertama: isi topping, level pedas, alergi, total, dan cara ambil/antar.",
    useWhen: "Dipakai di nomor {{wa}} pada jam operasional {{jam_operasional}}. Ganti contoh harga mengikuti daftar harga terbaru.",
    sections: [
      { heading: "Sapaan dan contoh susunan", items: ["Halo, terima kasih sudah menghubungi {{nama_usaha}}. Base kuah+kerupuk+makaroni+sayur Rp________, topping mulai Rp________ per item. Contoh porsi Rp15.000: base + telur + sosis + bakso ayam 2 + cuanki + pilus. Mau susun sendiri atau pakai contoh porsi?", "Kirim daftar harga/foto etalase terbaru. Sebut minimal belanja Rp________ dan jam operasional {{jam_operasional}}."] },
      { heading: "Konfirmasi pesanan", items: ["Baik, saya ulang ya: isi __________________, level pedas ________, alergi __________________, total Rp________. Diambil sendiri di {{alamat}} atau diantar? Ongkir Rp________, perkiraan siap ________ menit.", "Pesanan dibuat sesudah konfirmasi total. Pembayaran: __________________. Bila level pedas atau isi berubah, total dihitung ulang dan dikonfirmasi lagi."] },
      { heading: "Komplain dan perbaikan", items: ["Mohon maaf atas ketidaknyamanannya. Boleh saya tahu masalahnya: level pedas / isi / kemasan / waktu tunggu? Saya cek pesanannya sekarang.", "Perbaikan mengikuti aturan usaha: masak ulang / tambah isi yang kurang / ganti kemasan / lain ____________. Sampaikan pilihan dan waktunya dengan jelas.", "Catat komplain, sebab, dan perbaikannya di catatan harian. Ucapkan terima kasih dan undang pesan lagi tanpa memaksa."] },
    ],
  },
  {
    id: "catatan-harian-kas-seblak",
    category: "Keuangan",
    title: "Catatan Harian, Kas & Evaluasi Seblak",
    purpose: "Menghubungkan kas {{nama_usaha}} dengan sebab di balik angkanya: porsi terjual, topping laris/sepi, bahan buang, dan komplain.",
    useWhen: "Diisi setiap tutup hari dan dibaca ulang tiap dua minggu bersama catatan aplikasi kaki5.",
    sections: [
      { heading: "Tutup hari lima menit", items: ["Tanggal ________, porsi terjual ________, omzet Rp________, kas tunai Rp________, transfer/QRIS Rp________, selisih kas Rp________ dan sebabnya ____________.", "Topping paling laris __________________, paling sepi __________________, level pedas terbanyak ________, jam paling ramai ________.", "Bahan buang __________________ sebab ____________. Komplain __________________ perbaikan ____________."] },
      { heading: "Evaluasi dua mingguan", items: ["Rata-rata porsi per hari ________, dibandingkan impas biaya tetap ________/hari dan impas +penghasilan pemilik ________/hari.", "Item yang stoknya tidak berputar: __________________. Keputusan: kurangi stok / keluarkan varian / ubah harga.", "Harga bahan yang berubah: __________________. HPP dihitung ulang tanggal ____________, daftar harga diperbarui: ya/tidak."] },
      { heading: "Keputusan naik kelas atau berbenah", items: ["Naik kelas dipertimbangkan bila antrean konsisten, sisa sehat sesudah ambilan pemilik, dan stok berputar tanpa banyak buang.", "Berbenah dulu bila buang tinggi, komplain rasa berulang, atau porsi jauh di bawah impas berminggu-minggu. Tulis satu perbaikan utama periode berikutnya: ________________________________________."] },
    ],
  },
  {
    id: "uraian-tugas-seblak",
    category: "SDM",
    title: "Uraian Tugas Dapur, Kasir & Antar Seblak",
    purpose: "Membagi kerja {{nama_usaha}} mengikuti alur pesanan supaya rasa, hitungan, dan kebersihan tidak bergantung pada satu orang saja.",
    useWhen: "Dipakai saat kerja sendiri sebagai daftar periksa, dan saat mulai dibantu pembantu/karyawan.",
    sections: [
      { heading: "Dapur", items: ["Menyiapkan bumbu batch dan sambal level, memasak per porsi sesuai standar, menangani pesanan alergi/tidak pedas.", "Menjaga takaran bumbu dan urutan masak; porsi latihan pembantu dicicipi sebelum dijual.", "Mencatat bahan habis dan bahan buang dari dapur."] },
      { heading: "Kasir dan etalase", items: ["Menyambut pembeli, memastikan capitan dan label harga rapi, menghitung base + topping di depan pembeli, mencatat pembayaran di kaki5.", "Menanyakan level pedas dan alergi, memberi nomor pesanan, memanggil saat siap.", "Menjaga kas dan kembalian; selisih kas dicatat di catatan harian, bukan ditutup diam-diam."] },
      { heading: "Persiapan, bersih-bersih, dan antar", items: ["Potong sayur, isi etalase dari stok tertua, cuci wadah/wajan, tutup bahan kering, kembalikan frozen ke freezer.", "Antar hanya dalam radius ________ km dan bila dapur/kasir tetap terpegang. Kuah dipisah untuk perjalanan jauh.", "Serah terima giliran memakai dokumen Pelatihan, Penilaian & Serah Terima Seblak."] },
    ],
  },
  {
    id: "jadwal-upah-seblak",
    category: "SDM",
    title: "Jadwal, Upah & Pembayaran Pembantu Seblak",
    purpose: "Menulis jadwal mengikuti jam ramai {{nama_usaha}} dan upah yang disepakati sebelum mulai, supaya tidak ada salah paham di tengah jalan.",
    useWhen: "Dipakai setiap menyusun jadwal mingguan dan setiap pembayaran upah. Isian disepakati bersama pembantu/karyawan.",
    sections: [
      { heading: "Jadwal giliran", items: ["Hari ________, jam masuk ________, jam istirahat ________, jam pulang ________, tugas utama __________________.", "Jadwal mengikuti catatan jam ramai. Perubahan jadwal disampaikan sebelum hari H dan dicatat.", "Yang memegang kasir tiap giliran ditulis namanya: ________________________________________."] },
      { heading: "Upah dan pembayaran", items: ["Upah Rp________ per hari/minggu/bulan (lingkari), uang makan/transport Rp________, dibayar setiap ____________ lewat ____________.", "Tanggal ________, dibayar Rp________, diterima oleh __________________, tanda tangan/paraf ____________.", "Potongan hanya yang disepakati tertulis: ________________________________________. Bonus bila ada dihitung dari catatan, bukan janji lisan."] },
      { heading: "Aturan kerja sederhana", items: ["Datang bersih, cuci tangan, ikat rambut bila perlu. Sakit perut/demam tidak memegang makanan jadi; kabari sebelum giliran.", "Makanan untuk pekerja: ________________________________________. Barang usaha tidak dibawa pulang tanpa izin pemilik."] },
    ],
  },
  {
    id: "pelatihan-penilaian-serah-terima-seblak",
    category: "SDM",
    title: "Pelatihan, Penilaian & Serah Terima Seblak",
    purpose: "Melatih pembantu {{nama_usaha}} berurutan sampai lolos standar rasa dan hitungan, lalu menilai dan menyerahterimakan giliran dengan catatan.",
    useWhen: "Dipakai untuk pembantu baru, penilaian berkala, dan setiap pergantian giliran dapur/kasir.",
    sections: [
      { heading: "Urutan latihan", items: ["Tahap 1 kebersihan: cuci tangan, capitan etalase, pisah bahan mentah dan matang. Lolos tanggal ________.", "Tahap 2 hitungan: base + topping, level pedas, alergi, pembayaran kaki5. Lolos tanggal ________.", "Tahap 3 dapur: takaran bumbu/sambal, urutan masak, cicip porsi latihan. Lolos tanggal ________ sebelum memasak porsi pembeli.", "Tahap 4 komplain: mendengar, mengulang masalah, menawarkan perbaikan sesuai aturan."] },
      { heading: "Penilaian berkala", items: ["Nama __________________, periode ____________. Rasa: ____/5, kecepatan: ____/5, hitungan kasir: ____/5, kebersihan: ____/5, sikap ke pembeli: ____/5.", "Yang sudah baik: ________________________________________. Satu perbaikan utama: ________________________________________, dicek lagi tanggal ____________."] },
      { heading: "Serah terima giliran", items: ["Tanggal/jam ____________, dari __________________ ke __________________. Kas Rp________, stok etalase yang menipis __________________, pesanan berjalan __________________.", "Masalah hari ini dan tindak lanjutnya: ________________________________________.", "Tanda tangan yang menyerahkan ____________, yang menerima ____________."] },
    ],
  },
];
