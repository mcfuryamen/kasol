/* Formatter tampilan Ide Bisnis, implementasi persis sumber
   (rupiah/modalLabel di data.ts web React; salinan yang sama juga
   tetap diekspor dari src/data/data.ts agar import lama tidak
   berubah). Modul ini sengaja berdiri sendiri tanpa mengimpor
   data katalog/aset gambar, supaya islands yang hanya butuh
   format angka tidak ikut menarik data blueprint. Bila format
   berubah, ubah kedua tempat. */

/* Judul/keterangan dokumen template di daftar publik tidak boleh
   menampilkan placeholder personalisasi mentah ({{nama_usaha}} dst):
   placeholder hanya diganti di dalam isi dokumen sesudah pembelian
   (fillTemplateText di island template). Di daftar, tokennya
   dibuang bersih beserta kurung kosong/sisa tanda baca tepinya. */
export function cleanPlaceholderText(text: string): string {
  return text
    .replace(/\{\{[^}]*\}\}/g, " ")
    .replace(/\(\s*\)/g, " ")
    .replace(/\s+/g, " ")
    .replace(/^[\s—–\-·:,]+/, "")
    .replace(/[\s—–\-·:,]+$/, "")
    .trim();
}

export function rupiah(n: number): string {
  return "Rp" + Math.round(n).toLocaleString("id-ID");
}

export function modalLabel(b: { modalMin: number; modalMax: number }): string {
  const jt = (n: number) =>
    n >= 1000000
      ? `${(n / 1000000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} jt`
      : `${Math.round(n / 1000)} rb`;
  return `Rp${jt(b.modalMin)}–${jt(b.modalMax)}`;
}
