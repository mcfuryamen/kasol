# Grow Up — pencari kerja sampingan

Aturan riset dan eksekusi tab Grow Up → Pencari kerja sampingan di Control.
Keputusan pemilik 2026-12-14.

## Yang sudah dibalas jangan diangkat lagi

Entri yang sudah ditandai **sudah dibalas/dieksekusi** tidak boleh muncul
lagi sebagai entri baru, termasuk pada riset berkala 6 jam berikutnya.

- Identitas entri adalah **link postingannya**. Statusnya tersimpan di
  Supabase `public.grow_up_job_seeker_status` (kunci `link`, status
  `belum` / `sudah_dibalas`); entri tanpa baris berarti belum dibalas.
- Sebelum memasukkan hasil riset, dedupe wajib terhadap **dua** daftar:
  1. daftar entri yang sudah ada (link yang sama tidak ditambah dua kali);
  2. daftar sudah dibalas — link dengan `status='sudah_dibalas'` di
     `grow_up_job_seeker_status` dilewati, tidak dimasukkan lagi sebagai
     entri baru, dan statusnya tidak direset.
- Update riset tidak menghidupkan lagi entri yang sudah dibalas. Di
  Control, entri sudah dibalas tidak tampil di daftar aktif; ia hanya
  terlihat lewat filter arsip/sudah dibalas bila pemilik membukanya.
- Bila daftar sudah dibalas tidak bisa dibaca saat riset, jangan
  memasukkan entri yang meragukan sebagai entri baru; laporkan hambatannya
  apa adanya daripada mengangkat ulang yang mungkin sudah dibalas.

## Penanda sudah dibalas

- Otomatis hanya saat pemilik klik **lihat/buka postingan**
  (`marked_via='otomatis_buka_link'`), atau ditandai manual
  (`marked_via='manual'`).
- Menyalin saran balasan **tidak** mengubah status. Nilai lama
  `otomatis_salin` adalah sisa trigger lama; entri yang tertandai hanya
  karena copy dikembalikan ke `belum` (3 entri pada 2026-12-14, 7 entri
  manual/lihat postingan tetap sudah dibalas).

## Saran balasan

Tiap entri punya saran balasan unik yang menyinggung isi postingannya,
singkat padat jelas, intinya promosi program mitra Kasir Solo, link
`https://mitra.kasirsolo.com/katalog`, siap copy sekali klik. Kata kunci
riset tersimpan di Supabase `public.grow_up_research_keywords` agar riset
berikutnya memakai lagi frasa yang sama.
