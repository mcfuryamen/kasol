/**
 * Penerimaan CV pelamar — sisi admin Control.
 * Aksi: list, update (status/catatan_admin), cv-url (signed URL).
 * Semua admin saja (gate di job-applications.js / server.js).
 * Skema: docs/job-applications-schema.sql (belum dijalankan produksi).
 */
const text = (v) => (typeof v === 'string' ? v : v == null ? '' : String(v));
export const JOB_APPLICATION_STATUSES = ['baru', 'dilihat', 'wawancara', 'diterima', 'ditolak'];
const CV_BUCKET = 'cv-pelamar';

export function makeJobApplicationsCore({ supabaseUrl, serviceKey }) {
  const base = text(supabaseUrl).replace(/\/$/, '');
  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    'Content-Type': 'application/json',
  };
  const rest = async (path, init = {}) => {
    const res = await fetch(`${base}/rest/v1${path}`, {
      ...init, headers: { ...headers, ...(init.headers || {}) },
      signal: AbortSignal.timeout(20_000),
    });
    const raw = await res.text();
    let json = null;
    try { json = raw ? JSON.parse(raw) : null; } catch { /* abaikan */ }
    if (!res.ok) throw new Error(`Supabase HTTP ${res.status}: ${raw.slice(0, 200)}`);
    return json;
  };

  const handle = async (body = {}) => {
    try {
      switch (text(body.action)) {
        case 'list': {
          const params = new URLSearchParams({
            select: '*', order: 'created_at.desc', limit: '200',
          });
          if (JOB_APPLICATION_STATUSES.includes(text(body.status))) {
            params.set('status', `eq.${text(body.status)}`);
          }
          if (text(body.posisi).trim()) params.set('posisi', `eq.${text(body.posisi).trim()}`);
          const rows = await rest(`/job_applications?${params}`);
          return { status: 200, json: { ok: true, applications: rows ?? [] } };
        }
        case 'update': {
          const id = text(body.id).trim();
          if (!id) return { status: 400, json: { ok: false, error: 'id_kurang' } };
          const fields = { updated_at: new Date().toISOString() };
          if (body.status !== undefined) {
            if (!JOB_APPLICATION_STATUSES.includes(text(body.status))) {
              return { status: 400, json: { ok: false, error: 'status_tidak_sah' } };
            }
            fields.status = text(body.status);
          }
          if (body.catatan_admin !== undefined) {
            fields.catatan_admin = text(body.catatan_admin).slice(0, 4000);
          }
          if (body.interview_at !== undefined) {
            fields.interview_at = text(body.interview_at).trim() || null;
            if (fields.interview_at && Number.isNaN(Date.parse(fields.interview_at))) {
              return { status: 400, json: { ok: false, error: 'jadwal_tidak_sah' } };
            }
          }
          if (body.interview_location !== undefined) {
            fields.interview_location = text(body.interview_location).slice(0, 300);
          }
          const rows = await rest(`/job_applications?id=eq.${encodeURIComponent(id)}`, {
            method: 'PATCH', headers: { Prefer: 'return=representation' },
            body: JSON.stringify(fields),
          });
          if (!rows?.length) return { status: 404, json: { ok: false, error: 'tidak_ada' } };
          return { status: 200, json: { ok: true, application: rows[0] } };
        }
        case 'hire': {
          // Diterima -> jadi data pegawai. Idempoten: employee_id yang
          // sudah ada tidak dibuatkan pegawai kedua.
          const id = text(body.id).trim();
          if (!id) return { status: 400, json: { ok: false, error: 'id_kurang' } };
          const rows = await rest(
            `/job_applications?id=eq.${encodeURIComponent(id)}&select=*&limit=1`);
          const app = rows?.[0];
          if (!app) return { status: 404, json: { ok: false, error: 'tidak_ada' } };
          if (app.employee_id) {
            return { status: 200, json: { ok: true, application: app, duplicate: true } };
          }
          const inserted = await rest('/employees', {
            method: 'POST', headers: { Prefer: 'return=representation' },
            body: JSON.stringify([{
              name: text(app.nama).trim(),
              wa: text(app.wa).trim() || null,
              email: text(app.email).trim() || null,
              role: 'operator', status: 'percobaan',
              joined_at: new Date().toISOString().slice(0, 10),
              note: `Diterima dari lamaran CV posisi ${text(app.posisi)}.`,
            }]),
          });
          const employee = inserted?.[0];
          if (!employee?.id) return { status: 502, json: { ok: false, error: 'pegawai_gagal' } };
          const updated = await rest(`/job_applications?id=eq.${encodeURIComponent(id)}`, {
            method: 'PATCH', headers: { Prefer: 'return=representation' },
            body: JSON.stringify({
              status: 'diterima', employee_id: employee.id,
              updated_at: new Date().toISOString(),
            }),
          });
          return { status: 200, json: { ok: true, application: updated?.[0] ?? app, employee } };
        }
        case 'cv-url': {
          const id = text(body.id).trim();
          if (!id) return { status: 400, json: { ok: false, error: 'id_kurang' } };
          const rows = await rest(
            `/job_applications?id=eq.${encodeURIComponent(id)}&select=cv_path,nama&limit=1`);
          const cvPath = text(rows?.[0]?.cv_path).trim();
          if (!cvPath) return { status: 404, json: { ok: false, error: 'cv_tidak_ada' } };
          if (cvPath.includes('..') || cvPath.startsWith('/')) {
            return { status: 400, json: { ok: false, error: 'cv_path_tidak_sah' } };
          }
          const res = await fetch(
            `${base}/storage/v1/object/sign/${CV_BUCKET}/${cvPath.split('/').map(encodeURIComponent).join('/')}`,
            {
              method: 'POST', headers,
              body: JSON.stringify({ expiresIn: 600 }),
              signal: AbortSignal.timeout(20_000),
            });
          const raw = await res.text();
          let json = null;
          try { json = raw ? JSON.parse(raw) : null; } catch { /* abaikan */ }
          if (!res.ok || !json?.signedURL) {
            return { status: 502, json: { ok: false, error: 'signed_url_gagal' } };
          }
          return {
            status: 200,
            json: { ok: true, url: `${base}/storage/v1${json.signedURL}`, expires_in: 600 },
          };
        }
        default:
          return { status: 400, json: { ok: false, error: 'action_tidak_dikenal' } };
      }
    } catch (e) {
      return { status: 502, json: { ok: false, error: 'server', message: text(e?.message).slice(0, 200) } };
    }
  };
  return { handle };
}
