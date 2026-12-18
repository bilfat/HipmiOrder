import { getOptionalAdmin } from '@/server/auth/guards';
import { jsonError, jsonOk } from '@/server/http/errors';
import { getSupabaseAdmin } from '@/server/supabase/admin';
import { createSupabaseServerClient } from '@/server/supabase/server';

export async function POST() {
  try {
    const admin = await getOptionalAdmin();
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();

    if (admin) {
      const adminDb = getSupabaseAdmin();
      await adminDb.from('activity_log').insert({
        actor_user_id: admin.id,
        email_admin: admin.email,
        module: 'AUTH',
        order_id: admin.id,
        action: 'LOGOUT',
      });
    }

    return jsonOk({ loggedOut: true });
  } catch (error) {
    return jsonError(error);
  }
}
