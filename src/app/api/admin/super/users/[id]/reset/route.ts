import type { NextRequest } from 'next/server';
import { requireAdmin } from '@/server/auth/guards';
import { jsonError, jsonOk } from '@/server/http/errors';
import { generateAdminPasswordResetLink } from '@/server/services/super-admin-service';

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await requireAdmin(['SUPER_ADMIN']);
    const { id } = await context.params;
    const result = await generateAdminPasswordResetLink(actor, id);
    return jsonOk(result, 200, 'Tautan setel ulang password berhasil dibuat.');
  } catch (error) {
    return jsonError(error);
  }
}
