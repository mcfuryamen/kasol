/* Template SOP & dokumen operasional paket +Template.
   Keamanan isi berbayar (2026-12-14): bundle publik hanya memuat
   metadata semua dokumen + 1 dokumen contoh lengkap per
   blueprint (file *-sop.ts / draft preview). Set lengkap hanya
   dari server (Edge Function ide-bisnis-learning
   get_paid_content) untuk pemilik paket
   blueprint_app_template terverifikasi; blueprint gratis dan
   pemilik paket lain hanya menerima contoh yang sama seperti
   publik. Placeholder {{nama_usaha}}, {{wa}}, {{alamat}},
   {{jam_operasional}} diisi panel personalisasi. */

import type { BlueprintSlug } from "./blueprint-chapters";
import { SNACK_BOX_SOP_DOCUMENTS } from "./snack-box-sop";
import { DIMSUM_SOP_DOCUMENTS } from "./dimsum-sop";
import { KOPI_SOP_DOCUMENTS } from "./kopi-sop";
import { LAUNDRY_TEMPLATE_DOCUMENTS } from "./laundry-sop";
import { KELONTONG_SOP_DOCUMENTS } from "./kelontong-sop";
import { ROSOK_SOP_DOCUMENTS } from "./rosok-sop";
import { AYAM_GEPREK_TEMPLATES } from "./ayam-geprek-draft";
import { ES_TEH_JUMBO_SOP_DOCUMENTS } from "./es-teh-jumbo-draft";
import { cmsOverrideFor } from "./cms-content";

export interface TemplateSection {
  heading: string;
  items: string[];
}

export interface TemplateDocument {
  id: string;
  category: string;
  title: string;
  purpose: string;
  useWhen: string;
  /* Sections hanya terisi dokumen contoh / set lengkap dari
     server; dokumen terkunci sections-nya kosong. */
  sections: TemplateSection[];
}

export interface BlueprintTemplateSet {
  headline: string;
  intro: string;
  coreIntro: string;
  sdmIntro: string;
  documents: TemplateDocument[];
}

/* Set preview publik blueprint bawaan (metadata + contoh). */
export const BLUEPRINT_TEMPLATES: Record<BlueprintSlug, BlueprintTemplateSet> = {
  "snack-box-rumahan": { ...{"headline": "Dokumen dapur pesanan, dari DP sampai box tiba", "intro": "Set dokumen Snack Box mengikuti alur pesanan acara: terima order dan DP, belanja bahan per pesanan, produksi per batch, pengemasan, pengantaran, sampai menangani komplain. Ini dokumen operasional di luar kaki5 — menu dan pesanan di aplikasi tetap kamu isi sendiri. Set ini dilengkapi dokumen SDM dapur pesanan: uraian tugas pemilik–helper produksi–helper packing/antar, jadwal berbasis pesanan dan upah helper, serta pelatihan–penilaian–serah terima helper.", "coreIntro": "Set dokumen Snack Box mengikuti alur pesanan acara: terima order dan DP, belanja bahan per pesanan, produksi per batch, pengemasan, pengantaran, sampai menangani komplain. Ini dokumen operasional di luar kaki5 — menu dan pesanan di aplikasi tetap kamu isi sendiri.", "sdmIntro": "Set ini dilengkapi dokumen SDM dapur pesanan: uraian tugas pemilik–helper produksi–helper packing/antar, jadwal berbasis pesanan dan upah helper, serta pelatihan–penilaian–serah terima helper."}, documents: SNACK_BOX_SOP_DOCUMENTS },
  "dimsum-frozen": { ...{"headline": "Dokumen batch, freezer, dan dua jalur penjualan", "intro": "Set dokumen Dimsum Frozen mengikuti produksi per batch dan rantai dinginnya: standar adonan, kukus-bekukan, label batch, stok freezer FIFO, pengantaran tanpa mencairkan isi, sampai formulir reseller. Bukan dokumen kuliner umum — semua kolomnya soal pcs, pack, dan suhu simpan. Set ini dilengkapi dokumen SDM produksi batch: uraian tugas pemilik–helper bentuk/kukus–helper packing/freezer, jadwal hari produksi dan upah per batch, serta pelatihan–penilaian–serah terima helper.", "coreIntro": "Set dokumen Dimsum Frozen mengikuti produksi per batch dan rantai dinginnya: standar adonan, kukus-bekukan, label batch, stok freezer FIFO, pengantaran tanpa mencairkan isi, sampai formulir reseller. Bukan dokumen kuliner umum — semua kolomnya soal pcs, pack, dan suhu simpan.", "sdmIntro": "Set ini dilengkapi dokumen SDM produksi batch: uraian tugas pemilik–helper bentuk/kukus–helper packing/freezer, jadwal hari produksi dan upah per batch, serta pelatihan–penilaian–serah terima helper."}, documents: DIMSUM_SOP_DOCUMENTS },
  "kopi-gerobak": { ...{"headline": "Dokumen titik mangkal, racikan, dan sesi jualan", "intro": "Set dokumen Kopi Gerobakan mengikuti gerobak yang berpindah titik: setup cepat, takaran racik yang sama di tiap cup, stok es dan susu per sesi, catatan titik dan jam ramai, sampai rekap waste. Dokumennya soal sesi mangkal, bukan dokumen kafe. Set ini dilengkapi dokumen SDM gerobak: uraian tugas pemilik–penjaga gerobak–helper setup/preorder, jadwal per sesi mangkal dan upah per sesi, serta pelatihan–penilaian–serah terima penjaga gerobak.", "coreIntro": "Set dokumen Kopi Gerobakan mengikuti gerobak yang berpindah titik: setup cepat, takaran racik yang sama di tiap cup, stok es dan susu per sesi, catatan titik dan jam ramai, sampai rekap waste. Dokumennya soal sesi mangkal, bukan dokumen kafe.", "sdmIntro": "Set ini dilengkapi dokumen SDM gerobak: uraian tugas pemilik–penjaga gerobak–helper setup/preorder, jadwal per sesi mangkal dan upah per sesi, serta pelatihan–penilaian–serah terima penjaga gerobak."}, documents: KOPI_SOP_DOCUMENTS },
  "laundry-kiloan": { ...{"headline": "Dokumen alur pakaian, dari terima sampai siap ambil", "intro": "Set dokumen Laundry Kiloan mengikuti perjalanan pakaian pelanggan: terima dan timbang, sortir warna dan noda, cuci-kering-setrika, packing dan rak siap ambil, antar-jemput, sampai catatan pakaian bermasalah. Kolomnya soal kilo, label, dan status cucian — bukan dokumen jasa umum. Set ini dilengkapi dokumen SDM laundry: uraian tugas penerimaan–produksi–setrika/packing–antar-jemput, jadwal shift dan upah/bonus per kilo, serta pelatihan–penilaian–serah terima karyawan.", "coreIntro": "Set dokumen Laundry Kiloan mengikuti perjalanan pakaian pelanggan: terima dan timbang, sortir warna dan noda, cuci-kering-setrika, packing dan rak siap ambil, antar-jemput, sampai catatan pakaian bermasalah. Kolomnya soal kilo, label, dan status cucian — bukan dokumen jasa umum.", "sdmIntro": "Set ini dilengkapi dokumen SDM laundry: uraian tugas penerimaan–produksi–setrika/packing–antar-jemput, jadwal shift dan upah/bonus per kilo, serta pelatihan–penilaian–serah terima karyawan."}, documents: LAUNDRY_TEMPLATE_DOCUMENTS },
  "toko-kelontong": { ...{"headline": "Dokumen rak, stok, piutang, dan kas toko", "intro": "Set dokumen Toko Kelontong Modern mengikuti kebocoran khas warung sembako: barang datang dari supplier, harga rak, stok yang berputar, piutang tetangga, dan kas harian. Kolomnya soal SKU sembako dan tanggal kedaluwarsa, bukan dokumen retail umum. Set ini dilengkapi dokumen SDM toko: uraian tugas pemilik–penjaga toko/kasir–helper kulakan/antar, jadwal shift dan upah/bonus ketepatan stok-kas, serta pelatihan–penilaian–serah terima penjaga toko.", "coreIntro": "Set dokumen Toko Kelontong Modern mengikuti kebocoran khas warung sembako: barang datang dari supplier, harga rak, stok yang berputar, piutang tetangga, dan kas harian. Kolomnya soal SKU sembako dan tanggal kedaluwarsa, bukan dokumen retail umum.", "sdmIntro": "Set ini dilengkapi dokumen SDM toko: uraian tugas pemilik–penjaga toko/kasir–helper kulakan/antar, jadwal shift dan upah/bonus ketepatan stok-kas, serta pelatihan–penilaian–serah terima penjaga toko."}, documents: KELONTONG_SOP_DOCUMENTS },
  "rosok-lapak": { ...{"headline": "Dokumen timbangan, pilahan, dan modal tunai lapak", "intro": "Set dokumen Agen Rosok & Bank Sampah mengikuti uang yang berputar di timbangan: terima dan timbang barang warga, pilah per kategori, papan harga beli harian, modal tunai, simpan dengan aman, jual ke pengepul, sampai formulir nasabah bank sampah. Kolomnya soal kilo per jenis barang, bukan dokumen dagang umum. Set ini dilengkapi dokumen SDM lapak: uraian tugas pemilik/penimbang–pekerja pilah–pekerja angkut/jemput, jadwal lapak dan upah per hari/kilo pilah, serta pelatihan–penilaian–serah terima pekerja lapak.", "coreIntro": "Set dokumen Agen Rosok & Bank Sampah mengikuti uang yang berputar di timbangan: terima dan timbang barang warga, pilah per kategori, papan harga beli harian, modal tunai, simpan dengan aman, jual ke pengepul, sampai formulir nasabah bank sampah. Kolomnya soal kilo per jenis barang, bukan dokumen dagang umum.", "sdmIntro": "Set ini dilengkapi dokumen SDM lapak: uraian tugas pemilik/penimbang–pekerja pilah–pekerja angkut/jemput, jadwal lapak dan upah per hari/kilo pilah, serta pelatihan–penilaian–serah terima pekerja lapak."}, documents: ROSOK_SOP_DOCUMENTS },
  "ayam-geprek-rumahan": { ...{"headline": "Dokumen dapur geprek, dari marinasi sampai sambal dadakan", "intro": "Set dokumen Ayam Geprek & Ayam Crispy Rumahan mengikuti alur dapur rumahan: marinasi dan penepungan, goreng per gelombang jam makan, sambal bawang digeprek dadakan per level pedas, keamanan pangan ayam, stok dan belanja bahan, pesanan WhatsApp/online/titip, sampai catatan komplain. Ini dokumen operasional di luar kaki5 — menu dan pesanan di aplikasi tetap kamu isi sendiri. Set ini dilengkapi dokumen SDM dapur geprek: uraian tugas pemilik–helper marinasi/goreng–helper sambal/packing/antar, jadwal per gelombang jam makan dan upah helper, serta pelatihan–penilaian–serah terima helper.", "coreIntro": "Set dokumen Ayam Geprek & Ayam Crispy Rumahan mengikuti alur dapur rumahan: marinasi dan penepungan, goreng per gelombang jam makan, sambal bawang digeprek dadakan per level pedas, keamanan pangan ayam, stok dan belanja bahan, pesanan WhatsApp/online/titip, sampai catatan komplain. Ini dokumen operasional di luar kaki5 — menu dan pesanan di aplikasi tetap kamu isi sendiri.", "sdmIntro": "Set ini dilengkapi dokumen SDM dapur geprek: uraian tugas pemilik–helper marinasi/goreng–helper sambal/packing/antar, jadwal per gelombang jam makan dan upah helper, serta pelatihan–penilaian–serah terima helper."}, documents: AYAM_GEPREK_TEMPLATES },
  "es-teh-jumbo": { ...{"headline": "Dokumen gerobak es teh, dari survei titik sampai serah terima penjaga", "intro": "Set dokumen Es Teh Jumbo Gerobakan mengikuti alur gerobak minuman volume: survei titik dan izin lapak, seduh biang teh dan sirup gula terukur, stok minimum dan belanja bahan, saji cup dan mesin sealer, kebersihan air dan es, buka-tutup dan kas, script WhatsApp pesanan rombongan, sampai dokumen SDM penjaga gerobak. Ini dokumen operasional di luar kaki5 — menu dan penjualan di aplikasi tetap kamu isi sendiri. Set ini dilengkapi dokumen SDM penjaga gerobak: uraian tugas pemilik–penjaga gerobak, jadwal shift dan upah penjaga, serta pelatihan–penilaian–serah terima penjaga.", "coreIntro": "Set dokumen Es Teh Jumbo Gerobakan mengikuti alur gerobak minuman volume: survei titik dan izin lapak, seduh biang teh dan sirup gula terukur, stok minimum dan belanja bahan, saji cup dan mesin sealer, kebersihan air dan es, buka-tutup dan kas, script WhatsApp pesanan rombongan, sampai dokumen SDM penjaga gerobak. Ini dokumen operasional di luar kaki5 — menu dan penjualan di aplikasi tetap kamu isi sendiri.", "sdmIntro": "Set ini dilengkapi dokumen SDM penjaga gerobak: uraian tugas pemilik–penjaga gerobak, jadwal shift dan upah penjaga, serta pelatihan–penilaian–serah terima penjaga."}, documents: ES_TEH_JUMBO_SOP_DOCUMENTS },
};

/* Dokumen SOP dari CMS publik (terpangkas metadata+contoh) atau
   isi berbayar server (set lengkap pemilik +Template) menimpa
   preview bawaan lewat registri cms-content; registri berbayar
   menang atas publik. Tanpa override, preview bawaan apa adanya. */
export function templatesFor(slug: string): BlueprintTemplateSet {
  const set = BLUEPRINT_TEMPLATES[slug as BlueprintSlug];
  const sopDocuments = cmsOverrideFor(slug)?.sopDocuments;
  if (!set) {
    return {
      headline: "Template SOP",
      intro: "",
      coreIntro: "",
      sdmIntro: "",
      documents: sopDocuments ?? [],
    };
  }
  return sopDocuments ? { ...set, documents: sopDocuments } : set;
}

export function templateCountFor(slug: string): number {
  return templatesFor(slug).documents.length;
}

export function chapterTemplateDocuments(
  slug: string,
  documentIds: string[],
): { doc: TemplateDocument; index: number; total: number }[] {
  const documents = templatesFor(slug).documents;
  return documentIds.flatMap((id) => {
    const index = documents.findIndex((doc) => doc.id === id);
    const doc = documents[index];
    return doc ? [{ doc, index, total: documents.length }] : [];
  });
}
