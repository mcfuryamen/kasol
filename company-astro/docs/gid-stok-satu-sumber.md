# Gid kanonis + stok hardware satu sumber — sisi Company

Audit + penyelarasan lokal 21 Des 2026. **Belum deploy, belum SQL
produksi.** Kontrak Control dibaca dari
`kasol/control/docs/hardware-gid-stok-satu-sumber.migration.sql`
(rancangan lokal, belum produksi) +
`pembelian-lisensi-rpc.migration.sql:28` (gid ≠ auth.uid).

## Keputusan yang diikuti Company

1. **Gid kanonis = `current_global_identity_id()`** (text), bukan
   `auth.uid()`/auth user id. RPC checkout atomik menulis
   `hardware_orders.global_identity_id` dari gid itu.
2. **Stok satu sumber = tabel `hardware_stock`** lewat RPC publik
   `hardware_stock_publik()` (`product_key` + `stok_tersedia`).
   `product_key` = `<id>` (kolam produk) atau `<id>:<varian_id>`
   (kolam varian). `varian[].stok` JSON katalog dipensiunkan:
   Company tidak membacanya lagi di mana pun.
3. **Urutan aman (Control): SQL dulu → deploy kode pembaca baru →
   baru buka checkout.** Kode Company ini disiapkan sebelum SQL
   jalan; bila ter-deploy sebelum migrasi `varian[].stok` →
   `hardware_stock`, stok varian tampil `konfirmasi` jujur
   sementara (bukan angka karangan). Deploy dikumpulkan atas
   perintah Amin, jadi urutan ini harus dijaga saat rilis.

## Peta audit per permukaan (sebelum → sesudah)

| Permukaan | Sebelum | Sesudah |
|---|---|---|
| Beranda `/` | kartu mesin harga `formatRupiah(price)` mentah, tanpa stok | harga via `hargaTampil`, kosong = label belum dijual; stok memang tidak ditampilkan di beranda |
| `/hardware` SSR | `daftarProdukToko(hardware)` tanpa peta stok → selalu `konfirmasi` | `ambilProdukTokoSegar()` (RPC publik) |
| Refresh klien `/hardware` | hanya katalog; `normalisasiProdukToko` tanpa stok menimpa label jadi `konfirmasi` | katalog + stok sejajar via `logic/stok-hardware.ts`; stok tidak terbaca = label/tombol server dipertahankan, tidak ditimpa basi |
| Detail `/hardware/[slug]` | RPC → fallback tabel (sudah benar), kolam varian `<id>:<varian>` diabaikan, `varian[].stok` JSON menang | kolam varian dibaca dari peta stok; JSON tidak dibaca |
| `/bandingkan-mesin-kasir` | tanpa peta stok → selalu `konfirmasi` | `ambilProdukTokoSegar()` |
| `/ingatkan-stok` (halaman) | tanpa peta stok | `ambilProdukTokoSegar()` |
| Keranjang/checkout halaman | katalog segar ISR; rekonsiliasi `v.stok ?? p.stok` | sama, tapi `v.stok` kini kolam tabel `<id>:<varian>`; snapshot `stokMaks` localStorage lama tidak lagi membatasi klik segar |
| `POST /api/hardware-orders` guard | RPC → tabel, tanpa fallback build (sudah benar); gid = auth user id (**salah**) | jalur stok tunggal `logic/stok-hardware.ts`; gid diselesaikan `current_global_identity_id()` dari JWT pembeli, gagal = tolak (tidak jatuh ke auth uid) |
| Bukti bayar (proof) | kepemilikan vs auth user id → pemilik sah bisa 404 | kepemilikan vs gid kanonis JWT |
| `POST /api/pengingat-hardware` baseline | RPC → tabel (duplikat pola) | jalur tunggal `logic/stok-hardware.ts` |
| `POST /api/kirim-pengingat-stok` | baca tabel langsung service key; rumus stok `max(jumlah override, utama)` | jalur tunggal (RPC → tabel, service key); rumus = `stokEfektifProduk` yang sama dengan etalase |
| `/api/ongkir` | katalog tanpa stok (hanya berat) | tetap — tidak membaca stok, memang tidak perlu |
| Rekrutmen (`kirim-cv`, `status-lamaran`) | `global_identity_id = auth.uid()` + RLS yang sama | **sengaja tidak diubah**: kolom + policy rekrutmen memang dirancang auth.uid (uuid). Menyelaraskan ke gid kanonis menunggu SQL rekrutmen Control; mengubah sepihak = insert ditolak RLS. Dicatat sebagai antrean Control. |
| Komentar artikel, klaim garansi, lacak pesanan | tanpa gid (kode + WA akhir / anon) | tetap |

## Perbaikan hitung

- `stokEfektifProduk`: kolam varian dijumlah, kolam produk
  dihitung **sekali** hanya bila ada varian tanpa baris sendiri.
  Bug lama Control temuan 3 (3 varian null + stok produk 5 = 15)
  tertutup; rumus pengingat disamakan persis.
- `petaStokHardware`: `stock_on_hand`/`stock_reserved` null =
  tidak diketahui (bukan 0/habis karangan, sama seperti RPC
  `greatest(0, on_hand - reserved)` → null). Baris ganda
  se-`product_key` bernilai beda = ambigu → tidak diketahui
  (unique index Control belum tentu terpasang).
- Gagal baca stok di semua permukaan = `konfirmasi`/penolakan
  guard `stok_belum_diketahui`, tidak pernah angka karangan.
- Tombol +Keranjang di `/hardware` kini membawa `data-stok-maks`
  kolam produk segar (sebelumnya tanpa batas).

## Menunggu Control / SQL / env Amin (tidak dikerjakan di sini)

1. Jalankan `hardware-gid-stok-satu-sumber.migration.sql`
   (account_my_hardware_orders gid kanonis, unique
   `product_key`, migrasi `varian[].stok` → baris
   `<id>:<varian_id>`, buang kunci `stok` JSON, RPC
   `hardware_stock_publik`) — **sebelum** deploy kode ini.
2. Pastikan `current_global_identity_id()` bisa dipanggil
   `authenticated` lewat PostgREST (grant execute) — proxy
   Company menyelesaikannya dari JWT pembeli; tanpa grant,
   checkout/proof menolak jujur walau sudah masuk.
3. Isi `hardware_stock` (kolam produk/varian) dari gudang nyata;
   editor Control berhenti menulis `varian[].stok`.
4. Penyelarasan gid rekrutmen (`job_applications`) ke gid
   kanonis bila diputuskan — SQL + RLS + Company bersamaan.
5. Antrean lama tetap: SQL kolom website komentar, SQL pengingat
   stok, SQL RPC checkout atomik, env checkout/RajaOngkir/
   beratGram. Checkout hardware tetap belum aktif, tombol mati
   jujur.

## Uji lokal

- `node scripts/uji-stok-satu-sumber.mjs` — peta stok, kolam
  varian, stok efektif, jalur RPC→tabel, JSON stok diabaikan.
- `node scripts/uji-pengingat-stok.mjs`, `uji-checkout-atomik.mjs`,
  `uji-ongkir.mjs` — regresi.
- `npm run build` hijau. Nol pesanan/email/data nyata berubah.
