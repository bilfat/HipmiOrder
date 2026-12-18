import type { NextRequest } from 'next/server';
import { requireAdmin } from '@/server/auth/guards';
import { jsonError, jsonOk } from '@/server/http/errors';
import { listActivityLog } from '@/server/services/super-admin-service';

export async function GET(req: NextRequest) {
  try {
    await requireAdmin(['SUPER_ADMIN']);
    const { searchParams } = new URL(req.url);
    const data = await listActivityLog({
      module: searchParams.get('module') ?? undefined,
      q: searchParams.get('q') ?? undefined,
      page: Number(searchParams.get('page') ?? '1'),
      limit: Number(searchParams.get('limit') ?? '150'),
    });
    return jsonOk(data);
  } catch (error) {
    return jsonError(error);
  }
}
