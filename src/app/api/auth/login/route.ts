import type { NextRequest } from 'next/server';
import { ROLE_DEFAULT_ROUTES } from '@/lib/constants';
import { AppError, jsonError, jsonOk } from '@/server/http/errors';
import { enforceRateLimit, getClientIp } from '@/server/security/rate-limit';
import { getSupabaseAdmin } from '@/server/supabase/admin';
import { createSupabaseServerClient } from '@/server/supabase/server';
import { loginSchema } from '@/server/validation/admin';
import type { UserRow } from '@/types/database';

const INVALID_LOGIN_MESSAGE = 'Email atau password tidak sesuai, atau akun tidak aktif.';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password } = loginSchema.parse(body);

    const ip = getClientIp(req);
    await enforceRateLimit(`auth:login:${ip}:${email}`, 5, 900);

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error || !data.user) {
      throw new AppError('INVALID_CREDENTIALS', 401, INVALID_LOGIN_MESSAGE);
    }

    const adminDb = getSupabaseAdmin();
    const { data: profile, error: profileErr } = await adminDb
      .from('users')
      .select('id, email, nama, role, active')
      .eq('auth_user_id', data.user.id)
      .maybeSingle<UserRow>();

    if (profileErr || !profile || !profile.active) {
      await supabase.auth.signOut();
      throw new AppError('INVALID_CREDENTIALS', 401, INVALID_LOGIN_MESSAGE);
    }

    await adminDb.from('activity_log').insert({
      actor_user_id: profile.id,
      email_admin: profile.email,
      module: 'AUTH',
      order_id: profile.id,
      action: 'LOGIN_SUCCESS',
      new_value: { role: profile.role },
    });

    return jsonOk({
      user: {
        id: profile.id,
        email: profile.email,
        nama: profile.nama,
        role: profile.role,
      },
      redirectTo: ROLE_DEFAULT_ROUTES[profile.role],
    });
  } catch (error) {
    return jsonError(error);
  }
}
