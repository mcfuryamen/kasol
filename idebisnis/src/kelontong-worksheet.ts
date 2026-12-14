/* PREVIEW PUBLIK saja (keamanan isi berbayar, 2026-12-14): file ini
   hanya memuat metadata + Bab 1-2 + worksheet Bab 1-2 + 1 dokumen
   contoh. Isi lengkap Bab 3+, checklist/worksheet penuh, dan set
   Template SOP lengkap TIDAK ada di bundle publik; server
   (Edge Function ide-bisnis-learning aksi get_paid_content) yang
   melayani isi lengkap sesudah JWT valid + pesanan terverifikasi
   paket yang sesuai, atau blueprint gratis katalog tampil.
   Sumber kebenaran isi lengkap: CMS privat
   ide_bisnis_cms_documents (+ salinan server bundled-content.ts
   di Edge Function untuk blueprint bawaan). Jangan tempel isi
   berbayar ke file ini lagi. */

import type { WsGroup } from "./snack-box-worksheet";

export const KELONTONG_WORKSHEET: Record<number, WsGroup[]> = {
  "0": [
    {
      "checklistIndex": 0,
      "hint": "Perkiraanmu sendiri untuk menakar ukuran toko, bukan janji jumlah pembeli.",
      "fields": [
        {
          "key": "peta_warga_sekitar",
          "label": "Rumah, kos, dan usaha kecil di sekitar lokasi",
          "type": "textarea",
          "placeholder": "Contoh:\n±150 rumah, 2 kos putri, 3 warung makan, 1 laundry",
          "required": true
        },
        {
          "key": "jalur_lewat",
          "label": "Jalur lewat dekat lokasi (sekolah, masjid, pasar, halte)",
          "type": "textarea",
          "placeholder": "Contoh: Jalan ke SD dan masjid, ramai pagi dan magrib"
        }
      ]
    },
    {
      "checklistIndex": 1,
      "hint": "Catat jarak, jam buka, dan keluhan warga — bukan hanya nama pesaingnya.",
      "fields": [
        {
          "key": "daftar_pesaing",
          "label": "Pesaing warung dan minimarket + jam buka",
          "type": "textarea",
          "placeholder": "Contoh:\nWarung Bu Sari 100 m, buka 06.00–21.00\nMinimarket 700 m, buka 07.00–22.00",
          "required": true
        },
        {
          "key": "harga_pesaing_andalan",
          "label": "Harga 10 barang andalan di pesaing terdekat",
          "type": "textarea",
          "placeholder": "Tulis harga yang kamu lihat sendiri: beras, minyak, gula, telur, mie, gas, galon",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 2,
      "hint": "Jawaban warga lebih berguna daripada menebak isi rak.",
      "fields": [
        {
          "key": "barang_dicari_mendadak",
          "label": "20 barang yang paling sering dicari warga mendadak",
          "type": "textarea",
          "placeholder": "Contoh: gas 3 kg, telur, minyak, mie, kopi sachet, sabun, galon",
          "required": true
        },
        {
          "key": "keluhan_warga",
          "label": "Keluhan warga soal toko yang sudah ada",
          "type": "textarea",
          "placeholder": "Contoh: Sering kehabisan gas malam hari; tidak bisa antar"
        }
      ]
    },
    {
      "checklistIndex": 3,
      "hint": "Jam buka dan jadwal kulakan mengikuti jam belanja ini.",
      "fields": [
        {
          "key": "jam_ramai_belanja",
          "label": "Jam ramai belanja pagi, sore, malam",
          "type": "textarea",
          "placeholder": "Contoh:\nPagi 06.00–08.00 bahan sarapan\nMalam 19.00–21.00 gas, mie, jajanan",
          "required": true
        },
        {
          "key": "jam_buka_rencana",
          "label": "Rencana jam buka tokomu",
          "type": "text",
          "placeholder": "Contoh: 06.00–21.30 setiap hari"
        }
      ]
    },
    {
      "checklistIndex": 4,
      "hint": "Celah layanan adalah alasan warga memilih tokomu selain harga.",
      "fields": [
        {
          "key": "celah_layanan",
          "label": "Celah layanan yang kamu ambil",
          "type": "textarea",
          "placeholder": "Contoh: Antar gas/galon malam hari radius lingkungan; order WA",
          "required": true
        }
      ]
    }
  ],
  "1": [
    {
      "checklistIndex": 0,
      "hint": "Mulai dari kategori dan barang andalan hasil survei Bab 1, bukan daftar barang panjang.",
      "fields": [
        {
          "key": "kategori_awal",
          "label": "Kategori awal tokomu",
          "type": "textarea",
          "placeholder": "Contoh: Sembako pokok, dapur cepat, minuman, jajanan, rumah tangga, gas/galon",
          "required": true
        },
        {
          "key": "barang_andalan_kategori",
          "label": "Barang andalan tiap kategori",
          "type": "textarea",
          "placeholder": "Contoh:\nSembako: beras, minyak, gula, telur\nMinuman: air mineral, teh kemasan, minuman dingin",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 1,
      "hint": "Barang harian mudah dijangkau, barang berat di bawah/dekat pintu.",
      "fields": [
        {
          "key": "layout_rak",
          "label": "Layout rak dan etalase tokomu",
          "type": "textarea",
          "placeholder": "Contoh: Sembako dekat pintu, jajanan dekat kasir, kulkas minuman di samping kasir",
          "required": true
        },
        {
          "key": "ruang_barang_masuk",
          "label": "Ruang barang masuk dan gudang kecil",
          "type": "text",
          "placeholder": "Contoh: Area belakang rak untuk karton masuk, tidak menutup jalan"
        }
      ]
    },
    {
      "checklistIndex": 2,
      "hint": "Barang pancingan menarik orang masuk; barang penyumbang sisa yang ikut terbeli.",
      "fields": [
        {
          "key": "barang_pancingan",
          "label": "Barang pancingan tokomu",
          "type": "textarea",
          "placeholder": "Contoh: Beras, minyak, gula, telur, gas, galon",
          "required": true
        },
        {
          "key": "barang_penyumbang_sisa",
          "label": "Barang penyumbang sisa tokomu",
          "type": "textarea",
          "placeholder": "Contoh: Minuman dingin, jajanan, bumbu sachet, sabun",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 3,
      "hint": "Harga label, harga kasir, dan harga yang disebut petugas harus sama.",
      "fields": [
        {
          "key": "label_harga_terpasang",
          "label": "Barang andalan yang label harganya sudah terpasang",
          "type": "textarea",
          "placeholder": "Tulis daftarnya, atau tulis: semua barang andalan sudah berlabel",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 4,
      "hint": "Permintaan tercatat adalah calon kategori berikutnya.",
      "fields": [
        {
          "key": "barang_ditanyakan",
          "label": "Barang ditanyakan pembeli tapi belum dijual",
          "type": "textarea",
          "placeholder": "Contoh: Susu UHT kecil ditanyakan 3 kali minggu ini"
        }
      ]
    }
  ],
  "2": [],
  "3": [],
  "4": [],
  "5": [],
  "6": [],
  "7": [],
  "8": []
};
