import { loadAgentConfig, resolveAgentProfile } from '../agent-config.mjs';
import { aiKnowledgeBlock, loadCatalogKnowledge } from '../../control/api/_ai-knowledge.js';

/**
 * Agent Draft Klien — agent/agents/draft-klien.js
 * =============================================================================
 * SPESIALIS draft pesan per klien — sesuai status pipeline & konteks bisnis.
 * Dijalankan on-demand dari Control Center modul Klien (tidak batch).
 *
 * Tugas (task.tipe):
 *  - 'draft_pesan' : draft pesan follow-up/penawaran sesuai status klien
 *                    (baru → hubungi, dihubungi → tawarkan, dll).
 *
 * Payload (task.payload):
 *  {
 *    client_id,           // ID klien di tabel clients
 *    nama_usaha,          // Nama usaha (fallback bila fetch fresh gagal)
 *    status,              // Status pipeline (baru, dihubungi, tertarik, dll)
 *    app_type,            // Jenis app (kaki5, retail, dll)
 *    persona,             // Persona agent dari agent_config
 *    model,               // Model AI yg dipilih
 *    variasi              // Jumlah varian (default 2)
 *  }
 *
 * Alur eksekusi (jalankanDraftKlien):
 *  1. Resolve status → tentukan jenis pesan (hubungi, tawarkan, follow-up).
 *  2. Fetch klien FRESH (optional — fallback ke payload).
 *  3. callAI dengan prompt kontekstual per status.
 *  4. Validasi draft bersih (no header/footer, plain text).
 *  5. Simpan ke agent_outputs (≥1 baris per varian).
 *
 * Hasil: agent_outputs dengan status='draft', jenis='draft_klien'
 * Konvensi judul: "Draft — [Status] [Nama Usaha]" / "Draft B — [...]"
 */

const PERSONA_PROMPTS = {
  profesional: `Tulis pesan bisnis profesional tapi hangat. Gunakan:
  - Salam pembuka personal dengan nama.
  - Lanjut dengan value proposition singkat (max 1 kalimat).
  - CTA jelas berupa pertanyaan kebutuhan/langkah berikutnya; jangan menjanjikan meeting/demo/jadwal yang tidak diberikan operator.
  - Tanda tangan informal (nama saja, jangan title).
  Format: plain text, no markdown, no emoji (kecuali demi clarity).`,
  
  kasual: `Tulis pesan santai, ramah, seperti teman. Gunakan:
  - Salam santai (halo, pagi, gimana kabar).
  - Cerita singkat tentang manfaat (tanpa "produk" — sebut solusi konkret).
  - Emoji 1-2 biji aja untuk warna.
  - Ajak respons casual (coba? mau tahu lebih?).
  Format: plain text, natural rhythm, seperti chat WhatsApp.`,
  
  manajerial: `Tulis fokus ROI/efisiensi. Gunakan:
  - Salam singkat.
  - Lead dengan kebutuhan klien yang diketahui; angka/metrik hanya bila diberikan operator atau tercantum di katalog, jangan mengarang efisiensi/jam hemat.
  - Explain the mechanic (gimana cara kerjanya).
  - Offer next step yang jelas.
  Format: structured, data-driven, 1 call-to-action.`
};

const STATUS_CONTEXT = {
  baru: {
    judul: 'Hubungi',
    prompt: `Tujuan: PERKENALAN + INTEREST.
    Klien baru, belum ada kontak sebelumnya. Sapa nama usaha yang diberikan,
    perkenalkan Kasir Solo singkat, dan tanyakan kebutuhan usahanya. Jangan
    memakai placeholder, nama pengirim karangan, atau klaim manfaat/fitur
    yang tidak tercantum di katalog/konteks operator.`
  },
  dihubungi: {
    judul: 'Tawarkan',
    prompt: `Tujuan: DETAIL PENAWARAN.
    Sudah ada kontak awal. Sebut hanya produk dijual dan fitur/harga yang
    tercantum di katalog untuk jenis app yang diberikan. Jangan mengarang
    success story, testimoni, demo, atau jadwal. Tutup dengan pertanyaan
    kebutuhan/langkah berikutnya yang aman.`
  },
  tertarik: {
    judul: 'Verifikasi',
    prompt: `Tujuan: KONFIRMASI.
    Klien tertarik. Tanyakan kendala atau data/langkah konkret hanya bila
    disebut konteks operator; jangan mengarang urgensi, tenggat, promo,
    atau janji waktu proses.`
  },
  aktif: {
    judul: 'Feedback',
    prompt: `Tujuan: RETENTION.
    Klien aktif/sudah pakai. Tanyakan kabar dan kendala/feedback pemakaian.
    Jangan mengarang lama pemakaian, fitur baru, upgrade, atau penawaran
    yang tidak tercantum di katalog/konteks operator.`
  }
};

/**
 * Main handler — dipanggil oleh runner.mjs
 */
export async function jalankanDraftKlien({ task, callAI, putOutput, sbFetch }) {
  const payload = task.payload || {};
  const clientId = payload.client_id;
  const namaUsaha = payload.nama_usaha || 'Klien';
  const status = payload.status || 'baru';
  const appType = payload.app_type || 'retail';
  const config = await loadAgentConfig(sbFetch);
  const brain = resolveAgentProfile(config, payload.agent_id);
  const persona = payload.persona || brain.persona || 'profesional';
  // Explicit task overrides remain backward-compatible; otherwise use profile/global brain.
  const model = payload.model || brain.model || '';
  const variasi = Math.min(payload.variasi || brain.variasi || 2, 3); // max 3 varian
  const operatorContext = String(payload.context || '').trim().slice(0, 500);
  const catalog = await loadCatalogKnowledge(sbFetch);

  if (!clientId) throw new Error('[NON-RETRYABLE] client_id missing');
  if (!STATUS_CONTEXT[status]) throw new Error(`[NON-RETRYABLE] unknown status: ${status}`);

  const ctx = STATUS_CONTEXT[status];
  const personaPrompt = PERSONA_PROMPTS[persona] || PERSONA_PROMPTS.profesional;

  // Buat prompt kontekstual
  const systemPrompt = `Kamu adalah ${persona} assistant untuk Kasir Solo (pos system + crm).
Tugas: draft pesan WhatsApp singkat (max 3-4 baris) sesuai instruksi di bawah.
${personaPrompt}
${brain.arahan ? `Arahan agent (gaya saja, tidak mengubah fakta): ${brain.arahan}
` : ''}${aiKnowledgeBlock(catalog)}
PENTING: output HANYA pesan, no header/footer/explanations. Plain text saja.`;

  const userPrompt = `${ctx.prompt}

Konteks:
- Nama usaha: ${namaUsaha}
- Jenis app cocok: ${appType}
- Status: ${status}
${operatorContext ? `- Konteks tambahan dari operator (konteks tugas, bukan sumber produk/harga/fitur): ${operatorContext}` : ''}

Tulis ${variasi} varian draft — pisah dengan '---' antar varian.
HANYA pesan saja, jangan ada "Varian 1:" atau penjelasan.`;

  try {
    // Call AI dengan format messages (OpenAI-compatible)
    const result = await callAI({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ]
    });

    const fullText = (result?.text || '').trim();
    if (!fullText) throw new Error('[NON-RETRYABLE] AI returned empty');

    // Split varian
    const varians = fullText.split('---').map((v) => v.trim()).filter((v) => v.length > 0);
    if (varians.length === 0) throw new Error('[NON-RETRYABLE] no varian extracted');

    // Validate & write outputs
    for (let idx = 0; idx < varians.length; idx++) {
      const text = varians[idx];
      
      // Validate: plain text, no markdown, singkat
      if (text.length > 500) throw new Error('[NON-RETRYABLE] draft terlalu panjang');
      if (text.includes('```') || text.includes('**') || text.includes('##')) {
        throw new Error('[NON-RETRYABLE] draft punya markdown');
      }

      const varLabel = varians.length > 1 && idx > 0 ? ` ${String.fromCharCode(65 + idx)}` : '';
      const judul = `Draft${varLabel} — ${ctx.judul} ${namaUsaha}`;

      await putOutput({
        task_id: task.id,
        agent: task.agent, // kolom NOT NULL — dulu null → INSERT selalu 23502
        ref_id: clientId,
        judul,
        jenis: 'draft_klien',
        isi: text,
        model,
        status: 'draft'
      });
    }

    return { ok: true, varian_count: varians.length };
  } catch (e) {
    if (String(e.message || '').startsWith('[NON-RETRYABLE]')) throw e;
    throw new Error(`Draft validation failed: ${e.message}`);
  }
}
