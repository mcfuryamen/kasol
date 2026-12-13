/* Komponen kontrol custom Kasol Control.
 *
 * Aturan tetap (berlaku sekarang dan seterusnya): semua komponen bawaan
 * browser diganti komponen custom dari file ini — select, checkbox, radio,
 * date/time picker, file upload, number, password, search, textarea,
 * dialog/confirm. Jangan pakai elemen native-nya langsung di layar mana
 * pun; tambahkan komponen baru di sini bila ada kebutuhan baru.
 */

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type TextareaHTMLAttributes,
} from "react";

export type ControlOption = { value: string; label: string };

/* ---------- ikon kecil ---------- */
const I = {
  chev: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m6 9 6 6 6-6" />
    </svg>
  ),
  check: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  ),
  calendar: (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="18" height="18" rx="3" /><path d="M16 2v4M8 2v4M3 10h18" />
    </svg>
  ),
  clock: (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" />
    </svg>
  ),
  search: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" />
    </svg>
  ),
  x: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  ),
  eye: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" />
    </svg>
  ),
  eyeOff: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9.9 4.24A9.5 9.5 0 0 1 12 4c6.5 0 10 8 10 8a13.2 13.2 0 0 1-1.67 2.68M6.61 6.61A13.5 13.5 0 0 0 2 12s3.5 8 10 8a9.7 9.7 0 0 0 5.39-1.61" />
      <path d="m2 2 20 20" /><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
    </svg>
  ),
  upload: (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 16V4m0 0 4 4m-4-4L8 8" /><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
    </svg>
  ),
};

/* ---------- popover bersama (select / tanggal / jam) ---------- */
function usePopover(open: boolean, onClose: () => void) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [up, setUp] = useState(false);

  useLayoutEffect(() => {
    if (!open) return;
    const el = wrapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    setUp(spaceBelow < 320 && rect.top > spaceBelow);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open, onClose]);

  return { wrapRef, up };
}

function popoverKeyDown(e: KeyboardEvent, close: () => void) {
  if (e.key === "Escape") {
    e.preventDefault();
    e.stopPropagation();
    close();
  }
}

/* ---------- input teks ---------- */
const NATIVE_ONLY_TYPES = new Set([
  "date", "time", "datetime-local", "month", "week", "number",
  "checkbox", "radio", "range", "color", "file",
]);

/** Pengganti <input> teks: tampilan custom, tanpa widget bawaan browser. */
export function CustomTextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  const { type, className, ...rest } = props;
  const safeType = type && !NATIVE_ONLY_TYPES.has(type) ? type : "text";
  return (
    <input
      {...rest}
      type={safeType}
      className={`custom-input${className ? ` ${className}` : ""}`}
    />
  );
}

/** Pengganti <textarea>: tanpa pegangan resize bawaan, tinggi mengikuti isi. */
export function CustomTextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const { className, value, rows, ...rest } = props;
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 320)}px`;
  }, [value]);
  return (
    <textarea
      {...rest}
      ref={ref}
      value={value}
      rows={rows ?? 3}
      className={`custom-textarea${className ? ` ${className}` : ""}`}
    />
  );
}

/** Pengganti input password: tombol lihat/sembunyi custom. */
export function CustomPasswordInput(
  props: Omit<InputHTMLAttributes<HTMLInputElement>, "type">,
) {
  const { className, ...rest } = props;
  const [show, setShow] = useState(false);
  return (
    <span className="custom-password">
      <input
        autoComplete="off"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        {...rest}
        type={show ? "text" : "password"}
        className={`custom-input${className ? ` ${className}` : ""}`}
      />
      <button
        type="button"
        className="custom-password-toggle"
        aria-label={show ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
        aria-pressed={show}
        onClick={() => setShow((v) => !v)}
      >
        {show ? I.eyeOff : I.eye}
      </button>
    </span>
  );
}

/** Kotak pencarian custom dengan tombol kosongkan. */
export function CustomSearchBox({
  ariaLabel,
  placeholder,
  value,
  onChange,
  autoFocus,
  className,
  style,
  tabIndex,
}: {
  ariaLabel: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  autoFocus?: boolean;
  className?: string;
  style?: CSSProperties;
  tabIndex?: number;
}) {
  return (
    <label className={`searchbox custom-search${className ? ` ${className}` : ""}`} style={style}>
      {I.search}
      <input
        type="text"
        aria-label={ariaLabel}
        placeholder={placeholder}
        value={value}
        autoFocus={autoFocus}
        tabIndex={tabIndex}
        onChange={(e) => onChange(e.target.value)}
      />
      {value && (
        <button
          type="button"
          className="custom-search-clear"
          aria-label={`Kosongkan ${ariaLabel.toLowerCase()}`}
          tabIndex={tabIndex}
          onClick={() => onChange("")}
        >
          {I.x}
        </button>
      )}
    </label>
  );
}

/* ---------- select custom ---------- */
export function CustomSelect({
  id,
  ariaLabel,
  value,
  options,
  placeholder,
  onChange,
  disabled,
  className,
}: {
  id?: string;
  ariaLabel: string;
  value: string;
  options: ControlOption[];
  /** Opsi kosong di urutan pertama, mis. "Pilih status". */
  placeholder?: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const allOptions = useMemo<ControlOption[]>(
    () => (placeholder !== undefined ? [{ value: "", label: placeholder }, ...options] : options),
    [options, placeholder],
  );
  const selectedIndex = Math.max(0, allOptions.findIndex((o) => o.value === value));
  const [highlight, setHighlight] = useState(selectedIndex);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const { wrapRef, up } = usePopover(open, () => setOpen(false));
  const selected = allOptions.find((o) => o.value === value);

  const openList = () => {
    if (disabled) return;
    setHighlight(selectedIndex);
    setOpen(true);
  };
  const choose = (option: ControlOption) => {
    onChange(option.value);
    setOpen(false);
  };

  useEffect(() => {
    if (open) optionRefs.current[highlight]?.focus({ preventScroll: true });
  }, [open, highlight]);

  const onKeyDown = (e: KeyboardEvent) => {
    popoverKeyDown(e, () => setOpen(false));
    if (!open) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlight((h) => Math.min(allOptions.length - 1, h + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlight((h) => Math.max(0, h - 1));
    } else if (e.key === "Home") {
      e.preventDefault();
      setHighlight(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setHighlight(allOptions.length - 1);
    }
  };

  return (
    <div
      ref={wrapRef}
      className={`custom-pop-wrap${className ? ` ${className}` : ""}`}
      onKeyDown={onKeyDown}
    >
      <button
        type="button"
        id={id}
        className="form-input custom-select-trigger"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openList())}
      >
        <span className={selected && selected.value !== "" ? "" : "custom-placeholder"}>
          {selected?.label ?? placeholder ?? "Pilih"}
        </span>
        <span className={`custom-chev${open ? " open" : ""}`}>{I.chev}</span>
      </button>
      {open && (
        <div
          className={`custom-popover${up ? " up" : ""}`}
          role="listbox"
          aria-label={ariaLabel}
        >
          {allOptions.map((option, i) => (
            <button
              key={`${option.value}-${i}`}
              ref={(el) => {
                optionRefs.current[i] = el;
              }}
              type="button"
              role="option"
              aria-selected={option.value === value}
              className={`custom-option${option.value === value ? " on" : ""}${i === highlight ? " hl" : ""}`}
              onMouseEnter={() => setHighlight(i)}
              onClick={() => choose(option)}
            >
              <span>{option.label}</span>
              {option.value === value && <span className="custom-option-check">{I.check}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------- pemilih tanggal custom ---------- */
const MONTHS_ID = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];
const WEEKDAYS_ID = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

function parseDateValue(value: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? null : d;
}
const toDateValue = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Pengganti input date: kalender custom, nilai "yyyy-mm-dd". */
export function CustomDatePicker({
  id,
  ariaLabel,
  value,
  onChange,
  disabled,
  placeholder = "Pilih tanggal",
}: {
  id?: string;
  ariaLabel: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = parseDateValue(value);
  const [view, setView] = useState<Date>(() => selected ?? new Date());
  const { wrapRef, up } = usePopover(open, () => setOpen(false));
  const today = new Date();

  const openPicker = () => {
    if (disabled) return;
    setView(selected ?? new Date());
    setOpen(true);
  };
  const moveMonth = (delta: number) =>
    setView((v) => new Date(v.getFullYear(), v.getMonth() + delta, 1));

  const firstOfMonth = new Date(view.getFullYear(), view.getMonth(), 1);
  const leadBlanks = (firstOfMonth.getDay() + 6) % 7; // Senin = 0
  const daysInMonth = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = [
    ...Array.from({ length: leadBlanks }, () => null),
    ...Array.from(
      { length: daysInMonth },
      (_, i) => new Date(view.getFullYear(), view.getMonth(), i + 1),
    ),
  ];

  return (
    <div
      ref={wrapRef}
      className="custom-pop-wrap"
      onKeyDown={(e) => popoverKeyDown(e, () => setOpen(false))}
    >
      <button
        type="button"
        id={id}
        className="form-input custom-select-trigger"
        aria-label={ariaLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openPicker())}
      >
        <span className={selected ? "" : "custom-placeholder"}>
          {selected
            ? selected.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })
            : placeholder}
        </span>
        <span className="custom-trigger-ico">{I.calendar}</span>
      </button>
      {open && (
        <div
          className={`custom-popover custom-calendar${up ? " up" : ""}`}
          role="dialog"
          aria-label={`Kalender ${ariaLabel}`}
        >
          <div className="custom-cal-head">
            <button type="button" className="custom-cal-nav" aria-label="Bulan sebelumnya"
              onClick={() => moveMonth(-1)}>
              <span className="custom-chev-left">{I.chev}</span>
            </button>
            <b>{MONTHS_ID[view.getMonth()]} {view.getFullYear()}</b>
            <button type="button" className="custom-cal-nav" aria-label="Bulan berikutnya"
              onClick={() => moveMonth(1)}>
              <span className="custom-chev-right">{I.chev}</span>
            </button>
          </div>
          <div className="custom-cal-weekdays" aria-hidden="true">
            {WEEKDAYS_ID.map((d) => <span key={d}>{d}</span>)}
          </div>
          <div className="custom-cal-grid">
            {cells.map((day, i) =>
              day === null ? (
                <span key={`blank-${i}`} />
              ) : (
                <button
                  key={toDateValue(day)}
                  type="button"
                  aria-label={day.toLocaleDateString("id-ID", {
                    weekday: "long", day: "numeric", month: "long", year: "numeric",
                  })}
                  aria-pressed={selected !== null && toDateValue(day) === toDateValue(selected)}
                  className={`custom-cal-day${
                    selected !== null && toDateValue(day) === toDateValue(selected) ? " on" : ""
                  }${toDateValue(day) === toDateValue(today) ? " today" : ""}`}
                  onClick={() => {
                    onChange(toDateValue(day));
                    setOpen(false);
                  }}
                >
                  {day.getDate()}
                </button>
              ),
            )}
          </div>
          <div className="custom-cal-foot">
            <button type="button" className="custom-cal-action"
              onClick={() => {
                onChange("");
                setOpen(false);
              }}>
              Kosongkan
            </button>
            <button type="button" className="custom-cal-action strong"
              onClick={() => {
                onChange(toDateValue(today));
                setOpen(false);
              }}>
              Hari ini
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- pemilih jam custom ---------- */
/** Pengganti input time: kolom jam & menit custom, nilai "HH:mm". */
export function CustomTimePicker({
  id,
  ariaLabel,
  value,
  onChange,
  disabled,
  placeholder = "Pilih jam",
}: {
  id?: string;
  ariaLabel: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const { wrapRef, up } = usePopover(open, () => setOpen(false));
  const [hour = "", minute = ""] = value.split(":");
  const hours = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
  const minutes = Array.from(
    new Set([
      ...Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, "0")),
      ...(minute ? [minute] : []),
    ]),
  ).sort();

  const pick = (h: string, m: string) => {
    onChange(`${h || "00"}:${m || "00"}`);
    if (h && m) setOpen(false);
  };

  return (
    <div
      ref={wrapRef}
      className="custom-pop-wrap"
      onKeyDown={(e) => popoverKeyDown(e, () => setOpen(false))}
    >
      <button
        type="button"
        id={id}
        className="form-input custom-select-trigger"
        aria-label={ariaLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => !disabled && setOpen((v) => !v)}
      >
        <span className={value ? "" : "custom-placeholder"}>
          {value ? `${hour}.${minute} WIB` : placeholder}
        </span>
        <span className="custom-trigger-ico">{I.clock}</span>
      </button>
      {open && (
        <div
          className={`custom-popover custom-time${up ? " up" : ""}`}
          role="dialog"
          aria-label={`Pilih jam ${ariaLabel}`}
        >
          {([
            { label: "Jam", items: hours, current: hour, onPick: (h: string) => pick(h, minute) },
            { label: "Menit", items: minutes, current: minute, onPick: (m: string) => pick(hour, m) },
          ] as const).map((col) => (
            <div key={col.label} className="custom-time-col">
              <span className="custom-time-label">{col.label}</span>
              <div className="custom-time-list">
                {col.items.map((item) => (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={item === col.current}
                    className={`custom-time-item${item === col.current ? " on" : ""}`}
                    onClick={() => col.onPick(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------- input angka custom ---------- */
/** Pengganti input number: tanpa spinner bawaan, tombol +/- custom. */
export function CustomNumberInput({
  id,
  ariaLabel,
  value,
  onChange,
  placeholder,
  disabled,
}: {
  id?: string;
  ariaLabel: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
}) {
  const clean = (raw: string): string => {
    const negative = raw.trimStart().startsWith("-");
    const digits = raw.replace(/[^\d.]/g, "");
    const [head = "", ...tail] = digits.split(".");
    const body = tail.length > 0 ? `${head}.${tail.join("")}` : head;
    return `${negative ? "-" : ""}${body}`;
  };
  const step = (delta: number) => {
    const current = Number(value);
    const next = (Number.isFinite(current) ? current : 0) + delta;
    onChange(String(next));
  };
  return (
    <span className="custom-number">
      <input
        id={id}
        type="text"
        inputMode="decimal"
        className="custom-input form-input"
        aria-label={ariaLabel}
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        onChange={(e) => onChange(clean(e.target.value))}
      />
      <span className="custom-number-steps">
        <button type="button" aria-label={`Tambah ${ariaLabel}`} disabled={disabled}
          onClick={() => step(1)}>+</button>
        <button type="button" aria-label={`Kurangi ${ariaLabel}`} disabled={disabled}
          onClick={() => step(-1)}>−</button>
      </span>
    </span>
  );
}

/* ---------- checkbox / radio / switch custom ---------- */
export function CustomCheckbox({
  label,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      className={`custom-check-row${checked ? " on" : ""}`}
      onClick={() => onChange(!checked)}
    >
      <span className="custom-check-box">{checked ? I.check : null}</span>
      <span>{label}</span>
    </button>
  );
}

export function CustomRadioGroup({
  ariaLabel,
  value,
  options,
  onChange,
}: {
  ariaLabel: string;
  value: string;
  options: ControlOption[];
  onChange: (value: string) => void;
}) {
  return (
    <div className="custom-radio-group" role="radiogroup" aria-label={ariaLabel}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          className={`custom-check-row${value === option.value ? " on" : ""}`}
          onClick={() => onChange(option.value)}
        >
          <span className="custom-radio-dot" />
          <span>{option.label}</span>
        </button>
      ))}
    </div>
  );
}

export function CustomSwitch({
  label,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      className={`custom-switch-row${checked ? " on" : ""}`}
      onClick={() => onChange(!checked)}
    >
      <span>{label}</span>
      <span className="custom-switch" aria-hidden="true"><span /></span>
    </button>
  );
}

/* ---------- unggah berkas custom ---------- */
/** Pengganti input file: tombol + nama berkas custom. */
export function CustomFileInput({
  ariaLabel,
  accept,
  file,
  onChange,
  buttonLabel = "Pilih berkas",
  disabled,
}: {
  ariaLabel: string;
  accept?: string;
  file: File | null;
  onChange: (file: File | null) => void;
  buttonLabel?: string;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <span className="custom-file">
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        aria-label={ariaLabel}
        className="custom-file-native"
        disabled={disabled}
        onChange={(e) => onChange(e.target.files?.[0] ?? null)}
      />
      <button
        type="button"
        className="btn ghost small"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
      >
        {I.upload} {buttonLabel}
      </button>
      <span className="custom-file-name">{file ? file.name : "Belum ada berkas dipilih"}</span>
      {file && (
        <button
          type="button"
          className="custom-search-clear"
          aria-label={`Hapus berkas ${file.name}`}
          onClick={() => {
            onChange(null);
            if (inputRef.current) inputRef.current.value = "";
          }}
        >
          {I.x}
        </button>
      )}
    </span>
  );
}

/** Pembungkus label + kontrol custom yang seragam. */
export function CustomField({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="crud-field">
      <span className="crud-label">{label}</span>
      {children}
      {hint && <span className="crud-hint">{hint}</span>}
    </div>
  );
}
