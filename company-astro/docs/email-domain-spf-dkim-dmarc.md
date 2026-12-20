# Keamanan email domain kasirsolo.com — SPF/DKIM/DMARC (antrean 4)

Dicek 20 Des 2026 malam via DNS publik (dns.google):

| Record | Keadaan |
|---|---|
| MX | Cloudflare Email Routing (`route1/2/3.mx.cloudflare.net`) — terima email saja |
| SPF (`kasirsolo.com` TXT) | Ada: `v=spf1 include:_spf.mx.cloudflare.net ~all` |
| DKIM | Belum ada (selector `google`/`default` kosong) — wajar, belum ada provider pengirim |
| DMARC (`_dmarc.kasirsolo.com`) | Belum ada (NXDOMAIN) |

## Usulan (pasang atas ijin Amin, di Cloudflare DNS)

1. **DMARC mulai dari pantau** (tidak menolak email sah):
   - Nama: `_dmarc` · Tipe: TXT
   - Isi: `v=DMARC1; p=none; rua=mailto:artikel@kasirsolo.com; adkim=s; aspf=s`
   - Naikkan ke `p=quarantine` lalu `p=reject` sesudah laporan rua bersih
     dan provider pengirim terpasang.
2. **DKIM** dibuat provider pengirim saat dipilih (antrean 3): provider
   memberi record TXT/CNAME selector-nya, pasang persis dari provider,
   jangan karang kunci sendiri.
3. **SPF** ditambah include provider pengirim ke record yang sudah ada,
   contoh pola: `v=spf1 include:_spf.mx.cloudflare.net include:<spf-provider> ~all`
   — satu record SPF saja, jangan buat record kedua. Sesudah yakin semua
   pengirim sah terdaftar, `~all` bisa diperketat jadi `-all`.

Belum ada yang dipasang/diubah dari sini: DNS produksi butuh ijin Amin,
dan DKIM/SPF-provider menunggu provider email dipilih.
