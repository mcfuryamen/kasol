-- Artikel Wawasan Company dari Konten Web Control.
--
-- Sumber satu-satunya:
--   public.site_content key='artikel'
--   value = { items: [...], heroBadge, heroTitle, heroSub,
--             kosongTitle, kosongDesc, ctaTitle, ctaSub, ctaButton }
--
-- Halaman Company /artikel dan /artikel/<slug> membaca bentuk ini
-- (company-astro/src/data/portfolio.ts). Satu artikel:
--   { id, slug, title, excerpt, category, image, image_alt,
--     image_public_id, author, date, tags, content,
--     status: 'draft'|'published', published }
-- Draft (status='draft' atau published=false) tidak ditayangkan.
-- Isi `content` teks: baris kosong = paragraf, "## " = subjudul,
-- "- " = daftar poin. Sampul unggahan Control masuk Cloudinary
-- company/artikel, alamatnya disimpan di field image.
--
-- Seed hanya membuat baris bila belum ada (editorial persis cadangan
-- Company saat migrasi dibuat, items kosong jujur — tidak ada artikel
-- karangan). Suntingan pemilik berikutnya tidak ditimpa.

insert into public.site_content (key, value)
values (
  'artikel',
  jsonb_build_object(
    'items', '[]'::jsonb,
    'heroBadge', 'Wawasan',
    'heroTitle', 'Belajar dulu, biar nggak salah pilih.',
    'heroSub', 'Panduan praktis soal mesin kasir, aplikasi usaha, dan cara bikin usaha makin rapi — ditulis dari pengalaman lapangan, bukan teori.',
    'kosongTitle', 'Artikelnya lagi disiapkan.',
    'kosongDesc', 'Belum ada artikel yang tayang di sini. Sambil menunggu, lihat katalog mesin kasir atau portofolio usaha yang sudah kami bereskan — atau tanya langsung ke founder.',
    'ctaTitle', 'Masih bingung milih yang pas?',
    'ctaSub', 'Ceritakan kebutuhan usahamu, kami bantu pilihkan yang paling pas — tanpa maksa.',
    'ctaButton', 'Chat Founder'
  )
)
on conflict (key) do nothing;

-- Baris yang sudah ada (mis. items terisi lebih dulu) dilengkapi
-- editorial yang belum ada saja; nilai tersimpan selalu menang.
update public.site_content
set value = jsonb_build_object(
      'heroBadge', 'Wawasan',
      'heroTitle', 'Belajar dulu, biar nggak salah pilih.',
      'heroSub', 'Panduan praktis soal mesin kasir, aplikasi usaha, dan cara bikin usaha makin rapi — ditulis dari pengalaman lapangan, bukan teori.',
      'kosongTitle', 'Artikelnya lagi disiapkan.',
      'kosongDesc', 'Belum ada artikel yang tayang di sini. Sambil menunggu, lihat katalog mesin kasir atau portofolio usaha yang sudah kami bereskan — atau tanya langsung ke founder.',
      'ctaTitle', 'Masih bingung milih yang pas?',
      'ctaSub', 'Ceritakan kebutuhan usahamu, kami bantu pilihkan yang paling pas — tanpa maksa.',
      'ctaButton', 'Chat Founder'
    ) || value
where key = 'artikel'
  and jsonb_typeof(value) = 'object';
