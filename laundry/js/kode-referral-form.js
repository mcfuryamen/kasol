/* Form kode referral/promo/diskon UNIVERSAL Kasir Solo.
   Satu sumber, satu perilaku, satu narasi untuk semua aplikasi.
   Kode referral = diskon 5% pembelian pertama.
   Kode promo/diskon = sesuai ketentuan kode itu.
   Pasang: <div data-kode-referral-form data-app="kaki5"></div>
           <script src="kode-referral-form.js"></script>
   Validasi server: window.KasolKodeReferral.validate bila aplikasi
   menyediakannya; bila tidak, validator bawaan memanggil RPC bersama
   Supabase `referral_validate_code` (JWT Akun Kasol wajib, token hanya
   dari data-session-key tuan rumah — laundry: ksr_laundry_session).
   Kode & hasil validasi terikat akun+paket+nominal; ganti akun/paket
   membersihkannya.
   RPC belum diterapkan di server (404) = jujur "belum terhubung",
   harga TIDAK dipotong. Potongan final selalu dari server. */
(function () {
  'use strict';
  var CSS = [
    '.krf{font:inherit;color:var(--krf-text,var(--text,inherit));background:var(--krf-surface,var(--surface,transparent));border:1px solid var(--krf-border,var(--border,#d6d6e0));border-radius:var(--krf-radius,12px);padding:14px;display:grid;gap:8px;box-sizing:border-box}',
    '.krf *{box-sizing:border-box}',
    '.krf-label{font-weight:700;font-size:max(12px,.95em)}',
    '.krf-help{font-size:max(11px,.85em);opacity:1;color:var(--krf-help,var(--ink-soft,#7A6A5C));line-height:1.45}',
    '.krf-row{display:flex;gap:8px;flex-wrap:wrap}',
    '.krf-input{flex:1 1 160px;min-height:44px;padding:10px 12px;border:1px solid var(--krf-border,var(--border,#d6d6e0));border-radius:10px;background:var(--krf-input,var(--input-bg,#fff));color:inherit;font:inherit;text-transform:uppercase}',
    '.krf-btn{min-height:44px;padding:10px 16px;border:0;border-radius:10px;background:var(--krf-accent,var(--accent,#2563eb));color:var(--krf-on-accent,#fff);font:inherit;font-weight:700;cursor:pointer}',
    '.krf-btn[disabled]{opacity:1;background:#EFE6DA;color:#6E5F52;cursor:not-allowed}',
    '.krf-msg{font-size:max(11px,.88em);line-height:1.45;min-height:1.2em}',
    '.krf-msg[data-state="ok"]{color:var(--krf-ok,#15803d)}',
    '.krf-msg[data-state="err"]{color:var(--krf-err,#b91c1c)}',
    '.krf-msg[data-state="pending"]{color:var(--krf-pending,#b45309)}'
  ].join('');
  function rp(n) { return 'Rp' + Number(n || 0).toLocaleString('id-ID'); }
  // Token HANYA dari kunci sesi akun yang dinyatakan tuan rumah
  // (data-session-key, laundry: ksr_laundry_session). Memindai semua
  // localStorage / token global bisa mengambil token akun/aplikasi lain.
  function decodeJwtSub(token) {
    try {
      var part = String(token || '').split('.')[1];
      if (!part) return null;
      var json = atob(part.replace(/-/g, '+').replace(/_/g, '/'));
      var payload = JSON.parse(json);
      return payload && payload.sub ? String(payload.sub) : null;
    } catch (e) { return null; }
  }
  function parseSessionValue(v) {
    try {
      var o = (typeof v === 'string') ? JSON.parse(v) : v;
      var t = o && (o.access_token || (o.currentSession && o.currentSession.access_token) || (o.session && o.session.access_token));
      if (!t) return null;
      var user = o.user || (o.currentSession && o.currentSession.user) || (o.session && o.session.user) || null;
      if (user && user.is_anonymous) return null;
      var accountId = (user && user.id) ? String(user.id) : decodeJwtSub(t);
      return accountId ? { token: t, accountId: accountId } : null;
    } catch (e) { return null; }
  }
  function sessionAkun(el) {
    var key = el && el.dataset ? el.dataset.sessionKey : null;
    if (!key) return null;
    try { return parseSessionValue(localStorage.getItem(key)); } catch (e) { return null; }
  }
  function bacaJson(key) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return null;
      var o = JSON.parse(raw);
      return (o && typeof o === 'object') ? o : null; // format lama tak terikat akun = buang
    } catch (e) { return null; }
  }
  function hapusKodeTersimpan() {
    try { localStorage.removeItem('kasol-kode-referral'); } catch (e) {}
    try { localStorage.removeItem('kasol-kode-referral-hasil'); } catch (e) {}
  }
  // Kode/hasil hanya sah untuk akun pemiliknya; ganti akun = bersihkan.
  function kodeUntukAkun(record, accountId, app) {
    return !!record && !!accountId
      && String(record.accountId || '') === String(accountId)
      && (!app || String(record.app || '') === String(app))
      && !!String(record.code || '').trim();
  }
  // Validator bawaan: RPC referral_validate_code (kontrak Control
  // docs/14-validator-kode-universal.md). Auth wajib JWT Akun Kasol;
  // p_buyer_gid dikosongkan (gid dari JWT server).
  function rpcValidate(req, el) {
    var url = window.KASIRSOLO_SUPABASE_URL || 'https://hhywrvedlwljawgxzpkq.supabase.co';
    var key = window.KASIRSOLO_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhoeXdydmVkbHdsamF3Z3h6cGtxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODU1MzM4OTgsImV4cCI6MjEwMTEwOTg5OH0.GXHRDayBNRbWh1QywGkYCJ6D79qnm_mtyRSJUxw4x50';
    var sesi = sessionAkun(el);
    if (!sesi) return Promise.resolve({ ok: false, message: 'Masuk Akun Kasol dulu ya, baru kode bisa diperiksa dan diskon 5% pembelian pertama diterapkan.' });
    var token = sesi.token;
    if (typeof fetch !== 'function') return Promise.resolve({ pending: true });
    return fetch(url.replace(/\/$/, '') + '/rest/v1/rpc/referral_validate_code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: key, Authorization: 'Bearer ' + token },
      body: JSON.stringify({
        p_code: req.code, p_amount: req.amount || 0, p_app_type: req.app,
        p_buyer_gid: null, p_promo_code: null,
        p_item_key: req.itemKey || null, p_package_key: req.packageKey || null
      })
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        var r = Array.isArray(data) ? (data[0] || {}) : data;
        if (res.status === 404) return { pending: true }; // RPC belum terpasang di server
        if (!res.ok) return { ok: false, message: 'Kode belum bisa diperiksa. Coba lagi sebentar lagi ya.' };
        if (r.ok && r.valid) {
          return { ok: true, kind: r.kind || 'referral', pct: r.referral_discount_pct || 5,
            discount: Number(r.discount_amount || 0), finalAmount: Number(r.final_amount || 0),
            reason: r.reason || null,
            message: r.reason === 'not_first_purchase'
              ? 'Kode referral valid. Diskon 5% hanya untuk pembelian pertama, jadi harga tidak dipotong.'
              : 'Kode referral diterima: diskon 5% pembelian pertama.' };
        }
        var msgs = { own_code: 'Kode sendiri tidak bisa dipakai untuk pembelian sendiri.',
          code_invalid: 'Kode tidak berlaku. Periksa lagi kodenya ya.',
          code_inactive: 'Kode ini sudah tidak aktif.',
          not_signed_in: 'Masuk Akun Kasol dulu ya, baru kode bisa diperiksa.',
          invalid_amount: 'Harga belum tersedia, kode belum bisa diperiksa.' };
        return { ok: false, message: msgs[r.reason] || msgs[r.code] || 'Kode tidak berlaku. Periksa lagi kodenya ya.' };
      });
    }).catch(function () { return { pending: true }; });
  }
  function ensureStyle() {
    if (document.getElementById('krf-style')) return;
    var s = document.createElement('style'); s.id = 'krf-style'; s.textContent = CSS;
    document.head.appendChild(s);
  }
  function mount(el) {
    if (el.dataset.krfMounted) return; el.dataset.krfMounted = '1'; ensureStyle();
    var app = el.dataset.app || '';
    el.innerHTML =
      '<div class="krf" role="group" aria-label="Kode referral, promo, atau diskon">' +
      '<label class="krf-label">Kode referral / promo / diskon</label>' +
      '<div class="krf-help">Punya kode referral? Pakai di pembelian pertama dan dapat diskon 5%. Kode promo/diskon berlaku sesuai ketentuan kode itu.</div>' +
      '<div class="krf-row"><input class="krf-input" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Masukkan kode" aria-label="Kode referral, promo, atau diskon">' +
      '<button class="krf-btn" type="button">Pakai kode</button></div>' +
      '<div class="krf-msg" aria-live="polite"></div></div>';
    var input = el.querySelector('.krf-input'), btn = el.querySelector('.krf-btn'), msg = el.querySelector('.krf-msg');
    function say(text, state) { msg.textContent = text; msg.dataset.state = state || ''; }
    function emit(detail) { el.dispatchEvent(new CustomEvent('kasol-kode-referral', { bubbles: true, detail: detail })); }
    // Prefill HANYA kode milik akun yang sedang login; kode akun lain /
    // format lama tak terikat dibersihkan (tidak menempel lintas akun).
    (function prefill() {
      var sesi = sessionAkun(el);
      var tersimpan = bacaJson('kasol-kode-referral');
      var hasil = bacaJson('kasol-kode-referral-hasil');
      if (sesi && kodeUntukAkun(tersimpan, sesi.accountId, app)) {
        input.value = String(tersimpan.code).toUpperCase();
        if (!kodeUntukAkun(hasil, sesi.accountId, app)
            || String(hasil.packageKey || '') !== String(el.dataset.packageKey || '')
            || Number(hasil.amount || 0) !== Number(el.dataset.amount || 0)) {
          try { localStorage.removeItem('kasol-kode-referral-hasil'); } catch (e) {}
        }
      } else {
        input.value = '';
        if (tersimpan || hasil) hapusKodeTersimpan();
        else { try { localStorage.removeItem('kasol-kode-referral'); } catch (e) {} }
      }
    })();
    el.addEventListener('kasol-kode-referral-reset', function () {
      try { localStorage.removeItem('kasol-kode-referral-hasil'); } catch (e) {}
      if (input.value.trim()) say('Paket berubah — tekan Pakai kode lagi supaya diskon dihitung untuk paket ini.', 'pending');
    });
    btn.addEventListener('click', function () {
      var code = input.value.trim().toUpperCase();
      if (!code) { say('Isi kodenya dulu ya.', 'err'); input.focus(); return; }
      var sesi = sessionAkun(el);
      if (!sesi) {
        hapusKodeTersimpan();
        say('Masuk Akun Kasol dulu ya, baru kode bisa diperiksa dan diskon 5% pembelian pertama diterapkan.', 'err');
        return;
      }
      var accountId = sesi.accountId;
      var amount = Number(el.dataset.amount || 0);
      var packageKey = el.dataset.packageKey || null;
      try {
        localStorage.setItem('kasol-kode-referral', JSON.stringify({
          code: code, app: app, accountId: accountId, packageKey: packageKey, amount: amount
        }));
        localStorage.removeItem('kasol-kode-referral-hasil');
      } catch (e) {}
      var api = window.KasolKodeReferral;
      var validate = (api && typeof api.validate === 'function')
        ? function (req) { return api.validate(req); }
        : function (req) { return rpcValidate(req, el); };
      btn.disabled = true; say('Memeriksa kode…', 'pending');
      Promise.resolve(validate({ code: code, app: app, amount: amount, packageKey: packageKey }))
        .then(function (r) {
          // Akun/paket/nominal berubah selama validasi → hasil dibuang.
          var sesiKini = sessionAkun(el);
          if (!sesiKini || sesiKini.accountId !== accountId
              || String(el.dataset.packageKey || '') !== String(packageKey || '')
              || Number(el.dataset.amount || 0) !== amount) {
            hapusKodeTersimpan();
            input.value = '';
            say('Akun atau paket berubah — kode dibersihkan. Isi dan pakai kode lagi untuk akun/paket ini ya.', 'err');
            emit({ code: '', app: app, status: 'account-changed', discount: 0, accountId: sesiKini ? sesiKini.accountId : null });
            return;
          }
          if (r && r.pending) {
            say('Kode tersimpan untuk akun ini. Validasi kode belum terhubung, jadi harga belum dipotong. Diskon 5% pembelian pertama berlaku sesudah kode terverifikasi.', 'pending');
            emit({ code: code, app: app, status: 'pending', discount: 0, accountId: accountId, packageKey: packageKey, amount: amount, finalAmount: amount });
          } else if (r && r.ok) {
            var discount = Number(r.discount || 0);
            var total = r.finalAmount > 0 ? r.finalAmount : (amount > 0 ? Math.max(0, amount - discount) : 0);
            var text = r.message || (r.kind === 'referral' ? 'Kode referral diterima: diskon 5% pembelian pertama.' : 'Kode diterima sesuai ketentuannya.');
            if (amount > 0 && discount > 0) text += ' Diskon ' + rp(discount) + ' — total bayar ' + rp(total) + '.';
            say(text, 'ok');
            var nominal = document.getElementById('purchaseNominalVal');
            if (nominal && total > 0) nominal.textContent = rp(total);
            if (total > 0 && typeof window._ksr_currentPrice === 'number') window._ksr_currentPrice = total;
            try {
              localStorage.setItem('kasol-kode-referral-hasil', JSON.stringify({
                code: code, app: app, accountId: accountId, packageKey: packageKey,
                amount: amount, discount: discount, total: total,
                kind: r.kind || 'referral'
              }));
            } catch (e) {}
            emit({ code: code, app: app, status: 'ok', kind: r.kind, pct: r.pct, discount: discount, total: total, finalAmount: total, accountId: accountId, packageKey: packageKey, amount: amount });
          } else {
            try { localStorage.removeItem('kasol-kode-referral-hasil'); } catch (e) {}
            say((r && r.message) || 'Kode tidak berlaku. Periksa lagi kodenya ya.', 'err');
            emit({ code: code, app: app, status: 'invalid', discount: 0, accountId: accountId, packageKey: packageKey, amount: amount, finalAmount: amount });
          }
        })
        .catch(function () { say('Kode belum bisa diperiksa. Coba lagi sebentar lagi ya.', 'err'); })
        .finally(function () { btn.disabled = false; });
    });
  }
  function init() { document.querySelectorAll('[data-kode-referral-form]').forEach(mount); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.KasolKodeReferralForm = {
    mount: mount, init: init, hapusKodeTersimpan: hapusKodeTersimpan,
    _internals: { decodeJwtSub: decodeJwtSub, parseSessionValue: parseSessionValue, kodeUntukAkun: kodeUntukAkun }
  };
})();
