/**
 * Logic Penawaran — teks penawaran siap tempel WhatsApp, format
 * yang sama persis dengan yang nanti dikirim keyboard Kasol
 * (tahap 0 validasi, 19 Des 2026). Harga dari data katalog
 * (priceLabel), kode referral mitra yang login ditempel ke link,
 * fee mitra tidak pernah ditampilkan ke pembeli.
 */
import { catatBagikanProduk } from '../../../lib/account';
import { site } from '../../../data/site';

export interface ProdukPenawaran {
  name: string;
  tagline?: string;
  description?: string;
  priceLabel?: string | null;
  priceStatusLabel?: string | null;
  url: string;
  appType?: string;
  features?: string[];
  jenisProduk?: string;
}

/**
 * Konteks usaha dari data produk (appType/nama/jenis), bukan frase
 * generik (koreksi Amin 19 Des 2026: jangan "sistem terbaik" polos).
 * Tidak ketemu konteks = pakai nama produknya sendiri.
 */
const PETA_KONTEKS: Array<[RegExp, string, string]> = [
  [/kaki ?5|kaki lima/, 'aplikasi kasir buat usaha kuliner/kaki lima', 'Sistem kasir khusus pedagang kaki lima dan UMKM kuliner'],
  [/laundry/, 'aplikasi kasir buat usaha laundry', 'Sistem kasir khusus usaha laundry, dari order kiloan sampai status cucian'],
  [/rosok/, 'aplikasi kasir buat usaha rosok/barang bekas', 'Sistem kasir khusus usaha rosok/barang bekas, timbangan dan harga per kilo tercatat rapi'],
  [/kamar ?kos|\bkos\b/, 'aplikasi kelola kos buat pemilik kos', 'Aplikasi kelola kos: kamar, penghuni, dan tagihan sewa dalam satu tempat'],
  [/retail|minimarket|toko|kelontong/, 'aplikasi kasir buat toko/minimarket', 'Sistem kasir lengkap untuk toko retail, minimarket, dan warung'],
  [/masjid|tpa/, 'aplikasi kelola masjid/TPA', 'Aplikasi kelola masjid/TPA: keuangan, jamaah, dan laporan transparan'],
  [/ide ?bisnis|blueprint/, 'blueprint bisnis siap jalan', 'Blueprint bisnis end-to-end, tinggal ikuti langkahnya'],
  [/resto|restoran|cafe|kafe|kedai|warung/, 'aplikasi kasir buat resto/kedai', 'Sistem kasir khusus resto/kedai, dari pesanan sampai laporan'],
];

function konteksUsaha(p: ProdukPenawaran): string {
  const kunci = `${p.appType || ''} ${p.name}`.toLowerCase();
  for (const [pola, konteks] of PETA_KONTEKS) if (pola.test(kunci)) return konteks;
  if (p.jenisProduk === 'hardware') return 'mesin kasir buat usaha kakak';
  if (p.jenisProduk === 'layanan') return 'layanan buat usaha kakak';
  return p.name;
}

/**
 * Kalimat manfaat per konteks produk. Deskripsi data tidak selalu
 * cocok konteksnya (Kasir Rosok dideskripsikan warung/retail di
 * katalog — Amin, 19 Des 2026), jadi konteks yang dikenal memakai
 * kalimatnya sendiri; sisanya tagline/deskripsi data yang dibersihkan.
 */
function manfaatProduk(p: ProdukPenawaran): string {
  const kunci = `${p.appType || ''} ${p.name}`.toLowerCase();
  for (const [pola, , manfaat] of PETA_KONTEKS) if (pola.test(kunci)) return manfaat;
  let manfaat = (p.tagline || '').trim()
    .replace(/\s*[-–—]\s*sistem terbaik\.?$/i, '')
    .trim();
  if (!manfaat || manfaat.toLowerCase() === p.name.trim().toLowerCase()) {
    manfaat = (p.description || '').trim().split(/(?<=[.!?])\s+/)[0]?.trim() || '';
  }
  return manfaat.replace(/\.$/, '');
}

/** Kata benda konsultasi per jenis produk — Ide Bisnis itu
 * blueprint, bukan aplikasi (Amin, 19 Des 2026). */
function kataKonsultasi(p: ProdukPenawaran): string {
  const kunci = `${p.appType || ''} ${p.name}`.toLowerCase();
  if (/ide ?bisnis|blueprint/.test(kunci)) return 'blueprint-nya';
  if (p.jenisProduk === 'hardware') return 'mesinnya';
  if (p.jenisProduk === 'layanan') return 'layanannya';
  return 'aplikasinya';
}

const $ = (id: string) => document.getElementById(id);

export function tautanRef(url: string, kode: string): string {
  if (!kode) return url;
  // Query sebelum anchor: tautan ber-# (mis. paketan jasa
  // ...#paket-<slug>) tetap membawa ref yang terbaca server.
  const [dasar, ...anchor] = url.split('#');
  const berRef = dasar + (dasar.includes('?') ? '&' : '?') + 'ref=' + encodeURIComponent(kode);
  return anchor.length ? `${berRef}#${anchor.join('#')}` : berRef;
}

/**
 * Susun teks penawaran. Harga kosong = baris harga dihilangkan.
 * Konsultasi aplikasi diarahkan ke WhatsApp admin Kasir Solo
 * (Amin), bukan ke mitra pengirim (19 Des 2026).
 */
export function teksPenawaran(p: ProdukPenawaran, kode: string): string {
  const manfaat = manfaatProduk(p);
  const harga = (p.priceLabel || '').trim();
  const hargaStatus = (p.priceStatusLabel || '').trim();
  const fitur = (p.features || []).map((f) => f.trim()).filter(Boolean).slice(0, 3);
  const baris = [
    'Halo kak 🙏',
    '',
    `Lagi cari ${konteksUsaha(p)}? Kenalin *${p.name}* dari Kasir Solo${manfaat ? ` — ${manfaat}` : '.'}`,
    ...(fitur.length
      ? ['', 'Yang kakak dapat:', ...fitur.map((f) => `✅ ${f}`)]
      : []),
    '',
    // Harga asli dari data; label status saja tampil apa adanya
    // (mis. "Harga per blueprint"), keduanya kosong = tanpa baris.
    ...(harga ? [`💰 Harga: *${harga}*`] : hargaStatus ? [`💰 ${hargaStatus}`] : []),
    ...(kode
      ? [`🎁 Diskon 5% pembelian pertama pakai kode *${kode}*`]
      : []),
    `👉 Lihat & beli di sini: ${tautanRef(p.url, kode)}`,
    '',
    `Mau konsultasi dulu soal ${kataKonsultasi(p)}? Chat langsung admin Kasir Solo ya kak, biar dijawab dari pusatnya: https://wa.me/${site.whatsapp}`,
    '',
    'Terima kasih kak 🙏',
  ];
  return baris.join('\n');
}

let appTypeAktif = '';
let terpasang = false;

function catat(channel: 'salin' | 'perangkat') {
  // Enum channel server hanya perangkat|salin; kirim WA dicatat
  // sebagai perangkat (dibagikan lewat aplikasi di perangkat).
  void catatBagikanProduk({
    appType: appTypeAktif,
    channel,
    deviceType: innerWidth < 640 ? 'hp' : 'desktop',
  }).catch(() => {});
}

function pasang() {
  if (terpasang) return;
  terpasang = true;
  const modal = $('penawaranModal');
  if (!modal) return;
  const teksEl = $('penawaranTeks') as HTMLTextAreaElement | null;
  const statusEl = $('penawaranStatus');
  const waEl = $('penawaranWa') as HTMLAnchorElement | null;
  const segarkanWa = () => {
    if (waEl && teksEl) waEl.href = `https://wa.me/?text=${encodeURIComponent(teksEl.value)}`;
  };
  teksEl?.addEventListener('input', segarkanWa);
  modal.querySelectorAll('[data-penawaran-tutup]').forEach((el) =>
    el.addEventListener('click', () => { modal.hidden = true; }),
  );
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.hidden) modal.hidden = true;
  });
  $('penawaranSalin')?.addEventListener('click', async () => {
    if (!teksEl) return;
    try {
      await navigator.clipboard.writeText(teksEl.value);
      if (statusEl) statusEl.textContent = 'Teks tersalin — tinggal tempel di chat pembeli.';
      catat('salin');
    } catch {
      teksEl.focus();
      teksEl.select();
      if (statusEl) statusEl.textContent = 'Gagal menyalin otomatis — teks sudah dipilih, salin manual ya.';
    }
  });
  waEl?.addEventListener('click', () => {
    segarkanWa();
    if (statusEl) statusEl.textContent = 'Membuka WhatsApp — pilih chat pembelinya ya.';
    catat('perangkat');
  });
}

/**
 * Buka modal penawaran untuk satu produk. kode kosong = belum
 * login: teks tetap dibuat tanpa kode/diskon dan notice mengarahkan
 * masuk dulu (tidak menyesatkan pembeli maupun mitra).
 */
export function bukaPenawaran(p: ProdukPenawaran, kode: string): void {
  pasang();
  const modal = $('penawaranModal');
  const teksEl = $('penawaranTeks') as HTMLTextAreaElement | null;
  if (!modal || !teksEl) return;
  appTypeAktif = p.appType || '';
  const sub = $('penawaranSub');
  if (sub) sub.textContent = `${p.name} — teks siap tempel ke WhatsApp pembeli.`;
  const notice = $('penawaranNotice');
  if (notice) notice.hidden = Boolean(kode);
  const statusEl = $('penawaranStatus');
  if (statusEl) statusEl.textContent = '';
  teksEl.value = teksPenawaran(p, kode);
  const waEl = $('penawaranWa') as HTMLAnchorElement | null;
  if (waEl) waEl.href = `https://wa.me/?text=${encodeURIComponent(teksEl.value)}`;
  modal.hidden = false;
  teksEl.focus();
}
