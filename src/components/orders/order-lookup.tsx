'use client';

import { useCallback, useState, type FormEvent } from 'react';
import { Megaphone, Palette, Search, SearchX } from 'lucide-react';
import { formatWibDate } from '@/lib/time';
import { useAutoRefresh } from '@/lib/use-auto-refresh';
import { PrimaryButton } from '@/components/ui/button';
import { StatusBadge, UrgentBadge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Modal } from '@/components/ui/modal';
import { ResponsiveTable } from '@/components/ui/responsive-table';
import { TableSkeleton } from '@/components/ui/skeleton';
import { LinkResult } from './link-result';
import { ScheduleDisplay } from './schedule-display';

interface MekrafLookupItem {
  id_design: string;
  nama_event: string;
  created_at: string;
  deadline: string;
  status: string;
  hasil_design_url: string | null;
}

interface BroadcastLookupItem {
  id_bc: string;
  nama_event: string;
  jenis_bc: string;
  urgent: boolean;
  tanggal_request: string;
  jam_request: string;
  status: string;
  tanggal_final: string | null;
  jam_final: string | null;
  pesan_ke_pengaju: string | null;
  published_at: string | null;
  created_at: string;
}

interface OrderLookupProps {
  defaultTab?: 'mekraf' | 'broadcast';
}

export function OrderLookup({ defaultTab = 'mekraf' }: OrderLookupProps) {
  const [activeTab, setActiveTab] = useState<'mekraf' | 'broadcast'>(defaultTab);
  const [nim, setNim] = useState('');
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [mekrafResults, setMekrafResults] = useState<MekrafLookupItem[]>([]);
  const [broadcastResults, setBroadcastResults] = useState<BroadcastLookupItem[]>([]);

  const switchTab = (tab: 'mekraf' | 'broadcast') => {
    setActiveTab(tab);
    setSearched(false);
    setErrorMsg(null);
  };

  const runLookup = useCallback(
    async (silent: boolean) => {
      if (!nim.trim()) return;
      if (!silent) {
        setLoading(true);
        setErrorMsg(null);
      }

      try {
        const endpoint =
          activeTab === 'mekraf' ? '/api/public/mekraf/lookup' : '/api/public/broadcast/lookup';
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ nim }),
        });

        const json = await res.json();
        if (!res.ok || !json.success) {
          if (!silent) {
            setErrorMsg(json.message ?? 'Gagal mencari pengajuan.');
            setSearched(false);
          }
          return;
        }

        if (activeTab === 'mekraf') {
          setMekrafResults(json.data ?? []);
        } else {
          setBroadcastResults(json.data ?? []);
        }
        setSearched(true);
      } catch {
        if (!silent) {
          setErrorMsg('Koneksi bermasalah. Silakan coba lagi.');
        }
      } finally {
        if (!silent) {
          setLoading(false);
        }
      }
    },
    [activeTab, nim]
  );

  useAutoRefresh(() => {
    void runLookup(true);
  }, {
    intervalMs: 10_000,
    paused: !searched || !nim.trim() || loading,
  });

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault();
    await runLookup(false);
  };

  const currentCount = activeTab === 'mekraf' ? mekrafResults.length : broadcastResults.length;

  return (
    <div className="space-y-5">
      <div
        role="tablist"
        aria-label="Kategori cek pengajuan"
        className="nav-scroller inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-[var(--border)] bg-[var(--surface)] p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'mekraf'}
          onClick={() => switchTab('mekraf')}
          className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full px-3 sm:px-4 text-[12px] sm:text-[13px] font-medium transition cursor-pointer ${
            activeTab === 'mekraf'
              ? 'bg-[var(--brand)] text-white shadow-xs'
              : 'text-[var(--text)] hover:bg-[var(--brand-soft)]/70'
          }`}
        >
          <Palette size={15} aria-hidden />
          <span>Order Mekraf</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'broadcast'}
          onClick={() => switchTab('broadcast')}
          className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full px-3 sm:px-4 text-[12px] sm:text-[13px] font-medium transition cursor-pointer ${
            activeTab === 'broadcast'
              ? 'bg-[var(--brand)] text-white shadow-xs'
              : 'text-[var(--text)] hover:bg-[var(--brand-soft)]/70'
          }`}
        >
          <Megaphone size={15} aria-hidden />
          <span>Order Broadcast</span>
        </button>
      </div>

      <form onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1">
          <label
            htmlFor="lookup-nim-input"
            className="mb-1.5 block text-[12.5px] sm:text-[13px] font-medium text-[var(--text)]"
          >
            Masukkan NIM Pengaju
          </label>
          <input
            id="lookup-nim-input"
            type="text"
            inputMode="numeric"
            required
            value={nim}
            onChange={(e) => setNim(e.target.value)}
            placeholder="Contoh: 1202220001"
            className="min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--surface-raised)] px-3.5 text-[14px] text-[var(--text)] tabular-nums focus:border-[var(--brand)] focus:outline-none"
          />
        </div>
        <PrimaryButton
          type="submit"
          loading={loading}
          icon={<Search size={16} />}
          className="w-full sm:w-auto"
        >
          Cari Pengajuan
        </PrimaryButton>
      </form>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-[13px] border border-[#9B292B]/25 bg-[#FCE7E7] px-4 py-3 text-[13px] font-medium text-[#9B292B]"
        >
          {errorMsg}
        </div>
      )}

      {loading && (
        <div className="rounded-[20px] border border-[var(--border)] bg-[var(--surface-raised)]">
          <TableSkeleton rows={3} columns={5} />
        </div>
      )}

      {!loading && searched && currentCount === 0 && (
        <div className="rounded-[20px] border border-[var(--border)] bg-[var(--surface)]">
          <EmptyState
            icon={<SearchX size={24} />}
            title="Pengajuan tidak ditemukan"
            description="Tidak ada pengajuan dengan NIM tersebut. Periksa kembali NIM yang kamu masukkan."
          />
        </div>
      )}

      {!loading && searched && currentCount > 0 && activeTab === 'mekraf' && (
        <div className="overflow-hidden rounded-[20px] border border-[var(--border)] bg-[var(--surface-raised)]">
          <ResponsiveTable caption="Hasil pencarian order desain berdasarkan NIM" tableVariant="design">
            <thead>
              <tr>
                <th scope="col">ID Pengajuan</th>
                <th scope="col">Nama Event</th>
                <th scope="col">Deadline</th>
                <th scope="col">Status</th>
                <th scope="col">Hasil Desain</th>
              </tr>
            </thead>
            <tbody>
              {mekrafResults.map((row) => (
                <tr key={row.id_design}>
                  <td className="font-mono text-[12px] font-medium text-[var(--brand)] whitespace-nowrap">
                    {row.id_design}
                  </td>
                  <td className="event-cell font-medium text-[var(--text)]">{row.nama_event}</td>
                  <td className="whitespace-nowrap text-[var(--muted)]">
                    {formatWibDate(row.deadline)}
                  </td>
                  <td>
                    <StatusBadge status={row.status} />
                  </td>
                  <td className="min-w-[240px]">
                    <LinkResult
                      url={row.status === 'Selesai' ? row.hasil_design_url : null}
                      emptyLabel={
                        row.status === 'On Progress'
                          ? 'Desain sedang dikerjakan (link belum tersedia)'
                          : 'Menunggu diproses admin'
                      }
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </ResponsiveTable>
        </div>
      )}

      {!loading && searched && currentCount > 0 && activeTab === 'broadcast' && (
        <div className="overflow-hidden rounded-[20px] border border-[var(--border)] bg-[var(--surface-raised)]">
          <ResponsiveTable
            caption="Hasil pencarian order broadcast berdasarkan NIM"
            tableVariant="broadcast"
          >
            <thead>
              <tr>
                <th scope="col">ID Pengajuan</th>
                <th scope="col">Event/Proker</th>
                <th scope="col">Jadwal</th>
                <th scope="col">Status</th>
                <th scope="col">Keterangan / Alasan</th>
              </tr>
            </thead>
            <tbody>
              {broadcastResults.map((row) => (
                <tr key={row.id_bc}>
                  <td className="font-mono text-[12px] font-medium text-[var(--brand)] whitespace-nowrap">
                    {row.id_bc}
                  </td>
                  <td className="event-cell">
                    <div className="font-medium text-[var(--text)]">{row.nama_event}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11.5px] text-[var(--muted)]">
                      <span>{row.jenis_bc}</span>
                      {row.urgent && <UrgentBadge />}
                    </div>
                  </td>
                  <td>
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
                  <td className="max-w-[280px] text-[12.5px] leading-relaxed text-[var(--text)] [overflow-wrap:anywhere]">
                    {row.pesan_ke_pengaju ||
                      (row.status === 'Review'
                        ? 'Menunggu peninjauan admin Medkom.'
                        : row.status === 'ACC'
                          ? 'ACC: Silakan kirim ke grup WA sesuai jadwal final.'
                          : row.status === 'Reschedule'
                            ? 'Otomatis ACC: Silakan kirim ke grup WA sesuai jadwal final yang disesuaikan.'
                            : row.status === 'Rejected'
                              ? 'Pengajuan ditolak.'
                              : 'Tidak ada keterangan tambahan.')}
                  </td>
                </tr>
              ))}
            </tbody>
          </ResponsiveTable>
        </div>
      )}
    </div>
  );
}

export function OrderLookupModal({
  open,
  onClose,
  defaultTab = 'mekraf',
}: {
  open: boolean;
  onClose: () => void;
  defaultTab?: 'mekraf' | 'broadcast';
}) {
  return (
    <Modal open={open} onClose={onClose} title="Cek Pengajuan & Hasil" size="lg">
      <OrderLookup key={defaultTab} defaultTab={defaultTab} />
    </Modal>
  );
}
