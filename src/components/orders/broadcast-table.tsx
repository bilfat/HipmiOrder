'use client';

import { useState } from 'react';
import { Check, Copy, ScanSearch } from 'lucide-react';
import { formatWibDateTime } from '@/lib/time';
import type { PublicBroadcastItem } from '@/types/api';
import { StatusBadge, UrgentBadge } from '@/components/ui/badge';
import { SecondaryButton } from '@/components/ui/button';
import { ResponsiveTable } from '@/components/ui/responsive-table';
import { ScheduleDisplay } from './schedule-display';

interface BroadcastTableProps {
  items: PublicBroadcastItem[];
  onCheckDetail: () => void;
}

export function BroadcastTable({ items, onCheckDetail }: BroadcastTableProps) {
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
    <ResponsiveTable caption="Daftar dan antrean Order Broadcast" tableVariant="broadcast">
      <thead>
        <tr>
          <th scope="col">ID Pengajuan</th>
          <th scope="col">Pengirim</th>
          <th scope="col">Event/Proker</th>
          <th scope="col">Jenis BC</th>
          <th scope="col">Jadwal Pengajuan</th>
          <th scope="col">Jadwal Final</th>
          <th scope="col">Status</th>
          <th scope="col">Aksi</th>
        </tr>
      </thead>
      <tbody>
        {items.map((row) => (
          <tr key={row.id_bc}>
            <td className="whitespace-nowrap">
              <div className="inline-flex items-center gap-1.5">
                <span className="font-mono text-[12px] font-medium text-[var(--brand)]">
                  {row.id_bc}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyId(row.id_bc)}
                  aria-label={`Salin ID ${row.id_bc}`}
                  title="Salin ID penuh"
                  className="grid size-9 sm:size-8 place-items-center rounded-md text-[var(--muted)] hover:bg-[var(--brand-soft)] hover:text-[var(--brand)] cursor-pointer"
                >
                  {copiedId === row.id_bc ? (
                    <Check size={13} aria-hidden />
                  ) : (
                    <Copy size={13} aria-hidden />
                  )}
                </button>
              </div>
            </td>
            <td className="whitespace-nowrap font-medium text-[var(--text)]">
              {row.namaPengirim}
            </td>
            <td className="event-cell font-medium text-[var(--text)]">{row.nama_event}</td>
            <td className="whitespace-nowrap">
              <div className="flex flex-col items-start gap-1">
                <span className="text-[12.5px] text-[var(--text)]">{row.jenis_bc}</span>
                {row.urgent && <UrgentBadge />}
              </div>
            </td>
            <td className="whitespace-nowrap text-[12.5px] text-[var(--muted)]">
              {formatWibDateTime(row.tanggal_request, row.jam_request)}
            </td>
            <td className="whitespace-nowrap">
              <ScheduleDisplay
                status={row.status}
                tanggalRequest={row.tanggal_request}
                jamRequest={row.jam_request}
                tanggalFinal={row.tanggal_final}
                jamFinal={row.jam_final}
              />
            </td>
            <td>
              <StatusBadge status={row.status} publicLabel />
            </td>
            <td className="whitespace-nowrap">
              <SecondaryButton
                size="sm"
                onClick={onCheckDetail}
                icon={<ScanSearch size={14} />}
              >
                Cek Detail
              </SecondaryButton>
            </td>
          </tr>
        ))}
      </tbody>
    </ResponsiveTable>
  );
}
