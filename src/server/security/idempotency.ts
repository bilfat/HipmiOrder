import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/server/supabase/admin';

export async function withIdempotency(
  idempotencyKey: string | null,
  endpoint: string,
  execute: () => Promise<{ status: number; body: unknown }>
): Promise<NextResponse> {
  const cleanKey = idempotencyKey?.trim();
  if (!cleanKey || cleanKey.length > 128) {
    const result = await execute();
    return NextResponse.json(result.body, { status: result.status });
  }

  const scopedKey = `${endpoint}:${cleanKey}`;
  const supabase = getSupabaseAdmin();

  const { error: claimErr } = await supabase.from('idempotency_keys').insert({
    key: scopedKey,
    endpoint,
    response_status: 0,
    response_body: { pending: true },
  });

  if (claimErr) {
    if (claimErr.code === '23505') {
      const { data: existing } = await supabase
        .from('idempotency_keys')
        .select('response_status, response_body')
        .eq('key', scopedKey)
        .maybeSingle();

      if (existing && existing.response_status >= 200 && existing.response_status < 600) {
        return NextResponse.json(existing.response_body, {
          status: existing.response_status,
        });
      }

      return NextResponse.json(
        {
          success: false,
          code: 'DUPLICATE_IN_FLIGHT',
          message: 'Permintaan sedang diproses. Mohon tunggu sebentar.',
        },
        { status: 409 }
      );
    }
    throw claimErr;
  }

  try {
    const result = await execute();
    if (result.status >= 200 && result.status < 300) {
      await supabase
        .from('idempotency_keys')
        .update({
          response_status: result.status,
          response_body: result.body,
        })
        .eq('key', scopedKey);
    } else {
      await supabase.from('idempotency_keys').delete().eq('key', scopedKey);
    }
    return NextResponse.json(result.body, { status: result.status });
  } catch (err) {
    await supabase.from('idempotency_keys').delete().eq('key', scopedKey);
    throw err;
  }
}
