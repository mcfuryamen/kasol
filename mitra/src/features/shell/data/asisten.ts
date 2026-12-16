/**
 * Data Shell — gateway AI Asisten Mitra (Control). Satu-satunya jalur
 * fetch asisten; logic hanya merangkai jawaban. Gateway menolak origin
 * selain mitra.kasirsolo.com, jadi di beta/preview fungsi ini
 * mengembalikan null dan logic jatuh ke basis pengetahuan lokal.
 */
export async function tanyaAiAsisten(
  question: string,
  riwayat: Array<{ role: string; content: string }>
): Promise<string | null> {
  const dariEnv = import.meta.env.PUBLIC_AI_ASISTEN_URL as string | undefined;
  // Env hanya boleh menunjuk gateway Control resmi (audit 2026-12-16):
  // pertanyaan pengguna tidak boleh terkirim ke host lain gara-gara env.
  const envSah = dariEnv && /^https:\/\/(ctrl\.kasirsolo\.com|ctrlbeta\.vercel\.app)\//.test(dariEnv)
    ? dariEnv
    : '';
  const url =
    envSah ||
    (location.hostname === 'mitra.kasirsolo.com'
      ? 'https://ctrl.kasirsolo.com/api/ai-asisten'
      : 'https://ctrlbeta.vercel.app/api/ai-asisten');
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, konteks: 'mitra', riwayat: riwayat.slice(-6) }),
      signal: AbortSignal.timeout(45000),
    });
    if (!res.ok) return null;
    const j = await res.json().catch(() => null);
    const jawab = String(j?.answer || j?.text || '').trim();
    return jawab || null;
  } catch {
    return null;
  }
}
