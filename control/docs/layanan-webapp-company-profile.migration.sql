-- Layanan Webapp Company Profile dari Pengaturan Control.
--
-- Kontrak satu sumber publik:
--   public.site_content key='layananWebapp'
--   value={ companyProfile: {
--     heroBadge, heroTitle, heroSub, heroPrimary, heroSecondary,
--     panelLabel, panelTitle, panelItems:[string],
--     dapatKicker, dapatTitle, dapatSub, dapat:[{title, desc}],
--     buktiKicker, buktiTitle, buktiSub,
--     caraKicker, caraTitle, caraSub, cara:[{title, desc}],
--     kenapaKicker, kenapaTitle, kenapa:[{title, desc}],
--     ctaTitle, ctaSub, ctaButton, waMessage
--   } }
-- Sub-layanan Webapp berikutnya menambah field saudara di key yang
-- sama. Company membaca key ini; cadangan lokal hanya dipakai per
-- field bila key/field belum ada atau kosong/tidak valid. Seed awal
-- di bawah ini persis teks editorial cadangan Company yang
-- sebelumnya tampil.
-- Idempoten: companyProfile yang sudah terisi dan field saudara
-- lain tidak ditimpa bila migrasi dijalankan lagi.

insert into public.site_content (key, value)
values (
  'layananWebapp',
  $json$
{
  "companyProfile": {
    "heroBadge": "Layanan Webapp",
    "heroTitle": "Company profile yang bikin usaha <span class=\"hl\">kelihatan serius.</span>",
    "heroSub": "Calon pelanggan ngecek usaha kamu dari HP. Kami bangun halaman profil yang cepat dibuka, jelas layanannya, dan langsung nyambung ke WhatsApp — dibangun founder langsung, tanpa makelar.",
    "heroPrimary": "Konsultasi WhatsApp",
    "heroSecondary": "Lihat Bukti",
    "panelLabel": "Yang langsung beres",
    "panelTitle": "Satu halaman, semua alasan buat percaya.",
    "panelItems": [
      "Profil usaha, layanan, dan keunggulan dalam satu alamat",
      "Tombol WhatsApp dan peta lokasi siap diklik",
      "Judul dan deskripsi rapi buat hasil pencarian Google",
      "Ringan dan enak dibuka dari HP pelanggan"
    ],
    "dapatKicker": "Yang Didapat",
    "dapatTitle": "Bukan brosur digital. <span class=\"hl\">Mesin penangkap pelanggan.</span>",
    "dapatSub": "Isi halamannya disusun dari cara pelanggan memutuskan: ini usaha apa, bisa apa, buktinya mana, hubungi ke mana.",
    "dapat": [
      {
        "title": "Profil usaha yang jelas",
        "desc": "Nama usaha, cerita singkat, dan keunggulan ditulis padat — pelanggan langsung paham kamu jual apa dan kenapa harus pilih kamu."
      },
      {
        "title": "Layanan dan harga yang gampang dibaca",
        "desc": "Daftar layanan disusun rapi per kebutuhan pelanggan, bukan per struktur internal perusahaan."
      },
      {
        "title": "Galeri dan portofolio",
        "desc": "Foto pekerjaan dan proyek yang sudah jalan ditampilkan sebagai bukti, bukan janji."
      },
      {
        "title": "WhatsApp dan peta sekali klik",
        "desc": "Tombol chat dan alamat lokasi selalu dekat. Pelanggan yang sudah yakin tidak perlu nyari-nyari kontak."
      },
      {
        "title": "Siap ditemukan di Google",
        "desc": "Judul halaman, deskripsi, dan struktur isi disiapkan buat kata kunci layanan dan kotamu, plus sitemap buat mesin pencari."
      },
      {
        "title": "Bisa tumbuh jadi webapp",
        "desc": "Mulai dari company profile, nanti bisa dilanjut ke katalog, toko online, atau dashboard operasional tanpa ganti alamat."
      }
    ],
    "buktiKicker": "Bukti",
    "buktiTitle": "Sudah dikerjakan, <span class=\"hl\">bukan contoh karangan.</span>",
    "buktiSub": "Company profile dan website usaha yang sudah kami kerjakan. Klik kartunya buat lihat detail proyeknya.",
    "caraKicker": "Cara Kerja",
    "caraTitle": "Empat langkah, <span class=\"hl\">tanpa ribet.</span>",
    "caraSub": "Kamu cukup ceritakan usahamu. Urusan teknis biar kami yang bereskan.",
    "cara": [
      {
        "title": "Konsultasi",
        "desc": "Ceritakan usaha, layanan, dan pelanggan yang mau kamu sasar lewat WhatsApp. Gratis, tanpa kewajiban."
      },
      {
        "title": "Rancang",
        "desc": "Kami susun isi dan tampilan halamannya. Kamu cek dan koreksi sampai pas, sebelum dibangun."
      },
      {
        "title": "Bangun dan uji",
        "desc": "Halaman dibangun, diuji di HP dan desktop, tombol WhatsApp dan petanya dipastikan jalan."
      },
      {
        "title": "Tayang dan dampingi",
        "desc": "Halaman tayang di alamatmu sendiri. Sesudahnya tetap bisa tanya dan minta penyesuaian ke founder."
      }
    ],
    "kenapaKicker": "Kenapa di Sini",
    "kenapaTitle": "Dibangun founder, <span class=\"hl\">bukan dilempar ke orang lain.</span>",
    "kenapa": [
      {
        "title": "Ngobrol langsung sama yang bangun",
        "desc": "Yang kamu chat adalah founder yang mengerjakan halamannya. Tidak ada makelar, tidak ada pesan berantai."
      },
      {
        "title": "Paham usaha, bukan cuma paham web",
        "desc": "Kami bangun aplikasi kasir dan sistem operasional buat UMKM tiap hari. Isi halamanmu disusun dari sudut pandang pelanggan usaha."
      },
      {
        "title": "Alamat dan isi milikmu",
        "desc": "Domain dan konten halaman atas nama usahamu. Nanti mau dikembangkan atau dipindah, itu hakmu."
      }
    ],
    "ctaTitle": "Ceritakan usahamu, kami bantu susun halamannya.",
    "ctaSub": "Konsultasi gratis langsung dengan founder. Harga dibahas sesudah kebutuhanmu jelas — tiap usaha beda isinya.",
    "ctaButton": "Chat Founder",
    "waMessage": "Halo founder, saya mau konsultasi pembuatan company profile buat usaha saya."
  }
}
$json$::jsonb
)
on conflict (key) do update
set value = case
  when jsonb_typeof(public.site_content.value->'companyProfile') = 'object'
       and public.site_content.value->'companyProfile' <> '{}'::jsonb
    then public.site_content.value
  else jsonb_set(
    case when jsonb_typeof(public.site_content.value) = 'object'
      then public.site_content.value else '{}'::jsonb end,
    '{companyProfile}',
    excluded.value->'companyProfile',
    true
  )
end;
