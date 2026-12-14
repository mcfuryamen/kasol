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

export const ROSOK_WORKSHEET: Record<number, WsGroup[]> = {
  "0": [
    {
      "checklistIndex": 0,
      "hint": "Tulis jenis yang benar-benar diterima pengepul terdekatmu, termasuk yang ditolak. Jangan menyalin daftar dari internet.",
      "fields": [
        {
          "key": "jenis_diterima_pengepul",
          "label": "Jenis barang yang diterima pengepul terdekat",
          "type": "textarea",
          "placeholder": "Contoh:\nBesi tebal, besi tipis/seng, kardus, kertas, botol PET bening, plastik keras, aluminium",
          "required": true
        },
        {
          "key": "jenis_ditolak_pengepul",
          "label": "Jenis yang ditolak / syarat kebersihannya",
          "type": "textarea",
          "placeholder": "Contoh: kresek kotor ditolak; kardus basah dihargai grade bawah",
          "required": true
        },
        {
          "key": "pengepul_terdekat",
          "label": "Nama + lokasi + WA pengepul terdekat",
          "type": "text",
          "placeholder": "Tulis nama pengepul, alamat singkat, nomor WA penanggung jawab harga",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 1,
      "hint": "Harga jual ke pengepul per jenis, lengkap dengan tanggal kamu menanyakannya. Harga tanpa tanggal cepat menyesatkan.",
      "fields": [
        {
          "key": "harga_pengepul_per_jenis",
          "label": "Harga jual ke pengepul per jenis (Rp/kg)",
          "type": "textarea",
          "placeholder": "Satu baris satu jenis dari surveimu:\nBesi tebal — Rp..../kg\nKardus — Rp..../kg\nBotol PET bening — Rp..../kg",
          "required": true
        },
        {
          "key": "tanggal_harga_pengepul",
          "label": "Tanggal harga pengepul itu berlaku",
          "type": "text",
          "placeholder": "Contoh: 12 Desember 2026, ditanya langsung di lapak pengepul",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 2,
      "hint": "Harga beli ke warga selalu di bawah harga pengepul, dengan jarak untuk ongkos dan risiko harga turun.",
      "fields": [
        {
          "key": "harga_beli_per_jenis",
          "label": "Harga beli awal per jenis ke warga (Rp/kg)",
          "type": "textarea",
          "placeholder": "Satu baris satu jenis:\nBesi tebal — Rp..../kg\nKardus — Rp..../kg\nBotol PET bening — Rp..../kg",
          "required": true
        },
        {
          "key": "jarak_aman_harga",
          "label": "Jarak aman yang kamu sisakan dari harga pengepul",
          "type": "text",
          "placeholder": "Contoh: minimal Rp500/kg di bawah harga pengepul untuk jenis utama",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 3,
      "hint": "Dua pengepul dibandingkan dari harga, ongkos angkut, minimal muatan, dan kecepatan bayar — bukan harga saja.",
      "fields": [
        {
          "key": "banding_dua_pengepul",
          "label": "Perbandingan 2 pengepul besar",
          "type": "textarea",
          "placeholder": "Pengepul A: harga..., angkut..., bayar...\nPengepul B: harga..., angkut..., bayar...",
          "required": true
        },
        {
          "key": "pengepul_pilihan_awal",
          "label": "Pengepul pilihan awal + alasannya",
          "type": "text",
          "placeholder": "Contoh: Pengepul A — harga besi sama, mau jemput, bayar tunai saat bongkar",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 4,
      "hint": "Selisih bersih = harga pengepul − harga beli − ongkos per kilo. Contoh panduan: 5.000 − 3.200 − 600 = sisa Rp1.200/kg rata-rata campuran.",
      "fields": [
        {
          "key": "selisih_bersih_per_jenis",
          "label": "Selisih bersih per kilo untuk 5 jenis utama",
          "type": "textarea",
          "placeholder": "Satu baris satu jenis:\nBesi tebal — sisa Rp..../kg\nKardus — sisa Rp..../kg",
          "required": true
        },
        {
          "key": "sisa_rata_rata_per_kg",
          "label": "Sisa rata-rata campuranmu",
          "type": "number",
          "placeholder": "Contoh preset: 1200",
          "unit": "Rp/kg",
          "required": true
        }
      ]
    }
  ],
  "1": [
    {
      "checklistIndex": 0,
      "hint": "Lokasi dinilai dari akses penjual dan kendaraan, atap untuk kardus/kertas, dan izin lingkungan — bukan cuma murah.",
      "fields": [
        {
          "key": "lokasi_lapak_pilihan",
          "label": "Lokasi lapak pilihan + akses kendaraan",
          "type": "textarea",
          "placeholder": "Alamat singkat, jalan masuk pikap/truk kecil bisa atau tidak, jarak ke pemasok utama",
          "required": true
        },
        {
          "key": "izin_lingkungan_lapak",
          "label": "Izin lingkungan/RT-RW dan aturan daerah",
          "type": "text",
          "placeholder": "Sudah ditanyakan ke siapa, hasilnya apa, syaratnya apa",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 1,
      "hint": "Timbangan akurat lebih dulu daripada kendaraan sendiri. Catat yang sudah ada dan yang masih harus dibeli.",
      "fields": [
        {
          "key": "alat_awal_dimiliki",
          "label": "Alat awal yang sudah dimiliki",
          "type": "textarea",
          "placeholder": "Contoh: timbangan duduk 100 kg, 6 karung besar, terpal, magnet, sarung tangan",
          "required": true
        },
        {
          "key": "alat_awal_dibeli",
          "label": "Alat awal yang masih harus dibeli + perkiraan harga surveimu",
          "type": "textarea",
          "placeholder": "Tulis alat dan harga yang kamu lihat sendiri, satu baris satu alat",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 2,
      "hint": "Modal tunai harian = target kilo masuk x harga beli rata-rata. Contoh preset: 200 kg x Rp3.200 = Rp640.000 keluar per hari.",
      "fields": [
        {
          "key": "target_kilo_masuk_harian",
          "label": "Target kilo masuk per hari (awal)",
          "type": "number",
          "placeholder": "Contoh preset: 200",
          "unit": "kg/hari",
          "required": true
        },
        {
          "key": "modal_tunai_harian",
          "label": "Modal tunai beli per hari",
          "type": "number",
          "placeholder": "Contoh preset: 640000",
          "unit": "Rp/hari",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 3,
      "hint": "Sewa lahan sangat tergantung daerah; bandingkan tiga calon sebelum memutuskan. Sewa besar menaikkan titik impasmu.",
      "fields": [
        {
          "key": "banding_tiga_lahan",
          "label": "Perbandingan 3 calon lahan",
          "type": "textarea",
          "placeholder": "Lahan A: luas..., sewa.../tahun, akses..., atap...\nLahan B: ...\nLahan C: ...",
          "required": true
        },
        {
          "key": "sewa_lahan_per_bulan",
          "label": "Sewa lahan pilihan per bulan",
          "type": "number",
          "placeholder": "Isi dari calon lahan pilihanmu",
          "unit": "Rp/bulan",
          "required": true
        },
        {
          "key": "lama_sewa_lahan",
          "label": "Lama sewa + syarat perpanjangan/kosongkan",
          "type": "text",
          "placeholder": "Contoh: 2 tahun, kenaikan maksimal ....%, kosongkan 1 bulan sesudah tidak diperpanjang"
        }
      ]
    },
    {
      "checklistIndex": 4,
      "hint": "Kartu katalog: modal Rp5–15 juta, contoh hitungan Rp10 juta. Pisahkan modal alat/lahan dari modal tunai berputar.",
      "fields": [
        {
          "key": "rincian_modal_awal",
          "label": "Rincian modal awalmu",
          "type": "textarea",
          "placeholder": "Alat..., deposit/sewa awal..., papan/nota..., cadangan... — totalkan",
          "required": true
        },
        {
          "key": "modal_tunai_berputar",
          "label": "Modal tunai berputar untuk beli barang",
          "type": "number",
          "placeholder": "Contoh alokasi preset: 5000000",
          "unit": "Rp",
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
  "7": []
};
