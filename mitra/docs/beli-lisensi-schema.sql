-- ═══════════════════════════════════════════════════════════════════
-- DRAF migrasi Modul Beli Lisensi di Pesananku (Mitra)
-- Keputusan Amin 19 Des 2026: pembayaran KEDUANYA — potong saldo fee
-- + transfer/QRIS manual unggah bukti diverifikasi admin. Lisensi
-- menempel Akun Kasol (licenses per global_identity_id+app_type) dan
-- mengalir ke aplikasi terkait; beli dari aplikasi sendiri maupun
-- dashboard Mitra = satu sumber lisensi yang sama.
--
-- STATUS: DRAF — BELUM DIJALANKAN. Menjalankan file ini ke Supabase
-- produksi (hhywrvedlwljawgxzpkq) butuh perintah eksplisit Amin.
-- PAKET LISENSI (format final supabase-perbaikan/
-- lisensi-00-audit-dan-desain.md): harga paket di kolom produk
-- products.license_price_annual (12 bulan) /
-- license_price_lifetime (seumur hidup), NULL = paket tidak
-- dijual; kunci paket tahunan|seumur_hidup; entitlement
-- licenses.package_key. Tabel license_packages DIBUANG fase
-- contract — file ini tidak merujuknya. Urutan aktivasi: migrasi
-- expand lisensi (kolom harga + package_key) dulu, baru file ini.
-- Harga tahunan diisi Amin lewat Control; jangan tebak harga.
-- TODO kontrak: nama argumen RPC buat pesanan (p_product_id,
-- p_package_key) belum ditetapkan dokumen supabase-perbaikan —
-- sesuaikan bila Control menetapkan nama lain sebelum aktivasi.
-- Pola mengikuti hardware_orders + account_my_hardware_orders.
--
-- AUDIT 19 Des 2026 sore (sebelum Amin memutuskan aktivasi) — draf
-- awal TIDAK aman dijalankan apa adanya, sudah diperbaiki di file ini:
--  1. global_identities.id itu TEXT dan gid sesi diambil lewat
--     current_global_identity_id(), BUKAN auth.uid() (auth user ≠ gid).
--     Draf awal memakai uuid + auth.uid(): FK-nya gagal dibuat dan
--     lisensinya akan menempel ke identitas yang salah.
--  2. "Saldo fee" = balance_for_license dari account_my_ide_referral
--     (fee siap cair turunan referral_items dikurangi pencairan),
--     BUKAN referral_wallets.rupiah_balance (dompet poin). Karena
--     saldo itu turunan, potongannya dicatat sebagai pesanan
--     saldo_fee berstatus aktif dan account_my_ide_referral di bawah
--     mengurangkannya — tanpa itu fee yang sama bisa dipakai berulang
--     dan tetap dicairkan.
--  3. Kode referral/promo divalidasi referral_validate_code dan
--     diskonnya benar-benar mengurangi nominal bayar (draf awal
--     menyimpan kode tapi diskon selalu 0).
--  4. Instruksi bayar transfer dibaca dari settings qris_url/bank_info
--     yang sama dengan checkout Company/Ide Bisnis (tidak mengarang
--     rekening baru); kosong = tersedia:false, UI wajib jujur.
-- Perbandingan live 19 Des 2026 (pg_get_functiondef, baca saja):
-- definisi LIVE account_my_ide_referral SAMA PERSIS dengan salinan
-- bagian 9 kecuali pengurangan license_orders — tidak ada bagian
-- live yang lebih baru, jadi bagian 9 aman menggantikannya.
-- Settings tujuan bayar live terisi: qris_url ada, bank_info ada
-- (OCBC NISP + nomor + nama).
-- ═══════════════════════════════════════════════════════════════════

-- 1) Paket lisensi: kolom produk, bukan tabel paket.
--    products.license_price_annual / license_price_lifetime
--    (migrasi expand supabase-perbaikan), NULL = paket tidak
--    dijual, dua-duanya NULL = belum dijual. UI menurunkan paket
--    dari kolom itu; RPC buat pesanan membaca harga dari kolom
--    produk di server sesuai p_package_key — bukan dari klien.

-- 2) Pesanan lisensi
create table if not exists public.license_orders (
  id uuid primary key default gen_random_uuid(),
  global_identity_id text not null references public.global_identities(id),
  product_id uuid references public.products(id),
  package_key text not null check (package_key in ('tahunan','seumur_hidup')),
  package_label text,                         -- snapshot label paket ('Tahunan'/'Seumur Hidup')
  app_type text not null,
  product_name text not null,                 -- snapshot nama saat pesan
  price_amount bigint not null check (price_amount > 0),  -- snapshot harga paket server
  license_months int check (license_months is null or license_months > 0), -- snapshot durasi (12 = tahunan, null = seumur hidup)
  method text not null check (method in ('saldo_fee', 'transfer_manual')),
  status text not null default 'menunggu_bayar'
    check (status in ('menunggu_bayar','menunggu_verifikasi','lunas','aktif','ditolak','batal')),
  unique_code int,                            -- kode unik transfer (1-999)
  payable_amount bigint not null,             -- price_amount + unique_code (transfer)
  bukti_url text,                             -- path bucket privat license-proofs
  referral_code text,
  promo_code text,
  discount_amount bigint not null default 0,
  discount_source text,
  amount_before_discount bigint,
  license_id uuid references public.licenses(id),
  verified_by uuid,
  verified_at timestamptz,
  reject_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists license_orders_gid_idx
  on public.license_orders (global_identity_id, created_at desc);
create index if not exists license_orders_status_idx
  on public.license_orders (status, created_at desc);

alter table public.license_orders enable row level security;
-- Tanpa policy publik: akses hanya lewat RPC security definer di bawah
-- (pola hardware_orders). Grant tabel tidak diberikan ke anon/authenticated.

-- 3) Bucket bukti transfer privat
insert into storage.buckets (id, name, public)
values ('license-proofs', 'license-proofs', false)
on conflict (id) do nothing;
-- Policy storage: authenticated hanya folder miliknya sendiri
-- (path: <global_identity_id>/<order_id>/<file>); admin membaca via
-- service role di Control.
drop policy if exists license_proofs_insert_own on storage.objects;
create policy license_proofs_insert_own on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'license-proofs'
    and (storage.foldername(name))[1] = public.current_global_identity_id()
  );
drop policy if exists license_proofs_select_own on storage.objects;
create policy license_proofs_select_own on storage.objects
  for select to authenticated
  using (
    bucket_id = 'license-proofs'
    and (storage.foldername(name))[1] = public.current_global_identity_id()
  );
-- Tanpa policy update/delete untuk authenticated: bukti yang sudah
-- terkirim tidak bisa diganti diam-diam; unggah ulang = file baru
-- lalu account_submit_license_proof menunjuk path terbaru.

-- 3b) Instruksi bayar dari settings (pola checkout Company):
-- qris_url = {url}, bank_info = {bank, account_number, account_name}.
-- Data sebagian tidak ditampilkan; kosong = tersedia:false.
create or replace function public.license_payment_instruction()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_qris text;
  v_bank jsonb;
begin
  select nullif(btrim(value->>'url'), '') into v_qris
    from public.settings where key = 'qris_url';
  if v_qris is not null and v_qris !~ '^https://' then v_qris := null; end if;
  select value into v_bank from public.settings where key = 'bank_info';
  if v_bank is null
     or nullif(btrim(coalesce(v_bank->>'bank', '')), '') is null
     or nullif(btrim(coalesce(v_bank->>'account_number', '')), '') is null
     or nullif(btrim(coalesce(v_bank->>'account_name', '')), '') is null then
    v_bank := null;
  end if;
  return jsonb_build_object(
    'tersedia', (v_qris is not null or v_bank is not null),
    'qris', jsonb_build_object('tersedia', v_qris is not null, 'image_url', v_qris),
    'bank', case when v_bank is null
      then jsonb_build_object('tersedia', false, 'bank', null,
                              'account_number', null, 'account_name', null)
      else jsonb_build_object('tersedia', true,
                              'bank', v_bank->>'bank',
                              'account_number', v_bank->>'account_number',
                              'account_name', v_bank->>'account_name')
    end);
end;
$$;
revoke all on function public.license_payment_instruction() from public, anon;
grant execute on function public.license_payment_instruction() to authenticated;

-- 4) Helper internal: aktifkan/perpanjang lisensi akun+app_type
--    (dipakai jalur saldo fee atomik dan verifikasi admin).
create or replace function public.license_order_activate(p_order_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  o public.license_orders%rowtype;
  lic public.licenses%rowtype;
  new_expiry timestamptz;
begin
  select * into o from public.license_orders where id = p_order_id for update;
  if not found then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  if o.status = 'aktif' then
    return jsonb_build_object('ok', true, 'code', 'already_active', 'license_id', o.license_id);
  end if;

  select * into lic from public.licenses
   where global_identity_id = o.global_identity_id and app_type = o.app_type
   order by created_at desc limit 1 for update;

  new_expiry := case
    when o.package_key = 'seumur_hidup' then null
    when lic.id is not null and lic.expires_at > now()
      then lic.expires_at + make_interval(months => o.license_months)
    else now() + make_interval(months => o.license_months)
  end;

  if lic.id is null then
    insert into public.licenses (global_identity_id, product_id, app_type, plan, status, expires_at, package_key, price_paid_amount)
    values (o.global_identity_id, o.product_id, o.app_type, 'single', 'active', new_expiry, o.package_key, greatest(0, o.price_amount - o.discount_amount))
    returning * into lic;
  else
    update public.licenses
       set status = 'active', expires_at = new_expiry,
           package_key = o.package_key,
           price_paid_amount = greatest(0, o.price_amount - o.discount_amount),
           updated_at = now()
     where id = lic.id
    returning * into lic;
  end if;

  update public.license_orders
     set status = 'aktif', license_id = lic.id, updated_at = now()
   where id = o.id;

  -- Referral: catat item terverifikasi bila kode milik orang lain
  -- (referral_record_verified_item menolak/mengabaikan kode sendiri
  -- sesuai kontrak existing; fee tier Bronze 8/Silver 10/Gold 15,
  -- cap Rp300.000/item).
  if o.referral_code is not null and o.referral_code <> '' then
    perform public.referral_record_verified_item(
      o.app_type, o.id::text, o.app_type, o.global_identity_id,
      greatest(0, o.price_amount - o.discount_amount), o.referral_code,
      now(), false, o.discount_amount, o.promo_code);
  end if;

  return jsonb_build_object('ok', true, 'license_id', lic.id, 'expires_at', lic.expires_at);
end;
$$;
revoke all on function public.license_order_activate(uuid) from public, anon, authenticated;

-- 5) RPC authenticated: buat pesanan.
--    Harga dibaca dari kolom produk di server sesuai kunci paket —
--    client hanya mengirim product_id + package_key + metode +
--    kode. Kolom harga paket wajib terisi dan produknya
--    live+active+visible. Metode saldo_fee langsung
--    memotong saldo dan mengaktifkan lisensi dalam satu transaksi;
--    saldo kurang = ditolak tanpa pesanan menggantung.
create or replace function public.account_create_license_order(
  p_product_id uuid,
  p_package_key text,
  p_method text,
  p_referral_code text default null,
  p_promo_code text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  gid text;
  v_harga bigint;
  v_label text;
  v_bulan int;
  prod public.products%rowtype;
  saldo bigint;
  kode_unik int;
  order_id uuid;
  val jsonb;
  diskon bigint := 0;
  sumber_diskon text;
  harga_final bigint;
begin
  gid := public.current_global_identity_id();  -- gid Akun Kasol, bukan auth.uid()
  if gid is null then return jsonb_build_object('ok', false, 'code', 'no_account'); end if;
  if p_method not in ('saldo_fee', 'transfer_manual') then
    return jsonb_build_object('ok', false, 'code', 'bad_method');
  end if;

  if p_package_key not in ('tahunan', 'seumur_hidup') then
    return jsonb_build_object('ok', false, 'code', 'bad_package');
  end if;
  select * into prod from public.products
   where id = p_product_id and active and visible;
  if not found or prod.status <> 'live' then
    return jsonb_build_object('ok', false, 'code', 'not_for_sale',
      'reason', 'Aplikasi ini belum dijual lewat modul Beli Lisensi.');
  end if;
  v_harga := case p_package_key
    when 'tahunan' then prod.license_price_annual
    else prod.license_price_lifetime end;
  v_label := case p_package_key when 'tahunan' then 'Tahunan' else 'Seumur Hidup' end;
  v_bulan := case p_package_key when 'tahunan' then 12 else null end;
  if v_harga is null or v_harga <= 0 then
    return jsonb_build_object('ok', false, 'code', 'not_for_sale',
      'reason', 'Paket lisensi ini belum dijual — harganya belum ditetapkan admin.');
  end if;

  -- Kode referral/promo: validator bersama yang sama dengan aplikasi
  -- lain. Kode yang diisi tapi tidak valid ditolak spesifik, bukan
  -- diam-diam diabaikan (pola ide_bisnis_create_order_v2).
  val := public.referral_validate_code(
    nullif(btrim(coalesce(p_referral_code, '')), ''),
    v_harga, prod.app_type, gid,
    nullif(btrim(coalesce(p_promo_code, '')), ''));
  if nullif(btrim(coalesce(p_promo_code, '')), '') is not null
     and not coalesce((val->>'promo_valid')::boolean, false)
     and coalesce(val->>'discount_source', '') <> 'referral' then
    return jsonb_build_object('ok', false, 'code', 'promo_invalid',
      'reason', 'Kode promo tidak valid untuk pembelian ini.');
  end if;
  if nullif(btrim(coalesce(p_referral_code, '')), '') is not null
     and coalesce(val->>'reason', '') in ('own_code', 'code_inactive') then
    return jsonb_build_object('ok', false, 'code', 'referral_invalid',
      'reason', case val->>'reason'
        when 'own_code' then 'Kode referral sendiri tidak memberi diskon atau fee.'
        else 'Kode referral tidak aktif.' end);
  end if;
  diskon := coalesce((val->>'discount_amount')::bigint, 0);
  sumber_diskon := nullif(val->>'discount_source', '');
  harga_final := greatest(0, v_harga - diskon);

  if p_method = 'saldo_fee' then
    -- Saldo fee turunan (balance_for_license): kunci per akun supaya
    -- dua pembelian bersamaan tidak memakai fee yang sama dua kali.
    -- Potongannya sendiri adalah baris pesanan ini sesudah aktif;
    -- account_my_ide_referral (bagian 9) mengurangkannya dari
    -- fee_ready, jadi saldo turun dan tidak bisa dicairkan lagi.
    -- Kunci SAMA dengan account_request_ide_referral_payout live
    -- ('ide_bisnis_payout:<gid>'): beli lisensi dan pengajuan
    -- pencairan tidak boleh membaca saldo yang sama bersamaan.
    -- Ini tidak mengubah fungsi live mana pun.
    perform pg_advisory_xact_lock(
      hashtextextended('ide_bisnis_payout:' || gid, 0));
    saldo := coalesce(
      (public.account_my_ide_referral()->>'balance_for_license')::bigint, 0);
    if saldo < harga_final then
      return jsonb_build_object('ok', false, 'code', 'insufficient_balance',
        'balance', saldo, 'price', harga_final,
        'reason', 'Saldo fee belum cukup untuk lisensi ini.');
    end if;
  end if;

  kode_unik := case when p_method = 'transfer_manual'
                    then 1 + floor(random() * 999)::int else null end;

  insert into public.license_orders (
    global_identity_id, product_id, package_key, package_label,
    app_type, product_name,
    price_amount, license_months, method, status,
    unique_code, payable_amount, referral_code, promo_code,
    discount_amount, discount_source, amount_before_discount)
  values (
    gid, prod.id, p_package_key, v_label,
    prod.app_type, prod.name,
    v_harga, v_bulan, p_method,
    case when p_method = 'saldo_fee' then 'lunas' else 'menunggu_bayar' end,
    kode_unik, harga_final + coalesce(kode_unik, 0),
    nullif(btrim(coalesce(p_referral_code, '')), ''),
    nullif(btrim(coalesce(p_promo_code, '')), ''),
    diskon, sumber_diskon, v_harga)
  returning id into order_id;

  if p_method = 'saldo_fee' then
    return public.license_order_activate(order_id)
           || jsonb_build_object('order_id', order_id,
                                 'payable_amount', harga_final,
                                 'discount_amount', diskon);
  end if;

  return jsonb_build_object('ok', true, 'order_id', order_id,
    'status', 'menunggu_bayar', 'payable_amount', harga_final + kode_unik,
    'unique_code', kode_unik, 'discount_amount', diskon,
    'payment_instruction', public.license_payment_instruction(),
    'proof_prefix', gid || '/' || order_id::text);
end;
$$;
revoke all on function public.account_create_license_order(uuid, text, text, text, text) from public, anon;
grant execute on function public.account_create_license_order(uuid, text, text, text, text) to authenticated;

-- 6) RPC authenticated: kirim bukti transfer -> menunggu_verifikasi
create or replace function public.account_submit_license_proof(
  p_order_id uuid,
  p_bukti_url text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  gid text;
  o public.license_orders%rowtype;
begin
  gid := public.current_global_identity_id();  -- gid Akun Kasol, bukan auth.uid()
  select * into o from public.license_orders where id = p_order_id for update;
  if not found or o.global_identity_id <> gid then
    return jsonb_build_object('ok', false, 'code', 'not_found');
  end if;
  if o.method <> 'transfer_manual' or o.status not in ('menunggu_bayar', 'ditolak') then
    return jsonb_build_object('ok', false, 'code', 'bad_status');
  end if;
  -- Path bukti wajib di folder akun+pesanan ini sendiri (sejalan
  -- policy storage), bukan URL/path bebas dari client.
  if p_bukti_url is null
     or p_bukti_url not like gid || '/' || o.id::text || '/%' then
    return jsonb_build_object('ok', false, 'code', 'bad_proof_path',
      'reason', 'Path bukti transfer tidak sesuai pesanan ini.');
  end if;
  update public.license_orders
     set bukti_url = p_bukti_url, status = 'menunggu_verifikasi', updated_at = now()
   where id = o.id;
  return jsonb_build_object('ok', true, 'status', 'menunggu_verifikasi');
end;
$$;
revoke all on function public.account_submit_license_proof(uuid, text) from public, anon;
grant execute on function public.account_submit_license_proof(uuid, text) to authenticated;

-- 7) RPC authenticated: pesanan lisensi saya
create or replace function public.account_my_license_orders()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  gid text;
begin
  gid := public.current_global_identity_id();  -- gid Akun Kasol, bukan auth.uid()
  if gid is null then return '[]'::jsonb; end if;
  return coalesce((
    select jsonb_agg(to_jsonb(x) order by x.created_at desc)
    from (
      select id, app_type, product_name, package_key, package_label,
             price_amount, license_months,
             global_identity_id || '/' || id::text as proof_prefix,
             method, status, unique_code, payable_amount, bukti_url,
             referral_code, promo_code, discount_amount, license_id,
             reject_note, created_at, verified_at
      from public.license_orders
      where global_identity_id = gid
    ) x
  ), '[]'::jsonb);
end;
$$;
revoke all on function public.account_my_license_orders() from public, anon;
grant execute on function public.account_my_license_orders() to authenticated;

-- 8) RPC admin: verifikasi transfer (dipanggil Control, service role
--    atau role admin existing — grant disesuaikan saat pengesahan).
create or replace function public.admin_verify_license_order(
  p_order_id uuid,
  p_approve boolean,
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  o public.license_orders%rowtype;
begin
  select * into o from public.license_orders where id = p_order_id for update;
  if not found then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  if o.status <> 'menunggu_verifikasi' then
    return jsonb_build_object('ok', false, 'code', 'bad_status');
  end if;
  if not p_approve then
    update public.license_orders
       set status = 'ditolak', reject_note = p_note,
           verified_at = now(), updated_at = now()
     where id = o.id;
    return jsonb_build_object('ok', true, 'status', 'ditolak');
  end if;
  update public.license_orders
     set status = 'lunas', verified_at = now(), updated_at = now()
   where id = o.id;
  return public.license_order_activate(o.id);
end;
$$;
revoke all on function public.admin_verify_license_order(uuid, boolean, text)
  from public, anon, authenticated;
grant execute on function public.admin_verify_license_order(uuid, boolean, text)
  to service_role;
-- Artinya verifikasi hanya lewat server Control (service role),
-- tidak pernah langsung dari browser pembeli/mitra. UI verifikasi
-- Control sudah ada lokal (kartu Verifikasi pesanan lisensi,
-- commit c43dccd); aktivasi tetap menunggu perintah Amin.

-- 9) account_my_ide_referral: fee_ready/balance_for_license juga
--    dikurangi pembelian lisensi pakai saldo fee yang sudah aktif.
--    Salinan dari control/docs/referral-tier-bulanan.migration.sql
--    bagian 14 dengan SATU perubahan (pengurangan license_orders).
--    WAJIB bandingkan dengan definisi live sebelum menjalankan.
create or replace function public.account_my_ide_referral()
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare v_gid text:=public.current_global_identity_id();
        v_partner public.referral_partners%rowtype;
        v_period date:=date_trunc('month',now() at time zone 'Asia/Jakarta')::date;
        v_summary jsonb; v_fee_total bigint; v_fee_ready bigint;
begin
  if v_gid is null then return jsonb_build_object('ok',false,'code','not_signed_in'); end if;
  select * into v_partner from public.referral_partners
   where global_identity_id=v_gid order by created_at asc limit 1;
  v_summary := public.referral_monthly_summary(v_gid,v_period);
  select coalesce(sum((public.referral_monthly_summary(v_gid,p)->>'fee_non_test')::bigint),0),
         coalesce(sum((public.referral_monthly_summary(v_gid,p)->>'fee_non_test')::bigint)
                  filter (where p<v_period),0)
    into v_fee_total, v_fee_ready
    from (select distinct period_month p from public.referral_items
           where owner_gid=v_gid and status='terverifikasi') s;
  v_fee_ready := greatest(0, coalesce(v_fee_ready,0) - coalesce((
    select sum(amount) from public.ide_bisnis_referral_payouts
     where global_identity_id=v_gid and status in ('menunggu','dibayar')),0)
    - coalesce((
    select sum(payable_amount) from public.license_orders
     where global_identity_id=v_gid and method='saldo_fee'
       and status in ('lunas','aktif')),0));
  return jsonb_build_object(
    'ok',true,'code',v_partner.code,'is_mitra',coalesce(v_partner.is_mitra,false),
    'basis','item_bulanan','period_month',v_period,
    'items_this_month',(v_summary->>'items')::int,
    'items_test_this_month',(v_summary->>'items_test')::int,
    'tier_name',v_summary->>'tier_name','tier_pct',(v_summary->>'tier_pct')::int,
    'fee_this_month',(v_summary->>'fee')::bigint,
    'fee_test_this_month',(v_summary->>'fee_test')::bigint,
    'fee_total',coalesce(v_fee_total,0),'fee_ready',v_fee_ready,
    'payout_due_date',v_summary->>'payout_due_date','payout_min',100000,
    'fee_cap_per_item',300000,'diskon_pemakai_kode_pct',5,
    'balance_for_license',v_fee_ready,
    'items',coalesce((select jsonb_agg(jsonb_build_object(
        'app_type',app_type,'order_ref',order_ref,'item_ref',item_ref,
        'item_price',item_price,'verified_at',verified_at,
        'period_month',period_month,'is_test',is_test)
        order by verified_at desc)
      from public.referral_items
     where owner_gid=v_gid and status='terverifikasi'),'[]'::jsonb));
end $$;
revoke all on function public.account_my_ide_referral() from public, anon;
grant execute on function public.account_my_ide_referral() to authenticated, service_role;
