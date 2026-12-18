import { redirect } from 'next/navigation';
import { ROLE_DEFAULT_ROUTES } from '@/lib/constants';
import { getOptionalAdmin } from '@/server/auth/guards';
import { SuperKompartemenClient } from '@/components/admin/super-kompartemen-client';

export const dynamic = 'force-dynamic';

export default async function SuperAdminKompartemenPage() {
  const admin = await getOptionalAdmin();
  if (!admin) redirect('/login');
  if (admin.role !== 'SUPER_ADMIN') redirect(ROLE_DEFAULT_ROUTES[admin.role]);

  return <SuperKompartemenClient />;
}
