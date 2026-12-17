/**
 * checkout-hardware-server.ts — logika murni SERVER checkout
 * hardware (dipakai /api/hardware-orders, diuji unit lokal).
 * Tanpa env/fetch/secret di sini: pemanggil yang mengambil data
 * segar (katalog+stok, settings pembayaran) lalu menyerahkan
 * hasilnya ke fungsi-fungsi ini.
 */
import type { ProdukToko } from '../data/toko-hardware';

export interface ItemPesananServer {
  hardware_id: number | string;
  varian_id: number | string | null;
  qty: number;
}

export type HasilGuardStok =
  | { ok: true }
  | { ok: false; status: number; error: string; message: string };

/**
 * Guard stok tidak diketahui (anti oversell buta): item ditolak
 * bila stok efektifnya tidak diketahui — tidak ada varian.stok
 * DAN tidak ada baris stok publik produk (stokTersedia null).
 * Qty melebihi stok diketahui juga ditolak. Qty item duplikat
 * dijumlahkan per kolam stok: varian berstok sendiri kolamnya
 * sendiri; varian tanpa stok sendiri berbagi kolam stok produk.
 * Reservasi atomik tetap celah Control — guard ini hanya
 * mencegah pesanan dibuat saat stok sama sekali tidak diketahui
 * atau jelas tidak cukup pada saat dibaca segar.
 */
export function guardStokPesanan(
  items: ItemPesananServer[],
  produk: ProdukToko[],
): HasilGuardStok {
  const terpakai = new Map<string, number>();
  for (const item of items) {
    const p = produk.find((x) => String(x.id) === String(item.hardware_id));
    if (!p || !p.tayangToko)
      return {
        ok: false,
        status: 400,
        error: 'tidak_tayang',
        message: 'Salah satu produk tidak tayang di toko online.',
      };
    const varian =
      item.varian_id != null
        ? (p.varian.find((v) => String(v.id) === String(item.varian_id)) ?? null)
        : null;
    if (item.varian_id != null && !varian)
      return {
        ok: false,
        status: 400,
        error: 'varian_tidak_ditemukan',
        message: `Varian untuk ${p.name} tidak ditemukan di katalog segar. Muat ulang halaman.`,
      };
    const stok = varian?.stok ?? p.stokTersedia;
    if (stok == null)
      return {
        ok: false,
        status: 409,
        error: 'stok_belum_diketahui',
        message: `Stok ${p.name} belum diketahui, pesanan belum bisa dibuat online. Coba lagi nanti.`,
      };
    const kolam =
      varian && varian.stok != null
        ? `${p.id}::${varian.id}`
        : `${p.id}::produk`;
    const total = (terpakai.get(kolam) ?? 0) + item.qty;
    terpakai.set(kolam, total);
    if (total > stok)
      return {
        ok: false,
        status: 400,
        error: 'stok_habis',
        message:
          stok > 0
            ? `Stok ${p.name} tersisa ${stok}, tidak cukup untuk ${total} unit.`
            : `Stok ${p.name} habis.`,
      };
  }
  return { ok: true };
}

/** Instruksi bayar terstruktur dari settings (tanpa nilai karangan). */
export interface InstruksiBayar {
  tersedia: boolean;
  qris: { tersedia: boolean; image_url: string | null };
  bank: {
    tersedia: boolean;
    bank: string | null;
    account_number: string | null;
    account_name: string | null;
  };
}

const sebagaiObjek = (v: unknown): Record<string, unknown> => {
  if (typeof v === 'string') {
    try {
      const parsed = JSON.parse(v) as unknown;
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : {};
    } catch {
      return {};
    }
  }
  return v && typeof v === 'object' && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : {};
};

const teksSetting = (v: unknown): string | null => {
  const s =
    typeof v === 'string'
      ? v.trim()
      : typeof v === 'number' && Number.isFinite(v)
        ? String(v)
        : '';
  return s ? s.slice(0, 200) : null;
};

/**
 * Baris settings qris_url/bank_info -> instruksi terstruktur.
 * Bentuk settings (sama dengan checkout Ide Bisnis):
 * qris_url = { url }, bank_info = { bank, account_number,
 * account_name }. Data sebagian tidak ditampilkan sama sekali;
 * baris hilang/gagal dibaca = tersedia:false, bukan karangan.
 */
export function instruksiBayarDariSettings(rows: unknown): InstruksiBayar {
  const perKey = new Map<string, Record<string, unknown>>();
  if (Array.isArray(rows))
    for (const mentah of rows) {
      const r = sebagaiObjek(mentah);
      if (typeof r.key === 'string') perKey.set(r.key, sebagaiObjek(r.value));
    }
  const urlQrisMentah = teksSetting(perKey.get('qris_url')?.url);
  const imageUrl =
    urlQrisMentah && /^https:\/\//i.test(urlQrisMentah) ? urlQrisMentah : null;
  const bankMentah = perKey.get('bank_info') ?? {};
  const bank = teksSetting(bankMentah.bank);
  const nomor = teksSetting(bankMentah.account_number);
  const nama = teksSetting(bankMentah.account_name);
  const bankLengkap = Boolean(bank && nomor && nama);
  return {
    tersedia: Boolean(imageUrl || bankLengkap),
    qris: { tersedia: Boolean(imageUrl), image_url: imageUrl },
    bank: bankLengkap
      ? { tersedia: true, bank, account_number: nomor, account_name: nama }
      : { tersedia: false, bank: null, account_number: null, account_name: null },
  };
}

export const BUKTI_MAKS_BYTE = 5 * 1024 * 1024;

export type JenisGambarBukti = 'jpg' | 'png' | 'webp';

export const MIME_BUKTI: Record<JenisGambarBukti, string> = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

/** Jenis gambar dari magic bytes saja (bukan nama file/MIME klien). */
export function deteksiGambarBukti(bytes: Uint8Array): JenisGambarBukti | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff)
    return 'jpg';
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
    bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
  )
    return 'png';
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 && // RIFF
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50 // WEBP
  )
    return 'webp';
  return null;
}

export type HasilValidasiBukti =
  | { ok: true; jenis: JenisGambarBukti; mime: string }
  | { ok: false; status: number; error: string; message: string };

/**
 * Validasi file bukti: ukuran 1..5MB, MIME klien termasuk
 * jpg/png/webp, dan magic bytes cocok dengan keluarga MIME itu
 * (ekstensi path diambil dari magic bytes, bukan nama file).
 */
export function validasiFileBukti(input: {
  ukuran: number;
  mimeKlien: string;
  bytes: Uint8Array;
}): HasilValidasiBukti {
  if (!input.ukuran || input.ukuran > BUKTI_MAKS_BYTE)
    return {
      ok: false,
      status: 400,
      error: 'bukti_terlalu_besar',
      message: 'File bukti bayar maksimal 5 MB.',
    };
  const mime = input.mimeKlien.trim().toLowerCase();
  const jenisDariMime = (Object.keys(MIME_BUKTI) as JenisGambarBukti[]).find(
    (j) => MIME_BUKTI[j] === mime,
  );
  if (!jenisDariMime)
    return {
      ok: false,
      status: 400,
      error: 'bukti_format_salah',
      message: 'Bukti bayar harus gambar JPG, PNG, atau WebP.',
    };
  const jenis = deteksiGambarBukti(input.bytes);
  if (!jenis || jenis !== jenisDariMime)
    return {
      ok: false,
      status: 400,
      error: 'bukti_format_salah',
      message: 'Isi file bukan gambar JPG, PNG, atau WebP yang valid.',
    };
  return { ok: true, jenis, mime: MIME_BUKTI[jenis] };
}
