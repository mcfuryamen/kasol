// ============================================================================
// security.ts — helper murni keamanan pesanan Ide Bisnis (tanpa I/O).
// Dipakai index.ts (Deno) dan diuji langsung oleh security.test.mjs (Node).
// Hanya sintaks TypeScript yang bisa dihapus (erasable) agar Node bisa
// mengimpor berkas ini tanpa langkah build.
// ============================================================================

export type ProofKind = { ext: string; type: string };

export function proofKind(bytes: Uint8Array): ProofKind | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { ext: 'jpg', type: 'image/jpeg' };
  }
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 &&
      bytes[2] === 0x4e && bytes[3] === 0x47 && bytes[4] === 0x0d &&
      bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a) {
    return { ext: 'png', type: 'image/png' };
  }
  if (bytes.length >= 12 &&
      String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' &&
      String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP') {
    return { ext: 'webp', type: 'image/webp' };
  }
  return null;
}

// ---------------------------------------------------------------------------
// Strip metadata privasi (EXIF/GPS/XMP/teks) tanpa re-encode gambar.
// Mengembalikan null bila struktur berkas tidak valid -> tolak unggahan,
// jangan simpan berkas yang tidak bisa dipahami parser.
// ---------------------------------------------------------------------------

function stripJpeg(bytes: Uint8Array): Uint8Array | null {
  // Segmen: FF <marker> [<len:2 byte BE termasuk 2 byte len> <payload>].
  // Buang APP1 (Exif/XMP), APP13 (Photoshop IRB), COM (komentar bebas).
  // SOS (FFDA) diikuti data scan mentah sampai akhir berkas: salin apa adanya
  // (di dalamnya bisa ada FF00/FFD0-D7 yang bukan penanda segmen).
  const out: number[] = [0xff, 0xd8];
  let i = 2;
  let sawSof = false;
  while (i < bytes.length) {
    if (bytes[i] !== 0xff) return null;
    let marker = bytes[i + 1];
    // Byte pengisi FF berulang sebelum marker sah.
    while (marker === 0xff && i + 2 < bytes.length) {
      i += 1;
      marker = bytes[i + 1];
    }
    if (marker === undefined || marker === 0x00) return null;
    if (marker === 0xd9) { // EOI
      out.push(0xff, 0xd9);
      return sawSof ? new Uint8Array(out) : null;
    }
    if (marker >= 0xd0 && marker <= 0xd7) { // RSTn tanpa payload
      out.push(0xff, marker);
      i += 2;
      continue;
    }
    if (i + 4 > bytes.length) return null;
    const len = (bytes[i + 2] << 8) | bytes[i + 3];
    if (len < 2 || i + 2 + len > bytes.length) return null;
    const seg = bytes.slice(i, i + 2 + len);
    if (marker === 0xda) { // SOS: header + scan sampai akhir
      if (!sawSof) return null;
      const merged = new Uint8Array(out.length + (bytes.length - i));
      merged.set(out, 0);
      merged.set(bytes.slice(i), out.length);
      return merged;
    }
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 &&
        marker !== 0xc8 && marker !== 0xcc) {
      sawSof = true;
    }
    const drop = marker === 0xe1 || marker === 0xed || marker === 0xfe;
    if (!drop) for (const b of seg) out.push(b);
    i += 2 + len;
  }
  return null; // tidak ada SOS/EOI: berkas terpotong
}

const PNG_DROP = new Set(['eXIf', 'tEXt', 'iTXt', 'zTXt', 'tIME']);

function stripPng(bytes: Uint8Array): Uint8Array | null {
  const parts: Uint8Array[] = [bytes.slice(0, 8)];
  let i = 8;
  let sawIhdr = false;
  let sawIend = false;
  while (i + 12 <= bytes.length) {
    const len = (bytes[i] << 24) | (bytes[i + 1] << 16) |
      (bytes[i + 2] << 8) | bytes[i + 3];
    if (len < 0 || i + 12 + len > bytes.length) return null;
    const type = String.fromCharCode(bytes[i + 4], bytes[i + 5], bytes[i + 6], bytes[i + 7]);
    if (!sawIhdr && type !== 'IHDR') return null;
    if (type === 'IHDR') sawIhdr = true;
    if (!PNG_DROP.has(type)) parts.push(bytes.slice(i, i + 12 + len));
    i += 12 + len;
    if (type === 'IEND') { sawIend = true; break; }
  }
  if (!sawIhdr || !sawIend) return null;
  const total = parts.reduce((n, p) => n + p.length, 0);
  const merged = new Uint8Array(total);
  let off = 0;
  for (const p of parts) { merged.set(p, off); off += p.length; }
  return merged;
}

function stripWebp(bytes: Uint8Array): Uint8Array | null {
  // RIFF: "RIFF" <size LE> "WEBP" lalu chunk <fourcc> <size LE> <data pad genap>.
  const parts: Uint8Array[] = [];
  let i = 12;
  let sawImage = false;
  while (i + 8 <= bytes.length) {
    const fourcc = String.fromCharCode(bytes[i], bytes[i + 1], bytes[i + 2], bytes[i + 3]);
    const size = bytes[i + 4] | (bytes[i + 5] << 8) |
      (bytes[i + 6] << 16) | (bytes[i + 7] << 24);
    const padded = size + (size % 2);
    if (size < 0 || i + 8 + padded > bytes.length) return null;
    const chunk = bytes.slice(i, i + 8 + padded);
    if (fourcc === 'VP8 ' || fourcc === 'VP8L' || fourcc === 'ANMF') sawImage = true;
    if (fourcc === 'VP8X' && chunk.length >= 9) {
      // Byte flag VP8X: ICC 0x20, Alpha 0x10, EXIF 0x08, XMP 0x04, Anim 0x02.
      chunk[8] = chunk[8] & ~0x08 & ~0x04;
    }
    if (fourcc !== 'EXIF' && fourcc !== 'XMP ') parts.push(chunk);
    i += 8 + padded;
  }
  if (!sawImage || parts.length === 0) return null;
  const body = parts.reduce((n, p) => n + p.length, 0);
  const merged = new Uint8Array(12 + body);
  merged.set([0x52, 0x49, 0x46, 0x46], 0); // RIFF
  const riffSize = 4 + body;
  merged[4] = riffSize & 0xff;
  merged[5] = (riffSize >> 8) & 0xff;
  merged[6] = (riffSize >> 16) & 0xff;
  merged[7] = (riffSize >> 24) & 0xff;
  merged.set([0x57, 0x45, 0x42, 0x50], 8); // WEBP
  let off = 12;
  for (const p of parts) { merged.set(p, off); off += p.length; }
  return merged;
}

export function stripProofMetadata(
  bytes: Uint8Array,
  kind: ProofKind,
): Uint8Array | null {
  if (kind.ext === 'jpg') return stripJpeg(bytes);
  if (kind.ext === 'png') return stripPng(bytes);
  if (kind.ext === 'webp') return stripWebp(bytes);
  return null;
}

// ---------------------------------------------------------------------------
// Sinyal alt / self-referral. Skor hanya menahan FEE untuk review admin;
// pesanan dan diskon pembeli tidak diblokir. Tanpa OTP verifikasi nomor,
// mitigasi ini tidak tuntas: pelaku dengan perangkat+nomor+nama berbeda
// tetap lolos, dan itu dicatat sebagai sisa risiko, bukan diklaim beres.
// Cermin logika yang sama ada di SQL (ide_bisnis_alt_score) karena keputusan
// final harus di server DB saat pesanan dibuat; berkas ini untuk uji logika.
// ---------------------------------------------------------------------------

export function normalizeWa(raw: string): string {
  let d = String(raw || '').replace(/\D/g, '');
  if (d.startsWith('62')) d = '0' + d.slice(2);
  if (d && !d.startsWith('0')) d = '0' + d;
  return d;
}

export function waSimilar(a: string, b: string): boolean {
  const x = normalizeWa(a);
  const y = normalizeWa(b);
  if (!x || !y) return false;
  if (x === y) return true;
  // Akhiran sama >= 8 digit: nomor "mirip" hasil ganti awalan.
  let suffix = 0;
  while (suffix < x.length && suffix < y.length &&
      x[x.length - 1 - suffix] === y[y.length - 1 - suffix]) suffix += 1;
  if (suffix >= 8) return true;
  // Panjang sama dan beda <= 2 digit (salah ketik / variasi satu-dua angka).
  if (x.length === y.length && x.length >= 10) {
    let diff = 0;
    for (let k = 0; k < x.length; k++) if (x[k] !== y[k]) diff += 1;
    if (diff <= 2) return true;
  }
  return false;
}

export function normalizeName(raw: string): string {
  return String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function nameSimilar(a: string, b: string): boolean {
  const x = normalizeName(a);
  const y = normalizeName(b);
  if (!x || !y) return false;
  if (x === y) return true;
  const xt = x.split(' ');
  const yt = y.split(' ');
  // Token pertama + terakhir sama (nama tengah ditambah/dibuang).
  if (xt.length >= 2 && yt.length >= 2 &&
      xt[0] === yt[0] && xt[xt.length - 1] === yt[yt.length - 1]) return true;
  // Satu nama memuat nama lain utuh sebagai kata.
  if ((' ' + x + ' ').includes(' ' + y + ' ') ||
      (' ' + y + ' ').includes(' ' + x + ' ')) return true;
  return false;
}

export type AltSignals = {
  sameDeviceAsOwner: boolean;
  sameIpAsOwner: boolean;
  sameDeviceAsOtherBuyerOfCode: boolean;
  waSimilarToOwner: boolean;
  nameSimilarToOwner: boolean;
  buyerAccountNew: boolean;   // akun pembeli < 24 jam
  ownerCodeNew: boolean;      // kode/akun pemilik < 72 jam
};

export const ALT_HOLD_THRESHOLD = 50;

export function scoreAltSignals(s: AltSignals): {
  score: number;
  reasons: string[];
  hold: boolean;
} {
  let score = 0;
  const reasons: string[] = [];
  const add = (points: number, reason: string, on: boolean) => {
    if (on) { score += points; reasons.push(reason); }
  };
  add(50, 'perangkat_sama_dengan_pemilik_kode', s.sameDeviceAsOwner);
  add(40, 'perangkat_sama_dengan_pembeli_lain_kode_ini',
    s.sameDeviceAsOtherBuyerOfCode);
  add(40, 'nomor_mirip_pemilik_kode', s.waSimilarToOwner);
  add(30, 'ip_sama_dengan_pemilik_kode', s.sameIpAsOwner);
  add(25, 'nama_mirip_pemilik_kode', s.nameSimilarToOwner);
  add(25, 'akun_baru_pakai_kode_baru', s.buyerAccountNew && s.ownerCodeNew);
  return { score, reasons, hold: score >= ALT_HOLD_THRESHOLD };
}

// Kunci idempotensi dari client: cukup longgar untuk UUID/ULID, cukup ketat
// untuk menolak sampah. Server tidak pernah mengarang makna dari isinya.
export const IDEMPOTENCY_KEY_RE = /^[A-Za-z0-9_-]{8,128}$/;

// Bucket rate-limit jendela tetap (fixed window). Cermin di SQL
// ide_bisnis_rate_limit_hit.
export function rateWindowStart(nowMs: number, windowSeconds: number): number {
  const w = windowSeconds * 1000;
  return Math.floor(nowMs / w) * w;
}
