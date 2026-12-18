import type { NextRequest } from 'next/server';
import { requireAdmin } from '@/server/auth/guards';
import { jsonError, jsonOk } from '@/server/http/errors';
import {
  getAdminMekrafDetail,
  updateAdminMekraf,
} from '@/server/services/admin-mekraf-service';
import { updateMekrafAdminSchema } from '@/server/validation/admin';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin(['ADMIN_MEKRAF', 'SUPER_ADMIN']);
    const { id } = await context.params;
    const detail = await getAdminMekrafDetail(id);
    return jsonOk(detail);
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin(['ADMIN_MEKRAF', 'SUPER_ADMIN']);
    const { id } = await context.params;
    const body = await req.json();
    const input = updateMekrafAdminSchema.parse(body);
    const updated = await updateAdminMekraf(admin, id, input);
    return jsonOk(updated, 200, 'Order desain berhasil diperbarui.');
  } catch (error) {
    return jsonError(error);
  }
}
