-- Remove activity_log writes from RPCs and drop activity_log table & unused rpc_manage_admin_user
create or replace function public.rpc_update_design_order(
  p_id text,
  p_actor_id uuid,
  p_actor_email text,
  p_version integer,
  p_status text,
  p_hasil_url text,
  p_catatan_admin text
)
returns design_orders
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row design_orders;
  v_updated design_orders;
  v_clean_url text;
  v_clean_notes text;
begin
  select * into v_row
  from design_orders
  where id_design = p_id
  for update;

  if not found then
    raise exception 'NOT_FOUND: Order desain tidak ditemukan.';
  end if;

  if v_row.version <> p_version then
    raise exception 'VERSION_CONFLICT: Data telah berubah. Muat ulang halaman.';
  end if;

  if p_status not in ('Pending', 'On Progress', 'Selesai') then
    raise exception 'INVALID_STATUS: Status tidak valid.';
  end if;

  if not (
    (v_row.status = 'Pending' and p_status in ('Pending', 'On Progress'))
    or (v_row.status = 'On Progress' and p_status in ('On Progress', 'Selesai'))
    or (v_row.status = 'Selesai' and p_status = 'Selesai')
  ) then
    raise exception 'INVALID_TRANSITION: Transisi status harus berurutan Pending -> On Progress -> Selesai.';
  end if;

  v_clean_url := nullif(trim(coalesce(p_hasil_url, '')), '');
  v_clean_notes := nullif(trim(coalesce(p_catatan_admin, '')), '');

  if p_status = 'Selesai' and v_clean_url is null then
    raise exception 'VALIDATION_ERROR: Link hasil desain wajib diisi saat status Selesai.';
  end if;

  if p_status <> 'Selesai' then
    v_clean_url := v_row.hasil_design_url;
  end if;

  update design_orders
  set
    status = p_status,
    hasil_design_url = v_clean_url,
    catatan_admin = v_clean_notes,
    updated_by = p_actor_id,
    updated_at = now(),
    version = v_row.version + 1
  where id_design = p_id
  returning * into v_updated;

  return v_updated;
end;
$$;

create or replace function public.rpc_decide_bc_order(
  p_id text,
  p_actor_id uuid,
  p_actor_email text,
  p_version integer,
  p_action text,
  p_tanggal_final date,
  p_jam_final text,
  p_pesan_ke_pengaju text,
  p_catatan_admin text
)
returns bc_orders
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row bc_orders;
  v_updated bc_orders;
  v_wib_now timestamp := (now() at time zone 'Asia/Jakarta');
  v_target_date date;
  v_target_jam text;
  v_clean_pesan text;
  v_clean_notes text;
  v_published_at timestamptz;
begin
  select * into v_row
  from bc_orders
  where id_bc = p_id
  for update;

  if not found then
    raise exception 'NOT_FOUND: Order broadcast tidak ditemukan.';
  end if;

  if v_row.version <> p_version then
    raise exception 'VERSION_CONFLICT: Data telah berubah. Muat ulang halaman.';
  end if;

  if v_row.status = 'Rejected' then
    raise exception 'INVALID_TRANSITION: Order yang sudah ditolak tidak dapat diubah.';
  end if;

  if p_action not in ('ACC', 'Reschedule', 'Rejected') then
    raise exception 'INVALID_ACTION: Aksi broadcast tidak valid.';
  end if;

  if v_row.status in ('ACC', 'Reschedule') and p_action = 'ACC' then
    raise exception 'INVALID_TRANSITION: Order sudah berada di antrean.';
  end if;

  v_clean_pesan := nullif(trim(coalesce(p_pesan_ke_pengaju, '')), '');
  v_clean_notes := nullif(trim(coalesce(p_catatan_admin, '')), '');

  if p_action = 'ACC' then
    v_target_date := v_row.tanggal_request;
    v_target_jam := v_row.jam_request;
    if (v_target_date::timestamp + v_target_jam::time) <= v_wib_now then
      raise exception 'PAST_SLOT: Jadwal usulan sudah terlewat (WIB). Gunakan Reschedule.';
    end if;
    v_published_at := null;

  elsif p_action = 'Reschedule' then
    if p_tanggal_final is null or p_jam_final is null then
      raise exception 'VALIDATION_ERROR: Tanggal dan jam jadwal baru wajib dipilih.';
    end if;
    if p_jam_final not in ('09:00', '12:00', '15:00', '18:00', '20:30') then
      raise exception 'VALIDATION_ERROR: Pilihan jam harus salah satu dari 5 slot tetap WIB.';
    end if;
    if v_clean_pesan is null then
      raise exception 'VALIDATION_ERROR: Alasan penyesuaian jadwal wajib diisi.';
    end if;
    if (p_tanggal_final::timestamp + p_jam_final::time) <= v_wib_now then
      raise exception 'PAST_SLOT: Jadwal pengganti harus di masa depan (WIB).';
    end if;
    if v_row.status = 'Review' and p_tanggal_final = v_row.tanggal_request and p_jam_final = v_row.jam_request then
      raise exception 'VALIDATION_ERROR: Jadwal Reschedule harus berbeda dari jadwal usulan.';
    end if;
    if v_row.status in ('ACC', 'Reschedule') and p_tanggal_final = v_row.tanggal_final and p_jam_final = v_row.jam_final then
      raise exception 'VALIDATION_ERROR: Pilih tanggal atau jam berbeda dari jadwal final saat ini.';
    end if;
    v_target_date := p_tanggal_final;
    v_target_jam := p_jam_final;
    v_published_at := null;

  elsif p_action = 'Rejected' then
    if v_clean_pesan is null then
      raise exception 'VALIDATION_ERROR: Alasan penolakan wajib diisi.';
    end if;
    v_target_date := null;
    v_target_jam := null;
    v_published_at := null;
  end if;

  begin
    update bc_orders
    set
      status = p_action,
      tanggal_final = v_target_date,
      jam_final = v_target_jam,
      pesan_ke_pengaju = coalesce(v_clean_pesan, v_row.pesan_ke_pengaju),
      catatan_admin = coalesce(v_clean_notes, v_row.catatan_admin),
      published_at = v_published_at,
      updated_by = p_actor_id,
      updated_at = now(),
      version = v_row.version + 1
    where id_bc = p_id
    returning * into v_updated;
  exception
    when unique_violation then
      raise exception 'SLOT_CONFLICT: Slot sudah terisi oleh order broadcast lain.';
  end;

  return v_updated;
end;
$$;

drop function if exists public.rpc_manage_admin_user(uuid, text, uuid, text, text, boolean);
drop table if exists public.activity_log cascade;
