/**
 * Logic Beranda — akordeon FAQ + kalkulator komisi. Markup di pages/index.astro, data tier/FAQ di src/data.
 */
// Akordeon FAQ custom
const faqItems = Array.from(document.querySelectorAll('.faq-item'));
let faqTimer: ReturnType<typeof setTimeout> | undefined;
const tutupSemuaFaq = () => faqItems.forEach((item) => {
  item.classList.remove('open');
  item.querySelector('.faq-q')?.setAttribute('aria-expanded', 'false');
  const panel = item.querySelector('.faq-a') as HTMLElement | null;
  if (panel) panel.hidden = true;
});
let faqTerlihat = false;
const jadwalTutupFaq = () => {
  clearTimeout(faqTimer);
  if (faqTerlihat) faqTimer = setTimeout(tutupSemuaFaq, 8000);
};
// Timer autoclose baru jalan sesudah FAQ terlihat di layar,
// supaya poin pertama tidak keburu tertutup sebelum dibaca.
const faqObserver = new IntersectionObserver((entries) => {
  faqTerlihat = entries.some((e) => e.isIntersecting);
  if (faqTerlihat) jadwalTutupFaq();
  else clearTimeout(faqTimer);
}, { threshold: 0.25 });
faqItems.forEach((item) => faqObserver.observe(item));
faqItems.forEach((item, idx) => {
  const btn = item.querySelector('.faq-q');
  const panel = item.querySelector('.faq-a') as HTMLElement | null;
  const buka = () => {
    tutupSemuaFaq();
    item.classList.add('open');
    btn?.setAttribute('aria-expanded', 'true');
    if (panel) panel.hidden = false;
    jadwalTutupFaq();
  };
  if (idx === 0) buka();
  btn?.addEventListener('click', () => {
    if (item.classList.contains('open')) { tutupSemuaFaq(); clearTimeout(faqTimer); }
    else buka();
  });
  item.addEventListener('pointerenter', () => clearTimeout(faqTimer));
  item.addEventListener('pointerleave', jadwalTutupFaq);
});

// Kalkulator komisi — tier bulanan per item: Bronze 8% (1-10 item),
// Silver 10% (11-50), Gold 15% (51+), fee maks Rp300.000 per item.
const salesEl = document.getElementById('calcSales') as HTMLInputElement;
const avgEl = document.getElementById('calcAvg') as HTMLInputElement;
const feeEl = document.getElementById('calcFee')!;
const noteEl = document.getElementById('calcNote')!;
const chips = Array.from(document.querySelectorAll('#calcTiers .tier-chip'));
const presets = Array.from(document.querySelectorAll<HTMLButtonElement>('.preset-btn'));
const rp = (n: number) => 'Rp' + Math.round(n).toLocaleString('id-ID');
const tierOf = (saleNo: number) =>
  saleNo <= 10 ? { name: 'Bronze', pct: 8 } : saleNo <= 50 ? { name: 'Silver', pct: 10 } : { name: 'Gold', pct: 15 };

// Tombol tier berdiri sendiri: memilih konteks tier untuk narasi,
// tidak mengubah input jumlah item di blok kiri.
let tierDipilih = 'Bronze';
const tierInfo: Record<string, { pct: number; rentang: string }> = {
  Bronze: { pct: 8, rentang: '1–10 item terverifikasi sebulan' },
  Silver: { pct: 10, rentang: '11–50 item terverifikasi sebulan' },
  Gold: { pct: 15, rentang: '51 item terverifikasi ke atas sebulan' },
};

function hitung() {
  const sales = Math.max(0, Math.min(100000, Math.floor(Number(salesEl.value) || 0)));
  const avg = Math.max(0, Number(avgEl.value) || 0);
  // Hitungan mengikuti jumlah item DAN tier terpilih:
  // fee = item x fee per item tier itu (maks Rp300.000/item).
  const pctDipilih = tierInfo[tierDipilih].pct;
  const fee = sales * Math.min(300000, (avg * pctDipilih) / 100);
  feeEl.textContent = rp(fee);
  const tier = { name: tierDipilih, pct: tierInfo[tierDipilih].pct };
  chips.forEach((c) => {
    const active = (c as HTMLElement).dataset.tier === tierDipilih;
    c.classList.toggle('active', active);
    c.textContent = (active ? '✓ ' : '') + (c as HTMLElement).dataset.tier;
  });
  presets.forEach((b) => b.classList.toggle('active', Number(b.dataset.sales) === sales));
  const perSaleEl = document.getElementById('calcPerSale');
  if (perSaleEl) {
    const per = Math.min(300000, (avg * tier.pct) / 100);
    perSaleEl.textContent = sales === 0 ? '' : `Di tier ${tier.name}, setiap item seharga ${rp(avg)} memberi fee sekitar ${rp(per)}.`;
  }
  noteEl.textContent = `Syarat tier ${tier.name}: ${tierInfo[tier.name].rentang}, fee ${tier.pct}% maksimal Rp300.000 per item. Persen final berlaku untuk semua item bulan itu; hitungan memakai ${sales} item simulasi.`;
}
salesEl.addEventListener('input', hitung);
avgEl.addEventListener('input', hitung);
presets.forEach((b) =>
  b.addEventListener('click', () => {
    salesEl.value = b.dataset.sales || '0';
    hitung();
  })
);
chips.forEach((c) =>
  c.addEventListener('click', () => {
    tierDipilih = (c as HTMLElement).dataset.tier || 'Bronze';
    hitung();
  })
);
hitung();
