'use client';

import { useState } from 'react';
import { Check, Copy, Eye } from 'lucide-react';
import { formatWibDateTime } from '@/lib/time';
import type { PublicBroadcastItem } from '@/types/api';
import { StatusBadge, UrgentBadge } from '@/components/ui/badge';
import { SecondaryButton } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { ResponsiveTable } from '@/components/ui/responsive-table';
import { ScheduleDisplay } from './schedule-display';

interface BroadcastTableProps {
  items: PublicBroadcastItem[];
}

export function BroadcastTable({ items }: BroadcastTableProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [detailRow, setDetailRow] = useState<PublicBroadcastItem | null>(null);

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
    <>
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
                  onClick={() => setDetailRow(row)}
                  icon={<Eye size={14} />}
                >
                  Lihat Detail
                </SecondaryButton>
              </td>
            </tr>
          ))}
        </tbody>
      </ResponsiveTable>

      <Modal
        open={Boolean(detailRow)}
        onClose={() => setDetailRow(null)}
        title={detailRow ? `Detail Broadcast ${detailRow.id_bc}` : 'Detail Broadcast'}
        size="md"
        footer={
          <SecondaryButton onClick={() => setDetailRow(null)}>Tutup</SecondaryButton>
        }
      >
        {detailRow && (
          <dl className="grid grid-cols-1 gap-3 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4 text-[13px] sm:grid-cols-2">
            <div>
              <dt className="text-[11.5px] font-medium text-[var(--muted)]">Pengirim</dt>
              <dd className="mt-0.5 font-semibold text-[var(--text)]">{detailRow.namaPengirim}</dd>
            </div>
            <div>
              <dt className="text-[11.5px] font-medium text-[var(--muted)]">Event/Proker</dt>
              <dd className="mt-0.5 font-semibold text-[var(--text)]">{detailRow.nama_event}</dd>
            </div>
            <div>
              <dt className="text-[11.5px] font-medium text-[var(--muted)]">Jenis Broadcast</dt>
              <dd className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[var(--text)]">
                <span>{detailRow.jenis_bc}</span>
                {detailRow.urgent && <UrgentBadge />}
              </dd>
            </div>
            <div>
              <dt className="text-[11.5px] font-medium text-[var(--muted)]">Status</dt>
              <dd className="mt-0.5">
                <StatusBadge status={detailRow.status} publicLabel />
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-[11.5px] font-medium text-[var(--muted)]">
                Jadwal Pengajuan vs Jadwal Final
              </dt>
              <dd className="mt-1">
                <ScheduleDisplay
                  status={detailRow.status}
                  tanggalRequest={detailRow.tanggal_request}
                  jamRequest={detailRow.jam_request}
                  tanggalFinal={detailRow.tanggal_final}
                  jamFinal={detailRow.jam_final}
                />
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-[11.5px] font-medium text-[var(--muted)]">Keterangan</dt>
              <dd className="mt-1 whitespace-pre-wrap rounded-[12px] border border-[var(--border)] bg-[var(--surface-raised)] p-3 text-[13px] leading-relaxed text-[var(--text)] [overflow-wrap:anywhere]">
                {detailRow.pesan_ke_pengaju ||
                  (detailRow.status === 'Review'
                    ? 'Menunggu peninjauan admin Medkom.'
                    : detailRow.status === 'ACC'
                      ? 'ACC: Silakan kirim ke grup WA sesuai jadwal final.'
                      : detailRow.status === 'Reschedule'
                        ? 'Otomatis ACC: Silakan kirim ke grup WA sesuai jadwal final yang disesuaikan.'
                        : detailRow.status === 'Rejected'
                          ? 'Pengajuan ditolak.'
                          : 'Tidak ada keterangan tambahan.')}
              </dd>
            </div>
          </dl>
        )}
      </Modal>
    </>
  );
}
