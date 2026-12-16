# Pemantauan pembagian produk & blueprint

Keputusan nobi 15 Desember 2026: Control memantau berapa kali tiap
produk/blueprint dibagikan, oleh siapa, kapan, lewat kanal apa, dan
dari perangkat apa. Semua aplikasi memakai **satu sumber data**
Supabase Control; jangan membuat tabel atau pencatatan tandingan di
aplikasi masing-masing.

## Sumber data

- Tabel: `public.product_share_events`
- Pencatatan: RPC `public.record_product_share(...)`
- Migrasi: `docs/product-share-events.migration.sql`
- Status: tabel + RPC sudah diterapkan ke Supabase Control
  15 Desember 2026. RLS aktif, publik tidak bisa membaca atau
  menulis tabel langsung. Control membaca lewat proxy admin
  read-only; aplikasi menulis hanya lewat RPC.

Satu baris adalah satu kejadian membagikan:

| Kolom | Isi |
| --- | --- |
| `item_type` | `product` atau `blueprint` |
| `item_slug` | slug blueprint, atau `app_type` produk |
| `item_name` | nama produk/blueprint dari katalog Supabase, diisi server |
| `sharer_gid` | Akun Kasol pembagi dari sesi server; `null` = tamu |
| `sharer_name` | nama akun pembagi saat kejadian; `null` = tamu |
| `referral_code` | kode referral milik pembagi; `null` bila tidak ada/tamu |
| `channel` | `whatsapp`, `telegram`, `facebook`, `x`, `copy_link`, `native_share`, `lainnya` |
| `device_type` | `hp`, `tablet`, `desktop`, `tidak_diketahui` |
| `os_name` | Android, iOS, Windows, macOS, Linux, ChromeOS, Lainnya, Tidak diketahui |
| `browser_name` | Chrome, Safari, Firefox, Edge, Samsung Internet, Opera, Lainnya, Tidak diketahui |
| `source_app` | aplikasi asal, mis. `ide-bisnis`, `mitra` |
| `created_at` | waktu server mencatat kejadian |
| `event_id` | UUID kejadian dari klien untuk anti-dobel |

Nama item, gid, nama pembagi, dan kode referral tidak boleh
dipercaya dari browser. RPC memvalidasi blueprint ke katalog
`site_content.ide_bisnis_catalog` yang `status='tampil'` dan
`visible=true`, produk ke `products.visible=true`, lalu mengambil
identitas dari sesi Akun Kasol. User-agent mentah tidak disimpan;
aplikasi hanya mengirim hasil penggolongan perangkat/OS/browser.

## Cara aplikasi mencatat

Panggil RPC sesudah pengguna benar-benar memilih kanal, menyalin
tautan, atau berbagi lewat perangkat berhasil. Membuka lembar
bagikan saja belum dihitung; membatalkan lembar perangkat juga
tidak dihitung.

```ts
await supabase.rpc("record_product_share", {
  p_item_type: "blueprint", // atau "product"
  p_item_slug: blueprint.slug, // produk: products.app_type
  p_channel: "whatsapp",
  p_device_type: "hp",
  p_os_name: "Android",
  p_browser_name: "Chrome",
  p_source_app: "ide-bisnis",
  p_event_id: crypto.randomUUID(),
});
```

Balikan `{ ok: true, recorded: true }` berarti tercatat.
`duplicate: true` berarti `event_id` yang sama sudah pernah masuk
dan tidak dihitung dua kali. `item_not_found` berarti slug tidak
ada/tidak tampil di katalog. `rate_limited` berarti rem spam
120 kejadian per jam tercapai. Kegagalan mencatat tidak boleh
menghalangi pengguna membagikan tautan; cukup abaikan di latar.

## Tampilan Control

Menu **Pembagian** membaca `product_share_events` terbaru dan
menampilkan total, peringkat produk/blueprint, pembagi teraktif
beserta kode referral, kanal, perangkat, sistem operasi, browser,
dan riwayat kejadian. Saringan jenis, rentang 7/30/90 hari atau
semua waktu, dan pencarian bekerja di atas data yang sama. Daftar
riwayat maksimal 10 per halaman. Bila belum ada kejadian, halaman
tampil kosong jujur tanpa angka karangan.
