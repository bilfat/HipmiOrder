-- Expose pesan_ke_pengaju in public broadcast listing so details are readable without NIM validation
drop function if exists public.rpc_list_public_broadcast(text, text, integer, integer, date);

create or replace function public.rpc_list_public_broadcast(
  p_q text default null,
  p_status text default null,
  p_limit integer default 50,
  p_offset integer default 0,
  p_wib_today date default (now() at time zone 'Asia/Jakarta')::date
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
  pesan_ke_pengaju text,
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
      b.pesan_ke_pengaju,
      b.created_at
    from bc_orders b
    where
      coalesce(b.tanggal_final, b.tanggal_request) >= p_wib_today
      and (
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
    f.pesan_ke_pengaju,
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

revoke all on function public.rpc_list_public_broadcast(text, text, integer, integer, date) from public, anon, authenticated;
grant execute on function public.rpc_list_public_broadcast(text, text, integer, integer, date) to service_role;
