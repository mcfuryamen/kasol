// ==================== SERVICE WORKER ACCESS (ESM) ====================
// Satu-satunya titik baca navigator.serviceWorker. Di konteks sandboxed
// (mis. Ruang Muse tanpa allow-same-origin) MEMBACA propertinya saja
// melempar SecurityError sinkron, jadi pola 'serviceWorker' in navigator
// tidak cukup. Konteks yang melarang SW dilewati diam-diam (null);
// di domain live perilaku PWA tidak berubah.
export function getServiceWorker() {
  try {
    return navigator.serviceWorker || null;
  } catch (_) {
    return null;
  }
}
