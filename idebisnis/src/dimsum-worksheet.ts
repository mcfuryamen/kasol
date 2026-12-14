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

export const DIMSUM_WORKSHEET: Record<number, WsGroup[]> = {
  "0": [
    {
      "checklistIndex": 0,
      "hint": "Pisahkan dua jalur: pesaing kukus dijual per porsi siap makan, pesaing frozen per pack. Tulis harga yang kamu lihat sendiri, jangan mengarang.",
      "fields": [
        {
          "key": "pesaing_dimsum",
          "label": "Pesaing kukus & frozen terdekat (satu baris satu pesaing)",
          "type": "textarea",
          "placeholder": "Contoh:\nDimsum Bu Ani — kukus 5 pcs Rp18.000\nToko Frozen Berkah — pack isi 10 Rp38.000",
          "required": true
        },
        {
          "key": "pesaing_harga_porsi",
          "label": "Harga tengah pesaing kukus",
          "type": "number",
          "placeholder": "Contoh: 18000",
          "unit": "Rp/porsi",
          "required": true
        },
        {
          "key": "pesaing_harga_pack",
          "label": "Harga tengah pesaing pack frozen",
          "type": "number",
          "placeholder": "Contoh: 38000",
          "unit": "Rp/pack",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 1,
      "hint": "Toko frozen, kantin, penjual online. Catat freezer mereka dan perkiraan kebutuhan pack-nya.",
      "fields": [
        {
          "key": "calon_reseller_dimsum",
          "label": "Calon reseller di sekitarmu",
          "type": "textarea",
          "placeholder": "Contoh:\nToko Frozen Berkah — punya freezer box\nKantin sekolah — jualan hari sekolah",
          "required": true
        },
        {
          "key": "calon_reseller_kebutuhan",
          "label": "Perkiraan kebutuhan calon reseller",
          "type": "text",
          "placeholder": "Contoh: kantin ±20 pack/minggu, toko frozen belum tahu"
        }
      ]
    },
    {
      "checklistIndex": 2,
      "hint": "Tester kukus membuktikan rasa. Yang bertanya harga pack adalah sinyal calon reseller — catat namanya.",
      "fields": [
        {
          "key": "hasil_tester_dimsum",
          "label": "Hasil tester & siapa yang bertanya harga pack",
          "type": "textarea",
          "placeholder": "Contoh: Bu Ani saus enak, isian kurang padat. Pemilik kantin tanya harga pack isi 10.",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 3,
      "hint": "Dua daftar terpisah supaya tawaran kukus dan tawaran reseller tidak tercampur.",
      "fields": [
        {
          "key": "daftar_kukus_reseller",
          "label": "Daftar pembeli kukus vs calon reseller + 5 target pertama tiap jalur",
          "type": "textarea",
          "placeholder": "Kukus: kos, kantor, pengajian…\nReseller: toko frozen, kantin…",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 4,
      "hint": "Satu tabel pembanding untuk menentukan harga Bab 2. Isi pcs-nya juga, harga tanpa isi tidak bisa dibandingkan.",
      "fields": [
        {
          "key": "tabel_harga_pesaing",
          "label": "Tabel harga pesaing per porsi & per pack",
          "type": "textarea",
          "placeholder": "Nama — kukus/frozen — isi pcs — harga — saus/keterangan",
          "required": true
        }
      ]
    }
  ],
  "1": [
    {
      "checklistIndex": 0,
      "hint": "Menu ramping lebih gampang konsisten. Kunci 3 varian inti, saus pendamping, isi porsi, dan isi pack.",
      "fields": [
        {
          "key": "varian_inti_dimsum",
          "label": "3 varian inti + saus pendamping",
          "type": "textarea",
          "placeholder": "Contoh:\nSiomay ayam-udang (andalan) + saus sambal\nHakau\nLumpia kulit tahu",
          "required": true
        },
        {
          "key": "isi_porsi_pcs",
          "label": "Isi 1 porsi kukus",
          "type": "number",
          "placeholder": "Contoh preset: 5",
          "unit": "pcs/porsi",
          "required": true
        },
        {
          "key": "isi_pack_pcs",
          "label": "Isi 1 pack frozen",
          "type": "number",
          "placeholder": "Contoh: 10",
          "unit": "pcs/pack",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 1,
      "hint": "Harga reseller harus menyisakan untung untuk reseller dan untukmu. Bandingkan dengan harga pesaing Bab 1.",
      "fields": [
        {
          "key": "harga_porsi_kukus",
          "label": "Harga eceran per porsi kukus",
          "type": "number",
          "placeholder": "Contoh preset: 22000",
          "unit": "Rp/porsi",
          "required": true
        },
        {
          "key": "harga_pack_ecer",
          "label": "Harga eceran per pack frozen",
          "type": "number",
          "placeholder": "Contoh: 42000",
          "unit": "Rp/pack",
          "required": true
        },
        {
          "key": "harga_pack_reseller",
          "label": "Harga reseller per pack frozen",
          "type": "number",
          "placeholder": "Contoh: 36000",
          "unit": "Rp/pack",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 2,
      "hint": "Aturan tertulis sebelum order pertama, supaya ongkir dan tempo tidak jadi ribut belakangan.",
      "fields": [
        {
          "key": "min_order_reseller",
          "label": "Minimal order harga reseller",
          "type": "number",
          "placeholder": "Contoh: 10",
          "unit": "pack",
          "required": true
        },
        {
          "key": "aturan_ongkir_reseller",
          "label": "Aturan ongkir & bayar order pertama",
          "type": "textarea",
          "placeholder": "Contoh: Gratis antar radius 3 km minimal 20 pack. Reseller baru bayar dulu, tempo menyusul bila rutin.",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 3,
      "hint": "Reseller menjual lagi di harga ecer pack-mu. Selisihnya adalah ruang untung mereka.",
      "fields": [
        {
          "key": "margin_reseller_pack",
          "label": "Ruang untung reseller per pack (harga ecer pack dikurangi harga reseller)",
          "type": "number",
          "placeholder": "Contoh: 42000 - 36000 = 6000",
          "unit": "Rp/pack",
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
  "8": []
};

export interface DimsumRecommendationInput {
  hppBahanBatch: number;
  hppLainBatch: number;
  upahHelperBatch: number; // 0 = dikerjakan pemilik
  hasilPcsBatch: number;
  isiPorsiPcs: number;
  isiPackPcs: number;
  hppSausKemasanPorsi: number;
  hppKemasanPack: number;
  hargaPorsiKukus: number;
  hargaPackEcer: number;
  hargaPackReseller: number;
  biayaTetapBulan: number; // di luar listrik freezer
  listrikFreezerBulan: number;
  targetPenghasilanBulan: number;
  hariOperasionalBulan: number;
  kapasitasFreezerPack: number;
  stokMaksPack: number;
  umurSimpanHari: number;
  kapasitasBatchPcsPerHari: number;
  targetResellerAktif: number;
  modalFreezerAlat: number;
  modalWajib: number;
  danaCadangan: number;
  pesaingHargaPorsi: number;
  pesaingHargaPack: number;
  persenPcsGagal: number;
}

export interface DimsumRecommendation {
  hppPcs: number | null;
  hppPorsi: number | null;
  hppPack: number | null;
  sisaPorsi: number | null;
  sisaPackEcer: number | null;
  sisaPackReseller: number | null;
  marginPorsiPct: number | null;
  marginPackEcerPct: number | null;
  marginPackResellerPct: number | null;
  ruangUntungReseller: number | null;
  bebanTetapBulan: number;
  /* Label 1: impas biaya tetap saja (definisi kalkulator). */
  impasBiayaTetapKukusPerBulan: number | null;
  impasBiayaTetapResellerPerBulan: number | null;
  /* Label 2: impas + target penghasilan pemilik. */
  impasPlusPenghasilanKukusPerBulan: number | null;
  impasPlusPenghasilanKukusPerHari: number | null;
  impasPlusPenghasilanResellerPerBulan: number | null;
  impasPlusPenghasilanResellerPerHari: number | null;
  packPerResellerPerBulan: number | null;
  /* Skenario campuran dari beban label 2: [70/30, 50/50, 30/70]
     kukus/reseller, dalam porsi dan pack per bulan. */
  skenarioCampuran: { porsi: number; pack: number; pcsPerBulan: number }[];
  totalModal: number;
  selisihHargaPorsiVsPesaingPct: number | null;
  selisihHargaPackVsPesaingPct: number | null;
  peringatan: string[];
}

const ceilDiv = (a: number, b: number): number | null =>
  b > 0 ? Math.ceil(a / b) : null;

export function buildDimsumRecommendation(
  i: DimsumRecommendationInput,
): DimsumRecommendation {
  const peringatan: string[] = [];
  const hppPcs =
    i.hasilPcsBatch > 0
      ? (i.hppBahanBatch + i.hppLainBatch + i.upahHelperBatch) /
        i.hasilPcsBatch
      : null;
  const hppPorsi =
    hppPcs === null ? null : hppPcs * i.isiPorsiPcs + i.hppSausKemasanPorsi;
  const hppPack =
    hppPcs === null ? null : hppPcs * i.isiPackPcs + i.hppKemasanPack;
  const sisaPorsi = hppPorsi === null ? null : i.hargaPorsiKukus - hppPorsi;
  const sisaPackEcer = hppPack === null ? null : i.hargaPackEcer - hppPack;
  const sisaPackReseller =
    hppPack === null ? null : i.hargaPackReseller - hppPack;
  const pct = (sisa: number | null, harga: number) =>
    sisa === null || harga <= 0 ? null : (sisa / harga) * 100;

  if (sisaPorsi !== null && sisaPorsi <= 0)
    peringatan.push(
      "Jalur kukus rugi di tiap porsi (harga tidak menutup HPP). BEP jalur ini tidak ditampilkan; perbaiki HPP atau harga dulu.",
    );
  if (sisaPackReseller !== null && sisaPackReseller <= 0)
    peringatan.push(
      "Jalur reseller rugi di tiap pack (harga reseller tidak menutup HPP pack). BEP jalur ini tidak ditampilkan.",
    );
  if (i.hargaPackReseller >= i.hargaPackEcer)
    peringatan.push(
      "Harga reseller tidak di bawah harga ecer pack: reseller tidak punya ruang untung.",
    );
  if (i.stokMaksPack > i.kapasitasFreezerPack)
    peringatan.push("Stok maksimum melebihi kapasitas freezer.");
  if (i.upahHelperBatch <= 0)
    peringatan.push(
      "Upah helper kosong/0: margin masih termasuk upah pemilik, belum upah orang lain.",
    );
  if (i.persenPcsGagal > 10)
    peringatan.push(
      "Pcs gagal di atas 10%: HPP per pcs bagus sudah menanggung kegagalan itu; perbaiki QC sebelum menaikkan harga.",
    );

  const bebanTetapBulan = i.biayaTetapBulan + i.listrikFreezerBulan;
  const bebanPlusPenghasilan = bebanTetapBulan + i.targetPenghasilanBulan;
  const perHari = (perBulan: number | null) =>
    perBulan === null ? null : ceilDiv(perBulan, i.hariOperasionalBulan);

  const impasPlusKukus = ceilDiv(bebanPlusPenghasilan, sisaPorsi ?? 0);
  const impasPlusReseller = ceilDiv(
    bebanPlusPenghasilan,
    sisaPackReseller ?? 0,
  );

  const skenarioCampuran = [0.7, 0.5, 0.3].map((porsiShare) => {
    const porsi = ceilDiv(bebanPlusPenghasilan * porsiShare, sisaPorsi ?? 0);
    const pack = ceilDiv(
      bebanPlusPenghasilan * (1 - porsiShare),
      sisaPackReseller ?? 0,
    );
    return {
      porsi: porsi ?? 0,
      pack: pack ?? 0,
      pcsPerBulan:
        (porsi ?? 0) * i.isiPorsiPcs + (pack ?? 0) * i.isiPackPcs,
    };
  });
  const pcsKebutuhanMaks = Math.max(
    ...skenarioCampuran.map((s) => s.pcsPerBulan),
  );
  if (
    i.kapasitasBatchPcsPerHari > 0 &&
    pcsKebutuhanMaks >
      i.kapasitasBatchPcsPerHari * i.hariOperasionalBulan
  )
    peringatan.push(
      "Kebutuhan pcs skenario campuran melebihi kapasitas produksi saat ini; lihat keputusan ekspansi Bab 9 sebelum menaikkan target.",
    );
  const packPerHariReseller = perHari(impasPlusReseller);
  if (
    packPerHariReseller !== null &&
    packPerHariReseller > 0 &&
    i.stokMaksPack / packPerHariReseller > i.umurSimpanHari
  )
    peringatan.push(
      "Stok maksimum berisiko kedaluwarsa sebelum habis pada laju penjualan impas reseller; turunkan stok maksimum atau naikkan perputaran.",
    );

  return {
    hppPcs,
    hppPorsi,
    hppPack,
    sisaPorsi,
    sisaPackEcer,
    sisaPackReseller,
    marginPorsiPct: pct(sisaPorsi, i.hargaPorsiKukus),
    marginPackEcerPct: pct(sisaPackEcer, i.hargaPackEcer),
    marginPackResellerPct: pct(sisaPackReseller, i.hargaPackReseller),
    ruangUntungReseller: i.hargaPackEcer - i.hargaPackReseller,
    bebanTetapBulan,
    impasBiayaTetapKukusPerBulan: ceilDiv(bebanTetapBulan, sisaPorsi ?? 0),
    impasBiayaTetapResellerPerBulan: ceilDiv(
      bebanTetapBulan,
      sisaPackReseller ?? 0,
    ),
    impasPlusPenghasilanKukusPerBulan: impasPlusKukus,
    impasPlusPenghasilanKukusPerHari: perHari(impasPlusKukus),
    impasPlusPenghasilanResellerPerBulan: impasPlusReseller,
    impasPlusPenghasilanResellerPerHari: packPerHariReseller,
    packPerResellerPerBulan:
      impasPlusReseller === null
        ? null
        : ceilDiv(impasPlusReseller, i.targetResellerAktif),
    skenarioCampuran,
    totalModal: i.modalFreezerAlat + i.modalWajib + i.danaCadangan,
    selisihHargaPorsiVsPesaingPct:
      i.pesaingHargaPorsi > 0
        ? ((i.hargaPorsiKukus - i.pesaingHargaPorsi) /
            i.pesaingHargaPorsi) *
          100
        : null,
    selisihHargaPackVsPesaingPct:
      i.pesaingHargaPack > 0
        ? ((i.hargaPackEcer - i.pesaingHargaPack) / i.pesaingHargaPack) * 100
        : null,
    peringatan,
  };
}
