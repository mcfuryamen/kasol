/* Logic halaman katalog: cari + filter + paginasi grid
   (maks 12 kartu/halaman). Semua kartu di grid utama;
   chip dibangun dari kartu DOM (hitungan = kartu cocok,
   opsi mati dibuang) dan dibangun ulang sesudah refresh
   live. Definisi tempat/modal/pencarian satu sumber
   lib/catalog-filter.ts. Markup katalog.astro. */
import {
  MODAL_BUCKETS,
  TEMPAT_KATEGORI,
  normalizeSearch,
  searchMatches,
  tempatKategori,
} from "../lib/catalog-filter";

const PAGE_SIZE = 12;
const state = {
  q: "",
  modal: 99,
  kategori: "Semua",
  tempat: "semua",
  materi: "semua",
  page: 1,
};
const grid = document.getElementById("catalog-grid");
const cards = Array.from(
  grid?.querySelectorAll<HTMLElement>("[data-blueprint-card]") ?? [],
);
const empty = document.getElementById("catalog-empty");
const pagination = document.getElementById("catalog-pagination");
const pageNumbers = document.getElementById("catalog-page-numbers");
const searchInput = document.querySelector<HTMLInputElement>("#catalog-search");

const kartuHidup = () => cards.filter((c) => !c.dataset.liveHidden);
/* Kartu snapshot lama (Ruang) belum punya data-tempat-
   kategori: turunkan dari teks tempat yang sama. */
const tempatKeys = (card: HTMLElement): string[] =>
  card.dataset.tempatKategori
    ? card.dataset.tempatKategori.split(" ")
    : tempatKategori(card.dataset.tempat);

function matches(card: HTMLElement) {
  if (card.dataset.liveHidden) return false;
  if (state.q && !searchMatches(card.dataset.search ?? "", state.q))
    return false;
  if (state.modal !== 99) {
    /* Modal tidak diketahui (kosong) tidak lolos filter
       modal — bukan dianggap 0. */
    if (!card.dataset.modalMin) return false;
    if (Number(card.dataset.modalMin) > state.modal * 1_000_000) return false;
  }
  if (state.kategori !== "Semua" && card.dataset.category !== state.kategori)
    return false;
  if (
    state.tempat !== "semua" &&
    !tempatKeys(card).includes(state.tempat)
  )
    return false;
  if (state.materi === "gratis" && card.dataset.free !== "1") return false;
  if (state.materi === "berbayar" && card.dataset.free === "1") return false;
  if (state.materi === "unggulan" && card.dataset.featured !== "1") return false;
  return true;
}

/* Urutan gratis→termurah dari data kartu (disinkronkan
   refresh live), seri urutan awal katalog. */
const urutanAwal = new Map(cards.map((card, i) => [card, i]));
function orderedCards() {
  const urut = (card: HTMLElement) => {
    const n = Number(card.dataset.orderIndex);
    return card.dataset.orderIndex && Number.isFinite(n) ? n : 0;
  };
  if (state.materi === "terbaru")
    return [...cards].sort((a, b) => urut(b) - urut(a));
  if (state.materi === "terlama")
    return [...cards].sort((a, b) => urut(a) - urut(b));
  if (state.materi === "populer")
    return [...cards].sort(
      (a, b) =>
        Number(b.dataset.popular || 0) - Number(a.dataset.popular || 0) ||
        urut(b) - urut(a),
    );
  if (state.materi === "unggulan")
    return [...cards].sort(
      (a, b) =>
        Number(a.dataset.featuredOrder || 99) -
        Number(b.dataset.featuredOrder || 99),
    );
  const harga = (card: HTMLElement) => {
    const n = Number(card.dataset.sortPrice);
    return card.dataset.sortPrice && Number.isFinite(n)
      ? n
      : Number.POSITIVE_INFINITY;
  };
  return [...cards].sort(
    (a, b) =>
      Number(b.dataset.free === "1") - Number(a.dataset.free === "1") ||
      harga(a) - harga(b) ||
      (urutanAwal.get(a) ?? 0) - (urutanAwal.get(b) ?? 0),
  );
}

/* Chip dinamis dari kartu hidup: hitungan persis kartu
   cocok, opsi nol/semua-cocok dibuang, pilihan aktif yang
   hilang sesudah refresh direset jujur ke Semua. */
interface ChipDef {
  value: string;
  label: string;
  count: number;
  free?: boolean;
}
function chipDefs(): Record<string, ChipDef[]> {
  const hidup = kartuHidup();
  const total = hidup.length;
  const hitung = (fn: (c: HTMLElement) => boolean) => hidup.filter(fn).length;
  const hidupChip = (n: number) => n > 0 && n < total;
  const kategori = [...new Set(hidup.map((c) => c.dataset.category ?? ""))]
    .filter(Boolean)
    .map((k) => ({
      value: k,
      label: k,
      count: hitung((c) => c.dataset.category === k),
    }))
    .filter((c) => hidupChip(c.count))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  const free = hitung((c) => c.dataset.free === "1");
  return {
    modal: [
      { value: "99", label: "Semua", count: total },
      ...MODAL_BUCKETS.map((jt) => ({
        value: String(jt),
        label: `< Rp${jt} jt`,
        count: hitung(
          (c) =>
            Boolean(c.dataset.modalMin) &&
            Number(c.dataset.modalMin) <= jt * 1_000_000,
        ),
      })).filter((c) => hidupChip(c.count)),
    ],
    kategori: [{ value: "Semua", label: "Semua", count: total }, ...kategori],
    tempat: [
      { value: "semua", label: "Semua", count: total },
      ...TEMPAT_KATEGORI.map((t) => ({
        value: t.key,
        label: t.label,
        count: hitung((c) => tempatKeys(c).includes(t.key)),
      })).filter((c) => hidupChip(c.count)),
    ],
    materi: [
      { value: "semua", label: "Semua materi", count: total },
      ...(free > 0
        ? [{ value: "gratis", label: "Materi gratis", count: free, free: true }]
        : []),
      ...(total - free > 0
        ? [{ value: "berbayar", label: "Berbayar", count: total - free }]
        : []),
      { value: "terbaru", label: "Terbaru", count: total },
      { value: "terlama", label: "Terlama", count: total },
      ...(hitung((c) => Number(c.dataset.popular || 0) > 0) > 0
        ? [{
            value: "populer",
            label: "Populer",
            count: hitung((c) => Number(c.dataset.popular || 0) > 0),
          }]
        : []),
      ...(hitung((c) => c.dataset.featured === "1") > 0
        ? [{
            value: "unggulan",
            label: "Unggulan",
            count: hitung((c) => c.dataset.featured === "1"),
          }]
        : []),
    ],
  };
}

const chipAttr: Record<string, string> = {
  modal: "data-chip-modal",
  kategori: "data-chip-kategori",
  tempat: "data-chip-tempat",
  materi: "data-chip-materi",
};
const stateValue = (key: string): string =>
  key === "modal"
    ? String(state.modal)
    : key === "kategori"
      ? state.kategori
      : key === "tempat"
        ? state.tempat
        : state.materi;
const defaultValue: Record<string, string> = {
  modal: "99",
  kategori: "Semua",
  tempat: "semua",
  materi: "semua",
};

function rebuildChips() {
  const defs = chipDefs();
  for (const key of Object.keys(chipAttr)) {
    const panel = document.querySelector<HTMLElement>(
      `[data-filter-panel="${key}"]`,
    );
    if (!panel) continue;
    if (!defs[key].some((d) => d.value === stateValue(key))) {
      applyValue(key, defaultValue[key]);
    }
    panel.innerHTML = "";
    for (const d of defs[key]) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip" + (d.free ? " free-chip" : "");
      btn.setAttribute(chipAttr[key], d.value);
      btn.textContent = `${d.label} · ${d.count}`;
      btn.addEventListener("click", () => {
        applyValue(key, d.value);
        state.page = 1;
        /* Panel tutup sesudah chip dipilih: di HP panel
           Kategori setinggi toolbar menutupi paginasi. */
        document.querySelectorAll("[data-filter-panel]").forEach((panel) => {
          (panel as HTMLElement).hidden = true;
        });
        document.querySelectorAll("[data-filter-btn]").forEach((b) => {
          b.classList.remove("open");
          b.setAttribute("aria-expanded", "false");
        });
        syncFilterUi();
        render();
      });
      panel.appendChild(btn);
    }
  }
}

function applyValue(key: string, v: string) {
  if (key === "modal") state.modal = Number(v) || 99;
  else if (key === "kategori") state.kategori = v;
  else if (key === "tempat") state.tempat = v;
  else if (key === "materi") state.materi = v;
}

function render() {
  const ordered = orderedCards();
  if (grid && ordered.some((card, i) => grid.children[i] !== card)) {
    for (const card of ordered) grid.appendChild(card);
  }
  const filtered = ordered.filter(matches);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  state.page = Math.min(Math.max(1, state.page), pageCount);
  const start = (state.page - 1) * PAGE_SIZE;
  const visible = new Set(filtered.slice(start, start + PAGE_SIZE));
  cards.forEach((card) => (card.hidden = !visible.has(card)));
  if (empty) empty.hidden = filtered.length > 0;
  if (pagination) pagination.hidden = pageCount <= 1;
  if (pageNumbers) {
    pageNumbers.innerHTML = "";
    for (let n = 1; n <= pageCount; n++) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className =
        "catalog-page-btn catalog-page-number" + (n === state.page ? " on" : "");
      btn.textContent = String(n);
      btn.setAttribute(
        "aria-label",
        `Halaman katalog ${n}${n === state.page ? " (halaman aktif)" : ""}`,
      );
      btn.dataset.pageNumber = String(n);
      pageNumbers.appendChild(btn);
    }
  }
  const prev = document.querySelector<HTMLButtonElement>("[data-page-prev]");
  const next = document.querySelector<HTMLButtonElement>("[data-page-next]");
  if (prev) prev.disabled = state.page <= 1;
  if (next) next.disabled = state.page >= pageCount;
}

function goToPage(n: number) {
  state.page = n;
  render();
  const toolbar = document.querySelector<HTMLElement>(".catalog-toolbar");
  if (!toolbar || !grid) return;
  const stickyTop = Number.parseFloat(getComputedStyle(toolbar).top) || 0;
  const gridGap = Number.parseFloat(getComputedStyle(grid).marginTop) || 0;
  const gridTop = grid.getBoundingClientRect().top + window.scrollY;
  const target = gridTop - gridGap - toolbar.offsetHeight - stickyTop;
  window.scrollTo({ top: Math.max(0, target), behavior: "smooth" });
}
document
  .querySelector("[data-page-prev]")
  ?.addEventListener("click", () => goToPage(state.page - 1));
document
  .querySelector("[data-page-next]")
  ?.addEventListener("click", () => goToPage(state.page + 1));
pagination?.addEventListener("click", (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLElement>("[data-page-number]");
  if (btn) goToPage(Number(btn.dataset.pageNumber || 1));
});
/* Refresh live: chip dibangun ulang dari kartu terbaru
   (kategori/tempat/modal baru masuk, yang ditarik hilang),
   lalu saringan + paginasi dirender ulang. */
document.addEventListener("idebisnis:catalog-live", () => {
  rebuildChips();
  syncFilterUi();
  render();
});

/* Deep link: ?q=, ?materi=gratis (tombol hero), plus
   ?kategori=, ?tempat=, ?modal= — nilai yang tidak ada di
   chip data diabaikan jujur. URL disinkronkan saat filter
   berubah supaya tautan bisa dibagikan apa adanya. */
const initialParams = new URLSearchParams(location.search);
function syncUrl() {
  const p = new URLSearchParams();
  if (state.q) p.set("q", state.q);
  if (state.modal !== 99) p.set("modal", String(state.modal));
  if (state.kategori !== "Semua") p.set("kategori", state.kategori);
  if (state.tempat !== "semua") p.set("tempat", state.tempat);
  if (state.materi !== "semua") p.set("materi", state.materi);
  const qs = p.toString();
  history.replaceState(null, "", qs ? `?${qs}` : location.pathname);
}
if (initialParams.get("materi")) state.materi = initialParams.get("materi")!;
if (initialParams.get("tempat")) state.tempat = initialParams.get("tempat")!;
if (initialParams.get("kategori"))
  state.kategori = initialParams.get("kategori")!;
if (initialParams.get("modal"))
  state.modal = Number(initialParams.get("modal")) || 99;
const initialQ = initialParams.get("q") ?? "";
if (initialQ && searchInput) {
  searchInput.value = initialQ;
  state.q = normalizeSearch(initialQ);
}
if (initialParams.has("cari") && searchInput) {
  const toolbar = document.querySelector<HTMLElement>(".catalog-toolbar");
  if (toolbar && grid) {
    const stickyTop = Number.parseFloat(getComputedStyle(toolbar).top) || 0;
    const gridGap = Number.parseFloat(getComputedStyle(grid).marginTop) || 0;
    const gridTop = grid.getBoundingClientRect().top + window.scrollY;
    const target = gridTop - gridGap - toolbar.offsetHeight - stickyTop;
    window.scrollTo({ top: Math.max(0, target), behavior: "auto" });
  }
  searchInput.focus({ preventScroll: true });
}
document
  .querySelector("[data-catalog-search]")
  ?.addEventListener("submit", (e) => e.preventDefault());
searchInput?.addEventListener("input", () => {
  state.q = normalizeSearch(searchInput.value);
  state.page = 1;
  syncUrl();
  render();
});

const labels: Record<string, string> = {
  modal: "Modal",
  kategori: "Kategori",
  tempat: "Tempat",
  materi: "Materi",
};
function syncFilterUi() {
  const tempatLabel =
    TEMPAT_KATEGORI.find((t) => t.key === state.tempat)?.label ?? "";
  const values: Record<string, string> = {
    modal: state.modal === 99 ? "" : `< Rp${state.modal} jt`,
    kategori: state.kategori === "Semua" ? "" : state.kategori,
    tempat: state.tempat === "semua" ? "" : tempatLabel,
    materi:
      state.materi === "semua"
        ? ""
        : state.materi === "gratis"
          ? "Gratis"
          : state.materi[0].toUpperCase() + state.materi.slice(1),
  };
  for (const key of Object.keys(labels)) {
    const valueEl = document.querySelector(`[data-filter-value="${key}"]`);
    if (valueEl) {
      valueEl.textContent = values[key] ?? "";
      valueEl.classList.toggle(
        "free-label",
        key === "materi" && state.materi === "gratis",
      );
    }
    const btn = document.querySelector(`[data-filter-btn="${key}"]`);
    btn?.classList.toggle("active", Boolean(values[key]));
    btn?.setAttribute(
      "aria-label",
      `Filter ${labels[key]}: ${values[key] || "Semua"}`,
    );
    const clear = document.querySelector<HTMLElement>(
      `[data-filter-clear="${key}"]`,
    );
    if (clear) clear.hidden = !values[key];
    document
      .querySelectorAll(`[${chipAttr[key]}]`)
      .forEach((chip) => {
        const on = chip.getAttribute(chipAttr[key]) === stateValue(key);
        chip.classList.toggle("on", on);
        chip.setAttribute("aria-pressed", String(on));
      });
  }
  syncUrl();
}
document.querySelectorAll<HTMLButtonElement>("[data-filter-btn]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const key = btn.dataset.filterBtn ?? "";
    document.querySelectorAll("[data-filter-panel]").forEach((panel) => {
      const el = panel as HTMLElement;
      const open = el.dataset.filterPanel === key && el.hidden;
      el.hidden = !open;
    });
    document.querySelectorAll("[data-filter-btn]").forEach((other) => {
      const el = other as HTMLButtonElement;
      const panel = document.querySelector<HTMLElement>(
        `[data-filter-panel="${el.dataset.filterBtn}"]`,
      );
      const open = panel ? !panel.hidden : false;
      el.classList.toggle("open", open);
      el.setAttribute("aria-expanded", String(open));
    });
  });
});
document.querySelectorAll<HTMLButtonElement>("[data-filter-clear]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const key = btn.dataset.filterClear ?? "";
    applyValue(key, defaultValue[key] ?? "");
    state.page = 1;
    syncFilterUi();
    render();
  });
});
document.querySelector("[data-catalog-reset]")?.addEventListener("click", () => {
  Object.assign(state, {
    q: "",
    modal: 99,
    kategori: "Semua",
    tempat: "semua",
    materi: "semua",
    page: 1,
  });
  if (searchInput) searchInput.value = "";
  syncFilterUi();
  render();
});

rebuildChips();
syncFilterUi();
render();
