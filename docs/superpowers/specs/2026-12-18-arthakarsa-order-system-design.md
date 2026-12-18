# ARTHAKARSA Order System — Design Specification

**Date:** 2026-12-18  
**Project:** ARTHAKARSA Order System (HIPMI PT Telkom University)  
**Primary Specs:** [penjelasan.md](file:///d:/website%20latihan/web%20hipmi/orderbcdesign/docs/penjelasan.md) and [design.md](file:///d:/website%20latihan/web%20hipmi/orderbcdesign/docs/design.md)  
**Status:** Approved

---

## 1. Intent & Why

ARTHAKARSA Order System replaces scattered WhatsApp/chat requests and Google Apps Script + Google Sheets workflows with a standalone, centralized web application for two internal services at HIPMI PT Telkom University:

1. **Order Mekraf (`DSG-`):** Collecting design briefs, tracking designer progress (`Pending → On Progress → Selesai`), and delivering final external design URLs to requesters via NIM lookup.
2. **Order Broadcast (`BC-`):** Collecting broadcast messages, reviewing content, locking non-overlapping publication slots across 5 fixed WIB times (`Review → ACC / Reschedule / Rejected → Published`), and tracking manual publication to organization groups.

The system must feel effortless for requesters (**zero login**), prevent double-booked broadcast slots under concurrent admin actions, enforce strict server-side privacy and Role-Based Access Control (RBAC), and reflect ARTHAKARSA's editorial warm-maroon identity with selective Liquid Glass navigation.

---

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
- **Immediate operational entry:** Root `/` renders the Order Mekraf public dashboard directly (no hero/landing page).
- **Zero-login public workflow:** Anyone can submit Mekraf/Broadcast requests (both requiring `NIM`), monitor masked public tables, and check **all** Mekraf design results or Broadcast schedules/reasons by exact NIM match (displayed in clean tables, with **zero tracking codes anywhere in the system**).
- **Link-only references & deliverables:** No file/image uploads anywhere in the website; Mekraf reference links, Broadcast poster links, and Mekraf final design links are all validated `https://` URLs.
- **Strict slot & state integrity:** PostgreSQL transactions + partial unique index guarantee at most one `ACC`, `Reschedule`, or `Published` broadcast per `(tanggal_final, jam_final)` slot; optimistic concurrency (`version`) prevents stale overwrites.
- **Role-isolated admin panels:** Individual email/password admin accounts (`ADMIN_MEKRAF`, `ADMIN_BC`, `SUPER_ADMIN`) verified server-side on every request, with an append-only `activity_log`.
- **Clean fresh start:** Fresh Supabase database seeded with 10 initial active compartments and bootstrapped with an initial Super Admin.

### Non-Goals
- No file or image upload functionality anywhere (superseding upload sections in `penjelasan.md` §4.3/§14.1 and `design.md` §8.2/§10). No Supabase Storage buckets are used.
- No migration from legacy Google Sheets, Apps Script, or Google Drive folders.
- No automated WhatsApp/email broadcast sending, payment flow, in-app design editor, multi-layer approvals, or dark mode in v1.

### Anti-Goals
- **No public data leaks:** Public payloads and lookup responses must never return full `nama`/`nama_pengirim`, `nim`, `deskripsi`, `referensi_url`, `isi_bc`, `catatan_admin`, `pesan_ke_pengaju` (in `/broadcast` public table), or `users` records.
- **No client-only security:** Never trust hidden UI menus or client-supplied role/status/timestamps; enforce everything in Next.js server routes and PostgreSQL RPCs.
- **No fake UI states:** Never show `0` stats before server response arrives, never play success checkmark before server confirmation, and never replace public tables with mobile card lists.

---

## 3. Constraints & User Decisions

1. **Stack:** Fullstack Next.js (App Router, TypeScript, Tailwind CSS, Framer Motion, Lucide React) + Supabase (PostgreSQL + Supabase Auth email/password).
2. **Database Workflow:** Managed via Supabase CLI SQL migrations (`supabase/migrations/`) and `supabase/seed.sql`. Environment variables will be supplied by the user during implementation.
3. **Zero Image Uploads:**
   - Order Mekraf `referensi_url` (optional) is a validated `https://` URL text input. Admin Mekraf detail opens it in a new tab (`rel="noopener noreferrer"`), with no image upload box or file preview endpoint.
   - Brand logo uses the existing local static asset [logo_ARTHAKARSA.PNG](file:///d:/website%20latihan/web%20hipmi/orderbcdesign/docs/assets/logo_ARTHAKARSA.PNG), copied into `public/brand/` as a static public asset.
4. **Initial Compartments (10):** `PSDM`, `Adkeska`, `Medkraf`, `Medkom`, `Relation`, `Partnership`, `Pengmas`, `BUMH`, `Pengbis`, `Kompetisi` (case-insensitive uniqueness enforced in DB).
5. **Timezone Consistency:** Business dates (`deadline`, `tanggal_request`, `tanggal_final`) and fixed BC slots (`09:00`, `12:00`, `15:00`, `18:00`, `20:30`) are always evaluated in `Asia/Jakarta` (WIB) using server clock; audit/system timestamps are stored in `timestamptz` (UTC) and formatted to WIB in UI.

---

## 4. Architectural Approaches Considered

Three Next.js + Supabase architectures were evaluated:

| Approach | Summary | Trade-offs | Verdict |
|---|---|---|---|
| **1. Next.js Route Handlers + Service Layer + Server `supabaseAdmin` + PostgreSQL RPCs** | All public/admin reads & writes go through `/api/...` Route Handlers using Zod validation, `@supabase/ssr` session cookies for Auth, `SUPABASE_SERVICE_ROLE_KEY` server-only client, RLS locked down against anon PostgREST, and SQL RPC functions for atomic transitions/slot locks/audit logging. | Requires writing explicit API routes and SQL RPCs, but eliminates client PostgREST leakage risks, matches the REST API contract in `penjelasan.md`, handles `409 SLOT_CONFLICT` / `429` cleanly, and integrates natively with Supabase CLI migrations. | **Chosen** |
| **2. Next.js Server Actions + Direct Supabase RLS** | Mutations via Server Actions and queries directly via Supabase client with RLS policies per role. | Less API boilerplate, but public masked listing, exact NIM lookup, BC tracking verification, and rate limiting cannot safely rely on direct table RLS without exposing columns or writing complex SECURITY DEFINER views anyway. | Rejected |
| **3. Next.js Route Handlers + Prisma/Drizzle ORM + Supabase Auth** | Auth on Supabase, schema/migrations/queries managed in Drizzle or Prisma over `DATABASE_URL`. | Strong ORM typing, but introduces a second migration pipeline outside `supabase db push` and requires extra Postgres pooler configuration. | Rejected |

---

## 5. System Architecture & Data Flow

### 5.1 Security & Access Boundary
- **Supabase RLS:** Enabled on all application tables (`design_orders`, `bc_orders`, `users`, `master_kompartemen`, `activity_log`, `settings`, `rate_limits`, `idempotency_keys`) with **zero `anon` or `authenticated` direct PostgREST policies** (deny-by-default). All database access goes through Next.js server code using `SUPABASE_SERVICE_ROLE_KEY`.
- **Admin Authentication:** `@supabase/ssr` manages Supabase Auth email/password sessions via `HttpOnly`, `Secure`, `SameSite=Lax` cookies. No public admin registration route exists.
- **Per-Request Authorization (`requireAdmin`):** Every `/api/admin/*` route and `/admin/*` Server Component resolves the Supabase Auth user via `supabase.auth.getUser()`, looks up the matching row in `public.users` by `auth_user_id`, and rejects (`401`/`403`) if missing, `active = false`, or `role` is not permitted. Deactivating or demoting a user takes effect immediately on their next request.
- **Super Admin Bootstrap & Admin Password Provisioning (No SMTP Required):**
  - Initial Super Admin bootstrap via idempotent CLI script (`scripts/bootstrap-super-admin.ts` / `npm run bootstrap:admin`) reading `BOOTSTRAP_SUPER_ADMIN_EMAIL`, `BOOTSTRAP_SUPER_ADMIN_PASSWORD`, and `BOOTSTRAP_SUPER_ADMIN_NAME` from env. No unauthenticated web route exists for creating a Super Admin.
  - When `SUPER_ADMIN` creates a new admin (`POST /api/admin/super/users`), the server calls `supabaseAdmin.auth.admin.createUser({ email, email_confirm: true })`, inserts `public.users`, and calls `supabaseAdmin.auth.admin.generateLink({ type: 'recovery', email, options: { redirectTo: '<APP_URL>/auth/callback?next=/reset-password' } })` to produce a one-time set-password link (no SMTP email sent).
  - Password reset (`POST /api/admin/super/users/[id]/reset`) similarly generates a one-time `recovery` link via `generateLink` and returns it **once** in the API response for `SUPER_ADMIN` to copy and deliver privately. The link is never stored in `public.users` or `activity_log`.
  - No self-service "Lupa Password" form on `/login` (admins request a reset link from Super Admin).
  - Admin `email` is immutable after creation (`PATCH /api/admin/super/users/[id]` edits `nama`, `role`, and `active` only; email changes are handled by deactivating the old account and creating a new one).
- **Name Masking (Public Tables):** Helper `maskPersonName(fullName)` converts `"Dewi Anggraini"` → `"Dewi A."` (single-word `"Budi"` → `"Bu**"` or `"B."` — rule: if ≥ 2 words, first word + space + initial of second word + `.`; if 1 word ≥ 3 chars, first 2 chars + `***`; if shorter, first char + `***`).

### 5.2 Database Schema (PostgreSQL via `supabase/migrations/`)

1. **`master_kompartemen`**
   - `id uuid PK default gen_random_uuid()`
   - `nama_kompartemen varchar(150) not null`
   - `active boolean not null default true`
   - `created_at timestamptz not null default now()`
   - `updated_at timestamptz not null default now()`
   - Unique index on `lower(trim(nama_kompartemen))`.

2. **`users`**
   - `id uuid PK default gen_random_uuid()`
   - `auth_user_id uuid unique not null`
   - `email text not null` (unique index on `lower(email)`)
   - `nama varchar(150) not null`
   - `role text not null check (role in ('ADMIN_MEKRAF', 'ADMIN_BC', 'SUPER_ADMIN'))`
   - `active boolean not null default true`
   - `created_at timestamptz not null default now()`
   - `updated_at timestamptz not null default now()`

3. **`design_orders`**
   - `id_design text PK` (server-generated `DSG-` + 8-char uppercase alphanumeric ID, e.g. `DSG-8F3K2M9A`)
   - `created_at timestamptz not null default now()`
   - `nama varchar(150) not null`
   - `nim varchar(25) not null` (digits-only string, length 5–25, leading zeros preserved)
   - `kompartemen_id uuid not null references master_kompartemen(id)`
   - `kompartemen varchar(150) not null` (snapshot at submission time)
   - `nama_event varchar(200) not null`
   - `referensi_url text null` (validated `https://` URL)
   - `deskripsi text not null`
   - `deadline date not null` (WIB date)
   - `status text not null default 'Pending' check (status in ('Pending', 'On Progress', 'Selesai'))`
   - `hasil_design_url text null` (required valid `https://` URL when `status = 'Selesai'`)
   - `catatan_admin text null`
   - `updated_by uuid null references users(id)`
   - `updated_at timestamptz not null default now()`
   - `version integer not null default 1`
   - *(No `tracking_code_hash` column: Mekraf orders never use tracking codes; all requester checks use exact NIM.)*
   - Constraints & Indexes:
     - `CHECK (status <> 'Selesai' OR (hasil_design_url IS NOT NULL AND length(trim(hasil_design_url)) > 0))`
     - Indexes on `(nim)`, `(status)`, `(deadline)`, `(created_at DESC)`.

4. **`bc_orders`**
   - `id_bc text PK` (server-generated `BC-` + 8-char uppercase alphanumeric ID)
   - `created_at timestamptz not null default now()`
   - `nama_pengirim varchar(150) not null`
   - `nim varchar(25) not null` (digits-only string, length 5–25, leading zeros preserved; used for NIM-based status/schedule/reason lookup)
   - `nama_event varchar(200) not null`
   - `jenis_bc text not null check (jenis_bc in ('Oprec', 'Publikasi Event', 'Reminder Event', 'Internal Information', 'Urgent Information', 'Lainnya'))`
   - `tanggal_request date not null`
   - `jam_request text not null check (jam_request in ('09:00', '12:00', '15:00', '18:00', '20:30'))`
   - `urgent boolean not null default false`
   - `poster_url text null`
   - `isi_bc text not null`
   - `status text not null default 'Review' check (status in ('Review', 'ACC', 'Reschedule', 'Published', 'Rejected'))`
   - `tanggal_final date null`
   - `jam_final text null check (jam_final is null or jam_final in ('09:00', '12:00', '15:00', '18:00', '20:30'))`
   - `catatan_admin text null` (internal admin notes)
   - `pesan_ke_pengaju text null` (requester-safe decision reason for Reschedule/Rejected, returned only on NIM lookup & admin views)
   - `published_at timestamptz null`
   - `updated_by uuid null references users(id)`
   - `updated_at timestamptz not null default now()`
   - `version integer not null default 1`
   - *(No `tracking_code_hash` column: Broadcast orders also never use tracking codes; all requester lookups use exact NIM.)*
   - Constraints & Indexes:
     - `Review` / `Rejected`: `tanggal_final IS NULL AND jam_final IS NULL`
     - `ACC` / `Reschedule` / `Published`: `tanggal_final IS NOT NULL AND jam_final IS NOT NULL`
     - `Published`: `published_at IS NOT NULL`
     - **Slot Lock Partial Unique Index:** `CREATE UNIQUE INDEX bc_orders_unique_final_slot ON bc_orders (tanggal_final, jam_final) WHERE status IN ('ACC', 'Reschedule', 'Published');`
     - Indexes on `(nim)`, `(status)`, `(tanggal_final, jam_final)`, `(created_at DESC)`.

5. **`activity_log`** (append-only; no update/delete endpoints or RPCs)
   - `id_log uuid PK default gen_random_uuid()`
   - `timestamp timestamptz not null default now()`
   - `actor_user_id uuid null references users(id)`
   - `email_admin text null`
   - `module text not null check (module in ('DESIGN', 'BROADCAST', 'USERS', 'MASTER', 'SETTINGS', 'AUTH'))`
   - `order_id text null`
   - `action text not null`
   - `old_value jsonb null`
   - `new_value jsonb null`
   - Never stores passwords, tokens, or raw NIMs.
   - Index on `(timestamp DESC)` and `(module, order_id)`.

6. **`settings`**, **`rate_limits`**, and **`idempotency_keys`**
   - `settings (key text PK, value jsonb, updated_at timestamptz, updated_by uuid)` seeded with defaults (`app_name`, `timezone`, `bc_time_slots`, `page_size`).
   - `rate_limits (key text PK, count integer, reset_at timestamptz)` + atomic Postgres RPC `check_rate_limit(p_key text, p_limit integer, p_window_seconds integer)` for serverless-safe rate limiting across instances.
   - `idempotency_keys (key text PK, endpoint text, response_status integer, response_body jsonb, created_at timestamptz)` to deduplicate accidental double-submits/retries on public POST endpoints.

### 5.3 Atomic PostgreSQL RPCs

1. **`rpc_update_design_order(p_id, p_actor_id, p_actor_email, p_version, p_status, p_hasil_url, p_catatan_admin)`**
   - Locks row `FOR UPDATE`. Returns `NOT_FOUND` or `VERSION_CONFLICT` (`409`) if version mismatches.
   - Validates allowed transitions: `Pending → On Progress`, `On Progress → Selesai`, or `Selesai → Selesai` (updating `hasil_design_url` / `catatan_admin`), or updating `catatan_admin` on `Pending`/`On Progress` without skipping/reversing status.
   - Validates `hasil_design_url` present when target is `Selesai`.
   - Updates `design_orders` (`version = version + 1`, `updated_by`, `updated_at = now()`) and inserts sanitized diff into `activity_log` in the same transaction.

2. **`rpc_decide_bc_order(p_id, p_actor_id, p_actor_email, p_version, p_action, p_tanggal_final, p_jam_final, p_pesan_ke_pengaju, p_catatan_admin)`**
   - Locks row `FOR UPDATE`. Checks `version` (`409 VERSION_CONFLICT`).
   - Enforces valid transitions:
     - `Review` → `ACC` | `Reschedule` | `Rejected`
     - `ACC` / `Reschedule` → `Reschedule` | `Published` | `Rejected`
     - `Published` / `Rejected` → terminal (rejected).
   - For `ACC`: sets `tanggal_final = tanggal_request`, `jam_final = jam_request`, checks WIB slot is in the future (`> now() AT TIME ZONE 'Asia/Jakarta'`).
   - For `Reschedule`: requires `p_pesan_ke_pengaju` non-empty, new `(tanggal_final, jam_final)` valid & in the future (WIB) and different from request (when transitioning from `Review`) or different from current slot (when re-rescheduling).
   - For `Rejected`: requires `p_pesan_ke_pengaju` non-empty, clears `tanggal_final`, `jam_final`.
   - For `Published`: only from `ACC` or `Reschedule`, sets `published_at = now()`, keeps `tanggal_final`/`jam_final` locked.
   - Relies on `bc_orders_unique_final_slot` partial unique index; catches `unique_violation (23505)` and raises structured error `SLOT_CONFLICT` (`409`).
   - Inserts `activity_log` (including old/new slot if changed) atomically.

3. **`rpc_manage_admin_user(...)`**
   - For `SUPER_ADMIN` user updates: locks active `SUPER_ADMIN` rows, blocks self-deactivation, self-demotion, or removing/deactivating the last active `SUPER_ADMIN`, updates `users`, and writes `activity_log`.

---

## 6. API & Page Map

### Pages (Next.js App Router)
- `/` → Renders Order Mekraf public dashboard (shared server/client dashboard component with `/mekraf`).
- `/mekraf` → Public Order Mekraf dashboard.
- `/broadcast` → Public Order Broadcast dashboard.
- `/cek-pengajuan` → Dedicated public lookup page (Mekraf by NIM in a table, Broadcast by NIM in a table), also accessible via global `Cek Pengajuan` modal from header.
- `/login` → Admin login page (email + password, no self-service forgot password), also triggerable from header `Masuk Admin` modal/route.
- `/auth/callback` → Route handler that verifies recovery/auth callback token/code, checks `public.users.active === true`, sets session cookie, and redirects to `/reset-password` (or role dashboard).
- `/reset-password` → Authenticated set/reset password page (min 12 chars) for newly provisioned or reset admins, redirecting to their role dashboard on completion.
- `/admin/mekraf` → Internal Mekraf dashboard (`ADMIN_MEKRAF`, `SUPER_ADMIN`).
- `/admin/broadcast` → Internal Broadcast dashboard with tabs `Perlu Review`, `Antrean`, `Riwayat` (`ADMIN_BC`, `SUPER_ADMIN`).
- `/admin/super` → Super Admin overview (`SUPER_ADMIN`).
- `/admin/super/users` → Admin account management (`SUPER_ADMIN`).
- `/admin/super/kompartemen` → Master kompartemen management (`SUPER_ADMIN`).
- `/admin/super/activity` → Append-only activity log (`SUPER_ADMIN`).

### API Endpoints
- **Public:**
  - `GET /api/public/meta` — active compartments, BC categories, 5 fixed WIB time slots, current server WIB date/time.
  - `GET /api/public/mekraf` — stats (`total`, `pending`, `onProgress`, `selesai`) + paginated (15/page) masked list (`id_design`, masked `nama`, `nama_event`, `kompartemen`, `deadline`, `status`, `created_at`). Supports `q` (matches `id_design`, `nama_event`, `nama`, or exact `nim` in SQL without returning `nim`), `status`, `page`.
  - `POST /api/public/mekraf` — JSON submit (honeypot + `idempotencyKey` + rate limit), validates fields & active `kompartemen_id`, `deadline >= today WIB`, optional `https://` `referensi_url`. Returns `{ id, status: "Pending" }` (no tracking code).
  - `POST /api/public/mekraf/lookup` — rate-limited exact NIM lookup. Returns **all** matching orders ordered newest first (`id_design`, `nama_event`, `created_at`, `deadline`, `status`, and `hasil_design_url` only when `status === 'Selesai'`). Never returns `nim`, `nama`, `deskripsi`, `referensi_url`, or `catatan_admin`.
  - `GET /api/public/broadcast` — stats (`total`, `review`, `antrean`, `published`) + paginated list ordered with active queue (`ACC`/`Reschedule`) first ascending by `(tanggal_final, jam_final)`, then `Review`, then `Published`/`Rejected` descending. Supports `q` (matches `id_bc`, `nama_event`, `nama_pengirim`, or exact `nim` in SQL without returning `nim`), `status`, `page`. Masked `nama_pengirim`, never exposes `nim`, `isi_bc`, `poster_url`, `catatan_admin`, or `pesan_ke_pengaju`.
  - `POST /api/public/broadcast` — JSON submit (honeypot + `idempotencyKey` + rate limit), validates `nim` (5–25 digits), 1 of 5 WIB slots in future WIB, optional `https://` `poster_url`. Returns `{ id, status: "Review" }` (no tracking code).
  - `POST /api/public/broadcast/lookup` — rate-limited exact NIM lookup. Returns **all** matching Broadcast orders ordered newest first (`id_bc`, `nama_event`, `jenis_bc`, `urgent`, `tanggal_request`, `jam_request`, `status`, `tanggal_final`, `jam_final`, `pesan_ke_pengaju`, `published_at`, `created_at`). Never returns `nim`, `nama_pengirim`, `isi_bc`, `poster_url`, or `catatan_admin`.
- **Auth:**
  - `POST /api/auth/login` — rate-limited (5 failures / 15 min per IP+email), validates via `supabase.auth.signInWithPassword`, verifies `users.active = true`, returns `{ role, redirectTo }`. Generic error `"Email atau password tidak sesuai, atau akun tidak aktif."`.
  - `POST /api/auth/logout` — clears Supabase Auth session cookie.
  - `GET /api/auth/session` — returns `{ authenticated, user: { id, nama, email, role } | null }`.
- **Admin:**
  - `GET /api/admin/mekraf` & `GET /api/admin/mekraf/[id]` & `PATCH /api/admin/mekraf/[id]`
  - `GET /api/admin/broadcast` & `GET /api/admin/broadcast/[id]` & `PATCH /api/admin/broadcast/[id]`
  - `GET /api/admin/super/overview`
  - `GET/POST /api/admin/super/users`, `PATCH /api/admin/super/users/[id]` (updates `nama`, `role`, `active` only; `email` is immutable), `POST /api/admin/super/users/[id]/reset` (generates a one-time recovery link via `supabaseAdmin.auth.admin.generateLink` pointing to `/auth/callback?next=/reset-password`, returns `{ resetLink }` once for Super Admin to copy + logs event without the link/token)
  - `GET/POST /api/admin/super/kompartemen`, `PATCH /api/admin/super/kompartemen/[id]`
  - `GET /api/admin/super/activity` (default 150/page or paginated 50/150 with module/action/search filters)

---

## 7. Frontend & Design System Alignment

All UI strictly implements [design.md](file:///d:/website%20latihan/web%20hipmi/orderbcdesign/docs/design.md):
- **Tokens & Fonts:** `Poppins` (UI) and `Playfair Display` (brand/page title accent) via `next/font/google`; CSS variables (`--brand: #461923`, `--brand-deep: #321018`, `--brand-soft: #F0E5E7`, `--gold: #B89A65`, `--background: #F7F4EF`, `--surface: #FFFDF9`, `--surface-raised: #FFFFFF`, `--surface-muted: #F2EDE7`, `--border: #E6DFD6`, `--text: #292524`, `--muted: #746C67`, `--focus: #8F4657`).
- **Two-Part Floating Liquid Glass Navigation:**
  - Bar A (`BrandHeader`): logo ARTHAKARSA + brand title + `Cek Pengajuan` + `Masuk Admin` (or admin badge/name + `Keluar` when authenticated).
  - Bar B (`ModuleNavigation`): role-aware pills with Framer Motion shared `layoutId="arthakarsa-module-pill"` (`Order Mekraf`, `Order Broadcast`, plus `Admin Mekraf` / `Admin Broadcast` / `Super Admin` per role). Horizontal scroll on mobile without body overflow.
- **Data Tables & Forms:**
  - Semantic `<table>` inside `.table-scroller` (`overflow-x: auto`, solid radius-24 panel) across all breakpoints including 320px mobile.
  - `Tambah Pengajuan Desain` modal replaces upload dropzone with a clean optional `Link Referensi Desain (URL HTTPS)` field (`Link2` Lucide icon) and privacy notice stating event name, deadline, and status are publicly visible and results are checked via NIM.
  - `Tambah Pengajuan Broadcast` includes required `NIM` (5–25 digits, numeric keyboard, leading zeros preserved), disables past slots when today's WIB date is selected, and displays current slot availability hint (non-blocking for Review, informative only).
  - **Cek Pengajuan — NIM Lookup Tables (Mekraf & Broadcast):** Both `/cek-pengajuan` and the `Cek Pengajuan` modal use **NIM exact match** on both tabs (`Order Mekraf` and `Order Broadcast`) and render all matching orders inside **clean responsive semantic `<table>`s**:
    - *Mekraf columns:* `ID Pengajuan`, `Nama Event`, `Deadline`, `Status`, `Hasil Desain` (actual clickable HTTPS URL + `Salin Link` when `Selesai`; progress label when `Pending`/`On Progress`).
    - *Broadcast columns:* `ID Pengajuan`, `Event/Proker`, `Jadwal Awal`, `Jadwal Final`, `Status`, `Keterangan / Alasan` (shows `pesan_ke_pengaju` when `Reschedule`/`Rejected`).
  - **Submission Motion Choreography:** Submit disabled with spinner → server confirms → form modal exits (160ms) → `SuccessDialog` mounts with SVG `SuccessCheckmark` stroke animation (respecting `useReducedMotion()`) and receipt ID (`ID Pengajuan` + reminder to check status/results via NIM for both Mekraf and Broadcast) → dashboard refreshes in background.

---

## 8. Left to the Builder

The following implementation details are delegated to the builder during planning and execution:
- Exact component file organization under `src/` and reusable UI primitive composition (native accessible dialog/portal vs lightweight Radix dialog if needed for focus trapping).
- Exact Zod validation schemas, Tailwind v4/v3 CSS configuration, and loading skeleton dimensions.
- Exact copy/formatting helpers (Indonesian WIB date formatting via `Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta' })`), debounced search (`300ms`), and toast placement.
- Automated test suite structure (Vitest for service/validation/masking/RPC contract tests and/or Playwright smoke tests for critical flows & 320px responsiveness).
