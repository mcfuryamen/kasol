/* Logic pemilih tema custom header (lapisan logic, keputusan
   pemilik 2026-12-16): palet Neon/Tenang/Hangat/Gelap Premium +
   mode Terang/Gelap, tersimpan di perangkat dan berlaku seluruh
   halaman. Markup di components/shell/Header.astro, token warna
   di styles/layers/09-theme-palettes.css, penerapan sebelum
   paint pertama di public/theme-init.js.

   Delegasi dokumen SINGLETON (pola card-actions.ts): handler
   dipasang sekali per dokumen dan membaca DOM segar tiap klik,
   jadi render ulang shell ruang preview tidak menumpuk handler
   dan klik pertama selalu bekerja. sync() tetap jalan tiap
   script dieksekusi supaya keadaan tombol/panel mengikuti
   palet+mode aktif di halaman yang baru dirender. */

const PALETTES = ["neon", "tenang", "hangat", "premium"];

function readStored(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function store(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* Penyimpanan tidak terbaca (iframe buram): pilihan tetap
       berlaku selama sesi ini lewat atribut di <html>. */
  }
}

function currentPalette(): string {
  const fromDom = document.documentElement.dataset.palette;
  if (fromDom && PALETTES.includes(fromDom)) return fromDom;
  const stored = readStored("idebisnis-palette");
  /* Default pengguna baru: Tenang (keputusan pemilik 2026-12-16);
     Neon hanya bila memang dipilih dan tersimpan. */
  return stored && PALETTES.includes(stored) ? stored : "tenang";
}

function isDark(): boolean {
  return document.documentElement.dataset.theme === "dark";
}

/* Warna bilah browser mengikuti latar tema aktif. */
function syncThemeColor(): void {
  const bg = getComputedStyle(document.documentElement)
    .getPropertyValue("--bg")
    .trim();
  if (!bg) return;
  document
    .querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')
    .forEach((meta) => {
      meta.content = bg;
    });
}

function sync(): void {
  const palette = currentPalette();
  const dark = isDark();
  document.querySelectorAll<HTMLElement>("[data-theme-option]").forEach((el) => {
    const on = el.dataset.themeOption === palette;
    el.setAttribute("aria-checked", String(on));
    el.classList.toggle("on", on);
  });
  document.querySelectorAll<HTMLElement>("[data-theme-mode]").forEach((el) => {
    const on = (el.dataset.themeMode === "dark") === dark;
    el.setAttribute("aria-pressed", String(on));
    el.classList.toggle("on", on);
  });
  const btn = document.getElementById("theme-picker-btn");
  if (btn) {
    const label =
      document.querySelector<HTMLElement>(
        `[data-theme-option="${palette}"] .theme-option-name`,
      )?.textContent ?? "Tenang";
    btn.setAttribute(
      "aria-label",
      `Ganti tema — sekarang ${label}, mode ${dark ? "gelap" : "terang"}`,
    );
    btn.setAttribute("data-tooltip", `Tema: ${label}`);
  }
  syncThemeColor();
}

function applyPalette(palette: string, forceDark: boolean): void {
  if (palette === "neon") delete document.documentElement.dataset.palette;
  else document.documentElement.dataset.palette = palette;
  store("idebisnis-palette", palette);
  if (forceDark) applyMode(true);
  sync();
}

function applyMode(dark: boolean): void {
  if (dark) document.documentElement.dataset.theme = "dark";
  else delete document.documentElement.dataset.theme;
  store("idebisnis-theme", dark ? "dark" : "light");
  sync();
}

function panel(): HTMLElement | null {
  return document.getElementById("theme-picker-panel");
}

function setOpen(open: boolean): void {
  const p = panel();
  const btn = document.getElementById("theme-picker-btn");
  if (!p || !btn) return;
  p.hidden = !open;
  btn.setAttribute("aria-expanded", String(open));
  if (open) {
    sync();
    p.querySelector<HTMLElement>("[data-theme-option].on")?.focus();
  }
}

function isOpen(): boolean {
  const p = panel();
  return Boolean(p && !p.hidden);
}

const w = window as unknown as Record<string, unknown>;
if (!w.__idebisnisThemePickerReady) {
  w.__idebisnisThemePickerReady = true;

  document.addEventListener("click", (e) => {
    const t = e.target as HTMLElement | null;
    if (!t) return;
    if (t.closest("#theme-picker-btn")) {
      setOpen(!isOpen());
      return;
    }
    const option = t.closest<HTMLElement>("[data-theme-option]");
    if (option?.dataset.themeOption) {
      applyPalette(
        option.dataset.themeOption,
        option.hasAttribute("data-theme-force-dark"),
      );
      return;
    }
    const mode = t.closest<HTMLElement>("[data-theme-mode]");
    if (mode?.dataset.themeMode) {
      applyMode(mode.dataset.themeMode === "dark");
      return;
    }
    if (isOpen() && !t.closest("#theme-picker-panel")) setOpen(false);
  });

  document.addEventListener("keydown", (e) => {
    if (!isOpen()) return;
    if (e.key === "Escape") {
      setOpen(false);
      document.getElementById("theme-picker-btn")?.focus();
      return;
    }
    /* Panah atas/bawah berpindah antar opsi palet (pola radiogroup). */
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      const options = Array.from(
        document.querySelectorAll<HTMLElement>("[data-theme-option]"),
      );
      const at = options.indexOf(document.activeElement as HTMLElement);
      if (at < 0 || options.length === 0) return;
      e.preventDefault();
      const next =
        options[(at + (e.key === "ArrowDown" ? 1 : -1) + options.length) % options.length];
      next?.focus();
    }
  });
}

sync();
