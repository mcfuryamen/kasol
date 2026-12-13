/* Shared receipt-path validation for the production and local Control proxies. */
const BUKTI_BUCKET = 'bukti';
const BUKTI_PATH_RE = /^(?:[A-Za-z0-9_-]{1,120}\/[0-9]{1,16}-[A-Za-z0-9_-]{8,64}|[A-Za-z0-9_-]{1,120}_[0-9]{8,16}_[A-Za-z0-9_-]{6,64})\.(?:jpe?g|png|webp)$/i;
const BUKTI_UNIT_RE = /^[A-Za-z0-9_-]{1,120}$/;

/** Normalize clients.bukti_url to an object path in the private `bukti` bucket. */
export function buktiObjectPath(value) {
  let s = String(value || '').trim();
  if (!s || s.length > 1200) return null;
  if (/^https?:\/\//i.test(s) || s.startsWith('/storage/v1/object/')) {
    const marker = '/storage/v1/object/';
    const idx = s.indexOf(marker);
    if (idx < 0) return null;
    s = s.slice(idx + marker.length).split('?')[0].split('#')[0];
    try { s = decodeURIComponent(s); } catch { return null; }
    const parts = s.split('/').filter(Boolean);
    let head = parts.shift();
    if (head === 'public' || head === 'sign' || head === 'authenticated') head = parts.shift();
    if (head !== BUKTI_BUCKET) return null;
    s = parts.join('/');
  }
  s = s.replace(/^\/+/, '');
  if (s.startsWith(BUKTI_BUCKET + '/')) s = s.slice(BUKTI_BUCKET.length + 1);
  return s || null;
}

/** Validate the accepted object-path shape and its unit prefix. */
export function buktiPathForUnit(objectPath, unitId) {
  const path = String(objectPath || '');
  const unit = String(unitId || '').trim();
  if (!unit || !BUKTI_UNIT_RE.test(unit)) return null;
  if (!path || path.length > 300) return null;
  if (path.includes('..') || path.includes('\\')) return null;
  if (/^(?:https?:|javascript:|data:)/i.test(path)) return null;
  if (!BUKTI_PATH_RE.test(path)) return null;
  const owned = path.startsWith(unit + '/') || path.startsWith(unit + '_');
  return owned ? path : null;
}

const IDE_BUKTI_PATH_RE = /^ide-bisnis\/[A-Za-z0-9_-]{1,120}\/[A-Za-z0-9_-]{1,120}\/[0-9]{1,16}-[A-Za-z0-9_-]{8,64}\.(?:jpe?g|png|webp)$/i;
const IDE_ORDER_RE = /^[A-Za-z0-9_-]{1,120}$/;

/** Validate an Ide Bisnis proof path: ide-bisnis/<gid>/<orderId>/<ts>-<rand>.<ext> */
export function buktiPathForIdeOrder(objectPath, orderId) {
  const path = String(objectPath || '');
  const order = String(orderId || '').trim();
  if (!order || !IDE_ORDER_RE.test(order)) return null;
  if (!path || path.length > 300 || path.includes('..') || path.includes('\\')) return null;
  if (!IDE_BUKTI_PATH_RE.test(path)) return null;
  return path.split('/')[2] === order ? path : null;
}
