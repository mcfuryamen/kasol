/* Struktur bab blueprint bawaan. Keamanan isi berbayar
   (2026-12-14): outline lengkap Bab 3+ (sections + checklist)
   TIDAK lagi ada di bundle publik. Bab 1-2 preview + metadata
   bab berikutnya (judul/subjudul/ringkasan/jumlah checklist)
   ada di file *-content.ts masing-masing; isi lengkap hanya
   dari server (Edge Function ide-bisnis-learning
   get_paid_content) untuk pemilik terverifikasi / blueprint
   gratis yang sudah masuk. */

export type BlueprintSlug =
  | "snack-box-rumahan"
  | "dimsum-frozen"
  | "kopi-gerobak"
  | "laundry-kiloan"
  | "toko-kelontong"
  | "rosok-lapak"
  | "ayam-geprek-rumahan"
  | "es-teh-jumbo";

export interface Chapter {
  title: string;
  subtitle: string;
  summary: string;
  /* Sections hanya terisi Bab 1-2 preview atau isi lengkap dari
     server; bab terkunci sections-nya kosong/absen. */
  sections?: import("./snack-box-content").ChapterSection[];
  /* Id dokumen Template SOP yang dirujuk bab ini. */
  documents: string[];
  /* Checklist hanya terisi Bab 1-2 preview / isi lengkap dari
     server; bab terkunci kosong, jumlahnya di checklistCount. */
  checklist: string[];
  checklistCount?: number;
}

/* Alasan jumlah bab tiap blueprint, ditampilkan di halaman detail supaya
   pembaca tahu strukturnya memang mengikuti konteks usahanya. */
export const CHAPTER_RATIONALE: Record<BlueprintSlug, string> = {
  "snack-box-rumahan":
    "10 bab karena pesanan paket perlu riset acara, susunan paket, kapasitas dapur, keamanan pangan, mengelola helper, dan rekomendasi final dari worksheet-mu. Tiap bab yang butuh dokumen merujuk dokumen panduannya, jadi blueprint ini sistem panduan menjalankan usaha, bukan sekadar bacaan.",
  "dimsum-frozen":
    "9 bab karena satu produksi melayani dua jalur — kukus siap makan dan frozen reseller — jadi rantai dingin, harga dua jalur, dan helper batch dibahas khusus. Tiap bab yang butuh dokumen merujuk dokumen panduannya, jadi blueprint ini sistem panduan menjalankan usaha, bukan sekadar bacaan.",
  "kopi-gerobak":
    "8 bab karena menunya ramping; penentunya titik mangkal, jam ramai, rasa cup yang konsisten, dan penjaga gerobak per sesi. Tiap bab yang butuh dokumen merujuk dokumen panduannya, jadi blueprint ini sistem panduan menjalankan usaha, bukan sekadar bacaan.",
  "laundry-kiloan":
    "11 bab karena lokasi, air-listrik, alur pakaian, kualitas, antar-jemput, manajemen SDM karyawan, dan perawatan mesin masing-masing bisa jadi sumber bocor. Tiap bab yang butuh dokumen merujuk dokumen panduannya, jadi blueprint ini sistem panduan menjalankan usaha, bukan sekadar bacaan.",
  "toko-kelontong":
    "9 bab karena fokusnya perputaran stok, harga per kategori, supplier, piutang, kebocoran kas, dan penjaga toko yang memegang kepercayaan itu. Tiap bab yang butuh dokumen merujuk dokumen panduannya, jadi blueprint ini sistem panduan menjalankan usaha, bukan sekadar bacaan.",
  "ayam-geprek-rumahan":
    "9 bab karena satu dapur melayani dua jualan — geprek sambal bawang dan crispy polos — jadi level pedas terukur, batch mengikuti jam makan, keamanan pangan ayam, dan helper dapur dibahas khusus. Tiap bab yang butuh dokumen merujuk dokumen panduannya, jadi blueprint ini sistem panduan menjalankan usaha, bukan sekadar bacaan.",
  "es-teh-jumbo":
    "9 bab karena usaha volume ini ditentukan titik jualan dan jam haus, takaran biang dan sirup yang konsisten, stok bahan yang berputar cepat, kebersihan air dan es, dan penjaga gerobak yang memegang takaran serta kas. Tiap bab yang butuh dokumen merujuk dokumen panduannya, jadi blueprint ini sistem panduan menjalankan usaha, bukan sekadar bacaan.",
  "rosok-lapak":
    "8 bab karena inti bisnisnya memilah, menimbang transparan, menjaga modal tunai, mengelola pekerja lapak, dan menjual ke pengepul pada harga yang tepat. Tiap bab yang butuh dokumen merujuk dokumen panduannya, jadi blueprint ini sistem panduan menjalankan usaha, bukan sekadar bacaan.",
};
