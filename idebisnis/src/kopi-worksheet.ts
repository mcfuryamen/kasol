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

export const KOPI_WORKSHEET: Record<number, WsGroup[]> = {
  "0": [
    {
      "checklistIndex": 0,
      "hint": "Amati tiap titik di hari biasa, bukan saat ada acara. Catat jam mulai ramai dan jam mulai sepi.",
      "fields": [
        {
          "key": "kopi_titik1",
          "label": "Titik calon 1 + siapa yang lewat",
          "type": "text",
          "placeholder": "mis. Gerbang sekolah — pelajar & guru",
          "required": true
        },
        {
          "key": "kopi_titik2",
          "label": "Titik calon 2 + siapa yang lewat",
          "type": "text",
          "placeholder": "mis. Lapangan olahraga — pengunjung sore",
          "required": true
        },
        {
          "key": "kopi_titik3",
          "label": "Titik calon 3 + siapa yang lewat",
          "type": "text",
          "placeholder": "mis. Area kantor — pekerja istirahat siang",
          "required": true
        },
        {
          "key": "kopi_jam_ramai",
          "label": "Jam ramai & jam sepi tiap titik",
          "type": "textarea",
          "placeholder": "mis. Titik 1 ramai 06.30–08.00; titik 2 ramai 16.00–18.30",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 1,
      "hint": "Pesaing di titik itu, bukan pesaing di internet. Harganya pembanding harga cup-mu di Bab 2.",
      "fields": [
        {
          "key": "kopi_pesaing_titik",
          "label": "Penjual minuman di tiap titik",
          "type": "textarea",
          "placeholder": "mis. Titik 1: es teh & kopi keliling; titik 2: warung kopi",
          "required": true
        },
        {
          "key": "kopi_harga_pesaing",
          "label": "Harga cup pesaing terdekat",
          "type": "number",
          "placeholder": "10000",
          "unit": "Rp/cup",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 2,
      "hint": "Tanya pengelola lahan sebelum mangkal. Retribusi beda-beda tiap daerah dan lokasi; angka ini masuk biaya tetap Bab 3.",
      "fields": [
        {
          "key": "kopi_izin_mangkal",
          "label": "Izin mangkal: dari siapa, posisi & jamnya",
          "type": "textarea",
          "placeholder": "mis. Izin pengelola lapangan, sisi timur, sore hari",
          "required": true
        },
        {
          "key": "kopi_retribusi_bulan",
          "label": "Retribusi + parkir + iuran titik",
          "type": "number",
          "placeholder": "300000",
          "unit": "Rp/bln",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 3,
      "fields": [
        {
          "key": "kopi_titik_utama",
          "label": "2 titik utama pilihanmu",
          "type": "textarea",
          "placeholder": "mis. Pagi di gerbang sekolah; sore di lapangan",
          "required": true
        },
        {
          "key": "kopi_titik_cadangan",
          "label": "1 titik cadangan (izinnya sudah jelas)",
          "type": "text",
          "placeholder": "mis. Area beratap dekat pasar",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 4,
      "hint": "Skor 1–5 per titik: arus orang + lama jam ramai + kejelasan izin + sedikitnya pesaing. Izin tidak jelas = titik gugur, berapa pun skornya.",
      "fields": [
        {
          "key": "kopi_skor_titik_utama",
          "label": "Skor titik utama (total 4 hal, maks. 20)",
          "type": "number",
          "placeholder": "16",
          "unit": "poin",
          "required": true
        },
        {
          "key": "kopi_skor_titik_cadangan",
          "label": "Skor titik cadangan (total 4 hal, maks. 20)",
          "type": "number",
          "placeholder": "12",
          "unit": "poin",
          "required": true
        }
      ]
    }
  ],
  "1": [
    {
      "checklistIndex": 0,
      "hint": "Satu andalan, maksimal 4 pendamping yang bahannya berbagi dengan andalan.",
      "fields": [
        {
          "key": "kopi_menu_andalan",
          "label": "Menu andalan",
          "type": "text",
          "placeholder": "mis. Es kopi susu gula aren",
          "required": true
        },
        {
          "key": "kopi_menu_pendamping",
          "label": "Menu pendamping (maks. 4)",
          "type": "textarea",
          "placeholder": "mis. Kopi hitam, cokelat susu, matcha",
          "required": true
        },
        {
          "key": "kopi_ukuran_cup",
          "label": "Ukuran cup andalan",
          "type": "text",
          "placeholder": "mis. 16 oz / tulis ml-nya",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 1,
      "hint": "Contoh panduan: harga Rp10.000. Harga benarmu dicek dengan modal per cup di Bab 3.",
      "fields": [
        {
          "key": "kopi_harga_andalan",
          "label": "Harga cup andalan",
          "type": "number",
          "placeholder": "10000",
          "unit": "Rp/cup",
          "required": true
        },
        {
          "key": "kopi_harga_pendamping",
          "label": "Harga menu pendamping",
          "type": "textarea",
          "placeholder": "mis. Kopi hitam Rp…; cokelat susu Rp…",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 2,
      "fields": [
        {
          "key": "kopi_promo_pembuka",
          "label": "Promo pembuka + batas biaya + kapan berhenti",
          "type": "textarea",
          "placeholder": "mis. Hari pertama titik baru saja, batas Rp100 ribu; sesudah itu harga normal",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 3,
      "fields": [
        {
          "key": "kopi_level_gula",
          "label": "Pilihan level gula & aturan ganti menu",
          "type": "textarea",
          "placeholder": "mis. Normal / kurang manis / tanpa gula; menu baru diuji seminggu",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 4,
      "fields": [
        {
          "key": "kopi_posisi_harga",
          "label": "Harga andalanmu dibanding pesaing Bab 1 + alasannya",
          "type": "textarea",
          "placeholder": "mis. Sama Rp10.000; celahku antrean lebih cepat & ada non-kopi",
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

export const KOPI_REQUIRED_FIELDS: Record<string, string[]> =
  Object.fromEntries(
    Object.entries(KOPI_WORKSHEET).flatMap(([bab, groups]) =>
      groups.map((g) => [
        `${bab}-${g.checklistIndex}`,
        g.fields.filter((x) => x.required).map((x) => x.key),
      ]),
    ),
  );

export type KopiWorksheetValues = Record<string, string | number | undefined>;

const num = (v: KopiWorksheetValues, key: string): number | null => {
  const raw = v[key];
  if (raw === undefined || raw === "") return null;
  const n = typeof raw === "number" ? raw : Number(String(raw).replace(/[^\d.-]/g, ""));
  return Number.isFinite(n) ? n : null;
};

export interface KopiRecommendation {
  /** Modal awal total dari isian Bab 3 + dana cadangan. */
  modalTotal: number | null;
  hppPerCup: number | null;
  sisaPerCup: number | null;
  marginKotorPersen: number | null;
  hargaMinimumMarginTarget: number | null;
  /** Titik impas biaya tetap saja, hari jualan user. */
  bepBiayaTetapCupPerHari: number | null;
  /** Versi Kalkulator Untung: biaya tetap dibagi 30 hari. */
  bepKalkulatorCupPerHari: number | null;
  /** Termasuk penghasilan pemilik, sebelum cadangan 10%. */
  cupPenghasilanPemilikPerHari: number | null;
  /** Target jualan sehat = di atas +10% cadangan waste/hari sepi. */
  targetSehatCupPerHari: number | null;
  /** Target sehat bila upah penjaga ditambahkan ke biaya tetap. */
  targetSehatDenganPenjagaCupPerHari: number | null;
  skenario: {
    label: "sepi" | "biasa" | "ramai";
    cupPerHari: number;
    /** Sisa sebulan sesudah biaya tetap + penghasilan pemilik. */
    sisaBulanSesudahPenghasilan: number;
    status: string;
  }[];
  kebutuhanStokSesi: {
    cup: number;
    baseMl: number;
    susuMl: number;
    arenMl: number;
    esKg: number;
  } | null;
  wastePersenOmzet: number | null;
  wasteSetaraCup: number | null;
  /** Balik modal pada skenario ramai, sesudah penghasilan pemilik. */
  balikModalBulanSkenarioRamai: number | null;
  /** Versi kalkulator: skenario ramai x 30 hari, tanpa penghasilan pemilik. */
  balikModalKalkulatorBulan: number | null;
  catatan: string[];
}

/** Rekomendasi personal dari isian user. Null = isian belum cukup;
    UI menampilkan keadaan kosong jujur, bukan angka contoh. */
export function buildKopiRecommendation(
  v: KopiWorksheetValues,
): KopiRecommendation {
  const catatan: string[] = [];
  const modalGerobak = num(v, "kopi_modal_gerobak");
  const modalAlat = num(v, "kopi_modal_alat");
  const modalBahan = num(v, "kopi_modal_bahan_awal");
  const cadangan = num(v, "kopi_dana_cadangan");
  const modalTotal =
    modalGerobak !== null && modalAlat !== null && modalBahan !== null
      ? modalGerobak + modalAlat + modalBahan + (cadangan ?? 0)
      : null;

  const bahan = num(v, "kopi_hpp_bahan");
  const kemasan = num(v, "kopi_hpp_kemasan");
  const lain = num(v, "kopi_hpp_lain");
  const harga = num(v, "kopi_harga_andalan");
  const tetap = num(v, "kopi_biaya_tetap");
  const penghasilan = num(v, "kopi_target_penghasilan");
  const hari = num(v, "kopi_hari_jualan");
  const marginTarget = num(v, "kopi_margin_target");

  const hppPerCup =
    bahan !== null && kemasan !== null && lain !== null
      ? bahan + kemasan + lain
      : null;
  const sisaPerCup =
    hppPerCup !== null && harga !== null ? harga - hppPerCup : null;
  const marginKotorPersen =
    sisaPerCup !== null && harga !== null && harga > 0
      ? Math.round((sisaPerCup / harga) * 100)
      : null;
  const hargaMinimumMarginTarget =
    hppPerCup !== null &&
    marginTarget !== null &&
    marginTarget >= 0 &&
    marginTarget < 100
      ? Math.ceil(hppPerCup / (1 - marginTarget / 100))
      : null;

  const bisaBep =
    sisaPerCup !== null && sisaPerCup > 0 && tetap !== null && hari !== null && hari > 0;
  const bepBiayaTetapCupPerHari = bisaBep
    ? Math.ceil(tetap / sisaPerCup / hari)
    : null;
  const bepKalkulatorCupPerHari =
    sisaPerCup !== null && sisaPerCup > 0 && tetap !== null
      ? Math.ceil(tetap / 30 / sisaPerCup)
      : null;
  const cupPenghasilanPemilikPerHari =
    bisaBep && penghasilan !== null
      ? Math.ceil((tetap + penghasilan) / sisaPerCup / hari)
      : null;
  const targetSehatCupPerHari =
    bisaBep && penghasilan !== null
      ? Math.ceil(((tetap + penghasilan) / sisaPerCup / hari) * 1.1)
      : null;

  const upahSesi = num(v, "kopi_upah_sesi");
  const sesiSebulan = num(v, "kopi_sesi_sebulan");
  const targetSehatDenganPenjagaCupPerHari =
    bisaBep && penghasilan !== null && upahSesi !== null && sesiSebulan !== null
      ? Math.ceil(
          ((tetap + upahSesi * sesiSebulan + penghasilan) / sisaPerCup / hari) * 1.1,
        )
      : null;

  const skenario: KopiRecommendation["skenario"] = [];
  const skenarioInput: ["sepi" | "biasa" | "ramai", string][] = [
    ["sepi", "kopi_cup_sepi"],
    ["biasa", "kopi_cup_biasa"],
    ["ramai", "kopi_cup_ramai"],
  ];
  for (const [label, key] of skenarioInput) {
    const cup = num(v, key);
    if (
      cup === null || sisaPerCup === null || tetap === null ||
      penghasilan === null || hari === null
    ) continue;
    const sisaBulan = cup * sisaPerCup * hari - tetap - penghasilan;
    skenario.push({
      label,
      cupPerHari: cup,
      sisaBulanSesudahPenghasilan: sisaBulan,
      status:
        targetSehatCupPerHari !== null && cup >= targetSehatCupPerHari
          ? "mencapai/melewati target jualan sehat"
          : cupPenghasilanPemilikPerHari !== null &&
              cup >= cupPenghasilanPemilikPerHari
            ? "penghasilan pemilik tertutup, cadangan waste/hari sepi belum"
            : bepBiayaTetapCupPerHari !== null && cup >= bepBiayaTetapCupPerHari
              ? "biaya tetap tertutup, penghasilan pemilik belum penuh"
              : "di bawah titik impas biaya tetap",
    });
  }

  const targetSesi = num(v, "kopi_target_cup_sesi");
  const takBase = num(v, "kopi_takaran_base_ml");
  const takSusu = num(v, "kopi_takaran_susu_ml");
  const takAren = num(v, "kopi_takaran_aren_ml");
  const takEs = num(v, "kopi_takaran_es_gram");
  const kebutuhanStokSesi =
    targetSesi !== null && takBase !== null && takSusu !== null &&
    takAren !== null && takEs !== null
      ? {
          cup: targetSesi,
          baseMl: targetSesi * takBase,
          susuMl: targetSesi * takSusu,
          arenMl: targetSesi * takAren,
          esKg: Math.round(((targetSesi * takEs) / 1000) * 10) / 10,
        }
      : null;

  const wasteMinggu = num(v, "kopi_waste_minggu");
  const cupMinggu = num(v, "kopi_cup_terjual_minggu");
  const wastePersenOmzet =
    wasteMinggu !== null && cupMinggu !== null && cupMinggu > 0 &&
    harga !== null && harga > 0
      ? Math.round((wasteMinggu / (cupMinggu * harga)) * 1000) / 10
      : null;
  const wasteSetaraCup =
    wasteMinggu !== null && sisaPerCup !== null && sisaPerCup > 0
      ? Math.round(wasteMinggu / sisaPerCup)
      : null;

  const ramai = skenario.find((s) => s.label === "ramai");
  const balikModalBulanSkenarioRamai =
    modalTotal !== null && ramai && ramai.sisaBulanSesudahPenghasilan > 0
      ? Math.round((modalTotal / ramai.sisaBulanSesudahPenghasilan) * 10) / 10
      : null;
  const cupRamai = num(v, "kopi_cup_ramai");
  const labaKalkulator =
    cupRamai !== null && sisaPerCup !== null && tetap !== null
      ? sisaPerCup * cupRamai * 30 - tetap
      : null;
  const balikModalKalkulatorBulan =
    modalTotal !== null && labaKalkulator !== null && labaKalkulator > 0
      ? Math.round((modalTotal / labaKalkulator) * 10) / 10
      : null;

  if (sisaPerCup !== null && sisaPerCup <= 0)
    catatan.push("Harga jual belum menutup modal per cup — naikkan harga, ubah resep/ukuran, atau tekan harga beli bahan sebelum mengejar volume.");
  if (marginKotorPersen !== null && marginKotorPersen < 50)
    catatan.push("Margin kotormu di bawah rentang kartu 50–65%. Itu bisa tetap berjalan bila volume titikmu tinggi, tetapi target jualan sehatmu naik — periksa skenarionya, jangan memaksa harga contoh.");
  if (hargaMinimumMarginTarget !== null && harga !== null && hargaMinimumMarginTarget > harga)
    catatan.push("Harga jualmu di bawah harga minimum margin targetmu. Ubah salah satu: harga, resep/ukuran, harga beli bahan, atau target marginnya.");
  if (wastePersenOmzet !== null && wastePersenOmzet >= 5)
    catatan.push("Waste mingguanmu 5% omzet atau lebih. Kurangi stok berangkat sesi yang sisanya besar sebelum menaikkan harga.");
  catatan.push("Semua angka di atas contoh hitungan dari isianmu sendiri, bukan janji hasil. Titik, cuaca, dan harga bahan nyata menentukan hasil akhirnya.");

  return {
    modalTotal,
    hppPerCup,
    sisaPerCup,
    marginKotorPersen,
    hargaMinimumMarginTarget,
    bepBiayaTetapCupPerHari,
    bepKalkulatorCupPerHari,
    cupPenghasilanPemilikPerHari,
    targetSehatCupPerHari,
    targetSehatDenganPenjagaCupPerHari,
    skenario,
    kebutuhanStokSesi,
    wastePersenOmzet,
    wasteSetaraCup,
    balikModalBulanSkenarioRamai,
    balikModalKalkulatorBulan,
    catatan,
  };
}
