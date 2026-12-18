import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { getOptionalAdmin } from '@/server/auth/guards';
import { AdminShell } from '@/components/layout/admin-shell';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const admin = await getOptionalAdmin();
  if (!admin) {
    redirect('/login');
  }

  return (
    <AdminShell
      initialUser={{
        id: admin.id,
        email: admin.email,
        nama: admin.nama,
        role: admin.role,
      }}
    >
      {children}
    </AdminShell>
  );
}
