import { cloudinaryImageUrl } from "./cloudinary";
import {
  cleanPlaceholderText,
  cleanTextRecord,
  sanitizeChapters,
  sanitizeWorksheetGroups,
} from "./placeholder-text";
import snackImg from "./assets/snack";
import dimsumImg from "./assets/dimsum";
import kopiImg from "./assets/kopi";
import laundryImg from "./assets/laundry";
import kelontongImg from "./assets/kelontong";
import rosokImg from "./assets/rosok";
import ayamGeprekImg from "./assets/ayam-geprek";
import esTehJumboImg from "./assets/es-teh-jumbo";
import { SNACK_BOX_CHAPTERS } from "./snack-box-content";
import { DIMSUM_CHAPTERS } from "./dimsum-content";
import { KOPI_CHAPTERS } from "./kopi-content";
import { LAUNDRY_CHAPTERS } from "./laundry-content";
import { KELONTONG_CHAPTERS } from "./kelontong-content";
import { ROSOK_CHAPTERS } from "./rosok-content";
import { SNACK_WORKSHEET } from "./snack-box-worksheet";
import { DIMSUM_WORKSHEET } from "./dimsum-worksheet";
import { KOPI_WORKSHEET } from "./kopi-worksheet";
import { LAUNDRY_WORKSHEET } from "./laundry-worksheet";
import { KELONTONG_WORKSHEET } from "./kelontong-worksheet";
import { ROSOK_WORKSHEET } from "./rosok-worksheet";
import {
AYAM_GEPREK_CHAPTERS,
AYAM_GEPREK_DRAFT,
AYAM_GEPREK_TEMPLATES,
AYAM_GEPREK_WORKSHEET,
} from "./ayam-geprek-draft";
import {
ES_TEH_JUMBO_CHAPTERS,
ES_TEH_JUMBO_WORKSHEET,
} from "./es-teh-jumbo-draft";
import type { WsGroup } from "./snack-box-worksheet";
import {
cmsOverrideFor,
pruneChaptersForPublic,
pruneSopForPublic,
pruneWorksheetForPublic,
replaceCmsOverrides,
type CmsCalcPreset,
type CmsEstimate,
type CmsOverride,
type CmsSeo,
} from "./cms-content";
export type { CmsEstimate as BlueprintEstimate };
export type { CmsSeo as BlueprintSeo };
import type { TemplateDocument } from "./blueprint-templates";
import {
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
  slug: string;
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
  /* Label definisi angka bep kartu: dua label BEP (biaya tetap saja
     vs termasuk target penghasilan pemilik) konsisten
     katalog-materi-kalkulator; kartu yang angkanya target sehat
     tidak dilabeli BEP. */
  bepLabel: string;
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
    bepLabel: "BEP + gaji pemilik",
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
    bepLabel: "Target sehat",
    balikModal: "2–5 bulan",
    tempat: "Dari rumah",
    waktuMulai: "1–2 minggu",
    appName: "kaki5",
    appDesc: "Varian menu, harga reseller vs eceran, dan stok frozen tercatat di Kaki5.",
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
    bepLabel: "Target sehat + gaji pemilik",
    balikModal: "3–6 bulan",
    tempat: "Keliling",
    waktuMulai: "2–3 minggu",
    appName: "kaki5",
    appDesc: "Menu minuman, modal per cup, dan penjualan per titik mangkal tercatat di Kaki5.",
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
    /* Es Teh Jumbo Gerobakan ditampilkan di katalog atas
       permintaan nobi 2026-12-13 ("teh jumbo koq ga tampil?"):
       sebelumnya materi 9 bab + worksheet + 11 dokumen SOP-nya
       hanya diekspor sebagai draf (DRAFT_BLUEPRINTS) dan slug-nya
       belum dikenal website, jadi konten CMS yang tayang pun
       dilewati applyCmsContent dan kartunya tidak pernah muncul.
       Angka kartu + preset kalkulator dari usulan kartu di kepala
       es-teh-jumbo-draft.ts (estimasi bersyarat, aritmetika
       konsisten kartu-materi-kalkulator di sana). Harga paket
       hanya dari entri Katalog Control nyata tiga-status;
       tanpa entri itu kartu tidak tampil sebagai dijual dan
       tidak ada harga fallback (keamanan katalog 2026-12-14). */
    slug: "es-teh-jumbo",
    mono: "ET",
    tile: "t2",
    title: "Es Teh Jumbo Gerobakan",
    category: "Kuliner",
    tagline: "Cup jumbo 22 oz harga kaki lima, mangkal di titik ramai jam haus.",
    desc: "Usaha volume: sisa per cup kecil, jadi titik jualan yang ramai dan takaran biang yang konsisten jauh lebih menentukan daripada gerobak yang bagus. Kuncinya arus pembeli nyata di jam haus dan rasa yang sama dari cup pertama sampai terakhir.",
    img: esTehJumboImg,
    imgAlt: "Segelas cup jumbo es teh dipegang di depan gerobak minuman hijau",
    modalMin: 4000000,
    modalMax: 7000000,
    margin: "40–58%",
    bep: "±80 cup/hari",
    bepLabel: "Target sehat + gaji pemilik",
    balikModal: "2–6 bulan",
    tempat: "Keliling",
    waktuMulai: "1–2 minggu",
    appName: "kaki5",
    appDesc: "Menu minuman, modal per cup, dan penjualan per titik mangkal tercatat di kaki5.",
    pelanggan: "pelajar, pekerja, dan warga yang lewat di titik ramai jam haus",
    produkInti: "es teh manis original cup 22 oz dan 2–3 varian teh",
    kanal: "mangkal terjadwal di titik ramai dan pesanan WhatsApp rombongan kantor/sekolah/acara",
    risiko: "titik mangkal sepi, hujan berkepanjangan, dan rasa berubah-ubah antarpenjaga",
    alat: ["gerobak / booth lipat", "cup sealer", "dispenser biang & sirup", "cooler box es kristal", "timbangan & takaran"],
    bahan: ["teh, gula, air galon", "es kristal", "cup 22 oz, tutup seal, sedotan", "varian rasa (lemon, leci, dll)"],
    calc: { bahan: 1000, kemasan: 550, lain: 150, harga: 4000, targetHari: 80, tetapBulan: 900000, modal: 5500000, satuan: "cup" },
  },
  {
    /* Kartu bawaan Ayam Geprek: tampil sebagai dijual hanya
       bila entri Katalog Control nyatanya lolos tiga status,
       harga dari entri itu apa adanya — tidak ada harga
       fallback mengikuti blueprint lain. Materi,
       worksheet, dan Template SOP dari draft CMS
       ayam-geprek-rumahan di ayam-geprek-draft.ts. */
    slug: "ayam-geprek-rumahan",
    mono: "AG",
    tile: "t2",
    title: AYAM_GEPREK_DRAFT.title,
    category: AYAM_GEPREK_DRAFT.category,
    tagline: AYAM_GEPREK_DRAFT.tagline,
    desc: AYAM_GEPREK_DRAFT.desc,
    img: ayamGeprekImg,
    imgAlt: "Sepiring nasi ayam geprek sambal bawang dengan lalapan timun dan tomat",
    modalMin: AYAM_GEPREK_DRAFT.modalMin,
    modalMax: AYAM_GEPREK_DRAFT.modalMax,
    margin: AYAM_GEPREK_DRAFT.margin,
    bep: AYAM_GEPREK_DRAFT.bep,
    bepLabel: "BEP + gaji pemilik",
    balikModal: AYAM_GEPREK_DRAFT.balikModal,
    tempat: AYAM_GEPREK_DRAFT.tempat,
    waktuMulai: AYAM_GEPREK_DRAFT.waktuMulai,
    appName: AYAM_GEPREK_DRAFT.appName,
    appDesc: AYAM_GEPREK_DRAFT.appDesc,
    pelanggan: AYAM_GEPREK_DRAFT.pelanggan,
    produkInti: AYAM_GEPREK_DRAFT.produkInti,
    kanal: AYAM_GEPREK_DRAFT.kanal,
    risiko: AYAM_GEPREK_DRAFT.risiko,
    alat: AYAM_GEPREK_DRAFT.alat,
    bahan: AYAM_GEPREK_DRAFT.bahan,
    calc: AYAM_GEPREK_DRAFT.calc,
  },
  {
    slug: "laundry-kiloan",
    mono: "LK",
    tile: "t4",
    title: "Laundry Kiloan",
    category: "Jasa",
    tagline: "Layanan cuci kiloan untuk kos, kontrakan, dan keluarga sibuk di sekitar lokasi.",
    desc: "Bisnis jasa dengan pelanggan berulang. Sekali pelanggan cocok dengan hasil dan ketepatan waktu, pelanggan yang cocok biasanya kembali tiap minggu.",
    img: laundryImg,
    imgAlt: "Deretan mesin cuci dan pengering laundry",
    modalMin: 15000000,
    modalMax: 35000000,
    margin: "30–45%",
    bep: "±40 kg/hari",
    bepLabel: "BEP biaya tetap saja",
    balikModal: "8–14 bulan",
    tempat: "Perlu tempat",
    waktuMulai: "3–5 minggu",
    appName: "laundry",
    appDesc: "Order kiloan/satuan, status cucian, dan nota pelanggan dikelola aplikasi Laundry.",
    pelanggan: "penghuni kos/kontrakan dan keluarga di radius 1–2 km",
    produkInti: "cuci-setrika kiloan reguler, ekspres, dan satuan (bed cover, jas)",
    kanal: "spanduk lokasi, Google Maps, dan antar-jemput via WhatsApp",
    risiko: "pakaian tertukar/hilang dan biaya listrik-air yang membengkak",
    alat: ["mesin cuci & pengering", "setrika uap", "timbangan gantung", "rak & hanger", "tandon + filter air"],
    bahan: ["deterjen & pelembut", "plastik packing", "parfum laundry", "label/tag pakaian"],
    /* Preset contoh perdalan Laundry (2026-12-12): HPP Rp4.000/kg
       (bahan 1.000 + kemasan 200 + lain 2.800; lain = gas 700 +
       listrik/air 600 + tenaga produksi 1.500), sisa Rp3.000/kg,
       margin 43% di dalam rentang kartu 30–45%. BEP biaya tetap
       saja 39 kg/hari (angka kartu ±40, belum termasuk
       penghasilan pemilik); BEP + penghasilan pemilik contoh
       Rp3 jt = 73 kg/hari. Balik modal contoh ±10,6 bulan pada
       target 65 kg/hari terus-menerus, sebelum penghasilan
       pemilik & pajak — estimasi bersyarat, bukan janji. */
    calc: { bahan: 1000, kemasan: 200, lain: 2800, harga: 7000, targetHari: 65, tetapBulan: 3500000, modal: 25000000, satuan: "kg" },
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
    bepLabel: "Target omzet sehat",
    balikModal: "10–18 bulan",
    tempat: "Perlu tempat",
    waktuMulai: "2–4 minggu",
    appName: "retail",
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
    bepLabel: "BEP + gaji pemilik",
    balikModal: "4–8 bulan",
    tempat: "Perlu tempat",
    waktuMulai: "1–3 minggu",
    appName: "rosok",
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
   kaku 10 bab. Ketujuh blueprint kini konten lengkap sections penuh
   (perdalan lima blueprint 2026-12-12): Snack Box 10 bab, Dimsum 9,
   Kopi 8, Laundry 11, Kelontong 9, Rosok 8, Ayam Geprek 9. Checklist item lama
   urutan tetap, item baru di akhir bab; jumlah per bab sinkron
   CHECKLIST_COUNTS server. */
/* Konten tayang CMS menimpa teks bab bawaan bila strukturnya
   lolos validasi applyCmsContent di bawah; tanpa override CMS
   (belum tayang, draft, atau gagal dimuat) konten bawaan yang
   tampil apa adanya. */
export function chaptersFor(b: Blueprint): Chapter[] {
  return cmsOverrideFor(b.slug)?.chapters ?? bundledChaptersFor(b);
}

function bundledChaptersFor(b: Blueprint): Chapter[] {
  switch (b.slug as BlueprintSlug) {
    case "snack-box-rumahan":
      return SNACK_BOX_CHAPTERS;
    case "dimsum-frozen":
      return DIMSUM_CHAPTERS;
    case "kopi-gerobak":
      return KOPI_CHAPTERS;
    case "laundry-kiloan":
      return LAUNDRY_CHAPTERS;
    case "toko-kelontong":
      return KELONTONG_CHAPTERS;
    case "rosok-lapak":
      return ROSOK_CHAPTERS;
    case "ayam-geprek-rumahan":
      return AYAM_GEPREK_CHAPTERS;
    case "es-teh-jumbo":
      return ES_TEH_JUMBO_CHAPTERS;
    default:
      /* Blueprint dinamis dari katalog Control: materi hanya dari
         konten CMS tayang, tidak ada konten bawaan karangan. */
      return [];
  }
}

/* Worksheet interaktif per blueprint: satu grup per item checklist,
   kolom inti (*) menggerbang verifikasi checklist di klien dan
   server (allowlist + required server di
   server/src/worksheet-fields.ts). */
export const WORKSHEETS: Record<BlueprintSlug, Record<number, WsGroup[]>> = {
  "snack-box-rumahan": SNACK_WORKSHEET,
  "dimsum-frozen": DIMSUM_WORKSHEET,
  "kopi-gerobak": KOPI_WORKSHEET,
  "laundry-kiloan": LAUNDRY_WORKSHEET,
  "toko-kelontong": KELONTONG_WORKSHEET,
  "rosok-lapak": ROSOK_WORKSHEET,
  "ayam-geprek-rumahan": AYAM_GEPREK_WORKSHEET,
  "es-teh-jumbo": ES_TEH_JUMBO_WORKSHEET,
};

export function worksheetFor(b: Blueprint): Record<number, WsGroup[]> {
  return (
    cmsOverrideFor(b.slug)?.worksheet ??
    WORKSHEETS[b.slug as BlueprintSlug] ??
    {}
  );
}

/* Registri blueprint dinamis: entri katalog Control berstatus
   tampil yang belum ada di BLUEPRINTS bawaan disintesis jadi
   kartu/detail dari metadata katalog apa adanya (nama, deskripsi,
   kategori, tempat, gambar, bundle). Angka estimasi yang tidak
   ada di katalog tampil "—", tidak dikarang; materi/worksheet/SOP
   datang dari konten CMS tayang slug yang sama. */
let dynamicBlueprints: Blueprint[] = [];
export function registerDynamicBlueprints(list: Blueprint[]): string {
  const seen = new Set<string>();
  dynamicBlueprints = list.filter((b) => {
    if (BLUEPRINTS.some((known) => known.slug === b.slug)) return false;
    if (seen.has(b.slug)) return false;
    seen.add(b.slug);
    return true;
  });
  return dynamicBlueprints.map((b) => b.slug).join(",");
}
export function allBlueprints(): Blueprint[] {
  return [...BLUEPRINTS, ...dynamicBlueprints];
}
export function blueprintBySlug(slug: string): Blueprint | undefined {
  return allBlueprints().find((b) => b.slug === slug);
}

/* Sanitasi URL gambar blueprint: poster lama berteks (path
   poster harga besar lama, atau posters/ selain foto-bersih/)
   tidak pernah tampil lagi — dari katalog Control, dokumen CMS,
   maupun cache localStorage perangkat lama. URL yang ditolak
   dibuang saja (null), isi entri lain tetap diterapkan, dan
   blueprintImg jatuh ke foto bersih bawaan / katalog foto-bersih.
   Satu-satunya kemunculan string penolak di kode adalah di sini. */
export function cleanBlueprintImageUrl(
  url: string | null | undefined,
): string | null {
  if (!url) return null;
  let decoded = url;
  try {
    decoded = decodeURIComponent(url);
  } catch {
    /* URL rusak: periksa apa adanya */
  }
  const lower = decoded.toLowerCase();
  if (lower.includes("final-harga-besar")) return null;
  if (lower.includes("posters/") && !lower.includes("posters/foto-bersih/"))
    return null;
  return url;
}

/* Foto blueprint sumber kebenaran di Supabase: image_url entri
   katalog Control (bucket publik ide-bisnis/posters/foto-bersih/
   <slug>.webp), disusul image_url dokumen CMS tayang. Gambar
   lokal bawaan (b.img, foto bersih final) hanya sandaran bila
   Supabase belum mengisi foto — foto baru cukup diupload +
   image_url diisi di Control/CMS, tampil tanpa deploy. */
let catalogImages: Record<string, string> = {};
export function registerCatalogImages(
  list: { slug: string; imageUrl: string | null }[],
): string {
  const next: Record<string, string> = {};
  for (const entry of list) {
    const clean = cleanBlueprintImageUrl(entry.imageUrl);
    if (clean) next[entry.slug] = clean;
  }
  catalogImages = next;
  return Object.entries(next)
    .map(([slug, url]) => `${slug}=${url}`)
    .join(",");
}
/* Lebar mengikuti permukaan: kartu 800, detail 1600, thumbnail
   400. Transformasi Cloudinary diterapkan di sini supaya semua
   permukaan konsisten; tanpa cloud name URL Supabase apa adanya. */
export function blueprintImg(b: Blueprint, width = 800): string {
  const raw =
    catalogImages[b.slug] ?? cmsOverrideFor(b.slug)?.imageUrl ?? b.img;
  return cloudinaryImageUrl(raw, width) ?? raw;
}

/* Deskripsi narasi kartu katalog sumber kebenaran di Supabase:
   description entri katalog Control (diisi dari materi blueprint,
   ±1000 karakter, dipotong line-clamp di kartu), disusul
   description dokumen CMS tayang, disusul ringkasan Bab 1 materi
   CMS itu sendiri. Deskripsi yang cuma mengulang judul blueprint
   (keadaan lama entri dinamis yang description-nya kosong)
   ditolak supaya kartu tidak tampil judul dua kali + ruang
   kosong. Blueprint bawaan menggabungkan tagline + desc-nya
   bila sumber Supabase belum lebih panjang. */
let catalogDescriptions: Record<string, string> = {};
export function registerCatalogDescriptions(
  list: { slug: string; description: string | null }[],
): string {
  const next: Record<string, string> = {};
  for (const entry of list) {
    const text = entry.description ? cleanPlaceholderText(entry.description) : "";
    if (text) next[entry.slug] = text;
  }
  catalogDescriptions = next;
  return Object.entries(next)
    .map(([slug, text]) => `${slug}:${text.length}`)
    .join(",");
}
export function descriptionFor(b: Blueprint): string {
  const titleKey = b.title.trim().toLowerCase();
  const usable = (text: string | undefined): string =>
    text && text.trim().toLowerCase() !== titleKey ? text.trim() : "";
  const candidates = [
    usable(catalogDescriptions[b.slug]),
    usable(cmsOverrideFor(b.slug)?.description),
    usable(cmsOverrideFor(b.slug)?.chapters?.[0]?.summary),
    usable(
      b.tagline && b.desc && b.tagline.trim() !== b.desc.trim()
        ? `${b.tagline.trim()} ${b.desc.trim()}`
        : b.desc || b.tagline,
    ),
  ].filter(Boolean);
  /* Narasi terpanjang yang nyata menang: deskripsi katalog pendek
     lama tidak mengalahkan narasi CMS/materi yang lebih penuh. */
  return cleanPlaceholderText(
    candidates.sort((a, z) => z.length - a.length)[0] ?? "",
  );
}

/* Estimasi usaha sumber kebenaran di Supabase: estimate katalog
   Control menang, disusul estimate terbitan CMS, terakhir angka
   bawaan blueprint (sandaran luring). Diisi dari Control tanpa
   deploy; blueprint dinamis tidak lagi tampil "—". */
let catalogEstimates: Record<string, CmsEstimate> = {};
export function registerCatalogEstimates(
  list: { slug: string; estimate: CmsEstimate | null }[],
): string {
  const next: Record<string, CmsEstimate> = {};
  for (const entry of list) {
    if (entry.estimate) next[entry.slug] = cleanTextRecord(entry.estimate);
  }
  catalogEstimates = next;
  return JSON.stringify(next);
}
export interface EffectiveEstimate {
  modal: string;
  modalMin: number;
  modalMax: number;
  margin: string;
  bep: string;
  bepLabel: string;
  balikModal: string;
  waktuMulai: string;
}
export function estimateFor(b: Blueprint): EffectiveEstimate {
  const src = catalogEstimates[b.slug] ?? cmsOverrideFor(b.slug)?.estimate;
  return {
    modal: src?.modal ?? "",
    modalMin: src?.modalMin ?? b.modalMin,
    modalMax: src?.modalMax ?? b.modalMax,
    margin: src?.margin ?? b.margin,
    bep: src?.bep ?? b.bep,
    bepLabel: src?.bepLabel ?? b.bepLabel,
    balikModal: src?.balikModal ?? b.balikModal,
    waktuMulai: src?.waktuMulai ?? b.waktuMulai,
  };
}

/* Satu entri konten CMS dari aksi getCmsContent (server sudah
   menyaring status tayang + slug dikenal + bentuk isi; entri
   draft hanya sampai di deployment preview yang menyetel mode
   preview draft). */
export interface CmsContentEntry {
  slug: string;
  status: string;
  updatedAt: string | null;
  description?: string | null;
  imageUrl?: string | null;
  estimate?: CmsEstimate | null;
  seo?: CmsSeo | null;
  calc?: CmsCalcPreset | null;
  chapters: Chapter[] | null;
  worksheet: WsGroup[][] | null;
  sop: TemplateDocument[] | null;
}

/* Terapkan hasil fetch CMS sebagai override konten, termasuk
   perubahan struktur (bab/checklist/kolom/dokumen baru) supaya
   pembaruan CMS tampil tanpa deploy. Syaratnya konsistensi
   internal entri itu sendiri: worksheet sejajar jumlah bab,
   grup menunjuk item checklist yang ada, kunci kolom unik, dan
   rujukan dokumen bab dikenal set SOP efektif. Bab dan worksheet
   diterapkan sepasang — bab baru tanpa worksheet pasangannya
   tidak diterapkan, supaya gerbang checklist/worksheet tidak
   pernah menunjuk struktur yang tidak tampil. Gerbang server
   menurunkan struktur efektif dari entri CMS yang sama
   (structureFor di server/src/actions.ts), jadi yang tampil dan
   yang ditegakkan selalu sinkron; kunci progress berbasis indeks
   membuat penambahan di akhir tidak menggeser tanda selesai lama.
   Mengembalikan tanda tangan isi terapan supaya pemanggil tahu
   perlu render ulang atau tidak. */
export function applyCmsContent(entries: CmsContentEntry[]): string {
  const next: Record<string, CmsOverride> = {};
  for (const entry of entries) {
    /* Publik hanya yang tayang: entri draft (mis. dari cache
       perangkat lama) tidak pernah diterapkan di beta. */
    if (entry.status !== "tayang" && entry.status !== "tampil") continue;
    const blueprint =
      BLUEPRINTS.find((b) => b.slug === entry.slug) ??
      dynamicBlueprints.find((b) => b.slug === entry.slug);
    /* Slug dinamis tanpa kartu katalog pun diterima override-nya:
       kartu muncul dari katalog, materi dari CMS tayang ini. */
    const bundledChapters = blueprint ? bundledChaptersFor(blueprint) : [];
    const override: CmsOverride = { updatedAt: entry.updatedAt };
    const cmsDescription = cleanPlaceholderText(
      entry.description?.trim() ||
        entry.chapters?.[0]?.summary?.trim() ||
        "",
    );
    if (cmsDescription) override.description = cmsDescription;
    const cleanImage = cleanBlueprintImageUrl(entry.imageUrl);
    if (cleanImage) override.imageUrl = cleanImage;
    if (entry.estimate) override.estimate = cleanTextRecord(entry.estimate);
    if (entry.seo)
      override.seo = {
        ...cleanTextRecord(entry.seo),
        keywords: entry.seo.keywords.map(cleanPlaceholderText),
        faq: entry.seo.faq.map((item) => ({
          question: cleanPlaceholderText(item.question),
          answer: cleanPlaceholderText(item.answer),
        })),
        imageUrl: cleanBlueprintImageUrl(entry.seo.imageUrl),
      };
    if (entry.calc) override.calc = entry.calc;
    const sopValid =
      entry.sop !== null &&
      entry.sop.length > 0 &&
      new Set(entry.sop.map((doc) => doc.id)).size === entry.sop.length;
    /* Jalur publik tidak pernah menyimpan SOP lengkap: hanya
       1 dokumen contoh + metadata, apa pun yang dikirim server
       publik (salinan lama sebelum migrasi lockdown pun
       terpangkas di sini). Set lengkap hanya registri berbayar. */
    if (sopValid && entry.sop)
      override.sopDocuments = pruneSopForPublic(
        entry.sop.map((doc) => ({
          ...doc,
          category: cleanPlaceholderText(doc.category),
        })),
      );
    void blueprint;
    /* Rujukan dokumen yang belum dikenal dilewati chapterTemplate-
       Documents dengan aman, jadi tidak menggagalkan babnya. */
    /* Bentuk publik terpangkas sah: Bab 3+ checklist kosong
       dengan checklistCount terisi; Bab 1-2 preview wajib
       checklist nyata. Bentuk lama lengkap juga diterima lalu
       dipangkas di bawah sebelum disimpan. */
    const chaptersValid =
      entry.chapters !== null &&
      entry.chapters.length > 0 &&
      entry.chapters.every(
        (chapter, index) =>
          index < 2
            ? chapter.checklist.length > 0
            : chapter.checklist.length > 0 ||
              (chapter.checklistCount ?? 0) > 0,
      );
    const effectiveChapters =
      chaptersValid && entry.chapters ? entry.chapters : bundledChapters;
    const seenKeys = new Set<string>();
    const worksheetValid =
      entry.worksheet !== null &&
      entry.worksheet.length === effectiveChapters.length &&
      entry.worksheet.every((groups, chapterIdx) => {
        const effectiveChapter = effectiveChapters[chapterIdx];
        const checklistCount =
          effectiveChapter?.checklist.length ||
          effectiveChapter?.checklistCount ||
          0;
        const seenGroups = new Set<number>();
        return groups.every((group) => {
          if (
            group.checklistIndex < 0 ||
            group.checklistIndex >= checklistCount ||
            seenGroups.has(group.checklistIndex)
          ) {
            return false;
          }
          seenGroups.add(group.checklistIndex);
          return group.fields.every((field) => {
            if (seenKeys.has(field.key)) return false;
            seenKeys.add(field.key);
            return true;
          });
        });
      });
    if (chaptersValid && entry.chapters && worksheetValid) {
      override.chapters = pruneChaptersForPublic(
        sanitizeChapters(entry.chapters),
      );
    }
    if (worksheetValid && entry.worksheet) {
      const worksheet: Record<number, WsGroup[]> = {};
      entry.worksheet.forEach((groups, chapterIdx) => {
        worksheet[chapterIdx] = sanitizeWorksheetGroups(groups);
      });
      override.worksheet = pruneWorksheetForPublic(worksheet);
    }
    if (
      override.description ||
      override.imageUrl ||
      override.estimate ||
      override.seo ||
      override.calc ||
      override.chapters ||
      override.worksheet ||
      override.sopDocuments
    ) {
      next[entry.slug] = override;
    }
  }
  replaceCmsOverrides(next);
  /* Tanda tangan dari seluruh isi terapan (hash sederhana) supaya
     perubahan teks apa pun di CMS memicu render ulang, bukan hanya
     perubahan updatedAt. */
  const serialized = JSON.stringify(next);
  let hash = 0;
  for (let i = 0; i < serialized.length; i += 1) {
    hash = (Math.imul(hash, 31) + serialized.charCodeAt(i)) | 0;
  }
  return `${serialized.length}:${hash}`;
}

/* SEO detail efektif dari meta.seo CMS tayang; null bila belum
   diisi, halaman detail mengisi fallback dari data blueprint. */
export function seoFor(b: Blueprint): CmsSeo | null {
  return cmsOverrideFor(b.slug)?.seo ?? null;
}

/* Preset kalkulator efektif: angka HPP Supabase CMS menang atas
   preset bawaan; blueprint dinamis tanpa preset CMS tetap angka
   nol apa adanya (tidak dikarang dari blueprint lain). */
export function calcFor(b: Blueprint): CalcPreset {
  return cmsOverrideFor(b.slug)?.calc ?? b.calc;
}

/* Draf Ayam Geprek untuk rujukan internal; kartu publiknya
   hanya tampil dari entri katalog Control tiga-status. */
export const DRAFT_BLUEPRINTS = [
  {
    ...AYAM_GEPREK_DRAFT,
    chapters: AYAM_GEPREK_CHAPTERS,
    worksheet: AYAM_GEPREK_WORKSHEET,
    templates: AYAM_GEPREK_TEMPLATES,
  },
  /* Blueprint batch 2 yang masih DRAF BELUM PUBLIK (Seblak
     Prasmanan, Jasa Cuci Sepatu/Helm/Tas): berkas drafnya ada di
     src/ tetapi SENGAJA tidak diimpor di sini — isi draft tidak
     masuk bundle publik beta, publik hanya menerima yang tayang
     (sama seperti CMS draft yang disaring api.getCmsContent).
     Impor + entri BLUEPRINTS baru ditambah sesudah nobi menyetujui
     publikasi + harganya. Es Teh Jumbo sudah naik ke BLUEPRINTS
     2026-12-13 atas permintaan nobi. */
];

/* Worksheet Ayam Geprek & Es Teh Jumbo diekspor ulang per
   slug-nya. */
export const WORKSHEET_DRAFTS: Record<string, Record<number, WsGroup[]>> = {
  "ayam-geprek-rumahan": AYAM_GEPREK_WORKSHEET,
  "es-teh-jumbo": ES_TEH_JUMBO_WORKSHEET,
};

export function chapterCountFor(b: Blueprint): number {
  return chaptersFor(b).length;
}

/* Jumlah item checklist satu bab pada permukaan apa pun: bab
   terkunci checklist-nya kosong di klien, jumlahnya metadata
   checklistCount; bab terbuka memakai checklist nyata. */
export function checklistCountFor(chapter: Chapter): number {
  /* Metadata jumlah checklist bab terkunci dan checklist nyata
     bab terbuka bisa berbeda sesaat (isi berbayar baru dimuat);
     pakai yang terbesar supaya progress tidak dianggap penuh
     sebelum semua itemnya benar-benar terverifikasi. */
  return Math.max(chapter.checklist.length, chapter.checklistCount || 0);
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
    id: "blueprint_template" as const,
    name: "Blueprint + Template SOP",
    desc: "Semua isi Blueprint Saja, ditambah template SOP, dokumen operasional & SDM khusus jenis usaha ini di web — termasuk fitur edit dokumennya. Tanpa lisensi aplikasi.",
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
  const estimate = estimateFor(b);
  if (estimate.modal) return estimate.modal;
  if (!estimate.modalMin && !estimate.modalMax) return "—";
  b = { ...b, modalMin: estimate.modalMin, modalMax: estimate.modalMax };
  const jt = (n: number) =>
    n >= 1000000
      ? `${(n / 1000000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} jt`
      : `${Math.round(n / 1000)} rb`;
  return `Rp${jt(b.modalMin)}–${jt(b.modalMax)}`;
}
