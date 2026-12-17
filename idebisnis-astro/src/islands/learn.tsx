/* Island interaktif Ide Bisnis (migrasi Astro) — logika & markup
   dipindah verbatim dari App.tsx beta (commit sumber di
   idebisnis-beta-deploy-20261212) supaya paritas auth/checkout/
   belajar/template tidak ditulis ulang. Navigasi hash lama diganti
   URL bersih lewat go() di shared.tsx. */
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent as ReactDragEvent,
  type FormEvent,
  type InputHTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  FIELDS,
  PinField,
  ProofUpload,
  ChapterStatusBadge,
  ChapterStatusIcon,
  TemplateEditedMark,
  bySlug,
  catalogPriceLabel,
  checklistGate,
  currentChapterNumber,
  packageName,
  progressItemKey,
  progressPct,
  scrollPageTop,
  selectedPackageLabel,
  statusLabel,
  templateCardStatus,
  useCatalogEntry,
  type Account,
  type Order,
  type State,
  type View,
} from "./shared";
import {
  BLUEPRINTS,
  PACKAGES,
  worksheetFor,
  api,
  buildRecommendation,
  buildTemplatePdf,
  chapterCountFor,
  chaptersFor,
  parseNum,
  rupiah,
  templateCountFor,
  templatesFor,
  type ApiResponse,
  type Blueprint,
  type TemplateDocument,
  type WsField,
} from "./deps";
import { KasolLogin } from "./auth";

export function Learn({
  b,
  go,
  account,
  token,
  active: ownedActive,
  pending,
  progress,
  worksheet,
  initialChapter,
}: {
  b: Blueprint;
  go: (v: View) => void;
  account: Account | null;
  token: string;
  active: boolean;
  pending: boolean;
  progress: State["progress"];
  worksheet: State["worksheet"];
  initialChapter?: number;
}) {
  const queryClient = useQueryClient();
  /* Paket gratis apa pun membuka materi penuh (entitlement
     server sama); labelnya Gratis, bukan preview Bab 1-2. */
  const { freeFor } = useCatalogEntry(b.slug);
  const freeMateri =
    freeFor("blueprint") ||
    freeFor("blueprint_app") ||
    freeFor("blueprint_app_template");
  const active = ownedActive || freeMateri;
  const chapters = chaptersFor(b);
  const total = chapters.reduce((n, c) => n + c.checklist.length, 0);
  const gate = checklistGate(b, progress, worksheet);
  const doneSet = gate.doneSet;
  const verifiedTotal = gate.verifiedCounts.reduce((n, c) => n + c, 0);
  const pct = total ? Math.round((verifiedTotal / total) * 100) : 0;
  const chapterDone = (i: number) => gate.chapterFull[i] ?? false;
  const [chapter, setChapter] = useState(() =>
    Math.min(
      chapters.length - 1,
      Math.max(
        0,
        initialChapter ??
          (gate.firstIncomplete >= 0 ? gate.firstIncomplete : chapters.length - 1),
      ),
    ),
  );
  const cur = chapters[chapter] ?? (chapters[0] as (typeof chapters)[number]);
  /* Status gratis = pemicu gembok satu-satunya (pemilik
     2026-12-17): paket free apa pun => SEMUA bab materi terbuka,
     gerbang checklist berurutan tidak mengunci materinya (hanya
     step checklist-nya yang tetap berurutan pedagogis, sama
     seperti server). Bab 1–2 preview gratis terbuka untuk semua.
     Blueprint berbayar: materi Bab 3+ hanya sesudah pesanan
     terverifikasi, dan bagi pembeli tetap berurutan checklist.
     Isi penuh Bab 3+ datang dari Edge get_paid_content (wajib
     login, termasuk gratis); contentReady false = isi belum
     terbaca, tampilkan keadaan jujur, bukan bab kosong. */
  const entitled = chapter < 2 || active;
  const prerequisite = gate.prerequisiteFor(chapter);
  const contentReady = chapter < 2 || (cur.sections?.length ?? 0) > 0;
  const unlocked =
    chapter < 2 ||
    (freeMateri
      ? contentReady
      : active && prerequisite === undefined && contentReady);
  const checklistLocked = prerequisite !== undefined;
  const curVerified = gate.verifiedCounts[chapter] ?? 0;
  const curFull = chapterDone(chapter);
  /* Lanjut ke bab gratis berikutnya selalu bisa (materinya terbuka);
     ke bab berbayar hanya sesudah checklist bab ini penuh. */
  const nextChapterOpen = freeMateri || chapter + 1 < 2 || curFull;
  const rec = BLUEPRINTS.find((x) => x.slug !== b.slug && x.appName === b.appName) ??
    BLUEPRINTS.find((x) => x.slug !== b.slug);

  /* Worksheet interaktif (Snack Box dulu): draft isian checklist,
     disimpan per Akun Kasol lewat saveWorksheet. Draft diinisialisasi
     dari data server saat halaman dibuka; perubahan server hanya
     datang dari simpanan sendiri, jadi draft tidak ditimpa. */
  const ws = worksheetFor(b.slug);
  const isSnack = Object.keys(ws).length > 0;
  const serverEntries = useMemo(() => {
    const map: Record<string, string> = {};
    for (const row of worksheet) {
      if (row.blueprintSlug === b.slug) map[row.fieldKey] = row.value;
    }
    return map;
  }, [worksheet, b.slug]);
  const [draft, setDraft] = useState<Record<string, string>>(() => ({ ...serverEntries }));
  /* Daftar checklist tetap ringkas tertutup; klik satu item membuka
     detailnya dalam modal wizard langkah demi langkah untuk mengisi
     data item itu, tombol tandai selesai di langkah akhir wizard. */
  const [openItem, setOpenItem] = useState<number | null>(null);
  const [wizardStep, setWizardStep] = useState(0);
  const [modalError, setModalError] = useState("");
  const [itemMsg, setItemMsg] = useState("");
  const reco = useMemo(() => buildRecommendation(draft), [draft]);

  /* Tombol di akhir wizard modal detail: menyimpan isian item itu (worksheet
     Snack Box) sekaligus menandai checklist selesai — trigger eksplisit
     dari user. done=null berarti simpan perubahan saja, status selesai
     tidak berubah. */
  const saveItem = useMutation({
    mutationFn: async ({ j, done }: { j: number; done: boolean | null }) => {
      const group = isSnack
        ? (ws[chapter] ?? []).find((g) => g.checklistIndex === j)
        : undefined;
      if (group && group.fields.length > 0) {
        await api.saveWorksheet({
          sessionToken: token,
          blueprintSlug: b.slug,
          entries: group.fields.map((field) => ({
            fieldKey: field.key,
            value: draft[field.key] ?? "",
          })),
        });
      }
      if (done !== null) {
        await api.toggleProgress({
          sessionToken: token,
          blueprintSlug: b.slug,
          itemKey: progressItemKey(b, chapter, j),
          done,
        });
      }
    },
    onSuccess: (_data, vars) => {
      setModalError("");
      setOpenItem(null);
      setItemMsg(
        vars.done === true
          ? "✓ Checklist terverifikasi selesai dan datanya tersimpan di Akun Kasolmu."
          : vars.done === false
            ? "Tanda selesai dibatalkan. Isianmu tetap tersimpan."
            : "Perubahan tersimpan di Akun Kasolmu.",
      );
      queryClient.invalidateQueries({ queryKey: ["state"] });
    },
    onError: (error) => {
      setModalError(
        error instanceof Error ? error.message : "Data gagal disimpan. Coba lagi ya.",
      );
    },
  });

  const openGroup =
    openItem !== null && isSnack
      ? (ws[chapter] ?? []).find((g) => g.checklistIndex === openItem)
      : undefined;
  const openDone =
    openItem !== null && doneSet.has(progressItemKey(b, chapter, openItem));
  const openRequired = openGroup?.fields.filter((field) => field.required) ?? [];
  const openFilled = openRequired.filter(
    (field) => (draft[field.key] ?? "").trim(),
  ).length;
  const openRequiredFull = openFilled === openRequired.length;
  const openVerified =
    openItem !== null && gate.itemVerified(chapter, openItem);

  /* Langkah wizard per checklist: satu langkah per kolom isian (tabel
     pesaing Bab 1: satu langkah per pesaing), lalu langkah terakhir
     review + tombol tandai selesai. Item tanpa worksheet langsung
     satu langkah akhir. */
  const wizardSteps: { title: string; fields: WsField[] }[] = !openGroup
    ? []
    : openGroup.competitors
      ? [0, 1, 2, 3, 4].map((i) => ({
          title: `Pesaing ${i + 1}`,
          fields: openGroup.fields.slice(i * 5, i * 5 + 5),
        }))
      : openGroup.fields.map((field) => ({ title: field.label, fields: [field] }));
  const wizardTotal = wizardSteps.length + 1;
  const wizardStepClamped = Math.min(wizardStep, wizardTotal - 1);
  const wizardFinal = wizardStepClamped >= wizardSteps.length;
  const currentWizardStep = wizardSteps[wizardStepClamped];

  /* Gerbang per langkah wizard: langkah berikutnya (termasuk lompat
     lewat titik langkah) hanya terbuka sesudah kolom inti (*) semua
     langkah sebelumnya terisi. Mundur selalu boleh; langkah berisi
     kolom opsional saja boleh dilewati kosong. */
  const missingRequiredForStep = (stepIdx: number): WsField[] =>
    (wizardSteps[stepIdx]?.fields ?? []).filter(
      (field) => field.required && !(draft[field.key] ?? "").trim(),
    );
  const currentMissingRequired = wizardFinal
    ? []
    : missingRequiredForStep(wizardStepClamped);
  const firstIncompleteWizardStep = wizardSteps.findIndex(
    (_, i) => missingRequiredForStep(i).length > 0,
  );
  const canJumpToWizardStep = (target: number): boolean =>
    target <= wizardStepClamped ||
    firstIncompleteWizardStep === -1 ||
    target <= firstIncompleteWizardStep;

  /* Review langkah akhir dikelompokkan per awalan label ("Pesaing 1",
     "Paket Hemat") supaya awalan tidak diulang di tiap baris dan
     isian mudah dipindai; grup yang seluruhnya kosong diringkas
     jadi satu baris "Belum diisi". */
  const reviewGroups: {
    title: string;
    step: number;
    rows: { field: WsField; label: string }[];
    hideLabels: boolean;
    empty: boolean;
  }[] = [];
  if (openGroup) {
    for (const field of openGroup.fields) {
      const sep = field.label.indexOf(" — ");
      const prefix = sep > 0 ? field.label.slice(0, sep) : null;
      const short = sep > 0 ? field.label.slice(sep + 3) : field.label;
      const label = short.charAt(0).toUpperCase() + short.slice(1);
      const last = reviewGroups[reviewGroups.length - 1];
      if (last && ((prefix !== null && last.title === prefix) || (prefix === null && last.title === ""))) {
        last.rows.push({ field, label });
      } else {
        reviewGroups.push({
          title: prefix ?? "",
          step: Math.max(
            0,
            wizardSteps.findIndex((s) => s.fields.some((f) => f.key === field.key)),
          ),
          rows: [{ field, label }],
          hideLabels: false,
          empty: false,
        });
      }
    }
    for (const group of reviewGroups) {
      group.empty = group.rows.every(
        (row) => !(draft[row.field.key] ?? "").trim(),
      );
      if (!group.title) {
        group.title =
          group.rows.length === 1
            ? (group.rows[0]?.label ?? "Isianmu")
            : "Ringkasan isian";
        group.hideLabels = group.rows.length === 1;
      }
      if (openGroup.competitors) {
        const nameRow = group.rows[0];
        const nameValue = nameRow ? (draft[nameRow.field.key] ?? "").trim() : "";
        if (nameRow && nameRow.field.key.endsWith("_nama") && nameValue) {
          group.title = `${group.title} · ${nameValue}`;
          group.rows = group.rows.slice(1);
        }
      }
    }
  }

  /* Pindah bab menutup modal dan otomatis scroll ke atas (bab adalah
     halaman sendiri); Escape menutup modal dan scroll halaman
     dikunci selama modal terbuka. */
  useEffect(() => {
    setOpenItem(null);
    setWizardStep(0);
    setItemMsg("");
    scrollPageTop();
    window.requestAnimationFrame(scrollPageTop);
  }, [chapter]);
  useEffect(() => {
    if (openItem === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenItem(null);
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [openItem]);

  /* Lanjut bab TIDAK menandai apa pun. Ke bab gratis berikutnya selalu
     bisa (materinya preview gratis terbuka); ke bab berbayar tombol
     ini hanya aktif sesudah semua checklist bab ini terverifikasi
     satu-satu dari tombol di akhir detail checklist masing-masing. */
  const goNextChapter = () => {
    if (!unlocked || !nextChapterOpen || chapter >= chapters.length - 1) return;
    setChapter(chapter + 1);
  };

  return (
    <div className="learn">
      <aside className="side">
        <button type="button" className="back-link" onClick={() => go({ name: "detail", slug: b.slug })}>
          ← Detail blueprint
        </button>
        <h2 style={{ marginTop: 10 }}>{b.title}</h2>
        <p className="sub">
          Mode belajar · {chapters.length} bab ·{" "}
          {freeMateri && !ownedActive ? "materi gratis" : active ? "sesudah beli" : "preview gratis bab 1–2"}
        </p>
        <div
          className="bar"
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Progress belajar ${pct} persen`}
        >
          <i style={{ width: `${pct}%` }} />
        </div>
        <div className="mock-row" style={{ color: "var(--muted)" }}>
          <span>Progress</span>
          <span>{pct}%</span>
        </div>
        {isSnack && (
          <div className="mock-row" style={{ color: "var(--muted)" }}>
            <span>Data worksheet terisi</span>
            <span>{reco.filledPct}%</span>
          </div>
        )}
        <div className="side-nav">
          {chapters.map((c, i) => {
            /* Bab gratis tidak pernah terkunci materinya; hanya bab
               berbayar yang terkunci gerbang berurutan / belum beli. */
            const locked =
              !freeMateri &&
              i >= 2 &&
              (gate.prerequisiteFor(i) !== undefined || !active);
            /* Status bab tampil ikon gembok saja di kanan daftar
               (keputusan pemilik 2026-12-16): terkunci = gembok
               tertutup pink, preview gratis Bab 1–2 = gembok
               terbuka hijau. Makna status tetap di aria-label. */
            const preview = i < 2 && !active;
            return (
              <button
                key={c.title}
                type="button"
                className={`${i === chapter ? "on" : ""}${chapterDone(i) ? " done" : ""}${locked ? " locked" : ""}`}
                aria-current={i === chapter ? "page" : undefined}
                aria-label={`Bab ${i + 1}: ${c.title}${locked ? " (terkunci)" : preview ? " (preview gratis)" : ""}`}
                onClick={() => setChapter(i)}
              >
                <span className="st">{chapterDone(i) ? "✓" : i + 1}</span>
                {c.title}
                {(locked || preview) && (
                  <span
                    className={`chapter-lock-icon ${locked ? "is-locked" : "is-preview"}`}
                    aria-hidden="true"
                  >
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      focusable="false"
                    >
                      <rect x="4.5" y="10.5" width="15" height="10" rx="2.2" />
                      {locked ? (
                        <path d="M8 10.5V7a4 4 0 0 1 8 0v3.5" />
                      ) : (
                        <path d="M8 10.5V7a4 4 0 0 1 7.8-1.2" />
                      )}
                      <circle cx="12" cy="15.5" r="1.15" fill="currentColor" stroke="none" />
                    </svg>
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {/* Kartu Template SOP di sidebar (pindahan dari bawah navigasi
            bab, menggantikan kartu Bundle): narasi ringkas khusus
            kartu ini; di HP sidebar menumpuk di atas materi jadi
            kartu ini tetap tampil sesudah daftar bab, tidak dobel. */}
        <div className="upsell side-template" style={{ marginTop: 20 }}>
          <div className="grow">
            <span>Set dokumen lengkap blueprint {b.title}</span>
          </div>
          <button
            type="button"
            className="btn btn-lime btn-sm"
            onClick={() => go({ name: "templates", slug: b.slug })}
          >
            Lihat dokumen
          </button>
        </div>
      </aside>
      <article className="lesson">
        <div className="watermark" aria-hidden="true">
          {account ? `${account.name} · idebisnis` : "akun-kasol-kamu · idebisnis"}
        </div>
        <span className="eyebrow" style={{ position: "relative" }}>
          Bab {chapter + 1} · {cur.title}
        </span>
        {chapter < 2 && !active && (
          <span
            className="pill free"
            style={{ marginLeft: 10, position: "relative", fontSize: 13 }}
          >
            Preview gratis
          </span>
        )}
        <h3>{cur.subtitle}</h3>
        {!account && (
          <div className="upsell" style={{ marginTop: 0, marginBottom: 22 }}>
            <div className="grow">
              <b>Progress nempel ke Akun Kasol</b>
              <span>Masuk dulu supaya checklist dan progress belajarmu tersimpan di akunmu.</span>
            </div>
            <button type="button" className="btn btn-lime btn-sm" onClick={() => go({ name: "mine" })}>
              Masuk · Akun Kasol
            </button>
          </div>
        )}
        {unlocked ? (
          <>
            <p>{cur.summary}</p>
            {cur.sections?.map((section) => (
              <section key={section.heading} className="lesson-section">
                <h4>{section.heading}</h4>
                {section.paragraphs?.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
                {section.bullets && (
                  <ul>
                    {section.bullets.map((bullet) => (
                      <li key={bullet}>{bullet}</li>
                    ))}
                  </ul>
                )}
                {section.note && <p className="lesson-note">{section.note}</p>}
              </section>
            ))}
            <div className="sop">
              <h5>
                {isSnack
                  ? "Checklist & worksheet bab ini — klik item untuk membuka wizard detail"
                  : "Checklist bab ini — klik item untuk membuka wizard detail"}
              </h5>
              <p className="ws-intro">
                {checklistLocked && prerequisite !== undefined ? (
                  <>
                    Materi bab ini tetap terbuka dibaca
                    {!active && " sebagai preview gratis"}. Step
                    checklist-nya terkunci sampai semua checklist Bab{" "}
                    {prerequisite + 1} penuh terverifikasi (
                    {gate.verifiedCounts[prerequisite] ?? 0}/
                    {chapters[prerequisite]?.checklist.length ?? 0}) —
                    progresi checklist tetap berurutan.
                  </>
                ) : (
                  <>
                    {chapter === 0 ? (
                      <>
                        Step checklist Bab 2 terkunci sampai semua checklist
                        bab ini penuh terverifikasi ({curVerified}/
                        {cur.checklist.length}); materi Bab 2 tetap terbuka
                        dibaca{!active && " sebagai preview gratis"}.
                      </>
                    ) : (
                      <>
                        {freeMateri
                          ? "Semua bab materi gratis ini terbuka dibaca; step checklist bab berikutnya saja yang terkunci"
                          : "Bab berikutnya terkunci"}{" "}
                        sampai semua checklist bab ini penuh terverifikasi (
                        {curVerified}/{cur.checklist.length}).
                      </>
                    )}{" "}
                    Klik satu item untuk membuka detailnya dalam modal wizard
                    {isSnack ? ": isi datamu langkah demi langkah, " : " dan "}
                    lalu tekan tombol Simpan ceklis di akhir wizard — hanya
                    dari situ checklist terhitung selesai.
                  </>
                )}
                {isSnack &&
                  !checklistLocked &&
                  " Isianmu tersimpan nempel ke Akun Kasol dan dipakai lagi antar bab — harga pesaing Bab 1 jadi pembanding harga paket Bab 2, HPP Bab 3 jadi dasar margin — lalu dirangkum jadi rekomendasi final personal di bab terakhir."}
              </p>
              {cur.checklist.map((item, j) => {
                const key = progressItemKey(b, chapter, j);
                const done = gate.itemVerified(chapter, j);
                const marked = doneSet.has(key);
                const group = isSnack
                  ? (ws[chapter] ?? []).find((g) => g.checklistIndex === j)
                  : undefined;
                const required = group?.fields.filter((field) => field.required) ?? [];
                const filled = required.filter(
                  (field) => (draft[field.key] ?? "").trim(),
                ).length;
                const dirty = (group?.fields ?? []).some(
                  (field) => (draft[field.key] ?? "") !== (serverEntries[field.key] ?? ""),
                );
                return (
                  <button
                    key={key}
                    type="button"
                    className={`task${done ? " done" : ""}`}
                    aria-haspopup="dialog"
                    aria-label={
                      checklistLocked && prerequisite !== undefined
                        ? `Checklist terkunci: ${item} — selesaikan dulu semua checklist Bab ${prerequisite + 1}`
                        : `Buka wizard detail checklist: ${item}`
                    }
                    disabled={checklistLocked}
                    onClick={() => {
                      setModalError("");
                      setItemMsg("");
                      /* Checklist yang sudah terverifikasi dibuka langsung
                         ke halaman ringkasan isian (langkah akhir wizard);
                         dari situ user bisa Ubah per kelompok isian. */
                      const steps = !group
                        ? 0
                        : group.competitors
                          ? 5
                          : group.fields.length;
                      setWizardStep(done ? steps : 0);
                      setOpenItem(j);
                    }}
                  >
                    <span className="box" aria-hidden="true">✓</span>
                    <span className="task-main">
                      <span className="task-text">{item}</span>
                      {group && required.length > 0 && (
                        <span className="task-meta">
                          Data inti {filled}/{required.length} terisi
                          {dirty ? " · ada isian belum tersimpan" : ""}
                        </span>
                      )}
                    </span>
                    <span className={`task-chip${done ? " ok" : ""}`}>
                      {done
                        ? "Terverifikasi"
                        : checklistLocked
                          ? "Terkunci"
                          : marked
                            ? "Belum terverifikasi"
                            : "Belum"}
                    </span>
                    <span className="task-chev" aria-hidden="true">›</span>
                  </button>
                );
              })}
              {itemMsg && (
                <p className="ws-status ok" role="status">{itemMsg}</p>
              )}
              {isSnack && chapter === 0 && reco.competitors.length > 0 && (
                <p className="lesson-note ws-insight">
                  Dari {reco.competitors.length} pesaing yang kamu isi
                  {reco.competitorMedian > 0 && (
                    <>
                      : harga tengah pasar <b>{rupiah(reco.competitorMedian)}/box</b>
                      {reco.competitorMin > 0 &&
                        ` (rentang ${rupiah(reco.competitorMin)}–${rupiah(reco.competitorMax)})`}
                      . Angka ini jadi pembanding harga paketmu di Bab 2.
                    </>
                  )}
                </p>
              )}
              {isSnack && chapter === 1 && reco.priceVsMedianPct !== null && (
                <p className="lesson-note ws-insight">
                  Paket Standarmu {rupiah(reco.standarHarga)}/box —{" "}
                  {reco.priceVsMedianPct === 0
                    ? "persis di harga tengah pesaing Bab 1"
                    : reco.priceVsMedianPct > 0
                      ? `${reco.priceVsMedianPct}% di atas harga tengah pesaing Bab 1 (${rupiah(reco.competitorMedian)})`
                      : `${Math.abs(reco.priceVsMedianPct)}% di bawah harga tengah pesaing Bab 1 (${rupiah(reco.competitorMedian)})`}
                  .{" "}
                  {reco.priceVsMedianPct > 15
                    ? "Di atas pasar: siapkan alasan jelas (isi lebih, antar lebih pagi, min. order lebih kecil) atau dorong Paket Hemat sebagai pintu masuk."
                    : reco.priceVsMedianPct < -15
                      ? "Jauh di bawah pasar: cek HPP Bab 3 dulu — kalau margin tetap sehat, ini keunggulan penetrasi; kalau tipis, kamu sedang membakar margin."
                      : "Posisi ini masuk akal untuk bersaing — penentunya tinggal HPP dan margin di Bab 3."}
                </p>
              )}
              {isSnack && chapter === 2 && reco.hpp > 0 && (
                <p className="lesson-note ws-insight">
                  HPP Paket Standarmu <b>{rupiah(reco.hpp)}/box</b>
                  {reco.standarHarga > 0 && reco.marginPct !== null ? (
                    <>
                      {" "}vs harga jual Bab 2 {rupiah(reco.standarHarga)} → sisa{" "}
                      <b>{rupiah(reco.marginPerBox)}/box (margin {reco.marginPct}%)</b>.
                      {reco.marginPct < 25
                        ? " Margin di bawah 25% itu tipis: naikkan harga, ubah isi paket, atau tekan HPP sebelum jualan."
                        : reco.marginPct >= 35
                          ? " Margin sehat untuk snack box rumahan."
                          : " Margin cukup, tapi jaga harga bahan supaya tidak tergerus."}
                      {reco.boxesPerDayNeeded !== null &&
                        ` Untuk menutup biaya tetap + target penghasilanmu perlu ±${reco.boxesPerDayNeeded} box/hari produksi.`}
                    </>
                  ) : (
                    <>. Isi harga Paket Standar di Bab 2 supaya marginnya terhitung.</>
                  )}
                </p>
              )}
            </div>
            {isSnack && chapter === chapters.length - 1 && (
              <FinalRecommendation
                entries={draft}
                onJumpChapter={(target) => {
                  if (!freeMateri && target >= 2 && gate.prerequisiteFor(target) !== undefined) return;
                  setChapter(target);
                }}
              />
            )}
          </>
        ) : (
          <>
            {freeMateri ? (
              <p>
                {account
                  ? "Bab gratis ini belum terbaca isinya dari server. Coba muat lagi sebentar ya — materinya gratis, tidak ada pembayaran apa pun."
                  : "Semua bab blueprint gratis ini terbuka tanpa pembayaran. Masuk Akun Kasol dulu supaya isi Bab 3 dan seterusnya bisa dibaca dan progress belajarmu tersimpan."}
              </p>
            ) : prerequisite !== undefined ? (
              <p>
                {entitled
                  ? "Bab ini terkunci gerbang checklist berurutan. Selesaikan dulu semua checklist"
                  : "Bab berbayar ini terkunci. Selesaikan dulu semua checklist"}
                Bab {prerequisite + 1} (
                {gate.verifiedCounts[prerequisite] ?? 0}/
                {chapters[prerequisite]?.checklist.length ?? 0} terverifikasi) —
                tiap item diverifikasi lewat tombol di akhir detail
                checklist-nya. Bab ini terbuka sesudah checklist semua bab
                sebelumnya penuh terverifikasi.
                {!entitled &&
                  (pending
                    ? " Bab ini juga menunggu pembayaranmu terverifikasi admin."
                    : " Bab ini juga bagian dari paket blueprint penuh sesudah beli.")}
              </p>
            ) : (
              <p>
                {pending
                  ? "Bab ini terkunci: pesananmu sedang menunggu pembayaran/verifikasi admin. Bab ini terbuka begitu pembayaran terverifikasi admin dan checklist bab sebelumnya penuh."
                  : "Bab ini terkunci, bagian dari paket blueprint penuh sesudah beli. Bab 1–2 bisa kamu baca gratis sebagai preview gratis; step checklist-nya saja yang tetap berurutan."}
              </p>
            )}
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", position: "relative", marginTop: 18 }}>
              {freeMateri && !account && (
                <button
                  type="button"
                  className="btn btn-lime"
                  onClick={() => go({ name: "mine" })}
                >
                  Masuk · Akun Kasol
                </button>
              )}
              {!freeMateri && prerequisite !== undefined && (
                <button
                  type="button"
                  className="btn btn-lime"
                  onClick={() => setChapter(prerequisite)}
                >
                  Ke Bab {prerequisite + 1} — selesaikan checklist
                </button>
              )}
              {!entitled &&
                (pending ? (
                  <a className="btn btn-ghost" href="/saya/">
                    Lihat Status Pengajuan
                  </a>
                ) : (
                  /* Beli materi = paket Blueprint Saja blueprint ini;
                     tautan checkout langsung (bukan navigasi program)
                     supaya kliknya selalu masuk checkout blueprint
                     yang sama, bukan dashboard Blueprint Saya. */
                  <a
                    className={prerequisite !== undefined ? "btn btn-ghost" : "btn btn-lime"}
                    data-checkout-link
                    href={`/checkout/?slug=${encodeURIComponent(b.slug)}&paket=blueprint`}
                  >
                    Beli materi
                  </a>
                ))}
              {!freeMateri && prerequisite === undefined && entitled && (
                <button type="button" className="btn btn-ghost" onClick={() => setChapter(0)}>
                  Baca Preview Bab 1
                </button>
              )}
            </div>
          </>
        )}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", position: "relative", marginTop: 20 }}>
          <button
            type="button"
            className="btn btn-back"
            disabled={chapter === 0}
            onClick={() => setChapter(Math.max(0, chapter - 1))}
          >
            ← Bab sebelumnya
          </button>
          {unlocked && chapter < chapters.length - 1 && (
            <button
              type="button"
              className="btn btn-deep"
              disabled={!nextChapterOpen}
              onClick={goNextChapter}
            >
              {nextChapterOpen
                ? `Lanjut ke Bab ${chapter + 2} →`
                : "Bab berikutnya terkunci"}
            </button>
          )}
          {unlocked && chapter === chapters.length - 1 && curFull && (
            <button
              type="button"
              className="btn btn-deep"
              onClick={() => go({ name: "mine" })}
            >
              Semua checklist selesai ✓
            </button>
          )}
        </div>
        {rec && (
          <div className="upsell">
            <img
              className="upsell-thumb"
              src={rec.img}
              alt={rec.imgAlt}
              loading="lazy"
              draggable={false}
            />
            <div className="grow">
              <b>Ide pendamping: {rec.title}</b>
              <span>
                Pelanggan yang sama, modal tambahan kecil. Blueprint-nya nyambung ke aplikasi{" "}
                {rec.appName} yang sama.
              </span>
            </div>
            <button
              type="button"
              className="btn btn-lime btn-sm"
              onClick={() => go({ name: "detail", slug: rec.slug })}
            >
              Lihat blueprint
            </button>
          </div>
        )}
      </article>
      {openItem !== null && cur.checklist[openItem] && (
        <div
          className="ws-modal-backdrop pb-safe"
          onClick={() => {
            if (!saveItem.isPending) setOpenItem(null);
          }}
        >
          <div
            className="ws-modal"
            role="dialog"
            aria-modal="true"
            aria-label={`Wizard detail checklist: ${cur.checklist[openItem]}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ws-modal-head">
              <span className="eyebrow">
                Bab {chapter + 1} · Checklist {openItem + 1} dari {cur.checklist.length}
              </span>
              <button
                type="button"
                className="ws-modal-close tooltip-below"
                aria-label="Tutup detail checklist"
                data-tooltip="Tutup"
                autoFocus
                disabled={saveItem.isPending}
                onClick={() => setOpenItem(null)}
              >
                ×
              </button>
            </div>
            <h4>{cur.checklist[openItem]}</h4>
            <p className="ws-modal-status">
              Status:{" "}
              <b>
                {openVerified
                  ? "Terverifikasi selesai ✓"
                  : openDone
                    ? "Belum terverifikasi — data inti belum penuh"
                    : "Belum selesai"}
              </b>
              {openRequired.length > 0 &&
                ` · data inti ${openFilled}/${openRequired.length} terisi`}
            </p>
            <div className="ws-wizard-head">
              <span>
                Langkah {wizardStepClamped + 1} dari {wizardTotal}
                {wizardFinal
                  ? openVerified
                    ? " · Ringkasan isian"
                    : " · Selesai & simpan"
                  : currentWizardStep
                    ? ` · ${currentWizardStep.title}`
                    : ""}
              </span>
              <div className="ws-wizard-dots" role="group" aria-label="Langkah wizard checklist">
                {[
                  ...wizardSteps.map((step) => step.title),
                  openVerified ? "Ringkasan isian" : "Selesai & simpan",
                ].map((title, i) => {
                  const locked = !canJumpToWizardStep(i);
                  return (
                    <button
                      key={`${title}-${i}`}
                      type="button"
                      className={`ws-wizard-dot${i === wizardStepClamped ? " on" : i < wizardStepClamped ? " done" : ""}${locked ? " locked" : ""}`}
                      aria-label={
                        locked
                          ? `Langkah ${i + 1}: ${title} (terkunci — isi kolom inti langkah sebelumnya dulu)`
                          : `Ke langkah ${i + 1}: ${title}`
                      }
                      aria-current={i === wizardStepClamped ? "step" : undefined}
                      disabled={saveItem.isPending || locked}
                      onClick={() => setWizardStep(i)}
                    >
                      {i < wizardStepClamped ? "✓" : i + 1}
                    </button>
                  );
                })}
              </div>
            </div>
            <div
              className="ws-wizard-bar"
              role="progressbar"
              aria-valuenow={Math.round(((wizardStepClamped + 1) / wizardTotal) * 100)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Wizard checklist langkah ${wizardStepClamped + 1} dari ${wizardTotal}`}
            >
              <i style={{ width: `${((wizardStepClamped + 1) / wizardTotal) * 100}%` }} />
            </div>
            {wizardFinal ? (
              <>
                <h5 className="ws-wizard-title">
                  {openVerified ? "Ringkasan isian checklist" : "Selesai & simpan"}
                </h5>
                {openGroup ? (
                  <>
                    <p className="ws-hint">
                      {openVerified
                        ? "Checklist ini sudah terverifikasi selesai. Ini ringkasan isianmu — klik Ubah pada kelompok yang mau diperbaiki, lalu simpan perubahannya di bawah."
                        : "Cek lagi isianmu. Klik Ubah kalau ada yang mau diperbaiki, lalu tekan tombol Simpan ceklis di bawah untuk menyimpan dan menandai checklist ini selesai."}
                    </p>
                    <div className="ws-review">
                      {reviewGroups.map((group) => (
                        <section
                          key={`${group.title}-${group.step}`}
                          className="ws-review-group"
                          aria-label={`Ringkasan isian ${group.title}`}
                        >
                          <div className="ws-review-head">
                            <h5>{group.title}</h5>
                            <button
                              type="button"
                              className="ws-review-edit"
                              aria-label={`${group.empty ? "Isi" : "Ubah"} isian ${group.title}`}
                              disabled={saveItem.isPending}
                              onClick={() => setWizardStep(group.step)}
                            >
                              {group.empty ? "Isi" : "Ubah"}
                            </button>
                          </div>
                          {group.empty ? (
                            <p className="ws-review-empty">Belum diisi</p>
                          ) : (
                            <dl className="ws-review-rows">
                              {group.rows.map(({ field, label }) => {
                                const value = (draft[field.key] ?? "").trim();
                                const wide =
                                  field.type === "textarea" ||
                                  value.length > 70 ||
                                  value.includes("\n");
                                return (
                                  <div
                                    key={field.key}
                                    className={`ws-review-row${wide ? " wide" : ""}`}
                                  >
                                    {!group.hideLabels && (
                                      <dt>
                                        {label}
                                        {field.required && (
                                          <span className="ws-req" aria-hidden="true">
                                            {" "}
                                            *
                                          </span>
                                        )}
                                      </dt>
                                    )}
                                    <dd className={value ? undefined : "empty"}>
                                      {value ? (
                                        <>
                                          {field.type === "number"
                                            ? parseNum(value).toLocaleString("id-ID")
                                            : value}
                                          {field.unit && (
                                            <span className="ws-review-unit">
                                              {" "}
                                              {field.unit}
                                            </span>
                                          )}
                                        </>
                                      ) : (
                                        "Belum diisi"
                                      )}
                                    </dd>
                                  </div>
                                );
                              })}
                            </dl>
                          )}
                        </section>
                      ))}
                    </div>
                  </>
                ) : (
                  <p className="ws-hint">
                    {openVerified
                      ? "Checklist ini sudah terverifikasi selesai dan tercatat di Akun Kasolmu. Kalau mau mengerjakan ulang, tekan Batal ceklis di bawah."
                      : "Kerjakan langkah ini di lapangan, lalu tekan tombol Simpan ceklis di bawah supaya progress belajarmu tercatat di Akun Kasol."}
                  </p>
                )}
                {openRequired.length > 0 && !openRequiredFull && (
                  <p className="ws-modal-note">
                    Kolom bertanda * adalah data inti dan wajib penuh sebelum
                    checklist ini bisa diverifikasi ({openFilled}/
                    {openRequired.length} terisi). Lengkapi dulu lewat tombol
                    Sebelumnya atau Ubah/Isi di kartu ringkasan — tombol
                    Simpan ceklis aktif sesudah data intinya penuh.
                  </p>
                )}
              </>
            ) : currentWizardStep ? (
              <>
                {wizardStepClamped === 0 && openGroup?.hint && (
                  <p className="ws-hint">{openGroup.hint}</p>
                )}
                {openGroup?.competitors && (
                  <h5 className="ws-wizard-title">{currentWizardStep.title}</h5>
                )}
                {currentMissingRequired.length > 0 && (
                  <p
                    id="ws-step-required-note"
                    className="ws-modal-note ws-step-note"
                    role="status"
                  >
                    Isi dulu kolom inti (*) yang masih kosong untuk lanjut:{" "}
                    <b>
                      {currentMissingRequired
                        .map((field) => field.label)
                        .join(", ")}
                    </b>
                    .
                    {!account &&
                      " Masuk Akun Kasol dulu supaya kolomnya bisa diisi."}
                  </p>
                )}
                <div className="ws-grid">
                  {currentWizardStep.fields.map((field) => (
                    <WsFieldInput
                      key={field.key}
                      field={field}
                      value={draft[field.key] ?? ""}
                      disabled={!account}
                      invalid={Boolean(
                        field.required && !(draft[field.key] ?? "").trim(),
                      )}
                      onChange={(value) =>
                        setDraft((prev) => ({ ...prev, [field.key]: value }))
                      }
                    />
                  ))}
                </div>
              </>
            ) : null}
            {modalError && (
              <p className="ws-status err" role="alert">{modalError}</p>
            )}
            <div className="ws-modal-foot">
              <button
                type="button"
                className="btn btn-back ws-modal-prev-btn"
                aria-label="Sebelumnya"
                data-tooltip="Sebelumnya"
                disabled={wizardStepClamped === 0 || saveItem.isPending}
                onClick={() => setWizardStep(Math.max(0, wizardStepClamped - 1))}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M19 12H5M12 19l-7-7 7-7" />
                </svg>
              </button>
              <span className="ws-modal-foot-spacer" />
              {!wizardFinal ? (
                <button
                  type="button"
                  className="btn btn-lime"
                  disabled={saveItem.isPending || currentMissingRequired.length > 0}
                  aria-describedby={
                    currentMissingRequired.length > 0
                      ? "ws-step-required-note"
                      : undefined
                  }
                  onClick={() =>
                    setWizardStep(Math.min(wizardTotal - 1, wizardStepClamped + 1))
                  }
                >
                  {wizardStepClamped === wizardSteps.length - 1
                    ? openVerified
                      ? "Lanjut ke ringkasan →"
                      : "Lanjut ke selesai →"
                    : "Lanjut →"}
                </button>
              ) : !account ? (
                <button
                  type="button"
                  className="btn btn-lime"
                  onClick={() => go({ name: "mine" })}
                >
                  Masuk Akun Kasol untuk memverifikasi
                </button>
              ) : openDone ? (
                <div className="ws-modal-foot-actions">
                  <button
                    type="button"
                    className="btn btn-ghost"
                    aria-label="Batal ceklis — batalkan tanda selesai checklist"
                    disabled={saveItem.isPending}
                    onClick={() => saveItem.mutate({ j: openItem, done: false })}
                  >
                    Batal ceklis
                  </button>
                  {openGroup && (
                    <button
                      type="button"
                      className="btn btn-lime"
                      aria-label={
                        openVerified
                          ? "Simpan ceklis — simpan perubahan checklist"
                          : "Simpan ceklis — simpan dan verifikasi checklist"
                      }
                      disabled={saveItem.isPending || !openRequiredFull}
                      onClick={() => saveItem.mutate({ j: openItem, done: null })}
                    >
                      {saveItem.isPending ? "Menyimpan…" : "Simpan ceklis"}
                    </button>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  className="btn btn-lime"
                  aria-label={
                    openGroup
                      ? "Simpan ceklis — simpan dan verifikasi checklist selesai"
                      : "Simpan ceklis — verifikasi checklist selesai"
                  }
                  disabled={saveItem.isPending || !openRequiredFull}
                  onClick={() => saveItem.mutate({ j: openItem, done: true })}
                >
                  {saveItem.isPending ? "Menyimpan…" : "Simpan ceklis"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


function WsFieldInput({
  field,
  value,
  disabled,
  invalid,
  onChange,
}: {
  field: WsField;
  value: string;
  disabled: boolean;
  invalid: boolean;
  onChange: (value: string) => void;
}) {
  const id = `ws-${field.key}`;
  const label = field.unit ? `${field.label} (${field.unit})` : field.label;
  const display =
    field.type === "number" && value
      ? parseNum(value).toLocaleString("id-ID")
      : value;
  return (
    <div
      className={`ws-field${field.type === "textarea" ? " wide" : ""}${invalid ? " ws-field-invalid" : ""}`}
    >
      <label htmlFor={id}>
        {label}
        {field.required && (
          <span className="ws-req" aria-hidden="true">
            {" "}
            *
          </span>
        )}
      </label>
      {field.type === "textarea" ? (
        <textarea
          id={id}
          className={`input ws-input${invalid ? " ws-input-invalid" : ""}`}
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? "ws-step-required-note" : undefined}
          rows={3}
          maxLength={2000}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder={field.placeholder}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          id={id}
          className={`input ws-input${invalid ? " ws-input-invalid" : ""}`}
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? "ws-step-required-note" : undefined}
          type="text"
          inputMode={field.type === "number" ? "numeric" : undefined}
          maxLength={field.type === "number" ? 15 : 200}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder={field.placeholder}
          value={display}
          disabled={disabled}
          onChange={(e) =>
            onChange(
              field.type === "number"
                ? e.target.value.replace(/\D/g, "").slice(0, 12)
                : e.target.value,
            )
          }
        />
      )}
    </div>
  );
}

/* Rekomendasi final personal di bab terakhir Snack Box: dihitung deterministik dari
   isian worksheet user sendiri (pesaing Bab 1, paket Bab 2, modal &
   HPP Bab 3, target pembeli, kapasitas) — bukan angka contoh. */
function FinalRecommendation({
  entries,
  onJumpChapter,
}: {
  entries: Record<string, string>;
  onJumpChapter: (chapter: number) => void;
}) {
  const r = buildRecommendation(entries);
  const text = (key: string) => (entries[key] ?? "").trim();
  const firstLines = (key: string, n: number) =>
    text(key)
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, n);
  const buyers = firstLines("calon_pembeli", 3);
  const contacts = firstLines("kontak_pertama", 3);
  const minOrder = parseNum(entries["min_order"]);
  const dp = parseNum(entries["dp_persen"]);
  const hasCore = r.competitors.length > 0 || r.standarHarga > 0 || r.hpp > 0;

  const paketAndalan = (() => {
    if (!r.standarHarga) return "Isi harga Paket Standar di Bab 2 dulu supaya paket andalan bisa ditentukan.";
    const isi = text("paket_standar_isi");
    const base = `Paket Standar${isi ? ` (${isi})` : ""} di ${rupiah(r.standarHarga)}/box`;
    if (r.marginPct !== null && r.marginPct < 25) {
      return `${base} marginnya hanya ${r.marginPct}% — terlalu tipis untuk diandalkan. Naikkan harga, ubah isi, atau tekan HPP (Bab 3) sebelum mendorong volume.`;
    }
    if (r.priceVsMedianPct !== null && r.priceVsMedianPct > 15) {
      return `${base} berada ${r.priceVsMedianPct}% di atas harga tengah pesaing. Jadikan Paket Hemat pintu masuk, dan jual Standar lewat keunggulanmu${text("celah_pasar") ? `: ${text("celah_pasar")}` : " (isi lebih / antar lebih pagi / min. order lebih kecil)"}.`;
    }
    if (r.priceVsMedianPct !== null && r.priceVsMedianPct < -15 && r.marginPct !== null && r.marginPct >= 30) {
      return `${base} lebih murah dari pasar dengan margin ${r.marginPct}% yang tetap sehat — pakai sebagai keunggulan penetrasi, atau naikkan sedikit untuk ruang promo ongkir.`;
    }
    return `${base} jadi andalan${r.marginPct !== null ? ` dengan margin ${r.marginPct}%` : ""}${r.priceVsMedianPct !== null ? " dan posisi harga yang masuk akal dibanding pesaing" : ""}. Dorong paket ini di katalog dan penawaran pertama.`;
  })();

  const langkah: string[] = [
    r.competitors.length >= 5
      ? `Minggu 1 — Kunci menu & resep gram; patokan pasarmu ${rupiah(r.competitorMin)}–${rupiah(r.competitorMax)}/box dari ${r.competitors.length} pesaing yang kamu catat.`
      : "Minggu 1 — Lengkapi daftar 5 pesaing di Bab 1 dan kunci menu 4–6 item, lalu uji produksi 50 box.",
    buyers.length
      ? `Minggu 2 — Antar tester ke calon terdekatmu: ${buyers.join("; ")}. Tawarkan Paket Standar${r.standarHarga ? ` ${rupiah(r.standarHarga)}/box` : ""}${minOrder ? `, min. ${minOrder} box` : ""}${dp ? `, DP ${dp}%` : ""}.`
      : "Minggu 2 — Petakan 10 calon pembeli radius 5 km (Bab 1), antar tester ke 3–4 yang paling potensial, catat tindak lanjutnya.",
    r.boxesPerDayNeeded !== null
      ? `Minggu 3 — Kejar pesanan pertama menuju target ±${r.boxesPerDayNeeded} box/hari produksi${r.kapasitasHarian ? ` (kapasitas jujurmu ${r.kapasitasHarian} box/hari)` : ""}; rekap kas dan bandingkan HPP rencana vs nyata.`
      : "Minggu 3 — Jalankan pesanan pertama dengan SOP Bab 5–6, foto hasil, minta testimoni, dan rekap kas.",
    contacts.length
      ? `Minggu 4 — Tindak lanjuti kontak pertamamu (${contacts.join("; ")}) dan ingatkan pelanggan acara rutin menjelang jadwalnya; review KPI lalu tetapkan target bulan kedua.`
      : "Minggu 4 — Tindak lanjuti semua penerima tester, ingatkan pelanggan rutin, review KPI mingguan, dan tetapkan target bulan kedua.",
  ];

  return (
    <section className="reco" aria-label="Rekomendasi final personal">
      <span className="eyebrow">Rekomendasi final personalmu</span>
      <h4>Rencana implementasi dari datamu sendiri</h4>
      <p className="reco-sub">
        Dihitung dari isian worksheet-mu di bab-bab sebelumnya — bukan angka contoh. Makin lengkap
        datanya, makin tajam rekomendasinya. Simpan dulu isian tiap bab supaya tidak hilang.
      </p>
      <div
        className="bar"
        role="progressbar"
        aria-valuenow={r.filledPct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Data worksheet terisi ${r.filledPct} persen`}
      >
        <i style={{ width: `${r.filledPct}%` }} />
      </div>
      <div className="mock-row" style={{ color: "var(--muted)" }}>
        <span>Data terisi</span>
        <span>
          {r.filledCount}/{r.totalCount} kolom · {r.filledPct}%
        </span>
      </div>
      {r.incompleteChapters.length > 0 && (
        <p className="reco-gaps">
          Kolom inti belum lengkap di:{" "}
          {r.incompleteChapters.map((bab) => (
            <button
              key={bab}
              type="button"
              className="reco-jump"
              onClick={() => onJumpChapter(bab - 1)}
            >
              Bab {bab}
            </button>
          ))}
        </p>
      )}
      {!hasCore ? (
        <p className="lesson-note">
          Rekomendasi belum bisa dihitung: isi dulu daftar pesaing di Bab 1, paket &amp;
          harga di Bab 2, dan HPP di Bab 3. Begitu tiga itu terisi, posisi harga, paket
          andalan, modal, dan target box/hari versimu muncul di sini.
        </p>
      ) : (
        <>
          <div className="reco-rows">
            <div className="reco-row">
              <span>Posisi harga vs pesaing</span>
              <b>
                {r.competitorMedian > 0
                  ? `Pasar ${rupiah(r.competitorMin)}–${rupiah(r.competitorMax)}, tengah ${rupiah(r.competitorMedian)}/box`
                  : "Belum ada harga pesaing (Bab 1)"}
                {r.priceVsMedianPct !== null &&
                  ` · Standarmu ${r.priceVsMedianPct > 0 ? "+" : ""}${r.priceVsMedianPct}% dari tengah pasar`}
              </b>
            </div>
            <div className="reco-row">
              <span>Paket andalan</span>
              <b>{paketAndalan}</b>
            </div>
            <div className="reco-row">
              <span>Modal realistis versimu</span>
              <b>
                {r.totalModal > 0
                  ? `${rupiah(r.totalModal)} (alat + kemasan awal + bahan uji + cadangan)`
                  : "Belum diisi di Bab 3"}
                {parseNum(entries["batas_modal_uji"]) > 0 &&
                  ` · batas modal uji ${rupiah(parseNum(entries["batas_modal_uji"]))}`}
              </b>
            </div>
            <div className="reco-row">
              <span>HPP &amp; margin Standar</span>
              <b>
                {r.hpp > 0
                  ? `HPP ${rupiah(r.hpp)}/box${r.marginPct !== null ? ` · sisa ${rupiah(r.marginPerBox)}/box (${r.marginPct}%)` : ""}`
                  : "Belum diisi di Bab 3"}
              </b>
            </div>
            <div className="reco-row">
              <span>Target box/hari</span>
              <b>
                {r.boxesPerDayNeeded !== null
                  ? `±${r.boxesPerDayNeeded} box/hari produksi untuk biaya tetap + target penghasilanmu`
                  : "Isi biaya tetap, target penghasilan, dan HPP di Bab 3"}
                {r.kapasitasHarian > 0 &&
                  (r.boxesPerDayNeeded !== null && r.boxesPerDayNeeded > r.kapasitasHarian
                    ? ` · di atas kapasitas jujurmu ${r.kapasitasHarian} box/hari — perlu helper, hari produksi lebih banyak, atau harga lebih tinggi`
                    : ` · kapasitas jujurmu ${r.kapasitasHarian} box/hari`)}
              </b>
            </div>
            <div className="reco-row">
              <span>Target pembeli terdekat</span>
              <b>
                {buyers.length
                  ? buyers.join(" · ")
                  : "Belum dipetakan di Bab 1"}
              </b>
            </div>
            <div className="reco-row">
              <span>Aturan ordermu</span>
              <b>
                {[
                  minOrder ? `Min. ${minOrder} box` : null,
                  dp ? `DP ${dp}%` : null,
                  text("aturan_ongkir") || null,
                ]
                  .filter(Boolean)
                  .join(" · ") || "Belum ditetapkan di Bab 2"}
              </b>
            </div>
            {text("celah_pasar") && (
              <div className="reco-row">
                <span>Celah pasar yang kamu ambil</span>
                <b>{text("celah_pasar")}</b>
              </div>
            )}
          </div>
          <h5 className="reco-steps-title">Langkah 30 hari versimu</h5>
          <ol className="reco-steps">
            {langkah.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <p className="reco-note">
            Rekomendasi ini alat bantu keputusan dari data yang kamu masukkan — sesuaikan
            lagi dengan harga bahan dan tanggapan pembeli nyata di lapangan.
          </p>
        </>
      )}
    </section>
  );
}


