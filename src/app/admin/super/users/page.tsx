import { redirect } from 'next/navigation';
import { ROLE_DEFAULT_ROUTES } from '@/lib/constants';
import { getOptionalAdmin } from '@/server/auth/guards';
import { SuperUsersClient } from '@/components/admin/super-users-client';

export const dynamic = 'force-dynamic';

export default async function SuperAdminUsersPage() {
  const admin = await getOptionalAdmin();
  if (!admin) redirect('/login');
  if (admin.role !== 'SUPER_ADMIN') redirect(ROLE_DEFAULT_ROUTES[admin.role]);

  return <SuperUsersClient currentUserId={admin.id} />;
}
