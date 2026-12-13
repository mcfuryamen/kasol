/* Toast bersama Kasol Control: semua pemberitahuan hasil tindakan
   (berhasil/gagal/info) melayang di tengah layar, bisa ditutup lewat
   tombol ×, dan hilang sendiri sesudah beberapa detik. Hover/fokus
   menahan hitungan mundur supaya pesan sempat dibaca.

   Dipakai lewat pushToast(tone, pesan) dari mana saja; ToastViewport
   dipasang sekali di main.tsx supaya tetap tampil di atas modal dan
   di gerbang login. */

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

export type ToastTone = "success" | "error" | "info";

type ToastItem = {
  id: number;
  tone: ToastTone;
  message: string;
};

/** Lama tampil sebelum hilang sendiri, per nada pesan. */
const DURATION_MS: Record<ToastTone, number> = {
  success: 4500,
  info: 5000,
  error: 6500,
};

const MAX_VISIBLE = 3;

let toasts: ToastItem[] = [];
let nextId = 1;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return toasts;
}

export function pushToast(tone: ToastTone, message: string) {
  const text = message.trim();
  if (!text) return;
  // Pesan yang sama persis tidak ditumpuk: yang lama diganti yang baru
  // supaya hitungan mundurnya mulai lagi dari awal.
  toasts = [
    ...toasts.filter((t) => !(t.tone === tone && t.message === text)),
    { id: nextId++, tone, message: text },
  ].slice(-MAX_VISIBLE);
  emit();
}

export function dismissToast(id: number) {
  toasts = toasts.filter((t) => t.id !== id);
  emit();
}

function ToastIcon({ tone }: { tone: ToastTone }) {
  return (
    <span className={`toast-ico ${tone}`} aria-hidden="true">
      <svg
        width="19"
        height="19"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {tone === "success" ? (
          <path d="m4.5 12.5 5 5 10-11" />
        ) : tone === "error" ? (
          <>
            <path d="M12 5v9" />
            <circle cx="12" cy="17.6" r="0.6" fill="currentColor" />
          </>
        ) : (
          <>
            <path d="M12 11v6" />
            <circle cx="12" cy="7.4" r="0.6" fill="currentColor" />
          </>
        )}
      </svg>
    </span>
  );
}

function ToastCard({ toast }: { toast: ToastItem }) {
  const duration = DURATION_MS[toast.tone];
  const [paused, setPaused] = useState(false);
  const remainingRef = useRef(duration);
  const startedRef = useRef(0);

  useEffect(() => {
    if (paused) return;
    startedRef.current = Date.now();
    const timer = window.setTimeout(
      () => dismissToast(toast.id),
      remainingRef.current,
    );
    return () => {
      window.clearTimeout(timer);
      remainingRef.current = Math.max(
        0,
        remainingRef.current - (Date.now() - startedRef.current),
      );
    };
  }, [paused, toast.id]);

  return (
    <div
      className={`toast ${toast.tone}${paused ? " paused" : ""}`}
      role={toast.tone === "error" ? "alert" : "status"}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <ToastIcon tone={toast.tone} />
      <p className="toast-text">
        {toast.tone === "success" && <b>Berhasil. </b>}
        {toast.message}
      </p>
      <button
        type="button"
        className="toast-close"
        aria-label="Tutup pemberitahuan"
        onClick={() => dismissToast(toast.id)}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M5 5l14 14M19 5L5 19" />
        </svg>
      </button>
      <span
        className="toast-progress"
        style={{ animationDuration: `${duration}ms` }}
        aria-hidden="true"
      />
    </div>
  );
}

export function ToastViewport() {
  const items = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  if (items.length === 0) return null;
  return (
    <div className="toast-viewport" aria-label="Pemberitahuan">
      {items.map((toast) => (
        <ToastCard key={toast.id} toast={toast} />
      ))}
    </div>
  );
}
