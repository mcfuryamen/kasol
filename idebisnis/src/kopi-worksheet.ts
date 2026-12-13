/* DRAF Worksheet (lembar isian) Kopi Gerobakan — siap builder.
   Belum terpasang; tidak ada publikasi/push/deploy dari file ini.
   Satu grup per item checklist baru [5,5,5,4,4,4,5,4] = 36 grup,
   total 68 field. Angka placeholder adalah contoh preset katalog/
   kalkulator, tidak pernah disimpan sebagai data user.
   Batasan builder (dari audit kode existing):
   - fieldKey regex ^[a-z0-9_]{1,60}$, nilai maks 2.000 karakter,
     maks 80 entri per panggilan simpan (68 total aman; simpan per
     item checklist seperti Snack).
   - Server wajib: izinkan slug "kopi-gerobak" di saveWorksheet,
     whitelist field per bab + KOPI_REQUIRED_FIELDS dari required
     di bawah (kunci "babIdx-itemIdx"), checklistCounts server
     [5,5,5,4,4,4,5,4], kunci progress Kopi berawalan "v2-",
     UI memilih worksheet per slug (bukan SNACK_WORKSHEET langsung),
     Mentor digeneralisasi per slug. Item checklist baru di akhir
     bab: kunci progress lama tidak bergeser.
   Rumus rekomendasi murni di buildKopiRecommendation bawah:
   HPP/cup, sisa & margin kotor, harga minimum margin target,
   titik impas biaya tetap saja (hari jualan user + versi
   kalkulator 30 hari), target jualan sehat termasuk penghasilan
   pemilik +10% cadangan, skenario sepi/biasa/ramai, kebutuhan
   stok per sesi dari takaran, waste %, BEP/target dengan upah
   penjaga, balik modal sesudah penghasilan pemilik vs versi
   kalkulator. Semua hasil contoh hitungan dari isian user,
   bukan janji hasil. */

import type {
WsField,
WsFieldType,
WsGroup,
} from "./snack-box-worksheet";

const f = (
  key: string,
  label: string,
  type: WsFieldType,
  placeholder: string,
  extra?: Partial<WsField>,
): WsField => ({ key, label, type, placeholder, ...extra });

/** Kunci = indeks bab (0 = Bab 1). 36 grup, 68 field. */
export const KOPI_WORKSHEET: Record<number, WsGroup[]> = {
  0: [
    {
      checklistIndex: 0,
      hint: "Amati tiap titik di hari biasa, bukan saat ada acara. Catat jam mulai ramai dan jam mulai sepi.",
      fields: [
        f("kopi_titik1", "Titik calon 1 + siapa yang lewat", "text", "mis. Gerbang sekolah — pelajar & guru", { required: true }),
        f("kopi_titik2", "Titik calon 2 + siapa yang lewat", "text", "mis. Lapangan olahraga — pengunjung sore", { required: true }),
        f("kopi_titik3", "Titik calon 3 + siapa yang lewat", "text", "mis. Area kantor — pekerja istirahat siang", { required: true }),
        f("kopi_jam_ramai", "Jam ramai & jam sepi tiap titik", "textarea", "mis. Titik 1 ramai 06.30–08.00; titik 2 ramai 16.00–18.30", { required: true }),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Pesaing di titik itu, bukan pesaing di internet. Harganya pembanding harga cup-mu di Bab 2.",
      fields: [
        f("kopi_pesaing_titik", "Penjual minuman di tiap titik", "textarea", "mis. Titik 1: es teh & kopi keliling; titik 2: warung kopi", { required: true }),
        f("kopi_harga_pesaing", "Harga cup pesaing terdekat", "number", "10000", { unit: "Rp/cup", required: true }),
      ],
    },
    {
      checklistIndex: 2,
      hint: "Tanya pengelola lahan sebelum mangkal. Retribusi beda-beda tiap daerah dan lokasi; angka ini masuk biaya tetap Bab 3.",
      fields: [
        f("kopi_izin_mangkal", "Izin mangkal: dari siapa, posisi & jamnya", "textarea", "mis. Izin pengelola lapangan, sisi timur, sore hari", { required: true }),
        f("kopi_retribusi_bulan", "Retribusi + parkir + iuran titik", "number", "300000", { unit: "Rp/bln", required: true }),
      ],
    },
    {
      checklistIndex: 3,
      fields: [
        f("kopi_titik_utama", "2 titik utama pilihanmu", "textarea", "mis. Pagi di gerbang sekolah; sore di lapangan", { required: true }),
        f("kopi_titik_cadangan", "1 titik cadangan (izinnya sudah jelas)", "text", "mis. Area beratap dekat pasar", { required: true }),
      ],
    },
    {
      checklistIndex: 4,
      hint: "Skor 1–5 per titik: arus orang + lama jam ramai + kejelasan izin + sedikitnya pesaing. Izin tidak jelas = titik gugur, berapa pun skornya.",
      fields: [
        f("kopi_skor_titik_utama", "Skor titik utama (total 4 hal, maks. 20)", "number", "16", { unit: "poin", required: true }),
        f("kopi_skor_titik_cadangan", "Skor titik cadangan (total 4 hal, maks. 20)", "number", "12", { unit: "poin", required: true }),
      ],
    },
  ],
  1: [
    {
      checklistIndex: 0,
      hint: "Satu andalan, maksimal 4 pendamping yang bahannya berbagi dengan andalan.",
      fields: [
        f("kopi_menu_andalan", "Menu andalan", "text", "mis. Es kopi susu gula aren", { required: true }),
        f("kopi_menu_pendamping", "Menu pendamping (maks. 4)", "textarea", "mis. Kopi hitam, cokelat susu, matcha", { required: true }),
        f("kopi_ukuran_cup", "Ukuran cup andalan", "text", "mis. 16 oz / tulis ml-nya", { required: true }),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Contoh panduan: harga Rp10.000. Harga benarmu dicek dengan modal per cup di Bab 3.",
      fields: [
        f("kopi_harga_andalan", "Harga cup andalan", "number", "10000", { unit: "Rp/cup", required: true }),
        f("kopi_harga_pendamping", "Harga menu pendamping", "textarea", "mis. Kopi hitam Rp…; cokelat susu Rp…", { required: true }),
      ],
    },
    {
      checklistIndex: 2,
      fields: [
        f("kopi_promo_pembuka", "Promo pembuka + batas biaya + kapan berhenti", "textarea", "mis. Hari pertama titik baru saja, batas Rp100 ribu; sesudah itu harga normal", { required: true }),
      ],
    },
    {
      checklistIndex: 3,
      fields: [
        f("kopi_level_gula", "Pilihan level gula & aturan ganti menu", "textarea", "mis. Normal / kurang manis / tanpa gula; menu baru diuji seminggu", { required: true }),
      ],
    },
    {
      checklistIndex: 4,
      fields: [
        f("kopi_posisi_harga", "Harga andalanmu dibanding pesaing Bab 1 + alasannya", "textarea", "mis. Sama Rp10.000; celahku antrean lebih cepat & ada non-kopi", { required: true }),
      ],
    },
  ],
  2: [
    {
      checklistIndex: 0,
      hint: "Contoh modal panduan Rp6 juta (kartu Rp3–8 juta). Isi belanja nyatamu, pisahkan wajib dan menyusul.",
      fields: [
        f("kopi_modal_gerobak", "Gerobak/booth + penanda menu", "number", "2500000", { unit: "Rp", required: true }),
        f("kopi_modal_alat", "Sealer, cooler box, dispenser & alat kecil", "number", "2000000", { unit: "Rp", required: true }),
        f("kopi_modal_bahan_awal", "Bahan & kemasan awal", "number", "1000000", { unit: "Rp", required: true }),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Modal per cup (HPP) = bahan + kemasan + lain-lain. Contoh 3.500+800+700=5.000; harga 10.000; sisa 5.000/cup. Titik impas biaya tetap saja contoh 7 cup/hari (24 hari; kalkulator 30 hari tampil 6). Target jualan sehat termasuk penghasilan pemilik contoh Rp3 jt + cadangan 10% = 35 cup/hari.",
      fields: [
        f("kopi_hpp_bahan", "Bahan per cup (kopi, susu, gula aren, krimer)", "number", "3500", { unit: "Rp/cup", required: true }),
        f("kopi_hpp_kemasan", "Kemasan per cup (cup, segel, sedotan, kantong)", "number", "800", { unit: "Rp/cup", required: true }),
        f("kopi_hpp_lain", "Lain-lain per cup (es, air, gas/listrik, waste kecil)", "number", "700", { unit: "Rp/cup", required: true }),
        f("kopi_biaya_tetap", "Biaya tetap per bulan (retribusi, transport, pulsa, perawatan)", "number", "800000", { unit: "Rp/bln", required: true }),
        f("kopi_target_penghasilan", "Target penghasilan pemilik per bulan", "number", "3000000", { unit: "Rp/bln", required: true }),
        f("kopi_hari_jualan", "Hari jualan per bulan", "number", "24", { unit: "hari", required: true }),
      ],
    },
    {
      checklistIndex: 2,
      fields: [
        f("kopi_dana_cadangan", "Dana cadangan bahan & es 2 minggu pertama", "number", "500000", { unit: "Rp", required: true }),
      ],
    },
    {
      checklistIndex: 3,
      hint: "Harga minimum = modal per cup / (1 − margin target). Contoh modal 5.000, target 50% → harga minimum 10.000.",
      fields: [
        f("kopi_margin_target", "Margin kotor yang kamu targetkan", "number", "50", { unit: "%", required: true }),
      ],
    },
    {
      checklistIndex: 4,
      hint: "Dari pengamatan titikmu sendiri. Hari sepi menentukan stok paling sedikit; hari ramai menentukan stok dan kemampuan racik paling banyak.",
      fields: [
        f("kopi_cup_sepi", "Skenario sepi: cup per hari (hujan/libur)", "number", "15", { unit: "cup/hari", required: true }),
        f("kopi_cup_biasa", "Skenario biasa: cup per hari", "number", "35", { unit: "cup/hari", required: true }),
        f("kopi_cup_ramai", "Skenario ramai: cup per hari (titik sudah ramai)", "number", "60", { unit: "cup/hari", required: true }),
      ],
    },
  ],
  3: [
    {
      checklistIndex: 0,
      hint: "Catat harga per kg/liter/set dan apakah supplier bisa antar. Bandingkan harga per ml/gram yang masuk cup.",
      fields: [
        f("kopi_supplier_banding", "Perbandingan 2–3 supplier kopi, susu, gula aren", "textarea", "Nama toko — harga patokan — minimal belanja — bisa antar/tidak", { required: true }),
        f("kopi_supplier_cadangan", "Supplier cadangan bahan kritis (susu, cup, es)", "textarea", "mis. Cadangan susu: …; cadangan cup/es: …", { required: true }),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Takaran tertulis ditempel di area racik dan dipakai menghitung kebutuhan stok per sesi. Ganti bahan/supplier = uji rasa ulang hari itu juga.",
      fields: [
        f("kopi_takaran_base_ml", "Takaran base kopi menu andalan", "number", "60", { unit: "ml/cup", required: true }),
        f("kopi_takaran_susu_ml", "Takaran susu menu andalan", "number", "100", { unit: "ml/cup", required: true }),
        f("kopi_takaran_aren_ml", "Takaran gula aren/pemanis menu andalan", "number", "20", { unit: "ml/cup", required: true }),
        f("kopi_takaran_es_gram", "Takaran es menu andalan", "number", "120", { unit: "gram/cup", required: true }),
      ],
    },
    {
      checklistIndex: 2,
      fields: [
        f("kopi_uji_rasa", "Hasil uji rasa ke 10 calon pembeli + siapa bertanya jadwal", "textarea", "Rasa, kemanisan, harga sepadan atau tidak; nama/rombongan yang bertanya jadwal mangkal", { required: true }),
      ],
    },
    {
      checklistIndex: 3,
      fields: [
        f("kopi_batas_simpan", "Batas simpan susu terbuka & base kopi + aturan buang", "textarea", "mis. Susu terbuka disimpan dingin, dibuang bila berbau asam; base diberi tanda jam buat", { required: true }),
      ],
    },
  ],
  4: [
    {
      checklistIndex: 0,
      fields: [
        f("kopi_urutan_setup", "Urutan setup sampai siap jualan", "textarea", "mis. Parkir di posisi izin → banner & harga → susun area racik → cek stok → cup uji", { required: true }),
        f("kopi_jam_siap", "Jam gerobak harus sudah siap (sebelum ramai)", "text", "mis. Siap 30 menit sebelum jam ramai titik pagi", { required: true }),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Stok berangkat dihitung dari target cup sesi itu. Sisa susu/es yang terbuang memakan sisa per cup.",
      fields: [
        f("kopi_target_cup_sesi", "Target cup per sesi mangkal", "number", "35", { unit: "cup/sesi", required: true }),
        f("kopi_stok_minimum", "Stok minimum berangkat: es, cup, susu, base", "textarea", "mis. Es … kg; cup …; susu … liter; base … liter", { required: true }),
      ],
    },
    {
      checklistIndex: 2,
      fields: [
        f("kopi_status_kaki5", "Status aplikasi kaki5 + cara catat per titik/sesi", "textarea", "mis. Sudah aktif, menu & harga terisi; sesi pagi dan sore dicatat terpisah", { required: true }),
      ],
    },
    {
      checklistIndex: 3,
      fields: [
        f("kopi_rekap_tutup", "Rekap tiap tutup: kas, QRIS, belanja, sisa bahan", "textarea", "Format rekap harianmu + jam mengisinya", { required: true }),
        f("kopi_waste_catat", "Cara mencatat waste (susu, es, base, cup rusak)", "text", "mis. Ditulis di rekap yang sama, diubah jadi rupiah tiap minggu", { required: true }),
      ],
    },
  ],
  5: [
    {
      checklistIndex: 0,
      fields: [
        f("kopi_jadwal_tetap", "Jadwal mangkal tetap (titik + jam + hari) + diumumkan di mana", "textarea", "mis. Senin–Jumat 06.30–09.00 titik 1; tiap hari 16.00–18.30 titik 2; papan gerobak + status WA", { required: true }),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Cup yang sudah diracik tidak bisa dijual ulang besok — pesanan besar minta DP/transfer dulu, jumlah batasnya kamu tentukan.",
      fields: [
        f("kopi_format_preorder", "Format preorder WhatsApp-mu", "textarea", "Nama / kantor-rombongan / jumlah per menu / level gula / jam ambil-antar / alamat / cara bayar", { required: true }),
        f("kopi_batas_dp", "Preorder di atas berapa cup wajib DP", "number", "20", { unit: "cup", required: true }),
      ],
    },
    {
      checklistIndex: 2,
      fields: [
        f("kopi_sumber_penjualan", "Catatan sumber penjualan: titik vs preorder + pembeli berulang", "textarea", "mis. Tanggal — titik/preorder — cup; kantor/rombongan yang pesan berulang + hari/jam biasanya", { required: true }),
      ],
    },
    {
      checklistIndex: 3,
      fields: [
        f("kopi_aturan_komplain", "Aturan komplain cup (ganti/uang kembali) + cara mencatatnya", "textarea", "mis. Cup bocor/rasa meleset diganti baru atau refund; dicatat di rekap harian", { required: true }),
      ],
    },
  ],
  6: [
    {
      checklistIndex: 0,
      hint: "Bandingkan dengan target jualan sehat versimu di Bab 3, bukan dengan target titik ramai.",
      fields: [
        f("kopi_cup_per_titik", "Cup per titik & per sesi minggu ini", "textarea", "mis. Titik pagi … cup/sesi; titik sore … cup/sesi; preorder … cup", { required: true }),
        f("kopi_jam_tersibuk", "Jam tersibuk & menu terlaris per titik", "textarea", "Dari catatan kaki5 minggu ini", { required: true }),
      ],
    },
    {
      checklistIndex: 1,
      hint: "Waste diubah jadi rupiah dan persen omzet. Pada contoh sisa Rp5.000/cup, waste Rp50 ribu = 10 cup terjual percuma.",
      fields: [
        f("kopi_waste_minggu", "Waste minggu ini (susu, es, base, cup)", "number", "50000", { unit: "Rp/minggu", required: true }),
        f("kopi_cup_terjual_minggu", "Cup terjual minggu ini (semua titik + preorder)", "number", "210", { unit: "cup/minggu", required: true }),
      ],
    },
    {
      checklistIndex: 2,
      hint: "Ubah satu hal dalam satu waktu — jam, atau titik, atau harga — lalu amati seminggu.",
      fields: [
        f("kopi_keputusan_titik", "Keputusan titik terlemah: bertahan / pindah jam / pindah titik + tanggal review", "textarea", "Keputusan + alasan dari angka cup dan waste; tanggal review berikutnya", { required: true }),
      ],
    },
    {
      checklistIndex: 3,
      hint: "Upah per sesi × sesi sebulan = tambahan biaya tetap. Hitung ulang target jualan sehat sebelum menjanjikan upah.",
      fields: [
        f("kopi_peran_penjaga", "Pembagian peran pemilik vs penjaga gerobak", "textarea", "Pemilik: titik, belanja, kas/QRIS, menu & harga. Penjaga: setup, racik standar, antrean, kaki5, rekap", { required: true }),
        f("kopi_upah_sesi", "Upah penjaga per sesi", "number", "50000", { unit: "Rp/sesi" }),
        f("kopi_sesi_sebulan", "Jumlah sesi penjaga per bulan", "number", "24", { unit: "sesi/bln" }),
      ],
    },
    {
      checklistIndex: 4,
      fields: [
        f("kopi_pelatihan_penjaga", "Pelatihan & penilaian penjaga baru + syarat bonus yang bisa dicek", "textarea", "Standar racik, SOP buka–tutup, kebersihan es-susu, antrean/preorder, rekap kas; bonus bila cup capai target + waste rendah + kas cocok", { required: true }),
      ],
    },
  ],
  7: [
    {
      checklistIndex: 0,
      hint: "Contoh tangga perencanaan, bukan janji: minggu 1 sekitar 20–25, minggu 3 mendekati target jualan sehat, 60 dikejar sesudah titik terbukti.",
      fields: [
        f("kopi_target_minggu1", "Target cup/hari minggu 1", "number", "25", { unit: "cup/hari", required: true }),
        f("kopi_target_minggu34", "Target cup/hari minggu 3–4", "number", "35", { unit: "cup/hari", required: true }),
      ],
    },
    {
      checklistIndex: 1,
      fields: [
        f("kopi_rencana_hujan", "Rencana hujan, hari mati & titik ditutup", "textarea", "Titik/jadwal cadangan berizin, stok dikurangi, preorder didorong, pengumuman WA", { required: true }),
      ],
    },
    {
      checklistIndex: 2,
      fields: [
        f("kopi_batas_rugi", "Batas rugi uji titik sebelum evaluasi ulang", "number", "1000000", { unit: "Rp", required: true }),
      ],
    },
    {
      checklistIndex: 3,
      fields: [
        f("kopi_keputusan_akhir_bulan", "Keputusan akhir bulan pertama dari catatanmu", "textarea", "Lanjut / geser jam / ganti titik terlemah / berhenti menguji + alasannya dari cup, waste, dan kas", { required: true }),
      ],
    },
  ],
};

/** Field inti per item: kunci "babIdx-itemIdx", pola Snack. */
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
