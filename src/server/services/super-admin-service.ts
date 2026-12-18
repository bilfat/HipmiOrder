import { ACTIVITY_PAGE_SIZE, type AdminRole } from '@/lib/constants';
import type { AuthenticatedAdmin } from '@/server/auth/guards';
import { AppError, mapRpcError } from '@/server/http/errors';
import { getSupabaseAdmin } from '@/server/supabase/admin';
import type { ActivityLogRow, KompartemenRow, UserRow } from '@/types/database';

function getAppBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL?.trim() || 'http://localhost:3000').replace(/\/+$/, '');
}

function buildRecoveryCallbackUrl(hashedToken: string | undefined): string | null {
  if (!hashedToken) return null;
  const url = new URL('/auth/callback', getAppBaseUrl());
  url.searchParams.set('token_hash', hashedToken);
  url.searchParams.set('type', 'recovery');
  url.searchParams.set('next', '/reset-password');
  return url.toString();
}

export async function getSuperAdminOverview() {
  const supabase = getSupabaseAdmin();

  const [totalMekrafRes, pendingDesignRes, totalBcRes, reviewBcRes] = await Promise.all([
    supabase.from('design_orders').select('*', { count: 'exact', head: true }),
    supabase
      .from('design_orders')
      .select('*', { count: 'exact', head: true })
      .in('status', ['Pending', 'On Progress']),
    supabase.from('bc_orders').select('*', { count: 'exact', head: true }),
    supabase
      .from('bc_orders')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'Review'),
  ]);

  if (totalMekrafRes.error) throw totalMekrafRes.error;
  if (pendingDesignRes.error) throw pendingDesignRes.error;
  if (totalBcRes.error) throw totalBcRes.error;
  if (reviewBcRes.error) throw reviewBcRes.error;

  return {
    totalMekraf: totalMekrafRes.count ?? 0,
    totalBc: totalBcRes.count ?? 0,
    pendingDesign: pendingDesignRes.count ?? 0,
    reviewBc: reviewBcRes.count ?? 0,
  };
}

export async function listAdminUsers(params: {
  q?: string;
  role?: string;
  active?: string;
}) {
  const supabase = getSupabaseAdmin();
  let query = supabase
    .from('users')
    .select('id, auth_user_id, email, nama, role, active, created_at, updated_at')
    .order('created_at', { ascending: false });

  if (params.role && params.role !== 'Semua') {
    query = query.eq('role', params.role);
  }
  if (params.active === 'true') {
    query = query.eq('active', true);
  } else if (params.active === 'false') {
    query = query.eq('active', false);
  }
  if (params.q?.trim()) {
    const safeQ = params.q.trim().slice(0, 100).replace(/[,()*%\\]/g, '');
    query = query.or(`nama.ilike.%${safeQ}%,email.ilike.%${safeQ}%`);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as UserRow[];
}

export async function createAdminUser(
  actor: AuthenticatedAdmin,
  input: { email: string; nama: string; role: AdminRole }
) {
  const supabase = getSupabaseAdmin();
  const normalizedEmail = input.email.trim().toLowerCase();

  const { data: existing } = await supabase
    .from('users')
    .select('id')
    .eq('email', normalizedEmail)
    .maybeSingle();

  if (existing) {
    throw new AppError('EMAIL_EXISTS', 409, 'Email admin sudah terdaftar.');
  }

  const { data: authCreated, error: authErr } = await supabase.auth.admin.createUser({
    email: normalizedEmail,
    email_confirm: true,
  });

  if (authErr || !authCreated.user) {
    throw new AppError(
      'AUTH_CREATE_FAILED',
      authErr?.status === 422 ? 409 : 500,
      authErr?.message || 'Gagal membuat akun autentikasi.'
    );
  }

  const authUserId = authCreated.user.id;

  const { data: profile, error: profileErr } = await supabase
    .from('users')
    .insert({
      auth_user_id: authUserId,
      email: normalizedEmail,
      nama: input.nama.trim(),
      role: input.role,
      active: true,
    })
    .select('id, auth_user_id, email, nama, role, active, created_at, updated_at')
    .single<UserRow>();

  if (profileErr || !profile) {
    await supabase.auth.admin.deleteUser(authUserId);
    throw profileErr ?? new Error('Gagal menyimpan profil admin.');
  }

  const { data: linkData, error: linkErr } = await supabase.auth.admin.generateLink({
    type: 'recovery',
    email: normalizedEmail,
  });

  const resetLink = buildRecoveryCallbackUrl(linkData?.properties?.hashed_token);
  if (linkErr || !resetLink) {
    throw new AppError(
      'LINK_GENERATION_FAILED',
      500,
      'Akun dibuat, tetapi tautan set password gagal dibuat. Coba Reset Password.'
    );
  }

  await supabase.from('activity_log').insert({
    actor_user_id: actor.id,
    email_admin: actor.email,
    module: 'USERS',
    order_id: profile.id,
    action: 'ADMIN_USER_CREATED',
    new_value: {
      email: profile.email,
      nama: profile.nama,
      role: profile.role,
      active: profile.active,
    },
  });

  return {
    user: profile,
    resetLink,
  };
}

export async function updateAdminUser(
  actor: AuthenticatedAdmin,
  targetUserId: string,
  input: { nama: string; role: AdminRole; active: boolean }
) {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.rpc('rpc_manage_admin_user', {
    p_actor_id: actor.id,
    p_actor_email: actor.email,
    p_target_user_id: targetUserId,
    p_nama: input.nama,
    p_role: input.role,
    p_active: input.active,
  });

  if (error) {
    throw mapRpcError(error);
  }

  return data as UserRow;
}

export async function generateAdminPasswordResetLink(
  actor: AuthenticatedAdmin,
  targetUserId: string
) {
  const supabase = getSupabaseAdmin();
  const { data: target, error: findErr } = await supabase
    .from('users')
    .select('id, email, active')
    .eq('id', targetUserId)
    .maybeSingle<Pick<UserRow, 'id' | 'email' | 'active'>>();

  if (findErr) throw findErr;
  if (!target) {
    throw new AppError('NOT_FOUND', 404, 'Akun admin tidak ditemukan.');
  }
  if (!target.active) {
    throw new AppError(
      'USER_INACTIVE',
      400,
      'Aktifkan akun terlebih dahulu sebelum membuat tautan reset password.'
    );
  }

  const { data: linkData, error: linkErr } = await supabase.auth.admin.generateLink({
    type: 'recovery',
    email: target.email,
  });

  const resetLink = buildRecoveryCallbackUrl(linkData?.properties?.hashed_token);
  if (linkErr || !resetLink) {
    throw new AppError('LINK_GENERATION_FAILED', 500, 'Gagal membuat tautan reset password.');
  }

  await supabase.from('activity_log').insert({
    actor_user_id: actor.id,
    email_admin: actor.email,
    module: 'AUTH',
    order_id: target.id,
    action: 'PASSWORD_RESET_LINK_GENERATED',
    new_value: { target_email: target.email },
  });

  return {
    resetLink,
  };
}

export async function listKompartemen() {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('master_kompartemen')
    .select('*')
    .order('nama_kompartemen', { ascending: true });

  if (error) throw error;
  return (data ?? []) as KompartemenRow[];
}

export async function createKompartemen(
  actor: AuthenticatedAdmin,
  input: { namaKompartemen: string; active: boolean }
) {
  const supabase = getSupabaseAdmin();
  const cleanName = input.namaKompartemen.trim();

  const { data, error } = await supabase
    .from('master_kompartemen')
    .insert({
      nama_kompartemen: cleanName,
      active: input.active,
    })
    .select('*')
    .single<KompartemenRow>();

  if (error) {
    if (error.code === '23505') {
      throw new AppError('DUPLICATE_COMPARTMENT', 409, 'Nama kompartemen sudah ada.');
    }
    throw error;
  }

  await supabase.from('activity_log').insert({
    actor_user_id: actor.id,
    email_admin: actor.email,
    module: 'MASTER',
    order_id: data.id,
    action: 'COMPARTMENT_CREATED',
    new_value: { nama_kompartemen: data.nama_kompartemen, active: data.active },
  });

  return data;
}

export async function updateKompartemen(
  actor: AuthenticatedAdmin,
  id: string,
  input: { namaKompartemen?: string; active?: boolean }
) {
  const supabase = getSupabaseAdmin();
  const { data: existing, error: findErr } = await supabase
    .from('master_kompartemen')
    .select('*')
    .eq('id', id)
    .maybeSingle<KompartemenRow>();

  if (findErr) throw findErr;
  if (!existing) {
    throw new AppError('NOT_FOUND', 404, 'Kompartemen tidak ditemukan.');
  }

  const nextName = input.namaKompartemen ? input.namaKompartemen.trim() : existing.nama_kompartemen;
  const nextActive = input.active !== undefined ? input.active : existing.active;

  const { data: updated, error: updErr } = await supabase
    .from('master_kompartemen')
    .update({
      nama_kompartemen: nextName,
      active: nextActive,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select('*')
    .single<KompartemenRow>();

  if (updErr) {
    if (updErr.code === '23505') {
      throw new AppError('DUPLICATE_COMPARTMENT', 409, 'Nama kompartemen sudah digunakan.');
    }
    throw updErr;
  }

  await supabase.from('activity_log').insert({
    actor_user_id: actor.id,
    email_admin: actor.email,
    module: 'MASTER',
    order_id: id,
    action: 'COMPARTMENT_UPDATED',
    old_value: { nama_kompartemen: existing.nama_kompartemen, active: existing.active },
    new_value: { nama_kompartemen: updated.nama_kompartemen, active: updated.active },
  });

  return updated;
}

export async function listActivityLog(params: {
  module?: string;
  q?: string;
  page?: number;
  limit?: number;
}) {
  const supabase = getSupabaseAdmin();
  const page = Math.max(1, Number(params.page) || 1);
  const limit = Math.min(ACTIVITY_PAGE_SIZE, Math.max(1, Number(params.limit) || ACTIVITY_PAGE_SIZE));
  const offset = (page - 1) * limit;

  let query = supabase
    .from('activity_log')
    .select('*', { count: 'exact' })
    .order('timestamp', { ascending: false });

  if (params.module && params.module !== 'Semua') {
    query = query.eq('module', params.module);
  }
  if (params.q?.trim()) {
    const safeQ = params.q.trim().slice(0, 100).replace(/[,()*%\\]/g, '');
    query = query.or(
      `email_admin.ilike.%${safeQ}%,order_id.ilike.%${safeQ}%,action.ilike.%${safeQ}%`
    );
  }

  const { data, count, error } = await query.range(offset, offset + limit - 1);
  if (error) throw error;

  const totalItems = count ?? (data?.length ?? 0);
  const totalPages = Math.max(1, Math.ceil(totalItems / limit));

  return {
    items: (data ?? []) as ActivityLogRow[],
    pagination: {
      page,
      pageSize: limit,
      totalItems,
      totalPages,
    },
  };
}
