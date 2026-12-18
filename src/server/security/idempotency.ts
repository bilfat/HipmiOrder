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

  const { data: existing } = await supabase
    .from('idempotency_keys')
    .select('response_status, response_body')
    .eq('key', scopedKey)
    .maybeSingle();

  if (existing) {
    return NextResponse.json(existing.response_body, {
      status: existing.response_status,
    });
  }

  const result = await execute();

  if (result.status >= 200 && result.status < 300) {
    await supabase.from('idempotency_keys').upsert(
      {
        key: scopedKey,
        endpoint,
        response_status: result.status,
        response_body: result.body,
      },
      { onConflict: 'key', ignoreDuplicates: true }
    );
  }

  return NextResponse.json(result.body, { status: result.status });
}
