import type { NextRequest } from 'next/server';
import { requireAdmin } from '@/server/auth/guards';
import { jsonError, jsonOk } from '@/server/http/errors';
import {
  decideAdminBroadcast,
  getAdminBroadcastDetail,
} from '@/server/services/admin-broadcast-service';
import { decideBroadcastAdminSchema } from '@/server/validation/admin';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin(['ADMIN_BC', 'SUPER_ADMIN']);
    const { id } = await context.params;
    const detail = await getAdminBroadcastDetail(id);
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
    const admin = await requireAdmin(['ADMIN_BC', 'SUPER_ADMIN']);
    const { id } = await context.params;
    const body = await req.json();
    const input = decideBroadcastAdminSchema.parse(body);
    const updated = await decideAdminBroadcast(admin, id, input);
    return jsonOk(updated, 200, 'Keputusan broadcast berhasil disimpan.');
  } catch (error) {
    return jsonError(error);
  }
}
