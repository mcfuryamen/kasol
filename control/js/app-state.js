/**
 * Control Center Kasir Solo — App State
 * Single source of truth for all reactive state
 */

// --- Default Data ---
// Katalog BUKAN data lokal: sumber kebenaran = tabel `products` Supabase
// (dimuat catalog.js). Contoh lokal di sini pernah menimpa katalog live saat
// refresh Analitik/Dashboard (item contoh tidak punya appType -> KPI Rp0),
// jadi default-nya kosong jujur sampai data Supabase masuk.
export const DEFAULT_CATALOG = [];
// Pengaturan juga tidak dikarang di kode (angka/statistik contoh pernah
// tampil seolah nyata); nilai nyata datang dari storage/cloud settings.js.
export const DEFAULT_SETTINGS = {};

// --- Reactive State ---
export const STATE = {
  catalog: [],
  settings: {},
  leads: [],
  clients: [],
  stats: { visits: 0 },
  catalogError: null,
  licenseProducts: [],
  currentUser: null,
  isLoading: false
};

// --- Subscriber System ---
const subscribers = new Map(); // key -> Set<callback>

/**
 * Subscribe to state changes
 * @param {string} key - State key to watch
 * @param {Function} callback - Called with new value when key changes
 * @returns {Function} Unsubscribe function
 */
export function subscribe(key, callback) {
  if (!subscribers.has(key)) subscribers.set(key, new Set());
  subscribers.get(key).add(callback);
  return () => subscribers.get(key).delete(callback);
}

/**
 * Set state value and notify subscribers
 * @param {string} key - State key
 * @param {*} value - New value
 */
export function setState(key, value) {
  STATE[key] = value;
  subscribers.get(key)?.forEach(cb => cb(value));
}

/**
 * Get current state value
 * @param {string} key - State key
 * @returns {*}
 */
export function getState(key) {
  return STATE[key];
}

/**
 * Initialize state from storage
 * @param {Object} storage - Storage abstraction
 */
export async function initState(storage) {
  STATE.isLoading = true;
  notifyLoading(true);
  try {
    // Sengaja TIDAK membaca 'catalog' dari storage lokal: katalog live
    // dimuat catalog.js dari Supabase dan tidak boleh diganti salinan/
    // contoh lokal oleh init/refresh mana pun.
    const [settings, leads, stats] = await Promise.all([
      storage.get('settings', DEFAULT_SETTINGS),
      storage.get('leads', []),
      storage.get('stats', { visits: 0 })
    ]);
    setState('settings', { ...DEFAULT_SETTINGS, ...(settings || {}) });
    setState('leads', Array.isArray(leads) ? leads : []);
    setState('stats', stats && typeof stats === 'object' ? stats : { visits: 0 });
    return true;
  } catch (error) {
    // Jujur gagal: state lama dipertahankan, bukan diganti default contoh.
    console.error('Failed to init state:', error);
    return false;
  } finally {
    notifyLoading(false);
  }
}

function notifyLoading(isLoading) {
  STATE.isLoading = isLoading;
  subscribers.get('isLoading')?.forEach(cb => cb(isLoading));
}

/**
 * Refresh all data from storage
 * @param {Object} storage - Storage abstraction
 */
export async function refreshAll(storage) {
  STATE.isLoading = true;
  notifyLoading(true);
  try {
    // Sama seperti initState: katalog live Supabase tidak disentuh di sini.
    const [settings, leads, stats] = await Promise.all([
      storage.get('settings', DEFAULT_SETTINGS),
      storage.get('leads', []),
      storage.get('stats', { visits: 0 })
    ]);
    setState('settings', { ...DEFAULT_SETTINGS, ...(settings || {}) });
    setState('leads', Array.isArray(leads) ? leads : []);
    setState('stats', stats && typeof stats === 'object' ? stats : { visits: 0 });
    return true;
  } catch (error) {
    console.error('Failed to refresh:', error);
    return false;
  } finally {
    notifyLoading(false);
  }
}

// --- License Products State (separate key) ---
export async function loadLicenseProducts(storage) {
  try {
    const products = await storage.getLicenseProducts();
    if (Array.isArray(products)) {
      STATE.licenseProducts = products;
      subscribers.get('licenseProducts')?.forEach(cb => cb(products));
    }
    return true;
  } catch (error) {
    // Data lama dipertahankan; kegagalan dilaporkan ke pemanggil.
    console.error('Failed to load license products:', error);
    return false;
  }
}

export async function saveLicenseProducts(storage, products) {
  try {
    const ok = await storage.setLicenseProducts(products);
    if (!ok) return false;
    STATE.licenseProducts = products;
    subscribers.get('licenseProducts')?.forEach(cb => cb(products));
    return true;
  } catch (error) {
    console.error('Failed to save license products:', error);
    return false;
  }
}