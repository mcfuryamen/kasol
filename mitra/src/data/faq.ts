// Isi FAQ Program Mitra — dipakai halaman /faq.
export const faqs = [
  {
    q: 'Perlu modal atau stok barang?',
    a: 'Tidak perlu. Kamu cukup membagikan kode referralmu. Temanmu membeli langsung produk atau jasa Kasir Solo, kamu menerima fee per item yang terverifikasi.',
  },
  {
    q: 'Kapan komisi bisa dicairkan?',
    a: 'Fee bulan ini dicairkan bulan berikutnya: mitra terdaftar maksimal tanggal 7, pengguna biasa maksimal tanggal 14. Pencairan diajukan dari menu Ringkasan, minimal Rp100.000, ke rekening tujuanmu — atau saldo fee bisa dipakai membeli lisensi.',
  },
  {
    q: 'Kalau saya beli pakai kode sendiri?',
    a: 'Beli memakai kode sendiri tidak menghasilkan fee. Kode referral untuk merekomendasikan ke orang lain — mereka dapat diskon 5% pembelian pertama, kamu dapat fee.',
  },
  {
    q: 'Tier dihitung bagaimana?',
    a: 'Dari jumlah item terverifikasi dalam sebulan: Bronze 8% untuk 1–10 item, Silver 10% untuk 11–50 item, Gold 15% untuk 51 item ke atas. Persen tier final bulan itu berlaku untuk semua item bulan itu, lalu tier mulai lagi dari awal bulan berikutnya. Item yang verifikasinya selesai lewat bulan ikut hitungan bulan verifikasinya selesai.',
  },
  {
    q: 'Komisi proyek website/webapp berapa?',
    a: 'Khusus proyek website/webapp komisinya bertingkat dari nilai proyek: 10% untuk bagian sampai Rp10 juta, 7,5% untuk bagian di atas Rp10 juta, dengan plafon Rp2,5 juta (tercapai mulai proyek Rp30 juta). Contoh proyek Rp15 juta: 10% x Rp10 juta + 7,5% x Rp5 juta = Rp1.375.000.',
  },
  {
    q: 'Kode saya berlaku untuk apa saja?',
    a: 'Satu kode berlaku untuk semua produk dan jasa Kasir Solo. Temanmu memasukkan kodemu di form kode referral pada aplikasi pilihannya saat membeli.',
  },
];

// Poin tambahan FAQ (13 Des 2026) — digabung ke daftar utama di bawah.
const faqsTambahan = [
  {
    q: 'Bagaimana cara membagikan kode saya?',
    a: 'Bagikan kode referralmu atau link referral dari dashboard ke teman, keluarga, atau pelangganmu. Temanmu memasukkan kode itu di form kode referral pada aplikasi pilihannya saat membeli.',
  },
  {
    q: 'Di mana saya melihat item dan fee saya?',
    a: 'Di dashboard sesudah masuk: menu Ringkasan untuk kode referral, tier, analitik, riwayat item terverifikasi dari kodemu, saldo fee, fee siap cair, dan riwayat pencairan; menu Pesananku untuk aplikasi, hardware, dan layanan jasamu; menu Katalog untuk membagikan semua produk ekosistem.',
  },
  {
    q: 'Kapan fee saya tercatat?',
    a: 'Fee tercatat per item setelah pembelian temanmu terverifikasi, maksimal Rp300.000 per item. Total fee bulan ini dicairkan bulan berikutnya, maksimal tanggal 7 untuk mitra terdaftar dan tanggal 14 untuk pengguna biasa.',
  },
  {
    q: 'Naik tier otomatis atau harus mengajukan?',
    a: 'Otomatis. Tier mengikuti jumlah item terverifikasi dari kodemu dalam sebulan — Bronze 8%, Silver 10%, Gold 15% — dan persen tier final bulan itu berlaku untuk semua item bulan itu. Pengguna biasa yang belum terdaftar sebagai mitra tetap Bronze 8%.',
  },
  {
    q: 'Bisakah mengganti rekening pencairan?',
    a: 'Bisa. Data rekening tujuan kamu isi setiap mengajukan pencairan dari menu Ringkasan, jadi pastikan nama dan nomor rekeningnya benar sebelum mengirim pengajuan.',
  },
  {
    q: 'Saya lupa PIN, bagaimana?',
    a: 'Hubungi admin Kasir Solo untuk dibantu pemulihan akun. Jangan berikan PIN kamu ke siapa pun, termasuk yang mengaku admin — PIN tidak pernah kami minta lewat chat.',
  },
  {
    q: 'Teman saya lupa memasukkan kode, fee saya bagaimana?',
    a: 'Fee hanya tercatat dari pembelian yang memakai kodemu. Ingatkan temanmu memasukkan kode di form kode referral sebelum menyelesaikan pembelian.',
  },
  {
    q: 'Akun ini bisa dipakai di aplikasi Kasir Solo lain?',
    a: 'Bisa. Satu Akun Kasol dipakai masuk ke aplikasi-aplikasi Kasir Solo; aplikasi dan lisensi yang kamu miliki tampil di menu Pesananku tab Aplikasi pada dashboard. Lisensi menempel ke akun, tanpa batas jumlah perangkat — perangkat terhubung otomatis saat aplikasi dipakai dengan akunmu, tetap tercatat dan bisa kamu pantau di dashboard, dan aksesnya bisa kamu cabut per perangkat.',
  },
  {
    q: 'Bolehkah berhenti jadi mitra?',
    a: 'Boleh, kapan saja. Fee yang sudah siap cair tetap bisa kamu cairkan sesuai ketentuan, dan akunmu tetap bisa dipakai untuk aplikasi Kasir Solo lain.',
  },
  {
    q: 'Ada kendala, hubungi siapa?',
    a: 'Hubungi admin Kasir Solo. Sertakan nomor WhatsApp akunmu dan ceritakan kendalanya supaya cepat dibantu.',
  },
];

faqs.push(...faqsTambahan);
