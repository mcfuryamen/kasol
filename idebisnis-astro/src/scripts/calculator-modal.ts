/* Logic CalculatorModal: dipisah dari komponen visualnya
   (rapikan atomic 2026-12-16; isi sama persis, perilaku tidak berubah).
   Markup ada di src/components/public/CalculatorModal.astro. */
  import { fetchCatalogLive } from "./catalog-live-data";
  import { websiteSlugFor } from "../lib/slug";
  import { isShown } from "../lib/shown";

  type Calc = {
    bahan: number;
    kemasan: number;
    lain: number;
    harga: number;
    targetHari: number;
    tetapBulan: number;
    modal: number;
    satuan: string;
  };
  type Preset = { slug: string; title: string; calc: Calc };

  /* Satu handler global untuk instance modal yang sedang hidup.
     DOM bisa diganti router ruang preview tanpa memuat ulang
     script: MutationObserver menginisialisasi root modal baru,
     handler global selalu menunjuk instance terakhir. */
  type CalcInstance = {
    backdrop: HTMLElement | null;
    customBackdrop: HTMLElement | null;
    openCalc: (slug?: string | null, trigger?: HTMLElement | null) => void;
    closeCalc: () => void;
    openCustom: () => void;
    closeCustom: () => void;
  };
  let currentCalc: CalcInstance | null = null;

  document.addEventListener(
    "click",
    (e) => {
      const inst = currentCalc;
      if (!inst) return;
      const t = e.target as HTMLElement | null;
      const trigger = t?.closest?.(
        "[data-calc-open], .calc-fab, .detail-calc-btn, a[href*='/kalkulator']",
      ) as HTMLElement | null;
      if (trigger) {
        e.preventDefault();
        e.stopPropagation();
        const href = trigger.getAttribute("href") ?? "";
        const fromHref = href.includes("blueprint=")
          ? new URLSearchParams(href.split("?")[1] ?? "").get("blueprint")
          : null;
        inst.openCalc(trigger.dataset.calcSlug ?? fromHref, trigger);
        return;
      }
      if (t?.closest?.("[data-calc-custom-open]")) inst.openCustom();
      else if (t?.closest?.("[data-calc-custom-close]")) inst.closeCustom();
      else if (t?.closest?.("[data-calc-close]")) inst.closeCalc();
      else if (t === inst.customBackdrop) inst.closeCustom();
      else if (t === inst.backdrop) inst.closeCalc();
      else if (t?.closest?.("[data-calc-upsell-link]")) inst.closeCalc();
    },
    true,
  );
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !currentCalc) return;
    if (currentCalc.customBackdrop && !currentCalc.customBackdrop.hidden)
      currentCalc.closeCustom();
    else if (currentCalc.backdrop && !currentCalc.backdrop.hidden)
      currentCalc.closeCalc();
  });

  function initCalc() {
    const root = document.getElementById("kalkulator-untung");
    const presetsEl = document.getElementById("calc-presets");
    if (!root || !presetsEl || root.dataset.calcInit) return;
    root.dataset.calcInit = "1";
    const rootEl = root;
    let presets: Preset[] = JSON.parse(presetsEl.textContent ?? "[]");
    const rupiah = (n: number) => "Rp" + Math.round(n).toLocaleString("id-ID");
    let slug = presets[0]?.slug ?? "";
    let vals: Calc = { ...(presets[0]?.calc as Calc) };
    /* Target penghasilan pemilik/bulan: isian pengguna, bukan preset
       CMS; tidak ikut ter-reset saat ganti contoh blueprint. */
    let penghasilan = 0;

    const sliderEls = new Map<string, HTMLElement>();
    document.querySelectorAll<HTMLElement>("[data-slider]").forEach((el) => {
      sliderEls.set(el.dataset.slider ?? "", el);
    });

    function sliderValue(key: string): number {
      if (key === "tetapHari") return Math.round(vals.tetapBulan / 30);
      return vals[key as keyof Calc] as number;
    }
    function setSliderValue(key: string, n: number) {
      if (key === "tetapHari") vals.tetapBulan = n * 30;
      else (vals as Record<string, unknown>)[key] = n;
    }
    function sliderLabel(key: string): string {
      const s = vals.satuan;
      switch (key) {
        case "bahan":
          return `Biaya bahan per ${s}`;
        case "kemasan":
          return `Kemasan per ${s}`;
        case "lain":
          return `Operasional per ${s}`;
        case "harga":
          return `Harga jual per ${s}`;
        default:
          return "Biaya tetap per hari (sewa, listrik, dll)";
      }
    }

    function render() {
      sliderEls.forEach((el, key) => {
        const min = Number(el.dataset.min ?? 0);
        const max = Number(el.dataset.max ?? 0);
        const value = sliderValue(key);
        const effectiveMax = Math.max(max, value);
        const p =
          effectiveMax > min
            ? Math.min(100, Math.max(0, ((value - min) / (effectiveMax - min)) * 100))
            : 0;
        el.setAttribute("aria-valuemax", String(effectiveMax));
        el.setAttribute("aria-valuenow", String(value));
        el.setAttribute("aria-valuetext", `${sliderLabel(key)}: ${rupiah(value)}`);
        const fill = el.querySelector<HTMLElement>("[data-slider-fill]");
        const thumb = el.querySelector<HTMLElement>("[data-slider-thumb]");
        if (fill) fill.style.width = `${p}%`;
        if (thumb) thumb.style.left = `${p}%`;
        const labelEl = document.querySelector(`[data-slider-label="${key}"]`);
        if (labelEl) labelEl.textContent = sliderLabel(key);
        const valueEl = document.querySelector(`[data-slider-value="${key}"]`);
        if (valueEl) valueEl.textContent = rupiah(value);
      });

      document.querySelectorAll<HTMLInputElement>("[data-number]").forEach((input) => {
        if (document.activeElement !== input) {
          const key = input.dataset.number as "targetHari" | "modal" | "penghasilan";
          input.value = (key === "penghasilan" ? penghasilan : vals[key]).toLocaleString("id-ID");
        }
      });
      const targetLabel = document.querySelector('[data-number-label="targetHari"]');
      if (targetLabel) targetLabel.textContent = `Target jual / hari (${vals.satuan})`;

      const tetapHari = Math.round(vals.tetapBulan / 30);
      const hpp = vals.bahan + vals.kemasan + vals.lain;
      const untung = vals.harga - hpp;
      const marginPct = vals.harga > 0 ? Math.round((untung / vals.harga) * 100) : 0;
      const bepHari = untung > 0 ? Math.ceil(tetapHari / untung) : 0;
      const labaBulan = untung * vals.targetHari * 30 - vals.tetapBulan;
      const balik = labaBulan > 0 ? vals.modal / labaBulan : 0;
      const preset = presets.find((p) => p.slug === slug);
      const set = (name: string, text: string) => {
        const el = document.querySelector(`[data-result="${name}"]`);
        if (el) el.textContent = text;
      };
      const hppLabel = document.querySelector('[data-result-label="hpp"]');
      if (hppLabel) hppLabel.textContent = `HPP per ${vals.satuan}`;
      const untungLabel = document.querySelector('[data-result-label="untung"]');
      if (untungLabel) untungLabel.textContent = `Untung per ${vals.satuan}`;
      set("hpp", rupiah(hpp));
      set("untung", `${untung < 0 ? "−" : ""}${rupiah(Math.abs(untung))}`);
      set("margin", `${marginPct}%`);
      set(
        "bep",
        untung > 0 ? `${bepHari.toLocaleString("id-ID")} ${vals.satuan}/hari` : "Tidak impas",
      );
      const bepOwner =
        untung > 0 ? Math.ceil((tetapHari + penghasilan / 30) / untung) : 0;
      set(
        "bep-owner",
        untung > 0 ? `${bepOwner.toLocaleString("id-ID")} ${vals.satuan}/hari` : "Tidak impas",
      );
      set("margin-live", `${marginPct}%`);
      set(
        "bep-live",
        untung > 0 ? `${bepHari.toLocaleString("id-ID")} ${vals.satuan}/hari` : "Tidak impas",
      );
      const presetName = document.querySelector("[data-calc-preset-name]");
      if (presetName && preset) presetName.textContent = preset.title;
      set("laba", `${labaBulan < 0 ? "−" : ""}${rupiah(Math.abs(labaBulan))}`);
      set("balik", balik > 0 ? `±${balik.toFixed(1).replace(".", ",")} bulan` : "Belum balik");
      const alert = rootEl.querySelector<HTMLElement>("[data-calc-alert]");
      if (alert) alert.hidden = untung > 0;

      const upsell = document.querySelector("[data-calc-upsell]");
      if (upsell && preset) {
        upsell.textContent = `Blueprint ${preset.title} membedah hitungan ini sampai ke supplier dan SOP-nya.`;
      }
      const link = rootEl.querySelector<HTMLAnchorElement>("[data-calc-upsell-link]");
      if (link) link.href = slug ? `/blueprint/${slug}/` : "/katalog/";

      const selectLabel = document.querySelector("[data-calc-select-label]");
      if (selectLabel && preset) selectLabel.textContent = preset.title;
      document.querySelectorAll<HTMLButtonElement>("[data-calc-option]").forEach((opt) => {
        const on = opt.dataset.calcOption === slug;
        opt.classList.toggle("on", on);
        opt.setAttribute("aria-selected", String(on));
        let check = opt.querySelector("[data-calc-check]");
        if (on && !check) {
          opt.insertAdjacentHTML(
            "beforeend",
            '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-calc-check><path d="m5 12 4 4L19 6" /></svg>',
          );
        } else if (!on && check) {
          check.remove();
        }
      });
    }

    function applyPreset(nextSlug: string) {
      const preset = presets.find((p) => p.slug === nextSlug);
      if (!preset) return;
      slug = preset.slug;
      vals = { ...preset.calc };
      render();
    }

    /* Custom select preset (paritas CustomSelect React). */
    const selectRoot = document.querySelector<HTMLElement>("[data-calc-select]");
    const selectBtn = selectRoot?.querySelector<HTMLButtonElement>(".custom-select-button");
    const menu = selectRoot?.querySelector<HTMLElement>(".custom-select-menu");
    /* Opsi preset bisa dibangun ulang dari katalog live, jadi
       selalu dibaca segar dari DOM dan handler-nya delegasi. */
    const getOptions = () =>
      Array.from(
        selectRoot?.querySelectorAll<HTMLButtonElement>("[data-calc-option]") ?? [],
      );
    const setOpen = (open: boolean, focusIndex?: number) => {
      if (!menu || !selectBtn) return;
      menu.hidden = !open;
      selectBtn.setAttribute("aria-expanded", String(open));
      if (open) {
        const options = getOptions();
        const idx =
          focusIndex ?? Math.max(0, options.findIndex((o) => o.dataset.calcOption === slug));
        window.requestAnimationFrame(() => options[idx]?.focus());
      }
    };
    selectBtn?.addEventListener("click", () => setOpen(menu?.hidden ?? false));
    selectBtn?.addEventListener("keydown", (e) => {
      const options = getOptions();
      const cur = Math.max(0, options.findIndex((o) => o.dataset.calcOption === slug));
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        setOpen(true, e.key === "ArrowDown" ? Math.min(options.length - 1, cur + 1) : Math.max(0, cur - 1));
      } else if (e.key === "Home" || e.key === "End") {
        e.preventDefault();
        setOpen(true, e.key === "Home" ? 0 : options.length - 1);
      }
    });
    menu?.addEventListener("click", (e) => {
      const opt = (e.target as HTMLElement).closest<HTMLButtonElement>(
        "[data-calc-option]",
      );
      if (!opt) return;
      applyPreset(opt.dataset.calcOption ?? "");
      setOpen(false);
      selectBtn?.focus();
    });
    menu?.addEventListener("keydown", (e) => {
      const opt = (e.target as HTMLElement).closest<HTMLButtonElement>(
        "[data-calc-option]",
      );
      if (!opt) return;
      const options = getOptions();
      const index = options.indexOf(opt);
      let next: number | null = null;
      if (e.key === "ArrowDown") next = Math.min(options.length - 1, index + 1);
      else if (e.key === "ArrowUp") next = Math.max(0, index - 1);
      else if (e.key === "Home") next = 0;
      else if (e.key === "End") next = options.length - 1;
      else if (e.key === "Tab") setOpen(false);
      if (next !== null) {
        e.preventDefault();
        options[next]?.focus();
      }
    });
    document.addEventListener("pointerdown", (e) => {
      if (!document.contains(rootEl)) return;
      if (selectRoot && !selectRoot.contains(e.target as Node)) setOpen(false);
    });
    document.addEventListener("keydown", (e) => {
      if (!document.contains(rootEl)) return;
      if (e.key === "Escape" && menu && !menu.hidden) {
        setOpen(false);
        selectBtn?.focus();
      }
    });

    /* Slider custom (paritas Slider React: drag + keyboard). */
    sliderEls.forEach((el, key) => {
      const min = Number(el.dataset.min ?? 0);
      const max = Number(el.dataset.max ?? 0);
      const step = Number(el.dataset.step ?? 1);
      let dragging = false;
      const clampSnap = (next: number) => {
        const effectiveMax = Math.max(max, sliderValue(key));
        const snapped = Math.round((next - min) / step) * step + min;
        return Math.min(effectiveMax, Math.max(min, snapped));
      };
      const setFromClientX = (clientX: number) => {
        const rect = el.getBoundingClientRect();
        if (rect.width === 0) return;
        const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
        const effectiveMax = Math.max(max, sliderValue(key));
        setSliderValue(key, clampSnap(min + ratio * (effectiveMax - min)));
        render();
      };
      el.addEventListener("pointerdown", (e) => {
        dragging = true;
        el.setPointerCapture(e.pointerId);
        el.focus();
        setFromClientX(e.clientX);
      });
      el.addEventListener("pointermove", (e) => {
        if (dragging) setFromClientX(e.clientX);
      });
      const stop = (e: PointerEvent) => {
        dragging = false;
        if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
      };
      el.addEventListener("pointerup", stop);
      el.addEventListener("pointercancel", stop);
      el.addEventListener("keydown", (e) => {
        const value = sliderValue(key);
        const effectiveMax = Math.max(max, value);
        let next: number | null = null;
        if (e.key === "ArrowRight" || e.key === "ArrowUp") next = value + step;
        else if (e.key === "ArrowLeft" || e.key === "ArrowDown") next = value - step;
        else if (e.key === "PageUp") next = value + step * 10;
        else if (e.key === "PageDown") next = value - step * 10;
        else if (e.key === "Home") next = min;
        else if (e.key === "End") next = effectiveMax;
        if (next !== null) {
          e.preventDefault();
          setSliderValue(key, clampSnap(next));
          render();
        }
      });
    });

    /* Angka custom (paritas CustomNumberField React). */
    document.querySelectorAll<HTMLInputElement>("[data-number]").forEach((input) => {
      const key = input.dataset.number as "targetHari" | "modal" | "penghasilan";
      input.addEventListener("focus", () => input.select());
      input.addEventListener("blur", () => render());
      input.addEventListener("input", () => {
        const digits = input.value.replace(/\D/g, "").slice(0, 12);
        input.value = digits ? Number(digits).toLocaleString("id-ID") : "";
        if (key === "penghasilan") penghasilan = digits ? Number(digits) : 0;
        else vals[key] = digits ? Number(digits) : 0;
        render();
      });
    });
    document.querySelectorAll<HTMLButtonElement>("[data-number-step]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [key, dir] = (btn.dataset.numberStep ?? "").split(":");
        const input = document.querySelector<HTMLInputElement>(`[data-number="${key}"]`);
        const step = Number(input?.dataset.step ?? 1);
        const k = key as "targetHari" | "modal" | "penghasilan";
        if (k === "penghasilan") penghasilan = Math.max(0, penghasilan + Number(dir) * step);
        else vals[k] = Math.max(0, vals[k] + Number(dir) * step);
        render();
      });
    });

    /* Modal kalkulator: semua pemicu membuka modal di atas halaman
       aktif (FAB, tombol detail, CTA, tautan /kalkulator/), bukan
       pindah halaman. Listener capture + stopPropagation supaya
       router ruang preview tidak ikut menavigasi ke /kalkulator/. */
    const backdrop = document.querySelector<HTMLElement>("[data-calc-backdrop]");
    const customBackdrop = document.querySelector<HTMLElement>(
      "[data-calc-custom-backdrop]",
    );
    let lastTrigger: HTMLElement | null = null;

    /* Preset dibangun ulang dari katalog live + CMS tayang,
       LAZY saat modal pertama dibuka (hemat egress 2026-12-25:
       dulu ditarik di setiap pageview walau kalkulator tidak
       dibuka, menduplikasi tarikan LiveCatalog). Tarikannya
       satu bersama LiveCatalog (catalog-live-data): di halaman
       katalog/detail tidak ada query tambahan, di halaman
       statis (faq/legal/checkout) query baru jalan saat
       pengunjung benar-benar membuka kalkulator. Blueprint
       baru yang tampil & punya calc CMS jadi preset, yang
       ditarik (tidak tampil / CMS tidak tayang / calc
       dikosongkan) hilang dari preset + opsi. Nilai calc dari
       CMS live, nama dari katalog live; isian pengguna yang
       sudah diubah tidak ditimpa kecuali preset terpilihnya
       sendiri yang hilang. Gagal tarik = preset render server
       tetap dipakai, dan bukaan berikutnya boleh coba lagi. */
    const liveHost = document.querySelector<HTMLElement>("[data-calc-live]");
    const liveBase = liveHost?.dataset.supabaseUrl ?? "";
    const liveAnon = liveHost?.dataset.supabaseAnon ?? "";
    let liveStarted = false;
    function refreshPresetsLive() {
      if (liveStarted || !liveBase || !liveAnon) return;
      liveStarted = true;
      const before = JSON.stringify(vals);
      void (async () => {
        try {
          const live = await fetchCatalogLive(liveBase, liveAnon);
          if (!live.entries || !live.cmsRows) {
            liveStarted = false;
            return;
          }
          const shownNames = new Map<string, string>();
          for (const e of live.entries) {
            if (e.slug && isShown(e))
              shownNames.set(websiteSlugFor(e.slug), e.name ?? e.slug);
          }
          const next: Preset[] = [];
          for (const row of live.cmsRows) {
            if (!isShown(row)) continue;
            const bp = (row.blueprint ?? {}) as Record<string, any>;
            const catalogSlug =
              bp.slug ??
              String(row.key ?? "")
                .replace(/^ide_bisnis_cms_/, "")
                .replace(/_/g, "-");
            const presetSlug = websiteSlugFor(catalogSlug);
            const title = shownNames.get(presetSlug);
            if (!title) continue;
            if (!bp.calc || typeof bp.calc !== "object") continue;
            if (next.some((p) => p.slug === presetSlug)) continue;
            next.push({ slug: presetSlug, title, calc: bp.calc as Calc });
          }
          /* Urutan preset lama dipertahankan, preset baru
             menyusul di belakangnya. */
          const order = new Map(presets.map((p, i) => [p.slug, i]));
          next.sort(
            (a, b) =>
              (order.get(a.slug) ?? 999) - (order.get(b.slug) ?? 999) ||
              a.title.localeCompare(b.title),
          );
          presets = next;
          if (menu) {
            menu.innerHTML = "";
            for (const preset of presets) {
              const btn = document.createElement("button");
              btn.type = "button";
              btn.setAttribute("role", "option");
              btn.setAttribute("aria-selected", "false");
              btn.className = "custom-select-option";
              btn.dataset.calcOption = preset.slug;
              const label = document.createElement("span");
              label.textContent = preset.title;
              btn.appendChild(label);
              menu.appendChild(btn);
            }
          }
          if (!presets.some((p) => p.slug === slug)) {
            if (presets[0]) applyPreset(presets[0].slug);
            else {
              slug = "";
              render();
            }
          } else if (JSON.stringify(vals) === before) {
            applyPreset(slug);
          } else {
            render();
          }
        } catch {
          liveStarted = false; /* snapshot build tetap dipakai */
        }
      })();
    }

    const setBodyLock = () => {
      const open = backdrop && !backdrop.hidden;
      document.body.style.overflow = open ? "hidden" : "";
    };
    const openCalc = (wantedSlug?: string | null, trigger?: HTMLElement | null) => {
      /* Bukaan pertama memicu refresh preset live (lazy);
         modal langsung tampil dari preset render server. */
      refreshPresetsLive();
      if (wantedSlug && presets.some((p) => p.slug === wantedSlug)) {
        applyPreset(wantedSlug);
      } else {
        render();
      }
      lastTrigger = trigger ?? null;
      if (backdrop) backdrop.hidden = false;
      if (customBackdrop) customBackdrop.hidden = true;
      setBodyLock();
      backdrop
        ?.querySelector<HTMLElement>("[data-calc-close]")
        ?.focus({ preventScroll: true });
    };
    const closeCalc = () => {
      if (customBackdrop) customBackdrop.hidden = true;
      if (backdrop) backdrop.hidden = true;
      setBodyLock();
      /* Dibuka lewat pengalihan /kalkulator/ (?kalkulator=1):
         bersihkan parameternya supaya refresh tidak membuka
         lagi; posisi scroll halaman asal tidak berubah. */
      try {
        const url = new URL(window.location.href);
        if (url.searchParams.has("kalkulator")) {
          url.searchParams.delete("kalkulator");
          url.searchParams.delete("blueprint");
          window.history.replaceState(null, "", url);
        }
      } catch {
        /* abaikan */
      }
      lastTrigger?.focus({ preventScroll: true });
    };
    const openCustom = () => {
      if (customBackdrop) customBackdrop.hidden = false;
      customBackdrop
        ?.querySelector<HTMLElement>("[data-calc-custom-close]")
        ?.focus({ preventScroll: true });
    };
    const closeCustom = () => {
      if (customBackdrop) customBackdrop.hidden = true;
      backdrop
        ?.querySelector<HTMLElement>("[data-calc-custom-open]")
        ?.focus({ preventScroll: true });
    };
    currentCalc = { backdrop, customBackdrop, openCalc, closeCalc, openCustom, closeCustom };
    document
      .querySelector("[data-calc-custom-form]")
      ?.addEventListener("submit", (e) => e.preventDefault());

    const params = new URLSearchParams(window.location.search);
    const wanted = params.get("blueprint") ?? params.get("slug");
    if (wanted && presets.some((p) => p.slug === wanted)) applyPreset(wanted);
    else render();
    /* Pengalihan /kalkulator/ mendarat di beranda dengan
       ?kalkulator=1: modal langsung terbuka di atasnya.
       Tidak ada halaman kalkulator. */
    if (params.get("kalkulator") === "1") {
      openCalc(wanted);
    }
  }

  initCalc();
  new MutationObserver(() => initCalc()).observe(document.documentElement, {
    childList: true,
    subtree: true,
  });
