'use client';

import type { DesignStatus } from '@/lib/constants';
import { StatusTabStrip } from '@/components/ui/status-tab-strip';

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
  return (
    <StatusTabStrip
      ariaLabel="Filter status Order Mekraf"
      value={value}
      onChange={onChange}
      tabs={[
        { id: 'Semua', label: 'Semua', count: counts?.total },
        { id: 'Pending', label: 'Antrean', count: counts?.pending },
        { id: 'On Progress', label: 'On Progress', count: counts?.onProgress },
        { id: 'Selesai', label: 'Selesai', count: counts?.selesai },
      ]}
    />
  );
}
