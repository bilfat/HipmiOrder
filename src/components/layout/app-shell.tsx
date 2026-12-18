'use client';

import { useState, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ToastProvider } from '@/components/ui/toast';
import { BrandHeader, type SessionUser } from './brand-header';
import { ModuleNavigation } from './module-navigation';

interface AppShellProps {
  initialUser: SessionUser | null;
  children: ReactNode;
  renderLookupModal?: (props: { open: boolean; onClose: () => void }) => ReactNode;
}

export function AppShell({ initialUser, children, renderLookupModal }: AppShellProps) {
  const pathname = usePathname() ?? '/';
  const router = useRouter();
  const [lookupOpen, setLookupOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/mekraf');
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <ToastProvider>
      <div className="mx-auto w-full max-w-[1280px] px-3 pt-3 pb-10 sm:px-6 sm:pt-4 lg:px-8">
        <div className="sticky top-3 z-30 flex flex-col gap-2.5 sm:top-4">
          <BrandHeader
            user={initialUser}
            onOpenLookup={renderLookupModal ? () => setLookupOpen(true) : undefined}
            onLogout={handleLogout}
            loggingOut={loggingOut}
          />
          <ModuleNavigation activePath={pathname} role={initialUser?.role ?? null} />
        </div>
        <main className="mt-6 min-w-0">{children}</main>
      </div>
      {renderLookupModal ? renderLookupModal({ open: lookupOpen, onClose: () => setLookupOpen(false) }) : null}
    </ToastProvider>
  );
}
