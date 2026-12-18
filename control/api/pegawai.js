/** Satu fungsi serverless untuk modul Pegawai (batas Hobby 12 fungsi).
 * Kontrak lama dipertahankan via rewrite vercel.json:
 * /api/job-applications -> /api/pegawai?modul=cv
 * /api/employee-module  -> /api/pegawai?modul=pegawai */
import jobHandler from './_job-applications-handler.js';
import employeeHandler from './_employee-module-handler.js';
export default async function handler(req, res) {
  const modul = req.query?.modul || new URL(req.url, 'http://x').searchParams.get('modul');
  if (modul === 'cv') return jobHandler(req, res);
  if (modul === 'pegawai') return employeeHandler(req, res);
  return res.status(404).json({ error: 'modul_tidak_dikenal' });
}
