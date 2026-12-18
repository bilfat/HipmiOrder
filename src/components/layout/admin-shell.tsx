'use client';

import { useEffect, useId, useState, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Building2,
  CalendarClock,
  History,
  LogOut,
  Megaphone,
  Menu,
  Palette,
  PencilRuler,
  ScanSearch,
  ShieldCheck,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { ROLE_LABELS, type AdminRole } from '@/lib/constants';
import { OrderLookupModal } from '@/components/orders/order-lookup';
import { GhostButton, SecondaryButton } from '@/components/ui/button';
import { GlassSurface } from '@/components/ui/glass-surface';
import { ToastProvider } from '@/components/ui/toast';
import type { SessionUser } from './brand-header';

export interface SidebarItem {
  href: string;
  label: string;
  icon: LucideIcon;
  match: (path: string) => boolean;
}

export interface SidebarSection {
  title: string;
  items: SidebarItem[];
}

export function getAdminSidebarSections(role: AdminRole): SidebarSection[] {
  const adminItems: SidebarItem[] = [];
  if (role === 'ADMIN_MEKRAF' || role === 'SUPER_ADMIN') {
    adminItems.push({
      href: '/admin/mekraf',
      label: 'Admin Mekraf',
      icon: PencilRuler,
      match: (path) => path.startsWith('/admin/mekraf'),
    });
  }
  if (role === 'ADMIN_BC' || role === 'SUPER_ADMIN') {
    adminItems.push({
      href: '/admin/broadcast',
      label: 'Admin Broadcast',
      icon: CalendarClock,
      match: (path) => path.startsWith('/admin/broadcast'),
    });
  }

  const sections: SidebarSection[] = [
    {
      title: 'Dashboard Admin',
      items: adminItems,
    },
  ];

  if (role === 'SUPER_ADMIN') {
    sections.push({
      title: 'Super Admin',
      items: [
        {
          href: '/admin/super',
          label: 'Ringkasan',
          icon: ShieldCheck,
          match: (path) => path === '/admin/super',
        },
        {
          href: '/admin/super/users',
          label: 'Kelola Akun Admin',
          icon: Users,
          match: (path) => path.startsWith('/admin/super/users'),
        },
        {
          href: '/admin/super/kompartemen',
          label: 'Kelola Kompartemen',
          icon: Building2,
          match: (path) => path.startsWith('/admin/super/kompartemen'),
        },
        {
          href: '/admin/super/activity',
          label: 'Log Aktivitas',
          icon: History,
          match: (path) => path.startsWith('/admin/super/activity'),
        },
      ],
    });
  }

  sections.push({
    title: 'Portal Publik',
    items: [
      {
        href: '/mekraf',
        label: 'Order Mekraf',
        icon: Palette,
        match: (path) => path === '/' || path.startsWith('/mekraf'),
      },
      {
        href: '/broadcast',
        label: 'Order Broadcast',
        icon: Megaphone,
        match: (path) => path.startsWith('/broadcast'),
      },
    ],
  });

  return sections;
}

interface SidebarNavContentProps {
  user: SessionUser;
  pathname: string;
  onNavigate?: () => void;
  onOpenLookup: () => void;
  onLogout: () => void;
  loggingOut: boolean;
}

function SidebarNavContent({
  user,
  pathname,
  onNavigate,
  onOpenLookup,
  onLogout,
  loggingOut,
}: SidebarNavContentProps) {
  const sections = getAdminSidebarSections(user.role);

  return (
    <div className="flex h-full flex-col justify-between gap-5">
      <div className="space-y-5">
        {sections.map((section) => (
          <div key={section.title} className="space-y-1.5">
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
              {section.title}
            </p>
            <div className="space-y-1">
              {section.items.map(({ href, label, icon: Icon, match }) => {
                const active = match(pathname);
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={active ? 'page' : undefined}
                    onClick={onNavigate}
                    className={`flex min-h-11 items-center gap-2.5 rounded-[14px] px-3 text-[13.5px] font-medium transition cursor-pointer ${
                      active
                        ? 'bg-[var(--brand)] text-white shadow-[0_2px_10px_rgba(50,16,24,0.18)]'
                        : 'text-[var(--text)] hover:bg-[var(--brand-soft)]/70 hover:text-[var(--brand-deep)]'
                    }`}
                  >
                    <Icon size={17} strokeWidth={1.9} aria-hidden className="shrink-0" />
                    <span className="truncate">{label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}

        <div className="px-1">
          <SecondaryButton
            size="sm"
            onClick={() => {
              onNavigate?.();
              onOpenLookup();
            }}
            icon={<ScanSearch size={15} />}
            className="w-full justify-start rounded-[14px]"
          >
            Cek Pengajuan
          </SecondaryButton>
        </div>
      </div>

      <div className="space-y-3 border-t border-[var(--border)] pt-4">
        <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface-muted)]/60 px-3 py-2.5">
          <p className="truncate text-[13px] font-semibold text-[var(--text)]">{user.nama}</p>
          <p className="truncate text-[11.5px] text-[var(--muted)]">{user.email}</p>
          <span className="mt-1.5 inline-flex items-center rounded-full bg-[var(--brand-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--brand)]">
            {ROLE_LABELS[user.role]}
          </span>
        </div>

        <GhostButton
          size="md"
          onClick={onLogout}
          loading={loggingOut}
          icon={<LogOut size={16} />}
          className="w-full justify-start rounded-[14px] border border-[var(--border)] bg-[var(--surface)]"
        >
          Keluar
        </GhostButton>
      </div>
    </div>
  );
}

interface AdminShellProps {
  initialUser: SessionUser;
  children: ReactNode;
}

export function AdminShell({ initialUser, children }: AdminShellProps) {
  const pathname = usePathname() ?? '/admin';
  const router = useRouter();
  const reduce = useReducedMotion();
  const mobileDrawerId = useId();

  const [lookupOpen, setLookupOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [menuState, setMenuState] = useState<{ open: boolean; path: string }>({
    open: false,
    path: pathname,
  });

  const mobileMenuOpen = menuState.open && menuState.path === pathname;
  const setMobileMenuOpen = (open: boolean) => {
    setMenuState({ open, path: pathname });
  };

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuState({ open: false, path: pathname });
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileMenuOpen, pathname]);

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

  const defaultLookupTab = pathname.includes('broadcast') ? 'broadcast' : 'mekraf';

  return (
    <ToastProvider>
      <div className="mx-auto w-full max-w-[1600px] overflow-x-clip px-3 pt-3 pb-10 sm:px-5 sm:pt-4 lg:h-dvh lg:overflow-hidden lg:px-6 lg:py-4">
        <header className="sticky top-2.5 sm:top-3 z-30 mb-4 lg:hidden">
          <GlassSurface className="rounded-[24px] px-3.5 py-2.5 sm:px-5">
            <div className="flex items-center justify-between gap-3">
              <Link href="/" className="flex min-w-0 items-center gap-2.5 py-0.5 cursor-pointer">
                <Image
                  src="/brand/logo_arthakarsa.png"
                  alt="Logo ARTHAKARSA"
                  width={34}
                  height={34}
                  priority
                  className="size-8 shrink-0 object-contain"
                />
                <div className="min-w-0 leading-tight">
                  <span className="font-editorial block truncate text-[14px] sm:text-[15px] font-bold tracking-tight text-[var(--brand-deep)]">
                    ARTHAKARSA
                  </span>
                  <span className="block truncate text-[10.5px] sm:text-[11px] font-medium text-[var(--muted)]">
                    {ROLE_LABELS[initialUser.role]}
                  </span>
                </div>
              </Link>

              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-expanded={mobileMenuOpen}
                aria-controls={mobileDrawerId}
                aria-label={mobileMenuOpen ? 'Tutup menu admin' : 'Buka menu admin'}
                className="grid size-11 shrink-0 place-items-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] transition hover:bg-[var(--brand-soft)] hover:text-[var(--brand)] cursor-pointer"
              >
                {mobileMenuOpen ? <X size={20} aria-hidden /> : <Menu size={20} aria-hidden />}
              </button>
            </div>
          </GlassSurface>
        </header>

        <AnimatePresence>
          {mobileMenuOpen && (
            <div className="fixed inset-0 z-40 flex lg:hidden" role="presentation">
              <motion.div
                aria-hidden
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduce ? 0 : 0.16 }}
                onClick={() => setMobileMenuOpen(false)}
                className="fixed inset-0 bg-[#321018]/28 backdrop-blur-[2px]"
              />
              <motion.aside
                id={mobileDrawerId}
                aria-label="Sidebar admin seluler"
                initial={reduce ? false : { x: '-100%' }}
                animate={{ x: 0 }}
                exit={reduce ? undefined : { x: '-100%' }}
                transition={{ duration: reduce ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="relative z-10 flex h-full w-[min(82vw,18.5rem)] flex-col overflow-y-auto border-r border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-modal)]"
              >
                <div className="mb-5 flex items-center justify-between gap-2">
                  <Link
                    href="/"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex min-w-0 items-center gap-2.5 rounded-[14px] px-1.5 py-1 cursor-pointer"
                  >
                    <Image
                      src="/brand/logo_arthakarsa.png"
                      alt="Logo ARTHAKARSA"
                      width={34}
                      height={34}
                      className="size-8 shrink-0 object-contain"
                    />
                    <div className="min-w-0 leading-tight">
                      <span className="font-editorial block truncate text-[15px] font-bold tracking-tight text-[var(--brand-deep)]">
                        ARTHAKARSA
                      </span>
                      <span className="block truncate text-[10.5px] font-medium text-[var(--muted)]">
                        Admin Console
                      </span>
                    </div>
                  </Link>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Tutup sidebar admin"
                    className="grid size-10 shrink-0 place-items-center rounded-full text-[var(--muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)] cursor-pointer"
                  >
                    <X size={18} aria-hidden />
                  </button>
                </div>

                <nav aria-label="Menu sidebar admin seluler" className="flex-1">
                  <SidebarNavContent
                    user={initialUser}
                    pathname={pathname}
                    onNavigate={() => setMobileMenuOpen(false)}
                    onOpenLookup={() => setLookupOpen(true)}
                    onLogout={handleLogout}
                    loggingOut={loggingOut}
                  />
                </nav>
              </motion.aside>
            </div>
          )}
        </AnimatePresence>

        <div className="flex flex-col gap-5 lg:h-full lg:flex-row lg:items-stretch lg:gap-6">
          <aside
            aria-label="Sidebar navigasi admin"
            className="hidden lg:flex lg:h-full lg:w-64 xl:w-72 shrink-0 flex-col rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)] lg:overflow-y-auto"
          >
            <Link
              href="/"
              className="mb-5 flex items-center gap-2.5 rounded-[14px] px-2 py-1.5 hover:bg-[var(--surface-muted)]/60 transition cursor-pointer"
            >
              <Image
                src="/brand/logo_arthakarsa.png"
                alt="Logo ARTHAKARSA"
                width={36}
                height={36}
                priority
                className="size-9 shrink-0 object-contain"
              />
              <div className="min-w-0 leading-tight">
                <span className="font-editorial block truncate text-[16px] font-bold tracking-tight text-[var(--brand-deep)]">
                  ARTHAKARSA
                </span>
                <span className="block truncate text-[11px] font-medium text-[var(--muted)]">
                  Admin Console
                </span>
              </div>
            </Link>

            <nav aria-label="Menu admin" className="flex-1">
              <SidebarNavContent
                user={initialUser}
                pathname={pathname}
                onOpenLookup={() => setLookupOpen(true)}
                onLogout={handleLogout}
                loggingOut={loggingOut}
              />
            </nav>
          </aside>

          <main className="min-w-0 flex-1 lg:h-full lg:overflow-y-auto lg:pr-1.5 lg:pb-6">
            {children}
          </main>
        </div>
      </div>

      <OrderLookupModal
        open={lookupOpen}
        onClose={() => setLookupOpen(false)}
        defaultTab={defaultLookupTab}
      />
    </ToastProvider>
  );
}
