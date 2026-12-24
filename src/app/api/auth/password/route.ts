import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { ROLE_DEFAULT_ROUTES } from '@/lib/constants';
import { requireAdmin } from '@/server/auth/guards';
import { AppError, jsonError, jsonOk } from '@/server/http/errors';
import { createSupabaseServerClient } from '@/server/supabase/server';

const passwordSchema = z.object({
  password: z
    .string()
    .min(12, 'Password minimal 12 karakter.')
    .max(128, 'Password maksimal 128 karakter.'),
});

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = await req.json();
    const { password } = passwordSchema.parse(body);

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      throw new AppError(
        'PASSWORD_UPDATE_FAILED',
        400,
        error.message || 'Gagal memperbarui password.'
      );
    }

    return jsonOk(
      { redirectTo: ROLE_DEFAULT_ROUTES[admin.role] },
      200,
      'Password berhasil diperbarui.'
    );
  } catch (error) {
    return jsonError(error);
  }
}
