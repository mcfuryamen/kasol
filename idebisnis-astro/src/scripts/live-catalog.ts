/* Logic LiveCatalog: dipisah dari komponen visualnya
   (rapikan atomic 2026-12-16; isi sama persis, perilaku tidak berubah).
   Markup ada di src/components/public/LiveCatalog.astro. */
  const host = document.querySelector<HTMLElement>("[data-live-catalog]");
  const base = host?.dataset.supabaseUrl ?? "";
  const anon = host?.dataset.supabaseAnon ?? "";
  const ALIAS: Record<string, string> = {
    "kopi-gerobakan": "kopi-gerobak",
    "toko-kelontong-modern": "toko-kelontong",
    "agen-rosok": "rosok-lapak",
  };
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
  const setImg = (img: HTMLImageElement, url: string, w: number, widths: number[]) => {
    const next = cld(url, w);
    if (img.getAttribute("src") !== next) img.src = next;
    if (url.includes("res.cloudinary.com"))
      img.srcset = widths.map((x) => `${cld(url, x)} ${x}w`).join(", ");
  };
  type Entry = Record<string, any>;

  async function refresh() {
    if (!base || !anon) return;
    let entries: Entry[] = [];
    try {
      const res = await fetch(
        `${base}/rest/v1/site_content?select=value&key=eq.ide_bisnis_catalog`,
        { headers: { apikey: anon, Authorization: `Bearer ${anon}` } },
      );
      if (!res.ok) return;
      const rows = (await res.json()) as { value: unknown }[];
      let value: unknown = rows[0]?.value;
      if (typeof value === "string") value = JSON.parse(value);
      if (!Array.isArray(value)) return;
      entries = value as Entry[];
    } catch {
      return; /* snapshot build tetap tampil apa adanya */
    }
    const bySlug = new Map<string, Entry>();
    for (const e of entries) {
      if (typeof e.slug === "string") bySlug.set(ALIAS[e.slug] ?? e.slug, e);
    }
    const shown = (e: Entry | undefined): e is Entry =>
      !!e && e.status === "tampil" && e.visible !== false && e.active !== false;
    const price = (e: Entry, pkg: string): number | null => {
      const p = e.packages?.[pkg]?.price;
      return typeof p === "number" && p >= 0 ? p : null;
    };
    const templatePrice = (e: Entry): number | null =>
      price(e, "blueprint_app_template") ?? price(e, "blueprint_template");
    const templateFree = (e: Entry): boolean =>
      isFreePkg(e, "blueprint_template") ||
      isFreePkg(e, "blueprint_app_template");
    /* Gratis = free=true eksplisit + harga Blueprint kosong/0,
       sama aturan server isFreeBlueprint. Harga kosong saja
       berarti belum diatur, bukan gratis. */
    const isFreePkg = (e: Entry, pkg: string): boolean =>
      e.packages?.[pkg]?.free === true && !(price(e, pkg) ?? 0);
    const isFree = (e: Entry): boolean => isFreePkg(e, "blueprint");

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
        card.dataset.free = free ? "1" : "";
        card.dataset.category = e.category ?? card.dataset.category ?? "";
        card.dataset.tempat = e.place ?? card.dataset.tempat ?? "";
        card.dataset.search =
          `${e.name ?? ""} ${e.category ?? ""} ${e.bundleApp ?? ""}${free ? " gratis materi gratis" : ""}`.toLowerCase();
        const img = card.querySelector<HTMLImageElement>(".card-img");
        const imageUrl = e.imageUrl ?? e.image_url;
        if (img && imageUrl) setImg(img, imageUrl, 640, [320, 480, 640, 800]);
        if (img && e.name) { img.alt = e.imageAlt ?? e.name; img.title = e.name; }
        const badge = card.querySelector(".card-badge");
        if (badge && e.category) badge.textContent = e.category;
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
        if (title && e.name) title.textContent = e.name;
        const rows = card.querySelectorAll(".card-contents li small");
        const chapterCount = e.chapterCount;
        const docCount = e.documentCount ?? e.templateCount;
        if (rows[0] && chapterCount) rows[0].textContent = `${chapterCount} bab`;
        if (rows[1]) rows[1].textContent = e.bundleApp || "-";
        if (rows[2]) {
          rows[2].textContent =
            ((templatePrice(e) ?? 0) > 0 || templateFree(e)) && docCount
              ? `${docCount} dokumen`
              : "-";
        }
        if (rows[3]) rows[3].textContent = e.modalLabel ?? e.estimate?.modal ?? "-";
      });
    /* Hitungan chip Materi gratis mengikuti data live, bukan
       snapshot build saja. */
    const freeChip = document.querySelector<HTMLElement>(
      '[data-chip-materi="gratis"]',
    );
    if (freeChip) {
      const n = entries.filter((e) => shown(e) && isFree(e)).length;
      freeChip.textContent = `Materi gratis · ${n}`;
    }
    document.dispatchEvent(new CustomEvent("idebisnis:catalog-live"));

    /* Detail blueprint. */
    const detail = document.querySelector<HTMLElement>("[data-detail-slug]");
    if (detail) {
      const slug = detail.dataset.detailSlug ?? "";
      const e = bySlug.get(slug);
      const cta = document.getElementById("detail-checkout-cta") as HTMLAnchorElement | null;
      const stickyCta = document.getElementById("detail-sticky-cta") as HTMLAnchorElement | null;
      if (!shown(e)) {
        const note = document.createElement("p");
        note.className = "detail-live-note";
        note.textContent =
          "Blueprint ini sedang tidak ditampilkan untuk dijual. Lihat blueprint lain di katalog ya.";
        detail.querySelector(".detail-summary-head")?.appendChild(note);
        for (const a of [cta, stickyCta]) {
          if (a) {
            a.href = "/katalog/";
            a.textContent = "Lihat katalog";
          }
        }
        return;
      }
      const free = isFree(e);
      const title = detail.querySelector(".detail-title");
      if (title && e.name) title.textContent = e.name;
      const img = detail.querySelector<HTMLImageElement>(".detail-img");
      const imageUrl = e.imageUrl ?? e.image_url;
      if (img && imageUrl) setImg(img, imageUrl, 960, [480, 720, 960, 1280]);
      if (img && e.name) { img.alt = e.imageAlt ?? e.name; img.title = e.name; }
      const lead = detail.querySelector(".detail-lead");
      if (lead && e.description) lead.textContent = e.description;
      /* Badge Gratis foto detail ikut status live (sebelumnya
         hanya snapshot statis, bisa basi dua arah). */
      const meta = detail.querySelector(".detail-media-meta");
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
      const statValues = [
        e.modalLabel ?? est.modal,
        e.marginEstimate ?? est.margin,
        (e.bepEstimate ?? est.bep ?? "")?.replace?.("±", ""),
        est.balikModal,
      ];
      stats.forEach((el, i) => {
        if (statValues[i]) el.textContent = statValues[i];
      });
      document
        .querySelectorAll<HTMLButtonElement>("[data-pkg-option]")
        .forEach((btn) => {
          const pkg = btn.dataset.pkgOption ?? "";
          const p =
            pkg === "blueprint_app_template" ? templatePrice(e) : price(e, pkg);
          const before =
            e.packages?.[pkg]?.priceBefore ??
            (pkg === "blueprint_app_template"
              ? e.packages?.blueprint_template?.priceBefore
              : null);
          /* Paket gratis (saklar per paket) harganya kosong di
             katalog, tapi tetap ditawarkan: jangan disembunyikan
             seperti paket belum diatur. Inilah yang sebelumnya
             menghapus label Gratis + jalur belajar gratis dari
             panel paket sesudah refresh live, lalu pilihan pindah
             ke paket Template berbayar. */
          const pkgFree =
            pkg === "blueprint_app_template"
              ? templateFree(e)
              : isFreePkg(e, pkg);
          const offeredPrice = pkgFree ? 0 : p;
          if (offeredPrice === null || (pkg !== "blueprint" && offeredPrice === 0)) {
            btn.hidden = true;
            return;
          }
          btn.hidden = false;
          btn.dataset.pkgPrice = String(offeredPrice);
          btn.dataset.pkgFree = pkgFree ? "1" : "";
          const label = btn.querySelector("[data-pkg-price-label]");
          if (label) {
            label.textContent = pkgFree ? "Gratis" : rupiah(offeredPrice);
            label.classList.toggle("free-label", pkgFree);
          }
          const strike = btn.querySelector(".pkg-price-main s");
          if (strike) {
            if (before && before > offeredPrice) strike.textContent = rupiah(before);
            else strike.remove();
          }
        });
      /* Paket terpilih yang kini tersembunyi: pindah ke paket
         pertama yang masih ditawarkan. */
      const selected = document.querySelector<HTMLButtonElement>(
        "[data-pkg-option].on",
      );
      if (selected?.hidden) {
        document
          .querySelector<HTMLButtonElement>("[data-pkg-option]:not([hidden])")
          ?.click();
      } else if (selected) {
        selected.click();
      }
    }
  }
  void refresh();
