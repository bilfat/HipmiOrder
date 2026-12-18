'use client';

import Image from 'next/image';
import Link from 'next/link';
import { LogIn, LogOut, ScanSearch } from 'lucide-react';
import { ROLE_LABELS, type AdminRole } from '@/lib/constants';
import { GhostButton, PrimaryButton, SecondaryButton } from '@/components/ui/button';
import { GlassSurface } from '@/components/ui/glass-surface';

export interface SessionUser {
  id: string;
  email: string;
  nama: string;
  role: AdminRole;
}

interface BrandHeaderProps {
  user: SessionUser | null;
  onOpenLookup?: () => void;
  onLogout?: () => void;
  loggingOut?: boolean;
}

export function BrandHeader({
  user,
  onOpenLookup,
  onLogout,
  loggingOut = false,
}: BrandHeaderProps) {
  return (
    <header className="w-full">
      <GlassSurface className="px-3.5 py-2 sm:px-5 sm:py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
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
              <span className="font-editorial block truncate text-[15px] sm:text-[17px] font-bold tracking-tight text-[var(--brand-deep)]">
                ARTHAKARSA
              </span>
              <span className="block truncate text-[11px] font-medium text-[var(--muted)]">
                Order System
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            {onOpenLookup ? (
              <SecondaryButton
                size="sm"
                onClick={onOpenLookup}
                icon={<ScanSearch size={16} />}
                className="rounded-full"
              >
                <span className="hidden xs:inline sm:inline">Cek Pengajuan</span>
                <span className="sm:hidden">Cek</span>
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
                <span className="hidden md:inline-flex items-center rounded-full bg-[var(--brand-soft)] px-3 py-1.5 text-[12px] font-medium text-[var(--brand)]">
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
                  Masuk Admin
                </PrimaryButton>
              </Link>
            )}
          </div>
        </div>
      </GlassSurface>
    </header>
  );
}
