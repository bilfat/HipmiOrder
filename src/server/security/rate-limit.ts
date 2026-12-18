import type { NextRequest } from 'next/server';
import { AppError } from '@/server/http/errors';
import { getSupabaseAdmin } from '@/server/supabase/admin';

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim() || 'unknown';
  }
  return req.headers.get('x-real-ip') ?? 'unknown';
}

export async function enforceRateLimit(
  key: string,
  limit: number,
  windowSeconds: number
): Promise<void> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.rpc('rpc_check_rate_limit', {
    p_key: key,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });

  if (error) {
    console.error('Rate limit RPC error:', error);
    return;
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (row && row.allowed === false) {
    throw new AppError(
      'RATE_LIMITED',
      429,
      'Terlalu banyak permintaan. Silakan tunggu beberapa saat dan coba lagi.'
    );
  }
}
