-- USULAN COMPANY — BELUM DIJALANKAN. Jangan jalankan ke Supabase
-- produksi tanpa perintah eksplisit Amin (pemilik skema: Control).
--
-- Konteks: gid kanonis Akun Kasol = current_global_identity_id()
-- (text), BUKAN auth.uid() (Control pembelian-lisensi-rpc:28 +
-- hardware-gid-stok-satu-sumber.migration.sql). Proxy Company
-- POST /api/hardware-orders menyelesaikan gid dari JWT pembeli
-- lewat RPC ini sebelum create/proof; tanpa grant execute ke
-- authenticated, panggilan gagal dan proxy menolak jujur
-- (tidak jatuh ke auth uid mentah).
--
-- Yang diusulkan HANYA grant execute fungsi yang sudah ada.
-- Definisi fungsi tetap milik Control; file ini tidak membuat
-- atau mengubah fungsi/tabel apa pun.

grant execute on function public.current_global_identity_id()
  to authenticated;

-- Verifikasi sesudah dijalankan (sebagai pembeli login, JWT-nya):
--   POST /rest/v1/rpc/current_global_identity_id  body {}
--   -> "<gid>" (string) untuk akun yang punya identitas Kasol,
--      null untuk sesi tanpa identitas.
-- Pastikan gid itu sama dengan yang ditulis RPC checkout atomik
-- ke hardware_orders.global_identity_id untuk pembeli yang sama,
-- dan BUKAN auth user id-nya.
--
-- Rollback bila perlu:
--   revoke execute on function public.current_global_identity_id()
--     from authenticated;
