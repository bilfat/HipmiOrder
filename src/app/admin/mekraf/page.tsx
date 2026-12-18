import { redirect } from 'next/navigation';
import { ROLE_DEFAULT_ROUTES } from '@/lib/constants';
import { getOptionalAdmin } from '@/server/auth/guards';
import { AdminMekrafClient } from '@/components/admin/admin-mekraf-client';

export const dynamic = 'force-dynamic';

export default async function AdminMekrafPage() {
  const admin = await getOptionalAdmin();
  if (!admin) redirect('/login');
  if (admin.role !== 'ADMIN_MEKRAF' && admin.role !== 'SUPER_ADMIN') {
    redirect(ROLE_DEFAULT_ROUTES[admin.role]);
  }

  return <AdminMekrafClient />;
}
