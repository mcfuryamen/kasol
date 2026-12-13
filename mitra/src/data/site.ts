/**
 * Data statis app mitra — hanya identitas brand/kontak.
 * Identitas aplikasi TIDAK di sini: katalog diambil dari Supabase
 * (lihat `src/lib/katalog.ts`), perubahan di Control langsung tercermin.
 */

export const site = {
  brand: 'KASIRSOLO',
  legalName: 'PT Mesin Kasir Solo',
  tagline: 'Program Mitra',
  whatsapp: '628816566935',
  phoneDisplay: '+62 881-6566-935',
} as const;

export const formatRupiah = (n: number): string =>
  'Rp' + Math.round(n).toLocaleString('id-ID');
