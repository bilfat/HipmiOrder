'use client';

import type { DesignStatus } from '@/lib/constants';

export type MekrafTabValue = 'Semua' | DesignStatus;

interface MekrafStatusTabsProps {
  value: MekrafTabValue;
  onChange: (next: MekrafTabValue) => void;
  counts?: {
    total: number;
    pending: number;
    onProgress: number;
    selesai: number;
  } | null;
}

export function MekrafStatusTabs({ value, onChange, counts }: MekrafStatusTabsProps) {
  const tabs: { id: MekrafTabValue; label: string; count?: number }[] = [
    { id: 'Semua', label: 'Semua', count: counts?.total },
    { id: 'Pending', label: 'Antrean', count: counts?.pending },
    { id: 'On Progress', label: 'On Progress', count: counts?.onProgress },
    { id: 'Selesai', label: 'Selesai', count: counts?.selesai },
  ];

  return (
    <div
      role="tablist"
      aria-label="Filter status Order Mekraf"
      className="nav-scroller inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-[var(--border)] bg-[var(--surface-raised)] p-1"
    >
      {tabs.map((tab) => {
        const active = value === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium transition cursor-pointer ${
              active
                ? 'bg-[var(--brand)] text-white shadow-xs'
                : 'text-[var(--text)] hover:bg-[var(--brand-soft)]/70'
            }`}
          >
            <span>{tab.label}</span>
            {typeof tab.count === 'number' && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                  active
                    ? 'bg-white/20 text-white'
                    : 'bg-[var(--surface-muted)] text-[var(--muted)]'
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
