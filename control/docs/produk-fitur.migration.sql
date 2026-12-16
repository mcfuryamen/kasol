-- Fitur katalog produk tayang (Kaki5, Rosok, Ide Bisnis).
--
-- Kontrak satu sumber: public.products.features (jsonb array teks).
-- Dibaca katalog mitra, halaman produk Company (Inovasi), dan
-- pengetahuan asisten AI; diedit dari Control lewat form produk dan
-- kartu "Fitur katalog" di modal detail produk (satu fitur per baris).
-- Isi awal di bawah ini diringkas dari data aplikasi yang ada
-- (kaki5/README.md, rosok/README.md, idebisnis/README.md).
-- Idempoten: hanya mengisi baris yang fiturnya masih kosong, jadi
-- suntingan pemilik di Control tidak ditimpa bila dijalankan lagi.

update public.products
set features = '[
  "Kasir jualan dine-in, take-away & ojol (harga ojol otomatis)",
  "Menu, topping, stok & menu titipan",
  "Tahan pesanan, bayar tunai/QRIS/transfer + foto bukti",
  "Buka/tutup kas & tutup buku tahunan",
  "Laporan omzet, pengeluaran & untung bersih",
  "Cetak nota printer thermal Bluetooth",
  "Jalan offline (PWA), data tersimpan di perangkat",
  "Cadangan lokal & cloud, Akun Kasol peran pegawai"
]'::jsonb
where app_type = 'kaki5'
  and (features is null or features = '[]'::jsonb);

update public.products
set features = '[
  "Beli & jual rosok timbang kg/ons/kuintal",
  "Stok kategori rosok real-time anti-minus",
  "Tunai, transfer & tempo (utang/piutang)",
  "Buka/tutup kas shift & selisih laci",
  "Laporan omzet, laba, utang & piutang",
  "Nota cetak thermal Bluetooth & share WhatsApp",
  "Jalan offline (PWA) + cadangan cloud",
  "Akun Kasol & kelola pegawai"
]'::jsonb
where app_type = 'rosok'
  and (features is null or features = '[]'::jsonb);

update public.products
set features = '[
  "Katalog blueprint usaha siap jalan",
  "Preview gratis Bab 1–2 tiap blueprint",
  "Belajar per bab: checklist & worksheet",
  "Template SOP operasional siap pakai",
  "Kalkulator modal & HPP",
  "Bandingkan blueprint sebelum beli",
  "Checkout QRIS/transfer berkode unik",
  "Asisten & Mentor AI, bundle aplikasi Kasol"
]'::jsonb
where app_type = 'idebisnis'
  and (features is null or features = '[]'::jsonb);
