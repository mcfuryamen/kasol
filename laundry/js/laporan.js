// ==================== LAPORAN (ESM) — Item 5(c) ====================
// Perhitungan laporan laundry (port pola kaki5 js/laporan.js).
// Kalender & grafik & KPI dasar (omzet/laba/kg/piutang) MASIH inline di
// index.html (lapWeekRange/lapRenderChart/renderLaporan) — skrip klasik itu
// dieksekusi saat parse, sebelum modul ESM dimuat, jadi belum bisa dipindah
// tanpa mengubah boot menjadi modul. Modul ini menambah DUA hal yang belum
// ada di inline, sebagai lapisan murni + render:
//   1. KPI "Kas Masuk / Diterima" — pembayaran AKTUAL per metode, eksplisit
//      dibedakan dari omzet (accrual). Omzet = Σ total order dalam rentang
//      (termasuk yang belum bayar); Diterima = Σ total order berstatusBayar
//      'lunas' dalam rentang, dirinci per metode (Tunai/Transfer/QRIS).
//      Nominal DP/dibayar + diskon dicatat di order (subtotal/diskon/
//      dibayar/sisaBayar): piutang = sisa bayar nyata, kas masuk =
//      nominal dibayar nyata. Order DP lama tanpa nominal tetap
//      piutang penuh dan kas masuknya tidak ditebak.
//   2. Piutang aging sederhana (0–7, 8–30, >30 hari) dari tanggalMasuk
//      order yang statusBayar-nya bukan 'lunas' & status bukan 'batal'.
// Tanggal: epoch ms + helper waktu lokal (todayLocal inline / todayStr di
// sini) — JANGAN toISOString UTC. "Minggu" = kalender Senin–Minggu
// (getWeekRange helpers.pure.js — sama dengan lapWeekRange inline).
import { escapeHtml, formatRp, getWeekRange } from './helpers.pure.js';

// ---- Tanggal WIB (satu acuan dengan Beranda & laporan inline) ----
// Perangkat boleh di zona mana pun; hari usaha selalu Asia/Jakarta.
const _wibFmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' });
export function todayWibStr(nowMs) {
  return _wibFmt.format(new Date(Number(nowMs) || Date.now()));
}
/** Normalisasi tanggal apa pun (epoch ms, ISO lama, 'YYYY-MM-DD') ke tanggal WIB. */
export function tanggalWibStr(v) {
  if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v.trim())) return v.trim();
  const t = typeof v === 'number' ? v : new Date(v).getTime();
  if (!t || isNaN(t)) return '';
  return _wibFmt.format(new Date(t));
}
export function msDariTanggal(v) {
  if (typeof v === 'number') return v;
  const t = new Date(v).getTime();
  return isNaN(t) ? 0 : t;
}

// ---- Rentang periode (cermin lapRangeSekarang inline) ----
export function rangeUntukPeriode(periode, tanggalAcuan, customStart, customEnd) {
  const ds = tanggalAcuan || todayWibStr();
  if (periode === 'harian') return { start: ds, end: ds };
  if (periode === 'mingguan') return getWeekRange(ds);
  if (periode === 'bulanan') {
    const [y, m] = ds.split('-');
    const last = new Date(Number(y), Number(m), 0).getDate();
    return { start: y + '-' + m + '-01', end: y + '-' + m + '-' + String(last).padStart(2, '0') };
  }
  const s = customStart || ds, e = customEnd || ds;
  return s <= e ? { start: s, end: e } : { start: e, end: s };
}

const _dstr = v => tanggalWibStr(v);

// Sisa piutang + nominal dibayar nyata satu order (order lama aman).
export function infoBayar(o) {
  const total = Math.max(0, Number(o && o.total) || 0);
  if (o && o.dibayar != null && o.dibayar !== '') {
    const dibayar = Math.max(0, Number(o.dibayar) || 0);
    return { dibayar, sisa: Math.max(0, total - dibayar) };
  }
  if (o && o.statusBayar === 'lunas') return { dibayar: total, sisa: 0 };
  if (o && o.statusBayar === 'dp') return { dibayar: 0, sisa: total }; // DP lama: nominal tak diketahui
  return { dibayar: 0, sisa: total };
}

/**
 * Hitung KPI laporan dari daftar order DALAM rentang + pembelian.
 * @returns {{omzet, laba, kg, itemCt, beliTotal, piutang, kasMasuk, kasMasukPerMetode, marginPct}}
 *   omzet = accrual (semua order non-batal dalam rentang, lunas/belum sama)
 *   kasMasuk = pembayaran aktual: hanya order statusBayar 'lunas' (per metode)
 */
export function hitungLaporan(ordersInRange, purchasesInRange, allOrders) {
  const orders = Array.isArray(ordersInRange) ? ordersInRange : [];
  const purchases = Array.isArray(purchasesInRange) ? purchasesInRange : [];
  const omzet = orders.reduce((a, o) => a + (Number(o.total) || 0), 0);
  const laba = orders.reduce((a, o) => a + (Number(o.laba) || 0), 0);
  const kg = orders.reduce((a, o) => a + (Number(o.totalKg) || 0), 0);
  const itemCt = orders.reduce((a, o) => a + ((o.items || []).length), 0);
  const beliTotal = purchases.reduce((a, b) => a + (Number(b.total || b.jumlah) || 0), 0);
  const piutang = (Array.isArray(allOrders) ? allOrders : []).filter(o => o.status !== 'batal')
    .reduce((a, o) => a + infoBayar(o).sisa, 0);
  const kasMasukPerMetode = { Tunai: 0, Transfer: 0, QRIS: 0, Lainnya: 0 };
  let kasMasuk = 0;
  for (const o of orders) {
    const t = infoBayar(o).dibayar;
    if (t <= 0) continue;
    kasMasuk += t;
    const m = String(o.metode || 'Tunai');
    if (kasMasukPerMetode[m] === undefined) kasMasukPerMetode.Lainnya += t;
    else kasMasukPerMetode[m] += t;
  }
  return {
    omzet, laba, kg, itemCt, beliTotal, piutang, kasMasuk, kasMasukPerMetode,
    marginPct: omzet > 0 ? Math.round((laba / omzet) * 100) : 0,
  };
}

/**
 * Piutang aging: order belum lunas (non-batal) dikelompokkan umur piutang
 * dari tanggalMasuk (lokal) sampai hari ini.
 * @returns {{b07:{n,total}, b830:{n,total}, b30:{n,total}, total:{n,total}}}
 */
export function piutangAging(allOrders, nowMs) {
  const now = Number(nowMs) || Date.now();
  const out = { b07: { n: 0, total: 0 }, b830: { n: 0, total: 0 }, b30: { n: 0, total: 0 }, total: { n: 0, total: 0 } };
  for (const o of Array.isArray(allOrders) ? allOrders : []) {
    if (!o || o.status === 'batal' || infoBayar(o).sisa <= 0) continue;
    // tanggalMasuk lama bisa string ISO — normalisasi dulu, umur
    // dihitung per hari kalender WIB (bukan selisih 24 jam mentah).
    const masukStr = tanggalWibStr(o.tanggalMasuk);
    if (!masukStr) continue;
    const umurHari = Math.max(0, Math.round(
      (new Date(todayWibStr(now) + 'T00:00:00') - new Date(masukStr + 'T00:00:00')) / 86400000));
    const t = infoBayar(o).sisa;
    const bucket = umurHari <= 7 ? out.b07 : umurHari <= 30 ? out.b830 : out.b30;
    bucket.n += 1; bucket.total += t;
    out.total.n += 1; out.total.total += t;
  }
  return out;
}

/** Layanan terlaris (kg/pcs dipisah) — cermin logika inline renderLaporan. */
export function topLayanan(ordersInRange, limit) {
  const counter = {};
  for (const o of Array.isArray(ordersInRange) ? ordersInRange : []) {
    for (const it of (o.items || [])) {
      const e = counter[it.nama] = counter[it.nama] || { kg: 0, pcs: 0 };
      if (it.tipe === 'kiloan') e.kg += Number(it.qty) || 0; else e.pcs += Number(it.qty) || 0;
    }
  }
  const score = e => Math.max(e.kg, e.pcs);
  return Object.entries(counter).sort((a, b) => score(b[1]) - score(a[1])).slice(0, limit || 5);
}

/** Stok menipis — produk eceran dengan stok <= minStok. */
export function stokMenipis(products) {
  return (Array.isArray(products) ? products : []).filter(p => p && p.kategori === 'produk' && (Number(p.stok) || 0) <= (Number(p.minStok) || 0));
}

// ---- Render bagian BARU ke DOM laporan (dipanggil renderLaporan inline) ----
export function renderKasMasuk(ordersInRange) {
  const el = document.getElementById('lapKasMasuk');
  if (!el) return;
  const k = hitungLaporan(ordersInRange, [], []);
  el.textContent = formatRp(k.kasMasuk);
  el.classList.remove('stat-sm', 'stat-xs', 'stat-xxs');
  const d = String(el.textContent).replace(/[^0-9]/g, '').length;
  if (d > 8) el.classList.add('stat-xxs'); else if (d > 6) el.classList.add('stat-xs');
  const det = document.getElementById('lapKasMasukDet');
  if (det) {
    const parts = Object.entries(k.kasMasukPerMetode).filter(([, v]) => v > 0).map(([m, v]) => m + ' ' + formatRp(v));
    det.textContent = parts.length ? parts.join(' · ') : 'Belum ada pembayaran tercatat';
  }
}

export function renderAging(allOrders) {
  const el = document.getElementById('lapAging');
  if (!el) return;
  const a = piutangAging(allOrders, Date.now());
  if (!a.total.n) { el.innerHTML = '<p class="muted">Tidak ada piutang — semua order lunas 🎉</p>'; return; }
  const row = (label, b) => '<div class="total-row"><span>' + escapeHtml(label) + ' <span class="muted">(' + b.n + ' order)</span></span><span style="font-weight:800;">' + formatRp(b.total) + '</span></div>';
  el.innerHTML = row('0–7 hari', a.b07) + row('8–30 hari', a.b830) + row('> 30 hari', a.b30) +
    '<div class="total-row big"><span>Total Piutang</span><span>' + formatRp(a.total.total) + '</span></div>' +
    '<p class="muted" style="font-size:11px;margin:8px 0 0;">Umur dihitung dari tanggal order masuk. Piutang = sisa bayar sesudah DP/diskon. Order DP lama yang nominalnya belum dicatat dihitung penuh sampai nominalnya diisi di detail order.</p>';
}
