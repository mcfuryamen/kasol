/**
 * anti-spam.ts — saringan spam ringan form publik Company
 * (langganan artikel + kirim CV), tanpa captcha pihak ketiga
 * dan tanpa menyimpan data pribadi:
 *  1. Honeypot: field "website" tersembunyi; manusia tidak
 *     mengisinya, bot pengisi form biasanya kena.
 *  2. Jebakan waktu: form dikirim < 1,5 detik sejak tampil
 *     hampir pasti bot (field "mulai" epoch ms dari client).
 *  3. Rate-limit memori per rute: maks 5 kiriman / 10 menit
 *     per kunci hash IP (IP tidak disimpan/dicatat, hanya hash
 *     sesaat di memori proses; serverless = per instance,
 *     cukup menahan banjir kasar).
 * Balasan spam dibuat generik oleh pemanggil (tidak memberi
 * tahu bot aturan mana yang kena).
 */
const JENDELA_MS = 10 * 60 * 1000;
const MAKS = 5;
const catatan = new Map<string, number[]>();

const hashKunci = async (teks: string) => {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(teks));
  return [...new Uint8Array(buf)].slice(0, 8).map((b) => b.toString(16).padStart(2, '0')).join('');
};

export async function cekAntiSpam(
  request: Request,
  rute: string,
  isian: { website?: unknown; mulai?: unknown },
): Promise<{ ok: boolean; alasan?: 'honeypot' | 'terlalu-cepat' | 'rate-limit' }> {
  if (typeof isian.website === 'string' && isian.website.trim()) {
    return { ok: false, alasan: 'honeypot' };
  }
  const mulai = Number(isian.mulai);
  if (Number.isFinite(mulai) && mulai > 0 && Date.now() - mulai < 1500) {
    return { ok: false, alasan: 'terlalu-cepat' };
  }
  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'tanpa-ip';
  const kunci = `${rute}|${await hashKunci(ip)}`;
  const kini = Date.now();
  const daftar = (catatan.get(kunci) || []).filter((t) => kini - t < JENDELA_MS);
  if (daftar.length >= MAKS) return { ok: false, alasan: 'rate-limit' };
  daftar.push(kini);
  catatan.set(kunci, daftar);
  if (catatan.size > 5000) catatan.clear();
  return { ok: true };
}

/** Field honeypot + waktu tampil untuk disisipkan ke form. */
export const FIELD_ANTI_SPAM_HTML =
  '<span aria-hidden="true" style="position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden">' +
  '<label>Website<input name="website" type="text" tabindex="-1" autocomplete="off" /></label></span>';
