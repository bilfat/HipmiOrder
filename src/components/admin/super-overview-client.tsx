'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useAutoRefresh } from '@/lib/use-auto-refresh';
import {
  Building2,
  CalendarClock,
  ClipboardCheck,
  Clock3,
  History,
  Layers,
  Megaphone,
  PencilRuler,
  Users,
} from 'lucide-react';
import { ErrorState } from '@/components/ui/error-state';
import { StatCardsSkeleton } from '@/components/ui/skeleton';
import { StatCard } from '@/components/ui/stat-card';

interface OverviewStats {
  totalMekraf: number;
  totalBc: number;
  pendingDesign: number;
  reviewBc: number;
}

const SHORTCUTS = [
  {
    href: '/admin/mekraf',
    title: 'Admin Mekraf',
    desc: 'Kelola brief desain, status pengerjaan, dan link hasil.',
    icon: PencilRuler,
  },
  {
    href: '/admin/broadcast',
    title: 'Admin Broadcast',
    desc: 'Review pesan, atur jadwal slot WIB, dan tandai publikasi.',
    icon: CalendarClock,
  },
  {
    href: '/admin/super/users',
    title: 'Kelola Akun Admin',
    desc: 'Tambah akun, ubah role, aktif/nonaktif, dan buat link reset password.',
    icon: Users,
  },
  {
    href: '/admin/super/kompartemen',
    title: 'Kelola Kompartemen',
    desc: 'Atur master daftar kompartemen aktif pada form Order Mekraf.',
    icon: Building2,
  },
  {
    href: '/admin/super/activity',
    title: 'Log Aktivitas',
    desc: 'Audit riwayat perubahan status, jadwal, akun, dan kompartemen.',
    icon: History,
  },
] as const;

export function SuperOverviewClient() {
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const retryLoad = useCallback(() => {
    setInitialLoading(true);
    setReloadTick((t) => t + 1);
  }, []);

  const triggerSilentReload = useCallback(() => {
    setReloadTick((t) => t + 1);
  }, []);

  useAutoRefresh(triggerSilentReload, { intervalMs: 10_000 });

  useEffect(() => {
    let active = true;
    fetch('/api/admin/super/overview')
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!active) return;
        if (!ok || !json.success) {
          throw new Error(json.message ?? 'Gagal memuat ringkasan Super Admin.');
        }
        setStats(json.data);
        setErrorMsg(null);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(err instanceof Error ? err.message : 'Gagal memuat ringkasan Super Admin.');
      })
      .finally(() => {
        if (!active) return;
        setInitialLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadTick]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-baseline gap-3">
        <h1 className="font-editorial text-[20px] sm:text-[26px] font-semibold leading-tight text-[var(--text)]">
          Super Admin
        </h1>
        <span className="text-[11px] sm:text-[12px] text-[var(--muted)]">
          Sinkron otomatis tiap 10 detik
        </span>
      </div>

      {initialLoading ? (
        <StatCardsSkeleton />
      ) : errorMsg || !stats ? (
        <ErrorState message={errorMsg ?? undefined} onRetry={retryLoad} />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <StatCard
            label="Total Order Mekraf"
            value={stats.totalMekraf}
            icon={<Layers size={19} />}
            tone="maroon"
          />
          <StatCard
            label="Total Order Broadcast"
            value={stats.totalBc}
            icon={<Megaphone size={19} />}
            tone="maroon"
          />
          <StatCard
            label="Desain Belum Selesai"
            value={stats.pendingDesign}
            icon={<Clock3 size={19} />}
            tone="amber"
          />
          <StatCard
            label="BC Menunggu Review"
            value={stats.reviewBc}
            icon={<ClipboardCheck size={19} />}
            tone="blue"
          />
        </div>
      )}

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {SHORTCUTS.map(({ href, title, desc, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="group rounded-[21px] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)] transition hover:-translate-y-0.5 hover:border-[var(--brand)]/40 cursor-pointer"
          >
            <div className="grid size-10 place-items-center rounded-[12px] bg-[var(--brand-soft)] text-[var(--brand)]">
              <Icon size={19} aria-hidden />
            </div>
            <h2 className="mt-3.5 text-[14.5px] sm:text-[16px] font-semibold text-[var(--text)] group-hover:text-[var(--brand)]">
              {title}
            </h2>
            <p className="mt-1 text-[12px] sm:text-[13px] leading-relaxed text-[var(--muted)]">{desc}</p>
          </Link>
        ))}
      </section>
    </div>
  );
}
