// ==================== POS LOGIC (ESM) — Item 5(f) ====================
// Fungsi MURNI POS/order laundry: tanpa DOM, tanpa DB (pola kaki5
// js/pos.logic.js). Model kiloan input-kg (unik laundry) dipertahankan:
// baris keranjang {pid, qty} dengan qty = kg desimal untuk layanan kiloan,
// pcs untuk satuan/produk eceran.

// Total satu baris: hargaJual × qty (kg boleh desimal).
export function lineTotal(product, qty) {
  if (!product) return 0;
  const q = Number(qty) || 0;
  if (q <= 0) return 0;
  return (Number(product.hargaJual) || 0) * q;
}

// Total keranjang dari baris [{pid, qty}] + daftar produk.
export function hitungTotalCart(lines, products) {
  let total = 0, laba = 0, totalKg = 0;
  for (const c of Array.isArray(lines) ? lines : []) {
    const p = (products || []).find(x => x && x.id === c.pid);
    if (!p) continue;
    const q = Number(c.qty) || 0;
    total += (Number(p.hargaJual) || 0) * q;
    laba += ((Number(p.hargaJual) || 0) - (Number(p.hargaBeli) || 0)) * q;
    if (p.kategori === 'layanan' && p.tipe === 'kiloan') totalKg += q;
  }
  return { total, laba, totalKg };
}

// Apakah produk boleh dijual (stok > 0 untuk produk eceran; layanan selalu).
export function bisaDijual(product) {
  if (!product) return { ok: false, message: 'Produk tidak ditemukan.' };
  if (product.aktif === 0) return { ok: false, message: 'Layanan ini sedang nonaktif.' };
  if (product.kategori === 'produk' && (Number(product.stok) || 0) <= 0) return { ok: false, message: 'Stok habis.' };
  return { ok: true, message: '' };
}

// Validasi tambah ke keranjang (dipakai addToCart / changeQty).
export function validasiTambah(product, qtyBaru, qtyLama) {
  const b = bisaDijual(product);
  if (!b.ok) return b;
  const q = Number(qtyBaru);
  if (!Number.isFinite(q) || q <= 0) return { ok: false, message: 'Jumlah harus lebih dari 0.' };
  if (product.kategori === 'layanan' && product.tipe === 'kiloan') {
    if (q > 1000) return { ok: false, message: 'Berat tidak wajar (> 1000 kg) — periksa lagi.' };
    return { ok: true, message: '' };
  }
  if (product.kategori === 'produk' && q > (Number(product.stok) || 0)) {
    return { ok: false, message: 'Stok tidak cukup (tersedia ' + (Number(product.stok) || 0) + ').' };
  }
  return { ok: true, message: '' };
}

/**
 * Validasi checkout — gerbang terakhir sebelum order ditulis.
 * @param {Object} args {lines, products, statusBayar, metode, buktiRef}
 * @returns {{ok, message}} — bukti transfer/QRIS WAJIB untuk non-tunai
 *   (pola kaki5 pos.ui.js): bila metode bukan Tunai dan status bayar bukan
 *   'belum', kolom bukti/referensi harus terisi.
 */
export function validasiCheckout({ lines, products, statusBayar, metode, buktiRef, dibayar }) {
  if (!Array.isArray(lines) || !lines.length) return { ok: false, message: 'Keranjang kosong.' };
  // Jumlahkan qty per produk dulu: baris dobel pid yang sama (hasil
  // pulih keranjang/held lama) tidak boleh lolos cek stok per-baris.
  const qtyPerPid = new Map();
  for (const c of lines) {
    const p = (products || []).find(x => x && x.id === c.pid);
    if (!p) return { ok: false, message: 'Ada item di keranjang yang sudah dihapus dari daftar layanan — hapus item itu lalu coba lagi.' };
    if (p.aktif === 0) return { ok: false, message: '"' + p.nama + '" sudah nonaktif — hapus dari keranjang.' };
    const q = Number(c.qty) || 0;
    if (q <= 0) return { ok: false, message: 'Jumlah "' + p.nama + '" tidak valid.' };
    qtyPerPid.set(c.pid, (qtyPerPid.get(c.pid) || 0) + q);
  }
  for (const [pid, q] of qtyPerPid) {
    const p = (products || []).find(x => x && x.id === pid);
    if (p.kategori === 'produk' && q > (Number(p.stok) || 0)) {
      return { ok: false, message: 'Stok "' + p.nama + '" tidak cukup — di keranjang ' + q + ', tersedia ' + (Number(p.stok) || 0) + '. Kurangi jumlahnya.' };
    }
  }
  const m = String(metode || 'Tunai');
  const adaBayar = dibayar != null ? Number(dibayar) > 0 : statusBayar !== 'belum';
  if (m !== 'Tunai' && adaBayar && !String(buktiRef || '').trim()) {
    return { ok: false, message: 'Bukti bayar wajib untuk ' + m + ' — isi no. referensi / nama pengirim.' };
  }
  return { ok: true, message: '' };
}

/**
 * Gerbang berantai checkout (pola `_simpanPenjualanCore` kaki5):
 * kuota lisensi → kas shift → stok. Fungsi ini hanya MENILAI (murni);
 * penegakan + toast dilakukan pos.js / checkout inline.
 * @param {Object} args {kuotaOk, fiturKasAktif, shiftTerbuka, stokCheck}
 * @returns {{ok, gate, message}} gate ∈ kuota|kas|stok|null
 */
export function gerbangCheckout({ kuotaOk, fiturKasAktif, shiftTerbuka, stokCheck }) {
  if (!kuotaOk) return { ok: false, gate: 'kuota', message: 'Kuota bulan ini habis — beli lisensi untuk lanjut.' };
  if (fiturKasAktif && !shiftTerbuka) return { ok: false, gate: 'kas', message: 'Buka kas dulu sebelum menerima order.' };
  if (stokCheck && !stokCheck.ok) return { ok: false, gate: 'stok', message: stokCheck.message };
  return { ok: true, gate: null, message: '' };
}

/**
 * Pembayaran order (diskon + nominal dibayar/DP).
 * Skema order baru: subtotal, diskon, total (= subtotal-diskon),
 * dibayar, sisaBayar, statusBayar mengikuti nominal.
 * Order lama tanpa field baru tetap terbaca: lunas=dibayar total,
 * belum=dibayar 0, DP lama nominalnya tidak diketahui (dibayarKnown
 * false; piutang tetap dihitung penuh seperti perilaku lama).
 */
export function infoPembayaranOrder(o) {
  const total = Math.max(0, Number(o && o.total) || 0);
  const diskon = Math.max(0, Number(o && o.diskon) || 0);
  const subtotal = o && o.subtotal != null ? Math.max(0, Number(o.subtotal) || 0) : total + diskon;
  const punyaDibayar = !!(o && o.dibayar != null && o.dibayar !== '');
  let dibayar = punyaDibayar ? Math.max(0, Number(o.dibayar) || 0) : null;
  if (dibayar === null) {
    if (o && o.statusBayar === 'lunas') dibayar = total;
    else if (!o || o.statusBayar === 'belum' || !o.statusBayar) dibayar = 0;
  }
  const sisaBayar = dibayar === null ? total : Math.max(0, total - dibayar);
  const statusBayar = dibayar === null ? 'dp'
    : (sisaBayar <= 0 ? 'lunas' : (dibayar > 0 ? 'dp' : 'belum'));
  return { subtotal, diskon, total, dibayar, dibayarKnown: dibayar !== null, sisaBayar, statusBayar };
}

/** Validasi + hitung diskon/dibayar terhadap subtotal. */
export function hitungPembayaran(subtotal, diskonRaw, dibayarRaw) {
  const sub = Math.max(0, Math.round(Number(subtotal) || 0));
  const parse = (raw, label) => {
    const t = String(raw == null ? '' : raw).replace(/[^0-9]/g, '');
    if (t === '') return { ok: true, value: 0 };
    const v = Number(t);
    if (!Number.isFinite(v) || v < 0) return { ok: false, message: label + ' tidak valid — isi angka rupiah saja.' };
    return { ok: true, value: Math.floor(v) };
  };
  const d = parse(diskonRaw, 'Diskon');
  if (!d.ok) return d;
  if (d.value > sub) return { ok: false, message: 'Diskon tidak boleh lebih besar dari subtotal order.' };
  const total = sub - d.value;
  const b = parse(dibayarRaw, 'Nominal dibayar');
  if (!b.ok) return b;
  if (b.value > total) return { ok: false, message: 'Nominal dibayar tidak boleh lebih besar dari total tagihan sesudah diskon.' };
  const sisaBayar = total - b.value;
  return {
    ok: true, subtotal: sub, diskon: d.value, total, dibayar: b.value, sisaBayar,
    statusBayar: sisaBayar <= 0 ? 'lunas' : (b.value > 0 ? 'dp' : 'belum'),
  };
}
