import type { NextRequest } from 'next/server';
import { jsonError, jsonOk } from '@/server/http/errors';
import { enforceRateLimit, getClientIp } from '@/server/security/rate-limit';
import { lookupMekrafByNim } from '@/server/services/public-mekraf-service';
import { nimLookupSchema } from '@/server/validation/common';

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    await enforceRateLimit(`public:mekraf:lookup:${ip}`, 60, 60);

    const body = await req.json();
    const { nim } = nimLookupSchema.parse(body);
    const items = await lookupMekrafByNim(nim);
    return jsonOk(items);
  } catch (error) {
    return jsonError(error);
  }
}
