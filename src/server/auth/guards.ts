import type { AdminRole } from '@/lib/constants';
import { AppError } from '@/server/http/errors';
import { getSupabaseAdmin } from '@/server/supabase/admin';
import { createSupabaseServerClient } from '@/server/supabase/server';
import type { UserRow } from '@/types/database';

export interface AuthenticatedAdmin {
  id: string;
  authUserId: string;
  email: string;
  nama: string;
  role: AdminRole;
}

export async function getOptionalAdmin(): Promise<AuthenticatedAdmin | null> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  const adminDb = getSupabaseAdmin();
  const { data: profile, error: profileErr } = await adminDb
    .from('users')
    .select('id, auth_user_id, email, nama, role, active')
    .eq('auth_user_id', user.id)
    .maybeSingle<UserRow>();

  if (profileErr || !profile || !profile.active) {
    return null;
  }

  return {
    id: profile.id,
    authUserId: profile.auth_user_id,
    email: profile.email,
    nama: profile.nama,
    role: profile.role,
  };
}

export async function requireAdmin(
  allowedRoles?: readonly AdminRole[]
): Promise<AuthenticatedAdmin> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw new AppError('UNAUTHORIZED', 401, 'Sesi tidak valid atau telah berakhir.');
  }

  const adminDb = getSupabaseAdmin();
  const { data: profile, error: profileErr } = await adminDb
    .from('users')
    .select('id, auth_user_id, email, nama, role, active')
    .eq('auth_user_id', user.id)
    .maybeSingle<UserRow>();

  if (profileErr || !profile || !profile.active) {
    throw new AppError('FORBIDDEN', 403, 'Akun tidak aktif atau tidak memiliki izin.');
  }

  if (allowedRoles && !allowedRoles.includes(profile.role)) {
    throw new AppError('FORBIDDEN', 403, 'Anda tidak memiliki hak akses untuk fitur ini.');
  }

  return {
    id: profile.id,
    authUserId: profile.auth_user_id,
    email: profile.email,
    nama: profile.nama,
    role: profile.role,
  };
}
