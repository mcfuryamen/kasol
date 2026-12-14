-- SANDBOX LOKAL — DRAF, TIDAK DITERAPKAN KE PRODUKSI.
-- Atribusi referral otomatis (dokumen 15-atribusi-referral-otomatis.md).
-- Keputusan nobi 14 Des 2026: kode terbawa otomatis sampai checkout,
-- berlaku 30 hari, klik terakhir menang, fee pembelian berikutnya tetap,
-- promo bertumpuk referral dengan pilihan visual pengguna.
-- Migrasi produksi hanya atas perintah eksplisit nobi.

create table if not exists public.referral_attributions (
  buyer_gid uuid primary key,
  referral_code text not null,
  owner_gid uuid,
  source text,
  app_type text,
  clicked_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '30 days'),
  updated_at timestamptz not null default now()
);

alter table public.referral_attributions enable row level security;
-- Tanpa policy publik: akses hanya lewat RPC di bawah (security definer)
-- dan service_role. Anon tidak bisa membaca/menulis tabel ini.

-- Tangkap klik link referral untuk pembeli login. Klik terakhir menang:
-- baris yang sama ditimpa dan masa berlaku diulang 30 hari.
-- TODO sandbox: validasi kode aktif + pemilik kode mengikuti tabel kode
-- referral produksi (lihat referral-tier-bulanan.migration.sql) sebelum
-- fungsi ini boleh dipakai di luar sandbox.
create or replace function public.referral_capture_attribution(
  p_code text,
  p_source text default null,
  p_app_type text default null
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_gid uuid := nullif(current_setting('request.jwt.claims', true)::jsonb
    -> 'app_metadata' ->> 'gid', '')::uuid;
begin
  if v_gid is null then
    return jsonb_build_object('ok', false, 'reason', 'not_signed_in');
  end if;
  if p_code is null or btrim(p_code) = '' then
    return jsonb_build_object('ok', false, 'reason', 'code_invalid');
  end if;
  insert into public.referral_attributions
    (buyer_gid, referral_code, source, app_type, clicked_at, expires_at, updated_at)
  values
    (v_gid, upper(btrim(p_code)), p_source, p_app_type,
     now(), now() + interval '30 days', now())
  on conflict (buyer_gid) do update
    set referral_code = excluded.referral_code,
        source = excluded.source,
        app_type = excluded.app_type,
        clicked_at = excluded.clicked_at,
        expires_at = excluded.expires_at,
        updated_at = excluded.updated_at;
  return jsonb_build_object('ok', true, 'referral_code', upper(btrim(p_code)),
    'expires_at', now() + interval '30 days');
end;
$$;

-- Baca atribusi aktif pembeli login; kedaluwarsa dibersihkan, dibalas kosong.
create or replace function public.referral_resolve_attribution()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_gid uuid := nullif(current_setting('request.jwt.claims', true)::jsonb
    -> 'app_metadata' ->> 'gid', '')::uuid;
  v_row public.referral_attributions%rowtype;
begin
  if v_gid is null then
    return jsonb_build_object('ok', false, 'reason', 'not_signed_in');
  end if;
  select * into v_row from public.referral_attributions
   where buyer_gid = v_gid;
  if not found then
    return jsonb_build_object('ok', true, 'attribution', null);
  end if;
  if v_row.expires_at <= now() then
    delete from public.referral_attributions where buyer_gid = v_gid;
    return jsonb_build_object('ok', true, 'attribution', null,
      'reason', 'expired');
  end if;
  return jsonb_build_object('ok', true, 'attribution', jsonb_build_object(
    'referral_code', v_row.referral_code,
    'clicked_at', v_row.clicked_at,
    'expires_at', v_row.expires_at,
    'source', v_row.source,
    'app_type', v_row.app_type));
end;
$$;

revoke all on function public.referral_capture_attribution(text, text, text)
  from public, anon;
revoke all on function public.referral_resolve_attribution()
  from public, anon;
grant execute on function public.referral_capture_attribution(text, text, text)
  to authenticated, service_role;
grant execute on function public.referral_resolve_attribution()
  to authenticated, service_role;

-- Catatan perluasan validator (belum diterapkan): pilihan visual tumpuk
-- promo+referral disimpan di pesanan; discount_source boleh
-- 'referral' | 'promo' | 'referral+promo'. Validator produksi saat ini
-- masih largest_only (dokumen 14) sampai migrasi perluasan disetujui nobi.
