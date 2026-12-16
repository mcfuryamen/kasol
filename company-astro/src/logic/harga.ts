/**
 * harga.ts — lapisan LOGIC label harga katalog.
 * Label datang dari database Supabase (`price_label` /
 * `price_before_label`); di sini hanya format tampil dan hitung
 * persen diskon. Tidak ada markup/visual di file ini.
 */

/** Label harga tampil ringkas: "Rp 150.000" → "Rp150.000". */
export function formatLabelHarga(label: string | null): string | null {
  return label ? label.replace(/^Rp\s+/, 'Rp') : null;
}

/** Nilai rupiah dari label database; null bila tidak terbaca. */
function nilaiRupiah(label: string | null): number | null {
  if (!label) return null;
  const cocok = label
    .toLowerCase()
    .match(/(\d[\d.,]*)\s*(juta|jt|ribu|rb|k)?/);
  if (!cocok) return null;
  const [, angka = '', satuan] = cocok;
  // Format Indonesia: titik pemisah ribuan, koma desimal.
  const bersih = angka.replace(/\./g, '').replace(',', '.');
  const nilai = Number(bersih);
  if (!Number.isFinite(nilai) || nilai <= 0) return null;
  if (satuan === 'juta' || satuan === 'jt') return nilai * 1_000_000;
  if (satuan === 'ribu' || satuan === 'rb' || satuan === 'k') {
    return nilai * 1_000;
  }
  return nilai;
}

/**
 * Persen diskon dari harga database vs harga coret database.
 * Null bila salah satu tidak terbaca atau tidak ada diskon.
 */
export function persenDiskon(
  priceLabel: string | null,
  priceBeforeLabel: string | null,
): number | null {
  const harga = nilaiRupiah(priceLabel);
  const coret = nilaiRupiah(priceBeforeLabel);
  if (harga === null || coret === null || coret <= harga) return null;
  const persen = Math.round((1 - harga / coret) * 100);
  return persen > 0 && persen < 100 ? persen : null;
}

/**
 * Label badge promo pojok kanan atas kartu: "PROMO -70%".
 * Null bila tidak ada diskon (badge sembunyi).
 */
export function labelBadgePromo(
  priceLabel: string | null,
  priceBeforeLabel: string | null,
): string | null {
  const persen = persenDiskon(priceLabel, priceBeforeLabel);
  return persen === null ? null : `PROMO -${persen}%`;
}
