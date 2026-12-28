/**
 * Aturan tier mitra — skema baru keputusan nobi 13 Des 2026.
 * Tier dari jumlah ITEM terverifikasi sebulan kalender:
 * Bronze 1-10 item 8%, Silver 11-50 item 10%, Gold 51+ item 15%.
 * Persen tier final bulan itu berlaku ke semua item bulan itu;
 * tier reset tiap bulan. Fee per item, cap Rp300.000 PER ITEM.
 * Item yang verifikasinya selesai lewat bulan ikut bulan verifikasi.
 * Cair mitra maks tanggal 7 bulan berikutnya; user biasa (bukan mitra
 * terdaftar) Bronze tetap 8%, cair maks tanggal 14 bulan berikutnya.
 * Minimum cair Rp100.000; saldo bisa tunai atau untuk beli lisensi.
 * BELUM live: server produksi masih skema lama sampai migrasi
 * control/docs/referral-tier-bulanan.migration.sql diterapkan nobi.
 */
export const tierMitra = [
  { name: 'Bronze', pct: 8, dari: 1, sampai: 10, contoh: 10 },
  { name: 'Silver', pct: 10, dari: 11, sampai: 50, contoh: 25 },
  { name: 'Gold', pct: 15, dari: 51, sampai: null, contoh: 51 },
] as const;
export const capPerItem = 300000;
export const payoutMin = 100000;
export const cairMaksTanggalMitra = 7;
export const cairMaksTanggalUserBiasa = 14;
export const pctUserBiasa = 8;
export const diskonPemakaiKodePct = 5;

/**
 * Komisi khusus proyek website/webapp (keputusan Amin 28 Des 2026):
 * bertingkat dari nilai proyek — 10% untuk bagian sampai Rp10jt,
 * 7,5% untuk bagian di atas Rp10jt, plafon Rp2,5jt (tercapai mulai
 * proyek Rp30jt: 10% x 10jt + 7,5% x 20jt = Rp2,5jt).
 * Di luar tier item bulanan dan cap Rp300rb/item produk.
 */
export const komisiProyekWeb = {
  batasPertama: 10000000,
  pctPertama: 10,
  pctBerikutnya: 7.5,
  plafon: 2500000,
} as const;
export function hitungKomisiProyekWeb(nilaiProyek: number): number {
  if (!(nilaiProyek > 0)) return 0;
  const pertama = Math.min(nilaiProyek, komisiProyekWeb.batasPertama) * komisiProyekWeb.pctPertama / 100;
  const berikutnya = Math.max(0, nilaiProyek - komisiProyekWeb.batasPertama) * komisiProyekWeb.pctBerikutnya / 100;
  return Math.min(pertama + berikutnya, komisiProyekWeb.plafon);
}
