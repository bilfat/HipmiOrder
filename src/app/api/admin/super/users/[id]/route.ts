import type { NextRequest } from 'next/server';
import { requireAdmin } from '@/server/auth/guards';
import { AppError, jsonError, jsonOk } from '@/server/http/errors';
import { updateAdminUser } from '@/server/services/super-admin-service';
import { updateAdminUserSchema } from '@/server/validation/admin';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await requireAdmin(['SUPER_ADMIN']);
    const { id } = await context.params;
    const body = await req.json();

    if (body && typeof body === 'object' && 'email' in body) {
      throw new AppError(
        'EMAIL_IMMUTABLE',
        400,
        'Email akun admin tidak dapat diubah setelah dibuat. Nonaktifkan akun lama dan buat akun baru.'
      );
    }

    const input = updateAdminUserSchema.parse(body);
    const updated = await updateAdminUser(actor, id, input);
    return jsonOk(updated, 200, 'Akun admin berhasil diperbarui.');
  } catch (error) {
    return jsonError(error);
  }
}
