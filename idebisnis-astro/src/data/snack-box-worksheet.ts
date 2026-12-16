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

const f = (
  key: string,
  label: string,
  type: WsFieldType,
  placeholder: string,
  extra?: Partial<WsField>,
): WsField => ({ key, label, type, placeholder, ...extra });

/** Kunci = indeks bab (0 = Bab 1). */
export const SNACK_WORKSHEET: Record<number, WsGroup[]> = {
  0: [
    {
      checklistIndex: 0,
      hint: "Isi 5 pesaing terdekat dari rumahmu. Harga mereka jadi pembanding harga paketmu di Bab 2 dan rekomendasi final di bab terakhir.",
      fields: competitorFields(),
      competitors: true,
    },
    {
      checklistIndex: 1,
      hint: "Satu baris satu calon pembeli: nama tempat + acara rutinnya.",
      fields: [
        f("calon_pembeli", "10 calon pembeli radius 5 km", "textarea", "mis.\nKantor kelurahan — rapat tiap Senin\nPengajian RT 04 — tiap Jumat\nSDN 01 — rapat guru bulanan", { required: true }),
        f("celah_pasar", "Celah pasar yang kamu ambil", "textarea", "mis. Pesanan kecil 20 box ditolak penjual besar; antar jam 6 pagi belum ada yang mau", { required: true }),
      ],
    },
    {
      checklistIndex: 2,
      hint: "Catat jawaban nyata calon pelanggan, bukan tebakan.",
      fields: [
        f("budget_pembeli", "Budget per box yang disebut pembeli", "number", "15000", { unit: "Rp/box", required: true }),
        f("catatan_wawancara", "Catatan tanya 10 calon pelanggan", "textarea", "Acara paling sering, jumlah box biasanya, alasan kapok dengan penjual sebelumnya…", { required: true }),
      ],
    },
    {
      checklistIndex: 3,
      hint: "Siapa menerima tester, komentarnya, dan siapa yang bertanya harga/jadwal (sinyal beli).",
      fields: [
        f("hasil_tester", "Hasil tester & sinyal beli", "textarea", "mis. Bu Ani (pengajian) bilang pas, tanya harga untuk 40 box Jumat depan…", { required: true }),
      ],
    },
  ],
  1: [
    {
      checklistIndex: 0,
      hint: "Susun paketmu sendiri. Bandingkan harganya dengan harga pesaing yang kamu isi di Bab 1.",
      fields: [
        f("paket_hemat_isi", "Paket Hemat — isi", "text", "mis. pastel, bolu, air cup", { required: true }),
        f("paket_hemat_harga", "Paket Hemat — harga", "number", "12000", { unit: "Rp/box", required: true }),
        f("paket_standar_isi", "Paket Standar — isi (andalan)", "text", "mis. risoles, bolu, puding, air cup", { required: true }),
        f("paket_standar_harga", "Paket Standar — harga", "number", "15000", { unit: "Rp/box", required: true }),
        f("paket_premium_isi", "Paket Premium — isi", "text", "mis. 2 kue pilihan, buah, air botol", { required: true }),
        f("paket_premium_harga", "Paket Premium — harga", "number", "22000", { unit: "Rp/box", required: true }),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Aturan main yang melindungi marginmu.",
      fields: [
        f("min_order", "Minimal order", "number", "20", { unit: "box", required: true }),
        f("dp_persen", "DP sebelum produksi", "number", "50", { unit: "%", required: true }),
        f("aturan_ongkir", "Aturan ongkir", "text", "mis. Gratis radius 2 km min. 30 box; selebihnya Rp10rb", { required: true }),
      ],
    },
    {
      checklistIndex: 2,
      fields: [
        f("alasan_repeat", "Alasan pelanggan beli berulang", "textarea", "mis. Pengajian tiap Jumat & rapat kantor bulanan di calon pembeli Bab 1", { required: true }),
      ],
    },
    {
      checklistIndex: 3,
      fields: [
        f("keputusan_lanjut", "Keputusan lanjut / tunda + alasannya", "textarea", "mis. Lanjut — 3 calon pembeli menyebut acara konkret bulan ini", { required: true }),
      ],
    },
  ],
  2: [
    {
      checklistIndex: 0,
      hint: "Angka modalmu sendiri — totalnya dihitung di rekomendasi final.",
      fields: [
        f("modal_alat", "Modal alat wajib", "number", "1800000", { unit: "Rp", required: true }),
        f("modal_kemasan_awal", "Stok awal kemasan", "number", "300000", { unit: "Rp", required: true }),
        f("modal_bahan_uji", "Bahan uji resep & tester", "number", "500000", { unit: "Rp", required: true }),
        f("dana_cadangan", "Dana cadangan operasional", "number", "500000", { unit: "Rp", required: true }),
        f("alat_menyusul", "Alat menyusul (dari keuntungan)", "text", "mis. Oven kedua, kulkas bahan"),
      ],
    },
    {
      checklistIndex: 1,
      fields: [
        f("uji_kapasitas_menit", "Uji 50 box — waktu produksi", "number", "150", { unit: "menit", required: true }),
        f("kapasitas_harian", "Kapasitas jujur per hari", "number", "100", { unit: "box/hari", required: true }),
      ],
    },
    {
      checklistIndex: 2,
      hint: "HPP Paket Standar dari belanja nyatamu. Ini menggantikan angka contoh di materi.",
      fields: [
        f("hpp_bahan", "Bahan kue & isian per box", "number", "6500", { unit: "Rp/box", required: true }),
        f("hpp_kemasan", "Kemasan per box", "number", "1500", { unit: "Rp/box", required: true }),
        f("hpp_lain", "Lain-lain per box (gas, transport, helper)", "number", "1000", { unit: "Rp/box", required: true }),
      ],
    },
    {
      checklistIndex: 3,
      fields: [
        f("biaya_tetap_bulan", "Biaya tetap per bulan", "number", "600000", { unit: "Rp/bln", required: true }),
        f("target_penghasilan", "Target penghasilan pemilik", "number", "3000000", { unit: "Rp/bln", required: true }),
        f("hari_produksi", "Hari produksi per bulan", "number", "24", { unit: "hari", required: true }),
      ],
    },
  ],
  3: [
    {
      checklistIndex: 0,
      fields: [
        f("menu_inti", "Menu inti 4–6 item", "textarea", "mis. Pastel, risoles, bolu kukus, puding cokelat, agar buah", { required: true }),
      ],
    },
    {
      checklistIndex: 1,
      fields: [
        f("supplier_utama", "Supplier utama + harga patokan", "textarea", "mis. Toko Bahan Kue Sinar — terigu Rp11rb/kg, telur Rp27rb/kg (cek 11 Des)", { required: true }),
      ],
    },
    {
      checklistIndex: 2,
      fields: [
        f("stok_minimum", "Stok minimum bahan kritis", "textarea", "mis. Telur 5 kg, box 200 pcs, cup puding 200 pcs", { required: true }),
      ],
    },
    {
      checklistIndex: 3,
      fields: [
        f("supplier_cadangan", "Supplier cadangan telur & kemasan", "textarea", "mis. Pasar pagi — lapak Pak Dedi (telur); Grosir Plastik Jaya (box)", { required: true }),
      ],
    },
  ],
  4: [
    {
      checklistIndex: 0,
      fields: [
        f("resep_standar", "Resep standar (gram + hasil jadi)", "textarea", "mis. Pastel: 500 g terigu… jadi 25 buah ±40 g", { required: true }),
      ],
    },
    {
      checklistIndex: 1,
      fields: [
        f("garis_waktu", "Garis waktu H-1 sampai antar", "textarea", "mis. H-1 sore belanja + isian; hari H 04.30 goreng; 07.30 packing; antar 08.30", { required: true }),
      ],
    },
    {
      checklistIndex: 2,
      fields: [
        f("hasil_uji_batch", "Hasil uji 1 batch penuh", "textarea", "Waktu, sisa bahan, yang perlu diperbaiki…", { required: true }),
      ],
    },
    {
      checklistIndex: 3,
      fields: [
        f("cek_kualitas", "Cek kualitas sebelum masuk box", "textarea", "mis. Cicip tiap batch, hitung box 2x, air + tisu tidak tertinggal", { required: true }),
      ],
    },
  ],
  5: [
    {
      checklistIndex: 0,
      fields: [
        f("form_pesanan", "Format form pesanan WhatsApp-mu", "textarea", "Nama / Paket & jumlah / Tanggal & jam tiba / Alamat & patokan / Catatan / DP & sisa", { required: true }),
      ],
    },
    {
      checklistIndex: 1,
      fields: [
        f("status_kaki5", "Status aplikasi kaki5", "text", "mis. Sudah aktif, menu 3 paket terisi", { required: true }),
      ],
    },
    {
      checklistIndex: 2,
      fields: [
        f("batas_kapasitas", "Batas kapasitas & wilayah antar", "textarea", "mis. Maks 150 box/hari; antar radius 5 km; order besar masuk H-2", { required: true }),
      ],
    },
    {
      checklistIndex: 3,
      fields: [
        f("rekap_kas", "Cara rekap kas harianmu", "text", "mis. Tiap malam catat pemasukan, belanja, ongkir di kaki5", { required: true }),
      ],
    },
  ],
  6: [
    {
      checklistIndex: 0,
      fields: [
        f("katalog_wa", "Katalog WhatsApp", "textarea", "Foto paket, harga, min. order, ongkir, cara pesan — sudah siap / yang kurang…", { required: true }),
      ],
    },
    {
      checklistIndex: 1,
      fields: [
        f("kontak_pertama", "20 kontak pertama yang ditawari", "textarea", "Satu baris satu kontak + tanggal ditawari", { required: true }),
      ],
    },
    {
      checklistIndex: 2,
      fields: [
        f("penerima_tester", "Penerima tester & tindak lanjut", "textarea", "Nama, tanggal antar, tanggapan, tanggal follow-up", { required: true }),
      ],
    },
    {
      checklistIndex: 3,
      fields: [
        f("sumber_order", "Sumber tiap order masuk", "textarea", "mis. 12 Des — pengajian RT 04, dari tester Bu Ani, 40 box Standar", { required: true }),
      ],
    },
  ],
  7: [
    {
      checklistIndex: 0,
      fields: [
        f("rekening_usaha", "Dompet/rekening usaha", "text", "mis. E-wallet khusus usaha, terpisah dari dapur", { required: true }),
        f("gaji_pemilik", "Gaji pemilik terjadwal", "number", "750000", { unit: "Rp/minggu" }),
      ],
    },
    {
      checklistIndex: 1,
      fields: [
        f("menu_di_kaki5", "Menu, harga & modal per box di kaki5", "textarea", "Paket yang sudah terisi + modal per box-nya", { required: true }),
      ],
    },
    {
      checklistIndex: 2,
      fields: [
        f("stok_minimum_mgmt", "Stok minimum bahan utama (review)", "textarea", "Sesuaikan dengan stok minimum Bab 4 setelah jalan", { required: true }),
      ],
    },
    {
      checklistIndex: 3,
      fields: [
        f("kpi_mingguan", "KPI minggu ini", "textarea", "Box terjual / pesanan / repeat order / margin rata-rata / komplain", { required: true }),
      ],
    },
  ],
  8: [
    {
      checklistIndex: 0,
      fields: [
        f("target_30", "Target 30 hari", "textarea", "mis. Katalog jadi, pesanan uji pertama selesai, HPP terverifikasi", { required: true }),
        f("target_60", "Target 60 hari", "textarea", "mis. 2–3 pelanggan repeat, SOP stabil", { required: true }),
        f("target_90", "Target 90 hari", "textarea", "mis. Mendekati target box/hari Bab 3", { required: true }),
      ],
    },
    {
      checklistIndex: 1,
      fields: [
        f("pencegahan_risiko", "Pencegahan risiko utamamu", "textarea", "Batal mendadak, harga bahan naik, terlambat antar — pencegahanmu…", { required: true }),
      ],
    },
    {
      checklistIndex: 2,
      fields: [
        f("batas_modal_uji", "Batas modal uji sebelum evaluasi", "number", "3000000", { unit: "Rp", required: true }),
      ],
    },
    {
      checklistIndex: 3,
      fields: [
        f("tanggal_evaluasi", "Tanggal evaluasi hari ke-90", "text", "mis. 10 Maret 2027", { required: true }),
      ],
    },
  ],
  9: [
    {
      checklistIndex: 0,
      fields: [
        f("catatan_minggu1", "Catatan minggu 1 (riset & uji resep)", "textarea", "Yang sudah beres dan yang tertunda…"),
      ],
    },
    {
      checklistIndex: 1,
      fields: [
        f("catatan_minggu2", "Catatan minggu 2 (penawaran pertama)", "textarea", "Kontak ditawari, tester terkirim, balasan…"),
      ],
    },
    {
      checklistIndex: 2,
      fields: [
        f("catatan_minggu34", "Catatan minggu 3–4 (pesanan & repeat)", "textarea", "Pesanan jalan, testimoni, repeat order…"),
      ],
    },
    {
      checklistIndex: 3,
      fields: [
        f("target_bulan_berikut", "Target bulan berikutnya", "textarea", "Berdasarkan review bulan pertama…"),
      ],
    },
  ],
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
