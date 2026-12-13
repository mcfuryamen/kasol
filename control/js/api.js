/**
 * Client helper — control/js/api.js
 * =============================================================================
 * Penggantiakses langsung ke Supabase REST / Edge Function dari browser.
 * Semua request dialihkan ke Vercel Serverless Proxy `/api/rest` yang memegang
 * SERVICE_ROLE_KEY server-side. Browser TIDAK pernah memegang service key.
 *
 * AUTH (fix #C2 — audit 2026-08-23):
 *   Sebelumnya: ADMIN_API_KEY diekspos ke browser sebagai `window.SUPABASE_ADMIN_KEY`
 *     dan dikirim via header `x-admin-key` pada setiap request — siapa pun yang
 *     membuka DevTools bisa mencuri kunci ini.
 *   Sekarang:  browser mengambil session token pendek (time-limited, 24 jam)
 *     via GET /api/token (digate cookie login HttpOnly). Token HANYA di memori
 *     tab ini — tidak pernah ke localStorage/sessionStorage; sisa token lama
 *     di storage dibersihkan saat modul dimuat. Reload = ambil token baru
 *     memakai cookie HttpOnly yang sama.
 *
 * Hasil: { ok, status, data, text }
 *   - data : JSON parsed (null kalau respons kosong / bukan JSON)
 *   - text : body mentah kalau bukan JSON
 * =============================================================================
 */

// Kunci lama — hanya untuk dibersihkan, tidak pernah ditulis lagi.
const LEGACY_TOKEN_KEYS = ['kasirsolo:session_token', 'kasirsolo:session_expires_at'];
const TOKEN_REFRESH_BUFFER_MS = 5 * 60 * 1000; // refresh 5 menit sebelum expire
const MAX_REFRESH_RETRIES = 2;

let currentToken    = null; // memori saja
let currentExpiresAt = 0;
let refreshInFlight = false;

// ── Session token helpers ──────────────────────────────────────────────────────

/** Hapus sisa token versi lama dari local/sessionStorage. */
function clearLegacyTokenStorage() {
  for (const api of ['localStorage', 'sessionStorage']) {
    try {
      const store = typeof window !== 'undefined' && window[api];
      if (store) for (const key of LEGACY_TOKEN_KEYS) store.removeItem(key);
    } catch { /* storage tidak tersedia */ }
  }
}

/** Lupakan token di memori + bersihkan sisa storage lama. */
function clearStoredToken() {
  currentToken = null;
  currentExpiresAt = 0;
  clearLegacyTokenStorage();
}

/** Cek apakah token terkini masih valid (ada buffer sebelum expire). */
export function isSessionTokenValid() {
  return !!currentToken &&
         currentExpiresAt > 0 &&
         Date.now() < (currentExpiresAt - TOKEN_REFRESH_BUFFER_MS);
}

/** Kembalikan header auth — selalu refresh jika mendekati expire. */
async function authHeaders() {
  if (!isSessionTokenValid()) {
    await refreshSessionToken();
  }
  return {
    'Content-Type': 'application/json',
    'x-session-key': currentToken || ''
  };
}

// ── Token minting (dipanggil dari /api/token) ────────────────────────────────

/** Ambil session token dari server. Dipanggil otomatis oleh api.js. */
export async function refreshSessionToken(force = false) {
  // Anti stampede: coalesce multiple refresh calls menjadi satu request
  if (refreshInFlight) return refreshInFlight;
  if (!force && isSessionTokenValid()) return;

  refreshInFlight = (async () => {
    try {
      let r = await fetch('/api/token', {
        method: 'GET',
        credentials: 'same-origin',
        headers: { Accept: 'application/json' },
        // Bypass service worker agar token request selalu fresh
        cache: 'no-store'
      });

      if (r.status === 401) {
        // Belum login admin — tampilkan layar login, lalu coba lagi sekali.
        await showAdminLogin();
        r = await fetch('/api/token', { method: 'GET', credentials: 'same-origin', headers: { Accept: 'application/json' }, cache: 'no-store' });
      }
      if (!r.ok) {
        const body = await r.json().catch(() => ({}));
        throw new Error(body?.error || `HTTP ${r.status}`);
      }

      const data = await r.json();
      if (!data.token || !data.expiresAt) {
        throw new Error('respons token tidak valid');
      }

      currentToken     = data.token; // memori saja, tidak disimpan ke storage
      currentExpiresAt = data.expiresAt;
      return;
    } catch (e) {
      console.warn('[api] refreshSessionToken gagal:', e);
      clearStoredToken();
      throw e;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

// Initialize token saat module dimuat (tanpa blocking UI)
(async function initToken() {
  clearLegacyTokenStorage();
  if (!isSessionTokenValid()) {
    // Jangan block — refresh lazy (hanya pertama kali / setelah expiry)
    refreshSessionToken().catch(() => {});
  }
})();


// ── Layar login admin (custom, tanpa dialog bawaan browser) ──────────────────
let loginPromise = null;
export function showAdminLogin() {
  if (loginPromise) return loginPromise;
  loginPromise = new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:rgba(20,12,6,.72);backdrop-filter:blur(6px);padding:20px';
    overlay.innerHTML = `
      <form style="background:#fff;border-radius:20px;padding:28px;max-width:360px;width:100%;box-shadow:0 24px 60px rgba(0,0,0,.35);font-family:inherit">
        <h2 style="margin:0 0 6px;font-size:20px">Control KasirSolo</h2>
        <p style="margin:0 0 18px;color:#6B5F54;font-size:14px">Masuk dengan kata sandi admin.</p>
        <input type="password" autocomplete="current-password" placeholder="Kata sandi admin" required
          style="width:100%;box-sizing:border-box;padding:13px 14px;border:1px solid #ECE1D3;border-radius:12px;font-size:16px;margin-bottom:12px">
        <p data-err style="display:none;color:#D2483A;font-size:13px;margin:0 0 12px"></p>
        <button type="submit" style="width:100%;padding:13px;border:0;border-radius:12px;background:linear-gradient(135deg,#FDBA5C,#F5821F,#D6501C);color:#fff;font-weight:700;font-size:15px;cursor:pointer">Masuk</button>
      </form>`;
    document.body.appendChild(overlay);
    const form = overlay.querySelector('form');
    const input = overlay.querySelector('input');
    const err = overlay.querySelector('[data-err]');
    input.focus();
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      err.style.display = 'none';
      try {
        const r = await fetch('/api/login', {
          method: 'POST', credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ password: input.value })
        });
        if (!r.ok) {
          const b = await r.json().catch(() => ({}));
          err.textContent = b.error === 'server_not_configured'
            ? 'Login admin belum dikonfigurasi di server (CONTROL_ADMIN_PASSWORD).'
            : b.error === 'too_many_attempts' ? 'Terlalu banyak percobaan. Coba lagi nanti.'
            : 'Kata sandi salah.';
          err.style.display = 'block';
          return;
        }
        overlay.remove();
        loginPromise = null;
        resolve();
      } catch {
        err.textContent = 'Tidak bisa menghubungi server.';
        err.style.display = 'block';
      }
    });
  });
  return loginPromise;
}

export async function adminLogout() {
  clearStoredToken();
  try { await fetch('/api/logout', { method: 'POST', credentials: 'same-origin' }); } catch {}
  location.reload();
}

// ── API functions ─────────────────────────────────────────────────────────────

export async function supabaseFetch(path, { method = 'GET', data, headers = {} } = {}) {
  const hdrs = await authHeaders();
  let retries = 0;

  while (retries < MAX_REFRESH_RETRIES) {
    const r = await fetch('/api/rest', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        ...hdrs,
        ...(Object.keys(headers).length ? headers : {})
      },
      // headers kustom (mis. Prefer utk upsert) WAJIB ikut di body — proxy
      // membacanya dari body, bukan dari HTTP headers (tanpa ini 409 di baris ada).
      body: JSON.stringify({ method, path, data, headers })
    });

    const contentType = r.headers.get('content-type') || '';

        // Token invalid (expired/unauthorized) → refresh dan retry
    if (r.status === 401 && contentType.includes('application/json')) {
      let body;
      try { body = await r.json(); } catch { body = {}; }
          if (body?.refresh || body?.error === 'token_expired' || body?.error === 'token_unauthorized') {
        clearStoredToken();
        await refreshSessionToken(true);
            const newHeaders = await authHeaders();
            Object.assign(hdrs, newHeaders);
            retries++;
            continue;
          }
        }

    if (contentType.includes('application/json')) {
      let json = null;
      try { json = await r.json(); } catch { /* kosong */ }
      return { ok: r.ok, status: r.status, data: json, text: null };
    }
    const text = await r.text();
    return { ok: r.ok, status: r.status, data: null, text };
  }

  return { ok: false, status: 401, data: { error: 'token_refresh_exhausted' }, text: null };
}

export async function supabaseStorageSign(bucket, objectPath, unitId, orderId) {
  const hdrs = await authHeaders();
  let retries = 0;

  while (retries < MAX_REFRESH_RETRIES) {
    const r = await fetch('/api/rest', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { ...hdrs, 'Content-Type': 'application/json' },
      // `unitId` wajib untuk bukti: server hanya menandatangani objek yang
      // path-nya cocok dengan baris `clients` milik unit tersebut.
      body: JSON.stringify({ storageSign: true, bucket, path: objectPath, unitId: unitId || '', orderId: orderId || '' })
    });

    if (r.status === 401) {
      const body = await r.json().catch(() => ({}));
          if (body?.refresh || body?.error === 'token_expired' || body?.error === 'token_unauthorized') {
        clearStoredToken();
        await refreshSessionToken(true);
        const newHeaders = await authHeaders();
        Object.assign(hdrs, newHeaders);
        retries++;
        continue;
      }
    }

    let data = null;
    try { data = await r.json(); } catch { /* kosong */ }
    return { ok: r.ok, status: r.status, data };
  }

  return { ok: false, status: 401, data: { error: 'token_refresh_exhausted' } };
}

export async function supabaseStorageUpload(bucket, file) {
  const hdrs = await authHeaders();
  let retries = 0;

  while (retries < MAX_REFRESH_RETRIES) {
    const body = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload  = () => resolve(String(reader.result).split(',')[1] || '');
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

    const r = await fetch('/api/rest', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { ...hdrs, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        storage: true,
        bucket,
        filename: `merchant-qris${file.name.slice(file.name.lastIndexOf('.'))}`,
        contentType: file.type,
        data: body
      })
    });

    if (r.status === 401) {
      const body = await r.json().catch(() => ({}));
          if (body?.refresh || body?.error === 'token_expired' || body?.error === 'token_unauthorized') {
        clearStoredToken();
        await refreshSessionToken(true);
        const newHeaders = await authHeaders();
        Object.assign(hdrs, newHeaders);
        retries++;
        continue;
      }
    }

    let data = null;
    try { data = await r.json(); } catch { /* kosong */ }
    return { ok: r.ok, status: r.status, data };
  }

  return { ok: false, status: 401, data: { error: 'token_refresh_exhausted' } };
}

/**
 * Panggil endpoint admin generik di /api/* (mis. /api/ai-test).
 * Pola auth & retry sama dengan licenseApi.
 * Hasil: { ok, status, data }
 */
export async function controlApi(path, payload) {
  const hdrs = await authHeaders();
  let retries = 0;

  while (retries < MAX_REFRESH_RETRIES) {
    const r = await fetch(path, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { ...hdrs, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload || {})
    });

    if (r.status === 401) {
      const body = await r.json().catch(() => ({}));
      if (body?.refresh || body?.error === 'token_expired' || body?.error === 'token_unauthorized') {
        clearStoredToken();
        await refreshSessionToken(true);
        const newHeaders = await authHeaders();
        Object.assign(hdrs, newHeaders);
        retries++;
        continue;
      }
    }

    let json = null;
    try { json = await r.json(); } catch { /* body bukan JSON */ }
    return { ok: r.ok, status: r.status, data: json };
  }

  return { ok: false, status: 401, data: { error: 'token_refresh_exhausted' } };
}

/**
 * Generate / verify lisensi lewat Vercel Serverless /api/license.
 * Salt produk tinggal di server — client cuma kirim aksi + input polos.
 * Hasil: { ok, status, data }
 */
export async function licenseApi(action, payload) {
  const hdrs = await authHeaders();
  let retries = 0;

  while (retries < MAX_REFRESH_RETRIES) {
    const r = await fetch('/api/license', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        ...hdrs,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ action, ...payload })
    });

    if (r.status === 401) {
      const body = await r.json().catch(() => ({}));
          if (body?.refresh || body?.error === 'token_expired' || body?.error === 'token_unauthorized') {
        clearStoredToken();
        await refreshSessionToken(true);
        const newHeaders = await authHeaders();
        Object.assign(hdrs, newHeaders);
        retries++;
        continue;
      }
    }

    let json = null;
    try { json = await r.json(); } catch { /* body bukan JSON */ }
    return { ok: r.ok, status: r.status, data: json };
  }

  return { ok: false, status: 401, data: { error: 'token_refresh_exhausted' } };
}