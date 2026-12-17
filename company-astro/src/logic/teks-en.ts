/**
 * teks-en.ts — pasang teks data dwibahasa dari penyegaran database.
 * Teks Indonesia kanonik + Inggris di atribut data-art-en (ditukar
 * logic/artikel-bahasa.ts saat bahasa berganti); tampilan langsung
 * mengikuti bahasa aktif. EN kosong = fallback Indonesia.
 */
const enAktif = () => document.documentElement.lang === 'en';

export function pasangTeksEn(
  el: Element | null | undefined,
  id: string,
  en?: string | null,
): void {
  if (!el) return;
  const teksEn = en?.trim() ? en : id;
  el.setAttribute('data-art-en', teksEn);
  el.setAttribute('data-art-id', id);
  el.textContent = enAktif() ? teksEn : id;
}

export function pasangAriaEn(
  el: Element | null | undefined,
  id: string,
  en?: string | null,
): void {
  if (!el) return;
  const teksEn = en?.trim() ? en : id;
  el.setAttribute('data-art-en-aria', teksEn);
  el.setAttribute('data-art-id-aria', id);
  el.setAttribute('aria-label', enAktif() ? teksEn : id);
}
