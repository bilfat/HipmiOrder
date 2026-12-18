-- ARTHAKARSA Order System — Initial PostgreSQL Schema & Strict RLS

create extension if not exists pgcrypto;

create table master_kompartemen (
  id uuid primary key default gen_random_uuid(),
  nama_kompartemen varchar(150) not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index master_kompartemen_nama_unique_idx
  on master_kompartemen (lower(trim(nama_kompartemen)));

create table users (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique not null,
  email text not null,
  nama varchar(150) not null,
  role text not null check (role in ('ADMIN_MEKRAF', 'ADMIN_BC', 'SUPER_ADMIN')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index users_email_unique_idx
  on users (lower(trim(email)));

create table design_orders (
  id_design text primary key,
  created_at timestamptz not null default now(),
  nama varchar(150) not null,
  nim varchar(25) not null check (nim ~ '^[0-9]{5,25}$'),
  kompartemen_id uuid not null references master_kompartemen(id),
  kompartemen varchar(150) not null,
  nama_event varchar(200) not null,
  referensi_url text null,
  deskripsi text not null,
  deadline date not null,
  status text not null default 'Pending' check (status in ('Pending', 'On Progress', 'Selesai')),
  hasil_design_url text null,
  catatan_admin text null,
  updated_by uuid null references users(id),
  updated_at timestamptz not null default now(),
  version integer not null default 1,
  check (status <> 'Selesai' or (hasil_design_url is not null and length(trim(hasil_design_url)) > 0))
);

create index design_orders_nim_idx on design_orders (nim);
create index design_orders_status_idx on design_orders (status);
create index design_orders_deadline_idx on design_orders (deadline);
create index design_orders_created_at_idx on design_orders (created_at desc);

create table bc_orders (
  id_bc text primary key,
  created_at timestamptz not null default now(),
  nama_pengirim varchar(150) not null,
  nim varchar(25) not null check (nim ~ '^[0-9]{5,25}$'),
  nama_event varchar(200) not null,
  jenis_bc text not null check (
    jenis_bc in (
      'Oprec',
      'Publikasi Event',
      'Reminder Event',
      'Internal Information',
      'Urgent Information',
      'Lainnya'
    )
  ),
  tanggal_request date not null,
  jam_request text not null check (jam_request in ('09:00', '12:00', '15:00', '18:00', '20:30')),
  urgent boolean not null default false,
  poster_url text null,
  isi_bc text not null,
  status text not null default 'Review' check (
    status in ('Review', 'ACC', 'Reschedule', 'Published', 'Rejected')
  ),
  tanggal_final date null,
  jam_final text null check (jam_final is null or jam_final in ('09:00', '12:00', '15:00', '18:00', '20:30')),
  catatan_admin text null,
  pesan_ke_pengaju text null,
  published_at timestamptz null,
  updated_by uuid null references users(id),
  updated_at timestamptz not null default now(),
  version integer not null default 1,
  check (
    (status in ('Review', 'Rejected') and tanggal_final is null and jam_final is null)
    or
    (status in ('ACC', 'Reschedule', 'Published') and tanggal_final is not null and jam_final is not null)
  ),
  check (status <> 'Published' or published_at is not null)
);

create unique index bc_orders_unique_final_slot
  on bc_orders (tanggal_final, jam_final)
  where status in ('ACC', 'Reschedule', 'Published');

create index bc_orders_nim_idx on bc_orders (nim);
create index bc_orders_status_idx on bc_orders (status);
create index bc_orders_final_schedule_idx on bc_orders (tanggal_final, jam_final);
create index bc_orders_created_at_idx on bc_orders (created_at desc);

create table activity_log (
  id_log uuid primary key default gen_random_uuid(),
  timestamp timestamptz not null default now(),
  actor_user_id uuid null references users(id),
  email_admin text null,
  module text not null check (module in ('DESIGN', 'BROADCAST', 'USERS', 'MASTER', 'SETTINGS', 'AUTH')),
  order_id text null,
  action text not null,
  old_value jsonb null,
  new_value jsonb null
);

create index activity_log_timestamp_idx on activity_log (timestamp desc);
create index activity_log_module_order_idx on activity_log (module, order_id);

create table settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid null references users(id)
);

create table rate_limits (
  key text primary key,
  count integer not null default 0,
  reset_at timestamptz not null
);

create table idempotency_keys (
  key text primary key,
  endpoint text not null,
  response_status integer not null,
  response_body jsonb not null,
  created_at timestamptz not null default now()
);

create index idempotency_keys_created_at_idx on idempotency_keys (created_at);

-- Deny-by-default RLS on all tables (all reads/writes go through Next.js server with secret key)
alter table master_kompartemen enable row level security;
alter table users enable row level security;
alter table design_orders enable row level security;
alter table bc_orders enable row level security;
alter table activity_log enable row level security;
alter table settings enable row level security;
alter table rate_limits enable row level security;
alter table idempotency_keys enable row level security;
