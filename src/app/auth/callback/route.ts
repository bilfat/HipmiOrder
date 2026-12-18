import { NextResponse, type NextRequest } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { getSupabaseAdmin } from '@/server/supabase/admin';
import { createSupabaseServerClient } from '@/server/supabase/server';
import type { UserRow } from '@/types/database';

export async function GET(req: NextRequest) {
  const requestUrl = new URL(req.url);
  const code = requestUrl.searchParams.get('code');
  const tokenHash = requestUrl.searchParams.get('token_hash');
  const type = requestUrl.searchParams.get('type') as EmailOtpType | null;
  const rawNext = requestUrl.searchParams.get('next') ?? '/reset-password';
  const safeNext = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/reset-password';

  const supabase = await createSupabaseServerClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      return NextResponse.redirect(new URL('/login?error=link_invalid', requestUrl.origin));
    }
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type,
    });
    if (error) {
      return NextResponse.redirect(new URL('/login?error=link_invalid', requestUrl.origin));
    }
  } else {
    return NextResponse.redirect(new URL('/login?error=link_invalid', requestUrl.origin));
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(new URL('/login?error=link_invalid', requestUrl.origin));
  }

  const adminDb = getSupabaseAdmin();
  const { data: profile } = await adminDb
    .from('users')
    .select('active')
    .eq('auth_user_id', user.id)
    .maybeSingle<Pick<UserRow, 'active'>>();

  if (!profile || !profile.active) {
    await supabase.auth.signOut();
    return NextResponse.redirect(new URL('/login?error=inactive', requestUrl.origin));
  }

  return NextResponse.redirect(new URL(safeNext, requestUrl.origin));
}
