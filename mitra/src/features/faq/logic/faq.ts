/**
 * Logic FAQ — akordeon + pencarian pertanyaan. Markup di pages/faq.astro, data pertanyaan di src/data/faq.
 */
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
const faqSearch = document.getElementById('faqSearch') as HTMLInputElement | null;
const faqEmpty = document.getElementById('faqEmpty');
faqSearch?.addEventListener('input', () => {
  const q = faqSearch.value.trim().toLowerCase();
  let tampil = 0;
  faqItems.forEach((item) => {
    const cocok = !q || (item.textContent || '').toLowerCase().includes(q);
    (item as HTMLElement).hidden = !cocok;
    if (cocok) tampil++;
  });
  if (faqEmpty) faqEmpty.hidden = tampil > 0;
});
