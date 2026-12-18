-- ARTHAKARSA Order System — Security Hardening & DB-Level Pagination RPCs

-- 1. Restrict SECURITY DEFINER RPC execution strictly to service_role
revoke all on function public.rpc_check_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.rpc_check_rate_limit(text, integer, integer) to service_role;

revoke all on function public.rpc_update_design_order(text, uuid, text, integer, text, text, text) from public, anon, authenticated;
grant execute on function public.rpc_update_design_order(text, uuid, text, integer, text, text, text) to service_role;

revoke all on function public.rpc_decide_bc_order(text, uuid, text, integer, text, date, text, text, text) from public, anon, authenticated;
grant execute on function public.rpc_decide_bc_order(text, uuid, text, integer, text, date, text, text, text) to service_role;

revoke all on function public.rpc_manage_admin_user(uuid, text, uuid, text, text, boolean) from public, anon, authenticated;
grant execute on function public.rpc_manage_admin_user(uuid, text, uuid, text, text, boolean) to service_role;

-- 2. DB-level sorted & paginated query RPCs (avoids PostgREST 1,000-row cap)
create or replace function public.rpc_list_public_broadcast(
  p_q text default null,
  p_status text default null,
  p_limit integer default 15,
  p_offset integer default 0
)
returns table(
  id_bc text,
  nama_pengirim varchar,
  nama_event varchar,
  jenis_bc text,
  tanggal_request date,
  jam_request text,
  urgent boolean,
  status text,
  tanggal_final date,
  jam_final text,
  created_at timestamptz,
  total_count bigint
)
language sql
security definer
set search_path = public
as $$
  with filtered as (
    select
      b.id_bc,
      b.nama_pengirim,
      b.nama_event,
      b.jenis_bc,
      b.tanggal_request,
      b.jam_request,
      b.urgent,
      b.status,
      b.tanggal_final,
      b.jam_final,
      b.created_at
    from bc_orders b
    where
      (
        p_status is null
        or p_status = 'Semua'
        or (p_status = 'Antrean' and b.status in ('ACC', 'Reschedule'))
        or (p_status <> 'Antrean' and b.status = p_status)
      )
      and (
        p_q is null
        or trim(p_q) = ''
        or b.id_bc ilike ('%' || trim(p_q) || '%')
        or b.nama_pengirim ilike ('%' || trim(p_q) || '%')
        or b.nama_event ilike ('%' || trim(p_q) || '%')
        or (trim(p_q) ~ '^[0-9]{5,25}$' and b.nim = trim(p_q))
      )
  )
  select
    f.id_bc,
    f.nama_pengirim,
    f.nama_event,
    f.jenis_bc,
    f.tanggal_request,
    f.jam_request,
    f.urgent,
    f.status,
    f.tanggal_final,
    f.jam_final,
    f.created_at,
    count(*) over() as total_count
  from filtered f
  order by
    case
      when f.status in ('ACC', 'Reschedule') then 0
      when f.status = 'Review' then 1
      else 2
    end asc,
    case when f.status in ('ACC', 'Reschedule') then f.tanggal_final end asc nulls last,
    case when f.status in ('ACC', 'Reschedule') then f.jam_final end asc nulls last,
    f.created_at desc
  limit greatest(1, p_limit)
  offset greatest(0, p_offset);
$$;

revoke all on function public.rpc_list_public_broadcast(text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.rpc_list_public_broadcast(text, text, integer, integer) to service_role;

create or replace function public.rpc_list_admin_mekraf(
  p_q text default null,
  p_status text default null,
  p_kompartemen_id uuid default null,
  p_wib_today date default (now() at time zone 'Asia/Jakarta')::date,
  p_limit integer default 15,
  p_offset integer default 0
)
returns table(
  id_design text,
  created_at timestamptz,
  nama varchar,
  nim varchar,
  kompartemen_id uuid,
  kompartemen varchar,
  nama_event varchar,
  referensi_url text,
  deskripsi text,
  deadline date,
  status text,
  hasil_design_url text,
  catatan_admin text,
  updated_by uuid,
  updated_at timestamptz,
  version integer,
  is_overdue boolean,
  total_count bigint
)
language sql
security definer
set search_path = public
as $$
  with filtered as (
    select
      d.*,
      (d.status <> 'Selesai' and d.deadline < p_wib_today) as is_overdue
    from design_orders d
    where
      (p_status is null or p_status = 'Semua' or d.status = p_status)
      and (p_kompartemen_id is null or d.kompartemen_id = p_kompartemen_id)
      and (
        p_q is null
        or trim(p_q) = ''
        or d.id_design ilike ('%' || trim(p_q) || '%')
        or d.nama ilike ('%' || trim(p_q) || '%')
        or d.nim ilike ('%' || trim(p_q) || '%')
        or d.nama_event ilike ('%' || trim(p_q) || '%')
        or d.kompartemen ilike ('%' || trim(p_q) || '%')
      )
  )
  select
    f.id_design,
    f.created_at,
    f.nama,
    f.nim,
    f.kompartemen_id,
    f.kompartemen,
    f.nama_event,
    f.referensi_url,
    f.deskripsi,
    f.deadline,
    f.status,
    f.hasil_design_url,
    f.catatan_admin,
    f.updated_by,
    f.updated_at,
    f.version,
    f.is_overdue,
    count(*) over() as total_count
  from filtered f
  order by
    case when f.status = 'Selesai' then 1 else 0 end asc,
    case when f.status <> 'Selesai' then f.deadline end asc nulls last,
    f.updated_at desc
  limit greatest(1, p_limit)
  offset greatest(0, p_offset);
$$;

revoke all on function public.rpc_list_admin_mekraf(text, text, uuid, date, integer, integer) from public, anon, authenticated;
grant execute on function public.rpc_list_admin_mekraf(text, text, uuid, date, integer, integer) to service_role;

create or replace function public.rpc_list_admin_broadcast(
  p_tab text default 'all',
  p_q text default null,
  p_status text default null,
  p_urgent text default null,
  p_jenis_bc text default null,
  p_wib_today date default (now() at time zone 'Asia/Jakarta')::date,
  p_wib_now text default to_char(now() at time zone 'Asia/Jakarta', 'HH24:MI'),
  p_limit integer default 15,
  p_offset integer default 0
)
returns table(
  id_bc text,
  created_at timestamptz,
  nama_pengirim varchar,
  nim varchar,
  nama_event varchar,
  jenis_bc text,
  tanggal_request date,
  jam_request text,
  urgent boolean,
  poster_url text,
  isi_bc text,
  status text,
  tanggal_final date,
  jam_final text,
  catatan_admin text,
  pesan_ke_pengaju text,
  published_at timestamptz,
  updated_by uuid,
  updated_at timestamptz,
  version integer,
  is_past_due boolean,
  total_count bigint
)
language sql
security definer
set search_path = public
as $$
  with filtered as (
    select
      b.*,
      (
        b.status in ('ACC', 'Reschedule')
        and b.tanggal_final is not null
        and b.jam_final is not null
        and (
          b.tanggal_final < p_wib_today
          or (b.tanggal_final = p_wib_today and b.jam_final < p_wib_now)
        )
      ) as is_past_due
    from bc_orders b
    where
      (
        p_tab is null
        or p_tab = 'all'
        or (p_tab = 'review' and b.status = 'Review')
        or (p_tab = 'antrean' and b.status in ('ACC', 'Reschedule'))
        or (p_tab = 'riwayat' and b.status in ('Published', 'Rejected'))
      )
      and (p_status is null or p_status = 'Semua' or b.status = p_status)
      and (
        p_urgent is null
        or p_urgent = 'Semua'
        or (p_urgent = 'true' and b.urgent = true)
        or (p_urgent = 'false' and b.urgent = false)
      )
      and (p_jenis_bc is null or p_jenis_bc = 'Semua' or b.jenis_bc = p_jenis_bc)
      and (
        p_q is null
        or trim(p_q) = ''
        or b.id_bc ilike ('%' || trim(p_q) || '%')
        or b.nama_pengirim ilike ('%' || trim(p_q) || '%')
        or b.nim ilike ('%' || trim(p_q) || '%')
        or b.nama_event ilike ('%' || trim(p_q) || '%')
      )
  )
  select
    f.id_bc,
    f.created_at,
    f.nama_pengirim,
    f.nim,
    f.nama_event,
    f.jenis_bc,
    f.tanggal_request,
    f.jam_request,
    f.urgent,
    f.poster_url,
    f.isi_bc,
    f.status,
    f.tanggal_final,
    f.jam_final,
    f.catatan_admin,
    f.pesan_ke_pengaju,
    f.published_at,
    f.updated_by,
    f.updated_at,
    f.version,
    f.is_past_due,
    count(*) over() as total_count
  from filtered f
  order by
    case when p_tab = 'antrean' then f.tanggal_final end asc nulls last,
    case when p_tab = 'antrean' then f.jam_final end asc nulls last,
    case when p_tab = 'review' then f.tanggal_request end asc nulls last,
    case when p_tab = 'review' then f.jam_request end asc nulls last,
    case when p_tab in ('antrean', 'review') then f.created_at end asc nulls last,
    f.updated_at desc
  limit greatest(1, p_limit)
  offset greatest(0, p_offset);
$$;

revoke all on function public.rpc_list_admin_broadcast(text, text, text, text, text, date, text, integer, integer) from public, anon, authenticated;
grant execute on function public.rpc_list_admin_broadcast(text, text, text, text, text, date, text, integer, integer) to service_role;
