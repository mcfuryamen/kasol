/* Logic halaman katalog: cari + filter + paginasi grid utama
   (maks 12 kartu/halaman, kartu pilihan di luar hitungan) +
   titik indikator kartu pilihan. Markup di src/pages/katalog.astro;
   samakan PAGE_SIZE dengan CATALOG_PAGE_SIZE di sana. */
const PAGE_SIZE = 12;
const state = { q: "", modal: 99, kategori: "Semua", rumah: false, gratis: false, page: 1 };
const grid = document.getElementById("catalog-grid");
const cards = Array.from(
  grid?.querySelectorAll<HTMLElement>("[data-blueprint-card]") ?? [],
);
const empty = document.getElementById("catalog-empty");
const pagination = document.getElementById("catalog-pagination");
const pageNumbers = document.getElementById("catalog-page-numbers");
const searchInput = document.querySelector<HTMLInputElement>("#catalog-search");

function matches(card: HTMLElement) {
  if (card.dataset.liveHidden) return false;
  if (state.q && !(card.dataset.search ?? "").includes(state.q)) return false;
  const modalMin = Number(card.dataset.modalMin || 0);
  if (modalMin > state.modal * 1_000_000) return false;
  if (state.kategori !== "Semua" && card.dataset.category !== state.kategori)
    return false;
  if (state.rumah && !(card.dataset.tempat ?? "").toLowerCase().includes("rumah"))
    return false;
  if (state.gratis && card.dataset.free !== "1") return false;
  return true;
}

/* Urutan grid gratis→termurah dibaca dari data kartu
   (data-free definisi materi gratis + data-sort-price dari
   catalog-live.ts, disinkronkan refresh live): kartu yang
   baru menjadi gratis sesudah refresh ikut pindah ke depan
   dan terfilter benar, bukan tertinggal di urutan snapshot.
   Seri mempertahankan urutan awal katalog. */
const urutanAwal = new Map(cards.map((card, i) => [card, i]));
function orderedCards() {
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

function render() {
  const ordered = orderedCards();
  if (grid && ordered.some((card, i) => grid.children[i] !== card)) {
    for (const card of ordered) grid.appendChild(card);
  }
  /* Filter Materi gratis (termasuk deep link ?materi=gratis dari
     tombol hero "Mulai dari yang Gratis", keputusan pemilik
     2026-12-18): yang tampil hanya blueprint gratis. Kartu
     pilihan ikut disaring dengan aturan yang sama — pilihan
     yang materinya gratis tetap tampil, yang berbayar
     disembunyikan — supaya jumlah kartu gratis yang terlihat
     sama persis dengan hitungan chip. */
  const picks = document.querySelector<HTMLElement>(".catalog-picks");
  const pickCards = Array.from(
    picks?.querySelectorAll<HTMLElement>("[data-blueprint-card]") ?? [],
  );
  let pickTerlihat = 0;
  for (const card of pickCards) {
    const terlihat =
      !card.dataset.liveHidden &&
      (!state.gratis || card.dataset.free === "1");
    card.hidden = !terlihat;
    if (terlihat) pickTerlihat += 1;
  }
  if (picks) picks.hidden = pickTerlihat === 0;
  const dotsWrap = picks?.querySelector<HTMLElement>(".catalog-picks-dots");
  if (dotsWrap) dotsWrap.hidden = state.gratis;
  /* Hitungan chip Materi gratis = kartu gratis yang
     benar-benar tampil (pilihan + grid, unik per slug,
     bukan yang ditarik refresh live). */
  const freeChip = document.querySelector<HTMLElement>(
    '[data-chip-materi="gratis"]',
  );
  if (freeChip) {
    const slugs = new Set(
      [...pickCards, ...cards]
        .filter(
          (card) => card.dataset.free === "1" && !card.dataset.liveHidden,
        )
        .map((card) => card.dataset.slug ?? ""),
    );
    freeChip.textContent = `Materi gratis · ${slugs.size}`;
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
  /* Pindah halaman: scroll fokus ke baris cari/filter saja
     (keputusan pemilik 2026-12-16), BUKAN ke paling atas
     halaman (kepala katalog + kartu pilihan di atasnya tidak
     ditampilkan lagi). Baris itu sticky di bawah header, jadi
     scrollIntoView tidak bisa dipakai apa adanya (posisinya
     yang sedang menempel yang terbaca); posisi alaminya
     dihitung dari grid tepat di bawahnya, lalu digeser
     sebesar offset sticky-nya supaya mendarat persis menempel
     di bawah header dengan kartu halaman baru di bawahnya. */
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
/* Refresh katalog live (LiveCatalog) mengubah kartu yang tampil;
   paginasi dirender ulang supaya tetap 12 kartu/halaman dan
   kontrolnya tidak hilang tertutup semua kartu yang dibuka lagi. */
document.addEventListener("idebisnis:catalog-live", render);

const initialParams = new URLSearchParams(location.search);
/* Deep link filter gratis (?materi=gratis): chip Materi gratis
   langsung aktif saat katalog dibuka, status gratis tetap dari
   data paket (data-free kartu), bukan hardcode slug. */
if (initialParams.get("materi") === "gratis") {
  state.gratis = true;
  document
    .querySelectorAll<HTMLButtonElement>("[data-chip-materi]")
    .forEach((chip) => {
      const on = chip.dataset.chipMateri === "gratis";
      chip.classList.toggle("on", on);
      chip.setAttribute("aria-pressed", String(on));
    });
}
const initialQ = initialParams.get("q") ?? "";
if (initialQ && searchInput) {
  searchInput.value = initialQ;
  state.q = initialQ.trim().toLowerCase();
}
/* Tombol ikon pencarian di navigasi tab detail (?cari=1,
   keputusan pemilik 2026-12-16): langsung membuka pencarian
   katalog — scroll ke baris cari/filter (posisi alaminya,
   pola goToPage) dan kolom cari fokus siap ketik. */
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
  state.q = searchInput.value.trim().toLowerCase();
  state.page = 1;
  render();
});

const labels: Record<string, string> = {
  modal: "Modal",
  kategori: "Kategori",
  tempat: "Tempat",
  materi: "Materi",
};
function syncFilterUi() {
  const values: Record<string, string> = {
    modal: state.modal === 99 ? "" : `< Rp${state.modal} jt`,
    kategori: state.kategori === "Semua" ? "" : state.kategori,
    tempat: state.rumah ? "Dari rumah" : "",
    materi: state.gratis ? "Gratis" : "",
  };
  for (const key of Object.keys(labels)) {
    const valueEl = document.querySelector(`[data-filter-value="${key}"]`);
    if (valueEl) {
      valueEl.textContent = values[key] ?? "";
      valueEl.classList.toggle("free-label", key === "materi" && state.gratis);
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
  }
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
const chipGroups: [string, (v: string) => void][] = [
  ["data-chip-modal", (v) => (state.modal = Number(v))],
  ["data-chip-kategori", (v) => (state.kategori = v)],
  ["data-chip-tempat", (v) => (state.rumah = v === "rumah")],
  ["data-chip-materi", (v) => (state.gratis = v === "gratis")],
];
for (const [attr, apply] of chipGroups) {
  document.querySelectorAll<HTMLButtonElement>(`[${attr}]`).forEach((chip) => {
    chip.addEventListener("click", () => {
      apply(chip.getAttribute(attr) ?? "");
      document.querySelectorAll(`[${attr}]`).forEach((other) => {
        other.classList.toggle("on", other === chip);
        other.setAttribute("aria-pressed", String(other === chip));
      });
      state.page = 1;
      syncFilterUi();
      render();
    });
  });
}
const resets: Record<string, () => void> = {
  modal: () => (state.modal = 99),
  kategori: () => (state.kategori = "Semua"),
  tempat: () => (state.rumah = false),
  materi: () => (state.gratis = false),
};
document.querySelectorAll<HTMLButtonElement>("[data-filter-clear]").forEach((btn) => {
  btn.addEventListener("click", () => {
    resets[btn.dataset.filterClear ?? ""]?.();
    state.page = 1;
    syncFilterUi();
    render();
  });
});
document.querySelector("[data-catalog-reset]")?.addEventListener("click", () => {
  Object.assign(state, { q: "", modal: 99, kategori: "Semua", rumah: false, gratis: false, page: 1 });
  if (searchInput) searchInput.value = "";
  syncFilterUi();
  render();
});

/* Titik indikator kartu pilihan (swipe HP). */
const picksGrid = document.getElementById("catalog-picks-grid");
const dots = Array.from(
  document.querySelectorAll<HTMLButtonElement>("[data-pick-dot]"),
);
picksGrid?.addEventListener("scroll", () => {
  const children = Array.from(picksGrid.children) as HTMLElement[];
  const center = picksGrid.scrollLeft + picksGrid.clientWidth / 2;
  let best = 0;
  let bestDist = Infinity;
  children.forEach((child, i) => {
    const dist = Math.abs(child.offsetLeft + child.clientWidth / 2 - center);
    if (dist < bestDist) {
      bestDist = dist;
      best = i;
    }
  });
  dots.forEach((dot, i) => dot.classList.toggle("on", i === best));
});
dots.forEach((dot, i) => {
  dot.addEventListener("click", () => {
    const child = picksGrid?.children[i] as HTMLElement | undefined;
    child?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  });
});

syncFilterUi();
render();
