import type { NextRequest } from 'next/server';
import { requireAdmin } from '@/server/auth/guards';
import { jsonError, jsonOk } from '@/server/http/errors';
import { listAdminBroadcast } from '@/server/services/admin-broadcast-service';

export async function GET(req: NextRequest) {
  try {
    await requireAdmin(['ADMIN_BC', 'SUPER_ADMIN']);
    const { searchParams } = new URL(req.url);
    const tabParam = searchParams.get('tab');
    const tab =
      tabParam === 'review' || tabParam === 'antrean' || tabParam === 'riwayat'
        ? tabParam
        : 'all';

    const data = await listAdminBroadcast({
      tab,
      q: searchParams.get('q') ?? undefined,
      status: searchParams.get('status') ?? undefined,
      urgent: searchParams.get('urgent') ?? undefined,
      jenisBc: searchParams.get('jenisBc') ?? undefined,
      page: Number(searchParams.get('page') ?? '1'),
    });
    return jsonOk(data);
  } catch (error) {
    return jsonError(error);
  }
}
