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
} from "react";
import {
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import {
  cleanPlaceholderText,
} from "../lib/format";
import { templateUpsellPackage } from "../lib/package";
import {
  FIELDS,
  ChapterStatusBadge,
  TemplateEditedMark,
  templateCardStatus,
  packageName,
  useCatalogEntry,
  type Account,
  type State,
  type View,
} from "./shared";
import {
  api,
  buildTemplatePdf,
  templatesFor,
  type Blueprint,
  type TemplateDocument,
} from "./deps";

interface TemplateProfile {
  businessName: string;
  whatsapp: string;
  address: string;
  hours: string;
}

function fillTemplateText(text: string, profile: TemplateProfile): string {
  return text
    .replaceAll("{{nama_usaha}}", profile.businessName.trim() || "[nama usaha]")
    .replaceAll("{{wa}}", profile.whatsapp.trim() || "[no. WA]")
    .replaceAll("{{alamat}}", profile.address.trim() || "[alamat/area layanan]")
    .replaceAll(
      "{{jam_operasional}}",
      profile.hours.trim() || "[jam operasional]",
    );
}

/* Isi salinan edit pengguna: struktur dokumen master tanpa
   id/category (kategori tetap dari master). Penomoran bagian/poin
   tidak disimpan — selalu diturunkan dari urutan array, jadi
   tambah/hapus/geser tidak pernah mengacaukan nomor. */
type TemplateEditContent = State["templateEdits"][number]["content"];

interface TemplateEdit {
  content: TemplateEditContent;
  updatedAt: string;
  /* "account" = tersimpan mengikuti Akun Kasol (server);
     "device" = salinan dokumen contoh di localStorage perangkat
     ini. Label penyimpanan di UI mengikuti sumber ini persis. */
  source: "account" | "device";
}

function isTemplateEditContent(value: unknown): value is TemplateEditContent {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  if (
    typeof v.title !== "string" ||
    typeof v.purpose !== "string" ||
    typeof v.useWhen !== "string" ||
    !Array.isArray(v.sections)
  ) {
    return false;
  }
  return v.sections.every((section) => {
    if (!section || typeof section !== "object") return false;
    const s = section as Record<string, unknown>;
    return (
      typeof s.heading === "string" &&
      Array.isArray(s.items) &&
      s.items.every((item) => typeof item === "string")
    );
  });
}

type LocalTemplateEdits = Record<
  string,
  { content: TemplateEditContent; updatedAt: string }
>;

function templateEditsStorageKey(slug: string): string {
  return `idebisnis-template-edits-${slug}`;
}

function readLocalTemplateEdits(slug: string): LocalTemplateEdits {
  try {
    const raw = window.localStorage.getItem(templateEditsStorageKey(slug));
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return {};
    const out: LocalTemplateEdits = {};
    for (const [docId, edit] of Object.entries(
      parsed as Record<string, unknown>,
    )) {
      if (!edit || typeof edit !== "object") continue;
      const e = edit as Record<string, unknown>;
      if (isTemplateEditContent(e.content) && typeof e.updatedAt === "string") {
        out[docId] = { content: e.content, updatedAt: e.updatedAt };
      }
    }
    return out;
  } catch {
    return {};
  }
}

function writeLocalTemplateEdits(slug: string, edits: LocalTemplateEdits): void {
  try {
    if (Object.keys(edits).length === 0) {
      window.localStorage.removeItem(templateEditsStorageKey(slug));
    } else {
      window.localStorage.setItem(
        templateEditsStorageKey(slug),
        JSON.stringify(edits),
      );
    }
  } catch {
    /* salinan edit di perangkat bersifat best-effort */
  }
}

/* Gabungan salinan perangkat + akun untuk satu blueprint; salinan
   akun menang bila dua-duanya ada. Salinan perangkat adalah sisa
   masa dokumen contoh boleh dicoba edit — tetap ditampilkan,
   tidak dihapus diam-diam, edit lanjutannya ikut gerbang paket. */
function mergedTemplateEdits(
  slug: string,
  serverEdits: State["templateEdits"],
  localEdits: LocalTemplateEdits = readLocalTemplateEdits(slug),
): Record<string, TemplateEdit> {
  const out: Record<string, TemplateEdit> = {};
  for (const [docId, edit] of Object.entries(localEdits)) {
    out[docId] = { ...edit, source: "device" };
  }
  for (const edit of serverEdits) {
    if (edit.blueprintSlug !== slug) continue;
    out[edit.documentId] = {
      content: edit.content,
      updatedAt: edit.updatedAt,
      // Salinan lokal lama yang belum termigrasi tetap berlabel
      // perangkat ini; salinan server mengikuti akun.
      source: edit.source ?? "account",
    };
  }
  return out;
}

/* Dokumen yang benar-benar ditampilkan/disalin/diunduh: salinan
   pengguna bila ada, selain itu dokumen master apa adanya. */
function effectiveTemplateDoc(
  master: TemplateDocument,
  edit: TemplateEdit | undefined,
): TemplateDocument {
  if (!edit) return master;
  return {
    ...master,
    title: edit.content.title,
    purpose: edit.content.purpose,
    useWhen: edit.content.useWhen,
    sections: edit.content.sections,
  };
}

function formatTemplateEditDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/* Standar dokumen Template SOP (keputusan pemilik 2026-12-11,
   berlaku semua dokumen semua blueprint): kop nomor dokumen +
   kategori, judul, Tujuan dokumen, Kapan dipakai, lalu bagian
   bernomor 1, 2, ... dengan poin bertingkat 1.1, 1.2, ... — sama
   di pembaca web, salin teks, dan unduhan PDF. */
function templatePlainText(
  b: Blueprint,
  doc: TemplateDocument,
  profile: TemplateProfile,
  index: number,
  total: number,
): string {
  const lines = [
    `Dokumen ${index + 1} dari ${total} · ${doc.category}`,
    fillTemplateText(doc.title, profile),
    `${b.title} · Ide Bisnis Kasirsolo`,
    "",
    "Tujuan dokumen",
    fillTemplateText(doc.purpose, profile),
    "",
    "Kapan dipakai",
    fillTemplateText(doc.useWhen, profile),
  ];
  doc.sections.forEach((section, si) => {
    lines.push("", `${si + 1}. ${section.heading}`);
    section.items.forEach((item, ii) => {
      lines.push(`${si + 1}.${ii + 1} ${fillTemplateText(item, profile)}`);
    });
  });
  return lines.join("\n");
}

interface TemplateConfirm {
  title: string;
  body: string;
  confirmLabel: string;
  danger?: boolean;
  action: () => void;
}

export function TemplateLibrary({
  b,
  go,
  account,
  token,
  templateActive: ownedTemplateActive,
  pendingTemplate,
  initialDocId,
  templateEdits,
}: {
  b: Blueprint;
  go: (v: View) => void;
  account: Account | null;
  token: string;
  templateActive: boolean;
  pendingTemplate: boolean;
  initialDocId?: string;
  templateEdits: State["templateEdits"];
}) {
  const queryClient = useQueryClient();
  /* Paket +Template gratis membuka SOP penuh (entitlement
     server sama), tanpa pesanan berbayar. */
  const { entry, freeFor } = useCatalogEntry(b.slug);
  /* Upsell Template menunjuk paket ditawarkan nyata dari
     template bersama: +SOP bila ada, selain itu paket 3
     bila ada. null = tidak ada paket template yang bisa
     dibeli/diklaim (termasuk paket 3 tanpa bundleApp) —
     tidak pernah checkout paket tak tersedia. */
  const upsellPkg = templateUpsellPackage(entry);
  const templatePkg = upsellPkg?.key ?? null;
  const templateUnavailable = templatePkg === null;
  const templatePackageLabel = templatePkg
    ? packageName(templatePkg, entry)
    : "Blueprint + SOP";
  const freeTemplate = upsellPkg?.free === true;
  const templateActive = ownedTemplateActive || freeTemplate;
  /* Gratis tapi belum tercatat sebagai pesanan terverifikasi:
     upsell-nya klaim paket gratis, bukan checkout berbayar
     dan bukan klaim "sudah terbuka untuk akunmu". */
  const templateClaimNeeded = freeTemplate && !ownedTemplateActive;
  const templateSet = templatesFor(b.slug);
  /* Rujukan dokumen dari bab materi/detail membuka dokumen itu
     langsung (#template/<slug>/<docId>), bukan selalu dokumen
     pertama; id tak dikenal jatuh ke dokumen contoh pertama. */
  const [selectedId, setSelectedId] = useState(() =>
    initialDocId &&
    templateSet.documents.some((doc) => doc.id === initialDocId)
      ? initialDocId
      : (templateSet.documents[0]?.id ?? ""),
  );
  /* Dokumen awal dari rute hanya diterapkan SEKALI per id:
     templateSet dibuat ulang tiap render, jadi efek tanpa
     penanda ini jalan terus dan membatalkan setiap klik daftar
     dokumen (termasuk bergembok) balik ke dokumen awal —
     kliknya terasa mati. */
  const appliedInitialDocRef = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!initialDocId || appliedInitialDocRef.current === initialDocId) {
      return;
    }
    if (templateSet.documents.some((doc) => doc.id === initialDocId)) {
      appliedInitialDocRef.current = initialDocId;
      setSelectedId(initialDocId);
    }
  }, [initialDocId, templateSet]);
  /* Klik kartu dokumen (termasuk yang bergembok) di tab Template
     detail harus langsung memperlihatkan dokumen itu di
     perpustakaan — pembaca terkunci + CTA belinya — bukan mendarat
     di kepala halaman lalu terasa diam. Sama untuk klik daftar
     dokumen di HP: pembaca ada di bawah daftar, jadi digulir ke
     layar bila belum terlihat. */
  const readerScrollRef = useRef<HTMLElement | null>(null);
  const scrollReaderIntoView = (force = false) => {
    const el = readerScrollRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (force || rect.top < 72 || rect.top > window.innerHeight * 0.55) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };
  useEffect(() => {
    if (!initialDocId) return;
    const t = window.setTimeout(() => scrollReaderIntoView(true), 80);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialDocId]);
  const [copyStatus, setCopyStatus] = useState("");
  const profileKey = `idebisnis-template-profile-${b.slug}`;
  const [profile, setProfile] = useState<TemplateProfile>(() => {
    const empty: TemplateProfile = {
      businessName: "",
      whatsapp: "",
      address: "",
      hours: "",
    };
    try {
      const raw = window.localStorage.getItem(profileKey);
      if (!raw) return empty;
      const parsed = JSON.parse(raw) as Partial<TemplateProfile>;
      return {
        businessName: typeof parsed.businessName === "string" ? parsed.businessName : "",
        whatsapp: typeof parsed.whatsapp === "string" ? parsed.whatsapp : "",
        address: typeof parsed.address === "string" ? parsed.address : "",
        hours: typeof parsed.hours === "string" ? parsed.hours : "",
      };
    } catch {
      return empty;
    }
  });
  useEffect(() => {
    try {
      window.localStorage.setItem(profileKey, JSON.stringify(profile));
    } catch {
      /* personalisasi template bersifat best-effort di perangkat ini */
    }
  }, [profile, profileKey]);

  /* Salinan edit pengguna: akun (server, pemilik paket +Template)
     + salinan lama perangkat yang tetap ditampilkan. State lokal
     perangkat supaya mengembalikan salinan lama ke asli langsung
     tampil tanpa reload. */
  const [localEdits, setLocalEdits] = useState<LocalTemplateEdits>(() =>
    readLocalTemplateEdits(b.slug),
  );
  const edits = useMemo(
    () => mergedTemplateEdits(b.slug, templateEdits, localEdits),
    [b.slug, templateEdits, localEdits],
  );
  const removeLocalEdit = (docId: string) => {
    setLocalEdits((cur) => {
      if (!cur[docId]) return cur;
      const next = { ...cur };
      delete next[docId];
      writeLocalTemplateEdits(b.slug, next);
      return next;
    });
  };

  const selectedIndex = Math.max(
    0,
    templateSet.documents.findIndex((doc) => doc.id === selectedId),
  );
  const master =
    templateSet.documents[selectedIndex] ??
    (templateSet.documents[0] as TemplateDocument);
  const selectedEdit = edits[master.id];
  const selected = effectiveTemplateDoc(master, selectedEdit);
  /* Isi penuh SOP datang dari Edge get_paid_content (wajib login,
     termasuk paket template gratis); dokumen tanpa sections =
     isi belum terbaca, tampilkan keadaan jujur bukan dokumen
     kosong berlabel terbuka. */
  const selectedUnlocked =
    selectedIndex === 0 ||
    (templateActive && selected.sections.length > 0);

  /* Editor terstruktur: draft salinan dokumen terpilih. Nomor
     bagian/poin tidak ikut di draft — diturunkan dari urutan. */
  const [draft, setDraft] = useState<TemplateEditContent | null>(null);
  const [draftDocId, setDraftDocId] = useState("");
  const [draftBase, setDraftBase] = useState("");
  const [editError, setEditError] = useState("");
  const [invalidFields, setInvalidFields] = useState<ReadonlySet<string>>(
    new Set(),
  );
  const [confirm, setConfirm] = useState<TemplateConfirm | null>(null);
  const [focusKey, setFocusKey] = useState("");
  const readerRef = useRef<HTMLElement | null>(null);
  const editing = draft !== null;
  const draftDirty = editing && JSON.stringify(draft) !== draftBase;

  useEffect(() => {
    if (!focusKey) return;
    const el = document.querySelector<HTMLElement>(
      `[data-edit-focus="${focusKey}"]`,
    );
    if (el) {
      el.focus();
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
        const end = el.value.length;
        try {
          el.setSelectionRange(end, end);
        } catch {
          /* sebagian input tidak mendukung selection range */
        }
      }
    }
    setFocusKey("");
  }, [focusKey, draft]);

  useEffect(() => {
    if (!confirm) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") setConfirm(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirm]);

  const openEditor = () => {
    /* Editor hanya untuk pemilik paket +Template terverifikasi;
       tombolnya memang terkunci untuk pengguna lain, ini penjaga
       kedua supaya draft tidak pernah terbuka tanpa hak. */
    if (!templateActive) return;
    const initial: TemplateEditContent = {
      title: selected.title,
      purpose: selected.purpose,
      useWhen: selected.useWhen,
      sections: selected.sections.map((section) => ({
        heading: section.heading,
        items: [...section.items],
      })),
    };
    setDraft(initial);
    setDraftDocId(master.id);
    setDraftBase(JSON.stringify(initial));
    setEditError("");
    setInvalidFields(new Set());
    setCopyStatus("");
    window.requestAnimationFrame(() => {
      readerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const closeEditor = () => {
    setDraft(null);
    setDraftDocId("");
    setEditError("");
    setInvalidFields(new Set());
  };

  /* Dokumen terpilih berganti dari luar editor (hash/back browser)
     saat draft terbuka: draft milik dokumen lama ditutup supaya
     tidak pernah tersimpan menimpa dokumen lain. */
  useEffect(() => {
    if (draft && draftDocId !== master.id) closeEditor();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft, draftDocId, master.id]);

  /* Hak paket hilang di tengah edit (mis. status pesanan berubah):
     editor ditutup, server pun akan menolak simpannya. */
  useEffect(() => {
    if (draft && !templateActive) closeEditor();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft, templateActive]);

  /* Pindah dokumen / kembali ke detail saat draft berubah belum
     disimpan: tanya dulu lewat dialog custom, jangan hilang diam-diam. */
  const leaveEditor = (action: () => void) => {
    if (!draftDirty) {
      closeEditor();
      action();
      return;
    }
    setConfirm({
      title: "Buang perubahan?",
      body: "Perubahan yang belum disimpan akan hilang. Dokumen tetap seperti sebelum kamu edit.",
      confirmLabel: "Ya, buang perubahan",
      danger: true,
      action: () => {
        closeEditor();
        action();
      },
    });
  };

  const updateDraft = (
    fn: (cur: TemplateEditContent) => TemplateEditContent,
  ) => {
    setDraft((cur) => (cur ? fn(cur) : cur));
  };
  const patchSection = (
    si: number,
    fn: (section: TemplateEditContent["sections"][number]) =>
      TemplateEditContent["sections"][number],
  ) =>
    updateDraft((cur) => ({
      ...cur,
      sections: cur.sections.map((section, i) =>
        i === si ? fn(section) : section,
      ),
    }));
  const moveInList = <T,>(list: T[], index: number, dir: -1 | 1): T[] => {
    const target = index + dir;
    if (target < 0 || target >= list.length) return list;
    const next = [...list];
    const [moved] = next.splice(index, 1);
    if (moved === undefined) return list;
    next.splice(target, 0, moved);
    return next;
  };

  const saveEdit = useMutation({
    mutationFn: async (vars: {
      documentId: string;
      content: TemplateEditContent;
    }) =>
      api.saveTemplateEdit({
        sessionToken: token,
        blueprintSlug: b.slug,
        documentId: vars.documentId,
        content: vars.content,
      }),
    onSuccess: async (_data, vars) => {
      /* Salinan akun jadi satu-satunya sumber; salinan perangkat
         dokumen ini dibuang supaya tidak dobel. */
      removeLocalEdit(vars.documentId);
      await queryClient.invalidateQueries({ queryKey: ["state"] });
      closeEditor();
      setCopyStatus("Versi kamu tersimpan di akunmu ✓");
    },
    onError: (error) => {
      setEditError(
        error instanceof Error
          ? error.message
          : "Gagal menyimpan. Coba lagi ya.",
      );
    },
  });

  const resetEdit = useMutation({
    mutationFn: async (documentId: string) =>
      api.resetTemplateEdit({
        sessionToken: token,
        blueprintSlug: b.slug,
        documentId,
      }),
    onSuccess: async (_data, documentId) => {
      removeLocalEdit(documentId);
      await queryClient.invalidateQueries({ queryKey: ["state"] });
      closeEditor();
      setCopyStatus("Dokumen kembali ke versi asli ✓");
    },
    onError: (error) => {
      setEditError(
        error instanceof Error
          ? error.message
          : "Gagal mengembalikan ke dokumen asli. Coba lagi ya.",
      );
    },
  });

  const handleSave = () => {
    if (!draft) return;
    const cleaned: TemplateEditContent = {
      title: draft.title.trim(),
      purpose: draft.purpose.trim(),
      useWhen: draft.useWhen.trim(),
      sections: draft.sections.map((section) => ({
        heading: section.heading.trim(),
        items: section.items.map((item) => item.trim()),
      })),
    };
    const invalid = new Set<string>();
    let message = "";
    const flag = (key: string, msg: string) => {
      invalid.add(key);
      if (!message) message = msg;
    };
    if (!cleaned.title) flag("title", "Judul dokumen masih kosong — isi dulu ya.");
    if (!cleaned.purpose)
      flag("purpose", "Blok Tujuan dokumen masih kosong — isi dulu ya.");
    if (!cleaned.useWhen)
      flag("useWhen", "Blok Kapan dipakai masih kosong — isi dulu ya.");
    if (cleaned.sections.length === 0) {
      message =
        message ||
        "Dokumennya belum punya bagian — tambah bagian dulu pakai tombol + Tambah bagian.";
    }
    cleaned.sections.forEach((section, si) => {
      if (!section.heading)
        flag(
          `heading-${si}`,
          `Judul bagian ${si + 1} masih kosong — isi, atau hapus bagiannya.`,
        );
      if (section.items.length === 0) {
        message =
          message ||
          `Bagian ${si + 1} belum punya poin — tambah poin, atau hapus bagiannya.`;
      }
      section.items.forEach((item, ii) => {
        if (!item)
          flag(
            `item-${si}-${ii}`,
            `Poin ${si + 1}.${ii + 1} masih kosong — isi, atau hapus poinnya pakai tombol Hapus.`,
          );
      });
    });
    setInvalidFields(invalid);
    if (message) {
      setEditError(message);
      const first = [...invalid][0];
      if (first) setFocusKey(first);
      return;
    }
    setEditError("");
    /* Simpan hanya jalur akun pemilik paket +Template terverifikasi
       (server menegakkan hak yang sama); tidak ada lagi simpan
       lokal untuk dokumen contoh tanpa paket. */
    if (!templateActive || !account || !token) {
      setEditError(
        `Edit dokumen termasuk paket ${templatePackageLabel} — versi sendiri hanya bisa disimpan sesudah paket itu terverifikasi di akunmu.`,
      );
      return;
    }
    saveEdit.mutate({ documentId: master.id, content: cleaned });
  };

  const handleCancel = () => {
    if (!draftDirty) {
      closeEditor();
      return;
    }
    setConfirm({
      title: "Buang perubahan?",
      body: "Perubahan yang belum disimpan akan hilang. Dokumen tetap seperti sebelum kamu edit.",
      confirmLabel: "Ya, buang perubahan",
      danger: true,
      action: closeEditor,
    });
  };

  const askReset = () => {
    setConfirm({
      title: "Kembalikan ke dokumen asli?",
      body: `Salinan versi kamu untuk “${cleanPlaceholderText(selected.title)}” dihapus dan isinya kembali persis seperti dokumen asli. Tindakan ini tidak bisa dibatalkan.`,
      confirmLabel: "Ya, kembalikan ke asli",
      danger: true,
      action: () => {
        if (selectedEdit?.source === "account" && account && token) {
          resetEdit.mutate(master.id);
        } else {
          removeLocalEdit(master.id);
          closeEditor();
          setCopyStatus("Dokumen kembali ke versi asli ✓");
        }
      },
    });
  };

  const copySelected = async () => {
    try {
      await navigator.clipboard.writeText(
        templatePlainText(
          b,
          selected,
          profile,
          selectedIndex,
          templateSet.documents.length,
        ),
      );
      setCopyStatus(`“${cleanPlaceholderText(selected.title)}” tersalin ✓`);
    } catch {
      setCopyStatus(
        "Gagal menyalin dari browser ini — pakai tombol Unduh PDF saja ya.",
      );
    }
  };
  const downloadSelected = () => {
    const blob = buildTemplatePdf({
      kicker: `Dokumen ${selectedIndex + 1} dari ${templateSet.documents.length} · ${selected.category}`,
      title: fillTemplateText(selected.title, profile),
      subtitle: `${b.title} · Ide Bisnis Kasirsolo`,
      purpose: fillTemplateText(selected.purpose, profile),
      useWhen: fillTemplateText(selected.useWhen, profile),
      sections: selected.sections.map((section) => ({
        heading: section.heading,
        items: section.items.map((item) => fillTemplateText(item, profile)),
      })),
      footer: `Ide Bisnis Kasirsolo · ${b.title}`,
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${b.slug}-${selected.id}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setCopyStatus(`“${cleanPlaceholderText(selected.title)}” diunduh sebagai PDF ✓`);
  };

  const profileFields: {
    key: keyof TemplateProfile;
    label: string;
    placeholder: string;
    autoComplete: string;
  }[] = [
    {
      key: "businessName",
      label: "Nama usaha",
      placeholder: `Mis. ${b.title} Berkah`,
      autoComplete: "organization",
    },
    {
      key: "whatsapp",
      label: "No. WhatsApp usaha",
      placeholder: "Mis. 08xxxxxxxxxx",
      autoComplete: "tel",
    },
    {
      key: "address",
      label: "Alamat / area layanan",
      placeholder: "Mis. Jl. Melati No. 1, Solo / antar se-Kecamatan Laweyan",
      autoComplete: "street-address",
    },
    {
      key: "hours",
      label: "Jam operasional",
      placeholder: "Mis. 08.00–20.00 WIB",
      autoComplete: "off",
    },
  ];

  const invalidClass = (key: string) =>
    invalidFields.has(key) ? " ws-input-invalid" : "";

  return (
    <div className="section template-page">
      <button
        type="button"
        className="back-link"
        onClick={() =>
          leaveEditor(() => go({ name: "detail", slug: b.slug }))
        }
      >
        ← Detail {b.title}
      </button>
      <div style={{ marginTop: 10 }}>
        <span className="eyebrow">
          Template SOP · {b.title} · {templateSet.documents.length} dokumen
        </span>
      </div>
      <h2 className="sec" style={{ fontSize: "clamp(26px,3.6vw,38px)" }}>
        {templateSet.headline}
      </h2>
      <p className="lead">{templateSet.intro}</p>
      <div className="template-hero">
        <img src={b.img} alt={b.imgAlt} loading="lazy" draggable={false} />
        <div className="grow">
          <b>
            {templateClaimNeeded
              ? "Set lengkap gratis — ambil paketnya dulu"
              : templateActive
                ? "Set lengkap terbuka untuk akunmu ✓"
              : pendingTemplate
                ? "Pesanan paket Template SOP-mu menunggu verifikasi"
                : "Dokumen pertama terbuka sebagai contoh"}
          </b>
          <span>
            {templateClaimNeeded
              ? `Paket +Template blueprint ini gratis. ${account ? "Ambil" : "Masuk Akun Kasol lalu ambil"} paket gratisnya supaya klaimnya tercatat; isi semua ${templateSet.documents.length} dokumen terbuka sesudah pesanan gratis itu terverifikasi, tanpa pembayaran. Dokumen pertama sudah bisa kamu baca sebagai contoh.`
              : templateActive
                ? `Semua ${templateSet.documents.length} dokumen ${b.title} bisa dibaca, disesuaikan isinya, disalin, dan diunduh sebagai PDF per dokumen dari halaman ini — fitur edit dokumennya termasuk paket +Template-mu. Salinan hasil editmu tersimpan di akunmu, dokumen aslinya tidak berubah.`
              : pendingTemplate
                ? "Sesudah admin memverifikasi pembayaranmu, seluruh dokumen di halaman ini terbuka untuk akunmu, termasuk fitur edit dokumennya. Dokumen contoh pertama sudah bisa kamu baca, personalisasi, salin, dan unduh."
                : templateUnavailable
                  ? "Paket Template SOP blueprint ini sedang tidak ditawarkan, jadi set lengkapnya belum bisa dibeli atau diambil. Dokumen pertama tetap bisa kamu baca sebagai contoh."
                  : `Set lengkap ${templateSet.documents.length} dokumen termasuk paket ${templatePackageLabel} dan terbuka sesudah pesanan terverifikasi admin — termasuk fitur edit dokumennya untuk menyimpan versi sendiri. Dokumen contoh pertama bisa kamu baca, personalisasi, salin, dan unduh.`}
          </span>
        </div>
        {(!templateActive || templateClaimNeeded) && (
          <button
            type="button"
            className="btn btn-lime"
            onClick={() =>
              leaveEditor(() => {
                if (pendingTemplate && !templateClaimNeeded) go({ name: "mine" });
                else if (templatePkg && freeTemplate)
                  window.location.assign(
                    `/blueprint/${b.slug}/?paket=${templatePkg}`,
                  );
                else if (templatePkg)
                  go({ name: "checkout", slug: b.slug, pkg: templatePkg });
                else go({ name: "detail", slug: b.slug });
              })
            }
          >
            {pendingTemplate
              ? "Lihat Status Pengajuan"
              : templateUnavailable
                ? "Lihat Detail Blueprint"
                : freeTemplate
                  ? "Ambil Paket Gratis"
                  : account
                    ? "Ambil Paket Template SOP"
                    : "Masuk & Ambil Paket Template SOP"}
          </button>
        )}
      </div>

      <div className="panel template-profile">
        <h3>Personalisasi dokumen</h3>
        <p className="sub">
          Isi sekali, nama usaha, WA, alamat, dan jam operasionalmu langsung
          menggantikan placeholder di semua dokumen {b.title} — termasuk
          salinan hasil editmu, saat disalin atau diunduh sebagai PDF. Isian
          ini tersimpan di perangkat ini.
        </p>
        <div className="template-profile-grid">
          {profileFields.map((field) => (
            <div key={field.key}>
              <label
                className="field-label"
                htmlFor={`template-profile-${b.slug}-${field.key}`}
              >
                {field.label}
              </label>
              <input
                id={`template-profile-${b.slug}-${field.key}`}
                className="input"
                value={profile[field.key]}
                placeholder={field.placeholder}
                autoComplete={field.autoComplete}
                onChange={(e) =>
                  setProfile((cur) => ({ ...cur, [field.key]: e.target.value }))
                }
              />
            </div>
          ))}
        </div>
      </div>

      <div className="template-layout">
        <div
          className="template-list"
          role="listbox"
          aria-label={`Daftar template SOP ${b.title}`}
        >
          {templateSet.documents.map((docMaster, i) => {
            const edit = edits[docMaster.id];
            const doc = effectiveTemplateDoc(docMaster, edit);
            const status = templateCardStatus(templateActive, i, pendingTemplate);
            return (
              <button
                key={doc.id}
                type="button"
                role="option"
                aria-selected={doc.id === master.id}
                aria-label={`${cleanPlaceholderText(doc.title)} — ${status.label}${edit ? " (versi kamu, sudah disesuaikan)" : ""}`}
                className={`template-list-item${doc.id === master.id ? " on" : ""}`}
                onClick={() =>
                  leaveEditor(() => {
                    setSelectedId(doc.id);
                    setCopyStatus("");
                    /* Dokumen terkunci pun langsung terlihat:
                       pembaca digulir ke layar sesudah terpilih. */
                    window.setTimeout(() => scrollReaderIntoView(), 60);
                  })
                }
              >
                <span className="template-list-no" aria-hidden="true">
                  {i + 1}
                </span>
                <span className="grow">
                  <span className="template-list-catrow">
                    <span className="template-preview-cat">{doc.category}</span>
                    {edit && <TemplateEditedMark />}
                  </span>
                  <b>{cleanPlaceholderText(doc.title)}</b>
                </span>
                <ChapterStatusBadge status={status} />
              </button>
            );
          })}
        </div>

        <article
          className="template-reader"
          aria-live="polite"
          ref={(el) => {
            readerRef.current = el;
            readerScrollRef.current = el;
          }}
        >
          <span className="eyebrow">
            Dokumen {selectedIndex + 1} dari {templateSet.documents.length} ·{" "}
            {selected.category}
          </span>
          {editing && draft ? (
            <div className="template-editor">
              <h3>Sesuaikan dokumen</h3>
              <p className="template-editor-sub">
                Yang kamu ubah adalah salinan milikmu — dokumen asli tidak
                berubah, dan kapan pun bisa dikembalikan ke asli. Tambah poin
                yang belum ada, hapus yang tidak perlu, geser urutannya;
                penomoran bagian dan poin menyesuaikan otomatis.
              </p>
              <p className="template-editor-hint">
                Tulis <code>{"{{nama_usaha}}"}</code>, <code>{"{{wa}}"}</code>,{" "}
                <code>{"{{alamat}}"}</code>, atau{" "}
                <code>{"{{jam_operasional}}"}</code> di mana pun di dalam teks,
                nanti otomatis diganti isian Personalisasi dokumen di atas.
              </p>

              <label
                className="field-label"
                htmlFor={`template-edit-title-${b.slug}`}
              >
                Judul dokumen
              </label>
              <input
                id={`template-edit-title-${b.slug}`}
                className={`input${invalidClass("title")}`}
                data-edit-focus="title"
                aria-invalid={invalidFields.has("title") || undefined}
                value={draft.title}
                onChange={(e) =>
                  updateDraft((cur) => ({ ...cur, title: e.target.value }))
                }
                {...FIELDS.saveTemplateEdit.content.title}
              />
              <label
                className="field-label"
                htmlFor={`template-edit-purpose-${b.slug}`}
              >
                Tujuan dokumen
              </label>
              <textarea
                id={`template-edit-purpose-${b.slug}`}
                className={`input template-edit-textarea${invalidClass("purpose")}`}
                data-edit-focus="purpose"
                aria-invalid={invalidFields.has("purpose") || undefined}
                rows={3}
                maxLength={FIELDS.saveTemplateEdit.content.purpose.maxLength}
                value={draft.purpose}
                onChange={(e) =>
                  updateDraft((cur) => ({ ...cur, purpose: e.target.value }))
                }
              />
              <label
                className="field-label"
                htmlFor={`template-edit-usewhen-${b.slug}`}
              >
                Kapan dipakai
              </label>
              <textarea
                id={`template-edit-usewhen-${b.slug}`}
                className={`input template-edit-textarea${invalidClass("useWhen")}`}
                data-edit-focus="useWhen"
                aria-invalid={invalidFields.has("useWhen") || undefined}
                rows={2}
                maxLength={FIELDS.saveTemplateEdit.content.useWhen.maxLength}
                value={draft.useWhen}
                onChange={(e) =>
                  updateDraft((cur) => ({ ...cur, useWhen: e.target.value }))
                }
              />

              {draft.sections.map((section, si) => (
                <section
                  key={si}
                  className="template-edit-section"
                  aria-label={`Bagian ${si + 1}`}
                >
                  <div className="template-edit-section-head">
                    <span className="template-section-no" aria-hidden="true">
                      {si + 1}
                    </span>
                    <input
                      className={`input template-edit-heading${invalidClass(`heading-${si}`)}`}
                      data-edit-focus={`heading-${si}`}
                      aria-label={`Judul bagian ${si + 1}`}
                      aria-invalid={
                        invalidFields.has(`heading-${si}`) || undefined
                      }
                      placeholder="Judul bagian"
                      value={section.heading}
                      onChange={(e) =>
                        patchSection(si, (cur) => ({
                          ...cur,
                          heading: e.target.value,
                        }))
                      }
                      {...FIELDS.saveTemplateEdit.content.sections.heading}
                    />
                    <div className="template-edit-tools">
                      <button
                        type="button"
                        className="template-edit-tool"
                        aria-label={`Geser bagian ${si + 1} ke atas`}
                        disabled={si === 0}
                        onClick={() =>
                          updateDraft((cur) => ({
                            ...cur,
                            sections: moveInList(cur.sections, si, -1),
                          }))
                        }
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        className="template-edit-tool"
                        aria-label={`Geser bagian ${si + 1} ke bawah`}
                        disabled={si === draft.sections.length - 1}
                        onClick={() =>
                          updateDraft((cur) => ({
                            ...cur,
                            sections: moveInList(cur.sections, si, 1),
                          }))
                        }
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        className="template-edit-tool danger"
                        aria-label={`Hapus bagian ${si + 1}`}
                        onClick={() =>
                          updateDraft((cur) => ({
                            ...cur,
                            sections: cur.sections.filter(
                              (_, i) => i !== si,
                            ),
                          }))
                        }
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                  <ol className="template-edit-items">
                    {section.items.map((item, ii) => (
                      <li key={ii} className="template-edit-item">
                        <span className="template-item-no" aria-hidden="true">
                          {si + 1}.{ii + 1}
                        </span>
                        <textarea
                          className={`input template-edit-textarea${invalidClass(`item-${si}-${ii}`)}`}
                          data-edit-focus={`item-${si}-${ii}`}
                          aria-label={`Poin ${si + 1}.${ii + 1}`}
                          aria-invalid={
                            invalidFields.has(`item-${si}-${ii}`) || undefined
                          }
                          placeholder="Tulis poinnya di sini"
                          rows={2}
                          maxLength={
                            FIELDS.saveTemplateEdit.content.sections.items
                              .maxLength
                          }
                          value={item}
                          onChange={(e) =>
                            patchSection(si, (cur) => ({
                              ...cur,
                              items: cur.items.map((text, i) =>
                                i === ii ? e.target.value : text,
                              ),
                            }))
                          }
                        />
                        <div className="template-edit-tools">
                          <button
                            type="button"
                            className="template-edit-tool"
                            aria-label={`Geser poin ${si + 1}.${ii + 1} ke atas`}
                            disabled={ii === 0}
                            onClick={() =>
                              patchSection(si, (cur) => ({
                                ...cur,
                                items: moveInList(cur.items, ii, -1),
                              }))
                            }
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            className="template-edit-tool"
                            aria-label={`Geser poin ${si + 1}.${ii + 1} ke bawah`}
                            disabled={ii === section.items.length - 1}
                            onClick={() =>
                              patchSection(si, (cur) => ({
                                ...cur,
                                items: moveInList(cur.items, ii, 1),
                              }))
                            }
                          >
                            ↓
                          </button>
                          <button
                            type="button"
                            className="template-edit-tool danger"
                            aria-label={`Hapus poin ${si + 1}.${ii + 1}`}
                            onClick={() =>
                              patchSection(si, (cur) => ({
                                ...cur,
                                items: cur.items.filter((_, i) => i !== ii),
                              }))
                            }
                          >
                            Hapus
                          </button>
                        </div>
                      </li>
                    ))}
                  </ol>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm template-add-btn"
                    disabled={section.items.length >= 60}
                    onClick={() => {
                      patchSection(si, (cur) => ({
                        ...cur,
                        items: [...cur.items, ""],
                      }));
                      setFocusKey(`item-${si}-${section.items.length}`);
                    }}
                  >
                    + Tambah poin
                  </button>
                </section>
              ))}

              <button
                type="button"
                className="btn btn-ghost template-add-section"
                disabled={draft.sections.length >= 30}
                onClick={() => {
                  updateDraft((cur) => ({
                    ...cur,
                    sections: [
                      ...cur.sections,
                      { heading: "", items: [""] },
                    ],
                  }));
                  setFocusKey(`heading-${draft.sections.length}`);
                }}
              >
                + Tambah bagian
              </button>

              {editError && (
                <p className="ws-status err" role="alert">
                  {editError}
                </p>
              )}
              <div className="template-actions template-editor-actions">
                <button
                  type="button"
                  className="btn btn-lime"
                  onClick={handleSave}
                  disabled={saveEdit.isPending}
                >
                  {saveEdit.isPending ? "Menyimpan…" : "Simpan"}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={handleCancel}
                  disabled={saveEdit.isPending}
                >
                  Batal
                </button>
                {selectedEdit && (
                  <button
                    type="button"
                    className="btn btn-ghost template-reset-btn"
                    onClick={askReset}
                    disabled={resetEdit.isPending}
                  >
                    {resetEdit.isPending
                      ? "Mengembalikan…"
                      : "Kembalikan ke dokumen asli"}
                  </button>
                )}
              </div>
              <p className="template-editor-storage">
                Salinan hasil edit tersimpan mengikuti akunmu — fitur edit
                ini termasuk paket +Template-mu.
              </p>
            </div>
          ) : (
            <>
              <h3>{templateActive ? fillTemplateText(selected.title, profile) : cleanPlaceholderText(selected.title)}</h3>
              {selectedEdit && selectedUnlocked && (
                <p className="template-edited-banner" role="status">
                  <span className="template-edited-chip">Versi kamu</span>
                  <span>
                    Disesuaikan {formatTemplateEditDate(selectedEdit.updatedAt)}{" "}
                    ·{" "}
                    {selectedEdit.source === "account"
                      ? "tersimpan di akunmu"
                      : "tersimpan di perangkat ini"}
                    . Dokumen asli tidak berubah.
                    {!templateActive &&
                      " Versi ini tetap bisa kamu baca, salin, dan unduh; edit lanjutannya terkunci sampai paket +Template blueprint ini terverifikasi di akunmu."}
                  </span>
                </p>
              )}
              <div className="template-reader-meta">
                <div>
                  <span className="template-reader-meta-label">Tujuan dokumen</span>
                  <p>{fillTemplateText(selected.purpose, profile)}</p>
                </div>
                <div>
                  <span className="template-reader-meta-label">Kapan dipakai</span>
                  <p>{fillTemplateText(selected.useWhen, profile)}</p>
                </div>
              </div>
              {selectedUnlocked ? (
                <>
                  {!templateActive && selectedIndex === 0 && (
                    <p className="alert" role="status">
                      Ini contoh dokumen pertama {b.title}. Set lengkapnya berisi{" "}
                      {templateSet.documents.length} dokumen khusus usaha ini.
                      Contoh ini bisa kamu baca, personalisasi, salin, dan
                      unduh; edit isinya termasuk paket +Template.
                    </p>
                  )}
                  {selected.sections.map((section, si) => (
                    <section key={si} className="template-section">
                      <h4>
                        <span className="template-section-no" aria-hidden="true">
                          {si + 1}
                        </span>
                        {section.heading}
                      </h4>
                      <ol>
                        {section.items.map((item, ii) => (
                          <li key={ii}>
                            <span className="template-item-no" aria-hidden="true">
                              {si + 1}.{ii + 1}
                            </span>
                            <span className="template-item-text">
                              {fillTemplateText(item, profile)}
                            </span>
                          </li>
                        ))}
                      </ol>
                    </section>
                  ))}
                  <div className="template-actions">
                    <button
                      type="button"
                      className="btn btn-lime"
                      onClick={copySelected}
                    >
                      Salin Dokumen
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={downloadSelected}
                    >
                      Unduh PDF
                    </button>
                    {templateActive ? (
                      <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={openEditor}
                      >
                        ✎ Sesuaikan dokumen
                      </button>
                    ) : (
                      /* Gerbang editor ikut paket +Template: tombolnya
                         tetap kelihatan di preview dokumen tapi
                         terkunci, dengan keterangan di bawahnya.
                         Kartu template tidak diberi label editor. */
                      <button
                        type="button"
                        className="btn btn-ghost"
                        disabled
                        aria-describedby="template-edit-locked-note"
                      >
                        🔒 Sesuaikan dokumen
                      </button>
                    )}
                    {selectedEdit &&
                      (templateActive || selectedEdit.source === "device") && (
                        <button
                          type="button"
                          className="btn btn-ghost template-reset-btn"
                          onClick={askReset}
                          disabled={resetEdit.isPending}
                        >
                          {resetEdit.isPending
                            ? "Mengembalikan…"
                            : "Kembalikan ke dokumen asli"}
                        </button>
                      )}
                  </div>
                  {!templateActive && (
                    <p
                      className="template-edit-locked-note"
                      id="template-edit-locked-note"
                      role="status"
                    >
                      {pendingTemplate
                        ? "Fitur edit dokumen termasuk paket +Template-mu — terbuka begitu pembayaranmu terverifikasi admin. Tambah/hapus poin, simpan versi sendiri di akunmu, unduh PDF versi editmu."
                        : `Fitur edit dokumen termasuk paket ${templatePackageLabel}: tambah/hapus poin, simpan versi sendiri di akunmu, unduh PDF versi editmu. Dokumen contoh ini tetap bisa dibaca, dipersonalisasi, disalin, dan diunduh.`}
                    </p>
                  )}
                  {copyStatus && (
                    <p className="ws-status ok" role="status" style={{ marginTop: 12 }}>
                      {copyStatus}
                    </p>
                  )}
                  {editError && (
                    <p className="ws-status err" role="alert" style={{ marginTop: 12 }}>
                      {editError}
                    </p>
                  )}
                </>
              ) : (
                <div className="template-locked">
                  <b>
                    {ownedTemplateActive
                      ? "Materi dokumen ini belum tersedia"
                      : freeTemplate
                        ? "Dokumen gratis ini belum terbaca"
                        : templateUnavailable
                          ? "Paket Template SOP sedang tidak ditawarkan"
                          : "Dokumen ini termasuk paket Template SOP"}
                  </b>
                  <p>
                    {ownedTemplateActive
                      ? "Paket Template SOP-mu sudah terverifikasi, jadi kamu tidak perlu checkout lagi. Isi dokumen ini belum tersedia dari server — coba muat lagi sebentar ya, atau hubungi admin KasirSolo bila tetap kosong."
                      : freeTemplate
                        ? account
                          ? "Isi dokumen gratis ini belum terbaca dari server. Ambil paket gratisnya di detail blueprint supaya klaimnya tercatat — akses mengikuti pesanan gratis yang terverifikasi, tanpa pembayaran."
                          : "Set dokumen ini gratis. Masuk Akun Kasol lalu ambil paket gratisnya supaya klaimnya tercatat — tanpa pembayaran."
                        : pendingTemplate
                          ? "Pesananmu sudah tercatat dan menunggu verifikasi admin. Dokumen ini — termasuk fitur editnya untuk menyimpan versi sendiri — terbuka begitu statusnya terverifikasi."
                          : templateUnavailable
                            ? "Set lengkap dokumen ini belum bisa dibeli atau diambil karena paket Template SOP blueprint ini sedang tidak ditawarkan. Dokumen pertama tetap bisa kamu baca sebagai contoh."
                            : `Ambil paket ${templatePackageLabel} untuk membuka seluruh ${templateSet.documents.length} dokumen ${b.title} beserta fitur edit dokumennya, bukan template umum untuk semua bisnis.`}
                  </p>
                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                    <button
                      type="button"
                      className="btn btn-lime"
                      onClick={() => {
                        if (ownedTemplateActive) window.location.reload();
                        else if (pendingTemplate) go({ name: "mine" });
                        else if (templatePkg && freeTemplate)
                          window.location.assign(
                            `/blueprint/${b.slug}/?paket=${templatePkg}`,
                          );
                        else if (templatePkg)
                          go({
                            name: "checkout",
                            slug: b.slug,
                            pkg: templatePkg,
                          });
                        else go({ name: "detail", slug: b.slug });
                      }}
                    >
                      {ownedTemplateActive
                        ? "Muat Lagi"
                        : freeTemplate
                          ? "Ambil Paket Gratis"
                          : pendingTemplate
                            ? "Lihat Status Pengajuan"
                            : templateUnavailable
                              ? "Lihat Detail Blueprint"
                              : "Ambil Paket Template SOP"}
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() =>
                        setSelectedId(templateSet.documents[0]?.id ?? master.id)
                      }
                    >
                      Baca Contoh Terbuka
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </article>
      </div>

      {confirm && (
        <div
          className="ws-modal-backdrop pb-safe"
          onClick={() => setConfirm(null)}
        >
          <div
            className="ws-modal template-confirm-modal"
            role="alertdialog"
            aria-modal="true"
            aria-label={confirm.title}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ marginTop: 22 }}>{confirm.title}</h3>
            <p className="ws-modal-status">{confirm.body}</p>
            <div className="template-confirm-actions">
              <button
                type="button"
                className="btn btn-ghost"
                autoFocus
                onClick={() => setConfirm(null)}
              >
                Tidak jadi
              </button>
              <button
                type="button"
                className={`btn ${confirm.danger ? "btn-logout" : "btn-lime"}`}
                onClick={() => {
                  const action = confirm.action;
                  setConfirm(null);
                  action();
                }}
              >
                {confirm.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


