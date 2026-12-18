import { requireAdmin } from '@/server/auth/guards';
import { jsonError, jsonOk } from '@/server/http/errors';
import { getSuperAdminOverview } from '@/server/services/super-admin-service';

export async function GET() {
  try {
    await requireAdmin(['SUPER_ADMIN']);
    const overview = await getSuperAdminOverview();
    return jsonOk(overview);
  } catch (error) {
    return jsonError(error);
  }
}
