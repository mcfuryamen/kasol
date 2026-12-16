import snackImg from "./assets/snack";
import dimsumImg from "./assets/dimsum";
import kopiImg from "./assets/kopi";
import laundryImg from "./assets/laundry";
import kelontongImg from "./assets/kelontong";
import rosokImg from "./assets/rosok";
import { SNACK_BOX_CHAPTERS } from "./snack-box-content";
import { cmsOverrideFor, cmsSlugLoaded } from "./cms-live";
import { SNACK_WORKSHEET, type WsGroup } from "./snack-box-worksheet";
import {
  CHAPTER_OUTLINES,
  CHAPTER_RATIONALE,
  type BlueprintSlug,
  type Chapter,
} from "./blueprint-chapters";

export type { BlueprintSlug, Chapter };

export interface CalcPreset {
  bahan: number;
  kemasan: number;
  lain: number;
  harga: number;
  targetHari: number;
  tetapBulan: number;
  modal: number;
  satuan: string;
}

export interface Blueprint {
  slug: BlueprintSlug;
  title: string;
  category: string;
  tagline: string;
  desc: string;
  img: string;
  imgAlt: string;
  modalMin: number;
  modalMax: number;
  margin: string;
  bep: string;
  balikModal: string;
  tempat: "Dari rumah" | "Perlu tempat" | "Keliling";
  waktuMulai: string;
  appName: string;
  appDesc: string;
  featured?: boolean;
  mono: string;
  tile: string;
  pelanggan: string;
  produkInti: string;
  kanal: string;
  risiko: string;
  alat: string[];
  bahan: string[];
  calc: CalcPreset;
}

export const BLUEPRINTS: Blueprint[] = [
  {
    slug: "snack-box-rumahan",
    mono: "SB",
    tile: "t1",
    title: "Snack Box Rumahan",
    category: "Kuliner",
    tagline: "Kue kotak untuk rapat, pengajian, dan acara kantor — diproduksi dari dapur rumah.",
    desc: "Pesanan datang per paket, bukan per biji. Kamu produksi sesuai jumlah pesanan yang sudah pasti, jadi risiko sisa jauh lebih kecil daripada jualan kue satuan.",
    img: snackImg,
    imgAlt: "Kotak-kotak snack berisi kue tradisional Indonesia",
    modalMin: 1500000,
    modalMax: 4000000,
    margin: "35–50%",
    bep: "±25 box/hari",
    balikModal: "2–4 bulan",
    tempat: "Dari rumah",
    waktuMulai: "1–2 minggu",
    appName: "kaki5",
    appDesc: "Menu paket, harga jual & modal per box, dan catatan pesanan kamu catat sendiri di kaki5.",
    featured: true,
    pelanggan: "kantor, sekolah, masjid, dan panitia acara di sekitar rumah",
    produkInti: "paket snack box 3–5 item dengan 3 tingkat harga",
    kanal: "WhatsApp, titip katalog ke kantor/sekolah, dan repeat order acara rutin",
    risiko: "pesanan batal mendadak dan harga bahan kue yang naik-turun",
    alat: ["oven / kukusan besar", "mixer", "timbangan digital", "sealer plastik", "box & cup kertas"],
    bahan: ["tepung, gula, telur", "isian pastel & risoles", "agar-agar / puding cup", "air mineral cup"],
    calc: { bahan: 6500, kemasan: 1500, lain: 1000, harga: 15000, targetHari: 40, tetapBulan: 600000, modal: 3000000, satuan: "box" },
  },
  {
    slug: "dimsum-frozen",
    mono: "DF",
    tile: "t3",
    title: "Dimsum Frozen",
    category: "Kuliner",
    tagline: "Produksi sekali, jual dua jalur: kukus siap makan dan frozen untuk reseller.",
    desc: "Satu adonan jadi dua produk. Jalur frozen membuat stok tahan lama dan membuka penjualan ke reseller, jalur kukus menangkap pembeli yang mau langsung makan.",
    img: dimsumImg,
    imgAlt: "Dimsum dalam kukusan bambu yang mengepul",
    modalMin: 2000000,
    modalMax: 5000000,
    margin: "40–55%",
    bep: "±30 porsi/hari",
    balikModal: "2–5 bulan",
    tempat: "Dari rumah",
    waktuMulai: "1–2 minggu",
    appName: "kaki5",
    appDesc: "Varian menu, harga reseller vs eceran, dan stok frozen tercatat di kaki5.",
    featured: true,
    pelanggan: "penikmat dimsum rumahan, reseller frozen food, dan kantin",
    produkInti: "siomay ayam-udang, hakau, dan lumpia kulit tahu dalam kemasan isi 10–20",
    kanal: "WhatsApp, marketplace frozen food, dan titip di toko frozen sekitar",
    risiko: "kualitas ayam/udang tidak konsisten dan freezer mati saat stok penuh",
    alat: ["chopper daging", "kukusan bertingkat", "freezer box", "vacuum sealer", "timbangan"],
    bahan: ["dada ayam & udang", "kulit dimsum", "tepung tapioka", "saus sambal & chili oil"],
    calc: { bahan: 9000, kemasan: 2000, lain: 1500, harga: 22000, targetHari: 35, tetapBulan: 700000, modal: 4000000, satuan: "porsi" },
  },
  {
    slug: "kopi-gerobak",
    mono: "KG",
    tile: "t2",
    title: "Kopi Gerobakan",
    category: "Kuliner",
    tagline: "Es kopi susu harga kaki lima, mangkal di titik ramai pagi dan sore.",
    desc: "Gerobak kecil, menu ramping, harga bersahabat. Kuncinya bukan menu banyak, tapi titik mangkal dan jam yang tepat: gerbang sekolah, kantor, dan area olahraga.",
    img: kopiImg,
    imgAlt: "Segelas es kopi susu dalam cup plastik",
    modalMin: 3000000,
    modalMax: 8000000,
    margin: "50–65%",
    bep: "±35 cup/hari",
    balikModal: "3–6 bulan",
    tempat: "Keliling",
    waktuMulai: "2–3 minggu",
    appName: "kaki5",
    appDesc: "Menu minuman, modal per cup, dan penjualan per titik mangkal tercatat di kaki5.",
    featured: true,
    pelanggan: "pelajar, pekerja kantoran, dan pengunjung area olahraga",
    produkInti: "es kopi susu, kopi hitam, dan 2–3 varian non-kopi",
    kanal: "mangkal terjadwal di 2–3 titik dan pesanan WhatsApp untuk kantor",
    risiko: "titik mangkal sepi dan cuaca hujan berkepanjangan",
    alat: ["gerobak / booth lipat", "dispenser & cooler box", "cup sealer", "timbangan & takaran", "termos es"],
    bahan: ["kopi bubuk / espresso base", "susu UHT & krimer", "gula aren cair", "cup, sedotan, es batu"],
    calc: { bahan: 3500, kemasan: 800, lain: 700, harga: 10000, targetHari: 60, tetapBulan: 800000, modal: 6000000, satuan: "cup" },
  },
  {
    slug: "laundry-kiloan",
    mono: "LK",
    tile: "t4",
    title: "Laundry Kiloan",
    category: "Jasa",
    tagline: "Layanan cuci kiloan untuk kos, kontrakan, dan keluarga sibuk di sekitar lokasi.",
    desc: "Bisnis jasa dengan pelanggan berulang. Sekali pelanggan cocok dengan hasil dan ketepatan waktu, mereka kembali tiap minggu tanpa perlu diiklankan lagi.",
    img: laundryImg,
    imgAlt: "Deretan mesin cuci dan pengering laundry",
    modalMin: 15000000,
    modalMax: 35000000,
    margin: "30–45%",
    bep: "±40 kg/hari",
    balikModal: "8–14 bulan",
    tempat: "Perlu tempat",
    waktuMulai: "3–5 minggu",
    appName: "Laundry",
    appDesc: "Order kiloan/satuan, status cucian, dan nota pelanggan dikelola aplikasi Laundry.",
    pelanggan: "penghuni kos/kontrakan dan keluarga di radius 1–2 km",
    produkInti: "cuci-setrika kiloan reguler, ekspres, dan satuan (bed cover, jas)",
    kanal: "spanduk lokasi, Google Maps, dan antar-jemput via WhatsApp",
    risiko: "pakaian tertukar/hilang dan biaya listrik-air yang membengkak",
    alat: ["mesin cuci & pengering", "setrika uap", "timbangan gantung", "rak & hanger", "tandon + filter air"],
    bahan: ["deterjen & pelembut", "plastik packing", "parfum laundry", "label/tag pakaian"],
    calc: { bahan: 1800, kemasan: 400, lain: 800, harga: 7000, targetHari: 50, tetapBulan: 3500000, modal: 25000000, satuan: "kg" },
  },
  {
    slug: "toko-kelontong",
    mono: "TK",
    tile: "t5",
    title: "Toko Kelontong Modern",
    category: "Toko",
    tagline: "Warung sembako rapi dengan stok tercatat — bukan sekadar warung biasa.",
    desc: "Kebutuhan harian tidak pernah sepi. Yang membedakan toko yang untung dan yang bocor adalah pencatatan stok dan tahu barang mana yang benar-benar berputar.",
    img: kelontongImg,
    imgAlt: "Rak toko kelontong penuh barang sembako",
    modalMin: 10000000,
    modalMax: 30000000,
    margin: "10–25%",
    bep: "±Rp800rb omzet/hari",
    balikModal: "10–18 bulan",
    tempat: "Perlu tempat",
    waktuMulai: "2–4 minggu",
    appName: "Retail",
    appDesc: "Stok, harga, dan kasir toko dikelola aplikasi Retail; barang laris terbaca dari laporan.",
    pelanggan: "warga sekitar toko yang belanja kebutuhan harian",
    produkInti: "sembako, kebutuhan dapur, dan barang harian yang cepat berputar",
    kanal: "lokasi di jalur warga, layanan antar sekitar, dan titipan tetangga",
    risiko: "stok mati menumpuk dan piutang tetangga yang tidak tercatat",
    alat: ["rak gondola / etalase", "kulkas minuman", "timbangan", "printer struk (opsional)"],
    bahan: ["beras, minyak, gula, telur", "mie instan & kopi sachet", "sabun & kebutuhan mandi", "gas & galon (jika ada)"],
    calc: { bahan: 17000, kemasan: 200, lain: 300, harga: 20000, targetHari: 60, tetapBulan: 2000000, modal: 20000000, satuan: "transaksi" },
  },
  {
    slug: "rosok-lapak",
    mono: "RS",
    tile: "t6",
    title: "Agen Rosok & Bank Sampah",
    category: "Jasa",
    tagline: "Beli barang bekas bernilai dari warga, pilah, lalu jual ke pengepul besar.",
    desc: "Modal berputar di timbangan: beli per kilo, pilah per jenis, jual dengan selisih. Yang menentukan untung adalah ketepatan memilah dan tahu harga pengepul terbaru.",
    img: rosokImg,
    imgAlt: "Tumpukan besi dan material bekas di lapak rosok",
    modalMin: 5000000,
    modalMax: 15000000,
    margin: "20–40%",
    bep: "±150 kg/hari",
    balikModal: "4–8 bulan",
    tempat: "Perlu tempat",
    waktuMulai: "1–3 minggu",
    appName: "Rosok",
    appDesc: "Harga beli per jenis, timbangan masuk-keluar, dan stok lapak tercatat di aplikasi Rosok.",
    pelanggan: "warga, pemulung, dan bengkel yang menjual barang bekas",
    produkInti: "besi, kardus, plastik, botol, dan logam campuran hasil pilahan",
    kanal: "lapak di pinggir jalan ramai dan jemput bola ke bengkel/warung",
    risiko: "harga pengepul turun saat stok menumpuk dan barang curian ikut terbeli",
    alat: ["timbangan duduk / gantung", "gerobak / pikap sewaan", "karung & bak pilah", "magnet & alat potong"],
    bahan: ["modal tunai harian untuk beli", "karung & tali rafia", "bensin jemput barang"],
    calc: { bahan: 3200, kemasan: 100, lain: 500, harga: 5000, targetHari: 200, tetapBulan: 1500000, modal: 10000000, satuan: "kg" },
  },
];

/* Jumlah bab dinamis per blueprint (keputusan pemilik 2026-12-11):
   struktur bab mengikuti jenis dan konteks bisnisnya, bukan template
   kaku 10 bab. Snack Box Rumahan 10 bab konten lengkap + worksheet;
   blueprint lain outline khususnya di blueprint-chapters.ts
   (Dimsum 9, Kopi Gerobak 8, Laundry 11, Kelontong 9, Rosok 8). */
/* Bab dari CMS Supabase (api.getCmsContent) adalah sumber
   kebenaran untuk semua blueprint. Konten bundel 6 blueprint
   lama hanya sandaran bila CMS belum/gagal dimuat; sesudah CMS
   berhasil dimuat, slug tanpa konten tayang tampil kosong
   jujur, bukan materi bundel lama. */
export function chaptersFor(b: Blueprint): Chapter[] {
  const cms = cmsOverrideFor(b.slug)?.chapters;
  if (cms && cms.length > 0) return cms;
  if (cmsSlugLoaded(b.slug)) return [];
  if (b.slug === "snack-box-rumahan") return SNACK_BOX_CHAPTERS;
  return CHAPTER_OUTLINES[b.slug as Exclude<BlueprintSlug, "snack-box-rumahan">] ?? [];
}

/* Worksheet interaktif per blueprint dari CMS; bundel Snack Box
   hanya sandaran sebelum CMS termuat. */
export function worksheetFor(slug: string): Record<number, WsGroup[]> {
  const cms = cmsOverrideFor(slug)?.worksheet;
  if (cms) return cms;
  if (cmsSlugLoaded(slug)) return {};
  return slug === "snack-box-rumahan" ? SNACK_WORKSHEET : {};
}

export function chapterCountFor(b: Blueprint): number {
  return chaptersFor(b).length;
}

export function chapterRationaleFor(b: Blueprint): string {
  return (
    CHAPTER_RATIONALE[b.slug as BlueprintSlug] ??
    "Bab materi, checklist, worksheet, dan dokumen SOP blueprint ini mengikuti konteks usahanya dan dirujuk silang, jadi blueprint ini sistem panduan menjalankan usaha, bukan sekadar bacaan."
  );
}

export const PACKAGES = [
  {
    id: "blueprint" as const,
    name: "Blueprint Saja",
    desc: "Akses belajar semua bab blueprint pilihanmu di web beserta checklist-nya.",
  },
  {
    id: "blueprint_app" as const,
    name: "Blueprint + Aplikasi",
    desc: "Semua isi Blueprint Saja, ditambah aplikasi Kasol pendukung yang sesuai jenis usahanya.",
  },
  {
    id: "blueprint_app_template" as const,
    /* Konsep template disetujui pemilik 2026-12-11: template SOP &
       dokumen operasional di luar aplikasi bundle, disesuaikan dengan
       konteks tiap blueprint (client/src/blueprint-templates.ts) —
       bukan satu template umum dan bukan pengisian data produk/menu
       otomatis di aplikasi; data di aplikasi tetap diisi sendiri
       pembeli. Dokumen dibuka di web sesudah pesanan paket ini
       terverifikasi di Control. */
    name: "Blueprint + Aplikasi + Template SOP",
    desc: "Semua isi Blueprint + Aplikasi, ditambah template SOP, dokumen operasional & SDM khusus jenis usaha ini di web — termasuk fitur edit dokumennya: tambah/hapus poin, simpan versi sendiri, unduh PDF versi edit.",
  },
];

/* Ketiga paket ditawarkan untuk dibeli di website; harga/status
   tiap paket tetap dari Katalog Control, paket yang harganya belum
   diisi admin tampil belum bisa dibeli. */
export const SELLABLE_PACKAGES = PACKAGES;

export function rupiah(n: number): string {
  return "Rp" + Math.round(n).toLocaleString("id-ID");
}

export function modalLabel(b: Blueprint): string {
  const jt = (n: number) =>
    n >= 1000000
      ? `${(n / 1000000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} jt`
      : `${Math.round(n / 1000)} rb`;
  return `Rp${jt(b.modalMin)}–${jt(b.modalMax)}`;
}
