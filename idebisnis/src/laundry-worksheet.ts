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

export const LAUNDRY_WORKSHEET: Record<number, WsGroup[]> = {
  "0": [
    {
      "checklistIndex": 0,
      "hint": "Satu baris satu titik sumber cucian. Angka pintu/penghuni adalah perkiraan lapanganmu, tulis apa adanya.",
      "fields": [
        {
          "key": "peta_kos_kontrakan",
          "label": "Kos, kontrakan & perumahan radius 2 km",
          "type": "textarea",
          "placeholder": "Contoh:\nKos putri Jl. Melati — 30 pintu, tanpa mesin bersama\nKontrakan RT 04 — 12 pintu",
          "required": true
        },
        {
          "key": "perkiraan_kilo_radius",
          "label": "Perkiraan kilo per hari yang bisa dikejar bulan pertama",
          "type": "number",
          "placeholder": "40",
          "unit": "kg/hari",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 1,
      "hint": "Tulis harga yang kamu lihat sendiri dari papan/chat pesaing, jangan mengarang.",
      "fields": [
        {
          "key": "pesaing_laundry",
          "label": "Pesaing terdekat + harga reguler/ekspres",
          "type": "textarea",
          "placeholder": "Contoh:\nLaundry A — reguler Rp7.500, ekspres Rp11.000, min 3 kg\nLaundry B — reguler Rp7.000, antar gratis min 5 kg",
          "required": true
        },
        {
          "key": "harga_pesaing_tengah",
          "label": "Harga tengah reguler pesaing (kalau data cukup)",
          "type": "number",
          "placeholder": "7500",
          "unit": "Rp/kg"
        }
      ]
    },
    {
      "checklistIndex": 2,
      "hint": "Catat jawaban nyata calon pelanggan, bukan tebakan.",
      "fields": [
        {
          "key": "catatan_wawancara_laundry",
          "label": "Catatan tanya 10 calon pelanggan",
          "type": "textarea",
          "placeholder": "Kilo per minggu, laundry sekarang di mana, bayar berapa, keluhan apa…",
          "required": true
        },
        {
          "key": "kebutuhan_ekspres_antar",
          "label": "Kebutuhan ekspres & antar-jemput yang disebut",
          "type": "textarea",
          "placeholder": "Contoh: 6 dari 10 mau antar-jemput; ekspres diminta saat seragam kerja"
        }
      ]
    },
    {
      "checklistIndex": 3,
      "hint": "Satu celah yang jelas dari jawaban Bab 1, bukan meniru semua pesaing.",
      "fields": [
        {
          "key": "celah_layanan",
          "label": "Celah layanan pembuka yang kamu ambil",
          "type": "textarea",
          "placeholder": "Contoh: antar-jemput terjadwal kos + ekspres tepat waktu",
          "required": true
        },
        {
          "key": "target_kilo_bulan1",
          "label": "Target kilo per hari bulan pertama",
          "type": "number",
          "placeholder": "40",
          "unit": "kg/hari",
          "required": true
        },
        {
          "key": "alasan_lanjut_laundry",
          "label": "Alasan lanjut/tunda berdasarkan data Bab 1",
          "type": "textarea",
          "placeholder": "Sumber cucian nyata apa, celahnya apa, risikonya apa…"
        }
      ]
    }
  ],
  "1": [
    {
      "checklistIndex": 0,
      "hint": "Ukur di jam sibuk. Ember 20 liter dan stopwatch HP cukup.",
      "fields": [
        {
          "key": "debit_air",
          "label": "Debit air terukur + jam pengukuran",
          "type": "text",
          "placeholder": "Contoh: ember 20 L penuh 2 menit, diukur jam 07.00",
          "required": true
        },
        {
          "key": "kebutuhan_tandon_filter",
          "label": "Kebutuhan tandon & filter",
          "type": "text",
          "placeholder": "Contoh: tandon 1000 L + filter sedimen",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 1,
      "hint": "Jumlahkan watt alat yang menyala bersamaan dari labelnya.",
      "fields": [
        {
          "key": "total_daya_watt",
          "label": "Total daya alat yang menyala bersamaan",
          "type": "number",
          "placeholder": "3500",
          "unit": "watt",
          "required": true
        },
        {
          "key": "daya_sambungan",
          "label": "Daya sambungan & golongan tarif tempat",
          "type": "text",
          "placeholder": "Contoh: 5500 VA, golongan tertulis di rekening/token",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 2,
      "hint": "Aturan daerah berbeda-beda; tulis hasil cekmu, bukan kata internet.",
      "fields": [
        {
          "key": "cek_drainase_ventilasi",
          "label": "Hasil cek drainase & ventilasi",
          "type": "textarea",
          "placeholder": "Saluran ke mana, genangan/busa, ventilasi pengering…",
          "required": true
        },
        {
          "key": "cek_aturan_lingkungan",
          "label": "Hasil cek RT/RW/kelurahan/dinas + rencana NIB OSS",
          "type": "textarea",
          "placeholder": "Siapa yang ditanya, jawabannya apa, kode bidang di OSS apa…",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 3,
      "hint": "Bandingkan total biaya, bukan sewa saja.",
      "fields": [
        {
          "key": "banding_lokasi",
          "label": "Perbandingan 2–3 lokasi: sewa + utilitas + jarak ke kos",
          "type": "textarea",
          "placeholder": "Contoh:\nLokasi A — sewa Rp2,5 jt/bln, air PDAM niaga, 300 m dari kos\nLokasi B — sewa Rp1,8 jt/bln, air kecil, 1,5 km dari kos",
          "required": true
        },
        {
          "key": "sewa_pilihan",
          "label": "Sewa lokasi pilihan + cara bayar/deposit",
          "type": "number",
          "placeholder": "2500000",
          "unit": "Rp/bulan",
          "required": true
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
  "8": [],
  "9": [],
  "10": []
};
