'use client';

import { useState } from 'react';
import { Check, Copy, ScanSearch } from 'lucide-react';
import { formatWibDate } from '@/lib/time';
import type { PublicMekrafItem } from '@/types/api';
import { StatusBadge } from '@/components/ui/badge';
import { SecondaryButton } from '@/components/ui/button';
import { ResponsiveTable } from '@/components/ui/responsive-table';

interface DesignTableProps {
  items: PublicMekrafItem[];
  onCheckResult: () => void;
}

export function DesignTable({ items, onCheckResult }: DesignTableProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      setCopiedId(null);
    }
  };

  return (
    <ResponsiveTable caption="Daftar pengajuan desain Order Mekraf" tableVariant="design">
      <thead>
        <tr>
          <th scope="col">ID Pengajuan</th>
          <th scope="col">Pengaju</th>
          <th scope="col">Nama Event</th>
          <th scope="col">Deadline</th>
          <th scope="col">Status</th>
          <th scope="col">Aksi</th>
        </tr>
      </thead>
      <tbody>
        {items.map((row) => (
          <tr key={row.id_design}>
            <td className="whitespace-nowrap">
              <div className="inline-flex items-center gap-1.5">
                <span className="font-mono text-[12px] font-medium text-[var(--brand)]">
                  {row.id_design}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyId(row.id_design)}
                  aria-label={`Salin ID ${row.id_design}`}
                  title="Salin ID penuh"
                  className="grid size-9 sm:size-8 place-items-center rounded-md text-[var(--muted)] hover:bg-[var(--brand-soft)] hover:text-[var(--brand)] cursor-pointer"
                >
                  {copiedId === row.id_design ? (
                    <Check size={13} aria-hidden />
                  ) : (
                    <Copy size={13} aria-hidden />
                  )}
                </button>
              </div>
            </td>
            <td className="whitespace-nowrap font-medium text-[var(--text)]">{row.nama}</td>
            <td className="event-cell">
              <div className="font-medium text-[var(--text)]">{row.nama_event}</div>
              <div className="text-[11.5px] text-[var(--muted)]">{row.kompartemen}</div>
            </td>
            <td className="whitespace-nowrap text-[var(--muted)]">
              {formatWibDate(row.deadline)}
            </td>
            <td>
              <StatusBadge status={row.status} />
            </td>
            <td className="whitespace-nowrap">
              <SecondaryButton
                size="sm"
                onClick={onCheckResult}
                icon={<ScanSearch size={14} />}
              >
                Cek Hasil
              </SecondaryButton>
            </td>
          </tr>
        ))}
      </tbody>
    </ResponsiveTable>
  );
}
