/**
 * Logic Katalog publik — muat/saring/bagikan produk + form request. Markup di pages/katalog.astro, data lewat lib/katalog + lib/account (Supabase).
 */
import { ambilKatalog, labelHargaLisensi, type ProdukKatalog } from '../../../lib/katalog';
import { kirimRequestProduk } from '../../../lib/account';
import { bukaPenawaran } from '../../penawaran/logic/penawaran';
import { ambilPaketanJasa, type PaketJasaKatalog } from '../data/paketan-jasa';
import { currentLang } from '../../../i18n/client';

const stateEl = document.getElementById('katalogState')!;
const gridEl = document.getElementById('katalogGrid')!;
const toastEl = document.getElementById('toast')!;

// Kode terbawa link /r/<kode> → chip salin (tanpa form klaim).
// Format kode referral dibatasi (audit 2026-12-16): parameter URL di
// luar format tidak disimpan/ditampilkan/dibagikan.
const kodeSah = (v: string) => /^[A-Z0-9-]{3,32}$/.test(v) ? v : '';
const kodeUrl = kodeSah((new URLSearchParams(location.search).get('code') || new URLSearchParams(location.search).get('ref') || '').trim().toUpperCase());
if (kodeUrl) { try { localStorage.setItem('kasol-ref', JSON.stringify({ kode: kodeUrl, sampai: Date.now() + 30 * 864e5 })); } catch { /* mode privat */ } }
let kode = kodeUrl;
if (!kode) { try { const s = JSON.parse(localStorage.getItem('kasol-ref') || 'null'); if (s && s.sampai > Date.now()) kode = kodeSah(String(s.kode || '').toUpperCase()); } catch { /* abaikan */ } }
if (kode) {
  document.getElementById('kodeRow')!.hidden = false;
  document.getElementById('kodeText')!.textContent = kode;
  document.getElementById('kodeCopy')!.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(kode);
      tampilToast('Kode referral disalin.');
    } catch {
      tampilToast('Gagal menyalin. Salin manual ya: ' + kode);
    }
  });
}

let toastTimer: ReturnType<typeof setTimeout> | undefined;
function tampilToast(pesan: string) {
  toastEl.textContent = pesan;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (toastEl.hidden = true), 2600);
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

function kartu(p: ProdukKatalog): string {
  const dijual = p.status === 'live' && p.active && p.visible;
  // Harga jadi badge pojok kanan bawah thumbnail. Harga kosong
  // tapi ada label status harga dari katalog (mis. Ide Bisnis
  // "Harga per blueprint") -> badge menampilkan label itu apa
  // adanya. Keduanya kosong -> tanpa badge, tanpa label
  // "Belum dijual".
  // Kuota gratis jadi badge utama (Amin, 19 Des 2026): yang
  // ditampilkan GRATIS 100 trx/bulan, harga lisensi tidak
  // ditampilkan di kartu.
  const badgeHarga = dijual && p.txQuota
    ? `<span class="harga-badge">GRATIS ${p.txQuota} trx/bulan</span>`
    : p.priceLabel
      ? `<span class="harga-badge">${p.priceBeforeLabel ? `<s>${esc(p.priceBeforeLabel)}</s>` : ''}${esc(p.priceLabel)}</span>`
      : p.priceStatusLabel
        ? `<span class="harga-badge">${esc(p.priceStatusLabel)}</span>`
        : '';
  const tombolPenawaran = p.url
    ? `<button class="btn btn-primary btn-bagikan" type="button" data-penawaran="${esc(p.url)}" data-nama="${esc(p.name)}" data-tagline="${esc(p.tagline || '')}" data-deskripsi="${esc(p.description || '')}" data-harga="${esc(labelHargaLisensi(p))}" data-harga-status="${esc(p.priceStatusLabel || '')}" data-apptype="${esc(p.appType)}" data-jenis="${esc(p.jenisProduk||'')}" data-fitur="${esc((p.features||[]).slice(0,3).join('||'))}">Kirim Penawaran</button>`
    : '';
  const tombol = !dijual
    ? `<button class="btn btn-ghost btn-block" type="button" disabled>${p.status === 'live' ? 'Segera dijual' : 'Dalam pengembangan'}</button>`
    : p.url
      ? p.cardTemplate === 'etalase'
        ? `<div class="app-aksi"><a class="btn btn-ghost btn-lihat" href="${esc(kode ? p.url + (p.url.includes('?') ? '&' : '?') + 'ref=' + encodeURIComponent(kode) : p.url)}" target="_blank" rel="noopener">Lihat blueprint</a>${tombolPenawaran}</div>`
        : `<div class="app-aksi"><a class="btn btn-ghost btn-lihat" href="${esc(kode ? p.url + (p.url.includes('?') ? '&' : '?') + 'ref=' + encodeURIComponent(kode) : p.url)}" target="_blank" rel="noopener">Buka</a>${tombolPenawaran}</div>`
      : `<button class="btn btn-ghost btn-block" type="button" disabled>Belum tersedia</button>`;
  const thumb = p.imageUrl
    ? `<div class="app-thumb"><img src="${esc(p.imageUrl)}" alt="${esc(p.name)}" loading="lazy" />${badgeHarga}</div>`
    : `<div class="app-thumb" style="background:${esc(p.color || '#f5821f')}22"><span aria-hidden="true">${esc(p.icon || p.name.slice(0,1))}</span>${badgeHarga}</div>`;
  const labelJenis = p.jenisProduk === 'hardware' ? 'hardware' : p.jenisProduk === 'layanan' ? 'layanan jasa' : 'software aplikasi';
  const teksCari = [p.name, p.tagline, p.description, ...(p.features || []), labelJenis, p.status === 'live' ? 'sudah tayang' : 'dalam pengembangan', p.priceLabel || '', p.priceStatusLabel || ''].join(' ').toLowerCase();
  return `<article class="app-card${dijual ? '' : ' app-card-dev'}" data-cari="${esc(teksCari)}" data-jenis="${esc(p.jenisProduk)}" data-status="${p.status === 'live' ? 'live' : 'pengembangan'}">${thumb}<div class="app-card-isi">
    <div class="app-card-top"><h3>${esc(p.name)}</h3></div>
    <p class="app-desc">${esc(p.description || p.tagline)}</p>
    ${tombol}</div>
  </article>`;
}

// Paketan Jasa — satu sumber site_content.paketanJasa (data/
// paketan-jasa.ts), sama dengan Company /layanan/paketan-jasa.
// Kartu mengikuti pola kartu produk: badge harga mulai (tier
// termurah dari data), tautan ke halaman paket Company membawa
// ?ref= kode terbawa link bila ada (query sebelum anchor), dan
// tombol Kirim Penawaran seperti kartu lain. Koleksi kosong/
// gagal = seksi tidak dirender sama sekali.
const IKON_PAKET: Record<string, string> = {
  'company-profile': '🏢',
  'toko-online': '🛒',
  'sistem-kasir': '🧾',
  'sistem-booking': '📅',
  'perbaikan-bug': '🛠️',
  'katalog-whatsapp': '💬',
  'jasa-ai': '🤖',
};
const rupiah = (n: number, en: boolean) =>
  'Rp ' + n.toLocaleString(en ? 'en-US' : 'id-ID');

function kartuPaket(p: PaketJasaKatalog): string {
  const en = currentLang() === 'en';
  const judul = en ? p.judulEn : p.judul;
  const ringkas = en ? p.ringkasEn : p.ringkas;
  const hargaMulai = `${en ? 'From' : 'Mulai'} ${rupiah(p.hargaMulai, en)}`;
  // Tiap kategori punya halaman sendiri di Company (keputusan
  // Amin 20 Des 2026); kategori berhalaman kaya (Company Profile,
  // Toko Online, Sistem Kasir) menunjuk langsung ke sana supaya
  // ?ref= tidak lewat redirect alamat lama, sisanya
  // /layanan/paketan-jasa/<slug>.
  const HALAMAN_KAYA: Record<string, string> = {
    'company-profile': '/layanan/webapp/company-profile',
    'toko-online': '/layanan/webapp/toko-online',
    'sistem-kasir': '/layanan/webapp/sistem-kasir',
  };
  const url = 'https://www.kasirsolo.com' + (HALAMAN_KAYA[p.slug]
    ?? `/layanan/paketan-jasa/${encodeURIComponent(p.slug)}`);
  const urlRef = kode
    ? `${url}?ref=${encodeURIComponent(kode)}`
    : url;
  const fitur = p.tiers
    .map((t) => `${t.nama} — ${rupiah(t.harga, en)}${t.hari ? (en ? ` (${t.hari} days)` : ` (${t.hari} hari)`) : ''}`)
    .join('||');
  const teksCari = [p.judul, p.judulEn, p.ringkas, p.ringkasEn,
    'paketan jasa layanan jasa service package', hargaMulai,
    ...p.tiers.map((t) => t.nama)].join(' ').toLowerCase();
  const thumbPaket = p.gambarUrl
    ? `<div class="app-thumb"><img src="${esc(p.gambarUrl)}" alt="${esc(judul)}" loading="lazy" /><span class="harga-badge">${esc(hargaMulai)}</span></div>`
    : `<div class="app-thumb" style="background:#f5821f22"><span aria-hidden="true">${IKON_PAKET[p.slug] || '🧰'}</span><span class="harga-badge">${esc(hargaMulai)}</span></div>`;
  return `<article class="app-card paket-card" data-cari="${esc(teksCari)}" data-jenis="layanan" data-status="live">${thumbPaket}<div class="app-card-isi">
    <div class="app-card-top"><h3>${esc(judul)}</h3></div>
    <p class="app-desc">${esc(ringkas)}</p>
    <p class="paket-meta"><span>${p.tiers.length} ${en ? 'package options' : 'pilihan paket'}</span></p>
    <div class="app-aksi"><a class="btn btn-ghost btn-lihat" href="${esc(urlRef)}" target="_blank" rel="noopener">${en ? 'View package' : 'Lihat paket'}</a><button class="btn btn-primary btn-bagikan" type="button" data-penawaran="${esc(url)}" data-nama="${esc(judul)}" data-tagline="${esc(ringkas)}" data-deskripsi="${esc(ringkas)}" data-harga="${esc(hargaMulai)}" data-harga-status="" data-apptype="" data-jenis="layanan" data-fitur="${esc(fitur)}">Kirim Penawaran</button></div></div>
  </article>`;
}

// Data terakhir yang ter-render, supaya ganti bahasa ID⇄EN
// me-render ulang kartu paket (judul/ringkas Inggris dari data)
// tanpa fetch ulang; kartu produk memang satu bahasa dari data.
let dataTerakhir: { produk: ProdukKatalog[]; paket: PaketJasaKatalog[] } | null = null;

function renderGrid(produk: ProdukKatalog[], paket: PaketJasaKatalog[]) {
  const en = currentLang() === 'en';
  const tayang = produk.filter((p) => p.status === 'live' && p.jenisProduk === 'aplikasi');
  const hardware = produk.filter((p) => p.jenisProduk === 'hardware');
  const layanan = produk.filter((p) => p.jenisProduk === 'layanan');
  const pengembangan = produk.filter((p) => p.status !== 'live' && p.jenisProduk === 'aplikasi');
  const seksi = (judul: string, isi: string, jenis: string, kelas = '') => isi
    ? `<div class="katalog-seksi${kelas ? ` ${kelas}` : ''}" data-seksi-jenis="${jenis}"><h3 class="katalog-kategori">${judul}</h3><div class="katalog-grid">${isi}</div></div>` : '';
  // Kategori yang kosong / nonaktif semua di Supabase
  // (keputusan pemilik 2026-12-16): seksinya ikut sembunyi,
  // tidak tampil sebagai seksi kosong. Chip filter kategori
  // yang isinya kosong juga disembunyikan supaya tidak
  // mengarah ke hasil kosong. Begitu ada produk aktif lagi
  // di kategori itu, seksi + chip-nya tampil sendiri. Paketan
  // Jasa ikut kategori layanan untuk chip/filter/pencarian.
  gridEl.innerHTML = seksi('Aplikasi sudah tayang', tayang.map(kartu).join(''), 'aplikasi')
    + seksi('Hardware', hardware.map(kartu).join(''), 'hardware')
    + seksi('Layanan & jasa', layanan.map(kartu).join(''), 'layanan')
    + seksi(en ? 'Service Packages' : 'Paketan Jasa', paket.map(kartuPaket).join(''), 'layanan')
    + seksi('Aplikasi dalam pengembangan', pengembangan.map(kartu).join(''), 'aplikasi', 'katalog-grid-dev');
  document.querySelectorAll<HTMLElement>('[data-filter-jenis]').forEach((chip) => {
    const jenis = chip.dataset.filterJenis || '';
    if (jenis) chip.hidden = !produk.some((p) => p.jenisProduk === jenis)
      && !(jenis === 'layanan' && paket.length > 0);
  });
  stateEl.hidden = true;
  gridEl.hidden = false;
  saringKatalog();
}
window.addEventListener('mks:lang', () => {
  if (dataTerakhir) renderGrid(dataTerakhir.produk, dataTerakhir.paket);
});

// Katalog publik tanpa tab: semua seksi (aplikasi tayang,
// hardware, layanan, paketan jasa, pengembangan) tampil
// berurutan. Tab kategori hanya di katalog mini dashboard
// profil mitra.
async function muat() {
  stateEl.hidden = false;
  gridEl.hidden = true;
  document.getElementById('katalogTools')!.hidden = false;
  document.getElementById('katalogKosong')!.hidden = true;
  stateEl.innerHTML = '<p>Memuat katalog…</p>';
  // Produk dan paketan jasa dimuat bareng; salah satu gagal
  // tidak menjatuhkan yang lain (paketan gagal = seksi sembunyi).
  const [hasilProduk, paket] = await Promise.all([
    ambilKatalog(false).then((r) => r.produk).catch(() => null),
    ambilPaketanJasa(),
  ]);
  const produk = hasilProduk ?? [];
  if (produk.length || paket.length) {
    dataTerakhir = { produk, paket };
    renderGrid(produk, paket);
    return;
  }
  document.getElementById('katalogTools')!.hidden = true;
  stateEl.innerHTML = hasilProduk === null
    ? '<p>Katalog belum bisa dimuat. Periksa koneksimu lalu coba lagi.</p><button class="btn btn-ghost" type="button" id="katalogRetry">Coba lagi</button>'
    : '<p>Belum ada aplikasi yang tayang saat ini.</p><button class="btn btn-ghost" type="button" id="katalogRetry">Coba lagi</button>';
  document.getElementById('katalogRetry')?.addEventListener('click', muat);
}
// Pencarian + filter katalog publik (komponen custom: tombol
// akordeon kategori/status di kanan pencarian, panel chip-nya
// membuka di bawah baris cari; bukan select bawaan). Menyaring
// kartu yang sudah dimuat dari Supabase; seksi tanpa kartu cocok
// disembunyikan, hasil kosong tampil jujur dengan tombol atur
// ulang.
let filterJenis = '';
let filterStatus = '';
// Akordeon per filter: satu panel terbuka pada satu waktu,
// tombolnya menampilkan nilai terpilih (ringkas) dan chevron
// berputar saat panel terbuka.
const akorPasangan = [
  { btn: document.getElementById('akorKategoriBtn'), panel: document.getElementById('akorKategoriPanel'), nilai: document.getElementById('akorKategoriNilai') },
  { btn: document.getElementById('akorStatusBtn'), panel: document.getElementById('akorStatusPanel'), nilai: document.getElementById('akorStatusNilai') },
];
function tutupAkorKatalog(kecuali?: HTMLElement | null) {
  for (const a of akorPasangan) {
    if (a.panel && a.panel !== kecuali) a.panel.hidden = true;
    if (a.btn && a.panel !== kecuali) a.btn.setAttribute('aria-expanded', 'false');
  }
}
for (const a of akorPasangan) {
  a.btn?.addEventListener('click', () => {
    const buka = !!a.panel?.hidden;
    tutupAkorKatalog(buka ? a.panel : null);
    if (a.panel) a.panel.hidden = !buka;
    a.btn?.setAttribute('aria-expanded', String(buka));
  });
}
document.getElementById('katalogTools')?.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') tutupAkorKatalog();
});
function tandaiAkorKatalog(indeks: number, chip: HTMLElement) {
  const a = akorPasangan[indeks];
  if (!a) return;
  if (a.nilai) a.nilai.textContent = chip.dataset.ringkas || chip.textContent?.trim() || 'Semua';
  a.btn?.classList.toggle('terpilih', !!(chip.dataset.filterJenis ?? chip.dataset.filterStatus));
  tutupAkorKatalog();
}
const cariEl = document.getElementById('katalogCari') as HTMLInputElement | null;
function saringKatalog() {
  const kata = (cariEl?.value || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
  const aktif = kata.length > 0 || !!filterJenis || !!filterStatus;
  const kartuSemua = Array.from(gridEl.querySelectorAll<HTMLElement>('.app-card'));
  let tampil = 0;
  for (const el of kartuSemua) {
    const cocok = kata.every((k) => (el.dataset.cari || '').includes(k))
      && (!filterJenis || el.dataset.jenis === filterJenis)
      && (!filterStatus || el.dataset.status === filterStatus);
    el.hidden = !cocok;
    if (cocok) tampil++;
  }
  gridEl.querySelectorAll<HTMLElement>('.katalog-seksi').forEach((seksiEl) => {
    // Seksi tanpa kartu cocok disembunyikan; kategori kosong/
    // nonaktif semua memang tidak dirender sejak awal (muat()).
    seksiEl.hidden = !seksiEl.querySelector('.app-card:not([hidden])');
  });
  const hasilEl = document.getElementById('katalogHasil');
  if (hasilEl) hasilEl.textContent = kartuSemua.length
    ? aktif ? `Menampilkan ${tampil} dari ${kartuSemua.length} produk` : `${kartuSemua.length} produk`
    : '';
  const resetEl = document.getElementById('katalogReset');
  if (resetEl) resetEl.hidden = !aktif;
  const hapusEl = document.getElementById('katalogCariHapus');
  if (hapusEl) hapusEl.hidden = !(cariEl?.value || '');
  const kosongEl = document.getElementById('katalogKosong');
  if (kosongEl) kosongEl.hidden = !(aktif && kartuSemua.length > 0 && tampil === 0);
}
function aturUlangKatalog() {
  if (cariEl) cariEl.value = '';
  filterJenis = '';
  filterStatus = '';
  document.querySelectorAll<HTMLElement>('[data-filter-jenis], [data-filter-status]').forEach((chip) => {
    const nilai = chip.dataset.filterJenis ?? chip.dataset.filterStatus ?? '';
    chip.classList.toggle('active', nilai === '');
    chip.setAttribute('aria-pressed', String(nilai === ''));
  });
  for (const a of akorPasangan) {
    if (a.nilai) a.nilai.textContent = 'Semua';
    a.btn?.classList.remove('terpilih');
  }
  tutupAkorKatalog();
  saringKatalog();
}
cariEl?.addEventListener('input', saringKatalog);
document.getElementById('katalogCariHapus')?.addEventListener('click', () => {
  if (cariEl) { cariEl.value = ''; cariEl.focus(); }
  saringKatalog();
});
document.querySelectorAll<HTMLElement>('[data-filter-jenis]').forEach((chip) =>
  chip.addEventListener('click', () => {
    filterJenis = chip.dataset.filterJenis || '';
    document.querySelectorAll<HTMLElement>('[data-filter-jenis]').forEach((x) => {
      x.classList.toggle('active', x === chip);
      x.setAttribute('aria-pressed', String(x === chip));
    });
    tandaiAkorKatalog(0, chip);
    saringKatalog();
  }));
document.querySelectorAll<HTMLElement>('[data-filter-status]').forEach((chip) =>
  chip.addEventListener('click', () => {
    filterStatus = chip.dataset.filterStatus || '';
    document.querySelectorAll<HTMLElement>('[data-filter-status]').forEach((x) => {
      x.classList.toggle('active', x === chip);
      x.setAttribute('aria-pressed', String(x === chip));
    });
    tandaiAkorKatalog(1, chip);
    saringKatalog();
  }));
document.getElementById('katalogReset')?.addEventListener('click', aturUlangKatalog);
document.getElementById('katalogKosongReset')?.addEventListener('click', aturUlangKatalog);
gridEl.addEventListener('click', async (e) => {
  const b = (e.target as HTMLElement).closest('[data-penawaran]') as HTMLElement | null;
  if (!b) return;
  // Kode penawaran HANYA kode mitra yang login — kode dari URL
  // /r/<kode> adalah kode orang lain, tidak boleh ditempel.
  let kodeSaya = '';
  try { const { ideReferral } = await import('../../../lib/account'); kodeSaya = (await ideReferral())?.code || ''; } catch { /* belum login */ }
  bukaPenawaran({
    name: b.dataset.nama || '',
    tagline: b.dataset.tagline || '',
    description: b.dataset.deskripsi || '',
    priceLabel: b.dataset.harga || null,
    priceStatusLabel: b.dataset.hargaStatus || null,
    url: b.dataset.penawaran!,
    appType: b.dataset.apptype || '',
    features: (b.dataset.fitur || '').split('||').filter(Boolean),
    jenisProduk: b.dataset.jenis || '',
  }, kodeSaya);
});
// Modul request produk/layanan
let reqJenis = 'produk';
document.querySelectorAll('.chip-jenis').forEach((c) => c.addEventListener('click', () => {
  document.querySelectorAll('.chip-jenis').forEach((x) => x.classList.remove('active'));
  c.classList.add('active'); reqJenis = (c as HTMLElement).dataset.jenis!;
}));
document.getElementById('requestBuka')?.addEventListener('click', async () => {
  const f = document.getElementById('requestModal')!; f.hidden = false;
  if (!f.hidden) {
    try {
      const { profil, ideReferral } = await import('../../../lib/account');
      const [pr, ide] = await Promise.all([profil().catch(() => null), ideReferral().catch(() => null)]);
      const nama = pr?.nama || '';
      const wa = pr?.wa || '';
      if (nama) (document.getElementById('reqNama') as HTMLInputElement).value = nama;
      if (wa) (document.getElementById('reqWa') as HTMLInputElement).value = wa;
      if (ide?.code && !kode) kode = ide.code;
    } catch { /* belum login */ }
  }
});
document.getElementById('requestTutup')?.addEventListener('click', () => { document.getElementById('requestModal')!.hidden = true; });
document.getElementById('requestModal')?.addEventListener('click', (e) => { if (e.target === e.currentTarget) (e.currentTarget as HTMLElement).hidden = true; });
document.getElementById('requestForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const status = document.getElementById('reqStatus')!; status.hidden = false;
  const waReq = (document.getElementById('reqWa') as HTMLInputElement).value.replace(/[^0-9]/g, '');
  if (waReq.length < 9 || waReq.length > 15) { status.textContent = 'Nomor WhatsApp belum valid. Periksa lagi ya.'; return; }
  status.textContent = 'Mengirim…';
  const terkirim = await kirimRequestProduk({
    jenis: reqJenis,
    namaKebutuhan: (document.getElementById('reqNamaKebutuhan') as HTMLInputElement).value.trim(),
    cerita: (document.getElementById('reqCerita') as HTMLTextAreaElement).value.trim(),
    nama: (document.getElementById('reqNama') as HTMLInputElement).value.trim(),
    whatsapp: (document.getElementById('reqWa') as HTMLInputElement).value.trim(),
    anggaran: (document.getElementById('reqAnggaran') as HTMLInputElement).value.trim() || null,
    kodeReferral: kode || null,
  });
  if (!terkirim) { status.textContent = 'Request belum terkirim. Coba lagi sebentar lagi ya.'; return; }
  status.textContent = 'Terima kasih! Request kamu tercatat dan akan ditindaklanjuti tim Kasir Solo.';
  (document.getElementById('requestForm') as HTMLFormElement).reset();
});
muat();
