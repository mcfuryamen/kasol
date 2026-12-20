/**
 * Logic Beli Lisensi — merangkai katalog + paket lisensi + saldo
 * fee + pesanan ke visual/BeliLisensiPanel. Paket diturunkan dari
 * products.license_price_annual/license_price_lifetime (null =
 * paket tidak dijual; dua-duanya null = belum dijual) — tidak
 * hardcode; harga otoritatif tetap dari server saat pesanan
 * dibuat (RPC membaca kolom produk sesuai kunci paket).
 */
import { ambilKatalog, type ProdukKatalog } from '../../../lib/katalog';
import { ideReferral } from '../../../lib/account';
import { formatRupiah } from '../../../data/site';
import {
  buatPesananLisensi, instruksiBayarLisensi, paketDariProduk,
  pesananLisensiSaya, unggahBuktiLisensi,
  type InstruksiBayar, type PaketLisensi,
} from '../data/lisensi';

const $ = (id: string) => document.getElementById(id);
const esc = (s: string) =>
  String(s ?? '').replace(/[&<>"]/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

const LABEL_STATUS: Record<string, string> = {
  menunggu_bayar: 'Menunggu pembayaran',
  menunggu_verifikasi: 'Menunggu verifikasi admin',
  lunas: 'Lunas',
  aktif: 'Lisensi aktif',
  ditolak: 'Ditolak',
  batal: 'Batal',
};

let produkTerpilih: ProdukKatalog | null = null;
let paketTerpilih: PaketLisensi | null = null;
let metode: 'saldo_fee' | 'transfer_manual' = 'saldo_fee';
let saldoFee = 0;
let terpasang = false;
let transferAktif: { orderId: string; proofPrefix: string; payable: number; uniqueCode: number | null } | null = null;

function tampilkanTransfer(instruksi: InstruksiBayar | null) {
  const box = $('lisensiTransfer');
  const isi = $('lisensiTransferIsi');
  if (!box || !isi || !transferAktif) return;
  box.hidden = false;
  const tujuan = !instruksi || !instruksi.tersedia
    ? '<p class="muted">Tujuan bayar belum tersedia di server — hubungi admin Kasir Solo sebelum transfer, jangan transfer ke rekening lain.</p>'
    : [
        instruksi.qrisUrl ? `<img class="lisensi-qris" src="${esc(instruksi.qrisUrl)}" alt="QRIS Kasir Solo" />` : '',
        instruksi.bank
          ? `<span>Transfer ke <strong>${esc(instruksi.bank.nama)}</strong> <span class="mono">${esc(instruksi.bank.nomor)}</span> a.n. ${esc(instruksi.bank.atasNama)}</span>`
          : '',
      ].join('');
  isi.innerHTML = `<div class="lisensi-transfer-isi">
    <span>Transfer persis sejumlah ini (sudah termasuk kode unik):</span>
    <span class="lisensi-nominal">${formatRupiah(transferAktif.payable)}</span>
    ${transferAktif.uniqueCode ? `<span class="muted">Kode unik ${transferAktif.uniqueCode} — nominal persis supaya pembayaranmu cepat dikenali.</span>` : ''}
    ${tujuan}
    <span class="muted">Sesudah transfer, unggah buktinya di bawah ini. Admin memverifikasi, lalu lisensinya aktif di akun ini.</span>
  </div>`;
  box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function paketProduk(p: ProdukKatalog): PaketLisensi[] {
  return paketDariProduk(p);
}

function bisaDibeli(p: ProdukKatalog): boolean {
  return p.jenisProduk === 'aplikasi' && p.status === 'live'
    && paketProduk(p).length > 0;
}

function alasanTidakBisa(p: ProdukKatalog): string {
  if (p.status !== 'live') return 'Masih dalam pengembangan — belum dijual';
  return 'Harga paket lisensi belum ditetapkan — belum dijual';
}

function labelDurasi(pk: PaketLisensi): string {
  return pk.licenseMonths === null ? 'Seumur hidup' : `${pk.licenseMonths} bulan`;
}

function renderPaket() {
  const box = $('lisensiPaket');
  if (!box || !produkTerpilih) return;
  const daftar = paketProduk(produkTerpilih);
  if (!paketTerpilih || !daftar.some((pk) => pk.key === paketTerpilih!.key)) {
    paketTerpilih = daftar[0] ?? null;
  }
  box.innerHTML = daftar.map((pk) => `
    <button class="lisensi-paket-btn" type="button" role="radio"
      aria-checked="${String(pk.key === paketTerpilih?.key)}"
      data-paket="${esc(pk.key)}">
      <strong>${esc(pk.label)}</strong>
      <span>${esc(labelDurasi(pk))}</span>
      <span class="lisensi-paket-harga">${formatRupiah(pk.priceAmount)}</span>
    </button>`).join('');
  box.querySelectorAll<HTMLButtonElement>('[data-paket]').forEach((btn) =>
    btn.addEventListener('click', () => {
      paketTerpilih = daftar.find((pk) => pk.key === btn.dataset.paket) ?? null;
      renderPaket();
      segarkanCheckout();
    }));
}

function segarkanCheckout() {
  const box = $('lisensiCheckout');
  if (!box || !produkTerpilih) return;
  box.hidden = false;
  renderPaket();
  const harga = paketTerpilih?.priceAmount ?? 0;
  $('lisensiRingkasan')!.innerHTML = paketTerpilih
    ? `<span>Lisensi <strong>${esc(produkTerpilih.name)}</strong> paket <strong>${esc(paketTerpilih.label)}</strong>${paketTerpilih.label.toLowerCase().includes(labelDurasi(paketTerpilih).toLowerCase()) ? '' : ` (${esc(labelDurasi(paketTerpilih))})`} untuk akun ini</span>` +
      `<strong>${formatRupiah(harga)}</strong>`
    : '<span>Paket lisensi aplikasi ini belum ditetapkan — belum dijual.</span>';
  const kurang = harga - saldoFee;
  $('lisensiSaldoInfo')!.textContent =
    kurang > 0
      ? `Saldo ${formatRupiah(saldoFee)} — kurang ${formatRupiah(kurang)}`
      : `Saldo ${formatRupiah(saldoFee)} — cukup`;
  const bayar = $('lisensiBayar') as HTMLButtonElement;
  const saldoKurang = metode === 'saldo_fee' && kurang > 0;
  bayar.disabled = saldoKurang || !paketTerpilih;
  bayar.textContent = metode === 'saldo_fee'
    ? (saldoKurang ? `Saldo kurang ${formatRupiah(kurang)}` : 'Bayar pakai saldo fee')
    : 'Buat pesanan transfer';
  document.querySelectorAll<HTMLElement>('[data-metode]').forEach((b) =>
    b.setAttribute('aria-checked', String(b.dataset.metode === metode)));
}

async function renderOrders() {
  const el = $('lisensiOrders');
  if (!el) return;
  const orders = await pesananLisensiSaya();
  if (!orders) {
    el.innerHTML = '<p class="muted">Pesanan lisensi belum bisa dimuat — modulnya belum aktif di server.</p>';
    return;
  }
  if (!orders.length) {
    el.innerHTML = '<p class="muted">Belum ada pesanan lisensi di akun ini.</p>';
    return;
  }
  el.innerHTML = orders.map((o) => `
    <article class="lisensi-order">
      <div class="lisensi-order-head">
        <strong>${esc(o.productName)}</strong>
        <span class="pesanan-status">${esc(LABEL_STATUS[o.status] || o.status)}</span>
      </div>
      <span>${o.packageLabel ? `Paket ${esc(o.packageLabel)} · ` : ''}${o.method === 'saldo_fee' ? 'Saldo fee' : 'Transfer manual'} · ${formatRupiah(o.payableAmount)}${o.uniqueCode ? ` (termasuk kode unik ${o.uniqueCode})` : ''}${o.packageKey === 'seumur_hidup' || o.licenseMonths === null ? ' · seumur hidup' : o.licenseMonths ? ` · ${o.licenseMonths} bulan` : ''}</span>
      ${o.status === 'aktif' ? '<span class="muted">Lisensinya terbaca di tab Aplikasi dan di aplikasi terkait.</span>' : ''}
      ${o.status === 'ditolak' && o.rejectNote ? `<span class="muted">Alasan: ${esc(o.rejectNote)}</span>` : ''}
      ${o.method === 'transfer_manual' && (o.status === 'menunggu_bayar' || o.status === 'ditolak')
        ? `<button class="btn btn-ghost lisensi-order-aksi" type="button" data-bayar-lisensi="${esc(o.id)}" data-prefix="${esc(o.proofPrefix)}" data-payable="${o.payableAmount}" data-unik="${o.uniqueCode ?? ''}">Bayar &amp; unggah bukti</button>` : ''}
    </article>`).join('');
  el.querySelectorAll<HTMLButtonElement>('[data-bayar-lisensi]').forEach((btn) =>
    btn.addEventListener('click', async () => {
      transferAktif = {
        orderId: btn.dataset.bayarLisensi || '',
        proofPrefix: btn.dataset.prefix || '',
        payable: Number(btn.dataset.payable || 0),
        uniqueCode: btn.dataset.unik ? Number(btn.dataset.unik) : null,
      };
      tampilkanTransfer(await instruksiBayarLisensi());
    }));
}

export async function renderBeliLisensi(): Promise<void> {
  const list = $('lisensiList');
  if (!list) return;
  const [katalog, referral] = await Promise.all([
    ambilKatalog(false).catch(() => null),
    ideReferral().catch(() => null),
  ]);
  // Saldo fee yang boleh dipakai beli lisensi = balance_for_license
  // (fee siap cair), BUKAN rupiah_balance dompet poin di ringkasan —
  // dua saldo itu konsep berbeda dan server memotong yang ini.
  saldoFee = referral?.balanceForLicense ?? referral?.feeReady ?? 0;
  $('lisensiSaldoChip')!.textContent = `Saldo fee ${formatRupiah(saldoFee)}`;
  const apps = (katalog?.produk ?? []).filter((p) => p.jenisProduk === 'aplikasi');
  if (!apps.length) {
    list.innerHTML = '<p class="muted">Katalog aplikasi belum bisa dimuat. Muat ulang halaman ini.</p>';
  } else {
    list.innerHTML = apps.map((p) => {
      const bisa = bisaDibeli(p);
      return `<button class="lisensi-app" type="button" role="option"
        aria-selected="false" data-lisensi-app="${esc(p.appType)}" ${bisa ? '' : 'disabled'}>
        <span class="lisensi-app-ico" aria-hidden="true">${esc(p.icon || p.name.slice(0, 1))}</span>
        <span class="lisensi-app-id">
          <strong>${esc(p.name)}</strong>
          <span>${bisa ? `Paket ${paketProduk(p).map((pk) => esc(pk.label)).join(' · ')}` : esc(alasanTidakBisa(p))}</span>
        </span>
        <span class="lisensi-app-harga">${bisa ? `mulai ${formatRupiah(Math.min(...paketProduk(p).map((pk) => pk.priceAmount)))}` : '—'}</span>
      </button>`;
    }).join('');
    list.querySelectorAll<HTMLButtonElement>('[data-lisensi-app]').forEach((btn) =>
      btn.addEventListener('click', () => {
        produkTerpilih = apps.find((p) => p.appType === btn.dataset.lisensiApp) ?? null;
        paketTerpilih = null;
        list.querySelectorAll('[data-lisensi-app]').forEach((b) =>
          b.setAttribute('aria-selected', String(b === btn)));
        $('lisensiStatus')!.textContent = '';
        segarkanCheckout();
      }));
  }
  void renderOrders();

  if (terpasang) { segarkanCheckout(); return; }
  terpasang = true;
  document.querySelectorAll<HTMLElement>('[data-metode]').forEach((b) =>
    b.addEventListener('click', () => {
      metode = b.dataset.metode as typeof metode;
      segarkanCheckout();
    }));
  const fileEl = $('lisensiBuktiFile') as HTMLInputElement | null;
  const kirimEl = $('lisensiBuktiKirim') as HTMLButtonElement | null;
  fileEl?.addEventListener('change', () => {
    const file = fileEl.files?.[0];
    const preview = $('lisensiBuktiPreview') as HTMLImageElement | null;
    const st = $('lisensiBuktiStatus')!;
    if (preview) preview.hidden = true;
    if (kirimEl) kirimEl.disabled = true;
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      st.className = 'lisensi-status err';
      st.textContent = 'Bukti harus gambar JPG, PNG, atau WEBP.';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      st.className = 'lisensi-status err';
      st.textContent = 'Bukti maksimal 5 MB. Kecilkan dulu gambarnya ya.';
      return;
    }
    st.className = 'lisensi-status';
    st.textContent = `Bukti dipilih: ${file.name}`;
    if (preview) { preview.src = URL.createObjectURL(file); preview.hidden = false; }
    if (kirimEl) kirimEl.disabled = false;
  });
  kirimEl?.addEventListener('click', async () => {
    const file = fileEl?.files?.[0];
    const st = $('lisensiBuktiStatus')!;
    if (!file || !transferAktif) return;
    kirimEl.disabled = true;
    st.className = 'lisensi-status';
    st.textContent = 'Mengunggah bukti…';
    const hasil = await unggahBuktiLisensi(transferAktif.orderId, transferAktif.proofPrefix, file);
    if (!hasil.ok) {
      st.className = 'lisensi-status err';
      st.textContent = hasil.reason || 'Bukti gagal dikirim.';
      kirimEl.disabled = false;
      return;
    }
    st.textContent = 'Bukti terkirim — pesananmu menunggu verifikasi admin. Lisensinya aktif sesudah terverifikasi.';
    void renderOrders();
  });
  $('lisensiBayar')?.addEventListener('click', async () => {
    if (!produkTerpilih || !paketTerpilih) return;
    const status = $('lisensiStatus')!;
    const bayar = $('lisensiBayar') as HTMLButtonElement;
    bayar.disabled = true;
    status.className = 'lisensi-status';
    status.textContent = 'Membuat pesanan…';
    const kode = ($('lisensiKode') as HTMLInputElement)?.value.trim() || '';
    const hasil = await buatPesananLisensi({
      productId: produkTerpilih.id,
      packageKey: paketTerpilih.key,
      method: metode,
      referralCode: kode || undefined,
    });
    if (!hasil.ok) {
      status.className = 'lisensi-status err';
      status.textContent = hasil.reason || 'Pesanan gagal dibuat.';
      segarkanCheckout();
      return;
    }
    if (metode === 'saldo_fee') {
      status.textContent = 'Berhasil — lisensinya aktif dan terbaca di tab Aplikasi.';
    } else {
      status.textContent = 'Pesanan dibuat — selesaikan transfernya di panel di bawah ini.';
      transferAktif = {
        orderId: hasil.orderId || '',
        proofPrefix: hasil.proofPrefix || '',
        payable: hasil.payableAmount || 0,
        uniqueCode: hasil.uniqueCode ?? null,
      };
      tampilkanTransfer(hasil.instruksi ?? (await instruksiBayarLisensi()));
    }
    void renderOrders();
    segarkanCheckout();
  });
}
