import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const mockGetUser = vi.fn();
const mockSignInWithPassword = vi.fn();
const mockSignOut = vi.fn();
const mockAdminFrom = vi.fn();
const mockAdminRpc = vi.fn();

vi.mock('@/server/supabase/server', () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: {
      getUser: mockGetUser,
      signInWithPassword: mockSignInWithPassword,
      signOut: mockSignOut,
    },
  })),
}));

vi.mock('@/server/supabase/admin', () => ({
  getSupabaseAdmin: vi.fn(() => ({
    from: mockAdminFrom,
    rpc: mockAdminRpc,
  })),
}));

import { nimSchema } from '@/server/validation/common';
import { createMekrafSchema } from '@/server/validation/mekraf';
import { createBroadcastSchema } from '@/server/validation/broadcast';
import { requireAdmin } from '@/server/auth/guards';
import { AppError } from '@/server/http/errors';
import { POST as loginPost } from '@/app/api/auth/login/route';

describe('validation schemas and auth guards', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('nimSchema trims whitespace, preserves leading zeros, and rejects non-digits or bad length', () => {
    expect(nimSchema.parse('  0012345  ')).toBe('0012345');
    expect(() => nimSchema.parse('1234')).toThrow();
    expect(() => nimSchema.parse('12345abc')).toThrow();
  });

  it('createMekrafSchema rejects unsafe URLs and past WIB deadlines', () => {
    const unsafe = createMekrafSchema.safeParse({
      nama: 'Dewi Anggraini',
      nim: '00123456',
      kompartemenId: '550e8400-e29b-41d4-a716-446655440000',
      namaEvent: 'Seminar Nasional',
      deadline: '2020-01-01',
      referensiUrl: 'javascript:alert(1)',
      deskripsi: 'Butuh poster A3 untuk seminar.',
    });
    expect(unsafe.success).toBe(false);

    const valid = createMekrafSchema.safeParse({
      nama: 'Dewi Anggraini',
      nim: '00123456',
      kompartemenId: '550e8400-e29b-41d4-a716-446655440000',
      namaEvent: 'Seminar Nasional',
      deadline: '2099-12-30',
      referensiUrl: 'https://canva.com/design/ref123',
      deskripsi: 'Butuh poster A3 untuk seminar.',
    });
    expect(valid.success).toBe(true);
  });

  it('createBroadcastSchema requires NIM, enforces 5 fixed slots, and rejects past WIB slots', () => {
    const badSlot = createBroadcastSchema.safeParse({
      namaPengirim: 'Rina Kusuma',
      nim: '1234567890',
      namaEvent: 'Oprec HIPMI',
      jenisBc: 'Oprec',
      tanggalRequest: '2099-12-30',
      jamRequest: '10:00',
      urgent: false,
      isiBc: 'Mari bergabung dengan HIPMI PT Telkom.',
    });
    expect(badSlot.success).toBe(false);

    const pastSlot = createBroadcastSchema.safeParse({
      namaPengirim: 'Rina Kusuma',
      nim: '1234567890',
      namaEvent: 'Oprec HIPMI',
      jenisBc: 'Oprec',
      tanggalRequest: '2020-01-01',
      jamRequest: '09:00',
      urgent: false,
      isiBc: 'Mari bergabung dengan HIPMI PT Telkom.',
    });
    expect(pastSlot.success).toBe(false);

    const valid = createBroadcastSchema.safeParse({
      namaPengirim: 'Rina Kusuma',
      nim: '00987654',
      namaEvent: 'Oprec HIPMI',
      jenisBc: 'Oprec',
      tanggalRequest: '2099-12-30',
      jamRequest: '20:30',
      urgent: true,
      posterUrl: 'https://drive.google.com/file/d/abc/view',
      isiBc: 'Mari bergabung dengan HIPMI PT Telkom.',
    });
    expect(valid.success).toBe(true);
  });

  it('requireAdmin enforces authentication, active flag, and role permission', async () => {
    mockGetUser.mockResolvedValueOnce({ data: { user: null }, error: null });
    await expect(requireAdmin(['ADMIN_MEKRAF'])).rejects.toMatchObject({ status: 401 });

    mockGetUser.mockResolvedValueOnce({ data: { user: { id: 'auth-1' } }, error: null });
    mockAdminFrom.mockReturnValueOnce({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({
            data: {
              id: 'u-1',
              auth_user_id: 'auth-1',
              email: 'mekraf@arthakarsa.org',
              nama: 'Mekraf Admin',
              role: 'ADMIN_MEKRAF',
              active: false,
            },
            error: null,
          }),
        }),
      }),
    });
    await expect(requireAdmin(['ADMIN_MEKRAF'])).rejects.toMatchObject({ status: 403 });

    mockGetUser.mockResolvedValueOnce({ data: { user: { id: 'auth-1' } }, error: null });
    mockAdminFrom.mockReturnValueOnce({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({
            data: {
              id: 'u-1',
              auth_user_id: 'auth-1',
              email: 'mekraf@arthakarsa.org',
              nama: 'Mekraf Admin',
              role: 'ADMIN_MEKRAF',
              active: true,
            },
            error: null,
          }),
        }),
      }),
    });
    await expect(requireAdmin(['ADMIN_BC'])).rejects.toMatchObject({ status: 403 });

    mockGetUser.mockResolvedValueOnce({ data: { user: { id: 'auth-1' } }, error: null });
    mockAdminFrom.mockReturnValueOnce({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({
            data: {
              id: 'u-1',
              auth_user_id: 'auth-1',
              email: 'mekraf@arthakarsa.org',
              nama: 'Mekraf Admin',
              role: 'ADMIN_MEKRAF',
              active: true,
            },
            error: null,
          }),
        }),
      }),
    });
    const admin = await requireAdmin(['ADMIN_MEKRAF', 'SUPER_ADMIN']);
    expect(admin.role).toBe('ADMIN_MEKRAF');
  });

  it('POST /api/auth/login rate limits and returns generic error on bad password or inactive account', async () => {
    mockAdminRpc.mockResolvedValueOnce({
      data: [{ allowed: false, remaining: 0, reset_at: new Date().toISOString() }],
      error: null,
    });
    const rateReq = new NextRequest('http://localhost/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'admin@arthakarsa.org', password: 'password12345' }),
    });
    const rateRes = await loginPost(rateReq);
    expect(rateRes.status).toBe(429);

    mockAdminRpc.mockResolvedValueOnce({
      data: [{ allowed: true, remaining: 4, reset_at: new Date().toISOString() }],
      error: null,
    });
    mockSignInWithPassword.mockResolvedValueOnce({
      data: { user: null },
      error: { message: 'Invalid login credentials' },
    });
    const badReq = new NextRequest('http://localhost/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'admin@arthakarsa.org', password: 'wrongpassword' }),
    });
    const badRes = await loginPost(badReq);
    const badJson = await badRes.json();
    expect(badRes.status).toBe(401);
    expect(badJson.message).toBe('Email atau password tidak sesuai, atau akun tidak aktif.');

    // Inactive account after password check must sign out and return same generic error
    mockAdminRpc.mockResolvedValueOnce({
      data: [{ allowed: true, remaining: 3, reset_at: new Date().toISOString() }],
      error: null,
    });
    mockSignInWithPassword.mockResolvedValueOnce({
      data: { user: { id: 'auth-2' } },
      error: null,
    });
    mockAdminFrom.mockReturnValueOnce({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({
            data: {
              id: 'u-2',
              auth_user_id: 'auth-2',
              email: 'admin@arthakarsa.org',
              nama: 'Inactive Admin',
              role: 'ADMIN_BC',
              active: false,
            },
            error: null,
          }),
        }),
      }),
    });
    const inactiveReq = new NextRequest('http://localhost/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'admin@arthakarsa.org', password: 'validpassword12' }),
    });
    const inactiveRes = await loginPost(inactiveReq);
    const inactiveJson = await inactiveRes.json();
    expect(inactiveRes.status).toBe(401);
    expect(inactiveJson.message).toBe('Email atau password tidak sesuai, atau akun tidak aktif.');
    expect(mockSignOut).toHaveBeenCalledTimes(1);
    expect(AppError).toBeDefined();
  });
});
