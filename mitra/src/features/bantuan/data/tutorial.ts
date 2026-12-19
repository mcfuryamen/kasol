/**
 * Data Bantuan — isi tutorial dashboard mitra. Aturan/angka mengikuti
 * yang sudah tertulis di repo (src/data/faq.ts, basis Asisten Mitra,
 * panel Ringkasan): tier Bronze 8/Silver 10/Gold 15, cap fee
 * Rp300.000/item, diskon teman 5% pembelian pertama, payout minimal
 * Rp100.000, mitra cair maks tgl 7, pengguna biasa tgl 14. FAQ tidak
 * disalin di sini — visual memakai src/data/faq.ts langsung.
 */
import { site } from '../../../data/site';

export interface TopikTutorial {
  id: string;
  judul: string;
  ringkas: string;
  langkah: string[];
  /** Tab dashboard tujuan tombol lompat, bila relevan. */
  tab?: string;
  tabLabel?: string;
}

export const topikTutorial: TopikTutorial[] = [
  {
    id: 'mulai',
    judul: 'Mulai jadi mitra',
    ringkas: 'Daftar Akun Kasol, kode referralmu langsung aktif.',
    langkah: [
      'Daftar dengan nama lengkap, nomor WhatsApp, dan PIN 6 digit di halaman Akun.',
      'Sesudah masuk, kode referralmu langsung aktif — lihat di kartu Kode referral pada menu Ringkasan.',
      'Satu Akun Kasol yang sama dipakai masuk ke semua aplikasi Kasir Solo.',
      'Tanpa modal dan tanpa stok: kamu cukup membagikan kode, temanmu membeli langsung ke Kasir Solo.',
    ],
    tab: 'ringkasan',
    tabLabel: 'Buka Ringkasan',
  },
  {
    id: 'bagikan',
    judul: 'Bagikan kode & link referral',
    ringkas: 'Salin kode, bagikan ke WhatsApp, atribusi 30 hari.',
    langkah: [
      'Di menu Ringkasan, salin kode referralmu atau tekan Bagikan ke WhatsApp.',
      'Temanmu memasukkan kodemu di form kode referral pada aplikasi pilihannya saat membeli — ingatkan sebelum pembayaran selesai.',
      'Pengunjung dari link referralmu otomatis membawa kodemu sampai pembayaran, berlaku 30 hari dan klik terakhir yang dipakai.',
      'Temanmu dapat diskon 5% pembelian pertama; fee kamu tetap jalan di pembelian berikutnya selama atribusi masih berlaku.',
      'Beli memakai kode sendiri tidak menghasilkan fee.',
    ],
    tab: 'ringkasan',
    tabLabel: 'Ambil kodeku',
  },
  {
    id: 'fee',
    judul: 'Cara fee dihitung',
    ringkas: 'Tier bulanan per item terverifikasi, persen final untuk semua item.',
    langkah: [
      'Fee tercatat per item setelah pembelian temanmu terverifikasi, maksimal Rp300.000 per item.',
      'Tier dari jumlah item terverifikasi sebulan: Bronze 8% untuk 1–10 item, Silver 10% untuk 11–50 item, Gold 15% untuk 51 item ke atas.',
      'Persen tier final bulan itu berlaku untuk semua item bulan itu, lalu tier mulai lagi bulan berikutnya.',
      'Item yang verifikasinya selesai lewat bulan ikut hitungan bulan verifikasinya selesai.',
      'Pengguna biasa yang belum terdaftar sebagai mitra tetap Bronze 8%.',
    ],
    tab: 'ringkasan',
    tabLabel: 'Lihat tierku',
  },
  {
    id: 'analitik',
    judul: 'Pantau analitik di Ringkasan',
    ringkas: 'Konversi, grafik 6 bulan, dan produk terlaris dari kodemu.',
    langkah: [
      'Buka menu Ringkasan, gulir ke seksi Analitik mitra.',
      'Konversi referral menunjukkan berapa referral tercatat yang jadi item terverifikasi.',
      'Grafik 6 bulan terakhir menampilkan item terverifikasi dan fee per bulan — batangnya naik begitu item pertama masuk.',
      'Produk terlaris dan aktivitas referral terakhir membantu melihat produk mana yang paling jalan dari kodemu.',
      'Fee estimasi bulan ini, fee siap cair, dan rata-rata fee per item juga ada di kartu metriknya.',
    ],
    tab: 'ringkasan',
    tabLabel: 'Buka analitik',
  },
  {
    id: 'pencairan',
    judul: 'Ajukan pencairan fee',
    ringkas: 'Minimal Rp100.000, cair bulan berikutnya.',
    langkah: [
      'Fee bulan ini dicairkan bulan berikutnya: mitra terdaftar maksimal tanggal 7, pengguna biasa maksimal tanggal 14.',
      'Di menu Ringkasan tekan Ajukan pencairan bila fee siap cair sudah minimal Rp100.000.',
      'Isi nama dan nomor rekening tujuan dengan benar — data rekening diisi setiap pengajuan, jadi bisa diganti kapan pun.',
      'Riwayat pengajuanmu tampil di kartu Riwayat pencairan pada menu Ringkasan.',
      'Saldo fee juga bisa dipakai membeli lisensi, tidak harus dicairkan tunai.',
    ],
    tab: 'ringkasan',
    tabLabel: 'Ke pencairan',
  },
  {
    id: 'pesananku',
    judul: 'Pesananku: aplikasi, hardware, layanan jasa',
    ringkas: 'Lisensi, garansi, dan perangkat dalam satu menu.',
    langkah: [
      'Menu Pesananku punya tiga tab: Aplikasi, Hardware, dan Layanan Jasa.',
      'Tab Aplikasi: aplikasi dan lisensi yang kamu miliki. Lisensi menempel ke akun, tanpa batas jumlah perangkat.',
      'Perangkat terhubung otomatis saat aplikasi dipakai dengan akunmu; pantau di Detail perangkat dan cabut aksesnya per perangkat bila perlu.',
      'Tab Hardware: pesanan toko hardware yang tercatat di akun ini beserta garansinya.',
      'Tab Layanan Jasa: layanan jasa yang kamu pesan dan tercatat di akun ini.',
    ],
    tab: 'pesanan',
    tabLabel: 'Buka Pesananku',
  },
  {
    id: 'katalog',
    judul: 'Katalog & request produk/layanan',
    ringkas: 'Bagikan produk ekosistem, minta yang belum ada.',
    langkah: [
      'Menu Katalog menampilkan produk Kasir Solo yang bisa kamu bagikan dengan kodemu.',
      'Satu kode berlaku untuk semua produk dan jasa Kasir Solo.',
      'Kalau kebutuhanmu belum ada di katalog, pakai tombol Request produk/layanan di bawah katalog dan ceritakan kebutuhanmu.',
      'Tim Kasir Solo akan menindaklanjuti request yang masuk.',
    ],
    tab: 'katalog',
    tabLabel: 'Buka katalog',
  },
  {
    id: 'keamanan',
    judul: 'Keamanan akun',
    ringkas: 'Jaga PIN, keluar dari semua perangkat bila perlu.',
    langkah: [
      'PIN adalah kunci Akun Kasol-mu — jangan berikan ke siapa pun, termasuk yang mengaku admin. PIN tidak pernah kami minta lewat chat.',
      'Lupa PIN? Hubungi admin Kasir Solo untuk dibantu pemulihan akun, sertakan nomor WhatsApp akunmu.',
      'Kalau merasa akun dipakai orang lain, keluar dari semua perangkat lewat menu Profil, lalu masuk lagi dengan PIN-mu.',
      'Perangkat yang tidak kamu kenal bisa dicabut aksesnya dari Detail perangkat di Pesananku tab Aplikasi.',
    ],
    tab: 'profil',
    tabLabel: 'Buka Profil',
  },
];

/** Kontak bantuan resmi dari data/site (satu sumber). */
export const kontakBantuan = {
  phoneDisplay: site.phoneDisplay,
  waLink: `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(
    'Halo admin Kasir Solo, saya butuh bantuan soal Program Mitra.',
  )}`,
};
