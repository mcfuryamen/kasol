/* Logic pemilih tema custom header (lapisan logic, keputusan
   pemilik 2026-12-16): palet Neon/Tenang/Hangat/Gelap Premium +
   mode Terang/Gelap, tersimpan di perangkat dan berlaku seluruh
   halaman. Default pengguna baru Hangat terang (keputusan
   pemilik 2026-12-17); pilihan tersimpan tetap dihormati.
   Markup di components/shell/Header.astro, token warna di
   styles/layers/09-theme-palettes.css, penerapan sebelum paint
   pertama di public/theme-init.js.

   Delegasi dokumen yang AMAN DIEKSEKUSI ULANG: handler membaca
   DOM segar tiap klik, dan tiap eksekusi script melepas handler
   eksekusi sebelumnya (referensinya disimpan di window) lalu
   memasang tepat satu set baru. Ini penting di Ruang preview:
   router-nya melepas listener document/window bundle tiap
   pindah rute lalu menjalankan ulang bundle halaman berikutnya
   di dokumen yang sama — guard "sudah pernah pasang" membuat
   pemilih mati sesudah pindah halaman pertama kecuali router
   ikut menghapus flag-nya. Dengan pola ini kebenaran tidak
   bergantung pada router: dilepas router atau tidak, sesudah
   eksekusi ulang selalu ada tepat satu handler. sync() tetap
   jalan tiap script dieksekusi supaya keadaan tombol/panel
   mengikuti palet+mode aktif di halaman yang baru dirender. */

const PALETTES = ["neon", "tenang", "hangat", "premium"];

interface ThemeMemory {
  palette?: string;
  dark?: boolean;
}

interface ThemeHandlers {
  click: (e: MouseEvent) => void;
  keydown: (e: KeyboardEvent) => void;
}

interface ThemeWindow extends Window {
  __idebisnisThemeMemory?: ThemeMemory;
  __idebisnisThemePickerHandlers?: ThemeHandlers;
  __idebisnisThemePickerReady?: boolean;
}

const w = window as unknown as ThemeWindow;

/* Pilihan sesi ini di memori window: cadangan bila localStorage
   melempar SecurityError (iframe origin buram di Ruang), supaya
   pilihan tetap berlaku dan terbaca benar selama sesi — mis.
   memilih Neon menghapus data-palette, dan tanpa memori ini
   currentPalette() akan jatuh ke default dan UI menandai
   palet yang salah. */
function memory(): ThemeMemory {
  return (w.__idebisnisThemeMemory ??= {});
}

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
  const fromMemory = memory().palette;
  if (fromMemory && PALETTES.includes(fromMemory)) return fromMemory;
  const stored = readStored("idebisnis-palette");
  /* Default pengguna baru: Hangat (keputusan pemilik
     2026-12-17); palet lain hanya bila memang dipilih. */
  return stored && PALETTES.includes(stored) ? stored : "hangat";
}

function isDark(): boolean {
  return (
    document.documentElement.dataset.theme === "dark" ||
    memory().dark === true
  );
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
      )?.textContent ?? "Hangat";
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
  memory().palette = palette;
  store("idebisnis-palette", palette);
  if (forceDark) applyMode(true);
  sync();
}

function applyMode(dark: boolean): void {
  if (dark) document.documentElement.dataset.theme = "dark";
  else delete document.documentElement.dataset.theme;
  memory().dark = dark;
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

function onClick(e: MouseEvent): void {
  const t = e.target as HTMLElement | null;
  if (!t || typeof t.closest !== "function") return;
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
}

function onKeydown(e: KeyboardEvent): void {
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
}

/* Pasang tepat satu set handler, berapa kali pun script ini
   dieksekusi di dokumen yang sama (lihat komentar atas):
   lepas handler eksekusi sebelumnya lewat referensi tersimpan,
   lalu pasang yang baru. Flag Ready tetap diisi untuk
   kompatibilitas router kemasan Ruang yang menghapusnya. */
const prevHandlers = w.__idebisnisThemePickerHandlers;
if (prevHandlers) {
  document.removeEventListener("click", prevHandlers.click);
  document.removeEventListener("keydown", prevHandlers.keydown);
}
document.addEventListener("click", onClick);
document.addEventListener("keydown", onKeydown);
w.__idebisnisThemePickerHandlers = { click: onClick, keydown: onKeydown };
w.__idebisnisThemePickerReady = true;

sync();

/* Module scope: nama-nama di file ini tidak bocor ke global
   script lain (tsc memeriksa semua src/scripts bersama). */
export {};
