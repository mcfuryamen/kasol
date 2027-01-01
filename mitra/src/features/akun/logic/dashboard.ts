/**
 * Logic Akun — auth, tab dashboard, render Ringkasan/Aplikasi/
 * Katalog mini, modal, dan perakitan kontrol Profil. Markup ada di
 * visual/*.astro + features/profil/visual; data hanya lewat layer data
 * (lib/account, lib/katalog, features/profil/data).
 */
import {
  accountReady, sesiSekarang, masuk, daftar, keluar, profil, ringkasan,
  ideReferral, aplikasiSaya, lisensiSaya, riwayatReferral,
  ajukanPencairanFee, riwayatPencairanFee, pastikanReferral, jadiMitra,
  cabutAksesPerangkat, keluarSemuaPerangkat,
  type ProfilAkun, type IdeReferral, type LisensiAkun,
} from '../../../lib/account';
import { renderAnalitik } from './analitik';
import { ambilKatalog, petaKatalog, labelHargaLisensi, type ProdukKatalog } from '../../../lib/katalog';
import { buatKontrolProfil } from '../../profil/logic/profil';
import { renderPesanan } from '../../pesanan/logic/pesanan';
import { renderBeliLisensi } from '../../lisensi/logic/lisensi';
import { initBantuan } from '../../bantuan/logic/bantuan';
import { bukaPenawaran } from '../../penawaran/logic/penawaran';
import { pasangTombolGoogle, tanganiAwalGoogle, lanjutTautSesudahWa, pasangProfilGoogle } from '../../akun-google/logic/google';
import { formatRupiah } from '../../../data/site';
import { pasangTurnstile } from './turnstile';

const $ = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T | null;
const esc = (s: string) =>
  String(s ?? '').replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const rp = (n: number) => formatRupiah(Number(n || 0));
const tgl = (iso: string) => {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ''
    : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
};

let toastTimer: ReturnType<typeof setTimeout> | undefined;
function toast(pesan: string) {
  const el = $('toast')!;
  el.textContent = pesan;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.hidden = true), 2800);
}
function setMsg(id: string, pesan: string, ok = false) {
  const el = $(id);
  if (!el) return;
  el.textContent = pesan;
  el.className = 'msg ' + (ok ? 'msg-ok' : 'msg-error');
  el.hidden = !pesan;
}

// PIN kotak per digit (Amin, 19 Des 2026): ketik pindah sendiri,
// backspace mundur, paste terisi semua, Enter tetap submit form.
// Nilai gabungan ditulis ke input tersembunyi yang dibaca handler
// Masuk/Daftar. Tepat 6 kotak, PIN maksimal 6 digit (Amin, 19 Des 2026).
document.querySelectorAll<HTMLElement>('[data-pin-kotak]').forEach((wadah) => {
  const target = $<HTMLInputElement>(wadah.dataset.pinKotak || '');
  if (!target) return;
  let tampil = false;
  const kotak = () => [...wadah.querySelectorAll<HTMLInputElement>('input')];
  const sinkron = () => { target.value = kotak().map((k) => k.value).join(''); };
  const buatKotak = () => {
    const k = document.createElement('input');
    k.type = tampil ? 'text' : 'password';
    k.inputMode = 'numeric';
    k.autocomplete = 'one-time-code';
    k.maxLength = 1;
    k.setAttribute('aria-label', 'Digit PIN');
    k.addEventListener('input', () => {
      k.value = k.value.replace(/\D/g, '').slice(-1);
      sinkron();
      const daftar = kotak();
      const i = daftar.indexOf(k);
      if (k.value) kotak()[i + 1]?.focus();
    });
    k.addEventListener('keydown', (e) => {
      const daftar = kotak();
      const i = daftar.indexOf(k);
      if (e.key === 'Backspace' && !k.value && i > 0) {
        e.preventDefault();
        daftar[i - 1].focus();
        daftar[i - 1].value = '';
        sinkron();
      }
      if (e.key === 'ArrowLeft') daftar[i - 1]?.focus();
      if (e.key === 'ArrowRight') daftar[i + 1]?.focus();
    });
    k.addEventListener('paste', (e) => {
      e.preventDefault();
      const teks = (e.clipboardData?.getData('text') || '').replace(/\D/g, '').slice(0, 6);
      if (!teks) return;
      kotak().forEach((b, i) => { b.value = teks[i] || ''; });
      sinkron();
      kotak()[Math.min(teks.length, kotak().length - 1)]?.focus();
    });
    return k;
  };
  for (let i = 0; i < 6; i++) wadah.appendChild(buatKotak());
  const mata = document.querySelector<HTMLButtonElement>(`[data-eye="${target.id}"]`);
  mata?.addEventListener('click', () => {
    tampil = !tampil;
    kotak().forEach((k) => { k.type = tampil ? 'text' : 'password'; });
  });
});

// Tab Masuk / Daftar
function pilihAuthTab(mode: string) {
  document.querySelectorAll('[data-auth-tab]').forEach((b) =>
    b.setAttribute('aria-selected', String((b as HTMLElement).dataset.authTab === mode)));
  $('formMasuk')!.hidden = mode !== 'masuk';
  $('formDaftar')!.hidden = mode !== 'daftar';
  setMsg('authMsg', '');
}
document.querySelectorAll('[data-auth-tab]').forEach((b) =>
  b.addEventListener('click', () => pilihAuthTab((b as HTMLElement).dataset.authTab || 'masuk')));
if (new URLSearchParams(location.search).get('mode') === 'daftar') pilihAuthTab('daftar');

// Modal pola bersama
let modalAktif: HTMLElement | null = null;
function bukaModal(id: string) {
  modalAktif = $(id);
  if (!modalAktif) return;
  modalAktif.hidden = false;
  modalAktif.querySelector<HTMLElement>('input, .modal-footer .btn')?.focus();
}
function tutupModal() {
  if (modalAktif) modalAktif.hidden = true;
  modalAktif = null;
}
document.querySelectorAll('[data-close-modal]').forEach((el) =>
  el.addEventListener('click', tutupModal));
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') tutupModal();
});

// Tab dashboard
document.querySelectorAll('[data-dtab]').forEach((b) =>
  b.addEventListener('click', () => {
    const key = (b as HTMLElement).dataset.dtab;
    document.querySelectorAll('[data-dtab]').forEach((x) =>
      x.setAttribute('aria-selected', String(x === b)));
    document.querySelectorAll('[data-dpanel]').forEach((p) => {
      (p as HTMLElement).hidden = (p as HTMLElement).dataset.dpanel !== key;
    });
    window.scrollTo({ top: 0 });
  }));
// Bantuan statis: pasang accordion/pencarian sejak script dimuat
// (idempoten; dipanggil lagi sesudah login tidak menggandakan).
initBantuan();
// Penghasilan sudah digabung ke Ringkasan: tombol hero membuka
// modal pencairan langsung.
$('btnKeDompet')?.addEventListener('click', () => {
  setMsg('payoutMsg', '');
  renderTier();
  bukaModal('modalPayout');
});

// ── Keadaan dashboard ──────────────────────────────────────────────────
let profilData: ProfilAkun | null = null;
let ideData: IdeReferral | null = null;
let katalogMap = new Map<string, ProdukKatalog>();
let katalogProduk: ProdukKatalog[] | null = null;
let kodeSaya = '';

// Fitur Profil atomic: logic terpisah, data lewat data/profil.ts,
// markup di visual/ProfilPanel.astro. Keadaan tetap milik halaman.
const kontrolProfil = buatKontrolProfil({
  ambilData: () => profilData,
  simpanData: (data) => { profilData = data; },
  setMsg,
});
kontrolProfil.pasang();
const renderProfil = () => kontrolProfil.render();

const tierDariSales = (sales: number) =>
  sales <= 10
    ? { name: 'Bronze', pct: 8, nextAt: 11, nextName: 'Silver' }
    : sales <= 50
      ? { name: 'Silver', pct: 10, nextAt: 51, nextName: 'Gold' }
      : { name: 'Gold', pct: 15, nextAt: null as number | null, nextName: '' };

function renderTierChips(containerId: string, tierName: string) {
  document.querySelectorAll(`#${containerId} .tier-chip`).forEach((c) => {
    const el = c as HTMLElement;
    const aktif = el.dataset.tier === tierName;
    el.classList.toggle('active', aktif);
    el.textContent = (aktif ? '✓ ' : '') + el.dataset.tier;
  });
}

function renderTier() {
  if (!ideData) {
    // RPC fee gagal: tampilkan belum terbaca, jangan mengarang
    // tier Bronze / fee Rp0 seolah data asli.
    $('idTier')!.textContent = 'Tier —';
    $('miniTierChip')!.textContent = '—';
    $('miniTierNote')!.textContent =
      'Data fee belum terbaca dari server. Muat ulang halaman ini untuk mencoba lagi.';
    for (const id of ['statSales', 'statFeeReady', 'payoutAmount'])
      $(id)!.textContent = '—';
    $('miniTierBar')!.style.width = '0%';
    return;
  }
  // Skema bulanan per item: pakai field RPC baru bila server sudah
  // menerapkannya; bila belum, tampilkan data lama apa adanya dan
  // tandai tier bulan ini belum terhubung (jangan mengarang angka).
  const bulanan = ideData?.itemsThisMonth != null;
  const items = bulanan ? (ideData!.itemsThisMonth as number) : (ideData?.sales ?? 0);
  const isMitra = ideData?.isMitra;
  const tier = isMitra === false
    ? { name: 'Bronze', pct: 8, nextAt: null as number | null, nextName: '' }
    : tierDariSales(items);
  const label = `${tier.name} · ${tier.pct}%`;
  $('idTier')!.textContent = 'Tier ' + label;
  $('miniTierChip')!.textContent = label;
  renderTierChips('miniTierChips', tier.name);
  const cair = ideData?.payoutDueDate
    ? ` Cair bulan berikutnya maksimal ${tgl(ideData.payoutDueDate)}.`
    : isMitra === false
      ? ' Cair bulan berikutnya maksimal tanggal 14.'
      : ' Cair bulan berikutnya maksimal tanggal 7.';
  const catatan = !bulanan
    ? `${items} item terverifikasi tercatat. Tier bulanan per item belum terhubung ke server; angka tier di atas mengikuti data server saat ini.`
    : isMitra === false
      ? `${items} item terverifikasi bulan ini. Pengguna biasa tetap Bronze 8% per item; daftar jadi mitra untuk ikut tier Silver/Gold.${cair}`
      : !tier.nextAt
        ? `${items} item terverifikasi bulan ini. Sudah Gold, fee 15% berlaku untuk semua item bulan ini.${cair}`
        : `${items} item terverifikasi bulan ini. ${tier.nextName} mulai ${tier.nextAt} item, masih ${(tier.nextAt as number) - items} lagi; persen final berlaku untuk semua item bulan ini.${cair}`;
  const catatanTes = (ideData?.feeTestThisMonth ?? 0) > 0
    ? `${catatan} Termasuk fee TES ${rp(ideData!.feeTestThisMonth)} yang tidak bisa dicairkan.`
    : catatan;
  $('miniTierNote')!.textContent = catatanTes;
  const persen = !tier.nextAt ? 100 : Math.min(100, Math.round((items / (tier.nextAt as number)) * 100));
  $('miniTierBar')!.style.width = persen + '%';
  $('statSales')!.textContent = String(items);
  $('statFeeReady')!.textContent = rp(ideData?.feeReady ?? 0);
  $('payoutAmount')!.textContent = rp(ideData?.feeReady ?? 0);
}

function renderKode() {
  const link = kodeSaya ? `https://mitra.kasirsolo.com/r/${encodeURIComponent(kodeSaya)}` : '';
  $('ringKode')!.textContent = kodeSaya || '—';
  const a = $<HTMLAnchorElement>('ringLink')!;
  a.textContent = link || 'Kode referral belum aktif';
  a.href = link || '#';
  const share = $<HTMLAnchorElement>('refShareWa')!;
  share.href = link
    ? `https://wa.me/?text=${encodeURIComponent(
        `Halo! Pakai kode referral saya ${kodeSaya} buat beli produk atau jasa Kasir Solo, kamu dapat diskon 5% pembelian pertama. Pilih aplikasinya di ${link} lalu masukkan kodenya di form kode referral aplikasi pilihanmu.`
      )}`
    : '#';
}
document.querySelectorAll('[data-copy-kode]').forEach((b) =>
  b.addEventListener('click', async () => {
    if (!kodeSaya) return;
    try {
      await navigator.clipboard.writeText(kodeSaya);
      toast('Kode referral disalin.');
    } catch {
      toast('Gagal menyalin. Salin manual ya: ' + kodeSaya);
    }
  }));

function renderOrders() {
  const el = $('orderList')!;
  const orders = ideData?.orders ?? [];
  if (!orders.length) {
    el.innerHTML = '<p class="muted">Belum ada item terverifikasi dari kodemu. Bagikan kodemu ke teman yang butuh aplikasi kasir.</p>';
    return;
  }
  const kini = Date.now();
  el.innerHTML = orders
    .map((o) => {
      const status = o.paidAt
        ? '<span class="chip chip-ok">Sudah dibayar</span>'
        : o.readyAt && new Date(o.readyAt).getTime() <= kini
          ? '<span class="chip chip-ok">Siap dicairkan</span>'
          : '<span class="chip">Menunggu jadwal cair</span>';
      return `<div class="row-item">
        <div class="row-main">
          <strong>Produk/Jasa: ${esc(o.blueprint || 'Kasir Solo')}</strong>
          <span>Item ke-${o.saleNo} · ${rp(o.amount)} · tier ${o.tierPct}%${o.verifiedAt ? ' · terverifikasi ' + tgl(o.verifiedAt) : ''}${o.readyAt ? ' · siap ' + tgl(o.readyAt) : ''}</span>
        </div>
        <strong>${rp(o.fee)}</strong>${status}
      </div>`;
    })
    .join('');
}


async function renderPayouts() {
  const rows = await riwayatPencairanFee();
  if (!rows) {
    $('payoutList')!.innerHTML = '<p class="muted">Riwayat pencairan belum bisa dimuat dari server. Muat ulang halaman ini.</p>';
    return;
  }
  const bankTerakhir = rows.find((r) => r.bankInfo); const bankEl = $('payoutBank') as HTMLInputElement; if (bankTerakhir && !bankEl.value) bankEl.value = bankTerakhir.bankInfo;
  const el = $('payoutList')!;
  if (!rows.length) {
    el.innerHTML = '<p class="muted">Belum ada pencairan. Fee siap cair minimal Rp100.000 bisa diajukan dari sini.</p>';
    return;
  }
  const labelStatus = (s: string) =>
    /paid|dibayar|selesai/i.test(s)
      ? '<span class="chip chip-ok">Sudah dibayar</span>'
      : /reject|tolak|gagal/i.test(s)
        ? '<span class="chip">Ditolak</span>'
        : '<span class="chip">Menunggu diproses</span>';
  el.innerHTML = rows
    .map(
      (r) => `<div class="row-item">
        <div class="row-main">
          <strong>${rp(r.amount)}</strong>
          <span>${r.orders ? r.orders + ' pesanan · ' : ''}${esc(r.bankInfo)}${r.createdAt ? ' · ' + tgl(r.createdAt) : ''}${r.note ? ' · ' + esc(r.note) : ''}</span>
        </div>
        ${labelStatus(r.status)}
      </div>`
    )
    .join('');
}


// Katalog mini: semua produk ekosistem (tayang + pengembangan)
// dari katalog Supabase yang sama dengan halaman katalog.
// Tab kategori hanya di katalog mini profil mitra ini (katalog
// publik tanpa tab): Software (aplikasi tayang + pengembangan),
// Hardware, Layanan. Seksi ditandai
// data-mseksi sesuai tab-nya; hanya seksi tab aktif yang tampil,
// tidak numpuk vertikal.
let tabMiniAktif = 'aplikasi';
// Pencarian + filter status katalog mini (tombol ikon 1:1
// akordeon sejajar tab kategori, panelnya membuka di bawah
// baris tab; bukan select bawaan). Saat pencarian/filter aktif, hasil
// dicari di semua kategori (seksi tanpa kartu cocok
// disembunyikan) supaya produk hardware/layanan tetap ketemu
// walau tab Software yang aktif. Klik tab kategori
// mengembalikan tampilan tab itu dan mengosongkan
// pencarian/filter.
let filterMiniStatus = '';
const miniAkorBtn = document.getElementById('miniAkorStatusBtn');
const miniAkorPanel = document.getElementById('miniAkorStatusPanel');
const miniCariBtn = document.getElementById('miniCariBtn');
const miniCariPanel = document.getElementById('miniCariPanel');
const miniCariEl = document.getElementById('miniCari') as HTMLInputElement | null;
function tutupAkorMini() {
  if (miniAkorPanel) miniAkorPanel.hidden = true;
  miniAkorBtn?.setAttribute('aria-expanded', 'false');
}
function tutupCariMini() {
  if (miniCariPanel) miniCariPanel.hidden = true;
  miniCariBtn?.setAttribute('aria-expanded', 'false');
}
// Akordeon: membuka satu panel menutup panel sebelahnya.
miniCariBtn?.addEventListener('click', () => {
  const buka = !!miniCariPanel?.hidden;
  tutupAkorMini();
  if (miniCariPanel) miniCariPanel.hidden = !buka;
  miniCariBtn.setAttribute('aria-expanded', String(buka));
  if (buka) miniCariEl?.focus();
});
miniAkorBtn?.addEventListener('click', () => {
  const buka = !!miniAkorPanel?.hidden;
  tutupCariMini();
  if (miniAkorPanel) miniAkorPanel.hidden = !buka;
  miniAkorBtn.setAttribute('aria-expanded', String(buka));
});
document.getElementById('miniTools')?.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { tutupAkorMini(); tutupCariMini(); }
});
function saringKatalogMini() {
  const kata = (miniCariEl?.value || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
  const aktif = kata.length > 0 || !!filterMiniStatus;
  const wadah = $('katalogMini');
  const kartuSemua = Array.from(wadah?.querySelectorAll<HTMLElement>('.mini-card') || []);
  let tampil = 0;
  for (const el of kartuSemua) {
    const cocok = kata.every((k) => (el.dataset.cari || '').includes(k))
      && (!filterMiniStatus || el.dataset.status === filterMiniStatus);
    el.hidden = !cocok;
    if (cocok) tampil++;
  }
  wadah?.querySelectorAll<HTMLElement>('[data-mseksi]').forEach((seksiEl) => {
    seksiEl.hidden = aktif
      ? !seksiEl.querySelector('.mini-card:not([hidden])')
      : seksiEl.dataset.mseksi !== tabMiniAktif;
  });
  const hasilEl = document.getElementById('miniHasil');
  if (hasilEl) hasilEl.textContent = aktif && kartuSemua.length
    ? `Menampilkan ${tampil} dari ${kartuSemua.length} produk`
    : '';
  const resetEl = document.getElementById('miniReset');
  if (resetEl) resetEl.hidden = !aktif;
  const hapusEl = document.getElementById('miniCariHapus');
  if (hapusEl) hapusEl.hidden = !(miniCariEl?.value || '');
  // Titik penanda di tombol ikon 1:1 saat kata kunci terisi,
  // walau panel pencariannya sedang tertutup.
  miniCariBtn?.classList.toggle('terpilih', !!(miniCariEl?.value || '').trim());
  const kosongEl = document.getElementById('miniKosong');
  if (kosongEl) kosongEl.hidden = !(aktif && kartuSemua.length > 0 && tampil === 0);
}
function aturUlangKatalogMini() {
  if (miniCariEl) miniCariEl.value = '';
  filterMiniStatus = '';
  document.querySelectorAll<HTMLElement>('[data-filter-mini-status]').forEach((chip) => {
    const nilai = chip.dataset.filterMiniStatus || '';
    chip.classList.toggle('active', nilai === '');
    chip.setAttribute('aria-pressed', String(nilai === ''));
  });
  miniAkorBtn?.classList.remove('terpilih');
  tutupAkorMini();
  tutupCariMini();
  saringKatalogMini();
}
function terapkanTabMini(tab: string) {
  tabMiniAktif = tab;
  document.querySelectorAll('[data-mtab]').forEach((b) =>
    b.setAttribute('aria-selected', String((b as HTMLElement).dataset.mtab === tab)));
  aturUlangKatalogMini();
}
document.querySelectorAll('[data-mtab]').forEach((b) =>
  b.addEventListener('click', () => terapkanTabMini((b as HTMLElement).dataset.mtab!)));
miniCariEl?.addEventListener('input', saringKatalogMini);
document.getElementById('miniCariHapus')?.addEventListener('click', () => {
  if (miniCariEl) { miniCariEl.value = ''; miniCariEl.focus(); }
  saringKatalogMini();
});
document.querySelectorAll<HTMLElement>('[data-filter-mini-status]').forEach((chip) =>
  chip.addEventListener('click', () => {
    filterMiniStatus = chip.dataset.filterMiniStatus || '';
    document.querySelectorAll<HTMLElement>('[data-filter-mini-status]').forEach((x) => {
      x.classList.toggle('active', x === chip);
      x.setAttribute('aria-pressed', String(x === chip));
    });
    miniAkorBtn?.classList.toggle('terpilih', !!filterMiniStatus);
    tutupAkorMini();
    saringKatalogMini();
  }));
document.getElementById('miniReset')?.addEventListener('click', aturUlangKatalogMini);
document.getElementById('miniKosongReset')?.addEventListener('click', aturUlangKatalogMini);
function renderKatalogMini() {
  const el = $('katalogMini');
  if (!el) return;
  // Label jumlah dihitung sesudah render dari kartu yang benar-
  // benar tampil (bukan angka terpisah), jadi selalu sama dengan
  // isi katalog Supabase di semua tab Software/Hardware/Layanan.
  $('katalogMiniCount')!.textContent = '—';
  if (!katalogProduk) {
    el.innerHTML = '<p class="muted" style="margin-top:12px">Katalog belum bisa dimuat dari server. Coba muat ulang halaman ini.</p>';
    return;
  }
  if (!katalogProduk.length) {
    $('katalogMiniCount')!.textContent = '0 produk';
    el.innerHTML = '<p class="muted" style="margin-top:12px">Belum ada produk di katalog saat ini.</p>';
    return;
  }
  const kartu = (x: ProdukKatalog) => {
    const tayang = x.status === 'live';
    // Keterangan harga hanya saat sudah tayang (Amin, 19 Des 2026).
    const harga = tayang ? (x.txQuota ? `GRATIS ${x.txQuota} trx/bulan` : x.priceLabel || x.priceStatusLabel || '') : '';
    const namaBersih = x.name.replace(/\s*\(Kasir Solo\)\s*$/i, '');
    const thumb = x.imageUrl
      ? `<span class="mini-thumb"><img src="${esc(x.imageUrl)}" alt="${esc(x.name)}" loading="lazy" /></span>`
      : `<span class="mini-thumb-ph" aria-hidden="true" style="background:${esc(x.color || '#ea522a')}22"><span>${esc(x.icon || x.name.slice(0, 1))}</span></span>`;
    const tombolPenawaran = x.url
      ? `<button class="btn btn-primary" type="button" data-penawaran-mini="${esc(x.url)}" data-nama="${esc(x.name)}" data-tagline="${esc(x.tagline || '')}" data-deskripsi="${esc(x.description || '')}" data-harga="${esc(labelHargaLisensi(x))}" data-harga-status="${esc(x.priceStatusLabel || '')}" data-apptype="${esc(x.appType)}" data-jenis="${esc(x.jenisProduk||'')}" data-fitur="${esc((x.features||[]).slice(0,3).join('||'))}">Kirim Penawaran</button>`
      : '';
    const aksi = !tayang
      ? '<button class="btn btn-ghost" type="button" disabled>Dalam pengembangan</button>'
      : x.cardTemplate === 'etalase'
        ? `<a class="btn btn-ghost" href="${esc(x.url ? (kodeSaya ? x.url + (x.url.includes('?') ? '&' : '?') + 'ref=' + encodeURIComponent(kodeSaya) : x.url) : '/katalog')}" target="_blank" rel="noopener">Lihat blueprint</a>${tombolPenawaran}`
        : x.url
          ? `<a class="btn btn-ghost" href="${esc(kodeSaya ? x.url + (x.url.includes('?') ? '&' : '?') + 'ref=' + encodeURIComponent(kodeSaya) : x.url)}" target="_blank" rel="noopener">Buka aplikasi</a>${tombolPenawaran}`
          : '<button class="btn btn-ghost" type="button" disabled>Belum ada tautan</button>';
    const labelJenis = x.jenisProduk === 'hardware' ? 'hardware' : x.jenisProduk === 'layanan' ? 'layanan jasa' : 'software aplikasi';
    const teksCari = [x.name, x.tagline, x.description, ...(x.features || []), labelJenis, tayang ? 'sudah tayang' : 'dalam pengembangan', harga].join(' ').toLowerCase();
    return `<div class="mini-card" data-cari="${esc(teksCari)}" data-jenis="${esc(x.jenisProduk)}" data-status="${tayang ? 'live' : 'pengembangan'}">${thumb}<strong>${esc(namaBersih)}</strong>${harga ? `<span class="mini-harga">${esc(harga)}</span>` : ''}${aksi}</div>`;
  };
  const sesi = (judul: string, daftar: ProdukKatalog[], tab: string) =>
    daftar.length
      ? `<div data-mseksi="${tab}"><h4 class="mini-sesi">${judul}</h4><div class="katalog-mini">${daftar.map(kartu).join('')}</div></div>`
      : '';
  // Kategori yang kosong / nonaktif semua di Supabase
  // (keputusan pemilik 2026-12-16): seksinya ikut sembunyi dan
  // tab kategorinya juga disembunyikan, tidak tampil sebagai
  // seksi kosong. Begitu ada produk aktif lagi di kategori
  // itu, seksi + tab-nya tampil sendiri.
  el.innerHTML =
    sesi('Aplikasi sudah tayang', katalogProduk.filter((x) => x.status === 'live' && x.jenisProduk === 'aplikasi'), 'aplikasi') +
    sesi('Hardware', katalogProduk.filter((x) => x.jenisProduk === 'hardware'), 'hardware') +
    sesi('Layanan & jasa', katalogProduk.filter((x) => x.jenisProduk === 'layanan'), 'layanan') +
    sesi('Aplikasi dalam pengembangan', katalogProduk.filter((x) => x.status !== 'live' && x.jenisProduk === 'aplikasi'), 'aplikasi');
  document.querySelectorAll<HTMLElement>('[data-mtab]').forEach((tabEl) => {
    tabEl.hidden = !katalogProduk!.some((x) => x.jenisProduk === tabEl.dataset.mtab);
  });
  if (!katalogProduk.some((x) => x.jenisProduk === tabMiniAktif)) {
    tabMiniAktif = katalogProduk[0]!.jenisProduk;
    document.querySelectorAll('[data-mtab]').forEach((b) =>
      b.setAttribute('aria-selected', String((b as HTMLElement).dataset.mtab === tabMiniAktif)));
  }
  $('katalogMiniCount')!.textContent = `${el.querySelectorAll('.mini-card').length} produk`;
  saringKatalogMini();
}
$('katalogMini')?.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest('[data-penawaran-mini]') as HTMLElement | null;
  if (!b) return;
  bukaPenawaran({
    name: b.dataset.nama || '',
    tagline: b.dataset.tagline || '',
    description: b.dataset.deskripsi || '',
    priceLabel: b.dataset.harga || null,
    priceStatusLabel: b.dataset.hargaStatus || null,
    url: b.dataset.penawaranMini!,
    appType: b.dataset.apptype || '',
    features: (b.dataset.fitur || '').split('||').filter(Boolean),
    jenisProduk: b.dataset.jenis || '',
  }, kodeSaya);
});

const labelFallback = (key: string) =>
  key ? key.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : 'Aplikasi Kasir Solo';

// Detail perangkat tampil di modal saja (keputusan pemilik
// 2026-12-16): kartu aplikasi hanya menunjukkan jumlah perangkat +
// tombol Detail; daftar perangkat ada di modalPerangkat. Tidak ada
// tambah perangkat manual — perangkat terhubung otomatis saat
// aplikasi dipakai dengan akun ini; dari modal pemilik bisa mencabut
// akses per perangkat. Seksi diisi ulang tiap renderAplikasi dari
// data lisensi Supabase yang sama, tanpa panggilan data tambahan.
interface SeksiPerangkat { nama: string; lisensi: LisensiAkun[] }
let seksiPerangkat: SeksiPerangkat[] = [];
// Modal detail yang sedang terbuka (nama aplikasi, atau null = semua),
// supaya sesudah cabut akses modal digambar ulang dari data segar.
let detailTerbuka: string | null | undefined = undefined;

const perangkatAktif = (status: string) => /^(active|aktif)$/i.test((status || '').trim());
// Hitungan "terhubung" hanya perangkat aktif; yang dicabut tetap
// tampil di modal berlabel Dicabut supaya riwayatnya terpantau.
const jumlahTerhubung = (lisensi: LisensiAkun[]) =>
  lisensi.reduce((n, l) => n + l.devices.filter((d) => perangkatAktif(d.status)).length, 0);

const labelStatusPerangkat = (status: string) => {
  if (/revoked|dicabut/i.test(status)) return 'Dicabut';
  if (/superseded|inactive|nonaktif/i.test(status)) return 'Nonaktif';
  if (perangkatAktif(status)) return 'Aktif';
  return status || 'Terdaftar';
};

// Sesudah cabut akses (satu perangkat maupun semua): gambar ulang
// kartu + modal dari data segar Supabase; modal tetap terbuka pada
// seksi yang sama.
async function segarkanModalPerangkat() {
  await renderAplikasi();
  if ($('modalPerangkat')!.hidden) return;
  const segar = detailTerbuka == null
    ? seksiPerangkat
    : seksiPerangkat.filter((s) => s.nama === detailTerbuka);
  const total = segar.reduce((n, s) => n + jumlahTerhubung(s.lisensi), 0);
  bukaDetailPerangkat(
    segar,
    detailTerbuka == null
      ? (segar.length ? `${total} perangkat terhubung di ${segar.length} aplikasi` : '')
      : `${detailTerbuka} · ${total} perangkat terhubung`);
}

// Footer modal perangkat: tombol Cabut semua perangkat sejajar
// Tutup (keputusan pemilik 2026-12-16). Yang dicabut hanya
// perangkat AKTIF yang terdaftar di modal yang sedang terbuka
// (per aplikasi bila dibuka dari kartu, semua bila dari tile
// total). Klik pertama masuk keadaan konfirmasi sebaris
// (Ya, cabut semua (N) / Batal), sama seperti cabut per perangkat;
// eksekusinya RPC account_revoke_device yang sama, satu per satu.
function gambarFooterPerangkat(seksi: SeksiPerangkat[], konfirmasi = false) {
  const footer = $('perangkatFooter')!;
  const aktif = seksi.flatMap((s) =>
    s.lisensi.flatMap((l) =>
      l.devices
        .filter((d) => perangkatAktif(d.status))
        .map((d) => ({ licenseId: l.licenseId, deviceCode: d.deviceCode }))));
  if (!konfirmasi) {
    footer.innerHTML = `
      <button class="btn btn-cabut-semua" type="button" id="btnCabutSemuaPerangkat"${aktif.length ? '' : ' disabled'} aria-label="Cabut semua ${aktif.length} perangkat aktif yang terdaftar di modal ini">Cabut semua perangkat</button>
      <button class="btn btn-ghost" type="button" id="btnTutupPerangkat">Tutup</button>`;
    $('btnTutupPerangkat')!.addEventListener('click', tutupModal);
    $('btnCabutSemuaPerangkat')?.addEventListener('click', () =>
      gambarFooterPerangkat(seksi, true));
    return;
  }
  footer.innerHTML = `
    <button class="btn btn-cabut-semua btn-cabut-semua-ya" type="button" id="btnCabutSemuaYa">Ya, cabut semua (${aktif.length})</button>
    <button class="btn btn-ghost" type="button" id="btnCabutSemuaBatal">Batal</button>`;
  const btnYa = $('btnCabutSemuaYa') as HTMLButtonElement;
  const btnBatal = $('btnCabutSemuaBatal') as HTMLButtonElement;
  btnBatal.addEventListener('click', () => gambarFooterPerangkat(seksi));
  btnYa.addEventListener('click', async () => {
    btnYa.disabled = true;
    btnBatal.disabled = true;
    let ok = 0;
    let gagal = 0;
    for (const [i, d] of aktif.entries()) {
      btnYa.textContent = `Mencabut ${i + 1}/${aktif.length}…`;
      const hasil = await cabutAksesPerangkat(d.licenseId, d.deviceCode);
      if (hasil.ok) ok += 1;
      else gagal += 1;
    }
    toast(
      gagal === 0
        ? `Akses ${ok} perangkat dicabut.`
        : ok === 0
          ? 'Akses perangkat gagal dicabut. Coba lagi sebentar.'
          : `${ok} perangkat dicabut, ${gagal} gagal. Coba lagi untuk sisanya.`);
    await segarkanModalPerangkat();
  });
}

function bukaDetailPerangkat(seksi: SeksiPerangkat[], sub: string) {
  const isi = $('perangkatIsi')!;
  $('perangkatSub')!.textContent = sub;
  if (!seksi.length) {
    isi.innerHTML = '<p class="app-dev-kosong">Belum ada perangkat terhubung di akun ini. Perangkat terhubung otomatis saat aplikasi dipakai dengan akun ini.</p>';
  } else {
    isi.innerHTML = seksi.map((s) => `
      <section class="perangkat-seksi">
        ${seksi.length > 1 ? `<h4 class="perangkat-app">${esc(s.nama)}</h4>` : ''}
        ${s.lisensi.length ? s.lisensi.map((l) => `
          <div class="perangkat-lisensi">
            ${l.devices.length ? l.devices.map((d) => {
              const aktif = perangkatAktif(d.status);
              const terakhir = d.lastSeen ? tgl(d.lastSeen) : '';
              const namaPerangkat = d.label || d.deviceCode || 'Perangkat';
              return `<div class="perangkat-row">
                <span class="app-dev-dot${aktif ? ' ok' : ''}" aria-hidden="true"></span>
                <div class="perangkat-id">
                  <strong>${esc(namaPerangkat)}</strong>
                  ${d.label && d.deviceCode ? `<span class="perangkat-kode mono">${esc(d.deviceCode)}</span>` : ''}
                </div>
                <div class="perangkat-meta">
                  <span class="chip${aktif ? ' chip-ok app-chip-ok' : ''}">${esc(labelStatusPerangkat(d.status))}</span>
                  ${terakhir ? `<span class="perangkat-date">Terakhir ${esc(terakhir)}</span>` : ''}
                  ${aktif ? `<span class="perangkat-aksi"><button class="perangkat-cabut" type="button" data-cabut data-lisensi="${esc(l.licenseId)}" data-kode="${esc(d.deviceCode)}" aria-label="Cabut akses perangkat ${esc(namaPerangkat)}">Cabut akses</button></span>` : ''}
                </div>
              </div>`;
            }).join('') : '<p class="app-dev-kosong">Belum ada perangkat terhubung. Perangkat terhubung otomatis saat aplikasi dipakai dengan akun ini.</p>'}
          </div>`).join('') : '<p class="app-dev-kosong">Belum ada lisensi untuk aplikasi ini, jadi belum ada perangkat yang tercatat lewat lisensi. Perangkat terhubung otomatis saat aplikasi dipakai dengan akun ini sesudah lisensinya aktif.</p>'}
      </section>`).join('');
  }
  // Cabut akses per perangkat: konfirmasi sebaris di baris yang sama
  // (komponen custom, bukan dialog bawaan browser), lalu RPC Supabase.
  isi.querySelectorAll<HTMLButtonElement>('[data-cabut]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const aksi = btn.closest('.perangkat-aksi');
      if (!aksi) return;
      aksi.innerHTML = `
        <button class="perangkat-cabut perangkat-cabut-ya" type="button">Ya, cabut</button>
        <button class="perangkat-batal" type="button">Batal</button>`;
      const btnYa = aksi.querySelector<HTMLButtonElement>('.perangkat-cabut-ya')!;
      const btnBatal = aksi.querySelector<HTMLButtonElement>('.perangkat-batal')!;
      btnBatal.addEventListener('click', () => bukaDetailPerangkat(seksi, sub));
      btnYa.addEventListener('click', async () => {
        btnYa.disabled = true;
        btnBatal.disabled = true;
        btnYa.textContent = 'Mencabut…';
        const hasil = await cabutAksesPerangkat(btn.dataset.lisensi || '', btn.dataset.kode || '');
        if (!hasil.ok) {
          toast(hasil.reason || 'Akses perangkat gagal dicabut.');
          bukaDetailPerangkat(seksi, sub);
          return;
        }
        toast('Akses perangkat dicabut.');
        await segarkanModalPerangkat();
      });
    }));
  gambarFooterPerangkat(seksi);
  bukaModal('modalPerangkat');
  // Fokus awal ke Tutup, bukan tombol cabut semua yang destruktif.
  $('btnTutupPerangkat')?.focus();
}

async function renderAplikasi() {
  const [apps, licenses] = await Promise.all([aplikasiSaya(), lisensiSaya()]);
  const el = $('appList')!;
  seksiPerangkat = [];
  if (!apps || !licenses) {
    $('statLisensi')!.textContent = '—';
    $('appCount')!.textContent = '—';
    $('perangkatTotal')!.textContent = '—';
    $('lisensiAktif')!.textContent = '—';
    el.innerHTML = '<p class="app-state">Data aplikasi belum bisa dimuat dari server. Muat ulang halaman ini.</p>';
    return;
  }
  const lisensiAktif = licenses.filter(
    (l) => !l.expired && /active|aktif/i.test(l.status || 'active')
  ).length;
  $('statLisensi')!.textContent = String(lisensiAktif);
  $('lisensiAktif')!.textContent = String(lisensiAktif);
  $('perangkatTotal')!.textContent = String(jumlahTerhubung(licenses));
  const kunci = new Set<string>();
  const baris: string[] = [];

  // Kartu hanya jumlah perangkat + tombol Detail; daftar perangkat
  // dan tombol cabut akses tampil di modal (bukaDetailPerangkat).
  const blokPerangkat = (nama: string, lisensiApp: typeof licenses) => {
    // Selalu tampil walau belum ada lisensi (mis. laundry baru
    // terikat akun): Detail membuka penjelasan jujur, bukan hilang
    // diam-diam (Amin, 19 Des 2026).
    const idx = seksiPerangkat.push({ nama, lisensi: lisensiApp }) - 1;
    const total = jumlahTerhubung(lisensiApp);
    return `<div class="app-devices">
      <span class="app-dev-label">Perangkat terhubung ${total}</span>
      <button class="app-detail" type="button" data-perangkat="${idx}" aria-label="Lihat detail perangkat ${esc(nama)}">Detail perangkat <span aria-hidden="true">›</span></button>
    </div>`;
  };

  const kartu = (isi: {
    nama: string;
    ikon: string;
    chips: string;
    deskripsi: string;
    meta?: string;
    url?: string | null;
    perangkat: string;
  }) => `<article class="app-item">
      <div class="app-item-head">
        <span class="app-ico" aria-hidden="true">${esc(isi.ikon)}</span>
        <div class="app-item-id">
          <div class="app-item-name"><strong>${esc(isi.nama)}</strong>${isi.chips}</div>
        </div>
        ${isi.url
          ? `<a class="btn btn-primary app-buka" href="${esc(isi.url)}" target="_blank" rel="noopener" aria-label="Buka aplikasi ${esc(isi.nama)}">Buka <span aria-hidden="true">↗</span></a>`
          : `<button class="btn btn-primary app-buka app-buka-kosong" type="button" data-buka-kosong="${esc(isi.nama)}" aria-label="Buka aplikasi ${esc(isi.nama)}, tautan belum diisi">Buka <span aria-hidden="true">↗</span></button>`}
      </div>
      ${isi.deskripsi ? `<p class="app-item-desc" title="${esc(isi.deskripsi)}">${esc(isi.deskripsi)}</p>` : ''}
      ${isi.meta ? `<p class="app-item-meta">${isi.meta}</p>` : ''}
      ${isi.perangkat}
    </article>`;

  for (const app of apps) {
    const produk = katalogMap.get(app.appKey) || (app.kodeProduk ? katalogMap.get(app.kodeProduk) : undefined);
    const lisensiApp = licenses.filter(
      (l) => l.appType === app.appKey || (app.kodeProduk && l.kodeProduk === app.kodeProduk)
    );
    lisensiApp.forEach((l) => kunci.add(l.licenseId));
    const nama = produk?.name || app.namaProduk || labelFallback(app.appKey);
    const berlaku = app.expiresAt ? tgl(app.expiresAt) : '';
    baris.push(kartu({
      nama,
      ikon: produk?.icon || app.icon || nama.slice(0, 1),
      chips: [
        app.licenseStatus ? `<span class="chip chip-ok app-chip-ok">${esc(app.licenseStatus)}</span>` : '',
        app.role ? `<span class="chip">${esc(app.role)}</span>` : '',
      ].join(''),
      deskripsi: app.usaha || produk?.description || '',
      meta: berlaku ? `Berlaku s.d. ${esc(berlaku)}` : '',
      url: produk?.url,
      perangkat: blokPerangkat(nama, lisensiApp),
    }));
  }

  for (const l of licenses) {
    if (kunci.has(l.licenseId)) continue;
    const produk = katalogMap.get(l.appType) || (l.kodeProduk ? katalogMap.get(l.kodeProduk) : undefined);
    const nama = produk?.name || labelFallback(l.appType);
    baris.push(kartu({
      nama,
      ikon: produk?.icon || nama.slice(0, 1),
      chips: l.expired
        ? '<span class="chip app-chip-err">Berakhir</span>'
        : '<span class="chip chip-ok app-chip-ok">Aktif</span>',
      deskripsi: produk?.description || '',
      meta: `Lisensi ${l.expired ? 'sudah berakhir' : 'aktif'} · menempel ke akun, tanpa batas perangkat.`,
      url: produk?.url,
      perangkat: blokPerangkat(nama, [l]),
    }));
  }

  $('appCount')!.textContent = `${baris.length} aplikasi`;
  el.innerHTML = baris.length
    ? baris.join('')
    : '<div class="app-state"><p>Belum ada aplikasi di akun ini. Lihat katalog untuk memilih aplikasi yang sudah tayang.</p><a class="btn btn-primary" href="/katalog">Lihat katalog</a></div>';

  el.querySelectorAll<HTMLButtonElement>('[data-perangkat]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const seksi = seksiPerangkat[Number(btn.dataset.perangkat)];
      if (!seksi) return;
      detailTerbuka = seksi.nama;
      const total = jumlahTerhubung(seksi.lisensi);
      bukaDetailPerangkat([seksi], `${seksi.nama} · ${total} perangkat terhubung`);
    }));
  // Tombol Buka ada di semua kartu (keputusan pemilik 2026-12-16);
  // URL-nya dari Supabase (products.store_url/app_links/vercel_url
  // lewat lib/katalog). Yang belum diisi di Control tidak dikarang:
  // tombolnya memberi tahu, dan otomatis aktif begitu URL terisi.
  el.querySelectorAll<HTMLButtonElement>('[data-buka-kosong]').forEach((btn) =>
    btn.addEventListener('click', () =>
      toast(`Tautan ${btn.dataset.bukaKosong || 'aplikasi ini'} belum diisi di Control. Isi URL produknya supaya tombol Buka aktif.`)));
}
$('btnPerangkatSemua')?.addEventListener('click', () => {
  detailTerbuka = null;
  const total = seksiPerangkat.reduce((n, s) => n + jumlahTerhubung(s.lisensi), 0);
  bukaDetailPerangkat(
    seksiPerangkat,
    seksiPerangkat.length
      ? `${total} perangkat terhubung di ${seksiPerangkat.length} aplikasi`
      : '');
});

async function muatDashboard() {
  document.body.classList.add('logged-in');
  $('authWrap')!.hidden = true;
  $('dash')!.hidden = false;

  void pasangProfilGoogle({ setMsg, muatDashboard, toast });
  await pastikanReferral().catch(() => null);
  const [p, ring, ide, katalog, riwayat] = await Promise.all([
    profil(),
    ringkasan(),
    ideReferral(),
    ambilKatalog(false).catch(() => null),
    riwayatReferral(10),
  ]);
  profilData = p;
  ideData = ide;
  katalogMap = petaKatalog(katalog?.produk ?? []);
  katalogProduk = katalog ? katalog.produk : null;
  kodeSaya = ide?.code || p?.mitra?.code || '';
  if (!p?.mitra && !kodeSaya) {
    const gabung = await jadiMitra({});
    if (gabung.ok && gabung.code) kodeSaya = gabung.code;
  }
  $('statReferral')!.textContent = String(Math.max(ring?.referrals ?? 0, ide?.orders?.length ?? 0, ide?.itemsThisMonth ?? 0));
  $('heroSaldo')!.textContent = ring ? rp(ring.rupiahBalance) : '—';
  renderProfil();
  renderKatalogMini();
  renderKode();
  renderTier();
  renderOrders();
  renderAnalitik(ide, ring, riwayat);
  void renderPayouts();
  void renderAplikasi();
  void renderPesanan();
  void renderBeliLisensi();
  initBantuan();
  // Tautan dalam dari toko hardware Company: /akun?tab=pesanan membuka
  // langsung riwayat pesanan sesudah sesi login terbaca.
  const tabMentah = new URLSearchParams(location.search).get('tab');
  // Aplikasiku sudah digabung ke Pesananku dan Penghasilan ke
  // Ringkasan; tautan lama tetap mendarat.
  const tabDiminta = tabMentah === 'aplikasi' ? 'pesanan'
    : tabMentah === 'penghasilan' ? 'ringkasan' : tabMentah;
  if (tabDiminta && tabDiminta !== 'ringkasan') {
    document.querySelector<HTMLElement>(`[data-dtab="${tabDiminta}"]`)?.click();
  }
}

// Penyimpanan sesi: nomor terakhir diingat, sesi login tetap tersimpan sampai Keluar.
try { const waTerakhir = localStorage.getItem('kasol-wa-terakhir'); if (waTerakhir) ($('masukWa') as HTMLInputElement).value = waTerakhir; } catch {}
// ── Masuk / Daftar ─────────────────────────────────────────────────────
// Widget Turnstile per form (CAPTCHA satu pintu): token segar tiap
// percobaan, widget di-reset sesudah tiap percobaan masuk/daftar.
// Kirim ditahan dengan pesan jelas selama widget masih menyiapkan
// token; widget gagal dimuat tidak mengunci form (tanpa token login
// lama jalan selama CAPTCHA dashboard mati). Login Google tidak
// memakai widget.
const turnstileMasuk = pasangTurnstile($('turnstileMasuk'), $('turnstileMasukNote'));
const turnstileDaftar = pasangTurnstile($('turnstileDaftar'), $('turnstileDaftarNote'));
// Satu percobaan auth pada satu waktu untuk KEDUA form: Masuk yang
// sedang berjalan tidak boleh dibarengi Daftar sesudah pindah tab
// (balapan sesi/daftar), begitu juga sebaliknya. Submit form lain
// ditahan pesan jelas; tombol kedua form dinonaktifkan selama
// percobaan berjalan. Widget yang di-reset di finally tetap hanya
// widget form yang mengirim.
let authPending: 'masuk' | 'daftar' | null = null;
const tombolAuth = () =>
  document.querySelectorAll<HTMLButtonElement>(
    '#formMasuk button[type="submit"], #formDaftar button[type="submit"]');
function authSedangBerjalan(mode: 'masuk' | 'daftar'): boolean {
  if (!authPending) return false;
  if (authPending !== mode) {
    setMsg('authMsg', authPending === 'masuk'
      ? 'Percobaan masuk sedang diproses. Tunggu sampai selesai dulu, lalu coba daftar lagi ya.'
      : 'Pendaftaran sedang diproses. Tunggu sampai selesai dulu, lalu coba masuk lagi ya.');
  }
  return true;
}
function mulaiAuth(mode: 'masuk' | 'daftar') {
  authPending = mode;
  tombolAuth().forEach((b) => { b.disabled = true; });
  setMsg('authMsg', '');
}
function selesaiAuth(mode: 'masuk' | 'daftar') {
  if (authPending === mode) authPending = null;
  tombolAuth().forEach((b) => { b.disabled = false; });
}

$('formMasuk')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (authSedangBerjalan('masuk')) return;
  if (turnstileMasuk.status() === 'memuat') {
    setMsg('authMsg', 'Verifikasi keamanan masih disiapkan. Tunggu sebentar, lalu tekan Masuk lagi ya.');
    return;
  }
  mulaiAuth('masuk');
  try {
    const hasil = await masuk(
      ($('masukWa') as HTMLInputElement).value,
      ($('masukPin') as HTMLInputElement).value,
      turnstileMasuk.token() || undefined
    );
    if (!hasil.ok) {
      setMsg('authMsg', hasil.reason || 'Nomor WhatsApp atau PIN tidak valid.');
      return;
    }
    try { localStorage.setItem('kasol-wa-terakhir', ($('masukWa') as HTMLInputElement).value); } catch {}
    // Google belum tertaut menunggu bukti WA: tautkan sekarang.
    if (await lanjutTautSesudahWa({ setMsg, muatDashboard, toast })) return;
    await muatDashboard();
  } finally {
    // Token sekali pakai: buang + ambil segar untuk percobaan berikut.
    turnstileMasuk.reset();
    selesaiAuth('masuk');
  }
});

$('formDaftar')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (authSedangBerjalan('daftar')) return;
  const nama = ($('daftarNama') as HTMLInputElement).value.trim();
  const wa = ($('daftarWa') as HTMLInputElement).value;
  const pin = ($('daftarPin') as HTMLInputElement).value;
  const pin2 = ($('daftarPin2') as HTMLInputElement).value;
  if (pin !== pin2) {
    setMsg('authMsg', 'PIN dan ulangan PIN belum sama.');
    return;
  }
  if (turnstileDaftar.status() === 'memuat') {
    setMsg('authMsg', 'Verifikasi keamanan masih disiapkan. Tunggu sebentar, lalu tekan Buat akun lagi ya.');
    return;
  }
  mulaiAuth('daftar');
  try {
    const hasil = await daftar({ wa, pin, nama, captchaToken: turnstileDaftar.token() || undefined });
    if (!hasil.ok) {
      setMsg('authMsg', hasil.reason || 'Pendaftaran gagal. Coba lagi sebentar.');
      return;
    }
    toast('Akun dibuat. Selamat datang!');
    if (await lanjutTautSesudahWa({ setMsg, muatDashboard, toast })) return;
    await muatDashboard();
  } finally {
    // Token sekali pakai: buang + ambil segar untuk percobaan berikut.
    turnstileDaftar.reset();
    selesaiAuth('daftar');
  }
});

$('btnKeluar')?.addEventListener('click', () => {
  // Keluar tidak boleh menggantung (19 Des 2026, dua kali loading
  // terus di Ruang): tampilkan form Masuk SEKARANG, signOut jalan
  // di belakang. Reload/navigasi di Ruang bisa tertahan penjaga.
  try { localStorage.removeItem('ksr_account_session'); } catch { /* abaikan */ }
  void keluar();
  document.body.classList.remove('logged-in');
  $('dash')!.hidden = true;
  $('authWrap')!.hidden = false;
  window.scrollTo({ top: 0 });
  toast('Sudah keluar. Sampai jumpa!');
});

// ── Pencairan fee ──────────────────────────────────────────────────────
$('btnAjukanPayout')?.addEventListener('click', async () => {
  const btn = $('btnAjukanPayout') as HTMLButtonElement;
  btn.disabled = true;
  setMsg('payoutMsg', '');
  const hasil = await ajukanPencairanFee(($('payoutBank') as HTMLInputElement).value);
  btn.disabled = false;
  if (!hasil.ok) {
    setMsg('payoutMsg', hasil.reason || 'Pengajuan belum bisa diproses.');
    return;
  }
  tutupModal();
  toast(`Pengajuan pencairan ${rp(hasil.amount ?? 0)} terkirim.`);
  ideData = await ideReferral();
  renderTier();
  renderOrders();
  void renderPayouts();
});

$('btnKeluarSemua')?.addEventListener('click', () => {
  setMsg('keluarSemuaMsg', '');
  bukaModal('modalKeluarSemua');
});
$('btnKonfirmasiKeluarSemua')?.addEventListener('click', async () => {
  const btn = $('btnKonfirmasiKeluarSemua') as HTMLButtonElement;
  btn.disabled = true;
  const hasil = await keluarSemuaPerangkat();
  btn.disabled = false;
  if (!hasil.ok) {
    setMsg('keluarSemuaMsg', hasil.reason || 'Gagal keluar dari semua perangkat.');
    return;
  }
  try { localStorage.removeItem('ksr_account_session'); } catch { /* abaikan */ }
  document.body.classList.remove('logged-in');
  $('dash')!.hidden = true;
  $('authWrap')!.hidden = false;
  window.scrollTo({ top: 0 });
});

// ── Mulai ──────────────────────────────────────────────────────────────
pasangTombolGoogle({ setMsg, muatDashboard, toast });
void pasangProfilGoogle({ setMsg, muatDashboard, toast });
(async () => {
  if (!accountReady) {
    setMsg('authMsg', 'Akun belum tersedia di server ini. Hubungi admin.');
    return;
  }
  // Callback/sesi Google ditangani dulu: belum tertaut tidak boleh
  // langsung masuk dashboard.
  if (await tanganiAwalGoogle({ setMsg, muatDashboard, toast })) return;
  const kodeGalat = new URLSearchParams(location.search).get('error_code');
  if (kodeGalat) {
    setMsg('authMsg', kodeGalat === 'signup_disabled'
      ? 'Masuk Google ditolak server (signup_disabled). Coba lagi ya, atau masuk WhatsApp + PIN dulu.'
      : `Masuk Google gagal (${kodeGalat}). Masuk WhatsApp + PIN dulu ya.`);
  }
  const sesi = await sesiSekarang();
  if (sesi) await muatDashboard();
})();
