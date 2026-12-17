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
  selectedPackageLabel,
  statusLabel,
  templateCardStatus,
  useCatalogEntry,
  type Account,
  type Order,
  type PackageId,
  type State,
  type View,
} from "./shared";
import {
  BLUEPRINTS,
  PACKAGES,
  SNACK_WORKSHEET,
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

export function KasolLogin({ onAuth }: { onAuth: (token: string) => void }) {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<"masuk" | "daftar">("masuk");
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [pin, setPin] = useState("");
  const [pin2, setPin2] = useState("");
  const [error, setError] = useState("");
  const auth = useMutation({
    mutationFn: async () =>
      tab === "daftar"
        ? await api.registerAccount({ name: name.trim(), whatsapp: whatsapp.trim(), pin })
        : await api.loginAccount({ whatsapp: whatsapp.trim(), pin }),
    onSuccess: (res) => {
      setError("");
      onAuth(res.token);
      queryClient.invalidateQueries({ queryKey: ["state"] });
    },
    onError: (e) => {
      const message = e instanceof Error ? e.message : "Gagal masuk. Coba lagi.";
      setError(message);
      if (message.includes("sudah punya Akun Kasol")) setTab("masuk");
    },
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (tab === "daftar" && name.trim().length < 2) return setError("Isi nama lengkapmu dulu.");
    if (whatsapp.replace(/\D/g, "").length < 9)
      return setError("Nomor WhatsApp minimal 9 digit.");
    if (tab === "daftar" && !/^\d{6}$/.test(pin))
      return setError("PIN Akun Kasol 6 digit angka.");
    if (tab === "masuk" && !/^\d{6,12}$/.test(pin))
      return setError("PIN Akun Kasol minimal 6 digit angka.");
    if (tab === "daftar" && pin !== pin2) return setError("Ulangi PIN-nya belum sama.");
    setError("");
    auth.mutate();
  };
  const digits = (v: string, max = 6) => v.replace(/\D/g, "").slice(0, max);
  return (
    <form className="panel auth-panel" onSubmit={submit} noValidate>
      <div className="auth-tabs" role="tablist" aria-label="Masuk atau daftar Akun Kasol">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "masuk"}
          className={tab === "masuk" ? "on" : undefined}
          onClick={() => {
            setTab("masuk");
            setError("");
          }}
        >
          Masuk
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "daftar"}
          className={tab === "daftar" ? "on" : undefined}
          onClick={() => {
            setTab("daftar");
            setError("");
          }}
        >
          Daftar
        </button>
      </div>
      <h2>{tab === "masuk" ? "Masuk dengan Akun Kasol" : "Daftar Akun Kasol"}</h2>
      <p className="sub">
        Masuk dengan nomor WA + PIN Akun Kasolmu. Blueprint dan progress
        belajarmu nempel ke akun ini.
      </p>
      {tab === "daftar" && (
        <>
          <label className="field-label" htmlFor="kasol-nama">
            Nama lengkap
          </label>
          <input
            id="kasol-nama"
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            {...FIELDS.registerAccount.name}
            autoComplete="name"
            autoCorrect="off"
            autoCapitalize="words"
            spellCheck={false}
            placeholder="Nama kamu"
          />
        </>
      )}
      <label className="field-label" htmlFor="kasol-wa">
        Nomor WhatsApp
      </label>
      <input
        id="kasol-wa"
        className="input"
        value={whatsapp}
        onChange={(e) => setWhatsapp(e.target.value)}
        {...FIELDS.loginAccount.whatsapp}
        inputMode="tel"
        autoComplete="tel"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        placeholder="08xxxxxxxxxx"
      />
      <PinField
        id="kasol-pin"
        label="PIN 6 digit"
        value={pin}
        onChange={(value) => setPin(digits(value, tab === "masuk" ? 12 : 6))}
        autoComplete={tab === "daftar" ? "new-password" : "current-password"}
        inputProps={
          tab === "daftar" ? FIELDS.registerAccount.pin : FIELDS.loginAccount.pin
        }
      />
      {tab === "daftar" && (
        <PinField
          id="kasol-pin2"
          label="Ulangi PIN"
          value={pin2}
          onChange={(value) => setPin2(digits(value))}
          autoComplete="new-password"
        />
      )}
      {tab === "daftar" && (
        <p className="legal-consent-text">
            Dengan mendaftar, kamu menyetujui{" "}
            <a href="/syarat/" target="_blank" rel="noopener noreferrer">Syarat &amp; Ketentuan</a>,{" "}
            <a href="/privasi/" target="_blank" rel="noopener noreferrer">Kebijakan Privasi</a>, dan{" "}
            <a href="/refund/" target="_blank" rel="noopener noreferrer">Kebijakan Refund</a>{" "}
            Ide Bisnis by KasirSolo, termasuk pemakaian nama dan nomor WhatsApp kamu untuk
            Akun Kasol serta dihubungi lewat WhatsApp terkait akun atau pesanan kamu.
        </p>
      )}
      {error && (
        <p className="alert" role="alert" style={{ marginBottom: 12 }}>
          {error}
        </p>
      )}
      <button type="submit" className="btn btn-lime" style={{ width: "100%" }} disabled={auth.isPending}>
        {auth.isPending ? "Memproses…" : tab === "masuk" ? "Masuk →" : "Daftar & Masuk →"}
      </button>
      <p style={{ color: "var(--muted)", fontSize: 13, lineHeight: 1.65, margin: "12px 0 0" }}>
        {tab === "masuk"
          ? "Belum punya akun? Pindah ke tab Daftar. Lupa PIN? Hubungi admin KasirSolo."
          : "Sudah punya Akun Kasol? Pindah ke tab Masuk."}
      </p>
    </form>
  );
}


