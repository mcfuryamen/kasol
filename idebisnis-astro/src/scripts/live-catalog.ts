/* Logic LiveCatalog: dipisah dari komponen visualnya
   (rapikan atomic 2026-12-16). Markup ada di
   src/components/public/LiveCatalog.astro.
   Refresh katalog live (P1 hardcoded 2026-12-18): permukaan
   pages/scripts tidak menampilkan snapshot basi sebagai
   live — field yang dikosongkan di Supabase menimpa tampilan
   lama (kategori/tempat/foto/deskripsi/statistik/harga),
   data-modal-min mengikuti CMS blueprint live, paket detail
   disinkronkan per key sendiri (blueprint_template tidak
   digabung ke blueprint_app_template), kartu hero/tautan
   terkait yang ditarik disembunyikan, dan katalog live
   disiarkan lewat event "idebisnis:catalog-live" (detail
   entries) supaya pencarian/bandingkan dibangun ulang dari
   data live termasuk penghapusan entri. */
  import { websiteSlugFor } from "../lib/slug";
  import { parseModalMin, searchText, tempatKategori } from "../lib/catalog-filter";
  import { isShown } from "../lib/shown";
  import {
    cheapestOfferedPrice,
    defaultOfferedPackage,
    isFreeSlot,
    packageOptions,
    resolvePackage,
    type PackageKey,
  } from "../lib/package";

  const host = document.querySelector<HTMLElement>("[data-live-catalog]");
  const base = host?.dataset.supabaseUrl ?? "";
  const anon = host?.dataset.supabaseAnon ?? "";
  /* Urutan taksonomi seragam: Saja, +SOP SOP,
     +Aplikasi, +SOP+Aplikasi (lib/package.ts). */
  const PKG_KEYS = [
    "blueprint",
    "blueprint_template",
    "blueprint_app_template",
    "blueprint_app",
  ];
  const rupiah = (n: number) => "Rp" + n.toLocaleString("id-ID");
  /* Transformasi Cloudinary sama seperti src/lib/seo.ts: refresh
     live tidak boleh mengembalikan foto ke URL mentah tanpa
     f_auto/q_auto/lebar (audit SEO/kecepatan 2026-12-16). */
  const cld = (url: string, w: number) => {
    const marker = "/image/upload/";
    const at = url.indexOf(marker);
    if (!url.includes("res.cloudinary.com") || at < 0) return url;
    const rest = url.slice(at + marker.length);
    if (/^(f_|q_|w_|h_|c_)/.test(rest.split("/")[0] ?? "")) return url;
    return `${url.slice(0, at + marker.length)}f_auto,q_auto,c_limit,w_${w}/${rest}`;
  };
  const setImg = (
    img: HTMLImageElement,
    url: string | null,
    w: number,
    widths: number[],
  ) => {
    if (!url) {
      /* Foto dikosongkan di data live: foto lama tidak boleh
         tetap tampil seolah masih live. */
      img.removeAttribute("src");
      img.removeAttribute("srcset");
      return;
    }
    const next = cld(url, w);
    if (img.getAttribute("src") !== next) img.src = next;
    if (url.includes("res.cloudinary.com"))
      img.srcset = widths.map((x) => `${cld(url, x)} ${x}w`).join(", ");
    else img.removeAttribute("srcset");
  };
  type Entry = Record<string, any>;
  const text = (v: unknown): string | null =>
    typeof v === "string" && v.trim() ? v.trim() : null;
  const num = (v: unknown): number | null =>
    typeof v === "number" && Number.isFinite(v) ? v : null;

  async function refresh() {
    if (!base || !anon) return;
    const headers = { apikey: anon, Authorization: `Bearer ${anon}` };
    let entries: Entry[] = [];
    /* CMS blueprint (subfield saja, pola catalog-server):
       modalMin untuk filter modal kartu. Gagal baca CMS tidak
       menggagalkan refresh katalog; modalMin lama hanya
       ditimpa bila CMS benar-benar terbaca. */
    let bpBySlug: Map<string, Entry> | null = null;
    const popular = new Map<string, number>();
    try {
      const [res, cmsRes, popRes] = await Promise.all([
        fetch(
          `${base}/rest/v1/site_content?select=value&key=eq.ide_bisnis_catalog`,
          { headers },
        ),
        fetch(
          `${base}/rest/v1/site_content?select=key,status:value->>status,blueprint:value->content->blueprint&key=like.ide_bisnis_cms_*`,
          { headers },
        ).catch(() => null),
        fetch(`${base}/rest/v1/rpc/ide_bisnis_popular_blueprints`, {
          method: "POST",
          headers: { ...headers, "Content-Type": "application/json" },
          body: "{}",
        }).catch(() => null),
      ]);
      if (!res.ok) return;
      const rows = (await res.json()) as { value: unknown }[];
      let value: unknown = rows[0]?.value;
      if (typeof value === "string") value = JSON.parse(value);
      if (!Array.isArray(value)) return;
      entries = value as Entry[];
      if (cmsRes?.ok) {
        bpBySlug = new Map();
        const cmsRows = (await cmsRes.json()) as Entry[];
        for (const row of cmsRows) {
          if (!isShown(row)) continue;
          const bp = (row.blueprint ?? {}) as Entry;
          const slug =
            text(bp.slug) ??
            String(row.key ?? "")
              .replace(/^ide_bisnis_cms_/, "")
              .replace(/_/g, "-");
          if (slug) bpBySlug.set(websiteSlugFor(slug), bp);
        }
      }
      if (popRes?.ok) {
        try {
          for (const r of (await popRes.json()) as Entry[]) {
            const slug = text(r.slug);
            const score = num(r.score);
            if (slug && score !== null && score > 0)
              popular.set(websiteSlugFor(slug), score);
          }
        } catch { /* populer kosong jujur */ }
      }
    } catch {
      return; /* snapshot build tetap tampil apa adanya */
    }
    const bySlug = new Map<string, Entry>();
    for (const e of entries) {
      if (typeof e.slug === "string") bySlug.set(websiteSlugFor(e.slug), e);
    }
    const shown = (e: Entry | undefined): e is Entry => isShown(e);
    const price = (e: Entry, pkg: string): number | null => {
      const p = e.packages?.[pkg]?.price;
      return typeof p === "number" && p >= 0 ? p : null;
    };
    /* Gratis per slot = free=true eksplisit + harga slot itu
       kosong/0. Harga kosong saja berarti belum diatur,
       bukan gratis. */
    const isFreePkg = (e: Entry, pkg: string): boolean =>
      isFreeSlot(e.packages?.[pkg]);
    /* Definisi bersama "materi gratis" yang sama dengan
       isMateriFreeEntry catalog-live.ts, lewat
       packageOptions lib/package.ts (modul snapshot tidak
       diimpor ke client): paket mana pun yang membuka
       materi dan benar-benar ditawarkan gratis — Blueprint
       Saja, +SOP, atau paket 3 (hanya bila bundleApp
       terisi; slot aplikasi tanpa bundleApp tidak
       ditawarkan). Entri tidak tampil tidak pernah gratis. */
    const opsiPaket = (e: Entry) =>
      packageOptions(
        { bundleApp: text(e.bundleApp), packages: e.packages ?? {} },
        { name: "", chapterCount: 0, docCount: 0 },
      );
    const isFree = (e: Entry): boolean =>
      shown(e) && opsiPaket(e).some((o) => o.offered && o.free);
    /* Harga urutan katalog: gratis 0, selain itu paket
       ditawarkan termurah, tanpa paket ditawarkan kosong
       (paling belakang). */
    const sortPriceOf = (e: Entry): string => {
      if (isFree(e)) return "0";
      const cheapest = cheapestOfferedPrice({
        bundleApp: text(e.bundleApp),
        packages: e.packages ?? {},
      });
      return cheapest === null ? "" : String(cheapest);
    };
    /* Paket efektif dari modul bersama lib/package
       (koordinasi tim A/B): app/app_template bundleApp kosong
       tidak ditawarkan; app_template berlabel template tanpa
       Aplikasi dikirim blueprint_template. */
    const resolved = (e: Entry, key: string) =>
      resolvePackage(
        { bundleApp: text(e.bundleApp), packages: e.packages ?? {} },
        key as PackageKey,
      );
    const templateOffered = (e: Entry): boolean =>
      resolved(e, "blueprint_template").available ||
      resolved(e, "blueprint_app_template").available;
    const chapterCountOf = (e: Entry): number | null => {
      const n = num(e.chapterCount);
      return n && n > 0 ? n : null;
    };
    const docCountOf = (e: Entry): number | null => {
      const n = num(e.documentCount) ?? num(e.templateCount);
      return n && n > 0 ? n : null;
    };

    /* Kartu katalog/beranda. */
    document
      .querySelectorAll<HTMLElement>("[data-blueprint-card]")
      .forEach((card) => {
        const slug = card.dataset.slug ?? "";
        const e = bySlug.get(slug);
        if (!shown(e)) {
          card.hidden = true;
          card.dataset.liveHidden = "1";
          return;
        }
        /* Kartu grid katalog: tampil/sembunyi diatur paginasi
           (12/halaman) di katalog.astro lewat event di bawah;
           jangan dibuka semua di sini. Kartu lain (pilihan/
           unggulan) dibuka seperti biasa. */
        if (!card.closest("#catalog-grid")) card.hidden = false;
        delete card.dataset.liveHidden;
        const free = isFree(e);
        const name = text(e.name) ?? slug;
        const bp = bpBySlug?.get(slug) ?? {};
        /* Fallback katalog+CMS yang sama dengan SSR
           (catalog-server normalizeEntry): kategori/tempat/
           modal tidak hilang sesudah refresh live. */
        const category = text(e.category) ?? text(bp.category) ?? "Lainnya";
        const place = text(e.place) ?? text(bp.tempat);
        card.dataset.free = free ? "1" : "";
        card.dataset.sortPrice = sortPriceOf(e);
        card.dataset.category = category;
        card.dataset.tempat = place ?? "";
        card.dataset.tempatKategori = tempatKategori(place).join(" ");
        card.dataset.orderIndex =
          num(e.orderIndex) !== null ? String(num(e.orderIndex)) : "";
        card.dataset.featured = e.featured === true ? "1" : "";
        card.dataset.featuredOrder =
          num(e.featuredOrder) !== null ? String(num(e.featuredOrder)) : "";
        card.dataset.popular = popular.has(slug)
          ? String(popular.get(slug))
          : "";
        if (bpBySlug) {
          const modalMin = parseModalMin(
            num(bp.modalMin),
            text(e.modalLabel) ?? text(bp.modalLabel),
          );
          card.dataset.modalMin = modalMin !== null ? String(modalMin) : "";
        }
        card.dataset.search = searchText({
          slug,
          name,
          category,
          bundleApp: text(e.bundleApp),
          place,
          description: text(e.description) ?? text(bp.description),
          produkInti: text(bp.produkInti),
          free,
        });
        const img = card.querySelector<HTMLImageElement>(".card-img");
        if (img) {
          setImg(img, text(e.imageUrl) ?? text(e.image_url), 640, [320, 480, 640, 800]);
          img.alt = text(e.imageAlt) ?? name;
          img.title = name;
        }
        const badge = card.querySelector<HTMLElement>(".card-badge");
        if (badge) {
          badge.textContent = category;
          badge.hidden = !category;
        }
        let freeBadge = card.querySelector(".card-status-badge.free");
        if (free && !freeBadge) {
          freeBadge = document.createElement("span");
          freeBadge.className = "card-status-badge free";
          freeBadge.textContent = "Gratis";
          card.querySelector(".card-media")?.appendChild(freeBadge);
        } else if (!free && freeBadge) {
          freeBadge.remove();
        }
        const title = card.querySelector(".card-title-btn");
        if (title) {
          title.textContent = name;
          title.setAttribute(
            "aria-label",
            `Lihat detail blueprint ${name}${free ? " — materi gratis" : ""}`,
          );
        }
        const rows = card.querySelectorAll(".card-contents li small");
        const chapterCount = chapterCountOf(e);
        const docCount = docCountOf(e);
        if (rows[0])
          rows[0].textContent = chapterCount ? `${chapterCount} bab` : "-";
        if (rows[1]) rows[1].textContent = text(e.bundleApp) ?? "-";
        if (rows[2]) {
          rows[2].textContent =
            templateOffered(e) && docCount ? `${docCount} dokumen` : "-";
        }
      });

    /* Kartu hero beranda: entri yang ditarik disembunyikan,
       tag/meta mengikuti data live (Gratis hanya bila materi
       gratis menurut definisi bersama, selain itu kategori). */
    document
      .querySelectorAll<HTMLElement>("[data-hero-card]")
      .forEach((card) => {
        const slug = card.dataset.slug ?? "";
        const e = bySlug.get(slug);
        if (!shown(e)) {
          card.hidden = true;
          return;
        }
        card.hidden = false;
        const name = text(e.name) ?? slug;
        const free = isFree(e);
        const img = card.querySelector<HTMLImageElement>("img");
        if (img) {
          setImg(img, text(e.imageUrl) ?? text(e.image_url), 1200, [640, 960, 1200]);
          img.alt = text(e.imageAlt) ?? name;
        }
        const tag = card.querySelector<HTMLElement>("[data-hero-tag]");
        if (tag) {
          const label = text(e.category) ?? "";
          tag.textContent = label;
          tag.hidden = !label;
        }
        /* Badge GRATIS di samping kategori di semua slot hero,
           muncul/hilang mengikuti status materi gratis live. */
        const freeBadge = card.querySelector<HTMLElement>(
          "[data-hero-free-badge]",
        );
        if (freeBadge) freeBadge.hidden = !free;
        const nameEl = card.querySelector("[data-hero-name]");
        if (nameEl) nameEl.textContent = name;
        const meta = card.querySelector("[data-hero-meta]");
        if (meta) {
          /* Harga hero live dari template bersama yang sama
             dengan SSR (K-03), bukan slot Blueprint Saja. */
          const bpPrice = defaultOfferedPackage({
            bundleApp: text(e.bundleApp),
            packages: e.packages ?? {},
          })?.price;
          meta.textContent = [
            text(e.modalLabel) ? `Modal ${text(e.modalLabel)}` : "",
            chapterCountOf(e) ? `${chapterCountOf(e)} bab` : "",
            free
              ? "Gratis"
              : bpPrice && bpPrice > 0
                ? rupiah(bpPrice)
                : "",
          ]
            .filter(Boolean)
            .join(" · ");
        }
      });

    /* Tautan blueprint terkait: yang ditarik disembunyikan,
       label Gratis mengikuti status live. */
    document
      .querySelectorAll<HTMLElement>("[data-related-slug]")
      .forEach((link) => {
        const e = bySlug.get(link.dataset.relatedSlug ?? "");
        if (!shown(e)) {
          link.hidden = true;
          return;
        }
        link.hidden = false;
        const name = text(e.name) ?? link.dataset.relatedSlug ?? "";
        link.textContent = `${name}${isFree(e) ? " · Gratis" : ""}`;
      });

    /* Hitungan chip Materi gratis = kartu gratis yang
       benar-benar tampil sesudah refresh (pilihan + grid,
       unik per slug, entri ditarik tidak dihitung), bukan
       sekadar baris katalog live yang belum tentu punya
       kartu di halaman. Script katalog menghitung ulang
       dengan cara yang sama saat render filter/urutan. */
    const freeChip = document.querySelector<HTMLElement>(
      '[data-chip-materi="gratis"]',
    );
    if (freeChip) {
      const slugs = new Set(
        Array.from(
          document.querySelectorAll<HTMLElement>(
            '[data-blueprint-card][data-free="1"]',
          ),
        )
          .filter((card) => !card.dataset.liveHidden)
          .map((card) => card.dataset.slug ?? ""),
      );
      freeChip.textContent = `Materi gratis · ${slugs.size}`;
    }

    /* Detail blueprint. */
    const detail = document.querySelector<HTMLElement>("[data-detail-slug]");
    if (detail) {
      const slug = detail.dataset.detailSlug ?? "";
      const e = bySlug.get(slug);
      const cta = document.getElementById("detail-checkout-cta") as HTMLAnchorElement | null;
      const stickyCta = document.getElementById("detail-sticky-cta") as HTMLAnchorElement | null;
      if (!shown(e)) {
        if (!detail.querySelector(".detail-live-note")) {
          const note = document.createElement("p");
          note.className = "detail-live-note";
          note.textContent =
            "Blueprint ini sedang tidak ditampilkan untuk dijual. Lihat blueprint lain di katalog ya.";
          detail.querySelector(".detail-summary-head")?.appendChild(note);
        }
        for (const a of [cta, stickyCta]) {
          if (a) {
            a.href = "/katalog/";
            a.textContent = "Lihat katalog";
          }
        }
        document
          .querySelectorAll<HTMLButtonElement>("[data-pkg-option]")
          .forEach((btn) => (btn.hidden = true));
      } else {
        syncDetail(detail, e);
      }
    }

    /* Siarkan katalog live ternormalisasi: pencarian &
       bandingkan dibangun ulang dari sini (entri baru masuk,
       yang ditarik hilang), katalog memakai event yang sama
       untuk render ulang paginasi. */
    const liveEntries = entries.filter(shown).map((e) => {
      const slug = websiteSlugFor(e.slug);
      const bp = bpBySlug?.get(slug) ?? {};
      const est = (e.estimate ?? {}) as Entry;
      return {
        slug,
        name: text(e.name) ?? slug,
        category: text(e.category) ?? "",
        place: text(e.place) ?? text(bp.tempat) ?? "",
        waktuMulai: text(e.waktuMulai) ?? "",
        bundleApp: text(e.bundleApp) ?? "",
        imageUrl: text(e.imageUrl) ?? text(e.image_url) ?? "",
        imageAlt: text(e.imageAlt) ?? text(e.name) ?? slug,
        free: isFree(e),
        modalLabel: text(e.modalLabel) ?? text(bp.modalLabel) ?? "-",
        margin: text(e.marginEstimate) ?? text(est.margin) ?? text(bp.margin) ?? "-",
        bep: (text(e.bepEstimate) ?? text(est.bep) ?? text(bp.bep) ?? "-").replace("±", ""),
        balikModal: text(est.balikModal) ?? text(bp.balikModal) ?? "-",
        chapterCount: chapterCountOf(e),
        documentCount: docCountOf(e),
        templateOffered: templateOffered(e),
      };
    });
    /* Katalog live terbaca: pemberitahuan snapshot server
       tidak lagi benar, cabut. */
    document.querySelector("[data-snapshot-notice]")?.remove();
    document.dispatchEvent(
      new CustomEvent("idebisnis:catalog-live", {
        detail: { entries: liveEntries },
      }),
    );

    function syncDetail(detail: HTMLElement, e: Entry) {
      const slug = detail.dataset.detailSlug ?? "";
      const free = isFree(e);
      const name = text(e.name) ?? slug;
      const title = detail.querySelector(".detail-title");
      if (title) title.textContent = name;
      const img = detail.querySelector<HTMLImageElement>(".detail-img");
      if (img) {
        setImg(img, text(e.imageUrl) ?? text(e.image_url), 960, [480, 720, 960, 1280]);
        img.alt = text(e.imageAlt) ?? name;
        img.title = name;
      }
      const lead = detail.querySelector<HTMLElement>(".detail-lead");
      if (lead) {
        lead.textContent = text(e.description) ?? "";
        lead.hidden = !text(e.description);
        const toggle = detail.querySelector<HTMLElement>(
          "[data-detail-lead-toggle]",
        );
        if (toggle) toggle.hidden = !text(e.description);
      }
      /* Badge kategori + Gratis foto detail ikut status live. */
      const meta = detail.querySelector(".detail-media-meta");
      const catBadge = meta?.querySelector<HTMLElement>("span:not(.card-status-badge)");
      if (catBadge) {
        catBadge.textContent = text(e.category) ?? "";
        catBadge.hidden = !text(e.category);
      }
      let detailBadge = meta?.querySelector(".card-status-badge.free");
      if (free && meta && !detailBadge) {
        detailBadge = document.createElement("span");
        detailBadge.className = "card-status-badge free";
        detailBadge.textContent = "Gratis";
        meta.appendChild(detailBadge);
      } else if (!free && detailBadge) {
        detailBadge.remove();
      }
      const previewCta = detail.querySelector<HTMLAnchorElement>(
        ".detail-preview-cta",
      );
      if (previewCta) {
        previewCta.textContent = free
          ? "Buka Materi Gratis →"
          : "Baca Preview Gratis Bab 1–2 →";
      }
      const stats = detail.querySelectorAll(".stat-grid .stat b");
      const est = e.estimate ?? {};
      const bp = bpBySlug?.get(slug) ?? {};
      const statValues = [
        text(e.modalLabel) ?? text(bp.modalLabel),
        text(e.marginEstimate) ?? text(est.margin) ?? text(bp.margin),
        (text(e.bepEstimate) ?? text(est.bep) ?? text(bp.bep))?.replace("±", ""),
        text(est.balikModal) ?? text(bp.balikModal),
      ];
      stats.forEach((el, i) => {
        el.textContent = statValues[i] ?? "-";
      });
      /* Jumlah bab/dokumen: isi nyata yang terender di halaman
         menang; angka katalog live hanya bila daftar isi
         kosong. Field katalog yang dikosongkan menimpa angka
         lama menjadi 0 jujur, bukan angka basi. */
      const chapterRows = detail.querySelectorAll("[data-chapter-link]").length;
      const templateRows = detail.querySelectorAll("[data-template-link]").length;
      const chapterCount = chapterRows || chapterCountOf(e) || 0;
      const docCount = templateRows || docCountOf(e) || 0;
      detail
        .querySelectorAll("[data-chapter-count]")
        .forEach((el) => (el.textContent = String(chapterCount)));
      detail
        .querySelectorAll("[data-doc-count]")
        .forEach((el) => (el.textContent = String(docCount)));

      const appName = text(e.bundleApp);
      const resolvedPkg = (key: string) => resolved(e, key);
      /* Gembok materi = definisi bersama materi gratis yang
         sama dengan badge/filter (isFree di atas). */
      const materiFree = free;
      const tplFree = ["blueprint_template", "blueprint_app_template"].some(
        (k) => {
          const r = resolvedPkg(k);
          return r.available && r.sourceKey && isFreePkg(e, r.sourceKey);
        },
      );
      const eyeSvg =
        '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12c1.3-2.8 5-7 10-7s8.7 4.2 10 7c-1.3 2.8-5 7-10 7S3.3 14.8 2 12Z" /><circle cx="12" cy="12" r="3" /></svg>';
      const lockSvg =
        '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>';
      const syncLocks = (
        selector: string,
        open: (i: number) => boolean,
        suffix: (i: number) => string,
      ) => {
        detail.querySelectorAll<HTMLElement>(selector).forEach((row, i) => {
          const icon = row.querySelector(".chapter-status-icon");
          if (icon) {
            icon.classList.toggle("is-open", open(i));
            icon.classList.toggle("is-locked", !open(i));
            icon.innerHTML = open(i) ? eyeSvg : lockSvg;
          }
          const aria = row.getAttribute("aria-label");
          if (aria)
            row.setAttribute(
              "aria-label",
              aria.replace(/ \([^)]*\)$/, "") + suffix(i),
            );
        });
      };
      syncLocks(
        "[data-chapter-link]",
        (i) => i < 2 || materiFree,
        (i) =>
          materiFree
            ? " (gratis, terbuka)"
            : i < 2
              ? " (preview gratis)"
              : " (terkunci sampai pesanan terverifikasi)",
      );
      syncLocks(
        "[data-template-link]",
        (i) => i === 0 || tplFree,
        (i) =>
          tplFree
            ? " (gratis, terbuka)"
            : i === 0
              ? " (preview gratis)"
              : " (terkunci sampai paket +SOP terverifikasi)",
      );
      const materiNote = detail.querySelector<HTMLElement>(
        "[data-materi-free-note]",
      );
      if (materiNote) materiNote.hidden = !materiFree;
      const tplFreeNote = detail.querySelector<HTMLElement>(
        "[data-template-free-note]",
      );
      if (tplFreeNote) tplFreeNote.hidden = !tplFree;
      const tplPaidNote = detail.querySelector<HTMLElement>(
        "[data-template-paid-note]",
      );
      if (tplPaidNote) tplPaidNote.hidden = tplFree;

      /* Paket per key sendiri: label/harga/free/priceBefore
         dari packages[key] live, id checkout tetap key itu.
         Paket yang baru ditawarkan muncul (tombol semua key
         sudah dirender hidden), yang ditarik/dikosongkan
         disembunyikan — termasuk Blueprint Saja. */
      const anyOffered = PKG_KEYS.some((k) => resolvedPkg(k).available);
      const appOffered =
        Boolean(appName) &&
        (resolvedPkg("blueprint_app").available ||
          resolvedPkg("blueprint_app_template").available);
      const materiRow = detail.querySelector<HTMLElement>("[data-materi-row]");
      if (materiRow) materiRow.hidden = !anyOffered;
      const appRow = detail.querySelector<HTMLElement>("[data-app-row]");
      if (appRow) {
        appRow.hidden = !appOffered;
        const appRowName = appRow.querySelector("[data-app-row-name]");
        if (appRowName)
          appRowName.textContent = appName
            ? `Aplikasi ${appName}`
            : "Aplikasi pendukung";
      }
      const templateRow = detail.querySelector<HTMLElement>("[data-template-row]");
      if (templateRow) templateRow.hidden = !templateOffered(e);
      const pkgNote = document.querySelector<HTMLElement>("[data-package-note]");
      if (pkgNote)
        pkgNote.textContent = !anyOffered
          ? "Paket blueprint ini sedang tidak ditawarkan. Lihat blueprint lain di katalog ya."
          : free
            ? "Materi blueprint ini gratis. Paket lain tetap bisa diambil kapan saja."
            : "Bayar QRIS/transfer, upload bukti di Blueprint Saya, akses terbuka sesudah admin memverifikasi.";

      /* Opsi dari SATU template bersama packageOptions
         (sama persis SSR detail): label/deskripsi/urutan/
         dedupe/free/coret tidak didefinisikan ulang di sini. */
      const opsiByRequested = new Map(
        packageOptions(
          { bundleApp: appName, packages: e.packages ?? {} },
          { name, chapterCount, docCount },
        ).map((o) => [o.requested, o]),
      );
      document
        .querySelectorAll<HTMLButtonElement>("[data-pkg-option]")
        .forEach((btn) => {
          const requested = btn.dataset.pkgRequested ?? btn.dataset.pkgOption ?? "";
          const opsi = opsiByRequested.get(requested as PackageKey);
          if (!opsi?.offered) {
            btn.hidden = true;
            return;
          }
          const pkg = opsi.id;
          btn.dataset.pkgOption = pkg;
          const pkgFree = opsi.free;
          const offeredPrice = pkgFree ? 0 : (opsi.price ?? 0);
          const before = opsi.priceBefore;
          btn.hidden = false;
          btn.dataset.pkgPrice = String(offeredPrice);
          btn.dataset.pkgFree = pkgFree ? "1" : "";
          btn.dataset.pkgBefore = before !== null ? String(before) : "";
          btn.dataset.pkgLabel = opsi.label;
          const titleEl = btn.querySelector("[data-pkg-title]");
          if (titleEl) titleEl.textContent = opsi.label;
          const desc = btn.querySelector("[data-pkg-desc]");
          if (desc) desc.textContent = opsi.desc;
          const priceLabel = btn.querySelector("[data-pkg-price-label]");
          if (priceLabel) {
            priceLabel.textContent = pkgFree ? "Gratis" : rupiah(offeredPrice);
            priceLabel.classList.toggle("free-label", pkgFree);
          }
          let strike = btn.querySelector<HTMLElement>(".pkg-price-main s");
          const showBefore = opsi.showBefore;
          if (showBefore && !strike) {
            strike = document.createElement("s");
            strike.dataset.pkgBeforeLabel = "";
            const main = btn.querySelector(".pkg-price-main");
            const labelEl = btn.querySelector("[data-pkg-price-label]");
            if (main && labelEl) main.insertBefore(strike, labelEl);
            else strike = null;
          }
          if (strike) {
            strike.hidden = !showBefore;
            if (showBefore && before !== null) strike.textContent = rupiah(before);
          }
          btn
            .querySelector(".price")
            ?.classList.toggle("has-discount", showBefore);
        });
      /* Harga coret sticky mengikuti paket terpilih. */
      const syncStickyBefore = (btn: HTMLButtonElement) => {
        const hostEl = document.getElementById("detail-sticky-price");
        if (!hostEl) return;
        const p = Number(btn.dataset.pkgPrice || 0);
        const before = Number(btn.dataset.pkgBefore || 0);
        const show = btn.dataset.pkgFree !== "1" && p > 0 && before > p;
        let strike = hostEl.querySelector<HTMLElement>("#detail-sticky-before");
        if (show && !strike) {
          strike = document.createElement("s");
          strike.id = "detail-sticky-before";
          hostEl.prepend(strike);
        }
        if (strike) {
          strike.hidden = !show;
          if (show) strike.textContent = rupiah(before);
        }
      };
      document
        .querySelectorAll<HTMLButtonElement>("[data-pkg-option]")
        .forEach((btn) =>
          btn.addEventListener("click", () => syncStickyBefore(btn)),
        );
      /* Paket terpilih yang kini tersembunyi: pindah ke paket
         pertama yang masih ditawarkan; tidak ada paket sama
         sekali = CTA jujur ke katalog. */
      const selected = document.querySelector<HTMLButtonElement>(
        "[data-pkg-option].on:not([hidden])",
      );
      const firstOffered = document.querySelector<HTMLButtonElement>(
        "[data-pkg-option]:not([hidden])",
      );
      if (firstOffered) {
        (selected ?? firstOffered).click();
      } else {
        for (const a of [
          document.getElementById("detail-checkout-cta") as HTMLAnchorElement | null,
          document.getElementById("detail-sticky-cta") as HTMLAnchorElement | null,
        ]) {
          if (a) {
            a.href = "/katalog/";
            a.textContent = "Lihat katalog";
          }
        }
        const stickyLabel = document.getElementById("detail-sticky-label");
        if (stickyLabel) stickyLabel.textContent = name;
        const stickyValue = document.getElementById("detail-sticky-price-value");
        if (stickyValue) stickyValue.textContent = "-";
      }
    }
  }
  void refresh();
