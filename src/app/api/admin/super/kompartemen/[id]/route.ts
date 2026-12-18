import type { NextRequest } from 'next/server';
import { requireAdmin } from '@/server/auth/guards';
import { jsonError, jsonOk } from '@/server/http/errors';
import { updateKompartemen } from '@/server/services/super-admin-service';
import { updateKompartemenSchema } from '@/server/validation/admin';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await requireAdmin(['SUPER_ADMIN']);
    const { id } = await context.params;
    const body = await req.json();
    const input = updateKompartemenSchema.parse(body);
    const updated = await updateKompartemen(actor, id, input);
    return jsonOk(updated, 200, 'Kompartemen berhasil diperbarui.');
  } catch (error) {
    return jsonError(error);
  }
}
