-- Convert any legacy Published broadcast orders into the ACC / Reschedule queue state
update public.bc_orders
set
  status = case
    when tanggal_final = tanggal_request and jam_final = jam_request then 'ACC'
    else 'Reschedule'
  end,
  published_at = null,
  updated_at = now()
where status = 'Published';

drop function if exists public.rpc_list_admin_broadcast(text, text, text, text, text, date, text, integer, integer);

create or replace function public.rpc_list_admin_broadcast(
  p_tab text default 'all',
  p_q text default null,
  p_status text default null,
  p_urgent text default null,
  p_jenis_bc text default null,
  p_wib_today date default ((now() at time zone 'Asia/Jakarta')::date),
  p_wib_now text default to_char(now() at time zone 'Asia/Jakarta', 'HH24:MI'),
  p_limit integer default 50,
  p_offset integer default 0
)
returns table (
  id_bc text,
  created_at timestamptz,
  nama_pengirim text,
  nim text,
  nama_event text,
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
        or (p_tab = 'riwayat' and b.status = 'Rejected')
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
