'use client';

import { useState, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ToastProvider } from '@/components/ui/toast';
import { BrandHeader, type SessionUser } from './brand-header';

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
      <div className="mx-auto flex min-h-dvh w-full max-w-[1600px] flex-col overflow-x-clip px-3 pt-3 pb-10 sm:px-5 sm:pt-4 lg:px-6">
        <BrandHeader
          user={initialUser}
          activePath={pathname}
          onOpenLookup={renderLookupModal ? () => setLookupOpen(true) : undefined}
          onLogout={handleLogout}
          loggingOut={loggingOut}
        />
        <main className="mt-5 flex w-full min-w-0 flex-1 flex-col">{children}</main>
      </div>
      {renderLookupModal ? renderLookupModal({ open: lookupOpen, onClose: () => setLookupOpen(false) }) : null}
    </ToastProvider>
  );
}
