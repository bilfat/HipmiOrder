import type { ReactNode } from 'react';
import { getOptionalAdmin } from '@/server/auth/guards';
import { PublicShell } from '@/components/layout/public-shell';

export const dynamic = 'force-dynamic';

export default async function PublicLayout({ children }: { children: ReactNode }) {
  const admin = await getOptionalAdmin();

  return (
    <PublicShell
      initialUser={
        admin
          ? { id: admin.id, email: admin.email, nama: admin.nama, role: admin.role }
          : null
      }
    >
      {children}
    </PublicShell>
  );
}
