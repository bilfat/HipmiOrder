import type { NextRequest } from 'next/server';
import { requireAdmin } from '@/server/auth/guards';
import { jsonError, jsonOk } from '@/server/http/errors';
import { createKompartemen, listKompartemen } from '@/server/services/super-admin-service';
import { kompartemenSchema } from '@/server/validation/admin';

export async function GET() {
  try {
    await requireAdmin(['SUPER_ADMIN']);
    const items = await listKompartemen();
    return jsonOk(items);
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const actor = await requireAdmin(['SUPER_ADMIN']);
    const body = await req.json();
    const input = kompartemenSchema.parse(body);
    const created = await createKompartemen(actor, input);
    return jsonOk(created, 201, 'Kompartemen berhasil ditambahkan.');
  } catch (error) {
    return jsonError(error);
  }
}
