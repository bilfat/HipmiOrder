# ARTHAKARSA Order System Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the standalone ARTHAKARSA Order System (Order Mekraf & Order Broadcast) with zero-login public submission/monitoring, NIM-only lookup tables, role-isolated admin dashboards, atomic PostgreSQL slot locking, and the warm-maroon Liquid Glass UI.

**Architecture:** Fullstack Next.js App Router + TypeScript communicates exclusively through `/api/...` Route Handlers backed by a server-only Supabase `service_role` client, `@supabase/ssr` email/password session cookies, strict deny-by-default RLS, and PostgreSQL RPCs for atomic status transitions, slot locking, rate limiting, and append-only audit logging. No image/file upload exists anywhere in the app; all references, posters, and design deliverables are validated `https://` URLs.

**Tech Stack:** Next.js (App Router, TypeScript), Tailwind CSS, Framer Motion (`framer-motion`), Lucide React (`lucide-react`), Zod (`zod`), Supabase (`@supabase/supabase-js`, `@supabase/ssr`, Supabase CLI migrations), Vitest + Testing Library.

**Spec:** [2026-12-18-arthakarsa-order-system-design.md](file:///d:/website%20latihan/web%20hipmi/orderbcdesign/docs/superpowers/specs/2026-12-18-arthakarsa-order-system-design.md), companion [penjelasan.md](file:///d:/website%20latihan/web%20hipmi/orderbcdesign/docs/penjelasan.md) & [design.md](file:///d:/website%20latihan/web%20hipmi/orderbcdesign/docs/design.md).

## Global Constraints

- **No file/image uploads anywhere:** Mekraf `referensi_url` and Broadcast `poster_url` are optional `https://` URLs; Mekraf `hasil_design_url` is a required `https://` URL on `Selesai`. No Supabase Storage buckets.
- **No tracking codes anywhere:** Neither `design_orders` nor `bc_orders` uses tracking codes; both modules require `nim` (5–25 digits string, leading zeros preserved) and support exact-match NIM lookup rendered in responsive tables.
- **Zero-login public dashboards:** `/` renders Order Mekraf directly; public tables mask `nama`/`nama_pengirim` and never return `nim`, `deskripsi`, `referensi_url`, `isi_bc`, `catatan_admin`, `pesan_ke_pengaju`, or `users`.
- **Fixed WIB rules:** Business dates and the 5 BC slots (`09:00`, `12:00`, `15:00`, `18:00`, `20:30`) evaluate in `Asia/Jakarta` using server time; `bc_orders` allows at most one `ACC`/`Reschedule`/`Published` order per `(tanggal_final, jam_final)`.
- **Password & email rules:** Admin accounts (`ADMIN_MEKRAF`, `ADMIN_BC`, `SUPER_ADMIN`) have immutable emails after creation; initial password & resets use one-time `generateLink` recovery links (`/auth/callback` → `/reset-password`) without requiring SMTP.
- **UI fidelity:** Split floating Liquid Glass `BrandHeader` + `ModuleNavigation` (`layoutId="arthakarsa-module-pill"`), semantic `<table>` with horizontal scroller on all viewports down to 320px, Poppins + Playfair Display, Maroon `#461923` / Cream `#F7F4EF` / Gold `#B89A65`, Lucide icons, and form-exit → `SuccessCheckmark` choreography.

## Review Focus

1. **NIM leading zeros & whitespace (`" 00123456 "`):** Trimming must preserve leading zeros as a string across submit, search, and lookup without leaking raw `nim` in public table payloads (tested in Tasks 1 & 4).
2. **Unsafe URL schemes (`javascript:`, `data:`, `http://`):** Must be rejected by validation and blocked from unsafe `href` rendering (tested in Tasks 1 & 3).
3. **WIB midnight / slot cutoff boundary (`20:29` vs `20:31 Asia/Jakarta` when UTC differs):** Server WIB clock determines today's date and past-slot cutoff (tested in Tasks 1 & 3).
4. **Mid-session deactivation/demotion & stale `version` edit:** Deactivated/demoted admin receives `403` on next request; stale `version` returns `409 VERSION_CONFLICT` without writing `activity_log` (tested in Tasks 3 & 5).
5. **Double-submit idempotency & error form preservation:** Duplicate `POST` with identical `Idempotency-Key` returns cached response without duplicate row; API error keeps modal open with inputs intact and never plays `SuccessCheckmark` (tested in Tasks 4 & 7).

---

### Task 1: Project Scaffold, Brand Assets, Tokens & Core Utilities

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `vitest.config.ts`, `.env.example`
- Copy asset: `docs/assets/logo_ARTHAKARSA.PNG` → `public/brand/logo_arthakarsa.png`
- Create: `src/app/globals.css`, `src/app/layout.tsx`
- Create: `src/lib/constants.ts`, `src/lib/design-tokens.ts`, `src/lib/motion.ts`, `src/lib/time.ts`, `src/lib/formatters.ts`, `src/lib/url.ts`
- Create: `src/components/motion/motion-provider.tsx`, `src/components/motion/success-checkmark.tsx`
- Test: `tests/unit/core-utilities.test.ts`

**Interfaces:**
- Produces:
  - `BC_TIME_SLOTS`: `readonly ['09:00', '12:00', '15:00', '18:00', '20:30']`
  - `BC_CATEGORIES`: `readonly ['Oprec', 'Publikasi Event', 'Reminder Event', 'Internal Information', 'Urgent Information', 'Lainnya']`
  - `DESIGN_STATUSES`, `BC_STATUSES`, `ADMIN_ROLES`, `PAGE_SIZE = 15` in `src/lib/constants.ts`
  - `getWibTodayString(now?: Date): string`, `isSlotInFutureWib(dateStr: string, slot: BcTimeSlot, now?: Date): boolean`, `isDateOnOrAfterTodayWib(dateStr: string, now?: Date): boolean`, `formatWibDate(dateStr: string): string`, `formatWibDateTime(isoOrDate: string, slot?: string): string` in `src/lib/time.ts`
  - `maskPersonName(fullName: string): string`, `generateOrderId(prefix: 'DSG' | 'BC'): string` in `src/lib/formatters.ts`
  - `parseSafeHttpsUrl(raw: string): string | null` in `src/lib/url.ts`
  - `AppMotion`, `SuccessCheckmark`

- [ ] **Step 1: Initialize Next.js + TypeScript + Tailwind project and install dependencies**
  - Scaffold Next.js App Router in root (preserving `docs/` and `.git`), copy `docs/assets/logo_ARTHAKARSA.PNG` to `public/brand/logo_arthakarsa.png`, install `framer-motion`, `lucide-react`, `zod`, `@supabase/supabase-js`, `@supabase/ssr`, and devDeps `vitest`, `@vitejs/plugin-react`, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom`, `tsx`.
  - Create `.env.example` with `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `BOOTSTRAP_SUPER_ADMIN_EMAIL`, `BOOTSTRAP_SUPER_ADMIN_PASSWORD`, `BOOTSTRAP_SUPER_ADMIN_NAME`.

- [ ] **Step 2: Write failing unit tests in `tests/unit/core-utilities.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import { maskPersonName, generateOrderId } from '@/lib/formatters';
import { parseSafeHttpsUrl } from '@/lib/url';
import { getWibTodayString, isSlotInFutureWib, isDateOnOrAfterTodayWib } from '@/lib/time';

describe('core utilities', () => {
  it('masks multi-word and single-word names cleanly', () => {
    expect(maskPersonName('Dewi Anggraini')).toBe('Dewi A.');
    expect(maskPersonName('  Rina   Kusuma Putri ')).toBe('Rina K.');
    expect(maskPersonName('Budi')).toBe('Bu***');
  });

  it('validates only safe https URLs', () => {
    expect(parseSafeHttpsUrl('https://canva.com/design/abc')).toBe('https://canva.com/design/abc');
    expect(parseSafeHttpsUrl('http://canva.com/design/abc')).toBeNull();
    expect(parseSafeHttpsUrl('javascript:alert(1)')).toBeNull();
    expect(parseSafeHttpsUrl('data:text/html,<script>')).toBeNull();
  });

  it('evaluates WIB date and slot cutoffs accurately across UTC midnight', () => {
    // 2026-12-18 17:30 UTC == 2026-12-19 00:30 WIB
    const utcEvening = new Date('2026-12-18T17:30:00Z');
    expect(getWibTodayString(utcEvening)).toBe('2026-12-19');
    expect(isDateOnOrAfterTodayWib('2026-12-18', utcEvening)).toBe(false);
    expect(isDateOnOrAfterTodayWib('2026-12-19', utcEvening)).toBe(true);

    // 2026-12-19 13:29 UTC == 2026-12-19 20:29 WIB (before 20:30 slot)
    expect(isSlotInFutureWib('2026-12-19', '20:30', new Date('2026-12-19T13:29:00Z'))).toBe(true);
    // 2026-12-19 13:31 UTC == 2026-12-19 20:31 WIB (after 20:30 slot)
    expect(isSlotInFutureWib('2026-12-19', '20:30', new Date('2026-12-19T13:31:00Z'))).toBe(false);
  });

  it('generates prefixed alphanumeric order IDs', () => {
    expect(generateOrderId('DSG')).toMatch(/^DSG-[A-Z0-9]{8}$/);
    expect(generateOrderId('BC')).toMatch(/^BC-[A-Z0-9]{8}$/);
  });
});
```

- [ ] **Step 3: Run tests to verify they fail**
  - Run: `npx vitest run tests/unit/core-utilities.test.ts`
  - Expected: FAIL (`Cannot find module '@/lib/formatters'`)

- [ ] **Step 4: Implement tokens, layout, motion utilities, and core helpers**
  - Add `src/app/globals.css` with all CSS variables, `.glass-surface` (with `@supports (backdrop-filter)` and `prefers-reduced-transparency` fallback), and `.table-scroller` / `.orders-table` styles from `design.md`.
  - Add `src/app/layout.tsx` configuring `Poppins` (`--font-poppins`) and `Playfair_Display` (`--font-playfair`) via `next/font/google`, metadata, and `<AppMotion>`.
  - Implement `src/lib/constants.ts`, `src/lib/design-tokens.ts`, `src/lib/motion.ts`, `src/lib/time.ts`, `src/lib/formatters.ts`, `src/lib/url.ts`, `src/components/motion/motion-provider.tsx`, and `src/components/motion/success-checkmark.tsx`.

- [ ] **Step 5: Run tests to verify they pass & commit**
  - Run: `npx vitest run tests/unit/core-utilities.test.ts`
  - Expected: PASS (4/4)
  - Commit: `git add ... && git commit -m "chore: scaffold nextjs app, tokens, motion, and core utilities"`

---

### Task 2: Supabase Schema, RLS Policies, Atomic RPCs, Seed & Bootstrap Script

**Files:**
- Create: `supabase/config.toml` (via `npx supabase init`)
- Create: `supabase/migrations/202612180001_init_schema.sql`
- Create: `supabase/migrations/202612180002_rpcs.sql`
- Create: `supabase/migrations/202612180003_seed_master.sql`
- Create: `src/server/supabase/admin.ts`, `src/server/supabase/server.ts`, `src/types/database.ts`
- Create: `scripts/bootstrap-super-admin.ts` (wire `"bootstrap:admin": "tsx scripts/bootstrap-super-admin.ts"` in `package.json`)
- Test: `tests/unit/sql-migration-contracts.test.ts`

**Interfaces:**
- Produces:
  - Tables: `master_kompartemen`, `users`, `design_orders`, `bc_orders`, `activity_log`, `settings`, `rate_limits`, `idempotency_keys`
  - Partial unique index: `bc_orders_unique_final_slot` on `bc_orders (tanggal_final, jam_final) WHERE status IN ('ACC', 'Reschedule', 'Published')`
  - RPCs: `rpc_update_design_order`, `rpc_decide_bc_order`, `rpc_manage_admin_user`, `rpc_check_rate_limit`
  - Server clients: `getSupabaseAdmin()`, `createSupabaseServerClient()`

- [ ] **Step 1: Write failing contract tests in `tests/unit/sql-migration-contracts.test.ts`**
  - Assert `202612180001_init_schema.sql` enables RLS on all 8 tables, creates no `anon` policy, includes `nim varchar(25) not null` on both `design_orders` and `bc_orders`, omits `tracking_code_hash` and `referensi_object_key`, and creates `bc_orders_unique_final_slot`.
  - Assert `202612180002_rpcs.sql` defines all 4 RPCs and maps SQLSTATE `23505` to `SLOT_CONFLICT`.
  - Assert `supabase/migrations/202612180003_seed_master.sql` idempotently seeds (`ON CONFLICT DO NOTHING`) the exact 10 initial kompartemen (`PSDM`, `Adkeska`, `Medkraf`, `Medkom`, `Relation`, `Partnership`, `Pengmas`, `BUMH`, `Pengbis`, `Kompetisi`).

- [ ] **Step 2: Run test to verify it fails**
  - Run: `npx vitest run tests/unit/sql-migration-contracts.test.ts`
  - Expected: FAIL (`ENOENT: no such file or directory`)

- [ ] **Step 3: Initialize Supabase directory and write SQL migrations + seed + server clients + bootstrap script**
  - Write `202612180001_init_schema.sql` with all tables, constraints, indexes, and `ALTER TABLE ... ENABLE ROW LEVEL SECURITY`.
  - Write `202612180002_rpcs.sql` (`SECURITY DEFINER SET search_path = public`) with `FOR UPDATE` locking, WIB `now() AT TIME ZONE 'Asia/Jakarta'` checks, `VERSION_CONFLICT` (`P0002` / structured exception), `SLOT_CONFLICT` handling, last-super-admin protection, and atomic `activity_log` inserts.
  - Write `supabase/migrations/202612180003_seed_master.sql` with `ON CONFLICT DO NOTHING` for the 10 compartments and default `settings` so `npx supabase db push` populates remote Supabase automatically.
  - Write `src/server/supabase/admin.ts`, `src/server/supabase/server.ts`, `src/types/database.ts`, and `scripts/bootstrap-super-admin.ts`.

- [ ] **Step 4: Run test to verify it passes & commit**
  - Run: `npx vitest run tests/unit/sql-migration-contracts.test.ts`
  - Expected: PASS
  - Commit: `git add supabase src/server/supabase src/types scripts package.json tests/unit/sql-migration-contracts.test.ts && git commit -m "feat: add supabase schema migrations, rpcs, seed, and bootstrap script"`

---

### Task 3: Server Validation, Rate Limiting, Idempotency & Auth/RBAC Layer

**Files:**
- Create: `src/server/validation/common.ts`, `src/server/validation/mekraf.ts`, `src/server/validation/broadcast.ts`, `src/server/validation/admin.ts`
- Create: `src/server/security/rate-limit.ts`, `src/server/security/idempotency.ts`
- Create: `src/server/auth/guards.ts`
- Create: `src/app/api/auth/login/route.ts`, `src/app/api/auth/logout/route.ts`, `src/app/api/auth/session/route.ts`, `src/app/auth/callback/route.ts`
- Test: `tests/integration/validation-and-auth.test.ts`

**Interfaces:**
- Produces:
  - `nimSchema`: trims whitespace, matches `/^\d{5,25}$/`, preserves leading zeros
  - `optionalHttpsUrlSchema`, `requiredHttpsUrlSchema`
  - `createMekrafSchema`, `createBroadcastSchema`, `nimLookupSchema`, `updateMekrafAdminSchema`, `decideBroadcastAdminSchema`, `createAdminUserSchema`, `updateAdminUserSchema`, `kompartemenSchema`
  - `enforceRateLimit(key: string, limit: number, windowSeconds: number): Promise<void>` (throws `AppError('RATE_LIMITED', 429)`)
  - `withIdempotency(key: string | null, endpoint: string, fn: () => Promise<{ status: number; body: unknown }>): Promise<NextResponse>`
  - `requireAdmin(allowedRoles?: AdminRole[]): Promise<AuthenticatedAdmin>` and `getOptionalAdmin(): Promise<AuthenticatedAdmin | null>`

- [ ] **Step 1: Write failing tests in `tests/integration/validation-and-auth.test.ts`**
  - Test `nimSchema` preserves `"0012345"` after trim and rejects `"1234"` / `"12345abc"`.
  - Test `createBroadcastSchema` requires `nim`, rejects non-5-slot hours (`"10:00"`), rejects past WIB date+slot, accepts valid future WIB slot + optional `https://` `posterUrl`.
  - Test `createMekrafSchema` rejects file-like/unsafe `referensiUrl` (`javascript:...`) and past WIB `deadline`.
  - Test `requireAdmin` (mocked Supabase session + mocked `users` query) returns `401` when unauthenticated, `403` when `active === false` mid-session, `403` when `role` is disallowed (`ADMIN_MEKRAF` accessing `ADMIN_BC`), and succeeds when active + permitted.
  - Test `POST /api/auth/login` triggers `429` after 5 failed attempts and returns generic error `"Email atau password tidak sesuai, atau akun tidak aktif."` on bad password or inactive account.

- [ ] **Step 2: Run tests to verify they fail**
  - Run: `npx vitest run tests/integration/validation-and-auth.test.ts`
  - Expected: FAIL

- [ ] **Step 3: Implement Zod schemas, rate limit/idempotency helpers, auth guards, and `/api/auth/*` + `/auth/callback` routes**
  - Implement `src/server/http/errors.ts` (`AppError`, `jsonError`, `jsonOk`) for consistent `{ success, code, message, fieldErrors }` responses.
  - Implement `/auth/callback` to handle Supabase `code` or `token_hash` + `type=recovery`, check `public.users.active === true`, and redirect to `/reset-password` (or `/login?error=inactive` if inactive).

- [ ] **Step 4: Run tests to verify they pass & commit**
  - Run: `npx vitest run tests/integration/validation-and-auth.test.ts`
  - Expected: PASS
  - Commit: `git add src/server src/app/api/auth src/app/auth tests/integration/validation-and-auth.test.ts && git commit -m "feat: add validation schemas, rate limit, idempotency, and auth guards"`

---

### Task 4: Public APIs & Services (`meta`, `mekraf`, `broadcast`, NIM Lookups)

**Files:**
- Create: `src/server/services/public-mekraf-service.ts`, `src/server/services/public-broadcast-service.ts`
- Create: `src/app/api/public/meta/route.ts`
- Create: `src/app/api/public/mekraf/route.ts`, `src/app/api/public/mekraf/lookup/route.ts`
- Create: `src/app/api/public/broadcast/route.ts`, `src/app/api/public/broadcast/lookup/route.ts`
- Test: `tests/integration/public-services.test.ts`

**Interfaces:**
- Produces:
  - `getPublicMeta()`
  - `listPublicMekraf({ q, status, page })` → `{ stats, items, pagination }`
  - `createPublicMekraf(input, idempotencyKey)` → `{ id, status: 'Pending' }`
  - `lookupMekrafByNim(nim)` → array of `{ id_design, nama_event, created_at, deadline, status, hasil_design_url }` (`hasil_design_url` null unless `status === 'Selesai'`)
  - `listPublicBroadcast({ q, status, page })` → `{ stats, items, pagination }` (ordered: `ACC`/`Reschedule` by `(tanggal_final, jam_final)` ASC, then `Review`, then `Published`/`Rejected`)
  - `createPublicBroadcast(input, idempotencyKey)` → `{ id, status: 'Review' }`
  - `lookupBroadcastByNim(nim)` → array of `{ id_bc, nama_event, jenis_bc, urgent, tanggal_request, jam_request, status, tanggal_final, jam_final, pesan_ke_pengaju, published_at, created_at }`

- [ ] **Step 1: Write failing tests in `tests/integration/public-services.test.ts`**
  - Verify `listPublicMekraf` and `listPublicBroadcast` mask names and strip all private fields (`nim`, `deskripsi`, `referensi_url`, `isi_bc`, `poster_url`, `catatan_admin`, `pesan_ke_pengaju`).
  - Verify `createPublicMekraf` rejects inactive/nonexistent `kompartemen_id`, triggers honeypot rejection silently/400, and deduplicates repeat `Idempotency-Key`.
  - Verify `lookupMekrafByNim` returns all 3 orders for one NIM and includes `hasil_design_url` ONLY on `Selesai` orders without returning `nim`.
  - Verify `lookupBroadcastByNim` returns all BC orders for one NIM including `pesan_ke_pengaju` (`Reschedule`/`Rejected` reason) without returning `nim`, `nama_pengirim`, `isi_bc`, or `poster_url`.
  - Verify `listPublicBroadcast` sorts active queue (`ACC`/`Reschedule`) ascending by `(tanggal_final, jam_final)` ahead of `Review` and `Published`/`Rejected`, regardless of `urgent`.

- [ ] **Step 2: Run tests to verify they fail**
  - Run: `npx vitest run tests/integration/public-services.test.ts`
  - Expected: FAIL

- [ ] **Step 3: Implement public services and Route Handlers**
  - Wire `enforceRateLimit` on public submit and lookup endpoints.
  - Ensure `q` search on `/api/public/mekraf` and `/api/public/broadcast` matches `nim` **exact** (`eq`) alongside `ilike` on ID, name, and event without ever returning `nim`.

- [ ] **Step 4: Run tests to verify they pass & commit**
  - Run: `npx vitest run tests/integration/public-services.test.ts`
  - Expected: PASS
  - Commit: `git add src/server/services/public-*.ts src/app/api/public tests/integration/public-services.test.ts && git commit -m "feat: implement public mekraf and broadcast apis with nim lookup"`

---

### Task 5: Admin Mekraf, Admin Broadcast & Super Admin APIs

**Files:**
- Create: `src/server/services/admin-mekraf-service.ts`, `src/server/services/admin-broadcast-service.ts`, `src/server/services/super-admin-service.ts`
- Create: `src/app/api/admin/mekraf/route.ts`, `src/app/api/admin/mekraf/[id]/route.ts`
- Create: `src/app/api/admin/broadcast/route.ts`, `src/app/api/admin/broadcast/[id]/route.ts`
- Create: `src/app/api/admin/super/overview/route.ts`, `src/app/api/admin/super/users/route.ts`, `src/app/api/admin/super/users/[id]/route.ts`, `src/app/api/admin/super/users/[id]/reset/route.ts`, `src/app/api/admin/super/kompartemen/route.ts`, `src/app/api/admin/super/kompartemen/[id]/route.ts`, `src/app/api/admin/super/activity/route.ts`
- Test: `tests/integration/admin-services.test.ts`

**Interfaces:**
- Produces:
  - Complete `/api/admin/mekraf/*`, `/api/admin/broadcast/*`, `/api/admin/super/*` Route Handlers protected by `requireAdmin(...)`
  - Mapped HTTP errors: `401` unauth, `403` wrong role/inactive, `404` missing, `409 VERSION_CONFLICT` / `SLOT_CONFLICT`

- [ ] **Step 1: Write failing tests in `tests/integration/admin-services.test.ts`**
  - Verify role boundaries (`ADMIN_MEKRAF` gets `403` on `/api/admin/broadcast` and `/api/admin/super/*`; `ADMIN_BC` gets `403` on `/api/admin/mekraf`).
  - Verify Mekraf update rejects `Pending → Selesai` jump (`400`), rejects `Selesai` without valid `https://` URL, and maps RPC `VERSION_CONFLICT` to `409`.
  - Verify BC update enforces `Reschedule` / `Rejected` required `pesan_ke_pengaju`, maps RPC `SLOT_CONFLICT` to `409`, and marks `Published` with confirmation without auto-publishing past slots.
  - Verify Super Admin `createUser` returns one-time `resetLink` (without logging link/token), `PATCH` rejects email mutation or self/last-super-admin deactivation, and `kompartemen` supports toggle without delete.

- [ ] **Step 2: Run tests to verify they fail**
  - Run: `npx vitest run tests/integration/admin-services.test.ts`
  - Expected: FAIL

- [ ] **Step 3: Implement admin services and Route Handlers**
  - Call `rpc_update_design_order`, `rpc_decide_bc_order`, and `rpc_manage_admin_user` via `getSupabaseAdmin().rpc(...)`.
  - Also log `USERS`, `MASTER`, and `AUTH` events into `activity_log` for kompartemen changes, user creation, and password reset generation (omitting secrets).

- [ ] **Step 4: Run tests to verify they pass & commit**
  - Run: `npx vitest run tests/integration/admin-services.test.ts`
  - Expected: PASS
  - Commit: `git add src/server/services/admin-*.ts src/server/services/super-admin-service.ts src/app/api/admin tests/integration/admin-services.test.ts && git commit -m "feat: implement admin mekraf, broadcast, and super admin apis"`

---

### Task 6: Shared Design System UI, Liquid Glass Split Header & Layout Shell

**Files:**
- Create: `src/components/ui/button.tsx`, `src/components/ui/glass-surface.tsx`, `src/components/ui/badge.tsx`, `src/components/ui/stat-card.tsx`, `src/components/ui/responsive-table.tsx`, `src/components/ui/pagination.tsx`, `src/components/ui/search-input.tsx`, `src/components/ui/filter-select.tsx`, `src/components/ui/modal.tsx`, `src/components/ui/confirmation-dialog.tsx`, `src/components/ui/success-dialog.tsx`, `src/components/ui/skeleton.tsx`, `src/components/ui/empty-state.tsx`, `src/components/ui/error-state.tsx`, `src/components/ui/toast.tsx`
- Create: `src/components/orders/link-result.tsx`, `src/components/orders/schedule-display.tsx`
- Create: `src/components/layout/brand-header.tsx`, `src/components/layout/module-navigation.tsx`, `src/components/layout/app-shell.tsx`
- Test: `tests/unit/ui-components.test.tsx`

**Interfaces:**
- Produces:
  - Reusable typed UI components matching `design.md` §9 & §10 (`PrimaryButton`, `SecondaryButton`, `GhostButton`, `DangerButton`, `StatusBadge`, `StatCard`, `ResponsiveTable`, `Modal`, `ConfirmationDialog`, `SuccessDialog`, `ToastProvider`, `LinkResult`, `ScheduleDisplay`, `AppShell`)

- [ ] **Step 1: Write failing tests in `tests/unit/ui-components.test.tsx`**
  - Verify `ModuleNavigation` renders role-appropriate links (`Publik`, `ADMIN_MEKRAF`, `ADMIN_BC`, `SUPER_ADMIN`) with `aria-current="page"` on active route.
  - Verify `ResponsiveTable` renders semantic `<table>` / `<th scope="col">` inside `.table-scroller`.
  - Verify `LinkResult` renders clickable `https://` URL text with `target="_blank" rel="noopener noreferrer"` and Copy button state swap.
  - Verify `ScheduleDisplay` renders crossed-out `Jadwal awal` + highlighted `Jadwal final` + explicit `WIB` for `Reschedule`.

- [ ] **Step 2: Run tests to verify they fail**
  - Run: `npx vitest run tests/unit/ui-components.test.tsx`
  - Expected: FAIL

- [ ] **Step 3: Implement shared UI primitives, order display widgets, and split Liquid Glass navigation shell**
  - Implement accessible `Modal` (ESC close, focus trap/restore, dirty-state close confirmation, mobile safe-area sizing), `SuccessDialog` (with `SuccessCheckmark` + non-auto-dismiss), and `ToastProvider`.
  - Wire `BrandHeader` logo (`/brand/logo_arthakarsa.png`), `Cek Pengajuan` modal trigger/link, and `Masuk Admin` / `Keluar` action.

- [ ] **Step 4: Run tests to verify they pass & commit**
  - Run: `npx vitest run tests/unit/ui-components.test.tsx`
  - Expected: PASS
  - Commit: `git add src/components/ui src/components/orders/link-result.tsx src/components/orders/schedule-display.tsx src/components/layout tests/unit/ui-components.test.tsx && git commit -m "feat: build design system ui primitives and split liquid glass navigation"`

---

### Task 7: Public Pages, Submission Modals & NIM Lookup Tables

**Files:**
- Create: `src/components/forms/design-order-form.tsx`, `src/components/forms/broadcast-order-form.tsx`
- Create: `src/components/orders/design-table.tsx`, `src/components/orders/broadcast-table.tsx`, `src/components/orders/order-lookup.tsx`, `src/components/orders/mekraf-dashboard-client.tsx`, `src/components/orders/broadcast-dashboard-client.tsx`
- Create: `src/app/(public)/layout.tsx`, `src/app/(public)/page.tsx`, `src/app/(public)/mekraf/page.tsx`, `src/app/(public)/broadcast/page.tsx`, `src/app/(public)/cek-pengajuan/page.tsx`
- Test: `tests/unit/public-ui-flows.test.tsx`

**Interfaces:**
- Consumes: Task 4 `/api/public/*` contracts and Task 6 `AppShell`, `Modal`, `SuccessDialog`, `ResponsiveTable`, `OrderLookup`

- [ ] **Step 1: Write failing tests in `tests/unit/public-ui-flows.test.tsx`**
  - Verify `DesignOrderForm` has NO file input (`input[type="file"]` count === 0), has optional URL input for `referensiUrl`, sends `Idempotency-Key`, closes form modal and opens `SuccessDialog` only after `201`, and keeps form open with values intact on `400`/`500`.
  - Verify `BroadcastOrderForm` includes required `nim` field, disables past slots for today WIB, and submits without expecting any tracking code.
  - Verify `OrderLookup` supports both `Order Mekraf` and `Order Broadcast` tabs via NIM only and renders multiple matching rows in semantic `<table>`s.

- [ ] **Step 2: Run tests to verify they fail**
  - Run: `npx vitest run tests/unit/public-ui-flows.test.tsx`
  - Expected: FAIL

- [ ] **Step 3: Implement public forms, tables, lookup component, and `(public)` App Router pages**
  - Ensure `BrandHeader` `Cek Pengajuan` opens the `OrderLookup` modal (and `/cek-pengajuan` renders it full-page).
  - Ensure loading skeletons appear on initial fetch/refetch without flashing `0` stats, and search debounces (`300ms`) resetting to page 1.

- [ ] **Step 4: Run tests to verify they pass & commit**
  - Run: `npx vitest run tests/unit/public-ui-flows.test.tsx`
  - Expected: PASS
  - Commit: `git add src/components/forms/design-order-form.tsx src/components/forms/broadcast-order-form.tsx src/components/orders src/app/'(public)' tests/unit/public-ui-flows.test.tsx && git commit -m "feat: implement public mekraf, broadcast, and nim lookup pages"`

---

### Task 8: Auth Pages (`/login`, `/reset-password`) & Admin Dashboards

**Files:**
- Create: `src/components/forms/login-form.tsx`, `src/components/forms/reset-password-form.tsx`
- Create: `src/app/(public)/login/page.tsx`, `src/app/reset-password/page.tsx`
- Create: `src/app/admin/layout.tsx`
- Create: `src/components/admin/design-detail-modal.tsx`, `src/components/admin/admin-mekraf-client.tsx`, `src/app/admin/mekraf/page.tsx`
- Create: `src/components/admin/broadcast-detail-modal.tsx`, `src/components/admin/admin-broadcast-client.tsx`, `src/app/admin/broadcast/page.tsx`
- Create: `src/components/admin/super-overview-client.tsx`, `src/components/admin/super-users-client.tsx`, `src/components/admin/super-kompartemen-client.tsx`, `src/components/admin/super-activity-client.tsx`
- Create: `src/app/admin/super/page.tsx`, `src/app/admin/super/users/page.tsx`, `src/app/admin/super/kompartemen/page.tsx`, `src/app/admin/super/activity/page.tsx`
- Test: `tests/unit/admin-ui-flows.test.tsx`

**Interfaces:**
- Consumes: Task 3 auth endpoints, Task 5 `/api/admin/*` endpoints, Task 6 shared UI components

- [ ] **Step 1: Write failing tests in `tests/unit/admin-ui-flows.test.tsx`**
  - Verify `LoginForm` has email + password + eye toggle, NO "Lupa Password" link, and shows server error inline.
  - Verify `DesignDetailModal` renders clickable `referensi_url` (no image upload/preview), enforces sequential status transitions, and reveals required `Link Hasil Desain` input when `Selesai` is selected.
  - Verify `BroadcastDetailModal` renders `Salin Isi Broadcast` button, `ACC` confirmation, `Reschedule` (requiring reason + new slot, preserving form + showing inline error on `409 SLOT_CONFLICT`), `Rejected` confirmation, and `Tandai Published` confirmation.
  - Verify `SuperUsersClient` displays the one-time reset/invite link in a copyable dialog upon create/reset and omits email editing on edit modal.

- [ ] **Step 2: Run tests to verify they fail**
  - Run: `npx vitest run tests/unit/admin-ui-flows.test.tsx`
  - Expected: FAIL

- [ ] **Step 3: Implement login, reset-password, server-guarded `/admin/layout.tsx`, and all Admin Mekraf / Admin Broadcast / Super Admin views**

- [ ] **Step 4: Run tests to verify they pass & commit**
  - Run: `npx vitest run tests/unit/admin-ui-flows.test.tsx`
  - Expected: PASS
  - Commit: `git add src/components/forms src/components/admin src/app/admin src/app/reset-password src/app/'(public)'/login tests/unit/admin-ui-flows.test.tsx && git commit -m "feat: implement admin login, reset password, and role-based admin dashboards"`

---

### Task 9: Supabase Migration, Seed, Bootstrap & End-to-End Verification

**Files:**
- Modify (if needed after real build/lint/e2e): fixes surfaced by `tsc`, `eslint`, `next build`, or live verification

- [ ] **Step 1: Configure `.env.local` with user-supplied Supabase credentials and link Supabase CLI**
  - Run: `npx supabase link --project-ref <ref>` (or local `supabase start`) and `npx supabase db push`
  - Bootstrap Super Admin: run `npm run bootstrap:admin`

- [ ] **Step 2: Run full automated test suite, typecheck, lint, and production build**
  - Run: `npx vitest run`
  - Run: `npx tsc --noEmit`
  - Run: `npm run lint`
  - Run: `npm run build`
  - Expected: All pass with 0 errors.

- [ ] **Step 3: Live browser & API smoke verification against running Next.js + Supabase**
  - Start dev/prod server and verify all core flows from `penjelasan.md` §16 and `design.md` §14 across desktop (`1280px`) and mobile (`320px`):
    - Public Mekraf submit (`DSG-` + checkmark, zero file upload) → Admin Mekraf (`Pending → On Progress → Selesai` + HTTPS link) → Public NIM lookup table shows clickable link.
    - Public Broadcast submit (`BC-` + `NIM` + checkmark) → Admin BC `ACC` / `Reschedule` / `Rejected` / `Tandai Published` + concurrent slot `409` protection → Public NIM lookup table shows schedule & reason without leaking `isi_bc`.
    - Super Admin user create/reset one-time link → `/auth/callback` → `/reset-password` → login, kompartemen toggle, and `activity_log` verification.

- [ ] **Step 4: Final commit**
  - Commit any final verification fixes and verify clean `git status`.
