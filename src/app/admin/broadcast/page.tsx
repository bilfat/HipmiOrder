import { redirect } from 'next/navigation';
import { ROLE_DEFAULT_ROUTES } from '@/lib/constants';
import { getOptionalAdmin } from '@/server/auth/guards';
import { AdminBroadcastClient } from '@/components/admin/admin-broadcast-client';

export const dynamic = 'force-dynamic';

export default async function AdminBroadcastPage() {
  const admin = await getOptionalAdmin();
  if (!admin) redirect('/login');
  if (admin.role !== 'ADMIN_BC' && admin.role !== 'SUPER_ADMIN') {
    redirect(ROLE_DEFAULT_ROUTES[admin.role]);
  }

  return <AdminBroadcastClient />;
}
