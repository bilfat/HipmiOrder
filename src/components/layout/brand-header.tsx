'use client';

import Image from 'next/image';
import Link from 'next/link';
import { LogIn, LogOut, ScanSearch } from 'lucide-react';
import { ROLE_LABELS, type AdminRole } from '@/lib/constants';
import { GhostButton, PrimaryButton, SecondaryButton } from '@/components/ui/button';
import { GlassSurface } from '@/components/ui/glass-surface';
import { ModuleNavigation } from './module-navigation';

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
  return (
    <header className="sticky top-2.5 sm:top-3 z-30 w-full min-w-0">
      <GlassSurface className="rounded-[24px] lg:rounded-full px-3.5 py-2.5 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2.5 lg:flex-nowrap lg:gap-4">
          <Link
            href="/"
            className="order-1 flex min-w-0 items-center gap-2.5 rounded-full pr-2 py-0.5 cursor-pointer"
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
              <span className="font-editorial block truncate text-[15px] sm:text-[17px] font-bold tracking-tight text-[var(--brand-deep)]">
                ARTHAKARSA
              </span>
              <span className="block truncate text-[11px] font-medium text-[var(--muted)]">
                Order System
              </span>
            </div>
          </Link>

          <div className="order-2 ml-auto flex shrink-0 items-center gap-2 lg:order-3 lg:ml-0">
            {onOpenLookup ? (
              <SecondaryButton
                size="sm"
                onClick={onOpenLookup}
                icon={<ScanSearch size={16} />}
                className="rounded-full"
              >
                <span className="hidden sm:inline">Cek Pengajuan</span>
                <span className="sm:hidden">Cek</span>
              </SecondaryButton>
            ) : (
              <Link
                href="/cek-pengajuan"
                className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-[13px] font-medium text-[var(--text)] hover:bg-[var(--brand-soft)] transition cursor-pointer"
              >
                <ScanSearch size={16} aria-hidden />
                <span className="hidden sm:inline">Cek Pengajuan</span>
                <span className="sm:hidden">Cek</span>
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
              <Link href="/login">
                <PrimaryButton size="sm" icon={<LogIn size={16} />} className="rounded-full">
                  <span className="hidden sm:inline">Masuk Admin</span>
                  <span className="sm:hidden">Masuk</span>
                </PrimaryButton>
              </Link>
            )}
          </div>

          <div className="order-3 flex w-full min-w-0 justify-start lg:order-2 lg:w-auto lg:flex-1 lg:justify-center">
            <ModuleNavigation activePath={activePath} role={user?.role ?? null} embedded />
          </div>
        </div>
      </GlassSurface>
    </header>
  );
}
