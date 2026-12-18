-- ARTHAKARSA Order System — Atomic PostgreSQL RPC Functions

create or replace function public.rpc_check_rate_limit(
  p_key text,
  p_limit integer,
  p_window_seconds integer
)
returns table(allowed boolean, remaining integer, reset_at timestamptz)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
  v_reset timestamptz := v_now + make_interval(secs => p_window_seconds);
  v_count integer;
  v_existing_reset timestamptz;
begin
  insert into rate_limits as rl (key, count, reset_at)
  values (p_key, 1, v_reset)
  on conflict (key) do update
    set
      count = case
        when rl.reset_at <= v_now then 1
        else rl.count + 1
      end,
      reset_at = case
        when rl.reset_at <= v_now then v_reset
        else rl.reset_at
      end
  returning rl.count, rl.reset_at into v_count, v_existing_reset;

  return query
  select
    (v_count <= p_limit) as allowed,
    greatest(0, p_limit - v_count) as remaining,
    v_existing_reset as reset_at;
end;
$$;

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

  insert into activity_log (
    actor_user_id,
    email_admin,
    module,
    order_id,
    action,
    old_value,
    new_value
  ) values (
    p_actor_id,
    p_actor_email,
    'DESIGN',
    p_id,
    case
      when v_row.status <> v_updated.status then 'STATUS_UPDATED'
      else 'DETAIL_UPDATED'
    end,
    jsonb_build_object(
      'status', v_row.status,
      'hasil_design_url', v_row.hasil_design_url,
      'catatan_admin', v_row.catatan_admin
    ),
    jsonb_build_object(
      'status', v_updated.status,
      'hasil_design_url', v_updated.hasil_design_url,
      'catatan_admin', v_updated.catatan_admin
    )
  );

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

  if v_row.status in ('Published', 'Rejected') then
    raise exception 'INVALID_TRANSITION: Order yang sudah selesai/ditolak tidak dapat diubah.';
  end if;

  if p_action not in ('ACC', 'Reschedule', 'Rejected', 'Published') then
    raise exception 'INVALID_ACTION: Aksi broadcast tidak valid.';
  end if;

  if v_row.status = 'Review' and p_action = 'Published' then
    raise exception 'INVALID_TRANSITION: Order Review harus ACC atau Reschedule terlebih dahulu.';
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

  elsif p_action = 'Published' then
    v_target_date := v_row.tanggal_final;
    v_target_jam := v_row.jam_final;
    v_published_at := now();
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

  insert into activity_log (
    actor_user_id,
    email_admin,
    module,
    order_id,
    action,
    old_value,
    new_value
  ) values (
    p_actor_id,
    p_actor_email,
    'BROADCAST',
    p_id,
    'BC_' || upper(p_action),
    jsonb_build_object(
      'status', v_row.status,
      'tanggal_final', v_row.tanggal_final,
      'jam_final', v_row.jam_final
    ),
    jsonb_build_object(
      'status', v_updated.status,
      'tanggal_final', v_updated.tanggal_final,
      'jam_final', v_updated.jam_final,
      'pesan_ke_pengaju', v_updated.pesan_ke_pengaju
    )
  );

  return v_updated;
end;
$$;

create or replace function public.rpc_manage_admin_user(
  p_actor_id uuid,
  p_actor_email text,
  p_target_user_id uuid,
  p_nama text,
  p_role text,
  p_active boolean
)
returns users
language plpgsql
security definer
set search_path = public
as $$
declare
  v_target users;
  v_updated users;
  v_remaining_super integer;
begin
  perform id
  from users
  where role = 'SUPER_ADMIN' and active = true
  for update;

  select * into v_target
  from users
  where id = p_target_user_id
  for update;

  if not found then
    raise exception 'NOT_FOUND: Akun admin tidak ditemukan.';
  end if;

  if p_role not in ('ADMIN_MEKRAF', 'ADMIN_BC', 'SUPER_ADMIN') then
    raise exception 'VALIDATION_ERROR: Role tidak valid.';
  end if;

  if p_target_user_id = p_actor_id and (p_active = false or p_role <> 'SUPER_ADMIN') then
    raise exception 'SELF_LOCKOUT: Super Admin tidak dapat menonaktifkan atau menurunkan role akun sendiri.';
  end if;

  if v_target.role = 'SUPER_ADMIN' and v_target.active = true and (p_active = false or p_role <> 'SUPER_ADMIN') then
    select count(*) into v_remaining_super
    from users
    where role = 'SUPER_ADMIN'
      and active = true
      and id <> p_target_user_id;

    if v_remaining_super = 0 then
      raise exception 'LAST_SUPER_ADMIN: Sistem harus memiliki minimal satu Super Admin aktif.';
    end if;
  end if;

  update users
  set
    nama = trim(p_nama),
    role = p_role,
    active = p_active,
    updated_at = now()
  where id = p_target_user_id
  returning * into v_updated;

  insert into activity_log (
    actor_user_id,
    email_admin,
    module,
    order_id,
    action,
    old_value,
    new_value
  ) values (
    p_actor_id,
    p_actor_email,
    'USERS',
    p_target_user_id::text,
    'ADMIN_USER_UPDATED',
    jsonb_build_object(
      'nama', v_target.nama,
      'role', v_target.role,
      'active', v_target.active
    ),
    jsonb_build_object(
      'nama', v_updated.nama,
      'role', v_updated.role,
      'active', v_updated.active
    )
  );

  return v_updated;
end;
$$;
