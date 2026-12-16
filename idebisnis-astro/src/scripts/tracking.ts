/* Tracking perilaku Ide Bisnis (2026-12-16, sebelum iklan poster).
   Logic saja; markup konfigurasi di components/public/Tracking.astro,
   dimuat BaseLayout di semua halaman.

   Yang dicatat (anonim, sesi + pengunjung acak):
   - page_view, scroll_depth 25/50/75/100, page_dwell aktif
     (hanya saat tab terlihat + fokus), section_dwell seksi penting.
   - Katalog: cari (kata disanitasi terbatas), filter, urutan
     (bila ada kontrolnya), paginasi, klik kartu, favorit,
     bandingkan, bagikan.
   - Detail: tab Ringkasan/Materi/Template, preview Bab 1-2,
     paket dipilih, kalkulator dibuka, CTA checkout, bab/dokumen.
   - Checkout/daftar/login/buat pesanan + titik berhenti
     (page_dwell halaman checkout membawa langkah terakhir).
   - Atribusi UTM lengkap (tersimpan 30 hari, klik terakhir menang),
     host referrer, perangkat, viewport, slug, paket.

   Privasi: PIN/password/nomor WA/form sensitif TIDAK pernah
   dikirim; kata cari dibersihkan (huruf kecil, maks 60, deretan
   angka panjang dibuang). Tulis lewat RPC record_ide_bisnis_events
   (validasi server, baca admin saja — docs/sql/ide-bisnis-analytics.sql).
   Event dari host selain idebisnis.kasirsolo.com (preview/ruang)
   atau ?tracking_test=1 ditandai is_test.

   Ringan: antrean batch (5 detik / 20 event / tab disembunyikan),
   fetch keepalive, gagal kirim dibuang diam-diam — UI tidak
   pernah terganggu tracking. */

type Props = Record<string, string | number | boolean | null>;
type Ev = Record<string, unknown>;

const w = window as unknown as Record<string, unknown>;
if (!w.__idebisnisTracking) {
  w.__idebisnisTracking = true;
  initTracking();
}

function initTracking() {
  const cfgEl = document.querySelector<HTMLElement>("[data-tracking]");
  const base = (cfgEl?.dataset.supabaseUrl ?? "").replace(/\/+$/, "");
  const anon = cfgEl?.dataset.supabaseAnon ?? "";
  if (!base || !anon) return;

  const store = {
    get(k: string): string | null {
      try { return localStorage.getItem(k); } catch { return null; }
    },
    set(k: string, v: string) {
      try { localStorage.setItem(k, v); } catch { /* abaikan */ }
    },
    sGet(k: string): string | null {
      try { return sessionStorage.getItem(k); } catch { return null; }
    },
    sSet(k: string, v: string) {
      try { sessionStorage.setItem(k, v); } catch { /* abaikan */ }
    },
  };
  const newId = () =>
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;

  let visitorId = store.get("idebisnis-visitor");
  if (!visitorId) { visitorId = newId(); store.set("idebisnis-visitor", visitorId); }
  let sessionId = store.sGet("idebisnis-session");
  if (!sessionId) { sessionId = newId(); store.sSet("idebisnis-session", sessionId); }

  /* Atribusi UTM: dari URL menang dan disimpan 30 hari. */
  const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"] as const;
  const params = new URLSearchParams(location.search);
  const utm: Record<string, string | null> = {};
  const fromUrl = UTM_KEYS.some((k) => params.get(k));
  if (fromUrl) {
    const saved: Record<string, string> = {};
    for (const k of UTM_KEYS) {
      const v = (params.get(k) ?? "").trim().slice(0, 120);
      utm[k] = v || null;
      if (v) saved[k] = v;
    }
    store.set("idebisnis-utm", JSON.stringify({ ...saved, at: Date.now() }));
  } else {
    try {
      const raw = JSON.parse(store.get("idebisnis-utm") ?? "null") as
        | (Record<string, string> & { at?: number }) | null;
      const fresh = raw && Date.now() - (raw.at ?? 0) < 30 * 24 * 3600 * 1000;
      for (const k of UTM_KEYS) utm[k] = fresh ? (raw?.[k] ?? null) : null;
    } catch {
      for (const k of UTM_KEYS) utm[k] = null;
    }
  }

  const path = location.pathname;
  const slugMatch = path.match(/^\/(?:blueprint|belajar|template)\/([a-z0-9][a-z0-9-]*)/);
  const pageSlug = slugMatch?.[1] ?? params.get("slug") ?? params.get("blueprint");
  const pagePackage = params.get("paket");
  const pageType =
    path === "/" ? "beranda"
    : path.startsWith("/katalog") ? "katalog"
    : path.startsWith("/blueprint/") ? "detail"
    : path.startsWith("/checkout") ? "checkout"
    : path.startsWith("/saya") || path.startsWith("/masuk") ? "akun"
    : path.startsWith("/belajar/") ? "belajar"
    : path.startsWith("/template/") ? "template"
    : path.startsWith("/kalkulator") ? "kalkulator"
    : path.replace(/\//g, "") || "lainnya";
  const isTest =
    location.hostname !== "idebisnis.kasirsolo.com" ||
    params.get("tracking_test") === "1";
  const deviceType =
    innerWidth <= 640 ? "hp" : innerWidth <= 1024 ? "tablet" : "desktop";
  let referrerHost: string | null = null;
  try {
    if (document.referrer) referrerHost = new URL(document.referrer).hostname;
  } catch { /* abaikan */ }

  const queue: Ev[] = [];
  let lastStep = "page_view";
  let flushing = false;

  function track(event: string, props: Props = {}, slug?: string | null, pkg?: string | null) {
    lastStep = event;
    queue.push({
      event_name: event,
      session_id: sessionId,
      visitor_id: visitorId,
      page_path: path,
      page_type: pageType,
      blueprint_slug: slug ?? pageSlug ?? null,
      package_key: pkg ?? pagePackage ?? null,
      ...utm,
      referrer_host: referrerHost,
      device_type: deviceType,
      viewport_w: innerWidth,
      viewport_h: innerHeight,
      is_test: isTest,
      props,
    });
    /* Event klik langsung dikirim: klik kartu/CTA biasanya
       langsung navigasi, batch 5 detik akan hilang di jalan. */
    if (
      queue.length >= 20 ||
      /(_click|detail_tab|package_select|preview_open|catalog_filter|catalog_page|catalog_sort|order_submit|login_submit|register_submit)$/.test(event)
    ) flush();
  }

  function flush() {
    if (flushing || queue.length === 0) return;
    const batch = queue.splice(0, 50);
    flushing = true;
    try {
      fetch(`${base}/rest/v1/rpc/record_ide_bisnis_events`, {
        method: "POST",
        keepalive: true,
        headers: {
          apikey: anon,
          Authorization: `Bearer ${anon}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ p_events: batch }),
      })
        .catch(() => { /* gagal tracking tidak mengganggu UI */ })
        .finally(() => { flushing = false; });
    } catch {
      flushing = false;
    }
  }
  setInterval(flush, 5000);

  /* ---- page view + checkout/auth gate ---- */
  track("page_view", { ref_present: Boolean(params.get("ref")) });
  if (pageType === "checkout") track("checkout_view", {});
  flush();

  /* Gerbang login (island dirender belakangan): catat sekali saat
     kartu masuk tampil di checkout/akun. */
  if (pageType === "checkout" || pageType === "akun") {
    let gateSeen = false;
    const gateCheck = () => {
      if (gateSeen) return;
      const text = document.body?.innerText ?? "";
      if (/Masuk dulu untuk checkout|Masuk dengan Akun Kasol|Nomor WhatsApp/.test(text)
          && document.querySelector("input[type='password'], input[inputmode='numeric']")) {
        gateSeen = true;
        track("auth_gate_view", { gate: pageType });
      }
    };
    const mo = new MutationObserver(gateCheck);
    mo.observe(document.body, { childList: true, subtree: true });
    setTimeout(() => { gateCheck(); mo.disconnect(); }, 15000);
  }

  /* ---- dwell aktif halaman + seksi ---- */
  let activeMs = 0;
  let maxScroll = 0;
  const sectionMs = new Map<string, number>();
  const visibleSections = new Set<string>();
  const sectionName = (el: Element) => {
    const label = el.getAttribute("aria-label") ?? el.id ?? "";
    const cls = (el.getAttribute("class") ?? "").split(/\s+/)[0] ?? "";
    return (label || cls || el.tagName.toLowerCase())
      .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
  };
  try {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const name = sectionName(e.target);
          if (!name) continue;
          if (e.isIntersecting && e.intersectionRatio >= 0.35) visibleSections.add(name);
          else visibleSections.delete(name);
        }
      },
      { threshold: [0, 0.35, 0.6] },
    );
    document
      .querySelectorAll(
        "main section, main .detail-panel, main .detail-package-panel, " +
        "#catalog-grid, .catalog-toolbar, main .hero, main [data-track-section]",
      )
      .forEach((el, i) => { if (i < 24) io.observe(el); });
  } catch { /* IntersectionObserver tidak ada: dwell halaman tetap jalan */ }

  setInterval(() => {
    if (document.visibilityState !== "visible" || !document.hasFocus()) return;
    activeMs += 1000;
    for (const name of visibleSections) {
      sectionMs.set(name, (sectionMs.get(name) ?? 0) + 1000);
    }
  }, 1000);

  let dwellSent = false;
  function sendDwell() {
    if (dwellSent) return;
    dwellSent = true;
    for (const [section, ms] of sectionMs) {
      if (ms >= 1000) track("section_dwell", { section, active_ms: ms });
    }
    track("page_dwell", {
      active_ms: activeMs,
      max_scroll_pct: maxScroll,
      last_step: lastStep,
    });
    flush();
  }
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") { sendDwell(); flush(); }
  });
  window.addEventListener("pagehide", () => { sendDwell(); flush(); });

  /* ---- scroll depth ---- */
  const depthsHit = new Set<number>();
  let scrollTick = false;
  function onScroll() {
    if (scrollTick) return;
    scrollTick = true;
    requestAnimationFrame(() => {
      scrollTick = false;
      const doc = document.documentElement;
      const total = doc.scrollHeight - innerHeight;
      const pct = total <= 0 ? 100 : Math.min(100, Math.round((scrollY / total) * 100));
      if (pct > maxScroll) maxScroll = pct;
      for (const d of [25, 50, 75, 100]) {
        if (pct >= d && !depthsHit.has(d)) {
          depthsHit.add(d);
          track("scroll_depth", { depth: d });
        }
      }
    });
  }
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---- klik terdelegasi ---- */
  const cleanTerm = (v: string) =>
    v.toLowerCase().replace(/\d{5,}/g, " ").replace(/[^a-z0-9\s-]/g, " ")
      .replace(/\s+/g, " ").trim().slice(0, 60);
  const slugOf = (el: Element | null) =>
    el?.closest<HTMLElement>("[data-slug]")?.dataset.slug ?? null;

  document.addEventListener("click", (e) => {
    const t = e.target as Element;
    const closest = (sel: string) => t.closest<HTMLElement>(sel);
    let el: HTMLElement | null;

    if ((el = closest("[data-favorite-toggle]")))
      return track("favorite_click", {}, el.dataset.favoriteToggle);
    if ((el = closest("[data-compare-toggle]")))
      return track("compare_click", {}, el.dataset.compareToggle);
    if ((el = closest("[data-share]")))
      return track("share_click", {}, el.dataset.share);
    if ((el = closest("[data-detail-tab]")))
      return track("detail_tab", { tab: el.dataset.detailTab ?? "" });
    if ((el = closest("[data-pkg-option]")))
      return track("package_select", {}, pageSlug, el.dataset.pkgOption);
    if (closest("[data-calc-open], .calc-fab"))
      return track("calculator_open", {}, closest("[data-calc-slug]")?.dataset.calcSlug ?? pageSlug);
    if (closest(".detail-preview-cta"))
      return track("preview_open", { source: "detail_cta" });
    if ((el = closest("[data-chapter-link]")))
      return track("chapter_click", { bab: el.dataset.bab ?? "" }, slugOf(el) ?? pageSlug);
    if ((el = closest("[data-template-link]")))
      return track("template_doc_click", {}, slugOf(el) ?? pageSlug);
    if ((el = closest("[data-chip-kategori],[data-chip-modal],[data-chip-tempat],[data-chip-materi]"))) {
      const kind = el.dataset.chipKategori !== undefined ? "kategori"
        : el.dataset.chipModal !== undefined ? "modal"
        : el.dataset.chipTempat !== undefined ? "tempat" : "materi";
      const value = el.dataset.chipKategori ?? el.dataset.chipModal ??
        el.dataset.chipTempat ?? el.dataset.chipMateri ?? "";
      return track("catalog_filter", { kind, value: String(value).slice(0, 60) });
    }
    if ((el = closest("[data-sort]")))
      return track("catalog_sort", { sort: el.dataset.sort ?? "" });
    if ((el = closest("[data-page-number],[data-page-prev],[data-page-next]")))
      return track("catalog_page", {
        page: el.dataset.pageNumber ?? (el.hasAttribute("data-page-prev") ? "prev" : "next"),
      });
    if (closest("[data-catalog-reset],[data-filter-clear]"))
      return track("catalog_filter", { kind: "reset", value: "" });

    const link = closest("a[href]") as HTMLAnchorElement | null;
    if (link) {
      const href = link.getAttribute("href") ?? "";
      const cardSlug = slugOf(link) ??
        href.match(/^\/blueprint\/([a-z0-9][a-z0-9-]*)/)?.[1] ?? null;
      if (href.startsWith("/checkout")) {
        const q = new URLSearchParams(href.split("?")[1] ?? "");
        return track("checkout_cta_click", { from: pageType },
          q.get("slug") ?? cardSlug, q.get("paket"));
      }
      if (href.startsWith("/belajar/") && pageType === "detail")
        return track("preview_open", { source: "belajar_link" }, cardSlug);
      if (cardSlug && (pageType === "katalog" || pageType === "beranda" || pageType === "detail"))
        return track("blueprint_card_click", { from: pageType }, cardSlug);
      if (/katalog/.test(href) && pageType === "beranda")
        return track("cta_click", { target: "katalog" });
    }

    /* Tombol island checkout/auth dikenali dari labelnya saja
       (isi form tidak pernah dibaca). */
    const btn = closest("button");
    if (btn) {
      const label = (btn.textContent ?? "").trim().slice(0, 60);
      if (/^Buat Pesanan/.test(label)) return track("order_submit", {});
      if (/^(QRIS|Bank)\b/.test(label) && pageType === "checkout")
        return track("payment_method_select", { method: label.startsWith("QRIS") ? "qris" : "bank" });
      if (label === "Pakai" && pageType === "checkout")
        return track("promo_apply", {});
      if (/^(Masuk|Daftar)( Akun| Sekarang)?$/.test(label))
        return track(label.startsWith("Daftar") ? "register_submit" : "login_submit",
          { surface: pageType });
      if (/Asisten|Tanya/.test(btn.getAttribute("aria-label") ?? ""))
        return track("assistant_open", {});
    }
  }, true);

  /* ---- pencarian katalog (debounce, tersanitasi) ---- */
  let searchTimer = 0;
  document.addEventListener("input", (e) => {
    const input = e.target as HTMLInputElement;
    if (!input.matches?.("#catalog-search, [data-catalog-search] input, input[type='search']")) return;
    clearTimeout(searchTimer);
    searchTimer = window.setTimeout(() => {
      const term = cleanTerm(input.value ?? "");
      if (term.length >= 2) {
        const visible = document.querySelectorAll(
          "#catalog-grid [data-blueprint-card]:not([hidden])",
        ).length;
        track("catalog_search", { term, results: visible });
      }
    }, 900);
  }, true);

  /* ---- hasil login/daftar/pesanan dari panggilan jaringan ----
     Hanya URL + status yang diamati (body auth tidak pernah
     dibaca; body pesanan hanya dicek penanda aksinya, isinya
     tidak disimpan). */
  const origFetch = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input
      : input instanceof URL ? input.href : input.url;
    const res = await origFetch(input, init);
    try {
      if (url.includes("/auth/v1/token") && url.includes("grant_type=password")) {
        track(res.ok ? "login_success" : "login_failed", { status: res.status });
        flush();
      } else if (url.includes("/functions/v1/account-register")) {
        track(res.ok ? "register_success" : "register_failed", { status: res.status });
        flush();
      } else if (url.includes("/functions/v1/ide-bisnis-orders")) {
        const body = typeof init?.body === "string" ? init.body : "";
        if (body.includes('"create"') || body.includes('"action":"create"')) {
          track(res.ok ? "order_created" : "order_failed", { status: res.status });
          flush();
        }
      }
    } catch { /* pengamatan tidak boleh mengganggu panggilan asli */ }
    return res;
  };
}
