/* Logic Assistant: dipisah dari komponen visualnya
   (rapikan atomic 2026-12-16; isi sama persis, perilaku tidak berubah).
   Markup ada di src/components/public/Assistant.astro. */
  const fab = document.getElementById("assistant-fab");
  const panel = document.getElementById("assistant-panel");
  const closeBtn = document.getElementById("assistant-close");
  const form = document.getElementById("assistant-form") as HTMLFormElement | null;
  const input = document.getElementById("assistant-input") as HTMLInputElement | null;
  const messages = document.getElementById("assistant-messages");
  const sendBtn = document.getElementById("assistant-send") as HTMLButtonElement | null;

  function setOpen(open: boolean) {
    if (!panel || !fab) return;
    panel.hidden = !open;
    fab.setAttribute("aria-expanded", String(open));
    if (open) input?.focus();
  }
  fab?.addEventListener("click", () => setOpen(panel?.hidden ?? true));
  closeBtn?.addEventListener("click", () => setOpen(false));

  function addMessage(text: string, mine: boolean) {
    if (!messages) return;
    const p = document.createElement("p");
    p.className = `mentor-msg ${mine ? "user" : "mentor"}`;
    p.textContent = text;
    messages.appendChild(p);
    messages.scrollTop = messages.scrollHeight;
    return p;
  }

  /* Indikator tunggu: animasi tiga titik, tanpa teks (keputusan
     pemilik 2026-12-17); label aksesibel tetap dibacakan. */
  function addWaiting() {
    if (!messages) return;
    const p = document.createElement("p");
    p.className = "mentor-msg mentor mentor-typing";
    p.setAttribute("role", "status");
    p.setAttribute("aria-label", "Asisten sedang berpikir");
    for (let i = 0; i < 3; i++) {
      const dot = document.createElement("span");
      dot.className = "mentor-typing-dot";
      dot.setAttribute("aria-hidden", "true");
      p.appendChild(dot);
    }
    messages.appendChild(p);
    messages.scrollTop = messages.scrollHeight;
    return p;
  }

  function finishWaiting(p: HTMLElement | undefined, text: string) {
    if (!p) return;
    p.classList.remove("mentor-typing");
    p.removeAttribute("role");
    p.removeAttribute("aria-label");
    p.textContent = text;
  }

  function sessionJwt(): string {
    try {
      const raw = localStorage.getItem("idebisnis-kasol-auth");
      if (!raw) return "";
      const parsed = JSON.parse(raw) as {
        access_token?: string;
        currentSession?: { access_token?: string };
      };
      return parsed.access_token ?? parsed.currentSession?.access_token ?? "";
    } catch {
      return "";
    }
  }

  form?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const question = input?.value.trim() ?? "";
    if (!question || !input) return;
    addMessage(question, true);
    input.value = "";
    const jwt = sessionJwt();
    const supabaseUrl = panel?.dataset.supabaseUrl ?? "";
    if (!supabaseUrl) {
      addMessage(
        "Asisten belum tersambung di alamat ini. Coba lagi nanti ya.",
        false,
      );
      return;
    }
    if (!jwt) {
      addMessage(
        "Masuk Akun Kasol dulu ya supaya aku bisa menjawab — tombol Daftar/Masuk ada di kanan atas. Sesudah masuk, tanya lagi di sini.",
        false,
      );
      return;
    }
    if (sendBtn) sendBtn.disabled = true;
    const waiting = addWaiting();
    try {
      const res = await fetch(
        `${supabaseUrl}/functions/v1/ai-gateway`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${jwt}`,
          },
          body: JSON.stringify({
            action: "chat",
            app: "ide-bisnis",
            feature: "mentor",
            mode: "tanya",
            system:
              "Kamu Asisten Ide Bisnis KasirSolo: membantu memilih dan membandingkan blueprint bisnis, menjelaskan katalog, paket, estimasi usaha, cara beli, pembayaran, dan verifikasi. Jawab Bahasa Indonesia santai, jelas, konkret, maksimal sekitar 150 kata. Jangan mengarang harga/modal/margin/BEP; angka estimasi adalah contoh awal, bukan janji hasil. Jangan meminta PIN/kata sandi/data sensitif.",
            prompt: `Halaman aktif: ${location.pathname}. Pertanyaan pengguna: ${question}`,
            max_output_tokens: 1200,
            temperature: 0.4,
          }),
        },
      );
      const data = (await res.json().catch(() => null)) as Record<
        string,
        unknown
      > | null;
      let answer = "";
      const raw = data?.answer ?? data?.result ?? data?.text;
      if (typeof raw === "string") {
        try {
          const parsed = JSON.parse(raw) as { answer?: string };
          answer = parsed.answer ?? raw;
        } catch {
          answer = raw;
        }
      } else if (raw && typeof raw === "object") {
        answer = String((raw as { answer?: unknown }).answer ?? "");
      }
      finishWaiting(
        waiting,
        answer ||
          (res.ok
            ? "Jawabanku lagi nggak rapi. Coba tanya lagi ya."
            : "Asisten lagi nggak bisa dihubungi. Kuotamu tidak terpotong — coba lagi sebentar ya."),
      );
    } catch {
      finishWaiting(
        waiting,
        "Asisten lagi nggak bisa dihubungi. Kuotamu tidak terpotong — coba lagi sebentar ya.",
      );
    } finally {
      if (sendBtn) sendBtn.disabled = false;
      input.focus();
    }
  });
