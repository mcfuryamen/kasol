/**
 * rekrutmen.ts — lapisan LOGIC halaman /rekrutmen.
 * Hanya membangun tautan pengiriman CV spontan dari data kontak
 * Supabase; tidak ada markup/visual di sini.
 */
export function tautanCvWhatsApp(whatsapp: string, pesan: string): string {
  return `https://wa.me/${whatsapp}?text=${encodeURIComponent(pesan)}`;
}

export function tautanCvEmail(email: string, subjek: string): string {
  return `mailto:${email}?subject=${encodeURIComponent(subjek)}`;
}
