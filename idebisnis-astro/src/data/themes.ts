/* Data opsi tema (lapisan data, keputusan pemilik 2026-12-16):
   pemilih tema custom di header menawarkan palet berikut; tiap
   palet punya pasangan terang + gelap (token di
   src/styles/layers/09-theme-palettes.css), kecuali Neon yang
   tokennya adalah tema bawaan lapisan 01/03. Default pengguna
   baru: Hangat mode Terang (keputusan pemilik 2026-12-17);
   pilihan palet tersimpan di
   localStorage "idebisnis-palette", mode terang/gelap tetap
   kunci lama "idebisnis-theme". Swatch hanya contoh warna untuk
   pemilih, bukan sumber token tampilan. */
export interface ThemeOption {
  id: "neon" | "tenang" | "hangat" | "premium";
  name: string;
  desc: string;
  swatches: [string, string, string];
  /* Memilih palet ini sekalian mengaktifkan mode gelap. */
  forceDark?: boolean;
}

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: "neon",
    name: "Neon",
    desc: "Cyan-magenta khas IdeBisnis",
    swatches: ["#f4f6ff", "#00a9ce", "#d8117f"],
  },
  {
    id: "tenang",
    name: "Tenang",
    desc: "Netral teduh, fokus ke isi",
    swatches: ["#f4f6f5", "#2f7d6d", "#0f5e5c"],
  },
  {
    id: "hangat",
    name: "Hangat",
    desc: "Oranye Kasir Solo, ramah di mata (bawaan)",
    swatches: ["#faf3ea", "#d97706", "#c2410c"],
  },
  {
    id: "premium",
    name: "Gelap Premium",
    desc: "Hitam-emas elegan, langsung gelap",
    swatches: ["#0b0b0f", "#c9a227", "#e5c766"],
    forceDark: true,
  },
];
