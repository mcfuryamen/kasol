/**
 * Logic Shell — tombol kembali ke atas + scroll restoration manual. Markup tombol di layouts/Base.astro.
 */
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);
const toTop = document.getElementById('toTop');
if (toTop) {
  const cekScroll = () => { toTop.hidden = window.scrollY < 240; };
  window.addEventListener('scroll', cekScroll, { passive: true });
  cekScroll();
  toTop.addEventListener('click', () => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  });
}
