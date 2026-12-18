import type { NextRequest } from 'next/server';
import { requireAdmin } from '@/server/auth/guards';
import { jsonError, jsonOk } from '@/server/http/errors';
import { listAdminMekraf } from '@/server/services/admin-mekraf-service';

export async function GET(req: NextRequest) {
  try {
    await requireAdmin(['ADMIN_MEKRAF', 'SUPER_ADMIN']);
    const { searchParams } = new URL(req.url);
    const data = await listAdminMekraf({
      q: searchParams.get('q') ?? undefined,
      status: searchParams.get('status') ?? undefined,
      kompartemenId: searchParams.get('kompartemenId') ?? undefined,
      page: Number(searchParams.get('page') ?? '1'),
    });
    return jsonOk(data);
  } catch (error) {
    return jsonError(error);
  }
}
