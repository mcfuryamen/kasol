-- Layanan Jasa Digital — Optimasi SEO Website dari Pengaturan Control.
--
-- Kontrak satu sumber publik:
--   public.site_content key='layananJasaDigital'
--   value={ optimasiSeoWebsite: { ...42 field teks/daftar halaman
--     /layanan/jasa-digital/optimasi-seo-website Company, termasuk
--     panel terpisah* Google Bisnis yang dijual terpisah } }
-- Sub-layanan Jasa Digital berikutnya (Google Bisnis, foto produk,
-- dst.) menambah field saudara di key yang sama. Company membaca key
-- ini; cadangan lokal hanya dipakai per field bila key/field belum
-- ada atau kosong/tidak valid. Seed awal di bawah ini persis teks
-- editorial cadangan Company yang sebelumnya tampil.
-- Idempoten: optimasiSeoWebsite yang sudah terisi dan field saudara
-- lain tidak ditimpa bila migrasi dijalankan lagi.
--
-- Sekalian: deskripsi kartu Jajah Google (SEO) di site_content
-- services (dan cermin katalog products) yang masih menyebut
-- GBP/review diganti fokus optimasi SEO website, Google Bisnis
-- disebut dijual terpisah. Hanya baris berdeskripsi lama (mengandung
-- 'GBP') yang disentuh, suntingan pemilik berikutnya tidak ditimpa.

insert into public.site_content (key, value)
values (
  'layananJasaDigital',
  $json$
{
  "optimasiSeoWebsite": {
    "heroBadge": "Jasa Digital",
    "heroTitle": "Website kamu dicari di Google. <span class=\"hl\">Yang muncul jangan pesaing.</span>",
    "heroSub": "Pelanggan nyari jasa dan produk dari HP, lalu klik yang tampil duluan. Kami rapikan website kamu — judul, isi, struktur, kecepatan — supaya Google paham usahamu dan pelanggan gampang menemukan kamu.",
    "heroPrimary": "Konsultasi WhatsApp",
    "heroSecondary": "Lihat Bukti",
    "heroProof": [
      "Audit dulu, baru eksekusi",
      "Tanpa janji manis peringkat",
      "Dibalas founder langsung"
    ],
    "slotChip": "Slot audit terbatas — dikerjakan founder langsung",
    "panelLabel": "Yang langsung beres",
    "panelTitle": "Website yang gampang ditemukan, gampang diklik.",
    "panelItems": [
      "Judul dan deskripsi halaman sesuai kata kunci pelanggan",
      "Struktur isi rapi, Google gampang membaca",
      "Halaman ringan dan enak dibuka dari HP",
      "Tautan internal dan sitemap beres"
    ],
    "bandingKicker": "Jangan Kalah Start",
    "bandingTitle": "Pesaingmu sudah muncul di Google. <span class=\"hl\">Pelangganmu klik siapa duluan?</span>",
    "bandingSub": "Orang nyari jasa dari HP, lihat hasil teratas, lalu chat yang paling meyakinkan. Website bagus tapi tidak ketemu sama saja toko bagus di gang sepi — yang lewat tidak tahu kamu ada.",
    "tanpaTitle": "Website tanpa optimasi SEO",
    "tanpaItems": [
      "Dicari kata kunci layanan dan kota, yang muncul pesaing",
      "Judul halaman tidak nyambung sama yang dicari pelanggan",
      "Isi tipis, Google tidak paham usahamu jual apa",
      "Halaman berat di HP, pengunjung kabur sebelum sempat baca"
    ],
    "denganTitle": "Dengan optimasi SEO Kasir Solo",
    "denganItems": [
      "Halaman disusun mengikuti kata kunci yang benar-benar dicari",
      "Judul dan deskripsi mengundang klik, bukan asal ada",
      "Struktur isi jelas: layanan, bukti kerja, kontak",
      "Ringan di HP, pengunjung betah sampai klik WhatsApp"
    ],
    "dapatKicker": "Yang Didapat",
    "dapatTitle": "Bukan sulap peringkat. <span class=\"hl\">Fondasi yang benar.</span>",
    "dapatSub": "SEO yang awet itu hasil website yang rapi dan relevan, bukan trik sesaat. Ini yang kami bereskan di website kamu.",
    "dapat": [
      {
        "title": "Audit website dan kata kunci",
        "desc": "Kami cek kondisi website kamu sekarang dan kata kunci yang benar-benar dipakai pelanggan nyari layanan di kotamu."
      },
      {
        "title": "Judul dan deskripsi yang mengundang klik",
        "desc": "Judul halaman dan deskripsi hasil pencarian ditulis ulang supaya relevan dan bikin orang mau klik punyamu, bukan sebelah."
      },
      {
        "title": "Struktur halaman per layanan dan kota",
        "desc": "Tiap layanan dan area jangkauan punya halaman yang jelas, supaya Google tahu halaman mana yang ditampilkan buat pencarian apa."
      },
      {
        "title": "Isi yang menjawab pertanyaan pembeli",
        "desc": "Isi halaman disusun dari pertanyaan yang biasa ditanyakan calon pelanggan sebelum chat — harga, cara kerja, bukti, kontak."
      },
      {
        "title": "Kecepatan dan tampilan HP",
        "desc": "Halaman dibuat ringan dan enak dibuka dari HP, karena di situlah pelangganmu nyari dan memutuskan."
      },
      {
        "title": "Sitemap dan tautan internal",
        "desc": "Peta situs dan tautan antarhalaman dirapikan supaya Google gampang menjelajahi dan mengindeks seluruh website kamu."
      }
    ],
    "terpisahLabel": "Dijual Terpisah",
    "terpisahTitle": "Google Bisnis itu layanan sendiri.",
    "terpisahDesc": "Optimasi SEO website fokus ke website kamu. Profil usaha yang tampil di Google Maps dan pencarian — jam buka, foto, ulasan, tombol telepon — itu layanan Google Bisnis (Google Business Profile), kami jual terpisah supaya kamu bisa ambil sesuai kebutuhan. Mau sekalian dibahas? Tinggal bilang saat konsultasi.",
    "terpisahItems": [
      "Profil usaha tampil di Google Maps",
      "Jam buka, foto, dan kontak rapi",
      "Ulasan pelanggan terkelola",
      "Tombol telepon dan rute sekali klik"
    ],
    "terpisahButton": "Tanya Google Bisnis",
    "terpisahWaMessage": "Halo founder, saya mau tanya layanan Google Bisnis buat usaha saya.",
    "buktiKicker": "Bukti",
    "buktiTitle": "Website usaha yang <span class=\"hl\">sudah kami kerjakan.</span>",
    "buktiSub": "Website dan company profile yang sudah jalan dan disiapkan buat ditemukan di Google. Klik kartunya buat lihat detail proyeknya.",
    "caraKicker": "Cara Kerja",
    "caraTitle": "Empat langkah, <span class=\"hl\">tanpa ribet.</span>",
    "caraSub": "Kamu cukup kasih alamat website dan ceritakan pelanggan yang mau kamu sasar. Urusan teknis biar kami yang bereskan.",
    "cara": [
      {
        "title": "Audit",
        "desc": "Website kamu dicek: judul, isi, struktur, kecepatan, dan kata kunci yang sekarang kamu menangi atau kalahkan."
      },
      {
        "title": "Rancang kata kunci",
        "desc": "Kami susun daftar kata kunci layanan dan kota yang realistis dikejar, lalu petakan ke halaman yang tepat."
      },
      {
        "title": "Optimasi",
        "desc": "Judul, deskripsi, isi, tautan internal, dan sitemap dirapikan. Kamu tetap bisa cek perubahan sebelum tayang."
      },
      {
        "title": "Pantau dan sesuaikan",
        "desc": "Hasil pencarian dipantau berkala dan halamannya disesuaikan. SEO itu proses, bukan sekali jadi lalu ditinggal."
      }
    ],
    "kenapaKicker": "Kenapa di Sini",
    "kenapaTitle": "Dikerjakan founder, <span class=\"hl\">bukan dilempar ke orang lain.</span>",
    "kenapa": [
      {
        "title": "Ngobrol langsung sama yang ngerjain",
        "desc": "Yang kamu chat adalah founder yang mengoptimasi website kamu. Tidak ada makelar, tidak ada laporan asal jadi."
      },
      {
        "title": "Paham usaha, bukan cuma paham Google",
        "desc": "Kami bangun aplikasi kasir dan website buat UMKM tiap hari. Kata kunci dan isi halamanmu disusun dari cara pelanggan usaha memutuskan."
      },
      {
        "title": "Jujur soal hasil",
        "desc": "Kami tidak janji peringkat satu semalam — siapa pun yang janji begitu patut dicurigai. Yang kami bereskan fondasinya, hasilnya dibangun bertahap."
      }
    ],
    "ctaTitle": "Mau website kamu yang ketemu duluan?",
    "ctaSub": "Konsultasi gratis langsung dengan founder. Ceritakan websitemu, kami cek apa yang bikin dia susah ditemukan. Harga dibahas sesudah kebutuhanmu jelas.",
    "ctaButton": "Chat Founder",
    "ctaNote": "Slot audit tiap pekan terbatas karena dikerjakan founder langsung. Setiap hari website kamu tidak ketemu, calon pelanggan yang nyari di Google klik pesaing duluan.",
    "waMessage": "Halo founder, saya mau konsultasi optimasi SEO website buat usaha saya."
  }
}
$json$::jsonb
)
on conflict (key) do update
set value = case
  when jsonb_typeof(public.site_content.value->'optimasiSeoWebsite') = 'object'
       and public.site_content.value->'optimasiSeoWebsite' <> '{}'::jsonb
    then public.site_content.value
  else jsonb_set(
    case when jsonb_typeof(public.site_content.value) = 'object'
      then public.site_content.value else '{}'::jsonb end,
    '{optimasiSeoWebsite}',
    excluded.value->'optimasiSeoWebsite',
    true
  )
end;

update public.site_content
set value = (
  select jsonb_agg(
    case
      when item->>'id' = 'seo' and coalesce(item->>'desc', '') like '%GBP%'
        then jsonb_set(item, '{desc}', to_jsonb('Bikin website usaha lo ketemu pas orang nyari jasanya di kota lo: kata kunci, halaman layanan dan kota, konten yang jawab pertanyaan pembeli. Profil Google Bisnis dijual terpisah.'::text))
      else item
    end
    order by ord
  )
  from jsonb_array_elements(value) with ordinality as t(item, ord)
)
where key = 'services'
  and jsonb_typeof(value) = 'array'
  and exists (
    select 1 from jsonb_array_elements(value) as item
    where item->>'id' = 'seo' and coalesce(item->>'desc', '') like '%GBP%'
  );

update public.products
set description = 'Bikin website usaha lo ketemu pas orang nyari jasanya di kota lo: kata kunci, halaman layanan dan kota, konten yang jawab pertanyaan pembeli. Profil Google Bisnis dijual terpisah.'
where app_type = 'layanan-seo'
  and coalesce(description, '') like '%GBP%';
