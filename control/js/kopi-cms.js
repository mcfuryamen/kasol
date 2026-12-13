/**
 * CMS Konten Kopi Gerobakan — di dalam produk Ide Bisnis (Katalog).
 * Draf + status tersimpan PRIVAT di ide_bisnis_cms_documents (slug
 * kopi-gerobakan; tabel generik per blueprint, RLS deny — hanya service_role
 * lewat proxy admin). site_content ide_bisnis_cms_kopi_gerobakan HANYA
 * ditulis saat status Tayang (publikasi); menyimpan Draf tidak menyentuh
 * site_content. Harga/paket tidak disentuh.
 */
import { escapeHtml } from './utils.js';
import { showToast } from './toast.js';
import { confirmDialog } from './dialog.js';
import { supabaseFetch } from './api.js';
import { KOPI_CHAPTERS, KOPI_WORKSHEET, KOPI_SOP_DOCUMENTS } from './kopi-cms-data.js';

export const KOPI_CMS_KEY = 'ide_bisnis_cms_kopi_gerobakan';
export const KOPI_CMS_SLUG = 'kopi-gerobakan';
let privateMeta = {};
const FIELD_KEY_RE = /^[a-z0-9_]{1,60}$/;

let doc = null;
let savedJson = '';
let savedAt = null;
let tab = 'materi';
let selBab = 0;
let selSop = 0;
let saveTimer = null;
let saving = false;
let saveError = '';
let onBack = null;

function seedDocument() {
  const chapters = structuredClone(KOPI_CHAPTERS);
  return {
    status: 'draf',
    content: {
      chapters,
      worksheet: chapters.map((_, i) => structuredClone(KOPI_WORKSHEET[i] ?? [])),
      sop: structuredClone(KOPI_SOP_DOCUMENTS),
    },
  };
}

function validate(content) {
  const keys = new Set();
  for (const groups of content.worksheet) {
    for (const group of groups) {
      for (const field of group.fields) {
        if (!FIELD_KEY_RE.test(field.key)) return `Kunci field "${field.key || '(kosong)'}" tidak valid — hanya huruf kecil, angka, dan garis bawah.`;
        if (keys.has(field.key)) return `Kunci field "${field.key}" dipakai dua kali.`;
        keys.add(field.key);
      }
    }
  }
  return '';
}

function counts(content) {
  return {
    bab: content.chapters.length,
    section: content.chapters.reduce((a, c) => a + c.sections.length, 0),
    checklist: content.chapters.reduce((a, c) => a + c.checklist.length, 0),
    field: content.worksheet.reduce((a, g) => a + g.reduce((b, x) => b + x.fields.length, 0), 0),
    sop: content.sop.length,
  };
}

async function fetchDoc() {
  // Sumber utama: baris privat generik per blueprint.
  const res = await supabaseFetch(`/rest/v1/ide_bisnis_cms_documents?select=slug,title,status,content,meta,updated_at&slug=eq.${KOPI_CMS_SLUG}`);
  if (!res.ok) throw new Error(`Gagal memuat CMS privat (HTTP ${res.status})`);
  const row = (res.data || [])[0];
  if (row) {
    privateMeta = row.meta && typeof row.meta === 'object' ? row.meta : {};
    const content = row.content?.content ?? row.content;
    return { status: row.status === 'published' ? 'tayang' : 'draf', content, updatedAt: row.updated_at || null };
  }
  // Belum ada baris privat: baca legacy site_content sekali sebagai bahan
  // migrasi (tidak menulis apa pun). Simpan berikutnya masuk tabel privat.
  const legacy = await supabaseFetch(`/rest/v1/site_content?select=key,value&key=eq.${KOPI_CMS_KEY}`);
  if (!legacy.ok) throw new Error(`Gagal memuat CMS (HTTP ${legacy.status})`);
  return (legacy.data || [])[0]?.value ?? null;
}

async function writeDoc(value) {
  const tayang = value.status === 'tayang';
  privateMeta = {
    ...privateMeta,
    public_key: KOPI_CMS_KEY,
    ...(tayang ? { published_at: value.updatedAt } : {}),
  };
  // 1) Selalu simpan ke tabel privat (draf maupun tayang).
  const priv = await supabaseFetch('/rest/v1/ide_bisnis_cms_documents?on_conflict=slug', {
    method: 'POST',
    data: [{
      slug: KOPI_CMS_SLUG,
      title: 'Kopi Gerobakan',
      status: tayang ? 'published' : 'draft',
      content: value.content,
      meta: privateMeta,
      updated_at: value.updatedAt,
    }],
    headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
  });
  if (!priv.ok) throw new Error(`Gagal menyimpan draf CMS privat (HTTP ${priv.status})`);
  // 2) Publikasi HANYA saat Tayang. Draf tidak menulis site_content —
  //    versi tayang terakhir (bila ada) tetap yang dibaca pembeli.
  if (!tayang) return;
  const check = await supabaseFetch(`/rest/v1/site_content?select=key&key=eq.${KOPI_CMS_KEY}`);
  if (!check.ok) throw new Error(`Gagal cek baris publikasi CMS (HTTP ${check.status})`);
  const exists = (check.data || []).length > 0;
  const res = exists
    ? await supabaseFetch(`/rest/v1/site_content?key=eq.${KOPI_CMS_KEY}`, { method: 'PATCH', data: { value }, headers: { Prefer: 'return=representation' } })
    : await supabaseFetch('/rest/v1/site_content', { method: 'POST', data: { key: KOPI_CMS_KEY, value }, headers: { Prefer: 'return=representation' } });
  if (!res.ok) throw new Error(`Draf tersimpan privat, publikasi Tayang gagal (HTTP ${res.status})`);
}

function dirty() { return JSON.stringify(doc) !== savedJson; }

async function saveNow() {
  if (!doc || saving) return;
  const err = validate(doc.content);
  if (err) { saveError = err; renderSaveBar(); return; }
  saving = true; renderSaveBar();
  const snapshot = JSON.stringify(doc);
  try {
    await writeDoc({ ...doc, updatedAt: new Date().toISOString() });
    savedJson = snapshot;
    savedAt = new Date().toISOString();
    saveError = '';
  } catch (e) {
    saveError = e.message;
    showToast(e.message, 3500, 'error');
  } finally {
    saving = false;
    renderSaveBar();
  }
}

function scheduleSave() {
  renderSaveBar();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 1200);
}

/* ---------- binding generik: data-bind="content.chapters.0.title" ---------- */
function getPath(path) {
  return path.split('.').reduce((o, k) => (o == null ? o : o[k]), doc);
}
function setPath(path, value) {
  const parts = path.split('.');
  const last = parts.pop();
  const target = parts.reduce((o, k) => o[k], doc);
  target[last] = value;
}

function field(label, path, opts = {}) {
  const v = getPath(path) ?? '';
  const rows = Math.min(9, Math.max(2, Math.ceil(String(v).length / 92)));
  const input = opts.area
    ? `<textarea class="cms-input" rows="${rows}" data-bind="${path}" aria-label="${escapeHtml(label)}" placeholder="${escapeHtml(opts.placeholder || '')}">${escapeHtml(v)}</textarea>`
    : `<input class="cms-input" data-bind="${path}" value="${escapeHtml(v)}" aria-label="${escapeHtml(label)}" placeholder="${escapeHtml(opts.placeholder || '')}">`;
  return `<label class="cms-field"><span class="cms-field-label">${escapeHtml(label)}</span>${input}${opts.hint ? `<span class="cms-field-hint">${escapeHtml(opts.hint)}</span>` : ''}</label>`;
}

function tools(action, label) {
  return `<span class="cms-tools">
    <button type="button" class="cms-mini-btn" data-act="${action}-up" aria-label="Naikkan ${escapeHtml(label)}">↑</button>
    <button type="button" class="cms-mini-btn" data-act="${action}-down" aria-label="Turunkan ${escapeHtml(label)}">↓</button>
    <button type="button" class="cms-mini-btn danger" data-act="${action}-del" aria-label="Hapus ${escapeHtml(label)}">Hapus</button>
  </span>`;
}

function babChips() {
  return `<div class="cms-bab-chips" role="group" aria-label="Pilih bab">${doc.content.chapters.map((c, i) =>
    `<button type="button" class="${i === selBab ? 'on' : ''}" data-act="sel-bab" data-i="${i}" aria-pressed="${i === selBab}">Bab ${i + 1} · ${escapeHtml(c.title || 'Tanpa judul')}</button>`).join('')}</div>`;
}

function renderMateri() {
  const c = doc.content.chapters[selBab];
  if (!c) return '<div class="empty-state"><div class="empty-t">Belum ada bab</div></div>';
  const base = `content.chapters.${selBab}`;
  return `<div class="cms-layout">
    <aside class="cms-list" aria-label="Daftar bab">
      ${doc.content.chapters.map((ch, i) => `<button type="button" class="cms-list-item${i === selBab ? ' on' : ''}" data-act="sel-bab" data-i="${i}">
        <span class="cms-list-num">${i + 1}</span><span class="cms-list-main"><b>${escapeHtml(ch.title || 'Tanpa judul')}</b>
        <span>${ch.sections.length} section · checklist ${ch.checklist.length}</span></span></button>`).join('')}
      <button type="button" class="btn btn-outline btn-sm cms-add" data-act="add-bab">+ Tambah bab</button>
    </aside>
    <div class="cms-editor">
      <div class="cms-editor-head"><h4>Bab ${selBab + 1} dari ${doc.content.chapters.length}</h4>${tools('bab', `bab ${selBab + 1}`)}</div>
      ${field('Judul bab', `${base}.title`)}
      ${field('Subjudul', `${base}.subtitle`)}
      ${field('Ringkasan bab', `${base}.summary`, { area: true, hint: 'Tampil di awal bab pada tampilan pembeli.' })}
      <div class="cms-field"><span class="cms-field-label">Dokumen SOP terkait bab ini</span>
        <div class="cms-chip-picker">${doc.content.sop.map((s) => {
          const on = c.documents.includes(s.id);
          return `<button type="button" class="${on ? 'on' : ''}" data-act="toggle-sop-ref" data-id="${escapeHtml(s.id)}" aria-pressed="${on}">${on ? '✓ ' : ''}${escapeHtml(s.title)}</button>`;
        }).join('')}</div></div>
      <h4 class="cms-section-title">Materi section (${c.sections.length})</h4>
      ${c.sections.map((s, si) => `<section class="cms-block">
        <div class="cms-block-head"><b>Section ${si + 1}</b><span data-si="${si}">${tools('section', `section ${si + 1}`)}</span></div>
        ${field('Judul section', `${base}.sections.${si}.heading`)}
        <span class="cms-field-label">Paragraf</span>
        ${(s.paragraphs ?? []).map((p, pi) => `<div class="cms-row">${field(`Paragraf ${pi + 1}`, `${base}.sections.${si}.paragraphs.${pi}`, { area: true })}
          <span data-si="${si}" data-pi="${pi}">${tools('para', `paragraf ${pi + 1}`)}</span></div>`).join('')}
        <button type="button" class="cms-mini-btn" data-act="add-para" data-si="${si}">+ Tambah paragraf</button>
        <span class="cms-field-label" style="display:block;margin-top:10px">Poin-poin</span>
        ${(s.bullets ?? []).map((b, bi) => `<div class="cms-row">${field(`Poin ${bi + 1}`, `${base}.sections.${si}.bullets.${bi}`, { area: true })}
          <span data-si="${si}" data-pi="${bi}">${tools('bullet', `poin ${bi + 1}`)}</span></div>`).join('')}
        <button type="button" class="cms-mini-btn" data-act="add-bullet" data-si="${si}">+ Tambah poin</button>
        ${field('Catatan', `${base}.sections.${si}.note`, { area: true, placeholder: 'Opsional' })}
      </section>`).join('')}
      <button type="button" class="btn btn-outline btn-sm" data-act="add-section">+ Tambah section</button>
    </div>
  </div>`;
}

function renderChecklist() {
  const c = doc.content.chapters[selBab];
  if (!c) return '';
  return `${babChips()}<div class="cms-editor">
    <h4>Checklist Bab ${selBab + 1} — ${escapeHtml(c.title)}</h4>
    ${c.checklist.map((item, i) => `<div class="cms-row">${field(`Item ${i + 1}`, `content.chapters.${selBab}.checklist.${i}`, { area: true })}
      <span data-pi="${i}">${tools('check', `item checklist ${i + 1}`)}</span></div>`).join('')}
    <button type="button" class="btn btn-outline btn-sm" data-act="add-check">+ Tambah item checklist</button>
  </div>`;
}

function renderWorksheet() {
  const groups = doc.content.worksheet[selBab] ?? [];
  const c = doc.content.chapters[selBab];
  return `${babChips()}<div class="cms-editor">
    <h4>Worksheet Bab ${selBab + 1} — ${escapeHtml(c?.title || '')}</h4>
    ${groups.map((g, gi) => `<section class="cms-block">
      <div class="cms-block-head"><b>Grup untuk item checklist ${(g.checklistIndex ?? 0) + 1}</b>
        <span data-gi="${gi}">${tools('ws-group', `grup worksheet ${gi + 1}`)}</span></div>
      ${field('Petunjuk grup', `content.worksheet.${selBab}.${gi}.hint`, { area: true, placeholder: 'Opsional' })}
      ${g.fields.map((f, fi) => `<div class="cms-ws-field">
        <div class="cms-block-head"><b>Field ${fi + 1}${f.required ? ' · inti' : ''}</b>
          <span data-gi="${gi}" data-fi="${fi}">${tools('ws-field', `field ${fi + 1}`)}</span></div>
        <div class="field-grid">
          ${field('Kunci field', `content.worksheet.${selBab}.${gi}.fields.${fi}.key`)}
          ${field('Label', `content.worksheet.${selBab}.${gi}.fields.${fi}.label`)}
          <div class="cms-field"><span class="cms-field-label">Tipe</span>
            <div class="ide-seg" role="radiogroup">${['text', 'number', 'textarea'].map((t) =>
              `<button type="button" class="ide-seg-btn${f.type === t ? ' active' : ''}" data-act="ws-type" data-gi="${gi}" data-fi="${fi}" data-v="${t}">${t}</button>`).join('')}</div></div>
          ${field('Placeholder', `content.worksheet.${selBab}.${gi}.fields.${fi}.placeholder`)}
          ${field('Satuan', `content.worksheet.${selBab}.${gi}.fields.${fi}.unit`, { placeholder: 'Opsional' })}
          <div class="cms-field"><span class="cms-field-label">Field inti</span>
            <div class="ide-seg" role="radiogroup">
              <button type="button" class="ide-seg-btn${f.required ? ' active' : ''}" data-act="ws-required" data-gi="${gi}" data-fi="${fi}" data-v="1">Inti</button>
              <button type="button" class="ide-seg-btn${!f.required ? ' active' : ''}" data-act="ws-required" data-gi="${gi}" data-fi="${fi}" data-v="0">Opsional</button>
            </div></div>
        </div></div>`).join('')}
      <button type="button" class="cms-mini-btn" data-act="add-ws-field" data-gi="${gi}">+ Tambah field</button>
    </section>`).join('')}
    <button type="button" class="btn btn-outline btn-sm" data-act="add-ws-group">+ Tambah grup worksheet</button>
  </div>`;
}

function renderSop() {
  const s = doc.content.sop[selSop];
  if (!s) return '<div class="empty-state"><div class="empty-t">Belum ada dokumen SOP</div></div>';
  const base = `content.sop.${selSop}`;
  return `<div class="cms-layout">
    <aside class="cms-list" aria-label="Daftar dokumen SOP">
      ${doc.content.sop.map((d, i) => `<button type="button" class="cms-list-item${i === selSop ? ' on' : ''}" data-act="sel-sop" data-i="${i}">
        <span class="cms-list-num">${i + 1}</span><span class="cms-list-main"><b>${escapeHtml(d.title || 'Tanpa judul')}</b>
        <span>${escapeHtml(d.category)} · ${d.sections.length} bagian</span></span></button>`).join('')}
      <button type="button" class="btn btn-outline btn-sm cms-add" data-act="add-sop">+ Tambah dokumen SOP</button>
    </aside>
    <div class="cms-editor">
      <div class="cms-editor-head"><h4>Dokumen ${selSop + 1} dari ${doc.content.sop.length}</h4>${tools('sop', `dokumen ${selSop + 1}`)}</div>
      ${field('Judul dokumen', `${base}.title`)}
      ${field('Kategori', `${base}.category`)}
      ${field('Tujuan dokumen', `${base}.purpose`, { area: true })}
      ${field('Kapan dipakai', `${base}.useWhen`, { area: true })}
      ${s.sections.map((sec, si) => `<section class="cms-block">
        <div class="cms-block-head"><b>Bagian ${si + 1}</b><span data-si="${si}">${tools('sop-section', `bagian ${si + 1}`)}</span></div>
        ${field('Judul bagian', `${base}.sections.${si}.heading`)}
        ${sec.items.map((item, ii) => `<div class="cms-row">${field(`Poin ${si + 1}.${ii + 1}`, `${base}.sections.${si}.items.${ii}`, { area: true })}
          <span data-si="${si}" data-pi="${ii}">${tools('sop-item', `poin ${ii + 1}`)}</span></div>`).join('')}
        <button type="button" class="cms-mini-btn" data-act="add-sop-item" data-si="${si}">+ Tambah poin</button>
      </section>`).join('')}
      <button type="button" class="btn btn-outline btn-sm" data-act="add-sop-section">+ Tambah bagian</button>
    </div>
  </div>`;
}

function renderPreview() {
  return `<div class="cms-preview">
    <p class="cms-sub">Pratinjau isi seperti dibaca pembeli. Status saat ini: <b>${doc.status === 'tayang' ? 'Tayang' : 'Draf'}</b>.</p>
    ${doc.content.chapters.map((c, i) => `<article class="cms-block">
      <h4>Bab ${i + 1}. ${escapeHtml(c.title)}</h4>
      <p><i>${escapeHtml(c.subtitle)}</i></p><p>${escapeHtml(c.summary)}</p>
      ${c.sections.map((s) => `<h5>${escapeHtml(s.heading)}</h5>
        ${(s.paragraphs ?? []).map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
        ${(s.bullets ?? []).length ? `<ul>${s.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>` : ''}
        ${s.note ? `<p class="cms-note">${escapeHtml(s.note)}</p>` : ''}`).join('')}
      ${c.checklist.length ? `<h5>Checklist bab ini</h5><ul>${c.checklist.map((x) => `<li>${escapeHtml(x)}</li>`).join('')}</ul>` : ''}
    </article>`).join('')}
    <h4>Dokumen SOP (${doc.content.sop.length})</h4>
    ${doc.content.sop.map((s) => `<article class="cms-block"><h5>${escapeHtml(s.title)}</h5>
      <p><b>Tujuan:</b> ${escapeHtml(s.purpose)}</p><p><b>Kapan dipakai:</b> ${escapeHtml(s.useWhen)}</p>
      ${s.sections.map((sec, si) => `<p><b>${si + 1}. ${escapeHtml(sec.heading)}</b></p>
        <ol>${sec.items.map((x) => `<li>${escapeHtml(x)}</li>`).join('')}</ol>`).join('')}
    </article>`).join('')}
  </div>`;
}

function renderSaveBar() {
  const el = document.getElementById('kopiCmsSaveNote');
  if (!el || !doc) return;
  const err = validate(doc.content);
  el.textContent = err || (saveError ? `Gagal menyimpan: ${saveError}` : saving ? 'Menyimpan…'
    : dirty() ? 'Ada perubahan — tersimpan otomatis sesaat lagi'
    : savedAt ? `Tersimpan di Control · ${new Date(savedAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })} WIB`
    : 'Isi awal perdalan terbaru — belum pernah disimpan di Control');
  el.className = (err || saveError) ? 'cms-save-error' : 'cms-save-note';
  const btn = document.getElementById('kopiCmsSaveBtn');
  if (btn) btn.disabled = !dirty() || saving || Boolean(err);
}

function render() {
  const root = document.getElementById('kopiCmsRoot');
  if (!root || !doc) return;
  const total = counts(doc.content);
  const tabs = [
    ['materi', `Bab & Materi · ${total.bab}`],
    ['checklist', `Checklist · ${total.checklist}`],
    ['worksheet', `Worksheet · ${total.field} field`],
    ['sop', `Dokumen SOP · ${total.sop}`],
    ['pratinjau', 'Pratinjau Pembeli'],
  ];
  root.innerHTML = `
    <button type="button" class="cms-back" data-act="back">← Kembali ke Ide Bisnis</button>
    <div class="cms-head">
      <div style="flex:1;min-width:220px">
        <h3 style="margin:0;font-size:19px">CMS Konten — Kopi Gerobakan</h3>
        <p class="cms-sub">Isi ditulis di sini seperti artikel; status Draf/Tayang kamu yang putuskan. Versi Tayang yang dibaca web pembeli, jadi konten baru tidak perlu deploy.</p>
        <div class="cms-counts">
          <span class="tag-pill">${total.bab} bab</span><span class="tag-pill">${total.section} section</span>
          <span class="tag-pill">Checklist ${total.checklist}</span><span class="tag-pill">Worksheet ${total.field} field</span>
          <span class="tag-pill">${total.sop} dokumen SOP</span>
        </div>
      </div>
      <div class="cms-status-box">
        <div class="cms-status-label">Status blueprint</div>
        <div class="ide-seg" role="group" aria-label="Status Draf atau Tayang">
          <button type="button" class="ide-seg-btn${doc.status === 'draf' ? ' active' : ''}" data-act="status" data-v="draf">Draf</button>
          <button type="button" class="ide-seg-btn${doc.status === 'tayang' ? ' active' : ''}" data-act="status" data-v="tayang">Tayang</button>
        </div>
        <p class="cms-status-note">${doc.status === 'draf' ? 'Draf: tersimpan privat di Control, tidak diterbitkan. Versi Tayang terakhir (bila ada) tetap dibaca pembeli.' : 'Tayang: versi inilah yang diterbitkan dan dibaca web pembeli.'}</p>
      </div>
    </div>
    <div class="cms-savebar">
      <span id="kopiCmsSaveNote" role="status"></span>
      <button type="button" class="btn btn-outline btn-sm" data-act="reset">Kembalikan isi awal</button>
      <button type="button" class="btn btn-primary btn-sm" id="kopiCmsSaveBtn" data-act="save">Simpan</button>
    </div>
    <p class="cms-scope">Draf tersimpan privat (<b>ide_bisnis_cms_documents · ${KOPI_CMS_SLUG}</b>); hanya status Tayang yang diterbitkan ke <b>site_content.${KOPI_CMS_KEY}</b>. Harga dan paket tidak diubah CMS ini.</p>
    <div class="cms-tabs" role="tablist" aria-label="Bagian CMS Kopi Gerobakan">
      ${tabs.map(([k, label]) => `<button type="button" class="${tab === k ? 'on' : ''}" data-act="tab" data-v="${k}">${label}</button>`).join('')}
    </div>
    ${tab === 'materi' ? renderMateri() : tab === 'checklist' ? renderChecklist() : tab === 'worksheet' ? renderWorksheet() : tab === 'sop' ? renderSop() : renderPreview()}`;
  renderSaveBar();
}

function move(arr, i, dir) {
  const t = i + dir;
  if (t < 0 || t >= arr.length) return false;
  [arr[i], arr[t]] = [arr[t], arr[i]];
  return true;
}

async function handleAction(btn) {
  const act = btn.dataset.act;
  const i = parseInt(btn.dataset.i || '-1', 10);
  const si = parseInt(btn.closest('[data-si]')?.dataset.si ?? btn.dataset.si ?? '-1', 10);
  const pi = parseInt(btn.closest('[data-pi]')?.dataset.pi ?? '-1', 10);
  const gi = parseInt(btn.dataset.gi ?? btn.closest('[data-gi]')?.dataset.gi ?? '-1', 10);
  const fi = parseInt(btn.dataset.fi ?? btn.closest('[data-fi]')?.dataset.fi ?? '-1', 10);
  const chapter = doc.content.chapters[selBab];
  const sopDoc = doc.content.sop[selSop];
  const rerender = () => { render(); scheduleSave(); };

  if (act === 'back') {
    if (dirty() && !validate(doc.content)) { await saveNow(); if (saveError) return; }
    else if (dirty() && validate(doc.content)) {
      if (!(await confirmDialog('Ada perubahan yang belum bisa disimpan. Tetap kembali dan buang perubahan itu?'))) return;
    }
    onBack?.();
    return;
  }
  if (act === 'tab') { tab = btn.dataset.v; render(); return; }
  if (act === 'status') { doc.status = btn.dataset.v; rerender(); return; }
  if (act === 'save') { clearTimeout(saveTimer); await saveNow(); return; }
  if (act === 'reset') {
    if (!(await confirmDialog('Buang semua editan dan kembalikan isi awal Kopi Gerobakan?'))) return;
    const seed = seedDocument(); seed.status = doc.status; doc = seed;
    tab = 'materi'; selBab = 0; selSop = 0; rerender(); return;
  }
  if (act === 'sel-bab') { selBab = i; render(); return; }
  if (act === 'sel-sop') { selSop = i; render(); return; }
  if (act === 'add-bab') {
    doc.content.chapters.push({ title: 'Bab baru', subtitle: '', summary: '', sections: [{ heading: 'Section baru', paragraphs: [''] }], documents: [], checklist: [] });
    doc.content.worksheet.push([]);
    selBab = doc.content.chapters.length - 1; rerender(); return;
  }
  if (act === 'add-sop') {
    const n = doc.content.sop.length + 1;
    doc.content.sop.push({ id: `sop-baru-${Date.now()}`, category: '', title: `Dokumen SOP ${n}`, purpose: '', useWhen: '', sections: [{ heading: 'Bagian baru', items: [''] }] });
    selSop = doc.content.sop.length - 1; rerender(); return;
  }
  if (act === 'toggle-sop-ref') {
    const id = btn.dataset.id;
    chapter.documents = chapter.documents.includes(id) ? chapter.documents.filter((x) => x !== id) : [...chapter.documents, id];
    rerender(); return;
  }
  if (act === 'add-section') { chapter.sections.push({ heading: 'Section baru', paragraphs: [''] }); rerender(); return; }
  if (act === 'add-para') { const s = chapter.sections[si]; s.paragraphs = [...(s.paragraphs ?? []), '']; rerender(); return; }
  if (act === 'add-bullet') { const s = chapter.sections[si]; s.bullets = [...(s.bullets ?? []), '']; rerender(); return; }
  if (act === 'add-check') { chapter.checklist.push(''); rerender(); return; }
  if (act === 'add-ws-group') { (doc.content.worksheet[selBab] ??= []).push({ checklistIndex: 0, hint: '', fields: [] }); rerender(); return; }
  if (act === 'add-ws-field') {
    doc.content.worksheet[selBab][gi].fields.push({ key: `field_baru_${Date.now() % 100000}`, label: '', type: 'text', placeholder: '' });
    rerender(); return;
  }
  if (act === 'ws-type') { doc.content.worksheet[selBab][gi].fields[fi].type = btn.dataset.v; rerender(); return; }
  if (act === 'ws-required') { doc.content.worksheet[selBab][gi].fields[fi].required = btn.dataset.v === '1'; rerender(); return; }
  if (act === 'add-sop-section') { sopDoc.sections.push({ heading: 'Bagian baru', items: [''] }); rerender(); return; }
  if (act === 'add-sop-item') { sopDoc.sections[si].items.push(''); rerender(); return; }

  // Gerak/hapus generik: <target>-up|down|del
  const m = act.match(/^(.+)-(up|down|del)$/);
  if (!m) return;
  const [, target, op] = m;
  const dir = op === 'up' ? -1 : 1;
  const lists = {
    bab: () => [doc.content.chapters, selBab, (v) => { selBab = v; }],
    section: () => [chapter.sections, si],
    para: () => [chapter.sections[si].paragraphs, pi],
    bullet: () => [chapter.sections[si].bullets, pi],
    check: () => [chapter.checklist, pi],
    'ws-group': () => [doc.content.worksheet[selBab], gi],
    'ws-field': () => [doc.content.worksheet[selBab][gi].fields, fi],
    sop: () => [doc.content.sop, selSop, (v) => { selSop = v; }],
    'sop-section': () => [sopDoc.sections, si],
    'sop-item': () => [sopDoc.sections[si].items, pi],
  };
  const entry = lists[target]?.();
  if (!entry) return;
  const [arr, idx, setSel] = entry;
  if (op === 'del') {
    if (target === 'bab' && arr.length <= 1) { showToast('Minimal satu bab', 2000, 'info'); return; }
    if (!(await confirmDialog('Hapus item ini?'))) return;
    arr.splice(idx, 1);
    if (target === 'bab') { doc.content.worksheet.splice(idx, 1); selBab = Math.max(0, Math.min(selBab, doc.content.chapters.length - 1)); }
    if (target === 'sop') selSop = Math.max(0, Math.min(selSop, doc.content.sop.length - 1));
  } else {
    if (!move(arr, idx, dir)) return;
    if (target === 'bab') move(doc.content.worksheet, idx, dir);
    setSel?.(idx + dir);
  }
  rerender();
}

/** Buka CMS Kopi di dalam wadah yang diberikan catalog.js. */
export async function openKopiCms(container, back) {
  onBack = back;
  container.innerHTML = '<div class="cms-loading"><p>Memuat CMS Kopi Gerobakan…</p></div>';
  try {
    const stored = await fetchDoc();
    if (stored && stored.content) {
      doc = { status: stored.status === 'tayang' ? 'tayang' : 'draf', content: stored.content };
      savedJson = JSON.stringify(doc);
      savedAt = stored.updatedAt || null;
    } else {
      doc = seedDocument();
      savedJson = '';
      savedAt = null;
    }
  } catch (e) {
    container.innerHTML = `<div class="empty-state"><div class="empty-t">CMS belum bisa dimuat</div>
      <div class="empty-d">${escapeHtml(e.message)}</div>
      <button type="button" class="btn btn-outline btn-sm" id="kopiCmsRetry">Coba lagi</button>
      <button type="button" class="btn btn-outline btn-sm" id="kopiCmsBackErr">Kembali</button></div>`;
    container.querySelector('#kopiCmsRetry')?.addEventListener('click', () => openKopiCms(container, back));
    container.querySelector('#kopiCmsBackErr')?.addEventListener('click', () => back?.());
    return;
  }
  tab = 'materi'; selBab = 0; selSop = 0; saveError = '';
  container.innerHTML = '<div class="cms" id="kopiCmsRoot"></div>';
  const root = container.querySelector('#kopiCmsRoot');
  root.addEventListener('input', (e) => {
    const path = e.target.dataset?.bind;
    if (!path) return;
    setPath(path, e.target.value);
    scheduleSave();
  });
  root.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-act]');
    if (btn) handleAction(btn);
  });
  render();
}
