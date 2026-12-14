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

/* Worksheet interaktif Snack Box Rumahan.
   Tiap item checklist punya kolom isian sendiri; isian tersimpan per
   Akun Kasol (tabel worksheet_entries) dan dipakai lagi antar bab:
   harga pesaing Bab 1 jadi pembanding harga paket Bab 2, HPP Bab 3
   jadi dasar margin, dan semuanya dirangkum jadi rekomendasi final
   personal di bab terakhir. Angka contoh hanya placeholder — tidak pernah
   disimpan sebagai data user. */

export type WsFieldType = "text" | "number" | "textarea";

export interface WsField {
  key: string;
  label: string;
  type: WsFieldType;
  placeholder: string;
  /** Satuan yang ditampilkan di label, mis. "Rp/box". */
  unit?: string;
  /** Kolom inti: bila semua kolom inti satu item terisi, checklist
      item itu otomatis tertandai selesai saat disimpan. */
  required?: boolean;
}

export interface WsGroup {
  /** Indeks item checklist dalam bab (0-based). */
  checklistIndex: number;
  hint?: string;
  fields: WsField[];
  /** Grup khusus: tabel 5 pesaing Bab 1. */
  competitors?: boolean;
}

export const COMPETITOR_COUNT = 5;

export function competitorFields(): WsField[] {
  const fields: WsField[] = [];
  for (let i = 1; i <= COMPETITOR_COUNT; i++) {
    fields.push(
      { key: `pesaing${i}_nama`, label: `Pesaing ${i} — nama`, type: "text", placeholder: "mis. Snack Box Bu Sari", required: true },
      { key: `pesaing${i}_isi`, label: `Pesaing ${i} — isi paket`, type: "text", placeholder: "mis. pastel, bolu, puding, air cup", required: true },
      { key: `pesaing${i}_harga`, label: `Pesaing ${i} — harga`, type: "number", unit: "Rp/box", placeholder: "15000", required: true },
      { key: `pesaing${i}_min_order`, label: `Pesaing ${i} — minimal order`, type: "number", unit: "box", placeholder: "30" },
      { key: `pesaing${i}_catatan`, label: `Pesaing ${i} — catatan`, type: "text", placeholder: "Kelebihan / keluhan pembeli" },
    );
  }
  return fields;
}

/** Kunci = indeks bab (0 = Bab 1). Preview publik: grup Bab 1-2
    saja, bab berikutnya array kosong sampai isi lengkap datang
    dari server untuk pemilik/gratis yang masuk. */
export const SNACK_WORKSHEET: Record<number, WsGroup[]> = {
  "0": [
    {
      "checklistIndex": 0,
      "hint": "Isi 5 pesaing terdekat dari rumahmu. Harga mereka jadi pembanding harga paketmu di Bab 2 dan rekomendasi final di bab terakhir.",
      "fields": [
        {
          "key": "pesaing1_nama",
          "label": "Pesaing 1 — nama",
          "type": "text",
          "placeholder": "mis. Snack Box Bu Sari",
          "required": true
        },
        {
          "key": "pesaing1_isi",
          "label": "Pesaing 1 — isi paket",
          "type": "text",
          "placeholder": "mis. pastel, bolu, puding, air cup",
          "required": true
        },
        {
          "key": "pesaing1_harga",
          "label": "Pesaing 1 — harga",
          "type": "number",
          "unit": "Rp/box",
          "placeholder": "15000",
          "required": true
        },
        {
          "key": "pesaing1_min_order",
          "label": "Pesaing 1 — minimal order",
          "type": "number",
          "unit": "box",
          "placeholder": "30"
        },
        {
          "key": "pesaing1_catatan",
          "label": "Pesaing 1 — catatan",
          "type": "text",
          "placeholder": "Kelebihan / keluhan pembeli"
        },
        {
          "key": "pesaing2_nama",
          "label": "Pesaing 2 — nama",
          "type": "text",
          "placeholder": "mis. Snack Box Bu Sari",
          "required": true
        },
        {
          "key": "pesaing2_isi",
          "label": "Pesaing 2 — isi paket",
          "type": "text",
          "placeholder": "mis. pastel, bolu, puding, air cup",
          "required": true
        },
        {
          "key": "pesaing2_harga",
          "label": "Pesaing 2 — harga",
          "type": "number",
          "unit": "Rp/box",
          "placeholder": "15000",
          "required": true
        },
        {
          "key": "pesaing2_min_order",
          "label": "Pesaing 2 — minimal order",
          "type": "number",
          "unit": "box",
          "placeholder": "30"
        },
        {
          "key": "pesaing2_catatan",
          "label": "Pesaing 2 — catatan",
          "type": "text",
          "placeholder": "Kelebihan / keluhan pembeli"
        },
        {
          "key": "pesaing3_nama",
          "label": "Pesaing 3 — nama",
          "type": "text",
          "placeholder": "mis. Snack Box Bu Sari",
          "required": true
        },
        {
          "key": "pesaing3_isi",
          "label": "Pesaing 3 — isi paket",
          "type": "text",
          "placeholder": "mis. pastel, bolu, puding, air cup",
          "required": true
        },
        {
          "key": "pesaing3_harga",
          "label": "Pesaing 3 — harga",
          "type": "number",
          "unit": "Rp/box",
          "placeholder": "15000",
          "required": true
        },
        {
          "key": "pesaing3_min_order",
          "label": "Pesaing 3 — minimal order",
          "type": "number",
          "unit": "box",
          "placeholder": "30"
        },
        {
          "key": "pesaing3_catatan",
          "label": "Pesaing 3 — catatan",
          "type": "text",
          "placeholder": "Kelebihan / keluhan pembeli"
        },
        {
          "key": "pesaing4_nama",
          "label": "Pesaing 4 — nama",
          "type": "text",
          "placeholder": "mis. Snack Box Bu Sari",
          "required": true
        },
        {
          "key": "pesaing4_isi",
          "label": "Pesaing 4 — isi paket",
          "type": "text",
          "placeholder": "mis. pastel, bolu, puding, air cup",
          "required": true
        },
        {
          "key": "pesaing4_harga",
          "label": "Pesaing 4 — harga",
          "type": "number",
          "unit": "Rp/box",
          "placeholder": "15000",
          "required": true
        },
        {
          "key": "pesaing4_min_order",
          "label": "Pesaing 4 — minimal order",
          "type": "number",
          "unit": "box",
          "placeholder": "30"
        },
        {
          "key": "pesaing4_catatan",
          "label": "Pesaing 4 — catatan",
          "type": "text",
          "placeholder": "Kelebihan / keluhan pembeli"
        },
        {
          "key": "pesaing5_nama",
          "label": "Pesaing 5 — nama",
          "type": "text",
          "placeholder": "mis. Snack Box Bu Sari",
          "required": true
        },
        {
          "key": "pesaing5_isi",
          "label": "Pesaing 5 — isi paket",
          "type": "text",
          "placeholder": "mis. pastel, bolu, puding, air cup",
          "required": true
        },
        {
          "key": "pesaing5_harga",
          "label": "Pesaing 5 — harga",
          "type": "number",
          "unit": "Rp/box",
          "placeholder": "15000",
          "required": true
        },
        {
          "key": "pesaing5_min_order",
          "label": "Pesaing 5 — minimal order",
          "type": "number",
          "unit": "box",
          "placeholder": "30"
        },
        {
          "key": "pesaing5_catatan",
          "label": "Pesaing 5 — catatan",
          "type": "text",
          "placeholder": "Kelebihan / keluhan pembeli"
        }
      ],
      "competitors": true
    },
    {
      "checklistIndex": 1,
      "hint": "Satu baris satu calon pembeli: nama tempat + acara rutinnya.",
      "fields": [
        {
          "key": "calon_pembeli",
          "label": "10 calon pembeli radius 5 km",
          "type": "textarea",
          "placeholder": "mis.\nKantor kelurahan — rapat tiap Senin\nPengajian RT 04 — tiap Jumat\nSDN 01 — rapat guru bulanan",
          "required": true
        },
        {
          "key": "celah_pasar",
          "label": "Celah pasar yang kamu ambil",
          "type": "textarea",
          "placeholder": "mis. Pesanan kecil 20 box ditolak penjual besar; antar jam 6 pagi belum ada yang mau",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 2,
      "hint": "Catat jawaban nyata calon pelanggan, bukan tebakan.",
      "fields": [
        {
          "key": "budget_pembeli",
          "label": "Budget per box yang disebut pembeli",
          "type": "number",
          "placeholder": "15000",
          "unit": "Rp/box",
          "required": true
        },
        {
          "key": "catatan_wawancara",
          "label": "Catatan tanya 10 calon pelanggan",
          "type": "textarea",
          "placeholder": "Acara paling sering, jumlah box biasanya, alasan kapok dengan penjual sebelumnya…",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 3,
      "hint": "Siapa menerima tester, komentarnya, dan siapa yang bertanya harga/jadwal (sinyal beli).",
      "fields": [
        {
          "key": "hasil_tester",
          "label": "Hasil tester & sinyal beli",
          "type": "textarea",
          "placeholder": "mis. Bu Ani (pengajian) bilang pas, tanya harga untuk 40 box Jumat depan…",
          "required": true
        }
      ]
    }
  ],
  "1": [
    {
      "checklistIndex": 0,
      "hint": "Susun paketmu sendiri. Bandingkan harganya dengan harga pesaing yang kamu isi di Bab 1.",
      "fields": [
        {
          "key": "paket_hemat_isi",
          "label": "Paket Hemat — isi",
          "type": "text",
          "placeholder": "mis. pastel, bolu, air cup",
          "required": true
        },
        {
          "key": "paket_hemat_harga",
          "label": "Paket Hemat — harga",
          "type": "number",
          "placeholder": "12000",
          "unit": "Rp/box",
          "required": true
        },
        {
          "key": "paket_standar_isi",
          "label": "Paket Standar — isi (andalan)",
          "type": "text",
          "placeholder": "mis. risoles, bolu, puding, air cup",
          "required": true
        },
        {
          "key": "paket_standar_harga",
          "label": "Paket Standar — harga",
          "type": "number",
          "placeholder": "15000",
          "unit": "Rp/box",
          "required": true
        },
        {
          "key": "paket_premium_isi",
          "label": "Paket Premium — isi",
          "type": "text",
          "placeholder": "mis. 2 kue pilihan, buah, air botol",
          "required": true
        },
        {
          "key": "paket_premium_harga",
          "label": "Paket Premium — harga",
          "type": "number",
          "placeholder": "22000",
          "unit": "Rp/box",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 1,
      "hint": "Aturan main yang melindungi marginmu.",
      "fields": [
        {
          "key": "min_order",
          "label": "Minimal order",
          "type": "number",
          "placeholder": "20",
          "unit": "box",
          "required": true
        },
        {
          "key": "dp_persen",
          "label": "DP sebelum produksi",
          "type": "number",
          "placeholder": "50",
          "unit": "%",
          "required": true
        },
        {
          "key": "aturan_ongkir",
          "label": "Aturan ongkir",
          "type": "text",
          "placeholder": "mis. Gratis radius 2 km min. 30 box; selebihnya Rp10rb",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 2,
      "fields": [
        {
          "key": "alasan_repeat",
          "label": "Alasan pelanggan beli berulang",
          "type": "textarea",
          "placeholder": "mis. Pengajian tiap Jumat & rapat kantor bulanan di calon pembeli Bab 1",
          "required": true
        }
      ]
    },
    {
      "checklistIndex": 3,
      "fields": [
        {
          "key": "keputusan_lanjut",
          "label": "Keputusan lanjut / tunda + alasannya",
          "type": "textarea",
          "placeholder": "mis. Lanjut — 3 calon pembeli menyebut acara konkret bulan ini",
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
  "9": []
};

export function worksheetFieldsForChapter(chapter: number): WsField[] {
  return (SNACK_WORKSHEET[chapter] ?? []).flatMap((g) => g.fields);
}

export function allWorksheetFields(): WsField[] {
  return Object.keys(SNACK_WORKSHEET)
    .map(Number)
    .sort((a, b) => a - b)
    .flatMap((chapter) => worksheetFieldsForChapter(chapter));
}

/** "15.000" / "Rp15.000" / "15000" → 15000; kosong/invalid → 0. */
export function parseNum(value: string | undefined): number {
  if (!value) return 0;
  const digits = value.replace(/[^\d]/g, "");
  if (!digits) return 0;
  const n = Number(digits);
  return Number.isFinite(n) ? n : 0;
}

export interface Competitor {
  name: string;
  isi: string;
  harga: number;
  minOrder: number;
  catatan: string;
}

export function competitorsFrom(entries: Record<string, string>): Competitor[] {
  const list: Competitor[] = [];
  for (let i = 1; i <= COMPETITOR_COUNT; i++) {
    const name = (entries[`pesaing${i}_nama`] ?? "").trim();
    const harga = parseNum(entries[`pesaing${i}_harga`]);
    if (!name && !harga) continue;
    list.push({
      name: name || `Pesaing ${i}`,
      isi: (entries[`pesaing${i}_isi`] ?? "").trim(),
      harga,
      minOrder: parseNum(entries[`pesaing${i}_min_order`]),
      catatan: (entries[`pesaing${i}_catatan`] ?? "").trim(),
    });
  }
  return list;
}

function median(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? (sorted[mid] as number)
    : ((sorted[mid - 1] as number) + (sorted[mid] as number)) / 2;
}

export interface Recommendation {
  filledPct: number;
  filledCount: number;
  totalCount: number;
  competitors: Competitor[];
  competitorMedian: number;
  competitorMin: number;
  competitorMax: number;
  standarHarga: number;
  /** Posisi harga Standar vs median pesaing, persen (+ = lebih mahal). */
  priceVsMedianPct: number | null;
  hpp: number;
  marginPerBox: number;
  marginPct: number | null;
  totalModal: number;
  boxesPerDayNeeded: number | null;
  kapasitasHarian: number;
  /** Bab (1-based) yang kolom intinya belum lengkap. */
  incompleteChapters: number[];
}

export function buildRecommendation(entries: Record<string, string>): Recommendation {
  const all = allWorksheetFields();
  const filledCount = all.filter((field) => (entries[field.key] ?? "").trim()).length;
  const competitors = competitorsFrom(entries);
  const prices = competitors.map((c) => c.harga).filter((n) => n > 0);
  const competitorMedian = median(prices);
  const standarHarga = parseNum(entries["paket_standar_harga"]);
  const hpp =
    parseNum(entries["hpp_bahan"]) +
    parseNum(entries["hpp_kemasan"]) +
    parseNum(entries["hpp_lain"]);
  const marginPerBox = standarHarga > 0 && hpp > 0 ? standarHarga - hpp : 0;
  const totalModal =
    parseNum(entries["modal_alat"]) +
    parseNum(entries["modal_kemasan_awal"]) +
    parseNum(entries["modal_bahan_uji"]) +
    parseNum(entries["dana_cadangan"]);
  const tetap = parseNum(entries["biaya_tetap_bulan"]);
  const target = parseNum(entries["target_penghasilan"]);
  const hari = parseNum(entries["hari_produksi"]) || 24;
  const boxesPerDayNeeded =
    marginPerBox > 0 && tetap + target > 0
      ? Math.ceil((tetap + target) / marginPerBox / hari)
      : null;

  const incompleteChapters: number[] = [];
  for (let chapter = 0; chapter < 10; chapter++) {
    const required = worksheetFieldsForChapter(chapter).filter((field) => field.required);
    if (required.some((field) => !(entries[field.key] ?? "").trim())) {
      incompleteChapters.push(chapter + 1);
    }
  }

  return {
    filledPct: all.length ? Math.round((filledCount / all.length) * 100) : 0,
    filledCount,
    totalCount: all.length,
    competitors,
    competitorMedian,
    competitorMin: prices.length ? Math.min(...prices) : 0,
    competitorMax: prices.length ? Math.max(...prices) : 0,
    standarHarga,
    priceVsMedianPct:
      standarHarga > 0 && competitorMedian > 0
        ? Math.round(((standarHarga - competitorMedian) / competitorMedian) * 100)
        : null,
    hpp,
    marginPerBox,
    marginPct:
      standarHarga > 0 && hpp > 0 ? Math.round((marginPerBox / standarHarga) * 100) : null,
    totalModal,
    boxesPerDayNeeded,
    kapasitasHarian: parseNum(entries["kapasitas_harian"]),
    incompleteChapters,
  };
}
