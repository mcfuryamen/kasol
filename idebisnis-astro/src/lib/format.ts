/* Formatter tampilan Ide Bisnis, implementasi persis sumber
   (rupiah/modalLabel di data.ts web React; salinan yang sama juga
   tetap diekspor dari src/data/data.ts agar import lama tidak
   berubah). Modul ini sengaja berdiri sendiri tanpa mengimpor
   data katalog/aset gambar, supaya islands yang hanya butuh
   format angka tidak ikut menarik data blueprint. Bila format
   berubah, ubah kedua tempat. */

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
