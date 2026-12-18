'use client';

import { useEffect, useId, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { LogIn, LogOut, Menu, ScanSearch, X } from 'lucide-react';
import { ROLE_LABELS, type AdminRole } from '@/lib/constants';
import { GhostButton, SecondaryButton } from '@/components/ui/button';
import { GlassSurface } from '@/components/ui/glass-surface';
import { getNavItemsForRole, ModuleNavigation } from './module-navigation';

export interface SessionUser {
  id: string;
  email: string;
  nama: string;
  role: AdminRole;
}

interface BrandHeaderProps {
  user: SessionUser | null;
  activePath?: string;
  onOpenLookup?: () => void;
  onLogout?: () => void;
  loggingOut?: boolean;
}

export function BrandHeader({
  user,
  activePath = '/',
  onOpenLookup,
  onLogout,
  loggingOut = false,
}: BrandHeaderProps) {
  const reduce = useReducedMotion();
  const mobileMenuId = useId();
  const [menuState, setMenuState] = useState<{ open: boolean; path: string }>({
    open: false,
    path: activePath,
  });

  const mobileMenuOpen = menuState.open && menuState.path === activePath;

  const setMobileMenuOpen = (open: boolean) => {
    setMenuState({ open, path: activePath });
  };

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuState({ open: false, path: activePath });
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen, activePath]);

  const navItems = getNavItemsForRole(user?.role ?? null);

  return (
    <header className="sticky top-2.5 sm:top-3 z-30 w-full min-w-0">
      <GlassSurface className="rounded-[24px] md:rounded-full px-3.5 py-2.5 sm:px-5">
        <div className="flex items-center justify-between gap-3 md:gap-4">
          <Link
            href="/"
            className="flex min-w-0 items-center gap-2.5 rounded-full pr-2 py-0.5 cursor-pointer"
          >
            <Image
              src="/brand/logo_arthakarsa.png"
              alt="Logo ARTHAKARSA"
              width={36}
              height={36}
              priority
              className="size-8 sm:size-9 shrink-0 object-contain"
            />
            <div className="min-w-0 leading-tight">
              <span className="font-editorial block truncate text-[14px] sm:text-[17px] font-bold tracking-tight text-[var(--brand-deep)]">
                ARTHAKARSA
              </span>
              <span className="block truncate text-[10.5px] sm:text-[11px] font-medium text-[var(--muted)]">
                Order System
              </span>
            </div>
          </Link>

          <div className="hidden md:flex md:flex-1 md:min-w-0 md:justify-center">
            <ModuleNavigation activePath={activePath} role={user?.role ?? null} embedded />
          </div>

          <div className="hidden md:flex shrink-0 items-center gap-2">
            {onOpenLookup ? (
              <SecondaryButton
                size="sm"
                onClick={onOpenLookup}
                icon={<ScanSearch size={16} />}
                className="rounded-full"
              >
                <span>Cek Pengajuan</span>
              </SecondaryButton>
            ) : (
              <Link
                href="/cek-pengajuan"
                className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-[13px] font-medium text-[var(--text)] hover:bg-[var(--brand-soft)] transition cursor-pointer"
              >
                <ScanSearch size={16} aria-hidden />
                <span>Cek Pengajuan</span>
              </Link>
            )}

            {user ? (
              <div className="flex items-center gap-2">
                <span className="hidden xl:inline-flex items-center rounded-full bg-[var(--brand-soft)] px-3 py-1.5 text-[12px] font-medium text-[var(--brand)]">
                  {user.nama} ({ROLE_LABELS[user.role]})
                </span>
                <GhostButton
                  size="sm"
                  onClick={onLogout}
                  loading={loggingOut}
                  icon={<LogOut size={16} />}
                  className="rounded-full border border-[var(--border)] bg-[var(--surface)]"
                >
                  Keluar
                </GhostButton>
              </div>
            ) : (
              <Link
                href="/login"
                className="inline-flex min-h-11 sm:min-h-10 items-center gap-2 rounded-full bg-[var(--brand)] px-3.5 text-[13px] font-medium text-white shadow-[0_2px_8px_rgba(50,16,24,0.14)] transition hover:bg-[var(--brand-deep)] active:scale-[0.98] cursor-pointer"
              >
                <LogIn size={16} aria-hidden />
                <span>Masuk Admin</span>
              </Link>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-expanded={mobileMenuOpen}
            aria-controls={mobileMenuId}
            aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            className="grid size-11 shrink-0 place-items-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] transition hover:bg-[var(--brand-soft)] hover:text-[var(--brand)] cursor-pointer md:hidden"
          >
            {mobileMenuOpen ? <X size={20} aria-hidden /> : <Menu size={20} aria-hidden />}
          </button>
        </div>

        <AnimatePresence initial={false}>
          {mobileMenuOpen && (
            <motion.div
              id={mobileMenuId}
              initial={reduce ? false : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={reduce ? undefined : { opacity: 0, height: 0 }}
              transition={{ duration: reduce ? 0 : 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden md:hidden"
            >
              <nav
                aria-label="Menu navigasi seluler"
                className="mt-3 space-y-1.5 border-t border-[var(--border)] pt-3"
              >
                {navItems.map(({ href, label, icon: Icon, match }) => {
                  const active = match(activePath);
                  return (
                    <Link
                      key={href}
                      href={href}
                      aria-current={active ? 'page' : undefined}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex min-h-11 items-center gap-2.5 rounded-[14px] px-3.5 text-[13px] font-medium transition cursor-pointer ${
                        active
                          ? 'bg-[var(--brand)] text-white shadow-[0_2px_10px_rgba(50,16,24,0.18)]'
                          : 'text-[var(--text)] hover:bg-[var(--brand-soft)]/70'
                      }`}
                    >
                      <Icon size={17} strokeWidth={1.9} aria-hidden />
                      <span>{label}</span>
                    </Link>
                  );
                })}

                <div className="my-2 border-t border-[var(--border)] pt-2.5 space-y-2">
                  {onOpenLookup ? (
                    <SecondaryButton
                      size="md"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        onOpenLookup();
                      }}
                      icon={<ScanSearch size={16} />}
                      className="w-full justify-start rounded-[14px]"
                    >
                      Cek Pengajuan
                    </SecondaryButton>
                  ) : (
                    <Link
                      href="/cek-pengajuan"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex min-h-11 w-full items-center gap-2 rounded-[14px] border border-[var(--border-strong)] bg-[var(--surface)] px-4 text-[13px] font-medium text-[var(--text)] hover:bg-[var(--brand-soft)] transition cursor-pointer"
                    >
                      <ScanSearch size={16} aria-hidden />
                      <span>Cek Pengajuan</span>
                    </Link>
                  )}

                  {user ? (
                    <div className="space-y-2 rounded-[14px] border border-[var(--border)] bg-[var(--surface-muted)]/60 p-3">
                      <div className="text-[12px] font-medium text-[var(--brand)]">
                        {user.nama} ({ROLE_LABELS[user.role]})
                      </div>
                      <GhostButton
                        size="md"
                        onClick={() => {
                          setMobileMenuOpen(false);
                          onLogout?.();
                        }}
                        loading={loggingOut}
                        icon={<LogOut size={16} />}
                        className="w-full justify-start rounded-[12px] border border-[var(--border)] bg-[var(--surface)]"
                      >
                        Keluar
                      </GhostButton>
                    </div>
                  ) : (
                    <Link
                      href="/login"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex min-h-11 w-full items-center gap-2 rounded-[14px] bg-[var(--brand)] px-4 text-[13px] font-medium text-white shadow-[0_2px_8px_rgba(50,16,24,0.14)] transition hover:bg-[var(--brand-deep)] active:scale-[0.98] cursor-pointer"
                    >
                      <LogIn size={16} aria-hidden />
                      <span>Masuk Admin</span>
                    </Link>
                  )}
                </div>
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </GlassSurface>
    </header>
  );
}
