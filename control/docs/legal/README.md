# Dokumen Legal Kanonis — Control & Katalog Aplikasi Klien Kasir Solo

Folder ini adalah **sumber kanonis tunggal** teks legal katalog
aplikasi klien yang dikelola dari Control. Disusun lokal
13 Desember 2026, berlaku mulai 13 Desember 2026.
Penyelenggara: PT Mesin Kasir Solo. Kontak ditulis cukup
"admin Kasir Solo" — nomor WhatsApp admin dibaca dari pengaturan
Control, tidak ditulis tetap di dokumen ini.

## Isi

| Berkas | Halaman | Rute di Control |
| --- | --- | --- |
| `syarat.md` | Syarat & Ketentuan | `#/syarat` |
| `privasi.md` | Kebijakan Privasi | `#/privasi` |
| `refund.md` | Kebijakan Refund | `#/refund` |
| `klausul-khusus.md` | Klausul khusus per aplikasi (Kaki5, offline lain, hybrid/cloud, Ide Bisnis, KamarKos, Masjid Neon & Manajemen Masjid, Kadesa, hardware, jasa) | tampil sebagai lampiran di akhir halaman Syarat |

## Cara aplikasi mengacu (mekanisme)

1. Teks hanya diubah di folder ini. Jangan mengubah teks legal
   langsung di kode tampilan.
2. `scripts/build-legal-content.mjs` membaca keempat berkas di atas,
   membuang penanda internal (`[SERAGAM]`, `[KHUSUS]`,
   `[KHUSUS PER APLIKASI]`) dan catatan penyusunan, menempelkan
   `klausul-khusus.md` sebagai lampiran halaman Syarat, lalu menulis
   `design-src/legal-content.ts`.
3. Generator itu jalan otomatis di awal `bun run build:design`,
   jadi bundle `design/app.js` selalu memuat teks kanonis terbaru.
   `design-src/legal-content.ts` adalah hasil generate — jangan
   diedit manual.
4. Tampilan halaman ada di `design-src/legal.tsx`
   (`LegalPage` + `LegalLinks`). Rute hash `#/syarat`, `#/privasi`,
   `#/refund` membuka halaman sungguhan dan bisa dibuka langsung
   tanpa login admin.

Aplikasi klien lain yang menampilkan legal katalog yang sama harus
mengacu ke folder ini, bukan menulis versi sendiri.

**Keputusan rujukan (13 Des 2026): konten legal diatur dari editor
Control (Pengaturan → Legal), disimpan ke Supabase
`site_content.legal_documents`, dan aplikasi lain merujuk ke Supabase
itu** — bukan tautan ke halaman legal Control dan bukan salinan manual
per aplikasi. Editor mengedit empat dokumen (Syarat, Privasi, Refund,
Klausul khusus per aplikasi) dengan pratinjau; "Simpan & tayangkan"
menulis `{docs, updated_at}` ke `site_content` key `legal_documents`
lewat proxy login admin, dan editor Control membaca kembali salinan itu sebagai isi awal. Folder `docs/legal/` ini adalah isi awal/seed kanonis
yang di-generate ke bundle (`legal-content.ts`) supaya halaman tetap
terbaca sebelum ada hasil edit dan saat offline; sesudah editor
menyimpan, yang berlaku adalah isi di Supabase. Aplikasi lain membaca
`site_content.legal_documents` dari Supabase (anon SELECT site_content)
atau menerima salinan hasil sinkron dari Supabase saat build untuk
pemakaian offline — dalam dua-duanya sumbernya satu, yaitu editor
Control. Dashboard/workspace Kadesa tetap tanpa URL publik baru;
tautan legal di dalam aplikasi menunjuk rute legal lokal aplikasi itu
sendiri yang isinya merujuk Supabase tersebut.

Klausul bertanda
**[SERAGAM]** bunyinya sama di semua aplikasi Kasir Solo (Mitra, Ide
Bisnis, aplikasi klien) dan tidak diubah sepihak di satu aplikasi;
**[KHUSUS]** khusus Control/katalog aplikasi klien;
**[KHUSUS PER APLIKASI]** mengikuti aplikasi yang dibeli, dan
ketentuan aplikasi itulah yang berlaku untuk pemakaiannya.

## Tempat legal di Control

Control adalah tempat **produksi/editor** dokumen legal, jadi di
Control tidak ditampilkan tautan/halaman legal: tidak ada tautan di
footer, sidebar, atau layar login, dan tidak ada rute halaman legal.
Yang ada hanya editornya di **Pengaturan → Legal**. Tautan dan halaman
legal tampil di aplikasi masing-masing, isinya merujuk Supabase
`site_content.legal_documents` hasil editor ini.

## Catatan

- Berkas lama `docs/legal-control-katalog.md` adalah gabungan awal
  ketiga dokumen + lampiran; sejak folder ini ada, folder inilah
  yang kanonis dan berkas lama tidak lagi diubah.
- Klausul Kadesa digabung 13 Des 2026 dari
  `~/workspace/kadesa-repo/docs/legal/` (syarat, privasi, refund)
  menjadi lampiran Kadesa di `klausul-khusus.md`. Rumusan referral
  Kadesa tetap bersyarat ("bila kode referral dipakai") karena
  integrasi kode referral pada checkout Kadesa belum dipastikan.
  Hal yang masih terbuka sebelum publikasi Kadesa (dicatat di README
  legal Kadesa, bukan ditetapkan di sini): legal review UU PDP,
  masa simpan final data workspace/bukti transfer/audit/keuangan,
  persetujuan rumusan refund, operator verifikasi kedua dan rekening
  resmi checkout manual, kepastian integrasi referral, dan
  penyelarasan job void faktur 72 jam agar bukti tepat waktu tetap
  diperiksa.
- Klausul KamarKos digabung dari dokumen legal KamarKos
  (`legal-kamarkos.md` di workspace goal KamarKos); klausul Ide
  Bisnis dan Masjid Neon/Manajemen Masjid ditulis mengikuti
  keputusan produk yang berlaku.
- Dokumen ini tidak menetapkan garansi hardware, masa refund di
  luar yang sudah berlaku (7 hari), atau kontak baru. Hal-hal itu
  menunggu keputusan pemilik sebelum ditayangkan.
- Status: lokal, belum push/deploy.
