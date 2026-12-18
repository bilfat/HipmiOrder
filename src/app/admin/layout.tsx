import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { getOptionalAdmin } from '@/server/auth/guards';
import { PublicShell } from '@/components/layout/public-shell';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const admin = await getOptionalAdmin();
  if (!admin) {
    redirect('/login');
  }

  return (
    <PublicShell
      initialUser={{
        id: admin.id,
        email: admin.email,
        nama: admin.nama,
        role: admin.role,
      }}
    >
      {children}
    </PublicShell>
  );
}
