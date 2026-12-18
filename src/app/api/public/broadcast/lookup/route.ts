import type { NextRequest } from 'next/server';
import { jsonError, jsonOk } from '@/server/http/errors';
import { enforceRateLimit, getClientIp } from '@/server/security/rate-limit';
import { lookupBroadcastByNim } from '@/server/services/public-broadcast-service';
import { nimLookupSchema } from '@/server/validation/common';

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    await enforceRateLimit(`public:broadcast:lookup:${ip}`, 60, 60);

    const body = await req.json();
    const { nim } = nimLookupSchema.parse(body);
    const items = await lookupBroadcastByNim(nim);
    return jsonOk(items);
  } catch (error) {
    return jsonError(error);
  }
}
