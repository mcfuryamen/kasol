/* Logic Compare: dipisah dari komponen visualnya (rapikan atomic
   2026-12-16). Markup ada di src/components/public/Compare.astro.
   Audit Bandingkan & Bagikan 2026-12-16: delegasi dokumen,
   modal tanpa foto, baris harga paling atas.
   Perbaikan layar pemilik 2026-12-16 (tombol terasa mati di
   webview walau probe lolos):
   (1) Delegasi SINGLETON: handler dipasang sekali per dokumen
       dan membaca DOM segar tiap klik/render (tray/modal/toast
       dicari saat dipakai, bukan closure elemen render
       pertama). Di ruang preview halaman berganti tanpa muat
       ulang dan script ini dieksekusi ulang tiap render;
       handler lama ber-DOM basi, handler ganda yang men-toggle
       dua kali, dan MutationObserver yang menumpuk tidak bisa
       lagi membuat klik Bandingkan mati/saling meniadakan.
   (2) Chunk ini TIDAK lagi mengimpor api.ts/supabase-js
       (±275KB yang harus di-parse sebelum handler terpasang
       dan sebelum CardActions di belakangnya jalan). Harga
       modal dibaca fetch REST anon langsung ke katalog
       Supabase yang sama, pola card-actions.ts. */
import { websiteSlugFor } from "../lib/slug";
import { isShown } from "../lib/shown";
import {
  LEGACY_PACKAGE_TEMPLATE,
  PACKAGE_TEMPLATE,
  packageOptions,
  resolvePackage,
  type PackageKey,
} from "../lib/package";

type Item = {
  slug: string;
  title: string;
  category: string;
  /* Materi gratis (definisi bersama catalog-live.ts /
     packageOptions): paket mana pun yang membuka materi
     gratis, termasuk hanya +SOP/paket 3. */
  free?: boolean;
  tempat: string;
  waktuMulai: string;
  modal: string;
  margin: string;
  bep: string;
  balikModal: string;
  bab: string;
  dokumen: string;
  appName: string;
};
type Pkg =
  | "blueprint"
  | "blueprint_app"
  | "blueprint_template"
  | "blueprint_app_template";
type CatalogEntry = {
  websiteSlug: string;
  status: string;
  visible?: boolean;
  active?: boolean;
  bundleApp: string;
  packages: Record<
    Pkg,
    {
      price: number | null;
      priceBefore: number | null;
      free?: boolean;
      label: string;
    }
  >;
};
type CompareState = {
  items: Item[];
  slugs: string[];
  catalog: { reachable: boolean; entries: CatalogEntry[] } | null;
  catalogPromise: Promise<void> | null;
  toastTimer: number | undefined;
  prevOverflow: string;
  lastFocused: HTMLElement | null;
  observer: MutationObserver | null;
};
const win = window as unknown as { __idebisnisCompare?: CompareState };
const state: CompareState =
  win.__idebisnisCompare ??
  (win.__idebisnisCompare = {
    items: [],
    slugs: [],
    catalog: null,
    catalogPromise: null,
    toastTimer: undefined,
    prevOverflow: "",
    lastFocused: null,
    observer: null,
  });

const bySlug = (slug: string) => state.items.find((i) => i.slug === slug);
const rupiah = (n: number) => "Rp" + Math.round(n).toLocaleString("id-ID");
const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/* DOM segar tiap dipakai: elemen tray/modal/toast berganti
   tiap halaman di ruang preview. */
const trayEl = () => document.getElementById("compare-tray");
const backdropEl = () => document.getElementById("compare-backdrop");

function loadItemsAndSlugs() {
  const dataEl = document.getElementById("compare-data");
  if (dataEl) {
    try {
      const parsed = JSON.parse(dataEl.textContent ?? "[]") as Item[];
      if (Array.isArray(parsed) && parsed.length) state.items = parsed;
    } catch {}
  }
  try {
    const parsed: unknown = JSON.parse(
      window.localStorage.getItem("idebisnis-compare") ?? "[]",
    );
    if (Array.isArray(parsed)) {
      state.slugs = parsed
        .filter((s): s is string => typeof s === "string" && !!bySlug(s))
        .filter((s, i, arr) => arr.indexOf(s) === i)
        .slice(0, 3);
    }
  } catch {
    state.slugs = [];
  }
}

function persist() {
  try {
    window.localStorage.setItem("idebisnis-compare", JSON.stringify(state.slugs));
  } catch {
    /* compare persistence is best-effort */
  }
}

function showNotice(message: string, ms = 4500) {
  const toast = document.getElementById("compare-toast");
  const toastText = document.getElementById("compare-toast-text");
  if (!toast || !toastText) return;
  toastText.textContent = message;
  toast.hidden = false;
  window.clearTimeout(state.toastTimer);
  state.toastTimer = window.setTimeout(() => {
    toast.hidden = true;
  }, ms);
}

function syncButtons() {
  document
    .querySelectorAll<HTMLButtonElement>("[data-compare-toggle]")
    .forEach((btn) => {
      const slug = btn.dataset.compareToggle ?? "";
      const on = state.slugs.includes(slug);
      btn.classList.toggle("on", on);
      btn.setAttribute("aria-pressed", String(on));
      if (!btn.classList.contains("card-compare")) {
        btn.textContent = on ? "Dipilih ✓" : "Bandingkan";
      }
      btn.setAttribute(
        "aria-label",
        on
          ? `Hapus ${btn.dataset.compareTitle} dari perbandingan`
          : `Bandingkan blueprint ${btn.dataset.compareTitle}`,
      );
    });
}

function render() {
  syncButtons();
  const tray = trayEl();
  const backdrop = backdropEl();
  if (!tray) return;
  tray.hidden = state.slugs.length === 0 || (backdrop ? !backdrop.hidden : false);
  document.body.classList.toggle("has-compare-tray", state.slugs.length > 0);
  const chips = document.getElementById("compare-tray-chips");
  if (chips) {
    chips.innerHTML = state.slugs
      .map((slug) => {
        const b = bySlug(slug);
        return b
          ? `<span class="compare-chip"><span>${esc(b.title)}</span><button type="button" aria-label="Hapus ${esc(b.title)} dari perbandingan" data-compare-remove="${esc(slug)}">×</button></span>`
          : "";
      })
      .join("");
  }
  const hint = document.getElementById("compare-tray-hint");
  if (hint) hint.hidden = state.slugs.length >= 2;
  const openBtn = document.getElementById(
    "compare-tray-open",
  ) as HTMLButtonElement | null;
  if (openBtn) {
    openBtn.disabled = state.slugs.length < 2;
    openBtn.textContent = `Bandingkan (${state.slugs.length})`;
    openBtn.setAttribute(
      "aria-label",
      state.slugs.length < 2
        ? "Bandingkan — pilih 1 blueprint lagi dulu"
        : `Bandingkan ${state.slugs.length} blueprint terpilih`,
    );
  }
}

/* Harga katalog Supabase via REST anon (sumber yang sama
   dengan api.getCatalog, tanpa supabase-js). */
function priceOrNull(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value) && value >= 0) {
    return Math.round(value);
  }
  if (typeof value === "string" && value.trim()) {
    const n = Number(value);
    if (Number.isFinite(n) && n >= 0) return Math.round(n);
  }
  return null;
}
function loadCatalog(): Promise<void> {
  if (state.catalog?.reachable) return Promise.resolve();
  if (state.catalogPromise) return state.catalogPromise;
  const tray = trayEl();
  const base = tray?.dataset.supabaseUrl ?? "";
  const anon = tray?.dataset.supabaseAnon ?? "";
  if (!base) {
    state.catalog = { reachable: false, entries: [] };
    return Promise.resolve();
  }
  state.catalogPromise = (async () => {
    try {
      const res = await fetch(
        `${base}/rest/v1/site_content?select=value&key=eq.ide_bisnis_catalog`,
        { headers: { apikey: anon, Authorization: `Bearer ${anon}` } },
      );
      if (!res.ok) throw new Error(String(res.status));
      const rows = (await res.json()) as { value: unknown }[];
      let value: unknown = rows[0]?.value;
      if (typeof value === "string") value = JSON.parse(value);
      const entries: CatalogEntry[] = [];
      if (Array.isArray(value)) {
        for (const raw of value as Record<string, any>[]) {
          if (!raw?.slug) continue;
          const packagesRaw = (raw.packages ?? {}) as Record<string, any>;
          const packages = {} as CatalogEntry["packages"];
          /* Satu baris per key paket sendiri; blueprint_template
             tidak digabung ke blueprint_app_template. */
          for (const pkg of [
            "blueprint",
            "blueprint_app",
            "blueprint_template",
            "blueprint_app_template",
          ] as const) {
            const p = (packagesRaw[pkg] ?? {}) as Record<string, any>;
            packages[pkg] = {
              price: priceOrNull(p.price),
              priceBefore: priceOrNull(p.priceBefore),
              ...(typeof p.free === "boolean" ? { free: p.free } : {}),
              label: typeof p.label === "string" ? p.label : pkg,
            };
          }
          entries.push({
            websiteSlug: websiteSlugFor(raw.slug),
            status: typeof raw.status === "string" ? raw.status : "draft",
            ...(typeof raw.visible === "boolean"
              ? { visible: raw.visible }
              : {}),
            ...(typeof raw.active === "boolean"
              ? { active: raw.active }
              : {}),
            bundleApp:
              typeof raw.bundleApp === "string" ? raw.bundleApp.trim() : "",
            packages,
          });
        }
      }
      state.catalog = { reachable: true, entries };
    } catch {
      /* Gagal baca: tampil jujur "Harga belum terbaca" dan
         boleh dicoba lagi saat modal dibuka berikutnya. */
      state.catalog = { reachable: false, entries: [] };
    } finally {
      state.catalogPromise = null;
    }
  })();
  return state.catalogPromise;
}

function priceLabel(entry: CatalogEntry | null, price: number | null): string {
  if (!state.catalog) return "Memuat harga…";
  if (!state.catalog.reachable) return "Harga belum terbaca";
  if (!isShown(entry)) return "Belum ditampilkan untuk dijual";
  if (price === null) return "Tidak ditawarkan";
  return rupiah(price);
}

function renderTable() {
  const chosen = state.slugs.map(bySlug).filter((b): b is Item => !!b);
  const entryFor = (b: Item) =>
    state.catalog?.entries.find((e) => e.websiteSlug === b.slug) ?? null;
  /* Paket efektif modul bersama lib/package (pola sama
     detail): app/app_template tanpa bundleApp tidak
     ditawarkan; template berlabel template dikirim
     blueprint_template, harga dari slot sumber. */
  const sourcePkg = (b: Item, pkg: Pkg): Pkg | null => {
    const entry = entryFor(b);
    if (!isShown(entry) || !entry) return null;
    const r = resolvePackage(
      { bundleApp: entry.bundleApp, packages: entry.packages },
      pkg as PackageKey,
    );
    /* Kunci yang teresolusi menyatu ke kunci lain (slot 4
       berlabel template, bundleApp kosong -> paket 2) tidak
       ditampilkan lagi sebagai baris paket 4 identik. */
    return r.available && r.key === pkg ? (r.sourceKey as Pkg) : null;
  };
  const priceOf = (b: Item, pkg: Pkg) => {
    const entry = entryFor(b);
    const src = sourcePkg(b, pkg);
    return entry && src ? entry.packages[src].price : null;
  };
  const isFreePkg = (b: Item, pkg: Pkg) => {
    const entry = entryFor(b);
    const src = sourcePkg(b, pkg);
    const p = entry && src ? entry.packages[src] : undefined;
    return Boolean(p?.free === true && !(p.price ?? 0));
  };
  /* Label materi gratis kepala kolom: dari katalog live
     yang terbaca (packageOptions, definisi yang sama),
     cadangan flag item SSR/event live-catalog. Baris harga
     per paket tetap jujur per paket di bawahnya. */
  const materiFree = (b: Item): boolean => {
    const entry = entryFor(b);
    if (state.catalog?.reachable && entry) {
      return (
        isShown(entry) &&
        packageOptions(
          { bundleApp: entry.bundleApp, packages: entry.packages },
          { name: b.title, chapterCount: 0, docCount: 0 },
        ).some((o) => o.offered && o.free)
      );
    }
    return b.free === true;
  };
  const priceCell = (b: Item, pkg: Pkg) => {
    const entry = entryFor(b);
    const price = priceOf(b, pkg);
    if (isFreePkg(b, pkg)) {
      return `<span class="compare-price"><span class="price-after free-label">Gratis</span></span>`;
    }
    if (price === null) {
      return `<span class="compare-price-empty"><b aria-hidden="true">—</b><small>${esc(priceLabel(entry, null))}</small></span>`;
    }
    const srcBefore = sourcePkg(b, pkg);
    const before =
      entry && srcBefore ? entry.packages[srcBefore].priceBefore : null;
    return `<span class="compare-price">${rupiah(price)}${before !== null && before > price ? `<small><s>${rupiah(before)}</s></small>` : ""}</span>`;
  };
  const normKey = (s: string) => s.trim().replace(/\s+/g, " ").toLowerCase();
  const priceKey = (b: Item, pkg: Pkg) => {
    if (isFreePkg(b, pkg)) return "gratis";
    const price = priceOf(b, pkg);
    if (price === null) return `kosong:${normKey(priceLabel(entryFor(b), null))}`;
    const srcKey = sourcePkg(b, pkg);
    const before = srcKey
      ? (entryFor(b)?.packages[srcKey].priceBefore ?? null)
      : null;
    return `harga:${price}:${before !== null && before > price ? before : ""}`;
  };
  const rows: { label: string; key: (b: Item) => string; value: (b: Item) => string }[] = [
    /* Baris harga dari SATU template paket bersama. */
    ...[...PACKAGE_TEMPLATE, LEGACY_PACKAGE_TEMPLATE].map((tpl) => ({
      label: `Harga ${tpl.label}`,
      key: (b: Item) => priceKey(b, tpl.key as Pkg),
      value: (b: Item) => priceCell(b, tpl.key as Pkg),
    })),
    { label: "Kategori", key: (b) => normKey(b.category), value: (b) => esc(b.category) },
    { label: "Tempat usaha", key: (b) => normKey(b.tempat), value: (b) => esc(b.tempat) },
    { label: "Waktu mulai", key: (b) => normKey(b.waktuMulai), value: (b) => esc(b.waktuMulai) },
    { label: "Modal (estimasi)", key: (b) => normKey(b.modal), value: (b) => esc(b.modal) },
    { label: "Margin (estimasi)", key: (b) => normKey(b.margin), value: (b) => esc(b.margin) },
    { label: "BEP (estimasi)", key: (b) => normKey(b.bep), value: (b) => esc(b.bep) },
    {
      label: "Balik modal (estimasi)",
      key: (b) => normKey(b.balikModal),
      value: (b) => esc(b.balikModal),
    },
    { label: "Bab materi", key: (b) => b.bab, value: (b) => esc(b.bab) },
    { label: "Dokumen Template", key: (b) => b.dokumen, value: (b) => esc(b.dokumen) },
    { label: "Aplikasi bundle", key: (b) => normKey(b.appName), value: (b) => esc(b.appName) },
  ];
  const rowDiff = rows.map((row) => new Set(chosen.map((b) => row.key(b))).size > 1);
  const diffCount = rowDiff.filter(Boolean).length;
  const titleEl = document.getElementById("compare-title");
  if (titleEl) titleEl.textContent = `Bandingkan ${chosen.length} blueprint`;
  const legendEl = document.getElementById("compare-legend");
  if (legendEl) {
    legendEl.innerHTML =
      `<span class="compare-diff-chip">Beda</span><span><b>${diffCount} dari ${rows.length} poin berbeda</b> — baris bertanda Beda disorot, baris tanpa tanda sama di semua blueprint terpilih.</span>`;
  }
  const scrollEl = document.getElementById("compare-scroll");
  if (!scrollEl) return;
  scrollEl.innerHTML = `
    <table class="compare-table">
      <thead><tr>
        <th scope="col" class="compare-label-cell"><span class="compare-sr-only">Aspek perbandingan</span></th>
        ${chosen
          .map(
            (b) => `<th scope="col">
              <span class="compare-col-title">${esc(b.title)}</span>
              <span class="compare-col-cat">${esc(b.category)}${materiFree(b) ? ' · <b class="free-label">Materi gratis</b>' : ""}</span>
              <a class="btn btn-deep btn-sm" href="/blueprint/${esc(b.slug)}/" aria-label="Lihat detail blueprint ${esc(b.title)}">Lihat Detail</a>
            </th>`,
          )
          .join("")}
      </tr></thead>
      <tbody>
        ${rows
          .map(
            (row, i) => `<tr class="${rowDiff[i] ? "compare-row-diff" : "compare-row-same"}">
              <th scope="row" class="compare-label-cell"><span class="compare-label-text">${esc(row.label)}</span>${rowDiff[i] ? '<span class="compare-diff-chip">Beda</span>' : ""}</th>
              ${chosen.map((b) => `<td>${row.value(b)}</td>`).join("")}
            </tr>`,
          )
          .join("")}
      </tbody>
    </table>`;
}

function openModal() {
  const backdrop = backdropEl();
  if (!backdrop) return;
  state.lastFocused = document.activeElement as HTMLElement | null;
  backdrop.hidden = false;
  state.prevOverflow = document.body.style.overflow;
  document.body.style.overflow = "hidden";
  renderTable();
  render();
  backdrop
    .querySelector<HTMLButtonElement>("[data-compare-close]")
    ?.focus({ preventScroll: true });
  if (!state.catalog?.reachable) {
    void loadCatalog().then(() => {
      const current = backdropEl();
      if (current && !current.hidden) renderTable();
    });
  }
}
function closeModal() {
  const backdrop = backdropEl();
  if (!backdrop || backdrop.hidden) return;
  backdrop.hidden = true;
  document.body.style.overflow = state.prevOverflow;
  render();
  if (state.lastFocused && document.contains(state.lastFocused)) {
    state.lastFocused.focus({ preventScroll: true });
  }
  state.lastFocused = null;
}

/* Handler dipasang SEKALI per dokumen (singleton di atas);
   eksekusi ulang sesudah pindah halaman hanya menyinkronkan
   tray/tombol ke DOM baru + observer tunggal diganti, tidak
   menumpuk. */
const alreadyRegistered = Boolean(
  (win as unknown as { __idebisnisCompareReady?: boolean })
    .__idebisnisCompareReady,
);
if (!alreadyRegistered) {
  (win as unknown as { __idebisnisCompareReady?: boolean })
    .__idebisnisCompareReady = true;
  document.addEventListener("click", (event) => {
    const target = event.target as HTMLElement;
    const removeBtn = target.closest<HTMLButtonElement>(
      "[data-compare-remove]",
    );
    if (removeBtn) {
      state.slugs = state.slugs.filter(
        (s) => s !== removeBtn.dataset.compareRemove,
      );
      persist();
      render();
      return;
    }
    if (target.closest("[data-compare-clear]")) {
      state.slugs = [];
      persist();
      closeModal();
      render();
      return;
    }
    if (target.closest("[data-compare-toast-close]")) {
      const toast = document.getElementById("compare-toast");
      if (toast) toast.hidden = true;
      return;
    }
    if (target.closest("#compare-tray-open")) {
      openModal();
      return;
    }
    if (target.closest("[data-compare-close]")) {
      closeModal();
      return;
    }
    if (target === backdropEl()) {
      closeModal();
      return;
    }
    const btn = target.closest<HTMLButtonElement>("[data-compare-toggle]");
    if (!btn) return;
    const slug = btn.dataset.compareToggle ?? "";
    if (!slug) return;
    if (!bySlug(slug)) {
      /* Slug tombol tidak ada di data perbandingan halaman ini
         (mis. kartu dashboard blueprint yang baru masuk katalog
         live): jangan diam — pakai judul tombolnya sebagai item
         cadangan supaya klik pertama tetap berumpan balik. */
      state.items = [
        ...state.items,
        {
          slug,
          title: btn.dataset.compareTitle ?? slug,
          category: "-",
          tempat: "-",
          waktuMulai: "-",
          modal: "-",
          margin: "-",
          bep: "-",
          balikModal: "-",
          bab: "-",
          dokumen: "-",
          appName: "-",
        },
      ];
    }
    if (state.slugs.includes(slug)) {
      state.slugs = state.slugs.filter((s) => s !== slug);
      persist();
      render();
      showNotice("Dihapus dari perbandingan.", 2600);
      return;
    }
    if (state.slugs.length >= 3) {
      showNotice(
        "Maksimal 3 blueprint untuk dibandingkan. Hapus salah satu pilihan dulu, baru pilih blueprint lain.",
      );
      return;
    }
    state.slugs = [...state.slugs, slug];
    persist();
    render();
    /* Umpan balik terlihat di atas layar sejak klik pertama:
       tray di bawah bisa tertutup bilah bawah aplikasi
       pembungkus, toast ini tidak. */
    showNotice(
      state.slugs.length < 2
        ? `Ditambahkan ke perbandingan (${state.slugs.length}/3). Pilih 1 blueprint lagi, lalu ketuk Bandingkan di bawah.`
        : `Ditambahkan ke perbandingan (${state.slugs.length}/3). Ketuk Bandingkan (${state.slugs.length}) di bawah untuk melihat tabelnya.`,
      3400,
    );
  });
  document.addEventListener("keydown", (e) => {
    const backdrop = backdropEl();
    if (!backdrop || backdrop.hidden) return;
    if (e.key === "Escape") {
      closeModal();
      return;
    }
    if (e.key !== "Tab") return;
    const focusable = Array.from(
      backdrop.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((el) => !el.hidden && el.offsetParent !== null);
    if (focusable.length === 0) return;
    const first = focusable[0]!;
    const last = focusable[focusable.length - 1]!;
    const active = document.activeElement as HTMLElement | null;
    if (e.shiftKey && (active === first || !backdrop.contains(active))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (active === last || !backdrop.contains(active))) {
      e.preventDefault();
      first.focus();
    }
  });
}

/* Kartu dashboard React dirender ulang (ganti tab, polling):
   tombol baru disinkronkan dari pilihan tersimpan. Observer
   tunggal: yang lama diputus tiap script jalan lagi. */
state.observer?.disconnect();
state.observer = new MutationObserver((mutations) => {
  for (const m of mutations) {
    for (const node of m.addedNodes) {
      if (
        node instanceof HTMLElement &&
        (node.matches("[data-compare-toggle]") ||
          node.querySelector("[data-compare-toggle]"))
      ) {
        syncButtons();
        return;
      }
    }
  }
});
state.observer.observe(document.body, { childList: true, subtree: true });

/* Item bandingkan dibangun ulang dari katalog live (event
   LiveCatalog): blueprint baru bisa dibandingkan, yang
   ditarik hilang dari item + pilihan tersimpan, jumlah
   bab/dokumen dari data live (dokumen hanya bila paket
   template ditawarkan). */
if (
  !(win as unknown as { __idebisnisCompareLiveReady?: boolean })
    .__idebisnisCompareLiveReady
) {
  (win as unknown as { __idebisnisCompareLiveReady?: boolean })
    .__idebisnisCompareLiveReady = true;
  document.addEventListener("idebisnis:catalog-live", (event) => {
    const detail = (
      event as CustomEvent<{ entries?: Record<string, any>[] }>
    ).detail;
    if (!Array.isArray(detail?.entries)) return;
    state.items = detail.entries.map((e) => ({
      slug: e.slug,
      title: e.name,
      category: e.category || "-",
      free: e.free === true,
      tempat: e.place || "-",
      waktuMulai: e.waktuMulai || "-",
      modal: e.modalLabel || "-",
      margin: e.margin || "-",
      bep: e.bep || "-",
      balikModal: e.balikModal || "-",
      bab: e.chapterCount ? `${e.chapterCount} bab` : "-",
      dokumen:
        e.templateOffered && e.documentCount
          ? `${e.documentCount} dokumen`
          : "-",
      appName: e.bundleApp || "-",
    }));
    const before = state.slugs.length;
    state.slugs = state.slugs.filter((slug) => bySlug(slug));
    if (state.slugs.length !== before) persist();
    render();
    const backdrop = backdropEl();
    if (backdrop && !backdrop.hidden) renderTable();
  });
}

loadItemsAndSlugs();
render();
