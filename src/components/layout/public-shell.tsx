'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { AppShell } from './app-shell';
import type { SessionUser } from './brand-header';
import { OrderLookupModal } from '@/components/orders/order-lookup';

export function PublicShell({
  initialUser,
  children,
}: {
  initialUser: SessionUser | null;
  children: ReactNode;
}) {
  const pathname = usePathname() ?? '/';
  const defaultTab = pathname.startsWith('/broadcast') ? 'broadcast' : 'mekraf';

  return (
    <AppShell
      initialUser={initialUser}
      renderLookupModal={({ open, onClose }) => (
        <OrderLookupModal open={open} onClose={onClose} defaultTab={defaultTab} />
      )}
    >
      {children}
    </AppShell>
  );
}
