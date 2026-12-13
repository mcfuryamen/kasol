/**
 * Control Center Kasir Solo — Navigation Module
 * Sidebar tab switching, mobile toggle (rosok-style)
 */

import { subscribe, STATE } from './app-state.js';
import { supabaseFetch } from './api.js';

let sidebar = null;
let sidebarOverlay = null;
let navItems = null;
let hamburger = null;
// Module-level state for hash change lock
const navState = { hashChangeLocked: false };

// Halaman sekunder — dicapai via sheet "Lainnya" (bottom nav mobile);
// tab Lainnya menyala & header mobile menampilkan tombol kembali.
// 'mitra' & 'klien' lama melebur ke modul CRM (primary, merge 2026-10-28).
// 'social' & 'kalender' lama melebur ke modul Grow Up (2026-10-28).
// 'content' & 'growup' naik jadi menu langsung bottom-nav (6 item, 2026-10-28)
// — bukan sekunder lagi, jadi item bnav-nya sendiri yang menyala.
const SECONDARY_SCREENS = ['pegawai', 'kontak', 'content', 'growup', 'agents', 'settings', 'sinkronisasi', 'bantuan'];
let lastPrimaryScreen = 'dashboard';

// Page title/subtitle mapping (moved from .page-head to topbar)
const PAGE_META = {
  dashboard: { title: 'Analitik', subtitle: 'Pantau pertumbuhan, antrean tindakan, dan kesehatan ekosistem KasirSolo.' },
  catalog: { title: 'Katalog', subtitle: 'Kelola software, hardware, jasa layanan, lisensi, promo, dan konten blueprint.' },
  crm: { title: 'Klien & Mitra', subtitle: 'Kelola klien, mitra, verifikasi pembayaran, lisensi, outreach, dan riwayat WhatsApp.' },
  laporan: { title: 'Laporan', subtitle: 'Pantau pendapatan, pembayaran, pencairan, dan dompet mitra.' },
  pegawai: { title: 'Pegawai', subtitle: 'Kelola tim internal, lowongan, kandidat, dan akses Control.' },
  kontak: { title: 'Kontak', subtitle: 'Tinjau pesan masuk dan riwayat komunikasi WhatsApp.' },
  content: { title: 'Konten Web', subtitle: 'Kelola konten website kasirsolo.com.' },
  agents: { title: 'Agent AI', subtitle: 'Tinjau draft agent dan kelola provider Otak AI Global.' },
  growup: { title: 'Grow Up', subtitle: 'Kelola antrian posting dan kalender konten.' },
  settings: { title: 'Pengaturan', subtitle: 'Atur profil usaha, pembayaran, Otak AI Global, dan keamanan.' },
  sinkronisasi: { title: 'Sinkronisasi', subtitle: 'Periksa status koneksi dan pembaruan data operasional.' },
  bantuan: { title: 'Bantuan', subtitle: 'Panduan singkat untuk bekerja di setiap menu Control.' },
};

function setPageMeta(screen) {
  const meta = PAGE_META[screen] || {};
  const pt = document.getElementById('pageTitle');
  const ptMobile = document.getElementById('pageTitle-mobile');
  if (pt) pt.textContent = meta.title || screen;
  if (ptMobile) ptMobile.textContent = meta.title || screen;
  const ps = document.getElementById('pageSubtitle');
  if (ps) ps.textContent = meta.subtitle || '';
  // Tombol kembali hanya di halaman sekunder (mobile header)
  const backBtn = document.getElementById('mhBackBtn');
  if (backBtn) backBtn.hidden = !SECONDARY_SCREENS.includes(screen);
}

/**
 * Initialize navigation
 */
export function initNavigation({ processInitialHash = true } = {}) {
  sidebar = document.querySelector('.sidebar');
  sidebarOverlay = document.getElementById('sidebarOverlay');
  navItems = document.querySelectorAll('.nav-link, .nav-item, .sb-link, .bnav-item:not(#bnavMore)');

  // Hamburger is already in HTML (topbar-right)
  hamburger = document.querySelector('.menu-toggle, .hamburger');

  // Nav item clicks (both sidebar and bottom nav)
  navItems.forEach(item => {
    item.addEventListener('click', () => {
      const screen = item.dataset.screen;
      const clientView = item.dataset.clientView;
      if (screen) {
        switchScreen(screen, clientView);
      }
    });
  });

  // Accordion: any parent with data-submenu toggles its wrapper
  // Klik induk → buka + pilih submenu pertama di bawahnya
  document.querySelectorAll('.nav-parent').forEach(parent => {
    const wrap = document.getElementById(parent.dataset.submenu);
    if (!wrap) return;
    parent.addEventListener('click', () => {
      const firstSub = wrap.querySelector('.nav-sub');
      if (firstSub) {
        switchScreen(parent.dataset.screen, firstSub.dataset.clientView);
        wrap.classList.add('open');
        parent.classList.add('open');
        parent.setAttribute('aria-expanded', 'true');
      } else {
        // fallback: no submenu, just toggle
        const isOpen = wrap.classList.toggle('open');
        parent.classList.toggle('open', isOpen);
        parent.setAttribute('aria-expanded', String(isOpen));
      }
    });
  });

  // Hamburger click
  hamburger?.addEventListener('click', toggleSidebar);

  // Tombol kembali di mobile header (halaman sekunder → halaman utama terakhir)
  document.getElementById('mhBackBtn')?.addEventListener('click', goBack);

  // Overlay click closes sidebar
  sidebarOverlay?.addEventListener('click', closeSidebar);

  // Escape key closes sidebar
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeSidebar();
  });

  // Subscribe to loading state for sync status
  subscribe('isLoading', (loading) => {
    const syncStatus = document.getElementById('syncStatus');
    if (syncStatus) {
      syncStatus.textContent = loading ? 'Memuat data…' : `Siap • ${new Date().toLocaleTimeString('id-ID')}`;
    }
  });

  // Listen for hash changes (URL navigation) — use module-level navState.hashChangeLocked
  window.addEventListener('hashchange', () => {
    if (navState.hashChangeLocked) return;
    handleHashChange();
  });
  initGlobalSearch();
  initNotifications();
  // Logout dari menu Lainnya (HP) memakai jalur logout yang sama (auth.js).
  document.querySelectorAll('.js-logout').forEach((b) => b.addEventListener('click', () => {
    window.closeSheet?.('sheetMoreMenu');
    document.getElementById('logoutBtn')?.click();
  }));

  // Handle initial hash after merged tab modules have registered their APIs.
  if (processInitialHash) handleHashChange();
}

window.handleInitialNavigation = function () {
  handleHashChange();
};

function handleHashChange() {
  const hash = window.location.hash.slice(1); // Remove '#'
  if (!hash) return;

  // Deep-link tabs: CRM, Grow Up, and Agent.
  // CRM: "#crm?tab=klien|mitra|kontak"

  const qIdx = hash.indexOf('?');
  const base = qIdx >= 0 ? hash.slice(0, qIdx) : hash;
  let tab = null;
  if (qIdx >= 0) {
    try { tab = new URLSearchParams(hash.slice(qIdx + 1)).get('tab'); } catch { tab = null; }
  }

  // Deep-link lama: #klien / #mitra → modul CRM dengan tab yang sesuai
  if (base === 'klien' || base === 'mitra') {
    switchScreen('crm');
    window.setCrmTab?.(base);
    return;
  }

  // Parse hash like "klien-analitik" (legacy) or "dashboard"
  const parts = base.split('-');
  const screen = parts[0];
  const clientView = parts[1] || null;

  if (screen) switchScreen(screen, clientView);
  // switchScreen menulis hash "#crm" (replaceState) → tab dipulihkan setelahnya
  if (screen === 'crm' && tab) window.setCrmTab?.(tab);
  if (screen === 'growup' && tab) window.setGrowupTab?.(tab);
  if (screen === 'agents' && tab) window.setAgentTab?.(tab);
}

/**
 * Switch active screen
 * @param {string} screen - Screen name (dashboard, catalog, crm, outreach, settings, ...)
 * @param {string} [clientView] - Legacy view param (usang, dibuang setelah redirect CRM)
 */
export function switchScreen(screen, clientView) {
  // Legacy: 'klien' & 'mitra' kini jadi TAB di modul CRM — arahkan tanpa error
  // (dipanggil dari dashboard.js / clients.js / onclick lama).
  let crmTab = null;
  if (screen === 'klien' || screen === 'mitra') {
    crmTab = screen;
    screen = 'crm';
    clientView = null;
  }
  // Legacy: 'outreach' kini tab ke-4 CRM (2026-10-28) — semua pemanggil lama
  // (dashboard CTA, openOutreachWaFor, hash #outreach) otomatis diarahkan.
  if (screen === 'outreach') {
    crmTab = 'outreach';
    screen = 'crm';
    clientView = null;
  }
  // Legacy: 'social' & 'kalender' kini TAB modul Grow Up (2026-10-28) — semua
  // pemanggil lama (openKalender, sheet Lainnya lama, hash #social/#kalender)
  // otomatis diarahkan ke tab yang sesuai.
  let growupTab = null;
  if (screen === 'social') {
    growupTab = 'social';
    screen = 'growup';
    clientView = null;
  } else if (screen === 'kalender') {
    growupTab = 'kalender';
    screen = 'growup';
    clientView = null;
  }
  const isSecondary = SECONDARY_SCREENS.includes(screen);
  if (!isSecondary) lastPrimaryScreen = screen;
  // Update sidebar links + bottom nav — semua nav item pakai logika yang sama
  document.querySelectorAll('.nav-link, .sb-link, .bnav-item').forEach(link => {
    const ls = link.dataset.screen;
    const lc = link.dataset.clientView;
    // Tab "Lainnya" (tanpa data-screen) menyala saat halaman sekunder aktif
    if (!ls) {
      const isMoreTab = link.id === 'bnavMore';
      link.classList.toggle('active', isMoreTab && isSecondary);
      if (isMoreTab && isSecondary) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
      return;
    }
    let isActive = false;
    if (!lc) {
      // Item tanpa clientView (Dashboard, Katalog, Pengaturan): aktif hanya saat screen cocok
      isActive = ls === screen && !clientView;
    } else {
      // Item dengan clientView (Analitik, Kelola): aktif hanya saat screen + view cocok
      isActive = ls === screen && lc === clientView;
    }
    link.classList.toggle('active', isActive);
    if (isActive) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });

  // Update screens
  document.querySelectorAll('.screen').forEach(s => {
    s.classList.toggle('active', s.id === `screen-${screen}`);
  });

  // Accordion: auto-close submenus when leaving their parent screen
  document.querySelectorAll('.nav-sub-wrap').forEach(wrap => {
    const parentScreen = wrap.closest('nav')?.querySelector(`[data-submenu="${wrap.id}"]`)?.dataset.screen;
    const parentBtn = wrap.closest('nav')?.querySelector(`[data-submenu="${wrap.id}"]`);
    if (parentScreen === screen) {
      if (clientView) {
        wrap.classList.add('open');
        parentBtn?.classList.add('open');
        parentBtn?.setAttribute('aria-expanded', 'true');
      }
    } else {
      wrap.classList.remove('open');
      parentBtn?.classList.remove('open');
      parentBtn?.setAttribute('aria-expanded', 'false');
    }
  });

  // Update topbar page title/subtitle
  setPageMeta(screen);

  // Close sidebar on mobile
  closeSidebar();

  // Update URL hash (use replaceState to avoid triggering hashchange event)
  navState.hashChangeLocked = true;
  if (clientView) {
    history.replaceState(null, '', `#${screen}-${clientView}`);
  } else {
    history.replaceState(null, '', `#${screen}`);
  }
  navState.hashChangeLocked = false;

  // Terapkan tab CRM yang diminta (redirect legacy klien/mitra) — SETELAH hash
  // `#crm` ditulis, supaya setCrmTab menulis hash final `#crm?tab=...`.
  // window.setCrmTab (crm.js) memicu re-render tab Klien via switchClientView.
  if (crmTab) window.setCrmTab?.(crmTab);

  // Terapkan tab Grow Up yang diminta (redirect legacy social/kalender) — SETELAH
  // hash `#growup` ditulis, supaya setGrowupTab menulis hash final `#growup?tab=...`.
  if (growupTab) window.setGrowupTab?.(growupTab);

  // Dispatch custom event for modules that need to react
  window.dispatchEvent(new CustomEvent('screen:change', { detail: { screen, clientView } }));

  // Scroll to top on mobile
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/**
 * Update active screen without switching (for initialization)
 * @param {string} screen
 */
export function updateActiveScreen(screen, clientView) {
  const isSecondary = SECONDARY_SCREENS.includes(screen);
  if (!isSecondary) lastPrimaryScreen = screen;
  document.querySelectorAll('.nav-link, .sb-link').forEach(link => {
    const isParent = link.dataset.screen === screen && !link.dataset.clientView;
    const isChild = link.dataset.screen === screen && link.dataset.clientView === clientView;
    const isActive = isParent || isChild;
    link.classList.toggle('active', isActive);
    if (isActive) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  document.querySelectorAll('.bnav-item').forEach(item => {
    // Tab "Lainnya" menyala saat halaman sekunder aktif (init via hash)
    const isActive = item.dataset.screen === screen || (item.id === 'bnavMore' && isSecondary);
    item.classList.toggle('active', isActive);
    item.setAttribute('aria-current', isActive ? 'page' : 'false');
  });
  document.querySelectorAll('.screen').forEach(s => {
    s.classList.toggle('active', s.id === `screen-${screen}`);
  });
  setPageMeta(screen);

  // Accordion: open parent submenu when a submenu view is active on initial load
  if (clientView) {    document.querySelectorAll('.nav-sub-wrap').forEach(wrap => {
      const parentBtn = wrap.closest('nav')?.querySelector(`[data-submenu="${wrap.id}"]`);
      if (parentBtn?.dataset.screen === screen) {
        wrap.classList.add('open');
        parentBtn.classList.add('open');
        parentBtn.setAttribute('aria-expanded', 'true');
      }
    });
  }
}

/**
 * Toggle sidebar on mobile
 */
function toggleSidebar() {
  if (!sidebar) return;
  const isOpen = sidebar.classList.toggle('open');
  sidebarOverlay?.classList.toggle('show', isOpen);
  hamburger?.setAttribute('aria-label', isOpen ? 'Tutup menu' : 'Buka menu');
  hamburger?.setAttribute('aria-expanded', isOpen);
}

/**
 * Close sidebar
 */
function closeSidebar() {
  sidebar?.classList.remove('open');
  sidebarOverlay?.classList.remove('show');
  hamburger?.setAttribute('aria-label', 'Buka menu');
  hamburger?.setAttribute('aria-expanded', 'false');
}

/**
 * Get current active screen
 * @returns {string}
 */
export function getCurrentScreen() {
  const activeLink = document.querySelector('.nav-link.active, .sb-link.active, .nav-item.active');
  return activeLink?.dataset.screen || 'dashboard';
}

/**
 * Kembali dari halaman sekunder ke halaman utama terakhir (tombol ‹ mobile header).
 * Placeholder state — jika belum pernah pindah halaman (deep-link langsung ke
 * sekunder), fallback ke Dashboard.
 */
function goBack() {
  const target = SECONDARY_SCREENS.includes(lastPrimaryScreen) ? 'dashboard' : lastPrimaryScreen;
  switchScreen(target);
}

// Global alias for HTML onclick handlers
window.showScreen = switchScreen;

/**
 * Update sidebar count badges (Katalog, Klien)
 * Dipanggil setelah data selesai dimuat oleh modul terkait.
 */
export function updateSidebarBadges({ catalog, clients, outreach, agents } = {}) {
  if (typeof catalog === 'number') {
    const el = document.getElementById('sideCountCatalog');
    if (el) el.textContent = catalog;
  }
  if (typeof clients === 'number') {
    const el = document.getElementById('sideCountClients');
    if (el) el.textContent = clients;
  }
  if (typeof outreach === 'number') {
    const el = document.getElementById('sideCountOutreach');
    if (el) el.textContent = outreach;
  }
  if (typeof agents === 'number') {
    const el = document.getElementById('sideCountAgents');
    if (el) el.textContent = agents;
  }
}
/* =====================================================================
   Pencarian global — hanya dari data yang SUDAH termuat di Control:
   STATE (katalog, klien, leads) + cache halaman produksi
   (window.__controlProdCache, diisi production-pages.js saat halaman
   Laporan/Pegawai/Kontak/Sinkronisasi/Bantuan dibuka) + daftar menu.
   Tidak ada data contoh; hasil kosong ditampilkan apa adanya.
   ===================================================================== */
const escHtml = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

const PROD_TABLE_META = {
  finance_transactions: ['Transaksi keuangan', 'laporan'],
  hardware_stock: ['Stok hardware', 'laporan'],
  hardware_units: ['Unit hardware', 'laporan'],
  service_schedules: ['Jadwal jasa', 'laporan'],
  service_bookings: ['Pemesanan jasa', 'laporan'],
  employees: ['Pegawai', 'pegawai'],
  job_openings: ['Lowongan', 'pegawai'],
  job_candidates: ['Kandidat', 'pegawai'],
  contact_inbox_messages: ['Pesan masuk', 'kontak'],
  sync_status: ['Status sinkronisasi', 'sinkronisasi'],
  admin_notifications: ['Notifikasi', 'sinkronisasi'],
  help_articles: ['Artikel bantuan', 'bantuan'],
};

function searchIndex() {
  const items = [];
  const add = (group, title, meta, screen, tab = null) => {
    if (!title) return;
    items.push({ group, title: String(title), meta: String(meta || ''), screen, tab });
  };
  Object.entries(PAGE_META).forEach(([screen, m]) => add('Menu', m.title, m.subtitle, screen));
  (STATE.catalog || []).forEach((a) => add('Katalog', a.name || a.title, [a.appType || a.kode_produk, a.category, a.domain].filter(Boolean).join(' · '), 'catalog'));
  (STATE.clients || []).forEach((c) => add('Klien',
    c.nama_usaha || c.nama_pemilik || c.unit_id,
    [c.nama_pemilik, c.no_whatsapp, c.app_type, c.kabkota || c.provinsi, c.status].filter(Boolean).join(' · '),
    'crm', 'klien'));
  (STATE.leads || []).forEach((l) => add('Lead', l.name || l.nama || l.email, [l.phone || l.wa, l.email, l.status].filter(Boolean).join(' · '), 'crm', 'kontak'));
  const cache = window.__controlProdCache || {};
  Object.entries(PROD_TABLE_META).forEach(([table, [group, screen]]) => {
    (cache[table] || []).forEach((r) => add(group,
      r.title || r.name || r.description || r.subject || r.serial_number || r.customer_name || r.source || r.category,
      [r.status, r.email || r.wa || r.customer_wa || r.contact, r.location, r.sku, r.role].filter(Boolean).join(' · '),
      screen));
  });
  return items;
}

function runGlobalSearch(query) {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return { q, results: [] };
  const terms = q.split(/\s+/);
  const scored = [];
  for (const item of searchIndex()) {
    const hay = `${item.group} ${item.title} ${item.meta}`.toLowerCase();
    if (!terms.every((t) => hay.includes(t))) continue;
    const score = item.title.toLowerCase().startsWith(q) ? 0 : item.title.toLowerCase().includes(q) ? 1 : 2;
    scored.push({ item, score });
  }
  scored.sort((a, b) => a.score - b.score || a.item.title.localeCompare(b.item.title, 'id'));
  return { q, results: scored.slice(0, 24).map((x) => x.item) };
}

function renderSearchResults(host, query, onPick) {
  if (!host) return;
  const { q, results } = runGlobalSearch(query);
  if (q.length < 2) {
    host.innerHTML = '<div class="gs-empty">Ketik minimal 2 huruf. Pencarian memakai data yang sudah termuat di Control.</div>';
    return;
  }
  if (!results.length) {
    host.innerHTML = `<div class="gs-empty">Tidak ada hasil untuk “${escHtml(query.trim())}” di data yang sudah termuat. Buka halaman terkait dulu agar datanya ikut tercari.</div>`;
    return;
  }
  let lastGroup = '';
  host.innerHTML = results.map((r, i) => {
    const head = r.group !== lastGroup ? `<div class="gs-group">${escHtml(r.group)}</div>` : '';
    lastGroup = r.group;
    return `${head}<button type="button" class="gs-item" role="option" data-gs-idx="${i}">
      <span class="gs-item-main"><b>${escHtml(r.title)}</b>${r.meta ? `<small>${escHtml(r.meta)}</small>` : ''}</span>
      <span class="gs-item-go" aria-hidden="true">›</span></button>`;
  }).join('');
  host.querySelectorAll('.gs-item').forEach((btn) => btn.addEventListener('click', () => onPick(results[Number(btn.dataset.gsIdx)])));
}

function goToSearchResult(r) {
  if (!r) return;
  switchScreen(r.screen);
  if (r.screen === 'crm' && r.tab) window.setCrmTab?.(r.tab);
}

function initGlobalSearch() {
  const input = document.getElementById('globalSearch');
  const results = document.getElementById('globalSearchResults');
  const closeDesktop = () => { if (results) results.hidden = true; input?.setAttribute('aria-expanded', 'false'); };
  if (input && results) {
    input.addEventListener('input', () => {
      results.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      renderSearchResults(results, input.value, (r) => { closeDesktop(); input.value = ''; goToSearchResult(r); });
    });
    input.addEventListener('focus', () => {
      if (input.value.trim().length >= 2) { results.hidden = false; renderSearchResults(results, input.value, (r) => { closeDesktop(); input.value = ''; goToSearchResult(r); }); }
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { closeDesktop(); input.blur(); }
      if (e.key === 'ArrowDown') { e.preventDefault(); results.querySelector('.gs-item')?.focus(); }
      if (e.key === 'Enter') { e.preventDefault(); results.querySelector('.gs-item')?.click(); }
    });
    document.addEventListener('click', (e) => { if (!e.target.closest('#globalSearchWrap')) closeDesktop(); });
  }
  const mInput = document.getElementById('globalSearch-mobile');
  const mResults = document.getElementById('globalSearchResults-mobile');
  document.getElementById('globalSearchBtn-mobile')?.addEventListener('click', () => {
    window.openSheet?.('sheetGlobalSearch');
    renderSearchResults(mResults, mInput?.value || '', (r) => { window.closeSheet?.('sheetGlobalSearch'); goToSearchResult(r); });
    setTimeout(() => mInput?.focus(), 60);
  });
  mInput?.addEventListener('input', () => renderSearchResults(mResults, mInput.value,
    (r) => { window.closeSheet?.('sheetGlobalSearch'); goToSearchResult(r); }));
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (window.innerWidth < 768) document.getElementById('globalSearchBtn-mobile')?.click();
      else input?.focus();
    }
  });
}

/* =====================================================================
   Panel notifikasi & antrean — data nyata:
   admin_notifications + antrean verifikasi pembayaran klien
   (STATE.clients), pesanan Ide Bisnis menunggu verifikasi,
   pencairan mitra menunggu, pesan masuk baru, kandidat baru,
   dan error sinkronisasi tercatat.
   ===================================================================== */
const notifState = { notifications: [], queues: [], loaded: false, error: false };

function notifTotal() {
  return notifState.notifications.filter((n) => !n.is_read).length
    + notifState.queues.reduce((a, q) => a + q.count, 0);
}
function paintNotifBadges() {
  const total = notifState.loaded ? notifTotal() : 0;
  document.querySelectorAll('[data-notif-badge]').forEach((b) => {
    b.hidden = total <= 0;
    b.textContent = total > 99 ? '99+' : String(total);
  });
}
const countRows = (res) => (res?.ok && Array.isArray(res.data) ? res.data.length : null);

export async function refreshNotifications() {
  const [notif, orders, payouts, inbox, candidates, syncErrors] = await Promise.all([
    supabaseFetch('/rest/v1/admin_notifications?select=*&order=created_at.desc&limit=30').catch(() => null),
    supabaseFetch('/rest/v1/ide_bisnis_orders?select=id&status=eq.menunggu_verifikasi&limit=100').catch(() => null),
    supabaseFetch('/rest/v1/payout_requests?select=id&status=in.(menunggu,pending,baru)&limit=100').catch(() => null),
    supabaseFetch('/rest/v1/contact_inbox_messages?select=id&status=eq.baru&limit=100').catch(() => null),
    supabaseFetch('/rest/v1/job_candidates?select=id&status=eq.baru&limit=100').catch(() => null),
    supabaseFetch('/rest/v1/sync_errors?select=id&limit=100').catch(() => null),
  ]);
  notifState.error = !notif?.ok;
  notifState.notifications = notif?.ok && Array.isArray(notif.data) ? notif.data : [];
  const clientVerif = (STATE.clients || []).filter((c) => c.status === 'menunggu_verifikasi').length;
  const defs = [
    { label: 'Pembayaran klien menunggu verifikasi', count: clientVerif, screen: 'crm', tab: 'klien' },
    { label: 'Pesanan Ide Bisnis menunggu verifikasi', count: countRows(orders), screen: 'catalog' },
    { label: 'Pencairan mitra menunggu', count: countRows(payouts), screen: 'laporan' },
    { label: 'Pesan masuk belum dibaca', count: countRows(inbox), screen: 'kontak' },
    { label: 'Kandidat baru', count: countRows(candidates), screen: 'pegawai' },
    { label: 'Error sinkronisasi tercatat', count: countRows(syncErrors), screen: 'sinkronisasi' },
  ];
  // count null = tabel gagal dibaca → tidak ditampilkan sebagai angka palsu.
  notifState.queues = defs.filter((d) => typeof d.count === 'number' && d.count > 0);
  notifState.loaded = true;
  paintNotifBadges();
  return notifState;
}
window.refreshNotifications = refreshNotifications;

function renderNotifPanel() {
  const host = document.getElementById('notifPanel');
  if (!host) return;
  if (!notifState.loaded) { host.innerHTML = '<p class="muted">Memuat notifikasi…</p>'; return; }
  const fmt = (v) => (v ? new Date(v).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : '');
  const queueHtml = notifState.queues.length
    ? `<div class="gs-group">Antrean tindakan</div>` + notifState.queues.map((q, i) =>
      `<button type="button" class="gs-item" data-queue-idx="${i}"><span class="gs-item-main"><b>${escHtml(q.label)}</b></span><span class="prod-chip warn">${q.count}</span></button>`).join('')
    : '<div class="gs-empty">Tidak ada antrean tindakan saat ini.</div>';
  const unread = notifState.notifications.filter((n) => !n.is_read).length;
  const notifHtml = notifState.error
    ? '<div class="gs-empty">Notifikasi administrator gagal dimuat. Periksa koneksi lalu buka panel ini lagi.</div>'
    : notifState.notifications.length
      ? notifState.notifications.map((n) =>
        `<div class="notif-item${n.is_read ? '' : ' unread'}">
           <div class="gs-item-main"><b>${escHtml(n.title || 'Notifikasi')}</b>
           <small>${escHtml(fmt(n.created_at))}${n.body ? ' · ' + escHtml(n.body) : ''}</small></div>
           ${n.is_read ? '' : `<button type="button" class="btn btn-ghost btn-sm" data-notif-read="${escHtml(n.id)}">Tandai dibaca</button>`}
         </div>`).join('')
      : '<div class="gs-empty">Belum ada notifikasi administrator.</div>';
  host.innerHTML = `${queueHtml}
    <div class="notif-head"><span class="gs-group">Notifikasi administrator</span>
    ${unread ? '<button type="button" class="btn btn-ghost btn-sm" id="notifReadAll">Tandai semua dibaca</button>' : ''}</div>
    ${notifHtml}`;
  host.querySelectorAll('[data-queue-idx]').forEach((b) => b.addEventListener('click', () => {
    const q = notifState.queues[Number(b.dataset.queueIdx)];
    window.closeSheet?.('sheetNotifications');
    switchScreen(q.screen);
    if (q.tab) window.setCrmTab?.(q.tab);
  }));
  const markRead = async (ids) => {
    const res = await supabaseFetch(`/rest/v1/admin_notifications?id=in.(${ids.map(encodeURIComponent).join(',')})`,
      { method: 'PATCH', data: { is_read: true }, headers: { Prefer: 'return=representation' } }).catch(() => null);
    if (res?.ok) {
      notifState.notifications.forEach((n) => { if (ids.includes(String(n.id))) n.is_read = true; });
      paintNotifBadges(); renderNotifPanel();
    }
  };
  host.querySelectorAll('[data-notif-read]').forEach((b) =>
    b.addEventListener('click', () => markRead([b.dataset.notifRead])));
  host.querySelector('#notifReadAll')?.addEventListener('click', () =>
    markRead(notifState.notifications.filter((n) => !n.is_read).map((n) => String(n.id))));
}

function initNotifications() {
  const open = async () => {
    window.openSheet?.('sheetNotifications');
    renderNotifPanel();
    await refreshNotifications();
    renderNotifPanel();
  };
  document.getElementById('notifBtn')?.addEventListener('click', open);
  document.getElementById('notifBtn-mobile')?.addEventListener('click', open);
  // Muat badge setelah data awal masuk; gagal = badge tetap tersembunyi.
  window.addEventListener('app:ready', () => { refreshNotifications().catch(() => {}); });
  setTimeout(() => { refreshNotifications().catch(() => {}); }, 4000);
  setTimeout(() => { refreshNotifications().catch(() => {}); }, 12000); // antrean klien termuat belakangan
}
