/* Data FAQ Ide Bisnis by KasirSolo (keputusan pemilik 2026-12-12):
   beranda hanya menampilkan maksimal 5 pertanyaan terpenting
   (HOME_FAQ_IDS, jawaban ringkas `short`), sisanya hidup lengkap di
   halaman khusus FAQ (#faq) berkategori supaya mudah dibaca calon
   pembeli dan strukturnya siap SEO (judul halaman, heading kategori,
   pertanyaan sebagai heading, data terstruktur FAQPage di App.tsx).
   Satu sumber data untuk beranda + halaman FAQ supaya jawabannya
   tidak bercabang. Isi mengikuti produk yang benar-benar berjalan
   dan halaman legal (legal.tsx): blueprint digital di web, preview
   gratis bab awal, pembayaran manual QRIS/transfer + upload bukti,
   akses sesudah verifikasi admin, lisensi bundle mengikuti ketentuan
   masing-masing aplikasi, Akun Kasol WA + PIN, refund produk digital
   dengan pengecualian maks 7 hari. Harga tidak ditulis di sini —
   harga selalu dari Katalog Control saat checkout. */

import { PACKAGE_TEMPLATE } from "../../lib/package";
import { BUSINESS_IDENTITY } from "../../data/identity";

export interface FaqEntry {
  id: string;
  question: string;
  /* Jawaban lengkap halaman FAQ, satu string per paragraf. */
  answer: string[];
  /* Jawaban ringkas khusus beranda; tanpa ini paragraf pertama
     jawaban lengkap yang dipakai. */
  short?: string;
}

export interface FaqCategory {
  id: string;
  title: string;
  items: FaqEntry[];
}

export const FAQ_CATEGORIES: FaqCategory[] = [
  {
    id: "blueprint-paket",
    title: "Blueprint & pilihan paket",
    items: [
      {
        id: "faq-apa-itu-blueprint",
        question: "Apa itu blueprint Ide Bisnis?",
        answer: [
          "Blueprint adalah sistem panduan menjalankan satu jenis usaha, bukan sekadar judul ide. Isinya bab materi yang jumlah dan urutannya mengikuti konteks usahanya — riset, hitungan modal, SOP, marketing, manajemen SDM, sampai target jalan — dilengkapi checklist eksekusi dan worksheet untuk menghitung angka usahamu sendiri.",
          "Bab yang relevan merujuk dokumen panduan menjalankannya, jadi materi menjelaskan urutannya dan dokumennya menjadi alat kerjanya. Semuanya dipelajari langsung di web dan nempel ke Akun Kasol kamu, dengan progress belajar tersimpan per akun.",
        ],
      },
      {
        id: "faq-pdf",
        question: "Apakah dapat file PDF?",
        short:
          "Tidak. Blueprint dipelajari langsung di web lewat akunmu, supaya selalu versi terbaru dan progress belajar tersimpan. Dokumen Template SOP per dokumen bisa disalin dan diunduh sebagai PDF.",
        answer: [
          "Tidak. Blueprint dipelajari langsung di web lewat akunmu, supaya selalu versi terbaru dan progress belajar tersimpan. Tidak ada file PDF materi yang bisa di-forward; aksesnya terikat akunmu.",
          "Yang bisa diunduh sebagai PDF adalah dokumen Template SOP per dokumen — termasuk salinan yang sudah kamu sesuaikan sendiri pada paket +SOP — supaya bisa dicetak dan dipakai di tempat usaha.",
        ],
      },
      {
        id: "faq-preview-gratis",
        question: "Bisa lihat isinya dulu sebelum membeli?",
        answer: [
          "Bisa. Bab awal tiap blueprint (Bab 1–2) dapat dibaca sebagai preview gratis sebelum kamu membayar, dan satu dokumen pertama tiap blueprint terbuka sebagai contoh Template SOP untuk dibaca, dipersonalisasi, disalin, dan diunduh. Blueprint berlabel Gratis di katalog/detail semua bab materinya terbuka tanpa pembayaran — langsung buka materinya, tanpa checkout.",
          "Manfaatkan preview itu untuk memastikan blueprint dan paket yang kamu pilih memang sesuai kebutuhan usahamu, karena sesudah pembayaran terverifikasi dan akses terbuka, pembayaran produk digital pada dasarnya tidak dapat dikembalikan.",
        ],
      },
      {
        id: "faq-paket",
        question: "Apa beda paket Blueprint Saja, +SOP, dan +Aplikasi +SOP?",
        short:
          "Blueprint Saja berisi materi bab, checklist, dan worksheet di web. +SOP menambah perpustakaan dokumen SOP khusus blueprint itu. +Aplikasi +SOP menambah aplikasi Kasol pendukung sekaligus SOP-nya.",
        answer: [
          ...PACKAGE_TEMPLATE.map((tpl) => `${tpl.label}: ${tpl.desc}`),
          "Sebagian blueprint tidak memakai aplikasi pendukung. Blueprint seperti itu tidak menawarkan paket beraplikasi — pilihannya Blueprint Saja dan, bila tersedia, Blueprint + SOP. Sebagian blueprint lama masih menawarkan paket Blueprint + Aplikasi; paket itu tampil apa adanya di halaman detailnya.",
          "Harga tiap paket yang ditawarkan tampil di halaman detail blueprint; paket yang tidak tampil di sana berarti lagi tidak ditawarkan untuk blueprint itu. Harga yang kamu bayar adalah harga yang tercatat pada pesananmu saat checkout. Paket Blueprint Saja berlabel Gratis tidak perlu dibayar; paket lain blueprint itu tetap berbayar sesuai harga yang tampil bila kamu memilihnya. Di katalog, blueprint diurutkan dari yang gratis, lalu harga paket termurah.",
        ],
      },
      {
        id: "faq-bundle",
        question: "Apa itu paket bundle?",
        answer: [
          "Paket bundle adalah blueprint plus aplikasi Kasol yang cocok dengan jenis usahanya, untuk blueprint yang memang memakai aplikasi pendukung. Jadi kamu tidak hanya belajar caranya, tetapi juga punya aplikasi pendukung untuk menjalankan operasionalnya. Blueprint yang tidak memakai aplikasi tidak punya paket bundle.",
          "Lisensi aplikasi bundle menempel pada Akun Kasolmu dan tidak dibatasi jumlah perangkat — masuk dengan akun yang sama di perangkat mana pun; perangkat yang memakai akun tetap dapat terpantau untuk keamanan. Data produk, menu, stok, dan data operasional lain di aplikasi bundle kamu isi sendiri di aplikasi tersebut.",
        ],
      },
      {
        id: "faq-template",
        question: "Apa isi paket +SOP?",
        answer: [
          "Template SOP dan dokumen operasional di luar aplikasi, disesuaikan dengan konteks tiap blueprint — bukan satu template umum. Isi dokumen tiap blueprint tampil di tab Template halaman detailnya, jadi kamu bisa melihat daftarnya sebelum memilih paket.",
          "Tiap blueprint juga dapat dokumen SDM khusus usahanya — uraian tugas, jadwal & upah, pelatihan–penilaian–serah terima — yang dibahas dan dirujuk dari bab manajemennya, karena blueprint ini sistem panduan menjalankan bisnis: materi bab menjelaskan urutannya, dokumennya alat kerjanya.",
          "Dokumennya dibuka di web sesudah pesanan paket itu terverifikasi, dan fitur editnya termasuk paket ini: isinya bisa kamu sesuaikan sendiri — tambah poin yang belum ada, hapus yang tidak perlu — sebagai salinan versi sendiri yang tersimpan di akunmu tanpa mengubah dokumen aslinya, lalu disalin atau diunduh sebagai PDF versi editmu per dokumen. Satu dokumen pertama tiap blueprint terbuka sebagai contoh untuk dibaca, dipersonalisasi, disalin, dan diunduh; edit isinya terbuka sesudah paket +SOP terverifikasi.",
        ],
      },
      {
        id: "faq-data-aplikasi",
        question: "Data produk atau menu di aplikasi bundle terisi otomatis?",
        answer: [
          "Tidak. Template SOP di web adalah dokumen panduan operasional, bukan data yang terisi otomatis ke aplikasi. Data produk, menu, stok, dan data operasional lain di aplikasi bundle tetap kamu isi sendiri di aplikasinya, mengikuti panduan bab materinya.",
        ],
      },
      {
        id: "faq-kelas-harga",
        question: "Kenapa kelas harga antarblueprint bisa beda jauh?",
        answer: [
          "Karena kelas usahanya memang berbeda: blueprint yang usahanya butuh lokasi, stok, atau peralatan besar biasanya paketnya menggabungkan panduan dengan aplikasi pendukung untuk operasionalnya, sedangkan blueprint rumahan modal kecil adalah langkah pertama yang lebih ringan. Harga dan isi tiap paket yang ditawarkan tampil di halaman detail blueprint itu — bandingkan dengan modal usaha dan perputaran usahanya, bukan hanya dengan blueprint lain.",
        ],
      },
      {
        id: "faq-pilih-blueprint",
        question: "Modal saya terbatas, bagaimana memilih blueprint yang cocok?",
        answer: [
          "Mulai dari yang kamu punya. Di katalog kamu bisa menyaring blueprint berdasarkan modal dan tempat usaha — bisa dari rumah atau yang perlu tempat usaha — lalu membandingkan maksimal 3 blueprint berdampingan, termasuk modal, margin kotor, BEP, dan harga paketnya.",
          "Sebelum memutuskan, baca preview gratis bab awalnya dan coba Kalkulator Untung gratis dengan harga bahan di daerahmu, supaya pilihanmu berdasarkan angka, bukan tebakan atau ikut tren.",
        ],
      },
    ],
  },
  {
    id: "akun-kasol",
    title: "Akun Kasol",
    items: [
      {
        id: "faq-akun-aplikasi-lain",
        question: "Saya sudah punya Akun Kasol dari aplikasi lain, perlu daftar lagi?",
        answer: [
          "Tidak perlu. IdeBisnis memakai Akun Kasol yang sama dengan aplikasi Kasol lain — masuk saja dengan nomor WA dan PIN yang sama.",
          "Satu Akun Kasol dapat dipakai masuk ke aplikasi KasirSolo lain; hak akses di tiap aplikasi mengikuti pembelian dan peran akunmu di aplikasi tersebut.",
        ],
      },
      {
        id: "faq-daftar-akun",
        question: "Belum punya Akun Kasol, bagaimana cara daftarnya?",
        answer: [
          "Daftar dari tab Daftar pada gerbang masuk di halaman Blueprint Saya atau saat checkout: isi nama lengkap, nomor WhatsApp, dan PIN 6 digit, lalu ulangi PIN-nya. Sesudah itu kamu langsung masuk dan blueprint serta progress belajarmu nempel ke akun tersebut.",
          "Jaga PIN-mu dan jangan bagikan ke siapa pun, termasuk yang mengaku admin — admin tidak akan pernah meminta PIN-mu.",
        ],
      },
      {
        id: "faq-lupa-pin",
        question: "Saya lupa PIN Akun Kasol, bagaimana?",
        answer: [
          "PIN tidak bisa direset sendiri dari halaman masuk. Hubungi admin KasirSolo lewat WhatsApp dari tautan lupa PIN di halaman masuk, dan admin akan membantu proses resetnya sesudah memastikan permintaan itu benar berasal dari pemilik akun.",
        ],
      },
      {
        id: "faq-progress",
        question: "Progress belajar dan isian worksheet tersimpan di mana?",
        answer: [
          "Progress checklist, isian worksheet, dan salinan dokumen Template SOP yang kamu sesuaikan tersimpan mengikuti akunmu, jadi bisa dilanjutkan antarperangkat sesudah masuk dengan Akun Kasol yang sama.",
          "Materi dibuka berurutan: checklist bab harus terverifikasi dulu sebelum bab berikutnya terbuka, supaya langkahmu tidak melompat dan hitungan worksheet-nya lengkap.",
        ],
      },
    ],
  },
  {
    id: "pembayaran",
    title: "Pembayaran & verifikasi",
    items: [
      {
        id: "faq-bayar",
        question: "Bagaimana cara bayarnya?",
        short:
          "QRIS atau transfer bank sesuai harga katalog saat checkout, lalu upload bukti bayarnya di Blueprint Saya. Sesudah admin memverifikasi, blueprint langsung terbuka di Blueprint Saya.",
        answer: [
          "Pembayaran dilakukan secara manual lewat QRIS atau transfer bank ke tujuan pembayaran yang ditampilkan saat checkout, sesuai harga katalog yang tercatat pada pesananmu. Sesudah membayar, upload bukti bayarnya di halaman Blueprint Saya.",
          "Kamu juga dapat mengonfirmasi pembayaran ke admin lewat tombol WhatsApp pada kartu pesananmu. Sesudah admin memverifikasi pembayaranmu, blueprint langsung terbuka di Blueprint Saya tanpa perlu membayar ulang.",
        ],
      },
      {
        id: "faq-bukti-bayar",
        question: "Bukti bayar diupload di mana dan formatnya apa?",
        answer: [
          "Bukti bayar diupload dari kartu pesananmu di halaman Blueprint Saya, sesudah pesanan dibuat. Formatnya gambar JPG, PNG, atau WebP dengan ukuran maksimal 5 MB.",
          "Bukti bayar bersifat privat: hanya dipakai untuk verifikasi oleh admin, tidak dipublikasikan, dan hanya dapat dibuka oleh pemilik pesanan dan admin yang memverifikasi. Bila bukti tidak terbaca atau tidak sesuai, admin dapat meminta bukti ulang.",
        ],
      },
      {
        id: "faq-verifikasi-lama",
        question: "Sesudah bayar, berapa lama sampai akses terbuka?",
        short:
          "Pembayaran diverifikasi manual oleh admin sesudah bukti bayar diupload. Status pesanan bisa dipantau kapan pun di Blueprint Saya, dan akses terbuka begitu statusnya terverifikasi.",
        answer: [
          "Pembayaran diverifikasi manual oleh admin sesudah kamu upload bukti bayar di Blueprint Saya. Kami belum menjanjikan batas waktu verifikasi tertentu, jadi tidak ada janji \"pasti sekian jam\".",
          "Yang pasti, status pesananmu bisa dipantau kapan pun di Blueprint Saya, ada tombol konfirmasi WhatsApp ke admin dari kartu pesananmu, dan akses terbuka begitu statusnya terverifikasi tanpa perlu membayar ulang.",
        ],
      },
      {
        id: "faq-kode-promo",
        question: "Saya punya kode promo atau kode referral, dipakai di mana?",
        answer: [
          "Kode promo dimasukkan saat checkout di kolom kode referral / promo / diskon — potongannya dicek langsung untuk paket terpilih dan ringkasan pesanan menampilkan harga sebelum diskon, potongan promo, dan total bayarnya. Kosongkan saja bila tidak punya kode promo, harga paket tetap sama.",
          "Kalau kamu datang dari tautan undangan, kode pengundangmu otomatis terbawa sampai checkout selama 30 hari sejak klik terakhir — tidak perlu diketik manual, dan kamu dapat diskon 5% untuk pembelian pertamamu. Kode promo yang kamu punya tetap bisa dimasukkan saat checkout dan boleh ditumpuk dengan referral; kamu yang memilih lewat pilihan di checkout. Skema fee untuk pemilik kodenya bertingkat — rinciannya di pertanyaan fee referral di bawah dan di kartu Program Referral pada Blueprint Saya.",
        ],
      },
      {
        id: "faq-referral-fee",
        question: "Bagaimana skema fee referralnya?",
        answer: [
          "Setiap Akun Kasol punya kode referral sendiri — lihat dan salin kodemu di kartu Program Referral pada halaman Blueprint Saya. Bagikan blueprint lewat tombol Bagikan: selama kamu masuk, tautannya otomatis membawa kodemu, dan fee dihitung dari penjualan terverifikasi yang memakai kodemu.",
          "Feenya bertingkat per bulan kalender mengikuti item terverifikasi bulan itu: Bronze 8% untuk 1–10 item, Silver 10% untuk 11–50 item, dan Gold 15% mulai 51 item. Persen tier final berlaku ke semua item bulan itu, tier reset tiap awal bulan, dan fee maksimal Rp300.000 per item.",
          "Fee siap cair bisa diajukan pencairannya dari panel Referral & Fee di Blueprint Saya bila totalnya mencapai minimal Rp100.000; jadwal cair mitra maksimal tanggal 7 dan user biasa maksimal tanggal 14 bulan berikutnya. Kode referral tidak bisa dipakai untuk pesananmu sendiri.",
        ],
      },
      {
        id: "faq-harga-berubah",
        question: "Harga paket bisa berubah?",
        answer: [
          "Harga paket, isi blueprint, dan fitur layanan dapat berubah dari waktu ke waktu. Perubahan harga tidak mengubah harga pesanan yang sudah tercatat — harga yang berlaku untuk pesananmu adalah harga saat checkout.",
        ],
      },
      {
        id: "faq-refund",
        question: "Kalau ternyata tidak cocok, bisa refund?",
        short:
          "Karena produk digital, sesudah akses terbuka pembayaran pada dasarnya tidak dapat dikembalikan — makanya ada preview gratis. Keadaan seperti pembayaran dobel dapat diajukan dan ditinjau per kasus.",
        answer: [
          "Karena ini produk digital, sesudah pembayaran terverifikasi dan akses terbuka pada dasarnya pembayaran tidak dapat dikembalikan — makanya ada preview gratis bab awal dan contoh dokumen template untuk dibaca dulu sebelum membayar.",
          "Keadaan yang dapat diajukan untuk ditinjau: pembayaran dobel atau kelebihan bayar, akses gagal dibuka dan tidak teratasi sesudah dilaporkan, atau kesalahan penagihan dari kami. Pengajuan lewat WhatsApp admin dengan kode pesanan, dan hasilnya mengikuti peninjauan per kasus — bukan jaminan disetujui. Rinciannya di Kebijakan Refund di bagian bawah halaman.",
        ],
      },
    ],
  },
  {
    id: "belajar-angka",
    title: "Belajar & angka estimasi",
    items: [
      {
        id: "faq-angka",
        question: "Angka modal, BEP, dan balik modal itu janji hasil?",
        answer: [
          "Bukan janji hasil — itu estimasi awal supaya kamu bisa membandingkan ide sebelum keluar modal. Margin di detail blueprint adalah margin kotor (sebelum biaya tetap dan gaji pemilik), angka volume di detail berlabel definisinya (BEP biaya tetap saja, atau BEP/target sehat termasuk penghasilan pemilik), dan balik modalnya rentang termasuk masa volume naik bertahap.",
          "Di Kalkulator Untung gratis kamu bisa mengganti semua angka contoh dengan harga bahan di daerahmu, termasuk memisahkan BEP biaya tetap saja dari BEP termasuk target penghasilanmu. Hasil usahamu tetap bergantung pada lokasi, harga bahan, cara menjalankan usaha, dan kondisi pasar di tempatmu.",
        ],
      },
      {
        id: "faq-kalkulator",
        question: "Kalkulator Untung itu gratis?",
        answer: [
          "Gratis. Kalkulator Untung bisa dicoba dari beranda dan halaman detail blueprint untuk menghitung estimasi modal, HPP, margin, dan titik balik modal (BEP) dengan angkamu sendiri, sebelum memutuskan membeli blueprint apa pun.",
        ],
      },
      {
        id: "faq-gaptek",
        question: "Saya gaptek dan belum pernah usaha, bisa ikut?",
        answer: [
          "Bisa. Bab awal tiap blueprint gratis dibaca tanpa bayar, materi dibuka berurutan bab demi bab dengan checklist yang menuntun langkah berikutnya, dan dokumen templatenya bisa dipersonalisasi, disalin, dan diunduh PDF.",
          "Ada asisten AI di semua halaman: di luar belajar ia Asisten Ide Bisnis yang membantu memilih blueprint dan paket, di halaman belajar ia Mentor Kasol yang menemani bab, checklist, dan worksheet-mu.",
        ],
      },
      {
        id: "faq-mentor",
        question: "Asisten AI-nya sudah bisa dipakai?",
        answer: [
          "Bisa. Tombol asistennya ada di semua halaman dengan peran yang menyesuaikan: di beranda, katalog, detail, checkout, Blueprint Saya, FAQ, dan halaman legal ia Asisten Ide Bisnis — membantu memilih dan membandingkan blueprint, menjelaskan harga, paket, estimasi, cara beli, dan verifikasi dari katalog yang sedang tayang. Di halaman belajar asisten yang sama berperan sebagai Mentor Kasol, menemani bab yang sedang kamu pelajari termasuk worksheet dan SOP-nya.",
          "Memakai asisten wajib masuk Akun Kasol karena kuota tanyanya nempel ke akunmu dan dipakai bersama kedua peran itu. Pertanyaan beserta konteks halaman (atau konteks bab dan worksheet di halaman belajar) dipakai untuk menjawab pertanyaanmu; isi pertanyaan dan jawaban tidak disimpan sebagai riwayat, yang dicatat hanya hitungan pemakaian kuota. Jangan pernah menulis PIN atau data sensitif lain ke asisten.",
        ],
      },
      {
        id: "faq-bagikan-materi",
        question: "Boleh membagikan materi blueprint ke orang lain?",
        answer: [
          "Tidak. Materi blueprint, checklist, worksheet, dan dokumen Template SOP diberikan untuk dipakai oleh pemilik akun bagi usahanya sendiri. Kamu tidak boleh membagikan, menjual ulang, mengunggah ulang, atau menyebarluaskan materi dan dokumen tersebut kepada pihak lain, termasuk dengan membagikan akunmu.",
          "Salinan dokumen Template SOP yang kamu sesuaikan sendiri adalah versi milikmu untuk keperluan usahamu sendiri; dokumen aslinya tetap milik PT Mesin Kasir Solo.",
        ],
      },
      {
        id: "faq-data-aman",
        question: "Data saya aman?",
        answer: [
          "Data yang dikumpulkan sebatas yang diperlukan: data akun, data pesanan, bukti bayar privat, dan data belajar seperti progress, worksheet, serta salinan dokumenmu. Data pribadimu tidak dijual kepada pihak lain, dan web ini tidak memakai cookie iklan atau pelacakan.",
          "PIN tidak disimpan sebagai teks biasa oleh website ini dan tidak pernah ditampilkan kembali. Rincian data, pemrosesnya, dan hakmu atas data tersebut ada di Kebijakan Privasi di bagian bawah halaman.",
        ],
      },
      {
        id: "faq-identitas-bisnis",
        question: "Siapa penjual blueprint ini dan di mana alamatnya?",
        answer: [
          `Penjualnya ${BUSINESS_IDENTITY.legalName}. ${BUSINESS_IDENTITY.addresses[0].label}: ${BUSINESS_IDENTITY.addresses[0].text}. ${BUSINESS_IDENTITY.addresses[1].label}: ${BUSINESS_IDENTITY.addresses[1].text}.`,
          `Kontak publik lewat WhatsApp ${BUSINESS_IDENTITY.whatsappDisplay} atau email ${BUSINESS_IDENTITY.email}. Blueprint adalah produk digital yang dibaca di web sesudah pembayaran terverifikasi, bukan barang fisik yang dikirim.`,
        ],
      },
    ],
  },
];

/* Maksimal 5 pertanyaan terpenting di beranda (keputusan pemilik
   2026-12-12): format produk, cara bayar, beda paket, lama
   verifikasi, dan refund. Sisanya hanya di halaman FAQ lengkap. */
export const HOME_FAQ_IDS = [
  "faq-pdf",
  "faq-bayar",
  "faq-paket",
  "faq-verifikasi-lama",
  "faq-refund",
] as const;

export const ALL_FAQS: FaqEntry[] = FAQ_CATEGORIES.flatMap(
  (category) => category.items,
);

export const HOME_FAQS: FaqEntry[] = HOME_FAQ_IDS.map((id) =>
  ALL_FAQS.find((item) => item.id === id),
).filter((item): item is FaqEntry => item !== undefined);
