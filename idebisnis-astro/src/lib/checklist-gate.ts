/* Gerbang berurutan poin checklist (logika murni, tanpa React/
   jaringan): poin checklist hanya bisa diverifikasi sesudah
   SEMUA poin sebelumnya terverifikasi — poin-poin bab
   sebelumnya dan poin lebih awal dalam bab yang sama.
   Cerminan server: checklistPrerequisite di
   supabase/functions/ide-bisnis-learning/entitlement.ts
   (verify_checklist + save_worksheet menegakkannya; klien ini
   hanya tampilan/UX, bukan otoritas).
   Gerbang ini TIDAK mengunci materi: bab gratis (preview
   Bab 1–2 / paket gratis) tetap terbuka dibaca, yang terkunci
   hanya step checklist-nya. */

export interface ChecklistPoint {
  chapter: number;
  item: number;
}

/** Poin belum-terverifikasi paling awal sebelum target
    (chapter, item), atau undefined bila gerbang terbuka.
    Bab tanpa checklist tidak mengunci apa pun. */
export function checklistPrerequisite(
  checklistCounts: readonly number[],
  isVerified: (chapter: number, item: number) => boolean,
  chapter: number,
  item: number,
): ChecklistPoint | undefined {
  for (let p = 0; p < chapter; p++) {
    const total = checklistCounts[p] ?? 0;
    for (let j = 0; j < total; j++) {
      if (!isVerified(p, j)) return { chapter: p, item: j };
    }
  }
  for (let j = 0; j < item; j++) {
    if (!isVerified(chapter, j)) return { chapter, item: j };
  }
  return undefined;
}

/** Poin terkunci bila belum terverifikasi dan masih ada poin
    sebelumnya yang belum terverifikasi. Poin yang sudah
    terverifikasi tidak pernah terkunci: tetap bisa dibuka,
    diedit, atau dibatalkan (termasuk data lama yang dulu
    terverifikasi tidak berurutan). */
export function isChecklistItemLocked(
  checklistCounts: readonly number[],
  isVerified: (chapter: number, item: number) => boolean,
  chapter: number,
  item: number,
): boolean {
  if (isVerified(chapter, item)) return false;
  return (
    checklistPrerequisite(checklistCounts, isVerified, chapter, item) !==
    undefined
  );
}
