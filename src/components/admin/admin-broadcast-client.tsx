'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  CalendarClock,
  ClipboardCheck,
  ClipboardList,
  Eye,
  Layers,
  RefreshCw,
  Send,
} from 'lucide-react';
import { BC_CATEGORIES, PAGE_SIZE } from '@/lib/constants';
import { formatWibDateTime } from '@/lib/time';
import { useAutoRefresh } from '@/lib/use-auto-refresh';
import type { PaginationMeta, PublicBroadcastStats } from '@/types/api';
import { ScheduleDisplay } from '@/components/orders/schedule-display';
import { OverdueBadge, StatusBadge, UrgentBadge } from '@/components/ui/badge';
import { SecondaryButton } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { FilterSelect } from '@/components/ui/filter-select';
import { Pagination } from '@/components/ui/pagination';
import { ResponsiveTable } from '@/components/ui/responsive-table';
import { SearchInput } from '@/components/ui/search-input';
import { StatCardsSkeleton, TableSkeleton } from '@/components/ui/skeleton';
import { StatCard } from '@/components/ui/stat-card';
import { BroadcastDetailModal, type AdminBroadcastOrder } from './broadcast-detail-modal';

type BroadcastTab = 'review' | 'antrean' | 'riwayat';

export function AdminBroadcastClient() {
  const [tab, setTab] = useState<BroadcastTab>('review');
  const [stats, setStats] = useState<PublicBroadcastStats | null>(null);
  const [items, setItems] = useState<AdminBroadcastOrder[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    pageSize: PAGE_SIZE,
    totalItems: 0,
    totalPages: 1,
  });

  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [jenisFilter, setJenisFilter] = useState('Semua');
  const [urgentFilter, setUrgentFilter] = useState('Semua');
  const [historyStatus, setHistoryStatus] = useState('Semua');
  const [page, setPage] = useState(1);

  const [initialLoading, setInitialLoading] = useState(true);
  const [fetching, setFetching] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [selectedOrder, setSelectedOrder] = useState<AdminBroadcastOrder | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const triggerReload = useCallback(() => {
    setFetching(true);
    setReloadTick((t) => t + 1);
  }, []);

  const triggerSilentReload = useCallback(() => {
    setReloadTick((t) => t + 1);
  }, []);

  useAutoRefresh(triggerSilentReload, {
    intervalMs: 10_000,
    paused: Boolean(selectedOrder),
  });

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    params.set('tab', tab);
    if (debouncedQuery) params.set('q', debouncedQuery);
    if (jenisFilter !== 'Semua') params.set('jenisBc', jenisFilter);
    if (urgentFilter !== 'Semua') params.set('urgent', urgentFilter);
    if (tab === 'riwayat' && historyStatus !== 'Semua') {
      params.set('status', historyStatus);
    }
    params.set('page', String(page));

    fetch(`/api/admin/broadcast?${params.toString()}`)
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!active) return;
        if (!ok || !json.success) {
          throw new Error(json.message ?? 'Gagal memuat data admin Broadcast.');
        }
        setStats(json.data.stats);
        setItems(json.data.items);
        setPagination(json.data.pagination);
        setErrorMsg(null);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(err instanceof Error ? err.message : 'Gagal memuat data admin Broadcast.');
      })
      .finally(() => {
        if (!active) return;
        setInitialLoading(false);
        setFetching(false);
      });

    return () => {
      active = false;
    };
  }, [tab, debouncedQuery, jenisFilter, urgentFilter, historyStatus, page, reloadTick]);

  const switchTab = (next: BroadcastTab) => {
    setTab(next);
    setHistoryStatus('Semua');
    setPage(1);
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="font-editorial text-[24px] sm:text-[28px] font-semibold leading-tight text-[var(--text)]">
          Admin Broadcast
        </h1>
        <span className="text-[12px] text-[var(--muted)]">
          Sinkron otomatis tiap 10 detik
        </span>
      </div>

      {initialLoading || !stats ? (
        <StatCardsSkeleton />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <StatCard label="Total Pengajuan" value={stats.total} icon={<Layers size={19} />} tone="maroon" />
          <StatCard label="Perlu Review" value={stats.review} icon={<ClipboardCheck size={19} />} tone="amber" />
          <StatCard label="Antrean Publish" value={stats.antrean} icon={<CalendarClock size={19} />} tone="blue" />
          <StatCard label="Published" value={stats.published} icon={<Send size={19} />} tone="green" />
        </div>
      )}

      <section className="overflow-hidden rounded-[24px] border border-[var(--border)] bg-[var(--surface-raised)] shadow-[var(--shadow-card)]">
        <div className="space-y-3 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Kelompok status broadcast"
              className="inline-flex flex-wrap rounded-full border border-[var(--border)] bg-[var(--surface-raised)] p-1"
            >
              {(
                [
                  { id: 'review', label: 'Perlu Review' },
                  { id: 'antrean', label: 'Antrean' },
                  { id: 'riwayat', label: 'Riwayat' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === item.id}
                  onClick={() => switchTab(item.id)}
                  className={`min-h-10 rounded-full px-4 text-[13px] font-medium transition cursor-pointer ${
                    tab === item.id
                      ? 'bg-[var(--brand)] text-white shadow-xs'
                      : 'text-[var(--text)] hover:bg-[var(--brand-soft)]/70'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <SecondaryButton
              size="md"
              onClick={triggerReload}
              disabled={fetching}
              aria-label="Muat ulang daftar broadcast"
              icon={<RefreshCw size={15} className={fetching ? 'animate-spin' : undefined} />}
            >
              <span className="hidden md:inline">Refresh</span>
            </SecondaryButton>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <SearchInput
              value={searchInput}
              onChange={setSearchInput}
              placeholder="Cari ID, pengirim, NIM, atau nama event..."
              ariaLabel="Cari pengajuan internal Broadcast"
              className="sm:flex-1"
            />
            <div className="flex flex-wrap items-center gap-2">
              <FilterSelect
                value={jenisFilter}
                onChange={(next) => {
                  setJenisFilter(next);
                  setPage(1);
                }}
                ariaLabel="Filter jenis broadcast"
                className="w-40"
                options={[
                  { value: 'Semua', label: 'Semua Jenis' },
                  ...BC_CATEGORIES.map((c) => ({ value: c, label: c })),
                ]}
              />
              <FilterSelect
                value={urgentFilter}
                onChange={(next) => {
                  setUrgentFilter(next);
                  setPage(1);
                }}
                ariaLabel="Filter prioritas urgent"
                className="w-36"
                options={[
                  { value: 'Semua', label: 'Semua Prioritas' },
                  { value: 'true', label: 'Urgent Saja' },
                  { value: 'false', label: 'Non-Urgent' },
                ]}
              />
              {tab === 'riwayat' && (
                <FilterSelect
                  value={historyStatus}
                  onChange={(next) => {
                    setHistoryStatus(next);
                    setPage(1);
                  }}
                  ariaLabel="Filter status riwayat broadcast"
                  className="w-36"
                  options={[
                    { value: 'Semua', label: 'Semua Riwayat' },
                    { value: 'Published', label: 'Published' },
                    { value: 'Rejected', label: 'Rejected' },
                  ]}
                />
              )}
            </div>
          </div>
        </div>

        {initialLoading || (fetching && items.length === 0) ? (
          <TableSkeleton rows={6} columns={8} />
        ) : errorMsg ? (
          <ErrorState message={errorMsg} onRetry={triggerReload} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={<ClipboardList size={24} />}
            title="Belum ada data pada tab ini"
            description="Pengajuan yang sesuai filter akan tampil di sini."
          />
        ) : (
          <div className={fetching ? 'opacity-60 transition-opacity' : undefined}>
            <ResponsiveTable caption="Daftar internal Order Broadcast" tableVariant="admin-broadcast">
              <thead>
                <tr>
                  <th scope="col">ID</th>
                  <th scope="col">Pengirim</th>
                  <th scope="col">NIM</th>
                  <th scope="col">Event/Proker</th>
                  <th scope="col">Jenis</th>
                  <th scope="col">Jadwal Usulan</th>
                  <th scope="col">Jadwal Final</th>
                  <th scope="col">Status</th>
                  <th scope="col">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {items.map((row) => (
                  <tr key={row.id_bc}>
                    <td className="font-mono text-[12px] font-medium text-[var(--brand)] whitespace-nowrap">
                      {row.id_bc}
                    </td>
                    <td className="whitespace-nowrap font-medium text-[var(--text)]">
                      {row.nama_pengirim}
                    </td>
                    <td className="font-mono text-[12px] text-[var(--muted)] tabular-nums whitespace-nowrap">
                      {row.nim}
                    </td>
                    <td className="event-cell font-medium text-[var(--text)]">{row.nama_event}</td>
                    <td className="whitespace-nowrap">
                      <div className="flex flex-col items-start gap-1">
                        <span>{row.jenis_bc}</span>
                        {row.urgent && <UrgentBadge />}
                      </div>
                    </td>
                    <td className="whitespace-nowrap text-[12.5px] text-[var(--muted)]">
                      {formatWibDateTime(row.tanggal_request, row.jam_request)}
                    </td>
                    <td className="whitespace-nowrap">
                      <div className="flex flex-col items-start gap-1">
                        <ScheduleDisplay
                          status={row.status}
                          tanggalRequest={row.tanggal_request}
                          jamRequest={row.jam_request}
                          tanggalFinal={row.tanggal_final}
                          jamFinal={row.jam_final}
                        />
                        {row.isPastDue && <OverdueBadge label="Jadwal terlewat" />}
                      </div>
                    </td>
                    <td>
                      <StatusBadge status={row.status} />
                    </td>
                    <td className="whitespace-nowrap">
                      <SecondaryButton
                        size="sm"
                        onClick={() => setSelectedOrder(row)}
                        icon={<Eye size={14} />}
                      >
                        Detail / Proses
                      </SecondaryButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </ResponsiveTable>
            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              totalItems={pagination.totalItems}
              pageSize={pagination.pageSize}
              onPageChange={setPage}
            />
          </div>
        )}
      </section>

      <BroadcastDetailModal
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
        onUpdated={triggerReload}
      />
    </div>
  );
}
