/**
 * Modul Pegawai — absensi, cuti & izin, gaji, dokumen, kinerja.
 * Admin saja (gate di employee-module.js / server.js).
 * Skema: docs/employee-module-schema.sql (belum dijalankan produksi).
 * Semua data dari Supabase; tabel belum ada -> error spesifik.
 */
const text = (v) => (typeof v === 'string' ? v : v == null ? '' : String(v));

export const EMPLOYEE_MODULE_TABLES = {
  employee_attendance: ['employee_id', 'tanggal', 'status', 'jam_masuk', 'jam_pulang', 'catatan'],
  employee_leave_requests: ['employee_id', 'jenis', 'mulai', 'selesai', 'alasan', 'status', 'catatan_admin'],
  employee_salary_components: ['employee_id', 'nama', 'jenis', 'jumlah', 'aktif'],
  employee_payroll_slips: ['employee_id', 'periode', 'komponen', 'total_pokok', 'total_tunjangan', 'total_potongan', 'total_bersih', 'catatan'],
  employee_documents: ['employee_id', 'judul', 'jenis', 'url', 'catatan'],
  employee_performance_notes: ['employee_id', 'tanggal', 'judul', 'isi', 'skor'],
};

export function makeEmployeeModuleCore({ supabaseUrl, serviceKey }) {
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
    if (!res.ok) {
      const missing = res.status === 404 || /PGRST205|42P01|does not exist|Could not find the table/i.test(raw);
      const err = new Error(missing
        ? 'Tabel modul Pegawai belum dibuat di Supabase. Jalankan SQL docs/employee-module-schema.sql dulu atas perintah Amin.'
        : `Supabase HTTP ${res.status}: ${raw.slice(0, 200)}`);
      err.code = missing ? 'tabel_belum_ada' : 'supabase';
      err.status = missing ? 503 : 502;
      throw err;
    }
    return json;
  };

  const pick = (table, row) => {
    const out = {};
    for (const field of EMPLOYEE_MODULE_TABLES[table]) {
      if (row[field] !== undefined) out[field] = row[field] === '' ? null : row[field];
    }
    return out;
  };

  const handle = async (body = {}) => {
    try {
      const table = text(body.table);
      if (!EMPLOYEE_MODULE_TABLES[table]) {
        return { status: 400, json: { ok: false, error: 'tabel_tidak_sah', message: 'Tabel modul Pegawai tidak dikenal.' } };
      }
      switch (text(body.action)) {
        case 'list': {
          const params = new URLSearchParams({ select: '*', order: 'created_at.desc', limit: '500' });
          if (text(body.employee_id).trim()) params.set('employee_id', `eq.${text(body.employee_id).trim()}`);
          if (text(body.periode).trim() && table === 'employee_payroll_slips') params.set('periode', `eq.${text(body.periode).trim()}`);
          const rows = await rest(`/${table}?${params}`);
          return { status: 200, json: { ok: true, rows: rows ?? [] } };
        }
        case 'insert': {
          const fields = pick(table, body.row || {});
          if (!fields.employee_id) return { status: 400, json: { ok: false, error: 'pegawai_kurang', message: 'Pilih pegawai dulu.' } };
          const rows = await rest(`/${table}`, {
            method: 'POST',
            headers: { Prefer: 'return=representation' },
            body: JSON.stringify(fields),
          });
          return { status: 200, json: { ok: true, row: Array.isArray(rows) ? rows[0] : rows } };
        }
        case 'update': {
          const id = text(body.id).trim();
          if (!id) return { status: 400, json: { ok: false, error: 'id_kurang' } };
          const fields = { ...pick(table, body.row || {}), updated_at: new Date().toISOString() };
          const rows = await rest(`/${table}?id=eq.${encodeURIComponent(id)}`, {
            method: 'PATCH',
            headers: { Prefer: 'return=representation' },
            body: JSON.stringify(fields),
          });
          return { status: 200, json: { ok: true, row: Array.isArray(rows) ? rows[0] : rows } };
        }
        case 'delete': {
          const id = text(body.id).trim();
          if (!id) return { status: 400, json: { ok: false, error: 'id_kurang' } };
          await rest(`/${table}?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
          return { status: 200, json: { ok: true } };
        }
        default:
          return { status: 400, json: { ok: false, error: 'aksi_tidak_sah' } };
      }
    } catch (e) {
      return { status: e.status || 502, json: { ok: false, error: e.code || 'server', message: e.message } };
    }
  };
  return { handle };
}
