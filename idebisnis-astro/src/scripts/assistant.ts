/* Logic Asisten publik: markup di components/public/Assistant.astro,
   kirim/parse/error lewat modul bersama src/lib/ai-chat.ts dengan
   peran "asisten" (tanpa konteks bab/SOP — itu wilayah Mentor
   belajar untuk pengguna aktif). Asisten umum menjawab TANPA
   login. Pertanyaan tidak pernah hilang: kolom isian hanya
   dikosongkan sesudah jawaban berhasil datang. */
import {
  ASISTEN_TERDAFTAR,
  ChatError,
  PERAN_CHAT,
  hapusRiwayatChat,
  jawabanKeRiwayat,
  kirimChat,
  kunciRiwayatChat,
  muatRiwayatChat,
  sessionJwtChat,
  simpanRiwayatChat,
  type RiwayatChatItem,
  type JawabanChat,
} from "../lib/ai-chat";

/* Router Ruang mengganti DOM tanpa memuat ulang dokumen dan
   bisa menjalankan chunk ini lagi: jangan pasang listener/
   tombol dobel pada panel yang sama. */
const panelAwal = document.getElementById("assistant-panel");
if (panelAwal?.dataset.asistenSiap === "1") {
  throw new Error("asisten-sudah-siap");
}
if (panelAwal) panelAwal.dataset.asistenSiap = "1";
const peran = PERAN_CHAT.asisten;
const fab = document.getElementById("assistant-fab");
const panel = document.getElementById("assistant-panel");
const closeBtn = document.getElementById("assistant-close");
const form = document.getElementById("assistant-form") as HTMLFormElement | null;
const input = document.getElementById("assistant-input") as HTMLInputElement | null;
const messages = document.getElementById("assistant-messages");
const sendBtn = document.getElementById("assistant-send") as HTMLButtonElement | null;

/* Teks dari data peran tunggal (ai-chat.ts), bukan salinan. */
const setText = (id: string, text: string) => {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
};
setText("assistant-fab-label", peran.judul);
setText("assistant-title", peran.judul);
/* Label/sapaan mengikuti tingkat: user terdaftar login =
   keseluruhan ekosistem, pengunjung umum = di luar materi
   berbayar. Tingkat sebenarnya ditegakkan server dari sesi. */
function refreshTingkat() {
  const terdaftar = Boolean(sessionJwtChat());
  setText(
    "assistant-subtitle",
    terdaftar ? ASISTEN_TERDAFTAR.subjudul : peran.subjudul,
  );
  setText(
    "assistant-greeting",
    terdaftar ? ASISTEN_TERDAFTAR.sapaan : peran.sapaan,
  );
}
refreshTingkat();
window.addEventListener("idebisnis:session", refreshTingkat);
if (input) input.placeholder = peran.placeholder;
fab?.setAttribute("aria-label", peran.labelBuka);
closeBtn?.setAttribute("aria-label", peran.labelTutup);
panel?.setAttribute("aria-label", peran.judul);

function setOpen(open: boolean) {
  if (!panel || !fab) return;
  panel.hidden = !open;
  fab.setAttribute("aria-expanded", String(open));
  if (open) {
    refreshTingkat();
    input?.focus();
  }
}
fab?.addEventListener("click", () => setOpen(panel?.hidden ?? true));
closeBtn?.addEventListener("click", () => {
  setOpen(false);
  fab?.focus();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && panel && !panel.hidden) {
    setOpen(false);
    fab?.focus();
  }
});

function scrollMessages() {
  if (messages) messages.scrollTop = messages.scrollHeight;
}

function addUserMessage(text: string) {
  if (!messages) return;
  const div = document.createElement("div");
  div.className = "mentor-msg user";
  const p = document.createElement("p");
  p.textContent = text;
  div.appendChild(p);
  messages.appendChild(div);
  scrollMessages();
}

/* Indikator tunggu: animasi tiga titik, tanpa teks (keputusan
   pemilik 2026-12-17); label aksesibel tetap dibacakan. */
function addWaiting(): HTMLElement | undefined {
  if (!messages) return undefined;
  const div = document.createElement("div");
  div.className = "mentor-msg mentor mentor-typing";
  div.setAttribute("role", "status");
  div.setAttribute("aria-label", peran.labelBerpikir);
  for (let i = 0; i < 3; i++) {
    const dot = document.createElement("span");
    dot.className = "mentor-typing-dot";
    dot.setAttribute("aria-hidden", "true");
    div.appendChild(dot);
  }
  messages.appendChild(div);
  scrollMessages();
  return div;
}

let sending = false;
let waitingEl: HTMLElement | undefined;

function addAnswer(jawaban: JawabanChat | RiwayatChatItem) {
  if (!messages) return;
  const div = document.createElement("div");
  div.className = "mentor-msg mentor";
  const p = document.createElement("p");
  p.textContent = "answer" in jawaban ? jawaban.answer : jawaban.text;
  div.appendChild(p);
  if (jawaban.nextStep) {
    const next = document.createElement("p");
    next.className = "mentor-next";
    const b = document.createElement("b");
    b.textContent = "Langkah berikutnya: ";
    next.appendChild(b);
    if (jawaban.nextStepLink) {
      const a = document.createElement("a");
      a.className = "mentor-next-link";
      a.href = `/blueprint/${jawaban.nextStepLink.slug}/`;
      a.textContent = jawaban.nextStep;
      next.appendChild(a);
    } else {
      next.appendChild(document.createTextNode(jawaban.nextStep));
    }
    div.appendChild(next);
  }
  if ((jawaban.links ?? []).length > 0) {
    const actions = document.createElement("div");
    actions.className = "mentor-actions";
    for (const link of jawaban.links ?? []) {
      const a = document.createElement("a");
      a.className = "mentor-action-btn mentor-link-btn";
      a.href = `/blueprint/${link.slug}/`;
      a.textContent = link.label;
      actions.appendChild(a);
    }
    div.appendChild(actions);
  }
  if ((jawaban.followUps ?? []).length > 0) {
    const actions = document.createElement("div");
    actions.className = "mentor-actions mentor-followups";
    for (const followUp of jawaban.followUps ?? []) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "mentor-action-btn";
      btn.textContent = followUp;
      btn.disabled = sending;
      btn.addEventListener("click", () => void send(followUp, false));
      actions.appendChild(btn);
    }
    div.appendChild(actions);
  }
  messages.appendChild(div);
  scrollMessages();
}

function addError(error: unknown) {
  if (!messages) return;
  const div = document.createElement("div");
  div.className = "mentor-error";
  div.setAttribute("role", "alert");
  const p = document.createElement("p");
  p.textContent =
    error instanceof Error
      ? error.message
      : "Asisten lagi nggak bisa menjawab. Coba lagi sebentar ya.";
  div.appendChild(p);
  messages.appendChild(div);
  scrollMessages();
}

/* Riwayat bertahan lintas halaman (klik rekomendasi memuat
   halaman baru): pulihkan saat panel dibuat, simpan tiap
   jawaban berhasil, tombol Percakapan baru menghapusnya. */
let riwayat: RiwayatChatItem[] = [];
function pulihkanRiwayat() {
  messages
    ?.querySelectorAll(".mentor-msg:not(:first-child), .mentor-error")
    .forEach((el) => el.remove());
  riwayat = muatRiwayatChat("asisten");
  for (const item of riwayat) {
    if (item.role === "user") addUserMessage(item.text);
    else addAnswer(item);
  }
  /* Peristiwa sesi bisa datang selagi menunggu jawaban (mis.
     sesi basi ditolak lalu diulang anon): titik tunggu yang
     ikut terhapus dipasang lagi, pertanyaan tidak dobel karena
     sudah tampil dari riwayat. */
  if (sending) waitingEl = addWaiting();
}
pulihkanRiwayat();
/* Ganti akun/logout: riwayat terikat perangkat+akun, jadi muat
   ulang milik identitas sekarang — milik akun sebelumnya tidak
   tampil ke orang berikutnya di perangkat yang sama. */
window.addEventListener("idebisnis:session", pulihkanRiwayat);
const tombolBaru = document.createElement("button");
tombolBaru.type = "button";
tombolBaru.className = "mentor-action-btn mentor-new-chat";
tombolBaru.textContent = "Baru";
tombolBaru.setAttribute("aria-label", "Mulai percakapan baru");
tombolBaru.title = "Mulai percakapan baru";
tombolBaru.addEventListener("click", () => {
  riwayat = [];
  hapusRiwayatChat("asisten");
  messages
    ?.querySelectorAll(".mentor-msg:not(:first-child), .mentor-error")
    .forEach((el) => el.remove());
  if (input) input.value = "";
  input?.focus();
});
document
  .querySelector("#assistant-panel .mentor-head")
  ?.insertBefore(tombolBaru, closeBtn);

/* Anti kirim ganda: penanda sibuk + tombol Kirim/follow-up
   nonaktif selama menunggu (timeout 60 detik di ai-chat.ts). */
async function send(question: string, fromInput: boolean) {
  const q = question.trim();
  if (!q || sending) return;
  sending = true;
  if (sendBtn) sendBtn.disabled = true;
  tombolBaru.disabled = true;
  messages
    ?.querySelectorAll<HTMLButtonElement>(".mentor-followups button")
    .forEach((btn) => (btn.disabled = true));
  /* Kunci perangkat+akun ditangkap sekali saat kirim: jawaban
     disimpan ke kunci yang sama walau pengguna logout/ganti
     akun selagi menunggu, tidak nyasar ke orang berikutnya. */
  const kunci = kunciRiwayatChat("asisten");
  /* Simpan + tampilkan pertanyaan sejak dikirim: klik
     rekomendasi/loading/render ulang di tengah jalan tidak
     menghapusnya, dan peristiwa sesi tidak mendobelkannya. */
  riwayat = [...riwayat, { role: "user", text: q }];
  simpanRiwayatChat("asisten", riwayat, undefined, kunci);
  addUserMessage(q);
  waitingEl = addWaiting();
  try {
    const jawaban = await kirimChat({ peran: "asisten", mode: "tanya", prompt: q });
    waitingEl?.remove();
    waitingEl = undefined;
    addAnswer(jawaban);
    riwayat = [...riwayat, jawabanKeRiwayat(jawaban)];
    simpanRiwayatChat("asisten", riwayat, undefined, kunci);
    /* Berhasil: baru kolom dikosongkan (hanya bila pertanyaan
       memang datang dari kolom dan isinya belum diganti). */
    if (fromInput && input && input.value.trim() === q) input.value = "";
  } catch (error) {
    waitingEl?.remove();
    waitingEl = undefined;
    addError(error);
    /* Gagal: pertanyaan tetap tampil + tetap di kolom. */
  } finally {
    sending = false;
    if (sendBtn) sendBtn.disabled = false;
    tombolBaru.disabled = false;
    messages
      ?.querySelectorAll<HTMLButtonElement>(".mentor-followups button")
      .forEach((btn) => (btn.disabled = false));
    if (panel && !panel.hidden) input?.focus();
  }
}

form?.addEventListener("submit", (event) => {
  event.preventDefault();
  void send(input?.value ?? "", true);
});
