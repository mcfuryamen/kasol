/**
 * Logic Pesanan — merangkai data/pesanan.ts ke visual/PesananPanel.
 * Garansi dihitung dari snapshot garansi_bulan per item + tanggal
 * pesanan selesai/dikirim dari server; kalau snapshotnya tidak ada,
 * ditampilkan apa adanya tanpa mengarang masa garansi.
 */
import { pesananHardwareSaya, type PesananHardware } from '../data/pesanan';
import { formatRupiah } from '../../../data/site';

const esc = (s: string) =>
  String(s ?? '').replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const tgl = (iso: string) => {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ''
    : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
};

const LABEL_STATUS: Record<string, string> = {
  menunggu_bayar: 'Menunggu pembayaran',
  menunggu_verifikasi: 'Menunggu verifikasi',
  terverifikasi: 'Terverifikasi',
  dikemas: 'Dikemas',
  dikirim: 'Dikirim',
  selesai: 'Selesai',
  batal: 'Batal',
};

function garansiSampai(p: PesananHardware, garansiBulan: number): string {
  const mulai = p.completedAt || p.shippedAt;
  if (!mulai || garansiBulan <= 0) return '';
  const d = new Date(mulai);
  if (Number.isNaN(d.getTime())) return '';
  d.setMonth(d.getMonth() + garansiBulan);
  return tgl(d.toISOString());
}

function kartuPesanan(p: PesananHardware): string {
  const produk = p.items.map((it) => {
    const sampai = garansiSampai(p, it.garansiBulan);
    const garansi = it.garansiBulan > 0
      ? `Garansi ${it.garansiBulan} bulan${sampai ? `, berlaku sampai ${sampai}` : ''}`
      : 'Garansi tercatat di akun ini';
    const serial = it.serials.length ? ` · Seri ${esc(it.serials.join(', '))}` : '';
    return `<li><span>${esc(it.label)} × ${it.qty}<br><span class="pesanan-garansi">${esc(garansi)}${serial}</span></span><span>${formatRupiah(it.unitPrice * it.qty)}</span></li>`;
  }).join('');
  const resi = p.shippingResi
    ? `<p class="pesanan-resi">Pengiriman${p.shippingCourier ? ` ${esc(p.shippingCourier)}` : ''} · Resi <strong>${esc(p.shippingResi)}</strong></p>`
    : '';
  const diskon = p.discountAmount > 0
    ? `<div class="pesanan-total"><span>Diskon${p.referralCode ? ` kode ${esc(p.referralCode)}` : ''}${p.promoCode ? ` promo ${esc(p.promoCode)}` : ''}</span><span>−${formatRupiah(p.discountAmount)}</span></div>`
    : '';
  const kodeUnik = p.uniqueCode != null && p.status === 'menunggu_bayar'
    ? `<span class="pesanan-garansi">termasuk kode unik ${p.uniqueCode}</span>`
    : '';
  return `<article class="pesanan-item">
    <div class="pesanan-head">
      <span class="pesanan-tgl">${esc(tgl(p.createdAt))}</span>
      <span class="pesanan-status">${esc(LABEL_STATUS[p.status] ?? p.status)}</span>
    </div>
    <ul class="pesanan-produk">${produk}</ul>
    ${resi}
    ${diskon}
    <div class="pesanan-total"><span>Total bayar ${kodeUnik}</span><strong>${formatRupiah(p.payableAmount)}</strong></div>
  </article>`;
}

let subtabSiap = false;
/** Tab dalam Pesananku: Aplikasi / Hardware / Layanan Jasa. */
function initSubtabPesanan(): void {
  if (subtabSiap) return;
  subtabSiap = true;
  const tombol = document.querySelectorAll<HTMLButtonElement>('[data-ptab]');
  tombol.forEach((btn) =>
    btn.addEventListener('click', () => {
      const kunci = btn.dataset.ptab;
      tombol.forEach((b) => b.setAttribute('aria-selected', String(b === btn)));
      document.querySelectorAll<HTMLElement>('[data-ppanel]').forEach((panel) => {
        panel.hidden = panel.dataset.ppanel !== kunci;
      });
    }),
  );
}

/** Isi panel Pesanan; dipanggil dashboard sesudah sesi login terbaca. */
export async function renderPesanan(): Promise<void> {
  initSubtabPesanan();
  const list = document.getElementById('pesananList');
  const count = document.getElementById('pesananCount');
  if (!list) return;
  const rows = await pesananHardwareSaya().catch(() => null);
  if (rows === null) {
    if (count) count.textContent = '—';
    list.innerHTML = '<p class="muted">Riwayat pesanan hardware belum aktif. Begitu toko hardware dibuka, pesanan dan garansimu tercatat otomatis di akun ini.</p>';
    return;
  }
  if (count) count.textContent = `${rows.length} pesanan`;
  list.innerHTML = rows.length
    ? rows.map(kartuPesanan).join('')
    : '<p class="muted">Belum ada pesanan hardware di akun ini. Pesanan dari toko hardware Kasir Solo akan tercatat di sini beserta garansinya.</p>';
}
