/**
 * tautan-eksternal.ts — semua tautan keluar situs Company dibuka di
 * tab baru (keputusan pemilik 20 Des 2026). Terpusat di Base layout
 * supaya tautan dari data Supabase/Control, isi artikel, dan elemen
 * yang dibuat script klien ikut tertangani tanpa tambal per halaman.
 *
 * Eksternal = http(s) ke host selain kasirsolo.com/www.kasirsolo.com
 * (subdomain Mitra/Ide Bisnis/Kaki5/Rosok termasuk eksternal).
 * Internal (path relatif/root, hash) tetap tab sama. mailto/tel dan
 * tautan unduh (atribut download) tidak dipaksa tab baru.
 */
const HOST_INTERNAL = new Set(['kasirsolo.com', 'www.kasirsolo.com']);

export function tautanEksternal(href: string): boolean {
  const cocok = /^(?:https?:)?\/\/([^/?#]+)/i.exec(href.trim());
  if (!cocok) return false;
  const host = cocok[1].toLowerCase().split('@').pop()!.split(':')[0];
  return !HOST_INTERNAL.has(host);
}

function tandai(a: HTMLAnchorElement): void {
  const href = a.getAttribute('href') || '';
  if (!tautanEksternal(href) || a.hasAttribute('download')) return;
  if (a.target !== '_blank') a.target = '_blank';
  const rel = new Set((a.getAttribute('rel') || '').split(/\s+/).filter(Boolean));
  if (!rel.has('noopener') || !rel.has('noreferrer')) {
    rel.add('noopener');
    rel.add('noreferrer');
    a.rel = [...rel].join(' ');
  }
}

export function pasangTautanEksternal(): void {
  const sapu = (akar: ParentNode) =>
    akar.querySelectorAll<HTMLAnchorElement>('a[href]').forEach(tandai);
  sapu(document);
  // Elemen dinamis (refresh katalog, komentar, keranjang, bahasa EN
  // yang menukar href) ditandai saat muncul/berubah.
  const pengamat = new MutationObserver((mutasi) => {
    for (const m of mutasi) {
      if (m.type === 'attributes' && m.target instanceof HTMLAnchorElement) {
        tandai(m.target);
      }
      m.addedNodes.forEach((n) => {
        if (n instanceof HTMLAnchorElement) tandai(n);
        else if (n instanceof Element) sapu(n);
      });
    }
  });
  pengamat.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['href'],
  });
}
