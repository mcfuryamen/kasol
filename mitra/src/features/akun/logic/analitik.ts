/**
 * Logic Analitik Ringkasan — metrik turunan murni dari data RPC yang
 * sudah diambil dashboard (account_my_ide_referral, account_my_summary,
 * account_my_referrals). Tidak fetch sendiri, tidak mengarang angka:
 * RPC null = "belum bisa dimuat", nol asli tampil sebagai nol.
 */
import type { IdeReferral, RingkasanAkun, RiwayatReferral } from '../../../lib/account';
import { formatRupiah } from '../../../data/site';

const rp = (n: number) => formatRupiah(Number(n || 0));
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
const $ = (id: string) => document.getElementById(id);
const setTeks = (id: string, teks: string) => { const el = $(id); if (el) el.textContent = teks; };
const setBar = (id: string, persen: number) => {
  const el = $(id);
  if (el) el.style.width = `${Math.max(0, Math.min(100, persen))}%`;
};

const GAGAL = 'Belum bisa dimuat dari server. Muat ulang halaman ini untuk mencoba lagi.';
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function renderMetrik(ide: IdeReferral | null, ring: RingkasanAkun | null) {
  if (!ide) {
    for (const id of ['anaKonversi', 'anaFeeBulan', 'anaFeeSiap', 'anaRataFee', 'anaItemTarget'])
      setTeks(id, '—');
    for (const id of ['anaKonversiSub', 'anaFeeBulanSub', 'anaFeeSiapSub', 'anaRataFeeSub', 'anaItemTargetSub'])
      setTeks(id, GAGAL);
    setBar('anaFeeSiapBar', 0);
    setBar('anaItemTargetBar', 0);
    return;
  }
  const orders = ide.orders ?? [];

  // Konversi referral tercatat → item terverifikasi.
  if (!ring) {
    setTeks('anaKonversi', '—');
    setTeks('anaKonversiSub', GAGAL);
  } else if (ring.referrals <= 0) {
    setTeks('anaKonversi', '—');
    setTeks('anaKonversiSub', 'Belum ada referral tercatat. Bagikan kodemu dulu ya.');
  } else {
    const persen = (orders.length / ring.referrals) * 100;
    setTeks('anaKonversi', `${persen.toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`);
    setTeks('anaKonversiSub', `${orders.length} item terverifikasi dari ${ring.referrals} referral tercatat.`);
  }

  // Fee estimasi bulan ini (field skema bulanan; null = belum terhubung).
  if (ide.feeEstimateThisMonth == null) {
    setTeks('anaFeeBulan', '—');
    setTeks('anaFeeBulanSub', 'Estimasi fee bulanan belum terhubung ke server.');
  } else {
    setTeks('anaFeeBulan', rp(ide.feeEstimateThisMonth));
    setTeks('anaFeeBulanSub', ide.payoutDueDate
      ? `Cair maksimal ${tgl(ide.payoutDueDate)}.`
      : 'Cair bulan berikutnya sesuai jadwal tier kamu.');
  }

  // Fee siap cair vs minimum payout.
  const min = ide.payoutMin > 0 ? ide.payoutMin : 100000;
  setTeks('anaFeeSiap', rp(ide.feeReady));
  setBar('anaFeeSiapBar', (ide.feeReady / min) * 100);
  setTeks('anaFeeSiapSub', ide.feeReady >= min
    ? `Sudah melewati minimum pencairan ${rp(min)} — bisa diajukan.`
    : `Minimum pencairan ${rp(min)}, kurang ${rp(min - ide.feeReady)} lagi.`);

  // Rata-rata fee per item terverifikasi.
  if (!orders.length) {
    setTeks('anaRataFee', '—');
    setTeks('anaRataFeeSub', 'Belum ada item terverifikasi dari kodemu.');
  } else {
    const totalFee = orders.reduce((n, o) => n + (o.fee || 0), 0);
    setTeks('anaRataFee', rp(Math.round(totalFee / orders.length)));
    setTeks('anaRataFeeSub', `Dari ${orders.length} item, total fee ${rp(totalFee)}.`);
  }

  // Item bulan ini vs target tier berikutnya.
  const items = ide.itemsThisMonth ?? ide.sales;
  if (ide.nextTierAt == null) {
    setTeks('anaItemTarget', String(items));
    setBar('anaItemTargetBar', 100);
    setTeks('anaItemTargetSub', ide.isMitra === false
      ? 'Pengguna biasa tetap Bronze 8%. Daftar jadi mitra untuk ikut tier Silver/Gold.'
      : 'Sudah di tier tertinggi bulan ini.');
  } else {
    setTeks('anaItemTarget', `${items} / ${ide.nextTierAt}`);
    setBar('anaItemTargetBar', (items / ide.nextTierAt) * 100);
    setTeks('anaItemTargetSub', items >= ide.nextTierAt
      ? 'Target tier berikutnya sudah tercapai bulan ini.'
      : `${ide.nextTierAt - items} item lagi menuju tier berikutnya bulan ini.`);
  }
}

function renderGrafik(ide: IdeReferral | null) {
  const el = $('anaGrafik');
  if (!el) return;
  if (!ide) {
    el.innerHTML = `<p class="muted">${GAGAL}</p>`;
    return;
  }
  const orders = ide.orders ?? [];
  // Grafik selalu tampil bentuknya (batang nol bila belum ada item),
  // supaya pantauannya kelihatan; angkanya tetap jujur nol.
  // 6 bulan terakhir termasuk bulan ini, dari verifiedAt asli.
  const kini = new Date();
  const ember = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(kini.getFullYear(), kini.getMonth() - (5 - i), 1);
    return { kunci: `${d.getFullYear()}-${d.getMonth()}`, label: BULAN[d.getMonth()], item: 0, fee: 0 };
  });
  const peta = new Map(ember.map((e) => [e.kunci, e]));
  let terhitung = 0;
  for (const o of orders) {
    if (!o.verifiedAt) continue;
    const d = new Date(o.verifiedAt);
    if (Number.isNaN(d.getTime())) continue;
    const e = peta.get(`${d.getFullYear()}-${d.getMonth()}`);
    if (!e) continue;
    e.item += 1;
    e.fee += o.fee || 0;
    terhitung += 1;
  }
  const catatan = !orders.length
    ? 'Belum ada item terverifikasi — batang masih nol. Item pertama dari kodemu akan naik di sini.'
    : !terhitung
      ? 'Item terverifikasi ada, tapi tanggal verifikasinya tidak tercatat di 6 bulan terakhir.'
      : 'Angka di atas batang = item terverifikasi, di bawah bulan = fee bulan itu.';
  const maks = Math.max(...ember.map((e) => e.item), 1);
  el.innerHTML = `<div class="ana-chart" role="img" aria-label="Grafik item terverifikasi 6 bulan terakhir: ${ember.map((e) => `${e.label} ${e.item} item`).join(', ')}">${ember
    .map((e) => `<div class="ana-col">
        <span class="ana-col-nilai">${e.item}</span>
        <div class="ana-col-track"><div class="ana-col-bar" style="height:${Math.round((e.item / maks) * 100)}%"></div></div>
        <span class="ana-col-bulan">${e.label}</span>
        <span class="ana-col-fee">${e.fee ? rp(e.fee) : '—'}</span>
      </div>`)
    .join('')}</div>
    <p class="muted ana-chart-note">${catatan}</p>`;
}

function renderProdukTerlaris(ide: IdeReferral | null) {
  const el = $('anaProduk');
  if (!el) return;
  if (!ide) {
    el.innerHTML = `<p class="muted">${GAGAL}</p>`;
    return;
  }
  const orders = ide.orders ?? [];
  if (!orders.length) {
    el.innerHTML = '<p class="muted">Belum ada produk terjual lewat kodemu. Produk terlaris akan tampil di sini.</p>';
    return;
  }
  const grup = new Map<string, { item: number; fee: number }>();
  for (const o of orders) {
    const nama = o.blueprint || 'Kasir Solo';
    const g = grup.get(nama) ?? { item: 0, fee: 0 };
    g.item += 1;
    g.fee += o.fee || 0;
    grup.set(nama, g);
  }
  const teratas = [...grup.entries()]
    .sort((a, b) => b[1].item - a[1].item || b[1].fee - a[1].fee)
    .slice(0, 5);
  const maks = Math.max(...teratas.map(([, g]) => g.item), 1);
  el.innerHTML = teratas
    .map(([nama, g], i) => `<div class="ana-produk-row">
        <span class="ana-produk-no">${i + 1}</span>
        <div class="ana-produk-main">
          <strong>${esc(nama)}</strong>
          <div class="progress" aria-hidden="true"><div style="width:${Math.round((g.item / maks) * 100)}%"></div></div>
        </div>
        <span class="ana-produk-angka">${g.item} item · ${rp(g.fee)}</span>
      </div>`)
    .join('');
}

function renderAktivitas(rows: RiwayatReferral[] | null) {
  const el = $('anaAktivitas');
  if (!el) return;
  if (!rows) {
    el.innerHTML = `<p class="muted">${GAGAL}</p>`;
    return;
  }
  el.innerHTML = rows.length
    ? rows.slice(0, 5)
        .map((r) => `<div class="row-item">
            <div class="row-main">
              <strong>${esc(r.name || 'Temanmu')}</strong>
              <span>${esc([r.city, r.product].filter(Boolean).join(' · '))}${r.date ? ' · ' + tgl(r.date) : ''}</span>
            </div>
            <span class="chip">${esc(r.status || 'Tercatat')}</span>
          </div>`)
        .join('')
    : '<p class="muted">Belum ada aktivitas referral tercatat.</p>';
}

/** Render seluruh seksi analitik Ringkasan dari data yang sudah diambil. */
export function renderAnalitik(
  ide: IdeReferral | null,
  ring: RingkasanAkun | null,
  riwayat: RiwayatReferral[] | null,
): void {
  renderMetrik(ide, ring);
  renderGrafik(ide);
  renderProdukTerlaris(ide);
  renderAktivitas(riwayat);
}
