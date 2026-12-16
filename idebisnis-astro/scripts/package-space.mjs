/* Paket ruang Muse (artifact statis satu entry) dari dist/ Astro.
 *
 * Satu file HTML mandiri: CSS inline, logo data URI, semua JS
 * dibundle esbuild lalu diimpor via blob URL, halaman dist menjadi
 * rute hash (#/katalog/ dst) + halaman 404 untuk rute tak dikenal.
 * Hanya untuk pratinjau ruang; output produksi tetap dist/ URL
 * bersih apa adanya.
 *
 * Perbaikan bug bounty 2026-12-12:
 * - Script dipanen dari SELURUH dokumen (head, body, dan ekor
 *   sesudah </body>/</html> — Astro menaruh script hoisted detail
 *   + katalog di sana; versi lama membuangnya diam-diam sehingga
 *   tab Template, pilihan paket, harga live, dan cari/filter
 *   katalog mati di ruang).
 * - Chunk dieksekusi ulang tiap render (blob URL segar per render)
 *   supaya kunjungan ulang banding/kalkulator/legal/detail hidup;
 *   modul ter-cache tidak lagi membuat DOM baru tanpa binding.
 * - Router: intersep submit form pencarian, dengarkan popstate,
 *   anchor dalam-halaman (#cara-kerja, #konten) scroll/fokus
 *   (bukan nyasar katalog), hash lama era React diterjemahkan,
 *   rute tak dikenal menampilkan 404 jujur.
 * - Deterministik: semua readdir diurutkan; CSS semua file
 *   digabung; chunk yang dirujuk halaman wajib ada (gagal keras),
 *   chunk yatim diperingatkan + tidak dibundle.
 *
 * Jalankan sesudah `npm run build`:  node scripts/package-space.mjs
 * Hasil: space/ide-bisnis-astro.html
 */
import { build } from "esbuild";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const outDir = join(root, "space");
mkdirSync(outDir, { recursive: true });

const read = (p) => readFileSync(p, "utf8");
const sorted = (dir) => readdirSync(dir).sort();
const logoData = "data:image/png;base64," + readFileSync(join(dist, "logo-kasirsolo.png")).toString("base64");
const faviconData = "data:image/png;base64," + readFileSync(join(dist, "favicon-32x32.png")).toString("base64");
const themeInit = read(join(dist, "theme-init.js"));

/* CSS: SEMUA stylesheet dist digabung urut nama (CSS kedua tidak
   lagi terbuang senyap). @import font Google tetap (jaringan);
   bila diblokir ruang, font jatuh ke sans sistem. */
const astroDir = join(dist, "_astro");
const cssFiles = sorted(astroDir).filter((f) => f.endsWith(".css"));
if (cssFiles.length === 0) throw new Error("package-space: tidak ada CSS di dist/_astro");
const css = cssFiles.map((f) => read(join(astroDir, f))).join("\n");

function* htmlFiles(dir) {
  for (const name of sorted(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* htmlFiles(p);
    else if (name === "index.html") yield p;
  }
}


/* Navigasi path bersih (location.assign / location.href=) diarahkan
   ke router hash ruang. Hanya di paket ruang, bukan dist. */
const spaceNav = (code) =>
  code
    .replaceAll("window.location.assign(", "window.__spaceGo(")
    .replaceAll("location.assign(", "window.__spaceGo(")
    .replace(/window\.location\.href\s*=\s*(`[^`]*`|"[^"]*"|'[^']*')/g, "window.__spaceGo($1)");

const decodeEntities = (s) =>
  s
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");

/* Panen halaman: rute + 404.html. Script dikumpulkan dari seluruh
   dokumen dalam urutan tampil; JSON data (compare-data dll) tetap
   di body; JSON-LD dan redirect hash lama dilewati dengan catatan
   (router paket menangani hash lama; SEO tidak berlaku di ruang). */
const pageFiles = [...htmlFiles(dist)];
const notFoundFile = join(dist, "404.html");
if (!existsSync(notFoundFile)) {
  throw new Error("package-space: dist/404.html tidak ada — build dulu (src/pages/404.astro)");
}
const pages = {};
const referencedChunks = new Set();
let skippedJsonLd = 0;
let skippedLegacy = 0;

for (const file of [...pageFiles, notFoundFile]) {
  const is404 = file === notFoundFile;
  const route = "/" + relative(dist, dirname(file)).split("\\").join("/");
  const routeKey = is404 ? "/404/" : route === "/" ? "/" : route + "/";
  const html = read(file);
  const title = decodeEntities((html.match(/<title>([^<]*)<\/title>/) || [])[1] || "Ide Bisnis Astro");
  const bodyMatch = html.match(/<body[^>]*>([\s\S]*)<\/body>/);
  if (!bodyMatch) throw new Error(`package-space: <body> tidak ditemukan di ${file}`);
  let body = bodyMatch[1];
  const head = html.split(/<body[^>]*>/)[0];
  const tail = html.slice(html.indexOf("</body>") + "</body>".length);

  const scripts = [];
  const seenScript = new Set();
  const addScript = (entry) => {
    const key = entry.chunk ? "chunk:" + entry.chunk : "code:" + entry.code;
    if (seenScript.has(key)) return;
    seenScript.add(key);
    scripts.push(entry);
    if (entry.chunk) referencedChunks.add(entry.chunk);
  };
  const harvest = (chunkHtml, { keepJsonData }) => {
    return chunkHtml.replace(/<script([^>]*)>([\s\S]*?)<\/script>/g, (m, attrs, code) => {
      if (/type="application\/json"/.test(attrs)) return keepJsonData ? m : "";
      if (/type="application\/ld\+json"/.test(attrs)) {
        skippedJsonLd += 1;
        return "";
      }
      if (/data-legacy-redirect/.test(attrs)) {
        skippedLegacy += 1;
        return "";
      }
      const src = (attrs.match(/src="([^"]+)"/) || [])[1];
      if (src) {
        if (src.endsWith("theme-init.js")) return ""; /* global di head paket */
        addScript({ chunk: src.split("/").pop() });
      } else if (code.trim()) {
        addScript({ code: spaceNav(code) });
      }
      return "";
    });
  };
  harvest(head, { keepJsonData: false });
  body = harvest(body, { keepJsonData: true });
  const tailRest = harvest(tail, { keepJsonData: false }).replace(/<\/?html>/g, "").trim();
  if (tailRest) {
    console.warn(`package-space: PERINGATAN isi non-script sesudah </body> di ${routeKey}: ${tailRest.slice(0, 120)}`);
  }

  /* Style inline per halaman (island) dikumpulkan. */
  const styles = [];
  body = body.replace(/<style[^>]*>([\s\S]*?)<\/style>/g, (m, code) => {
    styles.push(code);
    return "";
  });

  body = body
    .replaceAll('src="/logo-kasirsolo.png"', `src="${logoData}"`)
    /* Aset publik lokal (ilustrasi mitra/paket/avatar) di-inline
       data URI; di ruang tidak ada subresource eksternal. */
    .replace(/src="\/([\w.-]+\.(?:webp|png|jpg))"/g, (m, file) => {
      const path = join(dist, file);
      if (!existsSync(path)) return m;
      const mime = file.endsWith(".webp")
        ? "image/webp"
        : file.endsWith(".jpg")
          ? "image/jpeg"
          : "image/png";
      return `src="data:${mime};base64,${readFileSync(path).toString("base64")}"`;
    })
    /* Tautan internal absolut -> rute hash ruang. */
    .replace(/href="\/([^"]*)"/g, (m, rest) => {
      if (rest.startsWith("_astro/") || /\.(png|xml|webmanifest|txt)$/.test(rest.split("?")[0])) return 'href="#"';
      if (rest.startsWith("#")) return `href="#${rest.slice(1)}"`;
      return `href="#/${rest}"`;
    })
    /* Island: component/renderer-url diganti blob saat render. */
    .replace(/component-url="\/_astro\/([^"]+)" component-export="[^"]*"/g, (m, name) => {
      referencedChunks.add(name);
      return `data-space-component="${name}"`;
    })
    .replace(/renderer-url="\/_astro\/([^"]+)"/g, (m, name) => {
      referencedChunks.add(name);
      return `data-space-renderer="${name}"`;
    });

  pages[routeKey] = { title, body, scripts, styles };
}

/* Bundle tiap chunk yang DIRUJUK halaman jadi satu modul mandiri
   (impor antar-chunk diselesaikan esbuild, minify). Chunk baru
   yang dirujuk halaman otomatis ikut; chunk yatim (tidak dirujuk
   dan tidak diimpor chunk lain) diperingatkan dan tidak dibundle
   sebagai beban mati. Chunk dirujuk tapi file hilang = gagal. */
const allJs = sorted(astroDir).filter((f) => f.endsWith(".js"));
const importedBy = new Set();
for (const f of allJs) {
  for (const m of read(join(astroDir, f)).matchAll(/from\s*["']\.\/([^"']+\.js)["']|import\s*["']\.\/([^"']+\.js)["']/g)) {
    importedBy.add(m[1] || m[2]);
  }
}
for (const name of referencedChunks) {
  if (!allJs.includes(name)) {
    throw new Error(`package-space: chunk dirujuk halaman tapi tidak ada di dist/_astro: ${name}`);
  }
}
const orphans = allJs.filter((f) => !referencedChunks.has(f) && !importedBy.has(f));
if (orphans.length) {
  console.warn(`package-space: PERINGATAN chunk yatim tidak dibundle: ${orphans.join(", ")}`);
}

const chunks = {};
for (const f of [...referencedChunks].sort()) {
  const res = await build({
    entryPoints: [join(astroDir, f)],
    bundle: true,
    format: "esm",
    write: false,
    minify: true,
    logLevel: "silent",
  });
  chunks[f] = spaceNav(res.outputFiles[0].text);
}

/* Island: component (PrivateApp) dan renderer (client) wajib berbagi
   satu instans React. Bundle keduanya jadi satu modul: default =
   renderer, named export PrivateApp = component (atribut
   component-export disetel saat render). Kedua nama chunk menunjuk
   kode yang sama; router memakai satu blob URL per isi per render. */
{
  const priv = Object.keys(chunks).find((f) => f.startsWith("PrivateApp"));
  const client = Object.keys(chunks).find((f) => f.startsWith("client"));
  if (!priv || !client) throw new Error("package-space: chunk PrivateApp/client tidak ditemukan");
  const res = await build({
    stdin: {
      contents:
        `import PrivateApp from ${JSON.stringify(join(astroDir, priv))};\n` +
        `import renderer from ${JSON.stringify(join(astroDir, client))};\n` +
        `export { PrivateApp };\nexport default renderer;\n`,
      resolveDir: root,
      loader: "js",
    },
    bundle: true, format: "esm", write: false, minify: true, logLevel: "silent",
  });
  const combined = spaceNav(res.outputFiles[0].text);
  chunks[priv] = combined;
  chunks[client] = combined;
}

/* Gambar data-URI yang sama berulang antarhalaman (thumbnail blueprint
   di beranda+katalog+detail): simpan sekali, body memakai penanda
   __SPACE_IMG_n__ yang diganti saat render. */
const images = [];
const imageIndex = new Map();
for (const page of Object.values(pages)) {
  page.body = page.body.replace(/data:image\/[^"]+/g, (uri) => {
    if (!imageIndex.has(uri)) {
      imageIndex.set(uri, images.length);
      images.push(uri);
    }
    return "__SPACE_IMG_" + imageIndex.get(uri) + "__";
  });
}

/* Chunk ber-isi sama (PrivateApp/client gabungan) disimpan sekali. */
const chunkCodes = [];
const chunkRefs = {};
for (const name of Object.keys(chunks).sort()) {
  const code = chunks[name];
  let i = chunkCodes.indexOf(code);
  if (i < 0) { i = chunkCodes.length; chunkCodes.push(code); }
  chunkRefs[name] = i;
}
const payload = JSON.stringify({ pages, chunkCodes, chunkRefs, images }).replaceAll("</script", "<\\/script");

const out = `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="description" content="Pratinjau ruang Ide Bisnis by KasirSolo — blueprint bisnis siap jalan.">
<title>Ide Bisnis Astro</title>
<link rel="icon" type="image/png" href="${faviconData}">
<script>${themeInit}</script>
<style>${css}</style>
<style id="space-page-style"></style>
</head>
<body>
<div id="space-root"></div>
<script>
const DATA = ${payload};
/* Blob URL segar per render per isi chunk: modul dieksekusi ulang
   untuk DOM baru (kunjungan ulang hidup), sedangkan component +
   renderer island berbagi satu URL dalam render yang sama. */
let renderChunkUrls = new Map();
function chunkUrl(name) {
  const idx = DATA.chunkRefs[name];
  if (idx === undefined) throw new Error("chunk tidak dikenal: " + name);
  if (!renderChunkUrls.has(idx)) {
    const url = URL.createObjectURL(new Blob([DATA.chunkCodes[idx]], { type: "text/javascript" }));
    renderChunkUrls.set(idx, url);
    setTimeout(() => URL.revokeObjectURL(url), 120000);
  }
  return renderChunkUrls.get(idx);
}
const SLUGS = ["snack-box-rumahan", "dimsum-frozen", "kopi-gerobak", "laundry-kiloan", "toko-kelontong", "rosok-lapak"];
const PKGS = ["blueprint", "blueprint_app", "blueprint_app_template"];
/* Hash lama era React -> rute hash ruang (cermin redirect dist). */
function legacyRoute(hash) {
  const parts = hash.replace(/^#\\/?/, "").split("/").filter(Boolean);
  const head = parts[0], a = parts[1], b = parts[2], c = parts[3];
  const slug = SLUGS.indexOf(a) >= 0 ? a : null;
  if (head === "beranda") return "#/";
  if (head === "katalog") return "#/katalog/";
  if (head === "detail") {
    if (!slug) return "#/katalog/";
    const q = [];
    if (PKGS.indexOf(b) >= 0) q.push("paket=" + b);
    if (b === "template" || c === "template") q.push("tab=template");
    return "#/blueprint/" + slug + "/" + (q.length ? "?" + q.join("&") : "");
  }
  if (head === "belajar") return slug ? "#/belajar/" + slug + "/" : "#/saya/";
  if (head === "template") return slug ? "#/template/" + slug + "/" + (b && /^[\\w-]+$/.test(b) ? b + "/" : "") : "#/saya/";
  if (head === "checkout") return slug ? "#/checkout/?slug=" + slug + "&paket=" + (PKGS.indexOf(b) >= 0 ? b : "blueprint_app") : "#/katalog/";
  if (head === "blueprint-saya" || head === "verifikasi") return "#/saya/";
  if (head === "syarat" || head === "refund" || head === "privasi" || head === "faq") return "#/" + head + "/";
  if (head === "kalkulator") return "#/kalkulator/" + (slug ? "?blueprint=" + slug : "");
  return null;
}
const LEGACY_HEAD = /^(beranda|katalog|detail|belajar|template|checkout|blueprint-saya|verifikasi|syarat|refund|privasi|faq|kalkulator)(\\/|$)/;
let currentHash = null;
let pendingAnchor = null;
function scrollToAnchor(id) {
  const el = document.getElementById(id);
  if (!el) return false;
  el.scrollIntoView({ behavior: "smooth", block: "start" });
  if (id === "konten") el.focus({ preventScroll: true });
  return true;
}
window.__spaceGo = function (path) {
  if (/^https?:/.test(path)) { location.href = path; return; }
  const p = path.startsWith("/") ? path : "/" + path;
  const hashAt = p.indexOf("#");
  if (hashAt >= 0) {
    const routePart = p.slice(0, hashAt) || "/";
    const frag = p.slice(hashAt + 1);
    if (frag === "template" && routePart.startsWith("/blueprint/")) {
      location.hash = "#" + routePart + "?tab=template";
      return;
    }
    pendingAnchor = frag;
    const target = "#" + routePart;
    if (location.hash === target) {
      pendingAnchor = null;
      scrollToAnchor(frag);
    } else {
      location.hash = target;
    }
    return;
  }
  if (location.hash === "#" + p) render(true);
  else location.hash = "#" + p;
};
function parseHash() {
  let h = location.hash.replace(/^#/, "");
  if (!h.startsWith("/")) h = "/" + h;
  const hashAt = h.indexOf("#");
  let fragment = "";
  if (hashAt >= 0) { fragment = h.slice(hashAt + 1); h = h.slice(0, hashAt); }
  const qAt = h.indexOf("?");
  const path = qAt >= 0 ? h.slice(0, qAt) : h;
  const query = qAt >= 0 ? h.slice(qAt + 1) : "";
  return {
    path: path === "" ? "/" : path.endsWith("/") ? path : path + "/",
    query,
    fragment,
  };
}
let renderSeq = 0;
async function render(force) {
  const hash = location.hash;
  if (!force && hash === currentHash) return;
  /* Anchor dalam-halaman (#cara-kerja, #konten, #faq): scroll/fokus,
     jangan render ulang / nyasar katalog. */
  if (hash && !hash.startsWith("#/") && !LEGACY_HEAD.test(hash.slice(1))) {
    const id = hash.slice(1);
    if (currentHash !== null && scrollToAnchor(id)) {
      history.replaceState(null, "", currentHash);
      return;
    }
    if (currentHash === "#/") {
      /* sudah di beranda tapi anchor tidak ada: diam di tempat */
      history.replaceState(null, "", currentHash);
      return;
    }
    /* anchor tak ada di halaman kini (atau muat awal): beranda lalu scroll */
    pendingAnchor = id;
    if (currentHash === null) {
      history.replaceState(null, "", "#/");
      return render(true);
    }
    location.hash = "#/";
    return;
  }
  if (hash && !hash.startsWith("#/") && LEGACY_HEAD.test(hash.slice(1))) {
    const target = legacyRoute(hash);
    if (target) {
      history.replaceState(null, "", target);
      return render(true);
    }
  }
  currentHash = location.hash;
  const seq = ++renderSeq;
  renderChunkUrls = new Map();
  const parsed = parseHash();
  let { path, query } = parsed;
  if (parsed.fragment === "template" && path.startsWith("/blueprint/")) {
    const params = new URLSearchParams(query);
    params.set("tab", "template");
    query = params.toString();
  } else if (parsed.fragment) {
    pendingAnchor = parsed.fragment;
  }
  const page = DATA.pages[path] || DATA.pages["/404/"];
  /* Query rute hash disalin ke URL asli agar location.search terbaca
     script halaman (checkout/detail/kalkulator) seperti di hosting. */
  try {
    const url = new URL(location.href);
    url.search = query ? "?" + query : "";
    history.replaceState(null, "", url);
  } catch (e) {}
  document.title = page.title;
  document.getElementById("space-page-style").textContent = page.styles.join("\\n");
  document.body.style.overflow = "";
  document.body.classList.remove("has-compare-tray");
  const rootEl = document.getElementById("space-root");
  /* Atribut island dipasang di string SEBELUM innerHTML: astro-island
     ter-upgrade seketika saat disisipkan; memasang component-url
     sesudahnya balapan dan hidrasi gagal ("resolve 'null'"). */
  rootEl.innerHTML = page.body
    .replace(/__SPACE_IMG_(\\d+)__/g, (m, i) => DATA.images[Number(i)])
    .replace(/data-space-component="([^"]+)"/g, (m, n) => 'component-url="' + chunkUrl(n) + '" component-export="PrivateApp"')
    .replace(/data-space-renderer="([^"]+)"/g, (m, n) => 'renderer-url="' + chunkUrl(n) + '"');
  if (!pendingAnchor) window.scrollTo(0, 0);
  for (const s of page.scripts) {
    if (seq !== renderSeq) return;
    try {
      if (s.chunk) await import(chunkUrl(s.chunk));
      else if (/^\\s*(import|export)[\\s{*]/m.test(s.code)) {
        /* Script inline modul: blob segar supaya jalan lagi tiap render */
        const url = URL.createObjectURL(new Blob([s.code], { type: "text/javascript" }));
        try { await import(url); } finally { setTimeout(() => URL.revokeObjectURL(url), 60000); }
      } else {
        /* Script klasik dibungkus IIFE: const/let tingkat atas tidak
           bentrok ("already declared") saat render berikutnya. */
        const el = document.createElement("script");
        el.textContent = "(function(){\\n" + s.code + "\\n})();";
        document.body.appendChild(el);
        el.remove();
      }
    } catch (e) { console.error("space script", s.chunk || "inline", e); }
  }
  if (pendingAnchor && seq === renderSeq) {
    const id = pendingAnchor;
    pendingAnchor = null;
    if (!scrollToAnchor(id)) window.scrollTo(0, 0);
  }
}
/* Klik capture-phase: anchor absolut island tidak boleh lolos keluar
   paket walau ada stopPropagation di bubble phase. */
document.addEventListener("click", (e) => {
  const a = e.target.closest && e.target.closest("a[href]");
  if (!a || a.target === "_blank") return;
  const href = a.getAttribute("href");
  if (href.startsWith("/")) {
    if (/\\.(png|xml|webmanifest|txt)$/.test(href.split("?")[0])) { e.preventDefault(); return; }
    e.preventDefault();
    window.__spaceGo(href);
    return;
  }
  if (href.startsWith("#") && !href.startsWith("#/")) {
    e.preventDefault();
    if (LEGACY_HEAD.test(href.slice(1))) {
      const target = legacyRoute(href);
      if (target) location.hash = target;
      return;
    }
    const id = href.slice(1);
    if (!scrollToAnchor(id)) {
      pendingAnchor = id;
      if (location.hash === "#/") { pendingAnchor = null; }
      else location.hash = "#/";
    }
  }
}, true);
/* Submit form pencarian (action internal) tetap di dalam paket:
   rute internal dengan query terpasang + terfilter. Form island
   React tidak punya action dan tidak disentuh. */
document.addEventListener("submit", (e) => {
  const form = e.target;
  const action = form.getAttribute && form.getAttribute("action");
  if (!action || !action.startsWith("/")) return;
  e.preventDefault();
  const params = new URLSearchParams();
  new FormData(form).forEach((v, k) => { if (typeof v === "string" && v !== "") params.set(k, v); });
  const qs = params.toString();
  const target = "#" + action + (qs ? "?" + qs : "");
  if (location.hash === target) render(true);
  else location.hash = target;
}, true);
window.addEventListener("hashchange", () => render(false));
window.addEventListener("popstate", () => render(false));
render(true);
</script>
</body>
</html>`;

const outFile = join(outDir, "ide-bisnis-astro.html");
writeFileSync(outFile, out);
console.log(
  "pages", Object.keys(pages).length,
  "chunks", Object.keys(chunks).length,
  "css", cssFiles.join(","),
  "skippedJsonLd", skippedJsonLd,
  "skippedLegacy", skippedLegacy,
  "chars", out.length,
  "bytes", Buffer.byteLength(out, "utf8"),
  "->", outFile,
);
