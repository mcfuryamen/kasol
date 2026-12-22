// Komponen custom KamarKos mengikuti bahasa visual desain yang disetujui:
// kartu putih radius besar, tombol hijau tua, pill status berdot, bottom sheet.
// Semua kontrol dibuat sendiri (tanpa select/checkbox/radio/date/file/dialog
// bawaan browser yang tampil apa adanya).
import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Camera, Check, ChevronDown, X } from "lucide-react";

// Tombol aksi utama modal (Simpan dan sejenisnya) selalu menempel sticky
// di bawah modal: SheetActions mem-portal tombolnya ke footer Sheet yang
// berada di luar area scroll, jadi tetap terlihat saat isi modal discroll.
// Komponen bersarang (mis. kelola penjaga) pun bisa menaruh tombolnya di
// footer modal yang menaunginya.
const SheetFooterContext = createContext<HTMLElement | null>(null);

export function SheetActions({ children }: { children: ReactNode }) {
  const footer = useContext(SheetFooterContext);
  if (!footer) return <>{children}</>;
  return createPortal(children, footer);
}

export function Sheet({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const [footerEl, setFooterEl] = useState<HTMLDivElement | null>(null);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" aria-label="Tutup" className="absolute inset-0 bg-[rgba(8,22,17,.48)]" onClick={onClose} />
      <div className="sheet-anim sheet-panel relative flex max-h-[92dvh] w-full max-w-[560px] flex-col !pb-0">
        <div className="grab" />
        <div className="flex items-start gap-3">
          <h3 className="min-w-0 flex-1">{title}</h3>
          <button
            type="button"
            aria-label={`Tutup ${title}`}
            onClick={onClose}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] bg-[var(--gray-bg)]"
          >
            <X size={20} />
          </button>
        </div>
        <SheetFooterContext.Provider value={footerEl}>
          <div data-sheet-scroll className="min-h-0 flex-1 overflow-y-auto pb-safe-offset-6 pt-2">{children}</div>
        </SheetFooterContext.Provider>
        <div ref={setFooterEl} className="sheet-footer px-5 pb-safe-offset-5 pt-3" />
      </div>
    </div>
  );
}

export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <label className="field !mb-0 block">
      <span className="lbl">{label}</span>
      {children}
      {hint ? <span className="hint">{hint}</span> : null}
    </label>
  );
}

export const inputCls = "kk-input";

export function PrimaryBtn({
  children,
  onClick,
  disabled,
  danger,
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`btn block ${danger ? "danger" : "primary"}`}
    >
      {children}
    </button>
  );
}

export function GhostBtn({
  children,
  onClick,
  disabled,
  ariaLabel,
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  ariaLabel?: string;
}) {
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      onClick={onClick}
      disabled={disabled}
      className="btn ghost block"
    >
      {children}
    </button>
  );
}

export function Chip({
  active,
  children,
  onClick,
}: {
  active?: boolean;
  children: ReactNode;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`chip ${active ? "on" : ""}`}
    >
      {children}
    </button>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  ariaLabel: string;
}) {
  return (
    <div role="group" aria-label={ariaLabel} className="chips">
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          aria-pressed={value === opt.value}
          onClick={() => onChange(opt.value)}
          className={`chip ${value === opt.value ? "on" : ""}`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

/** Pilihan custom: tombol membuka daftar pilihan (pengganti <select>). */
export function Picker({
  label,
  valueLabel,
  options,
  onPick,
}: {
  label: string;
  valueLabel: string;
  options: { value: string; label: string; sub?: string }[];
  onPick: (value: string) => void;
}) {
  return (
    <div>
      <span className="mb-[7px] block text-[13px] font-bold">{label}</span>
      <details className="group relative">
        <summary
          aria-label={`${label}: ${valueLabel}`}
          className="kk-input flex cursor-pointer list-none items-center justify-between [&::-webkit-details-marker]:hidden"
        >
          <span className="truncate">{valueLabel}</span>
          <ChevronDown size={20} className="shrink-0 text-[var(--faint)]" />
        </summary>
        <div className="absolute inset-x-0 top-full z-30 mt-2 max-h-64 overflow-y-auto rounded-[18px] bg-[var(--card)] p-1.5 shadow-[0_16px_34px_rgba(8,22,17,.18)]">
          {options.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={(e) => {
                onPick(opt.value);
                const details = (e.currentTarget as HTMLElement).closest("details");
                if (details) details.open = false;
              }}
              className="flex min-h-[48px] w-full items-center justify-between gap-2 rounded-xl px-3 text-left hover:bg-[var(--brand-soft)]"
            >
              <span>
                <span className="block text-sm font-semibold">{opt.label}</span>
                {opt.sub ? <span className="block text-xs text-[var(--mut)]">{opt.sub}</span> : null}
              </span>
              {opt.label === valueLabel ? <Check size={18} className="shrink-0 text-[var(--brand)]" /> : null}
            </button>
          ))}
        </div>
      </details>
    </div>
  );
}

/** Tombol foto custom (input file tersembunyi di balik kotak upload). */
export function PhotoButton({
  label,
  previewUrl,
  onFile,
  busy,
  disabled,
  accept = "image/*",
  hint = "Foto dari galeri atau tangkapan layar",
  previewContain = false,
}: {
  label: string;
  previewUrl?: string | null;
  onFile: (file: File) => void;
  busy?: boolean;
  disabled?: boolean;
  accept?: string;
  hint?: string;
  /** Pratinjau utuh tanpa potong (bukti pembayaran/screenshot). */
  previewContain?: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div>
      <button
        type="button"
        disabled={busy || disabled}
        onClick={() => ref.current?.click()}
        className="uploadbox disabled:opacity-50"
      >
        <span className="uic"><Camera size={26} /></span>
        <b>{busy ? "Mengunggah foto…" : previewUrl ? "Ganti foto" : label}</b>
        <span>{hint}</span>
      </button>
      {previewUrl ? (
        <img
          src={previewUrl}
          alt="Foto yang dipilih"
          className={previewContain
            ? "mt-2 max-h-[320px] w-full rounded-2xl bg-[var(--surface-2)] object-contain"
            : "mt-2 max-h-48 w-full rounded-2xl object-cover"}
        />
      ) : null}
      <input
        ref={ref}
        type="file"
        accept={accept}
        aria-label={label}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFile(file);
          e.target.value = "";
        }}
      />
    </div>
  );
}

export type BadgeTone = "green" | "yellow" | "red" | "blue" | "gray" | "teal" | "violet";

export function Badge({ tone, children }: { tone: BadgeTone; children: ReactNode }) {
  const tones: Record<BadgeTone, string> = {
    green: "lunas",
    yellow: "belum",
    red: "telat",
    blue: "menunggu",
    gray: "kosong",
    teal: "selesai",
    violet: "cek",
  };
  return <span className={`pill ${tones[tone]}`}>{children}</span>;
}

export function statusTone(status: string): BadgeTone {
  switch (status) {
    case "lunas": return "green";
    case "menunggu": return "blue";
    case "perluDicek": return "violet";
    case "sebagian": return "blue";
    case "telat": return "red";
    case "belum": return "yellow";
    case "akanKeluar": return "violet";
    case "baru": return "red";
    case "dikerjakan": return "yellow";
    case "selesai": return "green";
    default: return "gray";
  }
}

export function EmptyNote({ children }: { children: ReactNode }) {
  return (
    <div className="card">
      <div className="empty !py-4">
        <p>{children}</p>
      </div>
    </div>
  );
}
