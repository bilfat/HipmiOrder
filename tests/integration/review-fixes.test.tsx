import fs from 'node:fs';
import path from 'node:path';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockGetUser = vi.fn();
const mockAdminFrom = vi.fn();
const mockAdminRpc = vi.fn();
const mockCreateUser = vi.fn();
const mockGenerateLink = vi.fn();
const mockCookieSet = vi.fn();

vi.mock('next/headers', () => ({
  cookies: vi.fn(async () => ({
    getAll: () => [],
    set: mockCookieSet,
  })),
}));

vi.mock('@supabase/ssr', () => ({
  createServerClient: vi.fn((_url, _key, cfg) => {
    cfg.cookies.setAll([{ name: 'sb-auth-token', value: 'tok', options: { path: '/' } }]);
    return { auth: { getUser: mockGetUser } };
  }),
}));

vi.mock('@/server/supabase/admin', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/server/supabase/admin')>();
  return {
    ...actual,
    getSupabaseAdmin: vi.fn(() => ({
      from: mockAdminFrom,
      rpc: mockAdminRpc,
      auth: {
        admin: {
          createUser: mockCreateUser,
          generateLink: mockGenerateLink,
        },
      },
    })),
  };
});

import { getSupabasePublishableKey, getSupabaseSecretKey, getSupabaseUrl } from '@/server/supabase/admin';
import { createSupabaseServerClient } from '@/server/supabase/server';
import { withIdempotency } from '@/server/security/idempotency';
import {
  createAdminUser,
  generateAdminPasswordResetLink,
  getSuperAdminOverview,
} from '@/server/services/super-admin-service';
import { BroadcastOrderFormModal } from '@/components/forms/broadcast-order-form';

const ROOT = path.resolve(import.meta.dirname, '../..');

describe('code review critical & important fixes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('Critical #1: createAdminUser and reset link build token_hash callback URLs instead of implicit action_link', async () => {
    mockAdminFrom.mockImplementation((table: string) => {
      if (table === 'users') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: null, error: null }),
            }),
          }),
          insert: () => ({
            select: () => ({
              single: async () => ({
                data: {
                  id: 'u-new',
                  auth_user_id: 'auth-new',
                  email: 'baru@arthakarsa.org',
                  nama: 'Baru',
                  role: 'ADMIN_MEKRAF',
                  active: true,
                },
                error: null,
              }),
            }),
          }),
        };
      }
      return { insert: async () => ({ error: null }) };
    });

    mockCreateUser.mockResolvedValueOnce({
      data: { user: { id: 'auth-new', email: 'baru@arthakarsa.org' } },
      error: null,
    });
    mockGenerateLink.mockResolvedValueOnce({
      data: {
        properties: {
          hashed_token: 'HASHED_TOKEN_123',
          action_link: 'https://proj.supabase.co/auth/v1/verify?token=RAW#access_token=IMPLICIT',
        },
      },
      error: null,
    });

    const created = await createAdminUser(
      { id: 'actor-1', authUserId: 'a-1', email: 'super@arthakarsa.org', nama: 'Super', role: 'SUPER_ADMIN' },
      { email: 'baru@arthakarsa.org', nama: 'Baru', role: 'ADMIN_MEKRAF' }
    );

    expect(created.resetLink).toContain('/auth/callback?token_hash=HASHED_TOKEN_123');
    expect(created.resetLink).toContain('type=recovery');
    expect(created.resetLink).toContain('next=%2Freset-password');
    expect(created.resetLink).not.toContain('access_token');

    mockAdminFrom.mockImplementation((table: string) => {
      if (table === 'users') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: { id: 'u-new', email: 'baru@arthakarsa.org', active: true },
                error: null,
              }),
            }),
          }),
        };
      }
      return { insert: async () => ({ error: null }) };
    });
    mockGenerateLink.mockResolvedValueOnce({
      data: {
        properties: {
          hashed_token: 'HASHED_RESET_456',
          action_link: 'https://proj.supabase.co/auth/v1/verify?token=RAW',
        },
      },
      error: null,
    });

    const reset = await generateAdminPasswordResetLink(
      { id: 'actor-1', authUserId: 'a-1', email: 'super@arthakarsa.org', nama: 'Super', role: 'SUPER_ADMIN' },
      'u-new'
    );
    expect(reset.resetLink).toContain('/auth/callback?token_hash=HASHED_RESET_456');
  });

  it('Important #1: security hardening migration revokes PUBLIC/anon/authenticated EXECUTE on RPCs', () => {
    const sql = fs.readFileSync(
      path.join(ROOT, 'supabase/migrations/202612180004_security_hardening.sql'),
      'utf8'
    );

    for (const fn of [
      'rpc_check_rate_limit',
      'rpc_update_design_order',
      'rpc_decide_bc_order',
      'rpc_manage_admin_user',
      'rpc_list_public_broadcast',
      'rpc_list_admin_mekraf',
      'rpc_list_admin_broadcast',
    ]) {
      expect(sql).toMatch(new RegExp(`revoke all on function\\s+public\\.${fn}.*from\\s+public,\\s*anon,\\s*authenticated`, 'i'));
      expect(sql).toMatch(new RegExp(`grant execute on function\\s+public\\.${fn}.*to\\s+service_role`, 'i'));
    }
  });

  it('Important #2: createSupabaseServerClient enforces httpOnly and sameSite=lax on auth cookies', async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co';
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'anon-key';
    await createSupabaseServerClient();

    expect(mockCookieSet).toHaveBeenCalledWith(
      'sb-auth-token',
      'tok',
      expect.objectContaining({
        httpOnly: true,
        sameSite: 'lax',
      })
    );
  });

  it('Important #3: env helpers fall back when primary NEXT_PUBLIC_* vars are empty strings', () => {
    const prev = { ...process.env };
    process.env.NEXT_PUBLIC_SUPABASE_URL = '';
    process.env.SUPABASE_URL = 'https://fallback.supabase.co';
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = '   ';
    process.env.SUPABASE_PUBLISHABLE_KEY = 'pub-fallback';
    process.env.SUPABASE_SERVICE_ROLE_KEY = '';
    process.env.SUPABASE_SECRET_KEY = 'sec-fallback';

    expect(getSupabaseUrl()).toBe('https://fallback.supabase.co');
    expect(getSupabasePublishableKey()).toBe('pub-fallback');
    expect(getSupabaseSecretKey()).toBe('sec-fallback');

    process.env = prev;
  });

  it('Important #4: getSuperAdminOverview uses head exact count queries rather than fetching all rows', async () => {
    const selectCalls: Array<{ cols: string; opts: unknown }> = [];
    mockAdminFrom.mockImplementation(() => ({
      select: (cols: string, opts?: unknown) => {
        selectCalls.push({ cols, opts });
        const chain: Record<string, unknown> = {
          eq: () => Promise.resolve({ count: 3, error: null }),
          in: () => Promise.resolve({ count: 2, error: null }),
          then: (resolve: (v: unknown) => void) =>
            Promise.resolve({ count: 5, error: null }).then(resolve),
        };
        return chain;
      },
    }));

    const overview = await getSuperAdminOverview();
    expect(overview.totalMekraf).toBe(5);
    expect(overview.pendingDesign).toBe(2);
    expect(selectCalls.every((c) => (c.opts as { head?: boolean })?.head === true)).toBe(true);
  });

  it('Important #5: withIdempotency claims key first and returns 409 on concurrent duplicate without executing twice', async () => {
    const execute = vi.fn(async () => ({ status: 201, body: { success: true } }));

    mockAdminFrom.mockImplementation(() => ({
      insert: async () => ({ error: { code: '23505', message: 'duplicate' } }),
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({
            data: { response_status: 0, response_body: { pending: true } },
            error: null,
          }),
        }),
      }),
    }));

    const res = await withIdempotency('race-key', 'POST:/api/public/mekraf', execute);
    expect(execute).not.toHaveBeenCalled();
    expect(res.status).toBe(409);
  });

  it('Important #6: BroadcastOrderFormModal advances default date past 20:30 WIB and shows fallback slots if meta is null', () => {
    const { rerender } = render(
      <BroadcastOrderFormModal
        open={true}
        onClose={vi.fn()}
        meta={{
          kompartemen: [],
          bcCategories: ['Oprec', 'Publikasi Event', 'Reminder Event', 'Internal Information', 'Urgent Information', 'Lainnya'],
          bcTimeSlots: [
            { value: '09:00', label: '09.00 WIB — pagi' },
            { value: '12:00', label: '12.00 WIB — siang' },
            { value: '15:00', label: '15.00 WIB — sore' },
            { value: '18:00', label: '18.00 WIB — malam' },
            { value: '20:30', label: '20.30 WIB — malam' },
          ],
          occupiedSlots: [],
          wibToday: '2026-12-18',
          wibNowTime: '21:00',
          pageSize: 15,
        }}
        onSuccess={vi.fn()}
      />
    );

    const dateInput = screen.getByLabelText(/Tanggal Publish/i) as HTMLInputElement;
    expect(dateInput.value).toBe('2026-12-19');

    rerender(
      <BroadcastOrderFormModal
        open={true}
        onClose={vi.fn()}
        meta={null}
        onSuccess={vi.fn()}
      />
    );
    const slotSelect = screen.getByLabelText(/Waktu Publish/i) as HTMLSelectElement;
    expect(slotSelect.options.length).toBe(5);
    fireEvent.change(slotSelect, { target: { value: '12:00' } });
    expect(slotSelect.value).toBe('12:00');
  });
});
