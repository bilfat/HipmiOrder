import { getOptionalAdmin } from '@/server/auth/guards';
import { jsonError, jsonOk } from '@/server/http/errors';

export async function GET() {
  try {
    const admin = await getOptionalAdmin();
    if (!admin) {
      return jsonOk({ authenticated: false, user: null });
    }
    return jsonOk({
      authenticated: true,
      user: {
        id: admin.id,
        email: admin.email,
        nama: admin.nama,
        role: admin.role,
      },
    });
  } catch (error) {
    return jsonError(error);
  }
}
