/* Satu helper "tampil" untuk semua permukaan Ide Bisnis
   (keputusan pemilik: data katalog ikut Supabase apa adanya).
   Blueprint publik/dijual hanya bila statusnya tampil (katalog)
   atau tayang (CMS) DAN visible bukan false DAN active bukan
   false. Semantik terverifikasi di katalog produksi 2026-12-18:
   45 entri tampil+visible+active, 1 tampil+visible tapi
   active=false (dimatikan admin — tidak boleh tampil/checkout/
   rekomendasi), 2 draft+visible=false+active=false.
   Field visible/active yang tidak ada (undefined) tidak
   mematikan entri — hanya false eksplisit yang mematikan,
   sama seperti filter snapshot fetch-catalog. */
export interface ShownFields {
  status?: string | null;
  visible?: boolean | null;
  active?: boolean | null;
}

export function isShown(
  entry: ShownFields | null | undefined,
): boolean {
  if (!entry) return false;
  return (
    (entry.status === "tampil" || entry.status === "tayang") &&
    entry.visible !== false &&
    entry.active !== false
  );
}
