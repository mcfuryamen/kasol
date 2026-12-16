/**
 * /api/cloudinary-sign — status + tanda tangan upload Cloudinary.
 * Ter-gate sesi admin Control yang sama dengan endpoint admin lain
 * (fail-closed).
 * - GET: status konfigurasi (env yang belum terisi disebut namanya;
 *   secret/api_key tidak pernah dikirim).
 * - POST { folder } atau { purpose }: signature signed; folder harus
 *   folder nama proyek yang baku (idebisnis, control, mitra, rosok,
 *   kaki5, dst., boleh + subfolder keperluan), purpose = nama proyek
 *   persis. Secret tidak meninggalkan server.
 * Panduan: control/docs/17-cloudinary.md
 */
import { checkAdminGate } from './_gate.js';
import { originAllowed } from './_auth.js';
import { cloudinaryStatus, mintCloudinarySignature } from './_cloudinary-core.js';

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'method_not_allowed' });
  }
  if (!originAllowed(req)) return res.status(403).json({ error: 'origin_not_allowed' });
  const gate = checkAdminGate(req);
  if (!gate.ok) return res.status(gate.code).json({ error: gate.error });
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET') return res.status(200).json(cloudinaryStatus());
  let body;
  try { body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {}); }
  catch { return res.status(400).json({ error: 'bad_json' }); }
  const minted = mintCloudinarySignature({
    folder: body.folder, purpose: body.purpose,
    public_id: body.public_id, context: body.context,
    overwrite: body.overwrite, invalidate: body.invalidate,
  });
  if (!minted.ok) return res.status(minted.code).json({ error: minted.error });
  return res.status(200).json({
    cloudName: minted.cloudName,
    apiKey: minted.apiKey,
    uploadPreset: minted.uploadPreset,
    timestamp: minted.timestamp,
    folder: minted.folder,
    ...(minted.public_id ? { public_id: minted.public_id } : {}),
    ...(minted.context ? { context: minted.context } : {}),
    ...(minted.overwrite ? { overwrite: true } : {}),
    ...(minted.invalidate ? { invalidate: true } : {}),
    signature: minted.signature,
  });
}
