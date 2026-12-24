import { jsonError, jsonOk } from '@/server/http/errors';
import { createSupabaseServerClient } from '@/server/supabase/server';

export async function POST() {
  try {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();

    return jsonOk({ loggedOut: true });
  } catch (error) {
    return jsonError(error);
  }
}
