/* Logic CardActions: dipisah dari komponen visualnya (rapikan
   atomic 2026-12-16). Markup di CardActions.astro.
   Audit Bandingkan & Bagikan 2026-12-16, celah yang diperbaiki:
   (1) Bagikan/Favorit tanpa login membuka modal masuk/daftar
       Akun Kasol di atas halaman aktif (keputusan pemilik
       2026-12-16, bukan pindah gerbang /saya/); sesudah masuk
       dari modal, aksi yang tadi diklik dilanjutkan — tautan
       tidak pernah dibagikan tanpa kode referral sendiri.
   (2) Kode referral SENDIRI dipastikan sebelum tautan dibuat.
   (3) Kejadian bagikan dicatat SESUDAH berhasil, kontrak RPC
       sama seperti Mitra.
   Perbaikan layar pemilik 2026-12-16 (tombol terasa mati di
   webview walau probe lolos):
   (4) Delegasi dokumen SINGLETON: handler dipasang sekali per
       dokumen dan membaca DOM segar tiap klik (toast/modal
       dicari saat klik, bukan closure elemen render pertama).
       Di ruang preview halaman berganti tanpa muat ulang dan
       script ini dieksekusi ulang tiap render; handler lama
       yang menunjuk DOM basi / handler ganda yang saling
       meniadakan tidak bisa lagi membuat klik mati. Di hosting
       biasa tiap halaman muat baru, perilaku sama.
   (5) Klik Bagikan SELALU berumpan balik seketika (toast
       menyiapkan tautan) dan SELALU berakhir terlihat: lembar
       bagikan perangkat bila diizinkan, selain itu modal
       bagikan custom (salin + kanal WA/TG/FB/X). Webview
       iframe bisa menolak navigator.share/clipboard karena
       izin web-share/clipboard-write tidak diberikan
       pembungkus; sebelumnya jalur itu berakhir toast tautan
       mentah / tanpa hasil yang terasa "tidak berfungsi".
       Klik ulang saat bagikan masih menggantung membuka
       modal yang sama, bukan diam. */
import { websiteSlugFor } from "../lib/slug";
import { fetchCatalogLive } from "./catalog-live-data";

type ShareState = {
  slug: string;
  title: string;
  url: string;
  btn: HTMLButtonElement | null;
  recorded: boolean;
};
type CardActionsState = {
  favorites: Set<string>;
  catalogKeys: Map<string, string> | null;
  ownReferralCode: string;
  ownCodePromise: Promise<string> | null;
  ownCodeJwt: string;
  toastTimer: number;
  share: ShareState | null;
  shareBusyStale: boolean;
  lastFocused: HTMLElement | null;
  prevOverflow: string;
  pendingLogin: { action: "share" | "favorite"; btn: HTMLButtonElement } | null;
  loginTab: "masuk" | "daftar";
  loginBusy: boolean;
  /* Verifikasi keamanan Turnstile modal masuk: token sekali
     pakai + status widgetnya (memuat/siap/gagal). */
  turnstileToken: string;
  turnstileStatus: "memuat" | "siap" | "gagal";
  turnstileWidgetId: string | null;
  turnstileErrorRetried: boolean;
};
const win = window as unknown as {
  __idebisnisCardActions?: CardActionsState;
};
const state: CardActionsState =
  win.__idebisnisCardActions ??
  (win.__idebisnisCardActions = {
    favorites: new Set<string>(),
    catalogKeys: null,
    ownReferralCode: "",
    ownCodePromise: null,
    ownCodeJwt: "",
    toastTimer: 0,
    share: null,
    shareBusyStale: false,
    lastFocused: null,
    prevOverflow: "",
    pendingLogin: null,
    loginTab: "masuk",
    loginBusy: false,
    turnstileToken: "",
    turnstileStatus: "memuat",
    turnstileWidgetId: null,
    turnstileErrorRetried: false,
  });
/* State lama dari eksekusi script sebelumnya (ruang preview)
   belum punya field Turnstile: lengkapi tanpa mereset sisanya. */
state.turnstileToken ??= "";
state.turnstileStatus ??= "memuat";
state.turnstileWidgetId ??= null;
state.turnstileErrorRetried ??= false;

const websiteSlug = websiteSlugFor;

function toastEl() {
  return document.getElementById("card-toast");
}
function supabaseConfig() {
  const toast = toastEl();
  return {
    base: toast?.dataset.supabaseUrl ?? "",
    anon: toast?.dataset.supabaseAnon ?? "",
  };
}
function showToast(message: string, ms = 3200) {
  const toast = toastEl();
  const toastText = document.getElementById("card-toast-text");
  if (!toast || !toastText) return;
  toastText.textContent = message;
  toast.hidden = false;
  window.clearTimeout(state.toastTimer);
  state.toastTimer = window.setTimeout(() => (toast.hidden = true), ms);
}
function hideToast() {
  const toast = toastEl();
  if (toast) toast.hidden = true;
  window.clearTimeout(state.toastTimer);
}

function sessionJwt(): string {
  /* Jembatan sesi memori lebih dulu (src/lib/supabase.ts
     menerbitkan token sesi supabase-js ke window): di iframe
     ruang preview origin buram, localStorage melempar
     SecurityError dan sesi hanya hidup di memori island —
     membaca localStorage saja membuat Bagikan/Favorit selalu
     mengira belum masuk lalu melempar pengguna yang sudah
     masuk ke gerbang /saya/ (di dashboard kliknya hanya
     me-render ulang halaman yang sama: terasa mati). */
  const bridged = (
    window as unknown as { __idebisnisSessionJwt?: string }
  ).__idebisnisSessionJwt;
  if (bridged) return bridged;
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

/* Klik bisa datang sesaat sebelum island selesai memulihkan
   sesi (dashboard/checkout) atau sebelum jembatan sesi
   diterbitkan. Tunggu sebentar dengan umpan balik toast,
   jangan langsung melempar ke gerbang masuk. */
async function waitForSessionJwt(): Promise<string> {
  const now = sessionJwt();
  if (now) return now;
  /* Halaman privat (dashboard/checkout/belajar) punya island
     yang memulihkan sesi: tunggu sampai 2,5 detik. Halaman
     publik tanpa island: sesi jembatan sudah ada sejak awal
     bila memang masuk, jadi cukup 500ms sebelum gerbang. */
  const ms = document.querySelector("astro-island") ? 2500 : 250;
  return new Promise((resolve) => {
    /* Hitung tick, BUKAN selisih Date.now(): di webview
       pembungkus (dan probe) Date.now() bisa membeku selagi
       timer tetap jalan, sehingga penunggu berbasis jam
       tidak pernah selesai dan klik Bagikan/Favorit tanpa
       login menggantung selamanya sesudah toast — persis
       laporan pemilik "tidak ngefek sama sekali". */
    let ticks = 0;
    const tick = () => {
      const jwt = sessionJwt();
      if (jwt || ticks * 150 >= ms) {
        window.removeEventListener("idebisnis:session", tick);
        resolve(jwt);
        return;
      }
      ticks += 1;
      window.setTimeout(tick, 150);
    };
    window.addEventListener("idebisnis:session", tick);
    window.setTimeout(tick, 150);
  });
}

async function sbPost(path: string, body: unknown, jwt?: string) {
  const { base, anon } = supabaseConfig();
  const res = await fetch(`${base}${path}`, {
    method: "POST",
    headers: {
      apikey: anon,
      Authorization: `Bearer ${jwt || anon}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, any>;
  return { status: res.status, data };
}

/* Kunci katalog Control per slug website (untuk toggle_favorite),
   dibaca live dari Supabase sekali per dokumen. */
async function keyForSlug(slug: string): Promise<string> {
  if (!state.catalogKeys) {
    state.catalogKeys = new Map();
    const { base, anon } = supabaseConfig();
    try {
      /* Tarikan bersama + cache sesi 300 detik, bukan
         fetch katalog sendiri (hemat egress). */
      const live = await fetchCatalogLive(base, anon);
      if (live.entries) {
        for (const e of live.entries) {
          if (e.slug && e.key) state.catalogKeys.set(websiteSlug(e.slug), e.key);
        }
      }
    } catch {}
  }
  return state.catalogKeys.get(slug) ?? slug;
}

function syncFavs() {
  document
    .querySelectorAll<HTMLButtonElement>("[data-favorite-toggle]")
    .forEach((btn) => {
      const slug = btn.dataset.favoriteToggle ?? "";
      const on = state.favorites.has(slug);
      btn.classList.toggle("on", on);
      btn.setAttribute("aria-pressed", String(on));
      btn.setAttribute(
        "aria-label",
        on
          ? `Hapus ${btn.dataset.favoriteTitle} dari favorit`
          : `Tambahkan ${btn.dataset.favoriteTitle} ke favorit`,
      );
      const svg = btn.querySelector("svg");
      if (svg) svg.setAttribute("fill", on ? "currentColor" : "none");
    });
}
function applyServerFavorites(raw: unknown) {
  if (!Array.isArray(raw)) return;
  state.favorites = new Set(
    raw
      .map((item) => {
        if (typeof item === "string") return websiteSlug(item);
        const row = item as Record<string, any>;
        const slug = row.website_slug ?? row.blueprint_slug;
        return typeof slug === "string" ? websiteSlug(slug) : "";
      })
      .filter(Boolean),
  );
  syncFavs();
}
async function loadFavorites() {
  const jwt = sessionJwt();
  if (!jwt || !supabaseConfig().base) return;
  try {
    const { status, data } = await sbPost(
      "/functions/v1/ide-bisnis-learning",
      { action: "get_state" },
      jwt,
    );
    if (status >= 200 && status < 300) applyServerFavorites(data.favorites);
  } catch {}
}

/* Kode referral sendiri dari profil Akun Kasol. Dimuat di awal
   halaman dan ditunggu ulang saat klik; sesi berganti (login/
   keluar) membuang kode lama supaya tautan tidak membawa kode
   akun sebelumnya. */
function loadOwnCode(): Promise<string> {
  const jwt = sessionJwt();
  if (jwt !== state.ownCodeJwt) {
    state.ownCodeJwt = jwt;
    state.ownReferralCode = "";
    state.ownCodePromise = null;
  }
  if (state.ownReferralCode) return Promise.resolve(state.ownReferralCode);
  if (state.ownCodePromise) return state.ownCodePromise;
  if (!jwt || !supabaseConfig().base) return Promise.resolve("");
  state.ownCodePromise = (async () => {
    try {
      const { status, data } = await sbPost(
        "/rest/v1/rpc/account_my_profile",
        {},
        jwt,
      );
      if (status >= 200 && status < 300 && data.ok === true) {
        state.ownReferralCode = data.mitra?.code ?? "";
      }
      if (!state.ownReferralCode) {
        const ensured = await sbPost(
          "/rest/v1/rpc/account_ensure_referral",
          {},
          jwt,
        ).catch(() => null);
        if (ensured && ensured.data.ok === true) {
          state.ownReferralCode = ensured.data.code ?? "";
        }
      }
    } catch {}
    state.ownCodePromise = null;
    return state.ownReferralCode;
  })();
  return state.ownCodePromise;
}

/* Catat kejadian bagikan yang benar-benar berhasil (kontrak
   Mitra: perangkat|salin, hp|desktop, event_id uuid).
   Best-effort: gagal catat tidak menggagalkan bagikan. */
function recordShare(slug: string, channel: "perangkat" | "salin") {
  if (!supabaseConfig().base) return;
  void sbPost(
    "/rest/v1/rpc/record_product_share",
    {
      p_item_type: "blueprint",
      p_item_slug: slug,
      p_channel: channel,
      p_device_type: window.innerWidth < 640 ? "hp" : "desktop",
      p_source_app: "ide-bisnis",
      p_event_id:
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    },
    sessionJwt(),
  ).catch(() => null);
}

/* ---- Modal masuk/daftar Akun Kasol di atas halaman aktif ----
   Bagikan/Favorit belum login TIDAK lagi melempar ke gerbang
   /saya/ (keputusan pemilik 2026-12-16): modal login tampil di
   halaman yang sedang dibuka, dan sesudah masuk aksi yang tadi
   diklik dilanjutkan di tempat. Login/daftar memakai jalur yang
   sama persis dengan gerbang island (auth.tsx + api.ts
   kasolLogin/registerAccount): WA ternormalisasi 62xx sebagai
   email <wa>@accounts.kasirsolo.local + PIN ke Supabase Auth,
   daftar lewat Edge account-register lalu masuk otomatis.
   Sesi disimpan dengan kunci yang sama ("idebisnis-kasol-auth")
   + jembatan window, jadi header/asisten/dashboard membaca sesi
   yang sama. */
function loginBackdrop() {
  return document.getElementById("login-backdrop");
}
function loginInput(id: string) {
  return document.getElementById(id) as HTMLInputElement | null;
}
function setLoginError(message: string) {
  const el = document.getElementById("login-modal-error");
  if (!el) return;
  el.textContent = message;
  el.hidden = !message;
}

/* PIN kotak per digit (pemilik 2026-12-19 20:11 WIB, seragam
   tepat 6 digit se-ekosistem): input lama jadi penampung nilai
   tersembunyi, selalu 6 kotak digit dibangun di atasnya saat
   modal dibuka — markup halaman/Ruang lama tetap cocok. Masuk,
   daftar, dan ulangi PIN tepat 6; PIN lama >6 digit tidak bisa
   dipakai masuk lagi dan harus reset PIN. */
function pinMaxDigits(_id: string) {
  return 6;
}
function pinBoxList(id: string) {
  return Array.from(
    document.querySelectorAll<HTMLInputElement>(`[data-pin-box="${id}"]`),
  );
}
function syncPinBoxes(id: string) {
  const input = loginInput(id);
  const wrap = input?.closest(".custom-password");
  if (!input || !wrap) return;
  let row = wrap.querySelector<HTMLElement>(".pin-boxes");
  if (!row) {
    row = document.createElement("div");
    row.className = "pin-boxes";
    row.setAttribute("role", "group");
    row.setAttribute(
      "aria-label",
      id === "login-modal-pin2" ? "Ulangi PIN" : "PIN Akun Kasol",
    );
    const toggle = wrap.querySelector(".custom-password-toggle");
    wrap.insertBefore(row, toggle);
    wrap.classList.add("pin-boxes-wrap");
    toggle?.classList.add("pin-boxes-toggle");
    input.classList.add("pin-value-hidden");
    input.setAttribute("aria-hidden", "true");
    input.tabIndex = -1;
  }
  const count = Math.min(
    pinMaxDigits(id),
    Math.max(6, input.value.length),
  );
  let boxes = pinBoxList(id);
  while (boxes.length < count) {
    const i = boxes.length;
    const box = document.createElement("input");
    box.className = "input pin-box";
    box.type = input.type;
    box.inputMode = "numeric";
    box.autocomplete = "off";
    box.setAttribute("autocorrect", "off");
    box.setAttribute("autocapitalize", "none");
    box.spellcheck = false;
    box.dataset.pinBox = id;
    box.dataset.pinIndex = String(i);
    box.id = `${id}-box-${i + 1}`;
    box.setAttribute(
      "aria-label",
      `${id === "login-modal-pin2" ? "Ulangi PIN" : "PIN"} digit ${i + 1}`,
    );
    row.appendChild(box);
    boxes = pinBoxList(id);
  }
  while (boxes.length > count) {
    boxes[boxes.length - 1].remove();
    boxes = pinBoxList(id);
  }
  boxes.forEach((box, i) => {
    box.value = input.value[i] ?? "";
    box.type = input.type;
  });
  const label = document.querySelector<HTMLLabelElement>(
    `label[for="${id}"]`,
  );
  if (label && boxes[0]) label.htmlFor = boxes[0].id;
}
/* Penanda tap celah antar kotak PIN modal terakhir: klik
   lanjutan yang targetnya tersnap penyesuaian sentuh Chromium
   ditelan sekali (lihat listener pointerdown + klik). */
let lastPinGapTap: { at: number; id: string; index: number } | null = null;
/* Field PIN modal yang celah antar kotaknya memuat titik ini,
   dicari dari KOORDINAT — bukan event.target. Penyesuaian
   sentuh Chromium bisa memilih target pointerdown di luar
   modal sama sekali (tombol .card-share kartu di belakang
   modal, temuan QA ronde 2 2027-01-01: modal Daftar Ulangi
   PIN 320px posisi gulir alami, 123 + tap celah + 456 jadi
   12456), jadi target tidak boleh menentukan field-nya.
   Koordinat pointerdown tetap persis titik tap.
   elementFromPoint pun tidak bisa jadi penentu tunggal di
   situs ini: ::after perluasan sentuh tombol kartu mewarisi
   z-index 90 aturan tooltip, jadi area hit tak terlihatnya
   melayang di atas backdrop modal (z 80) dan titik celah
   bisa terbaca .card-share walau modal yang terlihat teratas
   (terverifikasi Chromium 2027-01-01). Karena itu yang
   diperiksa tumpukan elementsFromPoint: isi pembungkus field
   harus ada di tumpukan titik itu (baris tidak terpotong
   gulir modal), dan tidak boleh ada penutup sungguhan di
   atasnya — elemen modal lain di luar pembungkus (mis.
   kepala modal sticky yang menimpa baris) atau overlay
   fixed/sticky. Elemen halaman biasa di belakang modal yang
   bocor ke atas tumpukan lewat ::after itu diabaikan: modal
   terbuka berarti tap di koordinat celahnya memang untuk
   modal. Modal tertutup dan field hidden (Ulangi PIN di tab
   Masuk) tidak pernah bereaksi. Tap kotak/mata sendiri bukan
   celah: dibiarkan apa adanya. */
function pinGapAtPoint(
  clientX: number,
  clientY: number,
): { id: string; index: number } | null {
  const backdrop = loginBackdrop();
  if (!backdrop || backdrop.hidden) return null;
  const stack = document.elementsFromPoint(clientX, clientY);
  for (const wrap of backdrop.querySelectorAll<HTMLElement>(
    ".pin-boxes-wrap",
  )) {
    const wrapIndex = stack.findIndex((el) => wrap.contains(el));
    if (wrapIndex < 0) continue;
    /* Pembungkus ini yang memuat titiknya; field lain tidak
       mungkin ikut memuatnya (pembungkus tidak bersarang). */
    const covered = stack.slice(0, wrapIndex).some((el) => {
      if (backdrop.contains(el)) return true;
      const position = getComputedStyle(el).position;
      return position === "fixed" || position === "sticky";
    });
    if (covered) return null;
    if (wrap.closest("[hidden]")) return null;
    if (
      typeof wrap.checkVisibility === "function" &&
      !wrap.checkVisibility()
    ) {
      return null;
    }
    const firstBox = wrap.querySelector<HTMLInputElement>("[data-pin-box]");
    const pinId = firstBox?.dataset.pinBox;
    const pinInput = pinId ? loginInput(pinId) : null;
    if (!pinId || !pinInput) return null;
    const boxes = pinBoxList(pinId);
    if (!boxes.length) return null;
    const rects = boxes.map((box) => box.getBoundingClientRect());
    const row = rects[0];
    if (row.width <= 0 || row.height <= 0) return null;
    const inRowY = clientY >= row.top && clientY <= row.bottom;
    const inBox = rects.some(
      (r) => clientX >= r.left && clientX <= r.right,
    );
    /* Area mata termasuk perluasan sentuh ::after inset -3px. */
    const eye = wrap
      .querySelector(".pin-boxes-toggle")
      ?.getBoundingClientRect();
    const inEye = Boolean(
      eye &&
        clientX >= eye.left - 3 &&
        clientX <= eye.right + 3 &&
        clientY >= eye.top - 3 &&
        clientY <= eye.bottom + 3,
    );
    const wrapRect = wrap.getBoundingClientRect();
    const inWrapX = clientX >= wrapRect.left && clientX <= wrapRect.right;
    if (!inRowY || inBox || inEye || !inWrapX) return null;
    return {
      id: pinId,
      index: Math.min(pinInput.value.length, boxes.length - 1),
    };
  }
  return null;
}
function focusPinBox(id: string, index: number) {
  const boxes = pinBoxList(id);
  const box = boxes[Math.max(0, Math.min(index, boxes.length - 1))];
  box?.focus({ preventScroll: true });
  // Kursor di akhir kotak, supaya ketikan berikutnya terbaca
  // sebagai digit baru di kotak ini.
  try {
    box?.setSelectionRange(box.value.length, box.value.length);
  } catch {
    /* abaikan */
  }
}
function writePinFrom(id: string, index: number, raw: string) {
  const input = loginInput(id);
  if (!input) return;
  const digits = raw.replace(/\D/g, "");
  if (!digits) {
    syncPinBoxes(id);
    return;
  }
  const max = pinMaxDigits(id);
  if (index + digits.length > max) {
    setLoginError(
      id === "login-modal-pin" && state.loginTab === "masuk"
        ? "PIN wajib tepat 6 digit angka. Kalau PIN lamamu lebih dari 6 digit, PIN itu tidak bisa dipakai masuk lagi — reset PIN lewat chat admin KasirSolo ya."
        : "PIN baru wajib tepat 6 digit angka.",
    );
  }
  const chars = input.value.split("");
  for (let k = 0; k < digits.length && index + k < max; k += 1) {
    chars[index + k] = digits[k];
  }
  input.value = chars.join("").slice(0, max);
  syncPinBoxes(id);
  focusPinBox(
    id,
    Math.min(index + digits.length, max - 1, Math.max(5, input.value.length - 1)),
  );
}
/* Klausul legal tab Daftar modal tampil hanya di tab Daftar. */
function refreshLoginConsent() {
  const wrap = document.getElementById("login-modal-consent-wrap");
  if (wrap) wrap.hidden = state.loginTab !== "daftar";
}
function setLoginTab(tab: "masuk" | "daftar") {
  state.loginTab = tab;
  const backdrop = loginBackdrop();
  if (!backdrop) return;
  backdrop
    .querySelectorAll<HTMLButtonElement>("[data-login-tab]")
    .forEach((btn) => {
      const on = btn.dataset.loginTab === tab;
      btn.classList.toggle("on", on);
      btn.setAttribute("aria-selected", String(on));
    });
  const nameWrap = document.getElementById("login-modal-name-wrap");
  if (nameWrap) nameWrap.hidden = tab !== "daftar";
  const pin2Wrap = document.getElementById("login-modal-pin2-wrap");
  if (pin2Wrap) pin2Wrap.hidden = tab !== "daftar";
  const pin = loginInput("login-modal-pin");
  if (pin) {
    pin.maxLength = 6;
    pin.autocomplete = tab === "daftar" ? "new-password" : "current-password";
    pin.value = pin.value.replace(/\D/g, "").slice(0, pin.maxLength);
  }
  const pinLabel = document.querySelector<HTMLLabelElement>(
    'label[for="login-modal-pin"], label[for="login-modal-pin-box-1"]',
  );
  if (pinLabel) {
    pinLabel.textContent =
      tab === "daftar" ? "PIN baru 6 digit" : "PIN 6 digit";
  }
  syncPinBoxes("login-modal-pin");
  syncPinBoxes("login-modal-pin2");
  const submit = document.getElementById(
    "login-modal-submit",
  ) as HTMLButtonElement | null;
  if (submit && !state.loginBusy) {
    submit.textContent = tab === "masuk" ? "Masuk →" : "Daftar & Masuk →";
  }
  const hint = document.getElementById("login-modal-hint");
  if (hint) {
    hint.textContent =
      tab === "masuk"
        ? "Belum punya akun? Pindah ke tab Daftar. PIN lama lebih dari 6 digit tidak bisa dipakai masuk lagi — reset PIN lewat chat admin KasirSolo. Lupa PIN? Hubungi admin KasirSolo."
        : "Sudah punya Akun Kasol? Pindah ke tab Masuk.";
  }
  setLoginError("");
  refreshLoginConsent();
}

/* ---- Verifikasi keamanan Turnstile modal masuk ----
   Pola sama dengan island auth.tsx: token sekali pakai dikirim
   ke account-login satu pintu; widget gagal dimuat (hostname
   preview/webview) tidak mengunci modal selama CAPTCHA server
   belum aktif. Site key publik widget "Kasol Login". */
const TURNSTILE_SITE_KEY =
  ((import.meta as { env?: Record<string, string | undefined> }).env
    ?.PUBLIC_TURNSTILE_SITE_KEY ?? ""
  ).trim() || "0x4AAAAAAHMLEx1Nnl00UQEo";

type TurnstileApi = {
  render(el: HTMLElement, options: Record<string, unknown>): string;
  reset(widgetId?: string): void;
};
function turnstileApi(): TurnstileApi | null {
  return (
    (window as unknown as { turnstile?: TurnstileApi }).turnstile ?? null
  );
}
function setTurnstileNote() {
  const note = document.getElementById("login-modal-turnstile-note");
  if (!note) return;
  note.textContent =
    state.turnstileStatus === "memuat"
      ? "Menyiapkan verifikasi keamanan…"
      : state.turnstileStatus === "gagal"
        ? "Kotak verifikasi tidak bisa dimuat di alamat ini. Kamu tetap bisa mencoba masuk; kalau ditolak, buka halaman ini di browser biasa ya."
        : "Verifikasi keamanan siap.";
}
function renderLoginTurnstile() {
  const api = turnstileApi();
  const box = document.getElementById("login-modal-turnstile");
  if (!api || !box || state.turnstileWidgetId) return;
  state.turnstileWidgetId = api.render(box, {
    sitekey: TURNSTILE_SITE_KEY,
    language: "id",
    /* flexible min 300px; modal HP kecil memakai compact. */
    size: box.clientWidth > 0 && box.clientWidth < 300 ? "compact" : "flexible",
    callback: (value: string) => {
      state.turnstileErrorRetried = false;
      state.turnstileToken = value;
      state.turnstileStatus = "siap";
      setTurnstileNote();
    },
    "expired-callback": () => {
      state.turnstileToken = "";
      state.turnstileStatus = "memuat";
      setTurnstileNote();
    },
    "error-callback": () => {
      state.turnstileToken = "";
      if (!state.turnstileErrorRetried && state.turnstileWidgetId) {
        state.turnstileErrorRetried = true;
        state.turnstileStatus = "memuat";
        window.setTimeout(() => {
          try {
            turnstileApi()?.reset(state.turnstileWidgetId ?? undefined);
          } catch {
            state.turnstileStatus = "gagal";
            setTurnstileNote();
          }
        }, 1500);
      } else {
        state.turnstileStatus = "gagal";
      }
      setTurnstileNote();
      return true;
    },
  });
}
function ensureLoginTurnstile() {
  setTurnstileNote();
  if (turnstileApi()) {
    renderLoginTurnstile();
    return;
  }
  const existing = document.querySelector(
    'script[src*="challenges.cloudflare.com/turnstile"]',
  );
  if (existing) {
    /* Script yang sama sedang dimuat island auth di halaman ini:
       tunggu sampai API-nya siap, jangan menyerah diam-diam. */
    const mulai = Date.now();
    const tunggu = window.setInterval(() => {
      if (turnstileApi()) {
        window.clearInterval(tunggu);
        renderLoginTurnstile();
      } else if (Date.now() - mulai > 12000) {
        window.clearInterval(tunggu);
        state.turnstileStatus = "gagal";
        setTurnstileNote();
      }
    }, 250);
    return;
  }
  const script = document.createElement("script");
  script.src =
    "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
  script.async = true;
  script.defer = true;
  const timer = window.setTimeout(() => {
    state.turnstileToken = "";
    state.turnstileStatus = "gagal";
    setTurnstileNote();
  }, 12000);
  script.onload = () => {
    window.clearTimeout(timer);
    renderLoginTurnstile();
  };
  script.onerror = () => {
    window.clearTimeout(timer);
    state.turnstileToken = "";
    state.turnstileStatus = "gagal";
    setTurnstileNote();
    script.remove();
  };
  document.head.appendChild(script);
}
/* Token terpakai satu percobaan: buang + ambil yang segar. */
function resetLoginTurnstile() {
  state.turnstileToken = "";
  const api = turnstileApi();
  if (api && state.turnstileWidgetId) {
    state.turnstileStatus = "memuat";
    try {
      api.reset(state.turnstileWidgetId);
    } catch {
      state.turnstileStatus = "gagal";
    }
    setTurnstileNote();
  }
}

function openLoginModal(
  action: "share" | "favorite",
  btn: HTMLButtonElement,
) {
  const backdrop = loginBackdrop();
  if (!backdrop) return;
  state.pendingLogin = { action, btn };
  const title =
    action === "share"
      ? (btn.dataset.shareTitle ?? "")
      : (btn.dataset.favoriteTitle ?? "");
  const desc = document.getElementById("login-modal-desc");
  if (desc) {
    desc.textContent =
      action === "share"
        ? `Bagikan membawa kode referralmu, jadi masuk dulu ya. Sesudah masuk, bagikan${title ? ` “${title}”` : ""} langsung dilanjutkan di halaman ini.`
        : `Favorit tersimpan di Akun Kasolmu, jadi masuk dulu ya. Sesudah masuk${title ? `, “${title}”` : ""} langsung ditambahkan ke favorit.`;
  }
  setLoginTab("masuk");
  state.lastFocused = document.activeElement as HTMLElement | null;
  backdrop.hidden = false;
  ensureLoginTurnstile();
  state.prevOverflow = document.body.style.overflow;
  document.body.style.overflow = "hidden";
  hideToast();
  loginInput("login-modal-wa")?.focus({ preventScroll: true });
}
function closeLoginModal(clearPending = true) {
  const backdrop = loginBackdrop();
  if (!backdrop || backdrop.hidden) return;
  backdrop.hidden = true;
  document.body.style.overflow = state.prevOverflow;
  if (clearPending) state.pendingLogin = null;
  const pin = loginInput("login-modal-pin");
  if (pin) pin.value = "";
  const pin2 = loginInput("login-modal-pin2");
  if (pin2) pin2.value = "";
  syncPinBoxes("login-modal-pin");
  syncPinBoxes("login-modal-pin2");
  setLoginError("");
  if (state.lastFocused && document.contains(state.lastFocused)) {
    state.lastFocused.focus({ preventScroll: true });
  }
  state.lastFocused = null;
}

/** 08xx / 8xx / +62xx → 62xx; null bila tidak masuk akal (api.ts normWa). */
function normWa(input: string): string | null {
  let v = input.replace(/\D/g, "");
  if (v.startsWith("0")) v = `62${v.slice(1)}`;
  else if (v.startsWith("8")) v = `62${v}`;
  if (!/^62\d{8,13}$/.test(v)) return null;
  return v;
}

/* Sesi hasil masuk modal disimpan kunci yang sama + diterbitkan
   ke jembatan window, tombol akun header ikut diperbarui. */
function simpanSesiModal(data: Record<string, any>): boolean {
  if (typeof data.access_token !== "string") return false;
  const expiresIn =
    typeof data.expires_in === "number" ? data.expires_in : 3600;
  const stored = {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    token_type:
      typeof data.token_type === "string" ? data.token_type : "bearer",
    expires_in: expiresIn,
    expires_at:
      typeof data.expires_at === "number"
        ? data.expires_at
        : Math.floor(Date.now() / 1000) + expiresIn,
    user: data.user,
  };
  try {
    localStorage.setItem("idebisnis-kasol-auth", JSON.stringify(stored));
  } catch {
    /* storage tak tersedia: sesi hidup di memori halaman ini */
  }
  const w = window as unknown as { __idebisnisSessionJwt?: string };
  w.__idebisnisSessionJwt = stored.access_token;
  window.dispatchEvent(new CustomEvent("idebisnis:session"));
  document.querySelectorAll("[data-account-cta]").forEach((a) => {
    a.setAttribute("aria-label", "Blueprint Saya — Akun Kasol");
    a.querySelectorAll("span").forEach((span) => {
      span.textContent = "Blueprint Saya";
    });
  });
  return true;
}

/* Masuk WA+PIN satu pintu lewat account-login (lockout +
   token Turnstile diteruskan ke Supabase Auth), pola kasolLogin
   api.ts. Tanpa token tetap jalan selama CAPTCHA belum aktif.
   Fallback grant langsung HANYA bila account-login 404 (token
   belum terpakai) atau Edge tak terjangkau tanpa token; token
   sekali pakai tidak pernah dikirim ulang. */
async function loginWithWaPin(
  wa: string,
  pin: string,
  captchaToken?: string,
): Promise<void> {
  const { base, anon } = supabaseConfig();
  if (!base || !anon) {
    throw new Error(
      "Layanan akun belum tersambung di alamat ini. Coba lagi sebentar ya.",
    );
  }
  const viaEdge = await sbPost("/functions/v1/account-login", {
    wa,
    pin,
    ...(captchaToken ? { captchaToken } : {}),
  }).catch(() => null);
  if (viaEdge?.data.ok === true && simpanSesiModal(viaEdge.data)) return;
  if (viaEdge && viaEdge.status !== 404) {
    const code = String(viaEdge.data.code ?? "");
    if (code === "locked" || code === "rate_limited" || viaEdge.status === 429) {
      const menit = Math.max(
        1,
        Math.ceil(Number(viaEdge.data.retry_after_sec || 60) / 60),
      );
      throw new Error(
        `Terlalu banyak percobaan masuk. Coba lagi sekitar ${menit} menit ya.`,
      );
    }
    if (code === "captcha_failed") {
      throw new Error(
        String(viaEdge.data.reason ?? "").trim() ||
          "Verifikasi keamanan gagal atau sudah kedaluwarsa. Tunggu kotak verifikasi selesai, lalu coba masuk lagi ya.",
      );
    }
    if (code === "origin_not_allowed") {
      throw new Error(
        "Alamat web ini belum diizinkan untuk Akun Kasol. Hubungi admin KasirSolo ya.",
      );
    }
    if (code === "pin_reset_required") {
      throw new Error(
        String(viaEdge.data.reason ?? "").trim() ||
          "PIN wajib tepat 6 digit angka. Reset PIN lewat chat admin KasirSolo ya.",
      );
    }
    if (code === "invalid_credentials") {
      throw new Error("Nomor WhatsApp atau PIN tidak valid.");
    }
    throw new Error("Gagal masuk. Periksa koneksimu lalu coba lagi ya.");
  }
  if (!viaEdge) {
    /* Edge tidak menjawab: jangan jatuh ke grant langsung
       (melewati lockout); cadangan hanya untuk 404. */
    throw new Error("Gagal masuk. Periksa koneksimu lalu coba lagi ya.");
  }
  let status = 0;
  let captchaDitolak = false;
  const maksPercobaan = captchaToken ? 1 : 3;
  for (let attempt = 0; attempt < maksPercobaan; attempt++) {
    try {
      const res = await fetch(`${base}/auth/v1/token?grant_type=password`, {
        method: "POST",
        headers: {
          apikey: anon,
          Authorization: `Bearer ${anon}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: `${wa}@accounts.kasirsolo.local`,
          password: pin,
          ...(captchaToken
            ? { gotrue_meta_security: { captcha_token: captchaToken } }
            : {}),
        }),
        mode: "cors",
        credentials: "omit",
        cache: "no-store",
      });
      const data = (await res.json().catch(() => ({}))) as Record<
        string,
        any
      >;
      status = res.status;
      if (res.ok && simpanSesiModal(data)) return;
      if (
        /captcha/i.test(
          [data.msg, data.message, data.error_description, data.error_code]
            .filter((v) => typeof v === "string")
            .join(" "),
        )
      ) {
        captchaDitolak = true;
        break;
      }
      if (res.status < 500) break;
    } catch {
      status = 0;
    }
    if (attempt < maksPercobaan - 1) {
      await new Promise((resolve) =>
        window.setTimeout(resolve, 800 * (attempt + 1)),
      );
    }
  }
  if (captchaDitolak) {
    throw new Error(
      "Verifikasi keamanan gagal atau sudah kedaluwarsa. Tunggu kotak verifikasi selesai, lalu coba masuk lagi ya.",
    );
  }
  if (status === 429) {
    throw new Error(
      "Terlalu banyak percobaan masuk. Tunggu sebentar lalu coba lagi ya.",
    );
  }
  if (status === 400 || status === 401 || status === 422) {
    throw new Error("Nomor WhatsApp atau PIN tidak valid.");
  }
  throw new Error("Gagal masuk. Periksa koneksimu lalu coba lagi ya.");
}

async function submitLoginModal() {
  if (state.loginBusy) return;
  const tab = state.loginTab;
  const name = (loginInput("login-modal-name")?.value ?? "").trim();
  const waRaw = loginInput("login-modal-wa")?.value ?? "";
  const pin = loginInput("login-modal-pin")?.value ?? "";
  const pin2 = loginInput("login-modal-pin2")?.value ?? "";
  if (tab === "daftar" && name.length < 2) {
    return setLoginError("Isi nama lengkapmu dulu.");
  }
  if (waRaw.replace(/\D/g, "").length < 9) {
    return setLoginError("Nomor WhatsApp minimal 9 digit.");
  }
  const wa = normWa(waRaw);
  if (!wa) return setLoginError("Nomor WhatsApp nggak valid.");
  if (tab === "daftar" && !/^\d{6}$/.test(pin)) {
    return setLoginError("PIN baru wajib tepat 6 digit angka.");
  }
  if (tab === "masuk" && !/^\d{6}$/.test(pin)) {
    return setLoginError(
      "PIN wajib tepat 6 digit angka. Kalau PIN lamamu lebih dari 6 digit, PIN itu tidak bisa dipakai masuk lagi — reset PIN lewat chat admin KasirSolo ya.",
    );
  }
  if (tab === "daftar" && pin !== pin2) {
    return setLoginError("Ulangi PIN-nya belum sama.");
  }
  if (state.turnstileStatus === "memuat") {
    return setLoginError(
      "Verifikasi keamanan lagi disiapkan. Tunggu kotak verifikasi selesai, lalu tekan tombolnya lagi ya.",
    );
  }
  setLoginError("");
  state.loginBusy = true;
  const submit = document.getElementById(
    "login-modal-submit",
  ) as HTMLButtonElement | null;
  if (submit) {
    submit.disabled = true;
    submit.textContent = "Memproses…";
  }
  try {
    if (tab === "daftar") {
      const registered = await sbPost("/functions/v1/account-register", {
        wa,
        pin,
        nama: name,
      });
      if (registered.data.ok !== true) {
        const code = String(registered.data.code ?? "");
        if (code === "already_registered" || code === "auth_rejected") {
          setLoginTab("masuk");
          throw new Error("Nomor ini sudah punya Akun Kasol. Coba masuk ya.");
        }
        if (code === "origin_not_allowed") {
          throw new Error(
            "Alamat web ini belum diizinkan untuk Akun Kasol. Hubungi admin KasirSolo ya.",
          );
        }
        if (code === "rate_limited") {
          throw new Error(
            "Terlalu banyak percobaan daftar. Tunggu beberapa menit lalu coba lagi ya.",
          );
        }
        if (code === "invalid_wa") {
          throw new Error("Nomor WhatsApp nggak valid.");
        }
        if (code === "invalid_nama") {
          throw new Error("Nama minimal 2 huruf.");
        }
        if (code === "invalid_pin") {
          throw new Error("PIN baru wajib tepat 6 digit angka.");
        }
        if (code === "weak_pin") {
          throw new Error(
            "PIN itu terlalu mudah ditebak. Pilih 6 digit lain yang tidak berurutan atau berulang ya.",
          );
        }
        throw new Error("Pendaftaran gagal. Coba lagi sebentar.");
      }
      try {
        await loginWithWaPin(wa, pin, state.turnstileToken || undefined);
      } catch (e) {
        setLoginTab("masuk");
        const sebab = e instanceof Error ? e.message : "";
        throw new Error(
          /verifikasi keamanan/i.test(sebab)
            ? "Akun Kasol berhasil dibuat, tapi masuk otomatis gagal karena verifikasi keamanan. Coba masuk manual ya."
            : "Akun Kasol berhasil dibuat, tapi masuk otomatis gagal. Coba masuk manual ya.",
        );
      }
    } else {
      await loginWithWaPin(wa, pin, state.turnstileToken || undefined);
    }
  } catch (e) {
    setLoginError(
      e instanceof Error ? e.message : "Gagal masuk. Coba lagi.",
    );
    return;
  } finally {
    /* Token terpakai percobaan ini: ambil yang segar. */
    resetLoginTurnstile();
    state.loginBusy = false;
    if (submit) {
      submit.disabled = false;
      submit.textContent =
        state.loginTab === "masuk" ? "Masuk →" : "Daftar & Masuk →";
    }
  }
  /* Berhasil masuk: tutup modal, lalu lanjutkan aksi yang tadi
     diklik di halaman yang sama. */
  const pending = state.pendingLogin;
  state.pendingLogin = null;
  closeLoginModal(false);
  showToast("Berhasil masuk dengan Akun Kasolmu.", 3000);
  void loadFavorites();
  void loadOwnCode();
  if (!pending || !pending.btn.isConnected) return;
  if (pending.action === "share") {
    void handleShare(pending.btn);
  } else {
    const slug = pending.btn.dataset.favoriteToggle ?? "";
    await loadFavorites();
    if (state.favorites.has(slug)) {
      syncFavs();
      showToast("Blueprint ini sudah ada di favorit akunmu.");
    } else {
      void handleFavorite(pending.btn);
    }
  }
}

/* ---- Modal bagikan custom (fallback yang selalu bekerja) ---- */
function shareBackdrop() {
  return document.getElementById("share-backdrop");
}
function openShareModal() {
  const share = state.share;
  const backdrop = shareBackdrop();
  if (!share || !backdrop) return;
  const titleEl = document.getElementById("share-title");
  if (titleEl) titleEl.textContent = `Bagikan ${share.title}`;
  const linkEl = document.getElementById("share-link");
  if (linkEl) linkEl.textContent = share.url;
  const text = encodeURIComponent(
    `Blueprint ${share.title} — Ide Bisnis by KasirSolo`,
  );
  const url = encodeURIComponent(share.url);
  const hrefs: Record<string, string> = {
    wa: `https://wa.me/?text=${text}%0A${url}`,
    tg: `https://t.me/share/url?url=${url}&text=${text}`,
    fb: `https://www.facebook.com/sharer/sharer.php?u=${url}`,
    x: `https://twitter.com/intent/tweet?text=${text}&url=${url}`,
  };
  backdrop
    .querySelectorAll<HTMLAnchorElement>("[data-share-channel]")
    .forEach((a) => {
      const href = hrefs[a.dataset.shareChannel ?? ""];
      if (href) a.href = href;
    });
  const copyLabel = backdrop.querySelector("[data-share-copy-label]");
  if (copyLabel) copyLabel.textContent = "Salin Tautan";
  state.lastFocused = document.activeElement as HTMLElement | null;
  backdrop.hidden = false;
  state.prevOverflow = document.body.style.overflow;
  document.body.style.overflow = "hidden";
  hideToast();
  backdrop
    .querySelector<HTMLButtonElement>("[data-share-copy]")
    ?.focus({ preventScroll: true });
}
function closeShareModal() {
  const backdrop = shareBackdrop();
  if (!backdrop || backdrop.hidden) return;
  backdrop.hidden = true;
  document.body.style.overflow = state.prevOverflow;
  if (state.lastFocused && document.contains(state.lastFocused)) {
    state.lastFocused.focus({ preventScroll: true });
  }
  state.lastFocused = null;
}
function markShared(channel: "perangkat" | "salin") {
  const share = state.share;
  if (!share || share.recorded) return;
  share.recorded = true;
  recordShare(share.slug, channel);
  share.btn?.classList.add("on");
}
async function copyShareLink(): Promise<boolean> {
  const share = state.share;
  if (!share) return false;
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(share.url);
      return true;
    } catch {
      /* clipboard ditolak webview: jatuh ke cara lama di bawah */
    }
  }
  /* Cara lama: textarea sementara + execCommand. Di sebagian
     webview ini satu-satunya jalur salin yang diizinkan. */
  try {
    const ta = document.createElement("textarea");
    ta.value = share.url;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, ta.value.length);
    const ok = document.execCommand("copy");
    ta.remove();
    if (ok) return true;
  } catch {}
  /* Terakhir: pilih teks tautan di modal supaya pengguna bisa
     menyalin manual dengan tekan-lama / Ctrl+C. */
  const linkEl = document.getElementById("share-link");
  if (linkEl) {
    const range = document.createRange();
    range.selectNodeContents(linkEl);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
    linkEl.focus({ preventScroll: true });
  }
  return false;
}

async function handleShare(shareBtn: HTMLButtonElement) {
  if (shareBtn.dataset.shareBusy) {
    /* Klik ulang saat bagikan sebelumnya masih menggantung
       (lembar perangkat tidak kunjung tampil di webview):
       buka modal custom dengan tautan yang sudah disiapkan,
       jangan diam. */
    if (state.share && state.shareBusyStale) {
      openShareModal();
    }
    return;
  }
  shareBtn.dataset.shareBusy = "1";
  state.shareBusyStale = false;
  /* Timer, bukan selisih Date.now() (bisa membeku di webview). */
  window.setTimeout(() => {
    state.shareBusyStale = true;
  }, 1200);
  shareBtn.setAttribute("aria-busy", "true");
  /* Umpan balik seketika sejak klik pertama. Belum ada sesi:
     katakan terus terang harus masuk dulu (bagikan membawa
     kode referral sendiri), jangan toast "menyiapkan kode
     referralmu" yang menyesatkan pengguna belum login.
     Sesi yang sedang dipulihkan island tetap ditunggu
     sebentar; bila tiba, bagikan lanjut seperti biasa. */
  if (sessionJwt()) {
    showToast("Menyiapkan tautan berkode referralmu…", 6000);
  } else {
    showToast("Masuk dulu ya — bagikan membawa kode referralmu.", 4000);
  }
  const jwt = await waitForSessionJwt();
  if (!jwt) {
    delete shareBtn.dataset.shareBusy;
    shareBtn.removeAttribute("aria-busy");
    /* Modal login di atas halaman aktif; sesudah masuk bagikan
       blueprint ini dilanjutkan (submitLoginModal). */
    openLoginModal("share", shareBtn);
    return;
  }
  showToast("Menyiapkan tautan berkode referralmu…", 6000);
  try {
    const slug = shareBtn.dataset.share ?? "";
    const code = await loadOwnCode();
    if (!code) {
      showToast(
        "Kode referralmu belum terbaca, jadi tautan belum dibagikan. Coba lagi sebentar ya.",
      );
      return;
    }
    const url = `https://idebisnis.kasirsolo.com/blueprint/${slug}/?ref=${encodeURIComponent(code)}`;
    const title = shareBtn.dataset.shareTitle ?? slug;
    state.share = { slug, title, url, btn: shareBtn, recorded: false };
    const shareData = {
      title: `Blueprint ${title} — Ide Bisnis by KasirSolo`,
      url,
    };
    if (
      typeof navigator.share === "function" &&
      (typeof navigator.canShare !== "function" ||
        navigator.canShare(shareData))
    ) {
      try {
        await navigator.share(shareData);
        markShared("perangkat");
        hideToast();
        return;
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          hideToast();
          return;
        }
        /* Izin web-share ditolak pembungkus / aktivasi hilang:
           modal custom di bawah yang mengambil alih. */
      }
    }
    openShareModal();
  } finally {
    delete shareBtn.dataset.shareBusy;
    shareBtn.removeAttribute("aria-busy");
  }
}

async function handleFavorite(favBtn: HTMLButtonElement) {
  const slug = favBtn.dataset.favoriteToggle ?? "";
  if (!sessionJwt()) {
    showToast("Masuk dulu ya — favorit tersimpan di Akun Kasolmu.", 4000);
  }
  const jwt = await waitForSessionJwt();
  if (!jwt) {
    /* Pola sama dengan Bagikan: modal login di halaman aktif,
       sesudah masuk favoritnya langsung ditambahkan. */
    openLoginModal("favorite", favBtn);
    return;
  }
  const next = !state.favorites.has(slug);
  favBtn.disabled = true;
  try {
    const { status, data } = await sbPost(
      "/functions/v1/ide-bisnis-learning",
      {
        action: "toggle_favorite",
        blueprint_key: await keyForSlug(slug),
        favorite: next,
      },
      jwt,
    );
    if (status < 200 || status >= 300 || data.ok === false) {
      throw new Error(String(data.code ?? status));
    }
    if (Array.isArray(data.favorites)) applyServerFavorites(data.favorites);
    else {
      if (next) state.favorites.add(slug);
      else state.favorites.delete(slug);
      syncFavs();
    }
    showToast(
      next
        ? "Ditambahkan ke favorit akunmu."
        : "Dihapus dari favorit akunmu.",
    );
  } catch {
    showToast("Favorit gagal disimpan ke akunmu. Coba lagi sebentar ya.");
  } finally {
    favBtn.disabled = false;
  }
}

/* Handler dipasang SEKALI per dokumen (singleton di atas);
   eksekusi ulang script sesudah pindah halaman di ruang
   preview hanya menyinkronkan keadaan ke DOM baru. */
const alreadyRegistered = Boolean(
  (win as unknown as { __idebisnisCardActionsReady?: boolean })
    .__idebisnisCardActionsReady,
);
if (!alreadyRegistered) {
  (win as unknown as { __idebisnisCardActionsReady?: boolean })
    .__idebisnisCardActionsReady = true;
  /* Tap celah antar kotak PIN modal: field dicari dari
     KOORDINAT pointerdown (pinGapAtPoint), bukan target —
     target bisa tersnap penyesuaian sentuh Chromium ke kotak
     terdekat, mata, bahkan tombol kartu di belakang modal,
     dan handler berbasis target tidak pernah jalan di HP
     sehingga digit berikutnya menimpa kotak yang salah
     diam-diam (temuan QA 2027-01-01). preventDefault menahan
     event mouse lanjutan supaya fokus tidak digeser lagi ke
     kotak hasil snap; klik lanjutannya ditelan penanda di
     listener klik. Tap bukan celah membersihkan penanda,
     jadi klik tap asli berikutnya tidak ikut tertelan. */
  document.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary) return;
    if (event.pointerType === "mouse" && event.button !== 0) {
      lastPinGapTap = null;
      return;
    }
    const gap = pinGapAtPoint(event.clientX, event.clientY);
    if (!gap) {
      lastPinGapTap = null;
      return;
    }
    event.preventDefault();
    lastPinGapTap = { at: Date.now(), id: gap.id, index: gap.index };
    focusPinBox(gap.id, gap.index);
  });
  document.addEventListener("click", (event) => {
    const target = event.target as HTMLElement;
    /* Klik lanjutan dari tap celah tidak boleh menggeser
       fokus, menoggle mata, atau menjalankan tombol hasil
       snap di belakang modal (.card-share). Target/koordinat
       klik sama-sama bisa tersnap, jadi penentu adalah
       penanda: penanda hanya hidup bila tidak ada pointerdown
       lain di antaranya (pointerdown tap asli berikutnya
       membersihkannya), maka klik pointer pertama sesudah
       tap celah adalah klik lanjutannya. Klik keyboard
       (detail 0) bukan klik lanjutan: dibiarkan jalan. */
    if (lastPinGapTap) {
      const gap = lastPinGapTap;
      lastPinGapTap = null;
      if (event.detail > 0 && Date.now() - gap.at <= 700) {
        event.preventDefault();
        event.stopPropagation();
        if (document.activeElement !== pinBoxList(gap.id)[gap.index]) {
          focusPinBox(gap.id, gap.index);
        }
        return;
      }
    }
    /* Modal login Bagikan/Favorit: tutup, tab Masuk/Daftar, dan
       tombol tampil/sembunyi PIN. */
    if (target.closest("[data-login-close]") || target === loginBackdrop()) {
      closeLoginModal();
      return;
    }
    const loginTabBtn = target.closest<HTMLButtonElement>("[data-login-tab]");
    if (loginTabBtn) {
      setLoginTab(loginTabBtn.dataset.loginTab === "daftar" ? "daftar" : "masuk");
      return;
    }
    const pinToggle = target.closest<HTMLButtonElement>(
      "[data-login-pin-toggle]",
    );
    if (pinToggle) {
      const input = loginInput(pinToggle.dataset.loginPinToggle ?? "");
      if (input) {
        const visible = input.type === "password";
        input.type = visible ? "text" : "password";
        pinToggle.setAttribute("aria-pressed", String(visible));
        pinToggle.dataset.tooltip = visible ? "Sembunyikan" : "Tampilkan";
        const label =
          input.id === "login-modal-pin2" ? "Ulangi PIN" : "PIN 6 digit";
        pinToggle.setAttribute(
          "aria-label",
          visible ? `Sembunyikan ${label}` : `Tampilkan ${label}`,
        );
        pinBoxList(input.id).forEach((box) => {
          box.type = input.type;
        });
        const boxes = pinBoxList(input.id);
        if (boxes.length) {
          focusPinBox(
            input.id,
            Math.min(input.value.length, boxes.length - 1),
          );
        } else {
          input.focus({ preventScroll: true });
        }
      }
      return;
    }
    if (target.closest("[data-card-toast-close]")) {
      hideToast();
      return;
    }
    if (target.closest("[data-share-close]")) {
      closeShareModal();
      return;
    }
    if (target === shareBackdrop()) {
      closeShareModal();
      return;
    }
    if (target.closest("[data-share-copy]")) {
      void copyShareLink().then((ok) => {
        if (ok) {
          markShared("salin");
          const label = document.querySelector("[data-share-copy-label]");
          if (label) label.textContent = "Tersalin ✓";
          showToast("Tautan blueprint berkode referralmu disalin.");
        } else {
          showToast(
            "Tautan sudah dipilih — salin manual dengan tekan-lama atau Ctrl+C ya.",
            5000,
          );
        }
      });
      return;
    }
    if (target.closest("[data-share-channel]")) {
      markShared("perangkat");
      return;
    }
    const favBtn = target.closest<HTMLButtonElement>(
      "[data-favorite-toggle]",
    );
    if (favBtn) {
      void handleFavorite(favBtn);
      return;
    }
    const shareBtn = target.closest<HTMLButtonElement>("[data-share]");
    if (shareBtn) {
      void handleShare(shareBtn);
      return;
    }
    /* Klik kartu (di luar tombol/tautan) membuka detail. */
    if (target.closest("button, a")) return;
    const card = target.closest<HTMLElement>("[data-blueprint-card]");
    if (card?.dataset.slug) {
      window.location.href = `/blueprint/${card.dataset.slug}/`;
    }
  });
  document.addEventListener("keydown", (e) => {
    const box = e.target as HTMLInputElement;
    if (box.dataset?.pinBox) {
      const id = box.dataset.pinBox;
      const index = Number(box.dataset.pinIndex ?? 0);
      const input = loginInput(id);
      if (e.key === "Backspace" && input) {
        e.preventDefault();
        if (input.value[index]) {
          input.value =
            input.value.slice(0, index) + input.value.slice(index + 1);
          syncPinBoxes(id);
          focusPinBox(id, index);
        } else if (index > 0) {
          input.value =
            input.value.slice(0, index - 1) + input.value.slice(index);
          syncPinBoxes(id);
          focusPinBox(id, index - 1);
        }
        return;
      }
      if (e.key === "ArrowLeft" && index > 0) {
        e.preventDefault();
        focusPinBox(id, index - 1);
        return;
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        focusPinBox(id, index + 1);
        return;
      }
    }
    if (e.key !== "Escape") return;
    const login = loginBackdrop();
    if (login && !login.hidden) {
      closeLoginModal();
      return;
    }
    const backdrop = shareBackdrop();
    if (backdrop && !backdrop.hidden) closeShareModal();
  });
  /* Submit form modal login + PIN hanya digit (pola PinField
     gerbang island). */
  document.addEventListener("submit", (e) => {
    const form = e.target as HTMLElement;
    if (form.id !== "login-modal-form") return;
    e.preventDefault();
    void submitLoginModal();
  });
  document.addEventListener("paste", (e) => {
    const box = e.target as HTMLInputElement;
    if (!box.dataset?.pinBox) return;
    e.preventDefault();
    writePinFrom(
      box.dataset.pinBox,
      Number(box.dataset.pinIndex ?? 0),
      e.clipboardData?.getData("text") ?? "",
    );
  });
  document.addEventListener("input", (e) => {
    const input = e.target as HTMLInputElement;
    if (input.dataset?.pinBox) {
      writePinFrom(
        input.dataset.pinBox,
        Number(input.dataset.pinIndex ?? 0),
        input.value,
      );
      return;
    }
    if (input.id !== "login-modal-pin" && input.id !== "login-modal-pin2") {
      return;
    }
    const max = 6;
    if (input.value.replace(/\D/g, "").length > max) {
      setLoginError(
        input.id === "login-modal-pin" && state.loginTab === "masuk"
          ? "PIN wajib tepat 6 digit angka. Kalau PIN lamamu lebih dari 6 digit, PIN itu tidak bisa dipakai masuk lagi — reset PIN lewat chat admin KasirSolo ya."
          : "PIN baru wajib tepat 6 digit angka.",
      );
    }
    const digits = input.value.replace(/\D/g, "").slice(0, max);
    if (input.value !== digits) input.value = digits;
  });
  /* Sesi island tiba/berganti sesudah script ini jalan (login
     di dashboard, token refresh, keluar): favorit + kode
     referral sendiri dimuat ulang dari sesi yang baru. */
  window.addEventListener("idebisnis:session", () => {
    void loadFavorites();
    void loadOwnCode();
  });
}

void loadFavorites();
void loadOwnCode();
syncFavs();
