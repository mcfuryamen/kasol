/* Mentor belajar: HANYA untuk pengguna aktif (sudah masuk +
   pesanan blueprint ini terverifikasi, termasuk klaim gratis).
   Gerbang tampilnya di learn.tsx — komponen ini tidak pernah
   dirender untuk pengunjung umum/preview/belum berhak, dan hak
   sebenarnya tetap ditegakkan server ai-gateway feature
   "mentor". Ketegasan pemilik 2026-12-18: "mentor belajar kan
   cuman pas login. khusus buat user aktif, bukan user umum".

   Kirim/parse/error lewat modul bersama src/lib/ai-chat.ts
   (template yang sama dengan Asisten publik, digerakkan data
   peran). Konteks bab aktif (judul bab, checklist, kolom
   worksheet + isian ringkas) diringkas ke prompt; slug +
   chapter_index dikirim sebagai field kontrak. Mode SOP hanya
   tampil bila paket terverifikasi termasuk Template SOP.
   Saran worksheet tidak pernah menulis sendiri: hanya tombol
   "Pakai saran ini" (klik pengguna) yang mengisi draft lewat
   callback learn.tsx, dan simpannya tetap lewat wizard
   checklist seperti biasa. */
import { useEffect, useRef, useState } from "react";
import {
  ChatError,
  MODE_CHAT,
  PERAN_CHAT,
  hapusRiwayatChat,
  jawabanKeRiwayat,
  kirimChat,
  kunciRiwayatChat,
  muatRiwayatChat,
  simpanRiwayatChat,
  type JawabanChat,
  type ModeChat,
} from "../lib/ai-chat";

export interface MentorWorksheetField {
  key: string;
  label: string;
  value: string;
}

interface MentorMessage {
  id: number;
  role: "user" | "mentor" | "error";
  text: string;
  jawaban?: JawabanChat;
  code?: string;
}

const peran = PERAN_CHAT.mentor;

function ringkas(text: string, max: number): string {
  const t = text.replace(/\s+/g, " ").trim();
  return t.length > max ? `${t.slice(0, max)}…` : t;
}

export function MentorBelajar({
  blueprintSlug,
  blueprintTitle,
  chapterIndex,
  chapterTitle,
  checklist,
  worksheetFields,
  knownFieldKeys,
  sopEntitled,
  onApplySuggestion,
}: {
  blueprintSlug: string;
  blueprintTitle: string;
  chapterIndex: number;
  chapterTitle: string;
  checklist: string[];
  /** Kolom worksheet bab aktif + isian draft saat ini. */
  worksheetFields: MentorWorksheetField[];
  /** Semua kunci kolom worksheet blueprint ini (bab mana pun). */
  knownFieldKeys: ReadonlySet<string>;
  /** Paket terverifikasi termasuk Template SOP. */
  sopEntitled: boolean;
  /** Isi draft worksheet dari saran; true bila kolomnya dikenal. */
  onApplySuggestion: (fieldKey: string, value: string) => boolean;
}) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<ModeChat>("tanya");
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const sendingRef = useRef(false);
  const [messages, setMessages] = useState<MentorMessage[]>(() =>
    muatRiwayatChat("mentor", blueprintSlug).map((item, i) => ({
      id: i + 1,
      role: item.role === "user" ? ("user" as const) : ("mentor" as const),
      text: item.text,
      jawaban:
        item.role === "assistant"
          ? {
              answer: item.text,
              nextStep: item.nextStep ?? "",
              nextStepLink: item.nextStepLink ?? null,
              followUps: item.followUps ?? [],
              links: item.links ?? [],
              worksheetSuggestions: [],
              sop: null,
              quota: null,
            }
          : undefined,
    })),
  );
  const [quotaRemaining, setQuotaRemaining] = useState<number | null>(null);
  const [applied, setApplied] = useState<ReadonlySet<string>>(new Set());
  const fabRef = useRef<HTMLButtonElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const idRef = useRef(1000);

  /* Mode SOP hilang begitu haknya tidak ada (mis. data pesanan
     berubah): jangan tinggalkan mode terpilih yang tak tampil. */
  useEffect(() => {
    if (!sopEntitled && mode === "sop") setMode("tanya");
  }, [sopEntitled, mode]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        fabRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open ]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, sending, open]);

  const modes = MODE_CHAT.filter((m) => m.key !== "sop" || sopEntitled);

  function konteksPrompt(question: string): string {
    const lines = [
      `Blueprint: ${blueprintTitle} (${blueprintSlug}).`,
      `Bab aktif: Bab ${chapterIndex + 1} — ${chapterTitle}.`,
    ];
    if (checklist.length > 0) {
      lines.push(
        `Checklist bab ini: ${checklist.map((item, i) => `${i + 1}. ${ringkas(item, 140)}`).join(" ")}`,
      );
    }
    if (worksheetFields.length > 0) {
      lines.push(
        `Kolom worksheet bab ini dan isianku sekarang: ${worksheetFields
          .map(
            (f) =>
              `${ringkas(f.label, 80)}: ${f.value.trim() ? ringkas(f.value, 160) : "(belum diisi)"}`,
          )
          .join("; ")}`,
      );
    } else {
      lines.push("Bab ini tidak punya kolom worksheet.");
    }
    lines.push(`Pertanyaanku: ${question}`);
    /* Konteks diringkas supaya prompt tidak kepanjangan. */
    return ringkas(lines.join("\n"), 3500);
  }

  /* Anti kirim ganda: penanda ref + tombol nonaktif selama
     menunggu (timeout klien 60 detik di ai-chat.ts). Pertanyaan
     hanya hilang dari kolom sesudah jawaban berhasil datang. */
  async function send(question: string, sendMode: ModeChat, fromInput: boolean) {
    const q = question.trim();
    if (!q || sendingRef.current) return;
    sendingRef.current = true;
    setSending(true);
    /* Kunci perangkat+akun ditangkap sekali saat kirim supaya
       jawaban tidak nyasar ke akun lain bila sesi berganti
       selagi menunggu. */
    const kunci = kunciRiwayatChat("mentor", blueprintSlug);
    simpanRiwayatChat(
      "mentor",
      [
        ...muatRiwayatChat("mentor", blueprintSlug),
        { role: "user" as const, text: q },
      ],
      blueprintSlug,
      kunci,
    );
    try {
      const jawaban = await kirimChat({
        peran: "mentor",
        mode: sendMode,
        blueprintSlug,
        chapterIndex,
        prompt: konteksPrompt(q),
      });
      idRef.current += 1;
      const userId = idRef.current;
      idRef.current += 1;
      const mentorId = idRef.current;
      setMessages((prev) => {
        const next = [
          ...prev,
          { id: userId, role: "user" as const, text: q },
          { id: mentorId, role: "mentor" as const, text: jawaban.answer, jawaban },
        ];
        simpanRiwayatChat(
          "mentor",
          next
            .filter((m) => m.role !== "error")
            .map((m) =>
              m.role === "user"
                ? { role: "user" as const, text: m.text }
                : m.jawaban
                  ? jawabanKeRiwayat(m.jawaban)
                  : { role: "assistant" as const, text: m.text },
            ),
          blueprintSlug,
          kunci,
        );
        return next;
      });
      if (jawaban.quota?.remaining !== null && jawaban.quota?.remaining !== undefined) {
        setQuotaRemaining(jawaban.quota.remaining);
      }
      if (fromInput) setDraft((prev) => (prev.trim() === q ? "" : prev));
    } catch (error) {
      idRef.current += 1;
      const errorId = idRef.current;
      setMessages((prev) => [
        ...prev,
        {
          id: errorId,
          role: "error",
          text:
            error instanceof Error
              ? error.message
              : "Mentor lagi nggak bisa menjawab. Coba lagi sebentar ya.",
          code: error instanceof ChatError ? error.code : "jaringan",
        },
      ]);
    } finally {
      sendingRef.current = false;
      setSending(false);
      inputRef.current?.focus();
    }
  }

  const quickPrompts: { label: string; mode: ModeChat; question: string }[] = [
    {
      label: `Jelaskan Bab ${chapterIndex + 1} dengan bahasa sederhana`,
      mode: "sederhana",
      question: `Jelaskan Bab ${chapterIndex + 1} (${chapterTitle}) dengan bahasa paling sederhana, pakai contoh usaha sehari-hari.`,
    },
    {
      label: "Apa langkah pertamaku di bab ini?",
      mode: "tanya",
      question: `Dari checklist Bab ${chapterIndex + 1}, apa langkah pertama yang harus kukerjakan dan bagaimana caranya?`,
    },
    ...(worksheetFields.length > 0
      ? [
          {
            label: "Bantu isi worksheet bab ini",
            mode: "worksheet" as ModeChat,
            question:
              "Lihat kolom worksheet bab ini dan isianku sekarang. Beri saran isian untuk kolom yang masih kosong atau kurang kuat.",
          },
        ]
      : []),
    ...(sopEntitled
      ? [
          {
            label: "SOP apa yang dipakai di bab ini?",
            mode: "sop" as ModeChat,
            question: `Dokumen SOP apa saja yang nyambung ke Bab ${chapterIndex + 1} dan bagaimana memakainya?`,
          },
        ]
      : []),
  ];

  return (
    <>
      <button
        type="button"
        ref={fabRef}
        className="mentor-fab"
        data-mentor-belajar
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={peran.labelBuka}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="mentor-fab-avatar" aria-hidden="true">
          <img
            src="/mentor-avatar.webp"
            alt="Avatar Mentor Belajar"
            title="Mentor Belajar"
            width="44"
            height="44"
            loading="lazy"
          />
        </span>
        <span className="mentor-fab-label">{peran.judul}</span>
        {quotaRemaining !== null && (
          <span
            className="mentor-fab-quota"
            aria-label={`Sisa kuota AI ${quotaRemaining}`}
          >
            {quotaRemaining}
          </span>
        )}
      </button>
      {open && (
        <div
          className="mentor-panel"
          data-mentor-belajar
          role="dialog"
          aria-modal="false"
          aria-label={peran.judul}
        >
          <div className="mentor-head">
            <span className="mentor-fab-avatar" aria-hidden="true">
              <img
                src="/mentor-avatar.webp"
                alt="Avatar Mentor Belajar"
                title="Mentor Belajar"
                width="40"
                height="40"
                loading="lazy"
              />
            </span>
            <span className="mentor-head-main">
              <b>{peran.judul}</b>
              <small>{peran.subjudul}</small>
            </span>
            <button
              type="button"
              className="mentor-action-btn mentor-new-chat"
              aria-label="Mulai percakapan baru"
              title="Mulai percakapan baru"
              onClick={() => {
                setMessages([]);
                hapusRiwayatChat("mentor", blueprintSlug);
                setDraft("");
                inputRef.current?.focus();
              }}
            >
              Baru
            </button>
            <button
              type="button"
              className="mentor-close"
              aria-label={peran.labelTutup}
              onClick={() => {
                setOpen(false);
                fabRef.current?.focus();
              }}
            >
              ×
            </button>
          </div>
          <div className="mentor-context">
            <span className="mentor-chip mentor-chip-bab">
              Konteks bab: Bab {chapterIndex + 1} · {chapterTitle}
            </span>
            <span className="mentor-chip">{blueprintTitle}</span>
            {quotaRemaining !== null && (
              <span className="mentor-chip mentor-chip-quota">
                Sisa kuota AI: {quotaRemaining}
              </span>
            )}
          </div>
          <div className="mentor-modes" role="group" aria-label="Cara Mentor membantu">
            {modes.map((m) => (
              <button
                key={m.key}
                type="button"
                className={`mentor-mode-btn${mode === m.key ? " on" : ""}`}
                aria-pressed={mode === m.key}
                title={m.hint}
                disabled={sending}
                onClick={() => setMode(m.key)}
              >
                {m.label}
              </button>
            ))}
          </div>
          <div className="mentor-scroll" ref={scrollRef} aria-live="polite">
            <div className="mentor-msg mentor">
              <p>{peran.sapaan}</p>
            </div>
            {messages.length === 0 && (
              <div className="mentor-quick">
                {quickPrompts.map((q) => (
                  <button
                    key={q.label}
                    type="button"
                    className="mentor-quick-btn"
                    disabled={sending}
                    onClick={() => {
                      setMode(q.mode);
                      void send(q.question, q.mode, false);
                    }}
                  >
                    {q.label}
                  </button>
                ))}
              </div>
            )}
            {messages.map((msg) => {
              if (msg.role === "user") {
                return (
                  <div key={msg.id} className="mentor-msg user">
                    <p>{msg.text}</p>
                  </div>
                );
              }
              if (msg.role === "error") {
                return (
                  <div key={msg.id} className="mentor-error" role="alert">
                    <p>{msg.text}</p>
                    {msg.code === "no_session" && (
                      <a className="btn btn-lime btn-sm" href="/masuk/">
                        Masuk Akun Kasol
                      </a>
                    )}
                  </div>
                );
              }
              const jawaban = msg.jawaban;
              return (
                <div key={msg.id} className="mentor-msg mentor">
                  <p>{msg.text}</p>
                  {jawaban?.nextStep && (
                    <p className="mentor-next">
                      <b>Langkah berikutnya: </b>
                      {jawaban.nextStepLink ? (
                        <a
                          className="mentor-next-link"
                          href={`/blueprint/${jawaban.nextStepLink.slug}/`}
                        >
                          {jawaban.nextStep}
                        </a>
                      ) : (
                        jawaban.nextStep
                      )}
                    </p>
                  )}
                  {jawaban && jawaban.worksheetSuggestions.length > 0 && (
                    <div className="mentor-action-card">
                      <b>Saran isian worksheet</b>
                      <p className="mentor-action-sub">
                        Saran ini belum masuk worksheet-mu. Pakai hanya
                        yang cocok, lalu cek dan simpan lewat wizard
                        checklist bab ini.
                      </p>
                      {jawaban.worksheetSuggestions.map((saran, i) => {
                        const applyKey = `${msg.id}-${i}`;
                        const canApply =
                          saran.fieldKey !== null &&
                          knownFieldKeys.has(saran.fieldKey);
                        const isApplied = applied.has(applyKey);
                        return (
                          <div key={applyKey} className="mentor-suggestion">
                            <span className="mentor-suggestion-main">
                              <span>
                                <b>{saran.label}:</b> {saran.value}
                              </span>
                              {canApply ? (
                                <button
                                  type="button"
                                  className="btn btn-lime btn-sm mentor-apply"
                                  disabled={isApplied}
                                  onClick={() => {
                                    if (
                                      saran.fieldKey &&
                                      onApplySuggestion(saran.fieldKey, saran.value)
                                    ) {
                                      setApplied(
                                        (prev) => new Set(prev).add(applyKey),
                                      );
                                    }
                                  }}
                                >
                                  {isApplied
                                    ? "Sudah masuk draft ✓"
                                    : "Pakai saran ini"}
                                </button>
                              ) : (
                                <small>
                                  Salin manual ke kolom worksheet yang
                                  sesuai ya.
                                </small>
                              )}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  {jawaban?.sop && (
                    <div className="mentor-action-card">
                      <b>{jawaban.sop.title}</b>
                      {jawaban.sop.text && <p>{jawaban.sop.text}</p>}
                      {jawaban.sop.sections.map((section, i) => (
                        <div key={`${section.heading}-${i}`} className="mentor-sop-section">
                          {section.heading && <b>{section.heading}</b>}
                          {section.items.length > 0 && (
                            <ol>
                              {section.items.map((item) => (
                                <li key={item}>{item}</li>
                              ))}
                            </ol>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  {jawaban && jawaban.links.length > 0 && (
                    <div className="mentor-actions">
                      {jawaban.links.map((link) => (
                        <a
                          key={link.slug}
                          className="mentor-action-btn mentor-link-btn"
                          href={`/blueprint/${link.slug}/`}
                        >
                          {link.label}
                        </a>
                      ))}
                    </div>
                  )}
                  {jawaban && jawaban.followUps.length > 0 && (
                    <div className="mentor-actions mentor-followups">
                      {jawaban.followUps.map((followUp) => (
                        <button
                          key={followUp}
                          type="button"
                          className="mentor-action-btn"
                          disabled={sending}
                          onClick={() => void send(followUp, mode, false)}
                        >
                          {followUp}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            {sending && (
              <div
                className="mentor-msg mentor mentor-typing"
                role="status"
                aria-label={peran.labelBerpikir}
              >
                <span className="mentor-typing-dot" aria-hidden="true" />
                <span className="mentor-typing-dot" aria-hidden="true" />
                <span className="mentor-typing-dot" aria-hidden="true" />
              </div>
            )}
          </div>
          <form
            className="mentor-form"
            onSubmit={(event) => {
              event.preventDefault();
              void send(draft, mode, true);
            }}
          >
            <label className="sr-only" htmlFor="mentor-input">
              Tanya Mentor soal bab ini
            </label>
            <textarea
              id="mentor-input"
              ref={inputRef}
              className="mentor-input"
              rows={1}
              maxLength={1000}
              autoComplete="off"
              placeholder={peran.placeholder}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void send(draft, mode, true);
                }
              }}
            />
            <button type="submit" className="mentor-send" disabled={sending}>
              {sending ? "Menunggu…" : "Kirim"}
            </button>
          </form>
          <p className="mentor-privacy">
            Mentor membaca bab aktif, checklist, dan isian worksheet-mu
            untuk menjawab. Jangan tulis PIN atau data sensitif ya.
          </p>
        </div>
      )}
    </>
  );
}
