import type { NextRequest } from 'next/server';
import { requireAdmin } from '@/server/auth/guards';
import { jsonError, jsonOk } from '@/server/http/errors';
import { createAdminUser, listAdminUsers } from '@/server/services/super-admin-service';
import { createAdminUserSchema } from '@/server/validation/admin';

export async function GET(req: NextRequest) {
  try {
    await requireAdmin(['SUPER_ADMIN']);
    const { searchParams } = new URL(req.url);
    const users = await listAdminUsers({
      q: searchParams.get('q') ?? undefined,
      role: searchParams.get('role') ?? undefined,
      active: searchParams.get('active') ?? undefined,
    });
    return jsonOk(users);
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const actor = await requireAdmin(['SUPER_ADMIN']);
    const body = await req.json();
    const input = createAdminUserSchema.parse(body);
    const result = await createAdminUser(actor, input);
    return jsonOk(result, 201, 'Akun admin berhasil dibuat.');
  } catch (error) {
    return jsonError(error);
  }
}
