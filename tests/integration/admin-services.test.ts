import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const mockGetUser = vi.fn();
const mockAdminFrom = vi.fn();
const mockAdminRpc = vi.fn();
const mockAuthAdminCreateUser = vi.fn();
const mockAuthAdminGenerateLink = vi.fn();
const mockAuthAdminDeleteUser = vi.fn();

vi.mock('@/server/supabase/server', () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: {
      getUser: mockGetUser,
    },
  })),
}));

vi.mock('@/server/supabase/admin', () => ({
  getSupabaseAdmin: vi.fn(() => ({
    from: mockAdminFrom,
    rpc: mockAdminRpc,
    auth: {
      admin: {
        createUser: mockAuthAdminCreateUser,
        generateLink: mockAuthAdminGenerateLink,
        deleteUser: mockAuthAdminDeleteUser,
      },
    },
  })),
}));

import { GET as getAdminMekraf, } from '@/app/api/admin/mekraf/route';
import { PATCH as patchAdminMekraf } from '@/app/api/admin/mekraf/[id]/route';
import { GET as getAdminBroadcast } from '@/app/api/admin/broadcast/route';
import { PATCH as patchAdminBroadcast } from '@/app/api/admin/broadcast/[id]/route';
import { GET as getSuperOverview } from '@/app/api/admin/super/overview/route';
import { POST as postSuperUser } from '@/app/api/admin/super/users/route';
import { PATCH as patchSuperUser } from '@/app/api/admin/super/users/[id]/route';
import { PATCH as patchKompartemen } from '@/app/api/admin/super/kompartemen/[id]/route';

function setSessionRole(role: 'ADMIN_MEKRAF' | 'ADMIN_BC' | 'SUPER_ADMIN') {
  mockGetUser.mockResolvedValue({
    data: { user: { id: 'auth-admin' } },
    error: null,
  });
  return {
    id: 'user-uuid-1',
    auth_user_id: 'auth-admin',
    email: `${role.toLowerCase()}@arthakarsa.org`,
    nama: 'Tester Admin',
    role,
    active: true,
  };
}

describe('admin and super admin APIs', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('enforces role boundaries across mekraf, broadcast, and super admin routes', async () => {
    const mekrafAdmin = setSessionRole('ADMIN_MEKRAF');
    mockAdminFrom.mockImplementation((table: string) => {
      if (table === 'users') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: mekrafAdmin, error: null }),
            }),
          }),
        };
      }
      return {};
    });

    const bcRes = await getAdminBroadcast(new NextRequest('http://localhost/api/admin/broadcast'));
    expect(bcRes.status).toBe(403);

    const superRes = await getSuperOverview();
    expect(superRes.status).toBe(403);

    const bcAdmin = setSessionRole('ADMIN_BC');
    mockAdminFrom.mockImplementation((table: string) => {
      if (table === 'users') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: bcAdmin, error: null }),
            }),
          }),
        };
      }
      return {};
    });

    const mkRes = await getAdminMekraf(new NextRequest('http://localhost/api/admin/mekraf'));
    expect(mkRes.status).toBe(403);
  });

  it('validates Mekraf status updates and maps VERSION_CONFLICT to 409', async () => {
    const mekrafAdmin = setSessionRole('ADMIN_MEKRAF');
    mockAdminFrom.mockImplementation(() => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: mekrafAdmin, error: null }),
        }),
      }),
    }));

    const missingUrlReq = new NextRequest('http://localhost/api/admin/mekraf/DSG-1', {
      method: 'PATCH',
      body: JSON.stringify({ version: 1, status: 'Selesai', hasilDesignUrl: '' }),
    });
    const missingUrlRes = await patchAdminMekraf(missingUrlReq, {
      params: Promise.resolve({ id: 'DSG-1' }),
    });
    expect(missingUrlRes.status).toBe(400);

    mockAdminRpc.mockResolvedValueOnce({
      data: null,
      error: { message: 'VERSION_CONFLICT: Data telah berubah. Muat ulang halaman.' },
    });
    const staleReq = new NextRequest('http://localhost/api/admin/mekraf/DSG-1', {
      method: 'PATCH',
      body: JSON.stringify({ version: 1, status: 'On Progress' }),
    });
    const staleRes = await patchAdminMekraf(staleReq, {
      params: Promise.resolve({ id: 'DSG-1' }),
    });
    expect(staleRes.status).toBe(409);

    mockAdminRpc.mockResolvedValueOnce({
      data: {
        id_design: 'DSG-1',
        status: 'On Progress',
        version: 2,
      },
      error: null,
    });
    const okReq = new NextRequest('http://localhost/api/admin/mekraf/DSG-1', {
      method: 'PATCH',
      body: JSON.stringify({ version: 1, status: 'On Progress', catatanAdmin: 'Dikerjakan' }),
    });
    const okRes = await patchAdminMekraf(okReq, {
      params: Promise.resolve({ id: 'DSG-1' }),
    });
    expect(okRes.status).toBe(200);
  });

  it('validates Broadcast decisions, requires reason for Reschedule/Rejected, and maps SLOT_CONFLICT to 409', async () => {
    const bcAdmin = setSessionRole('ADMIN_BC');
    mockAdminFrom.mockImplementation(() => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: bcAdmin, error: null }),
        }),
      }),
    }));

    const noReasonReq = new NextRequest('http://localhost/api/admin/broadcast/BC-1', {
      method: 'PATCH',
      body: JSON.stringify({
        version: 1,
        action: 'Reschedule',
        tanggalFinal: '2099-12-25',
        jamFinal: '12:00',
        pesanKePengaju: '',
      }),
    });
    const noReasonRes = await patchAdminBroadcast(noReasonReq, {
      params: Promise.resolve({ id: 'BC-1' }),
    });
    expect(noReasonRes.status).toBe(400);

    mockAdminRpc.mockResolvedValueOnce({
      data: null,
      error: { message: 'SLOT_CONFLICT: Slot sudah terisi oleh order broadcast lain.', code: '23505' },
    });
    const conflictReq = new NextRequest('http://localhost/api/admin/broadcast/BC-1', {
      method: 'PATCH',
      body: JSON.stringify({
        version: 1,
        action: 'ACC',
      }),
    });
    const conflictRes = await patchAdminBroadcast(conflictReq, {
      params: Promise.resolve({ id: 'BC-1' }),
    });
    const conflictJson = await conflictRes.json();
    expect(conflictRes.status).toBe(409);
    expect(conflictJson.code).toBe('SLOT_CONFLICT');
  });

  it('Super Admin user provisioning returns one-time resetLink without logging secrets, blocks email edit, and toggles kompartemen', async () => {
    const superAdmin = setSessionRole('SUPER_ADMIN');
    const insertedLogs: unknown[] = [];

    mockAdminFrom.mockImplementation((table: string) => {
      if (table === 'users') {
        return {
          select: () => ({
            eq: (col: string) => ({
              maybeSingle: async () =>
                col === 'auth_user_id'
                  ? { data: superAdmin, error: null }
                  : { data: null, error: null },
            }),
          }),
          insert: () => ({
            select: () => ({
              single: async () => ({
                data: {
                  id: 'u-new',
                  auth_user_id: 'auth-new',
                  email: 'baru@arthakarsa.org',
                  nama: 'Admin Baru',
                  role: 'ADMIN_MEKRAF',
                  active: true,
                },
                error: null,
              }),
            }),
          }),
        };
      }
      if (table === 'activity_log') {
        return {
          insert: async (payload: unknown) => {
            insertedLogs.push(payload);
            return { error: null };
          },
        };
      }
      if (table === 'master_kompartemen') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: { id: 'k-1', nama_kompartemen: 'PSDM', active: true },
                error: null,
              }),
            }),
          }),
          update: () => ({
            eq: () => ({
              select: () => ({
                single: async () => ({
                  data: { id: 'k-1', nama_kompartemen: 'PSDM', active: false },
                  error: null,
                }),
              }),
            }),
          }),
        };
      }
      return {};
    });

    mockAuthAdminCreateUser.mockResolvedValueOnce({
      data: { user: { id: 'auth-new', email: 'baru@arthakarsa.org' } },
      error: null,
    });
    mockAuthAdminGenerateLink.mockResolvedValueOnce({
      data: {
        properties: {
          hashed_token: 'SECRET_TOKEN',
          action_link: 'https://mlyboyadmpugzrsazafs.supabase.co/auth/v1/verify?token=SECRET_TOKEN',
        },
      },
      error: null,
    });

    const createReq = new NextRequest('http://localhost/api/admin/super/users', {
      method: 'POST',
      body: JSON.stringify({
        email: 'baru@arthakarsa.org',
        nama: 'Admin Baru',
        role: 'ADMIN_MEKRAF',
      }),
    });
    const createRes = await postSuperUser(createReq);
    const createJson = await createRes.json();
    expect(createRes.status).toBe(201);
    expect(createJson.data.resetLink).toContain('SECRET_TOKEN');
    expect(JSON.stringify(insertedLogs)).not.toContain('SECRET_TOKEN');

    // Reject email mutation in PATCH
    const emailEditReq = new NextRequest('http://localhost/api/admin/super/users/u-new', {
      method: 'PATCH',
      body: JSON.stringify({
        email: 'ubah@arthakarsa.org',
        nama: 'Admin Baru',
        role: 'ADMIN_MEKRAF',
        active: true,
      }),
    });
    const emailEditRes = await patchSuperUser(emailEditReq, {
      params: Promise.resolve({ id: 'u-new' }),
    });
    expect(emailEditRes.status).toBe(400);

    // Toggle kompartemen
    const toggleReq = new NextRequest('http://localhost/api/admin/super/kompartemen/k-1', {
      method: 'PATCH',
      body: JSON.stringify({ active: false }),
    });
    const toggleRes = await patchKompartemen(toggleReq, {
      params: Promise.resolve({ id: 'k-1' }),
    });
    expect(toggleRes.status).toBe(200);
  });
});
