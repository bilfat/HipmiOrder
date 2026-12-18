import type { NextRequest } from 'next/server';
import { jsonError, jsonOk } from '@/server/http/errors';
import { withIdempotency } from '@/server/security/idempotency';
import { enforceRateLimit, getClientIp } from '@/server/security/rate-limit';
import {
  createPublicBroadcast,
  listPublicBroadcast,
} from '@/server/services/public-broadcast-service';
import { createBroadcastSchema } from '@/server/validation/broadcast';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get('q') ?? undefined;
    const status = searchParams.get('status') ?? undefined;
    const page = Number(searchParams.get('page') ?? '1');

    const result = await listPublicBroadcast({ q, status, page });
    return jsonOk(result);
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    await enforceRateLimit(`public:broadcast:submit:${ip}`, 12, 60);

    const idempotencyKey = req.headers.get('Idempotency-Key');
    return await withIdempotency(idempotencyKey, 'POST:/api/public/broadcast', async () => {
      const body = await req.json();
      const input = createBroadcastSchema.parse(body);
      const created = await createPublicBroadcast(input);
      return {
        status: 201,
        body: {
          success: true,
          data: created,
          message: 'Pengajuan broadcast berhasil dikirim.',
        },
      };
    });
  } catch (error) {
    return jsonError(error);
  }
}
