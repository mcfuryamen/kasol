-- Rekrutmen Company dari Pengaturan Control.
--
-- Kontrak satu sumber publik:
--   public.site_content key='rekrutmen'
--   value={
--     heroBadge, heroTitle, heroSub, heroPrimary, heroSecondary,
--     panelLabel, panelTitle, dnaKicker, dnaTitle, dnaSub,
--     dna:[{icon, title, desc}], warnKicker, warnTitle,
--     larangan:[string], posisiKicker, posisiTitle, posisiSub,
--     emptyTitle, emptyDesc, emptyButton, emailButton,
--     waMessage, emailSubject
--   }
-- Company membaca key ini; cadangan lokal hanya dipakai per field bila
-- key belum ada atau field kosong/tidak valid. Seed awal di bawah ini
-- persis teks editorial cadangan Company yang sebelumnya tampil.
-- Idempoten: suntingan pemilik di Control tidak ditimpa bila key sudah ada.

insert into public.site_content (key, value)
values (
  'rekrutmen',
  $json$
{
  "heroBadge": "Join The Resistance",
  "heroTitle": "Gue Gak Cari Karyawan,<br />Gue Cari <span class=\"accent\">Partner Perjuangan.</span>",
  "heroSub": "PT Mesin Kasir Solo bukan tempat buat lo yang cuma cari “zona nyaman” 9-to-5. Ini markas buat lo yang mau ngebangun sistem buat nyelametin ribuan UMKM bareng gue.",
  "heroPrimary": "Lihat DNA Tim",
  "heroSecondary": "Kirim CV Spontan",
  "panelLabel": "DNA yang dicari",
  "panelTitle": "Partner perjuangan, bukan penonton.",
  "dnaKicker": "DNA Tim",
  "dnaTitle": "DNA <span class=\"hl\">GUE</span>",
  "dnaSub": "Gue pernah jatuh seburuk-buruknya di 2022. Kehilangan domain, kehilangan aset. Gue bangkit lagi sendirian. Kalau mental lo tempe, lo gak bakal bertahan di sini.",
  "dna": [
    {
      "icon": "flame",
      "title": "Tahan Banting",
      "desc": "Masalah teknis, keluhan klien, deadline mepet itu makanan sehari-hari gue. Gue butuh Problem Solver yang tenang pas badai datang."
    },
    {
      "icon": "target",
      "title": "Impact Over Output",
      "desc": "Jangan bangga cuma karena lo 'lembur'. Gue cuma nilai hasil akhir. Kode lo bikin transaksi makin cepet? Itu yang gue hitung."
    },
    {
      "icon": "heart",
      "title": "Empati ke User",
      "desc": "Klien gue itu pedagang pasar & usaha tradisional. Sistem lo harus memudahkan, jangan bikin UI/UX rumit yang cuma dimengerti anak startup Jaksel."
    }
  ],
  "warnKicker": "Saringan masuk",
  "warnTitle": "Jangan coba-coba masuk kalau:",
  "larangan": [
    "Mental PNS (Cari Aman)",
    "Baperan (Anti Kritik)",
    "Males Belajar",
    "Kerja Kayak Robot"
  ],
  "posisiKicker": "Jalur masuk",
  "posisiTitle": "Posisi <span class=\"hl\">Tempur</span>",
  "posisiSub": "Kalau lo merasa punya DNA yang sama, ambil senjata lo dan gabung barisan.",
  "emptyTitle": "Gue Belum Buka Lowongan",
  "emptyDesc": "Skill lo di atas rata-rata (Top 1%)? Coba paksa gue hire lewat jalur nekat.",
  "emptyButton": "Kirim CV via WhatsApp",
  "emailButton": "Kirim CV via Email",
  "waMessage": "Halo MKS, gue mau ikut Rekrutmen Spontan. CV/latar belakang gue siap gue kirim di sini:",
  "emailSubject": "Rekrutmen Spontan — PT Mesin Kasir Solo"
}
$json$::jsonb
)
on conflict (key) do nothing;
