/**
 * rekrutmen.ts — lapisan DATA halaman /rekrutmen.
 *
 * Sumber kebenaran editorial: Supabase `site_content` key `rekrutmen`
 * (dikelola Control), dibaca + divalidasi di portfolio.ts. Saat key itu
 * belum ada, isi di bawah menjadi cadangan editorial — pola yang sama
 * dengan visiMisi. Data hidup lain (statistik, nama founder, foto)
 * tetap dibaca dari Supabase di portfolio.ts.
 * Visual ada di pages/rekrutmen.astro; lamaran hanya lewat form CV
 * sistem Control, tanpa jalur WhatsApp/email.
 *
 * Bentuk yang diterima dari Supabase (semua field opsional, yang kosong
 * jatuh ke cadangan per field):
 * {
 *   heroBadge, heroTitle (boleh <span class="accent">), heroSub,
 *   heroPrimary, heroSecondary, panelLabel, panelTitle,
 *   dnaKicker, dnaTitle (boleh <span class="hl">), dnaSub,
 *   dna: [{ icon: 'flame'|'target'|'heart', title, desc }],
 *   warnKicker, warnTitle, larangan: [string],
 *   posisiKicker, posisiTitle (boleh <span class="hl">), posisiSub,
 *   emptyTitle, emptyDesc,
 *   foto (URL string atau {url}; kosong = settings.rekrutmen_photo,
 *         lalu fallback settings.hero_photo)
 * }
 */
export interface RekrutmenDna {
  icon: string;
  title: string;
  desc: string;
}

export interface Rekrutmen {
  heroBadge: string;
  heroTitle: string;
  heroSub: string;
  heroPrimary: string;
  heroSecondary: string;
  panelLabel: string;
  panelTitle: string;
  dnaKicker: string;
  dnaTitle: string;
  dnaSub: string;
  dna: RekrutmenDna[];
  warnKicker: string;
  warnTitle: string;
  larangan: string[];
  posisiKicker: string;
  posisiTitle: string;
  posisiSub: string;
  emptyTitle: string;
  emptyDesc: string;
  detailButton: string;
  lamarButton: string;
  kosongLowongan: string;
  posisiAdaTitle: string;
  posisiAdaDesc: string;
  cekButton: string;
  cekKicker: string;
  cekKodeLabel: string;
  cekKodePlaceholder: string;
  cekNote: string;
  /** Slot foto rekrutmen dari site_content.rekrutmen.foto; null = fallback. */
  foto?: string | null;
  /** Versi Inggris dari Supabase (field `en`); kosong = fallback ID/kamus. */
  en?: Partial<Omit<Rekrutmen, 'en'>>;
}

export const rekrutmenCadangan: Rekrutmen = {
  heroBadge: 'Join The Resistance',
  heroTitle: 'Gue Gak Cari Karyawan,<br />Gue Cari <span class="accent">Partner Perjuangan.</span>',
  heroSub:
    'PT Mesin Kasir Solo bukan tempat buat lo yang cuma cari “zona nyaman” 9-to-5. Ini markas buat lo yang mau ngebangun sistem buat nyelametin ribuan UMKM bareng gue.',
  heroPrimary: 'Lihat DNA Tim',
  heroSecondary: 'Kirim CV Spontan',
  panelLabel: 'DNA yang dicari',
  panelTitle: 'Partner perjuangan, bukan penonton.',
  dnaKicker: 'DNA Tim',
  dnaTitle: 'DNA <span class="hl">GUE</span>',
  dnaSub:
    'Gue pernah jatuh seburuk-buruknya di 2022. Kehilangan domain, kehilangan aset. Gue bangkit lagi sendirian. Kalau mental lo tempe, lo gak bakal bertahan di sini.',
  dna: [
    {
      icon: 'flame',
      title: 'Tahan Banting',
      desc: 'Masalah teknis, keluhan klien, deadline mepet itu makanan sehari-hari gue. Gue butuh Problem Solver yang tenang pas badai datang.',
    },
    {
      icon: 'target',
      title: 'Impact Over Output',
      desc: "Jangan bangga cuma karena lo 'lembur'. Gue cuma nilai hasil akhir. Kode lo bikin transaksi makin cepet? Itu yang gue hitung.",
    },
    {
      icon: 'heart',
      title: 'Empati ke User',
      desc: 'Klien gue itu pedagang pasar & usaha tradisional. Sistem lo harus memudahkan, jangan bikin UI/UX rumit yang cuma dimengerti anak startup Jaksel.',
    },
  ],
  warnKicker: 'Saringan masuk',
  warnTitle: 'Jangan coba-coba masuk kalau:',
  larangan: [
    'Mental PNS (Cari Aman)',
    'Baperan (Anti Kritik)',
    'Males Belajar',
    'Kerja Kayak Robot',
  ],
  posisiKicker: 'Jalur masuk',
  posisiTitle: 'Posisi <span class="hl">Tempur</span>',
  posisiSub: 'Kalau lo merasa punya DNA yang sama, ambil senjata lo dan gabung barisan.',
  emptyTitle: 'Gue Belum Buka Lowongan',
  emptyDesc: 'Skill lo di atas rata-rata (Top 1%)? Coba paksa gue hire lewat jalur nekat.',
  detailButton: 'Detail',
  lamarButton: 'Lamar',
  kosongLowongan: 'Belum ada lowongan yang dibuka. Jalur spontan di bawah tetap bisa kamu pakai.',
  posisiAdaTitle: 'Posisinya belum ada yang pas?',
  posisiAdaDesc: 'Kirim CV spontan. Kalau skill lo di atas rata-rata, gue yang akan cari posisi buat lo.',
  cekButton: 'Cek Lamaran',
  cekKicker: 'Status lamaran',
  cekKodeLabel: 'Kode lamaran',
  cekKodePlaceholder: 'Kode lengkap dari sistem saat kirim CV',
  cekNote: 'Login Akun Kasol: semua lamaran profilmu tampil otomatis. Tanpa login, hanya kode lamaran dari sistem yang bisa dipakai — nama dan nomor WhatsApp tidak bisa untuk mencari. Tahap: Baru → Dilihat → Wawancara → Diterima/Ditolak.',
};

/** Lowongan tayang dari Control (tabel job_openings status 'tayang'
 *  lewat RPC lowongan_publik, cadangan site_content.rekrutmen.lowongan).
 *  Semua field dari data; kosong = tidak ditampilkan, tidak dikarang. */
export interface Lowongan {
  id: string;
  slug: string;
  judul: string;
  departemen: string;
  lokasi: string;
  tipe: string;
  deskripsi: string;
  syarat: string;
  kuota: number | null;
  dibuka: string;
  ditutup: string;
}
export const LABEL_TIPE_LOWONGAN: Record<string,string> = {
  penuh_waktu: 'Penuh waktu', paruh_waktu: 'Paruh waktu',
  kontrak: 'Kontrak', magang: 'Magang',
};
