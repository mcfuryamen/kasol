-- ============================================================
-- Atribusi referral otomatis (dokumen 15-atribusi-referral-otomatis.md)
-- Keputusan nobi 14 Des 2026: kode pengundang terbawa otomatis sampai
-- checkout di semua produk/jasa Kasir Solo, berlaku 30 hari sejak klik
-- terakhir yang sah, klik terakhir menang, fee pembelian berikutnya
-- tetap jalan selama atribusi berlaku.
-- Diterapkan ke Supabase Control hhywrvedlwljawgxzpkq atas perintah
-- nobi 14 Des 2026 (aturan tabel: cek dulu belum ada, lalu bikin).
-- Cek live sebelum apply: referral_attributions + RPC atribusi belum ada.
--
-- Catatan tipe: gid produksi adalah text (global_identities.id,
-- referral_partners.global_identity_id), bukan uuid seperti draf sandbox.
-- Pilihan tumpuk promo+referral TIDAK diubah di migrasi ini; validator
-- produksi tetap largest_only sampai perluasannya diterapkan terpisah.
-- ============================================================

begin;

-- Atribusi terikat akun pembeli: satu baris per pembeli (klik terakhir).
create table if not exists public.referral_attributions (
  buyer_gid text primary key
    references public.global_identities(id) on delete cascade,
  referral_code text not null,
  owner_gid text
    references public.global_identities(id) on delete set null,
  source text,
  app_type text,
  clicked_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '30 days'),
  updated_at timestamptz not null default now(),
  constraint referral_attributions_expiry_after_click
    check (expires_at > clicked_at),
  constraint referral_attributions_code_len
    check (char_length(referral_code) between 1 and 64)
);

create index if not exists referral_attributions_expires_idx
  on public.referral_attributions (expires_at);
create index if not exists referral_attributions_code_idx
  on public.referral_attributions (referral_code);

alter table public.referral_attributions enable row level security;
-- Tanpa policy publik: akses hanya lewat RPC security definer di bawah
-- dan service_role, sama seperti tabel referral_* lain.
revoke all on table public.referral_attributions from public, anon, authenticated;
grant all on table public.referral_attributions to service_role;

-- Tangkap klik link referral untuk pembeli login / ikat atribusi lokal
-- sesudah login. Klik terakhir menang; klik lama yang baru diikat tidak
-- menimpa atribusi server yang lebih baru, dan masa berlaku selalu
-- dihitung dari waktu klik asli (p_clicked_at), bukan waktu login.
-- Kode tidak ditemukan / tidak aktif / kode sendiri tidak menimpa
-- atribusi lama.
create or replace function public.referral_capture_attribution(
  p_code text,
  p_source text default null,
  p_app_type text default null,
  p_clicked_at timestamptz default null
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_buyer text := public.current_global_identity_id();
  v_code text := upper(btrim(coalesce(p_code, '')));
  v_clicked timestamptz := coalesce(p_clicked_at, now());
  v_partner public.referral_partners%rowtype;
  v_existing public.referral_attributions%rowtype;
begin
  if v_buyer is null then
    return jsonb_build_object('ok', false, 'valid', false,
      'code', 'not_signed_in', 'reason', 'not_signed_in');
  end if;
  if not exists (select 1 from public.global_identities where id = v_buyer) then
    return jsonb_build_object('ok', false, 'valid', false,
      'code', 'buyer_not_found', 'reason', 'buyer_not_found');
  end if;
  if v_code = '' or char_length(v_code) > 64
     or char_length(coalesce(p_source, '')) > 200
     or char_length(coalesce(p_app_type, '')) > 64 then
    return jsonb_build_object('ok', false, 'valid', false,
      'code', 'code_invalid', 'reason', 'code_invalid');
  end if;
  if v_clicked > now() + interval '5 minutes' then
    return jsonb_build_object('ok', false, 'valid', false,
      'code', 'clicked_at_invalid', 'reason', 'clicked_at_invalid');
  end if;
  if v_clicked <= now() - interval '30 days' then
    return jsonb_build_object('ok', false, 'valid', false,
      'code', 'expired', 'reason', 'expired');
  end if;

  select * into v_partner from public.referral_partners
   where upper(btrim(code)) = v_code
   order by (status = 'aktif') desc, created_at asc
   limit 1;
  if not found then
    return jsonb_build_object('ok', false, 'valid', false,
      'code', 'code_invalid', 'reason', 'code_invalid');
  end if;
  if v_partner.status <> 'aktif' then
    return jsonb_build_object('ok', false, 'valid', false,
      'code', 'code_inactive', 'reason', 'code_inactive',
      'referral_code', v_code);
  end if;
  if v_partner.global_identity_id is not null
     and v_partner.global_identity_id = v_buyer then
    return jsonb_build_object('ok', false, 'valid', false,
      'code', 'own_code', 'reason', 'own_code',
      'referral_code', v_code);
  end if;

  select * into v_existing from public.referral_attributions
   where buyer_gid = v_buyer
   for update;
  if found and v_existing.expires_at > now()
     and v_existing.clicked_at > v_clicked then
    -- Atribusi server lebih baru (klik terakhir) menang atas klik lokal lama.
    return jsonb_build_object('ok', true, 'valid', true,
      'applied', false, 'reason', 'superseded_by_newer_click',
      'attribution', jsonb_build_object(
        'referral_code', v_existing.referral_code,
        'owner_gid', v_existing.owner_gid,
        'clicked_at', v_existing.clicked_at,
        'expires_at', v_existing.expires_at,
        'source', v_existing.source,
        'app_type', v_existing.app_type));
  end if;

  insert into public.referral_attributions
    (buyer_gid, referral_code, owner_gid, source, app_type,
     clicked_at, expires_at, updated_at)
  values
    (v_buyer, v_code, v_partner.global_identity_id,
     nullif(btrim(coalesce(p_source, '')), ''),
     nullif(btrim(coalesce(p_app_type, '')), ''),
     v_clicked, v_clicked + interval '30 days', now())
  on conflict (buyer_gid) do update
    set referral_code = excluded.referral_code,
        owner_gid = excluded.owner_gid,
        source = excluded.source,
        app_type = excluded.app_type,
        clicked_at = excluded.clicked_at,
        expires_at = excluded.expires_at,
        updated_at = excluded.updated_at;

  return jsonb_build_object('ok', true, 'valid', true, 'applied', true,
    'attribution', jsonb_build_object(
      'referral_code', v_code,
      'owner_gid', v_partner.global_identity_id,
      'owner_name', v_partner.nama,
      'is_mitra', coalesce(v_partner.is_mitra, false),
      'clicked_at', v_clicked,
      'expires_at', v_clicked + interval '30 days',
      'source', nullif(btrim(coalesce(p_source, '')), ''),
      'app_type', nullif(btrim(coalesce(p_app_type, '')), '')));
end;
$$;

-- Baca atribusi aktif pembeli login untuk dibawa ke checkout.
-- Kedaluwarsa dibersihkan dan dibalas kosong. Kode yang sudah tidak
-- aktif / kode sendiri tidak dibalas sebagai atribusi aktif; validator
-- checkout tetap penentu akhir diskon/fee.
create or replace function public.referral_resolve_attribution()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_buyer text := public.current_global_identity_id();
  v_row public.referral_attributions%rowtype;
  v_partner public.referral_partners%rowtype;
begin
  if v_buyer is null then
    return jsonb_build_object('ok', false, 'valid', false,
      'code', 'not_signed_in', 'reason', 'not_signed_in',
      'attribution', null);
  end if;

  select * into v_row from public.referral_attributions
   where buyer_gid = v_buyer;
  if not found then
    return jsonb_build_object('ok', true, 'valid', false,
      'attribution', null);
  end if;
  if v_row.expires_at <= now() then
    delete from public.referral_attributions where buyer_gid = v_buyer;
    return jsonb_build_object('ok', true, 'valid', false,
      'attribution', null, 'reason', 'expired');
  end if;

  select * into v_partner from public.referral_partners
   where upper(btrim(code)) = v_row.referral_code
   order by (status = 'aktif') desc, created_at asc
   limit 1;
  if not found or v_partner.status <> 'aktif' then
    return jsonb_build_object('ok', true, 'valid', false,
      'attribution', null, 'reason', 'code_inactive');
  end if;
  if v_partner.global_identity_id is not null
     and v_partner.global_identity_id = v_buyer then
    return jsonb_build_object('ok', true, 'valid', false,
      'attribution', null, 'reason', 'own_code');
  end if;

  return jsonb_build_object('ok', true, 'valid', true,
    'attribution', jsonb_build_object(
      'referral_code', v_row.referral_code,
      'owner_gid', v_partner.global_identity_id,
      'owner_name', v_partner.nama,
      'is_mitra', coalesce(v_partner.is_mitra, false),
      'clicked_at', v_row.clicked_at,
      'expires_at', v_row.expires_at,
      'source', v_row.source,
      'app_type', v_row.app_type));
end;
$$;

-- Hapus atribusi pembeli login (penghapusan manual dihormati).
create or replace function public.referral_clear_attribution()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_buyer text := public.current_global_identity_id();
  v_deleted integer;
begin
  if v_buyer is null then
    return jsonb_build_object('ok', false, 'valid', false,
      'code', 'not_signed_in', 'reason', 'not_signed_in');
  end if;
  delete from public.referral_attributions where buyer_gid = v_buyer;
  get diagnostics v_deleted = row_count;
  return jsonb_build_object('ok', true, 'cleared', v_deleted > 0);
end;
$$;

revoke all on function public.referral_capture_attribution(text, text, text, timestamptz)
  from public, anon;
revoke all on function public.referral_resolve_attribution()
  from public, anon;
revoke all on function public.referral_clear_attribution()
  from public, anon;
grant execute on function public.referral_capture_attribution(text, text, text, timestamptz)
  to authenticated, service_role;
grant execute on function public.referral_resolve_attribution()
  to authenticated, service_role;
grant execute on function public.referral_clear_attribution()
  to authenticated, service_role;

commit;
