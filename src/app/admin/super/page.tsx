import { redirect } from 'next/navigation';
import { ROLE_DEFAULT_ROUTES } from '@/lib/constants';
import { getOptionalAdmin } from '@/server/auth/guards';
import { SuperOverviewClient } from '@/components/admin/super-overview-client';

export const dynamic = 'force-dynamic';

export default async function SuperAdminPage() {
  const admin = await getOptionalAdmin();
  if (!admin) redirect('/login');
  if (admin.role !== 'SUPER_ADMIN') redirect(ROLE_DEFAULT_ROUTES[admin.role]);

  return <SuperOverviewClient />;
}
