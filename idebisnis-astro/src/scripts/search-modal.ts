/* Logic modal pencarian header (keputusan pemilik 2026-12-17):
   ikon cari membuka modal, hasil blueprint langsung saat
   mengetik dari data katalog yang sama, klik hasil ke detail.
   Enter / "lihat semua" ke katalog dengan kata kunci (?q=).
   Tutup: tombol X, klik overlay, Escape; fokus kembali ke ikon.
   Flag `free` item = definisi bersama "materi gratis"
   (isMateriFreeEntry catalog-live.ts untuk snapshot/SSR,
   packageOptions lib/package.ts untuk refresh live):
   paket mana pun yang membuka materi gratis, termasuk
   hanya +SOP/paket 3 — label Gratis, kata cari "gratis",
   dan urutan gratis-dulu semuanya membaca flag itu.
   Halaman statis (faq/legal/checkout/dll) tidak menarik
   katalog/CMS saat dibuka (hemat egress 2026-12-25):
   pencarian di sana mulai dari snapshot build, lalu saat
   modal pertama dibuka menarik katalog live secara lazy
   memakai tarikan bersama catalog-live-data (sama seperti
   kalkulator) supaya blueprint baru tetap ketemu. Di
   halaman katalog/beranda/detail tarikan bersama itu sudah
   jalan untuk kartu/detail, jadi membuka pencarian tidak
   menambah query. */
import { fetchCatalogLive } from "./catalog-live-data";
import { websiteSlugFor } from "../lib/slug";
import { isShown } from "../lib/shown";
import { packageOptions } from "../lib/package";

type Item = {
  slug: string;
  name: string;
  category: string;
  bundleApp: string;
  imageUrl: string;
  imageAlt: string;
  free: boolean;
};

const backdrop = document.querySelector<HTMLElement>("[data-search-modal]");
const input = document.querySelector<HTMLInputElement>(
  "[data-search-modal-input]",
);
const results = document.querySelector<HTMLElement>("[data-search-results]");
const status = document.querySelector<HTMLElement>("[data-search-status]");
const allLink = document.querySelector<HTMLAnchorElement>("[data-search-all]");
const form = document.querySelector<HTMLFormElement>("[data-search-form]");

let items: Item[] = [];
try {
  items = JSON.parse(
    document.getElementById("search-modal-data")?.textContent ?? "[]",
  ) as Item[];
} catch {
  items = [];
}
/* Materi gratis selalu di depan hasil pencarian, seri
   mempertahankan urutan katalog. */
items = [...items].sort((a, b) => Number(b.free) - Number(a.free));

let opener: HTMLElement | null = null;
const MAX = 8;

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );
}

function render() {
  if (!input || !results || !status || !allLink) return;
  const q = input.value.trim().toLowerCase();
  const tokens = q.split(/\s+/).filter(Boolean);
  const matched = tokens.length
    ? items.filter((e) => {
        const hay =
          `${e.name} ${e.category} ${e.bundleApp}${e.free ? " gratis materi gratis" : ""}`.toLowerCase();
        return tokens.every((t) => hay.includes(t));
      })
    : items;
  const shown = matched.slice(0, MAX);
  status.textContent = tokens.length
    ? matched.length
      ? `${matched.length} blueprint ketemu`
      : `Tidak ketemu blueprint untuk “${input.value.trim()}”. Coba kata lain ya.`
    : "Blueprint pilihan buat kamu";
  results.innerHTML = shown
    .map(
      (e) => `
      <a class="search-modal-item" href="/blueprint/${esc(e.slug)}/">
        ${
          e.imageUrl
            ? `<img src="${esc(e.imageUrl)}" alt="${esc(e.imageAlt)}" width="72" height="48" loading="lazy" decoding="async" />`
            : `<span class="search-modal-thumb" aria-hidden="true"></span>`
        }
        <span class="search-modal-item-text">
          <span class="search-modal-item-name">${esc(e.name)}</span>
          <span class="search-modal-item-meta">${esc(e.category)}${e.free ? ' · <b class="search-modal-free">Gratis</b>' : ""}</span>
        </span>
      </a>`,
    )
    .join("");
  allLink.href = q ? `/katalog/?q=${encodeURIComponent(q)}` : "/katalog/";
  allLink.textContent = q
    ? `Lihat semua hasil “${input.value.trim()}” di katalog →`
    : "Lihat semua di katalog →";
}

/* Refresh lazy dari katalog live, dipicu bukaan pertama
   modal pencarian. Modal langsung tampil dari snapshot
   build/render server; saat data live tiba, daftar item
   diganti dan hasil dirender ulang untuk kata kunci yang
   sedang diketik (render membaca input.value apa adanya,
   fokus dan ketikan tidak disentuh). Normalisasi entri dan
   definisi gratis sama persis dengan siaran
   "idebisnis:catalog-live" dari LiveCatalog, jadi hasil
   pencarian halaman statis dan halaman katalog tidak beda
   aturan. Gagal tarik tidak mengunci: snapshot tetap
   dipakai sebagai cadangan dan bukaan berikutnya boleh
   mencoba lagi. */
const liveHost = document.querySelector<HTMLElement>("[data-search-live]");
const liveBase = liveHost?.dataset.supabaseUrl ?? "";
const liveAnon = liveHost?.dataset.supabaseAnon ?? "";
let liveStarted = false;
function refreshSearchLive() {
  if (liveStarted || !liveBase || !liveAnon) return;
  liveStarted = true;
  void (async () => {
    try {
      const live = await fetchCatalogLive(liveBase, liveAnon);
      if (!live.entries) {
        liveStarted = false;
        return;
      }
      const text = (v: unknown): string | null =>
        typeof v === "string" && v.trim() ? v.trim() : null;
      items = live.entries
        .filter((e) => isShown(e) && typeof e.slug === "string")
        .map((e) => {
          const slug = websiteSlugFor(e.slug);
          const name = text(e.name) ?? slug;
          const free = packageOptions(
            { bundleApp: text(e.bundleApp), packages: e.packages ?? {} },
            { name: "", chapterCount: 0, docCount: 0 },
          ).some((o) => o.offered && o.free);
          return {
            slug,
            name,
            category: text(e.category) ?? "",
            bundleApp: text(e.bundleApp) ?? "",
            imageUrl: text(e.imageUrl) ?? text(e.image_url) ?? "",
            imageAlt: text(e.imageAlt) ?? name,
            free,
          };
        })
        .sort((a, b) => Number(b.free) - Number(a.free));
      render();
    } catch {
      liveStarted = false; /* snapshot build tetap dipakai */
    }
  })();
}

function open(from: HTMLElement) {
  if (!backdrop || !input) return;
  opener = from;
  backdrop.hidden = false;
  document.documentElement.classList.add("search-modal-open");
  render();
  input.focus({ preventScroll: true });
  input.select();
  refreshSearchLive();
}

function close() {
  if (!backdrop) return;
  backdrop.hidden = true;
  document.documentElement.classList.remove("search-modal-open");
  opener?.focus({ preventScroll: true });
  opener = null;
}

document.querySelectorAll<HTMLElement>("[data-search-open]").forEach((btn) => {
  btn.addEventListener("click", (e) => {
    e.preventDefault();
    open(btn);
  });
});
backdrop?.addEventListener("click", (e) => {
  if (e.target === backdrop) close();
});
document
  .querySelector("[data-search-close]")
  ?.addEventListener("click", close);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && backdrop && !backdrop.hidden) close();
});
input?.addEventListener("input", render);
/* Pencarian dibangun ulang dari katalog live (event
   LiveCatalog): blueprint baru masuk, yang ditarik hilang,
   label Gratis mengikuti status live — snapshot build tidak
   lagi tampil sebagai live sesudah refresh. */
document.addEventListener("idebisnis:catalog-live", (event) => {
  const detail = (event as CustomEvent<{ entries?: Item[] }>).detail;
  if (!Array.isArray(detail?.entries)) return;
  items = detail.entries
    .map((e) => ({
      slug: e.slug,
      name: e.name,
      category: e.category ?? "",
      bundleApp: e.bundleApp ?? "",
      imageUrl: e.imageUrl ?? "",
      imageAlt: e.imageAlt ?? e.name,
      free: e.free === true,
    }))
    .sort((a, b) => Number(b.free) - Number(a.free));
  render();
});
form?.addEventListener("submit", (e) => {
  e.preventDefault();
  const q = input?.value.trim() ?? "";
  location.href = q ? `/katalog/?q=${encodeURIComponent(q)}` : "/katalog/";
});
