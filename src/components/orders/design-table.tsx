'use client';

import { useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import { formatWibDate } from '@/lib/time';
import { parseSafeHttpsUrl } from '@/lib/url';
import type { PublicMekrafItem } from '@/types/api';
import { StatusBadge } from '@/components/ui/badge';
import { ResponsiveTable } from '@/components/ui/responsive-table';

interface DesignTableProps {
  items: PublicMekrafItem[];
}

export function DesignTable({ items }: DesignTableProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedResultId, setCopiedResultId] = useState<string | null>(null);

  const handleCopyId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      setCopiedId(null);
    }
  };

  const handleCopyResult = async (id: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedResultId(id);
      window.setTimeout(() => setCopiedResultId(null), 1500);
    } catch {
      setCopiedResultId(null);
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
          <th scope="col">Hasil Desain</th>
        </tr>
      </thead>
      <tbody>
        {items.map((row) => {
          const safeResult =
            row.status === 'Selesai' && row.hasil_design_url
              ? parseSafeHttpsUrl(row.hasil_design_url)
              : null;

          return (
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
                {safeResult ? (
                  <div className="inline-flex items-center gap-1.5">
                    <a
                      href={safeResult}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-[10px] border border-[#22673B]/25 bg-[#E7F4E9] px-3 text-[12px] font-medium text-[#22673B] hover:bg-[#d8eedb] transition cursor-pointer"
                    >
                      <ExternalLink size={13} aria-hidden />
                      <span>Buka Hasil</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => handleCopyResult(row.id_design, safeResult)}
                      aria-label={`Salin link hasil ${row.id_design}`}
                      title="Salin link hasil"
                      className="grid size-9 sm:size-8 place-items-center rounded-[10px] border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:bg-[var(--brand-soft)] hover:text-[var(--brand)] cursor-pointer"
                    >
                      {copiedResultId === row.id_design ? (
                        <Check size={13} aria-hidden />
                      ) : (
                        <Copy size={13} aria-hidden />
                      )}
                    </button>
                  </div>
                ) : (
                  <span className="text-[12px] text-[var(--muted)]">Belum tersedia</span>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </ResponsiveTable>
  );
}
