'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  CircleCheck,
  CircleDashed,
  ClipboardList,
  Clock3,
  Eye,
  Layers,
  RefreshCw,
} from 'lucide-react';
import { DESIGN_STATUSES, PAGE_SIZE } from '@/lib/constants';
import { formatWibDate } from '@/lib/time';
import { useAutoRefresh } from '@/lib/use-auto-refresh';
import type { PaginationMeta } from '@/types/api';
import { OverdueBadge, StatusBadge } from '@/components/ui/badge';
import { SecondaryButton } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { FilterSelect } from '@/components/ui/filter-select';
import { Pagination } from '@/components/ui/pagination';
import { ResponsiveTable } from '@/components/ui/responsive-table';
import { SearchInput } from '@/components/ui/search-input';
import { StatCardsSkeleton, TableSkeleton } from '@/components/ui/skeleton';
import { StatCard } from '@/components/ui/stat-card';
import { DesignDetailModal, type AdminDesignOrder } from './design-detail-modal';

interface AdminMekrafStats {
  total: number;
  pending: number;
  onProgress: number;
  selesai: number;
  overdue: number;
}

export function AdminMekrafClient() {
  const [stats, setStats] = useState<AdminMekrafStats | null>(null);
  const [items, setItems] = useState<AdminDesignOrder[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    pageSize: PAGE_SIZE,
    totalItems: 0,
    totalPages: 1,
  });

  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [page, setPage] = useState(1);

  const [initialLoading, setInitialLoading] = useState(true);
  const [fetching, setFetching] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [selectedOrder, setSelectedOrder] = useState<AdminDesignOrder | null>(null);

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
    if (debouncedQuery) params.set('q', debouncedQuery);
    if (statusFilter !== 'Semua') params.set('status', statusFilter);
    params.set('page', String(page));

    fetch(`/api/admin/mekraf?${params.toString()}`)
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!active) return;
        if (!ok || !json.success) {
          throw new Error(json.message ?? 'Gagal memuat data admin Mekraf.');
        }
        setStats(json.data.stats);
        setItems(json.data.items);
        setPagination(json.data.pagination);
        setErrorMsg(null);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(err instanceof Error ? err.message : 'Gagal memuat data admin Mekraf.');
      })
      .finally(() => {
        if (!active) return;
        setInitialLoading(false);
        setFetching(false);
      });

    return () => {
      active = false;
    };
  }, [debouncedQuery, statusFilter, page, reloadTick]);

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-3">
          <h1 className="font-editorial text-[24px] sm:text-[28px] font-semibold leading-tight text-[var(--text)]">
            Admin Mekraf
          </h1>
          <span className="text-[12px] text-[var(--muted)]">
            Sinkron otomatis tiap 10 detik
          </span>
        </div>
        {stats && stats.overdue > 0 && (
          <OverdueBadge label={`${stats.overdue} order melewati deadline`} />
        )}
      </div>

      {initialLoading || !stats ? (
        <StatCardsSkeleton />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <StatCard label="Total Order" value={stats.total} icon={<Layers size={19} />} tone="maroon" />
          <StatCard label="Pending" value={stats.pending} icon={<Clock3 size={19} />} tone="amber" />
          <StatCard
            label="On Progress"
            value={stats.onProgress}
            icon={<CircleDashed size={19} />}
            tone="blue"
          />
          <StatCard
            label="Selesai"
            value={stats.selesai}
            icon={<CircleCheck size={19} />}
            tone="green"
          />
        </div>
      )}

      <section className="overflow-hidden rounded-[24px] border border-[var(--border)] bg-[var(--surface-raised)] shadow-[var(--shadow-card)]">
        <div className="flex flex-col gap-2.5 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-4 sm:flex-row sm:items-center sm:px-6">
          <SearchInput
            value={searchInput}
            onChange={setSearchInput}
            placeholder="Cari ID, nama pengaju, NIM, kompartemen, atau event..."
            ariaLabel="Cari pengajuan internal Mekraf"
            className="sm:flex-1"
          />
          <div className="flex items-center gap-2">
            <FilterSelect
              value={statusFilter}
              onChange={(next) => {
                setStatusFilter(next);
                setPage(1);
              }}
              ariaLabel="Filter status internal Mekraf"
              className="flex-1 sm:w-44"
              options={[
                { value: 'Semua', label: 'Semua Status' },
                ...DESIGN_STATUSES.map((s) => ({ value: s, label: s })),
              ]}
            />
            <SecondaryButton
              size="md"
              onClick={triggerReload}
              disabled={fetching}
              aria-label="Muat ulang daftar order Mekraf"
              icon={<RefreshCw size={15} className={fetching ? 'animate-spin' : undefined} />}
            >
              <span className="hidden md:inline">Refresh</span>
            </SecondaryButton>
          </div>
        </div>

        {initialLoading || (fetching && items.length === 0) ? (
          <TableSkeleton rows={6} columns={7} />
        ) : errorMsg ? (
          <ErrorState message={errorMsg} onRetry={triggerReload} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={<ClipboardList size={24} />}
            title="Tidak ada order desain"
            description="Belum ada pengajuan yang sesuai filter saat ini."
          />
        ) : (
          <div className={fetching ? 'opacity-60 transition-opacity' : undefined}>
            <ResponsiveTable caption="Daftar internal Order Mekraf" tableVariant="admin-design">
              <thead>
                <tr>
                  <th scope="col">ID</th>
                  <th scope="col">Pengaju</th>
                  <th scope="col">NIM</th>
                  <th scope="col">Kompartemen</th>
                  <th scope="col">Event</th>
                  <th scope="col">Deadline</th>
                  <th scope="col">Status</th>
                  <th scope="col">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {items.map((row) => (
                  <tr key={row.id_design}>
                    <td className="font-mono text-[12px] font-medium text-[var(--brand)] whitespace-nowrap">
                      {row.id_design}
                    </td>
                    <td className="whitespace-nowrap font-medium text-[var(--text)]">{row.nama}</td>
                    <td className="font-mono text-[12px] text-[var(--muted)] tabular-nums whitespace-nowrap">
                      {row.nim}
                    </td>
                    <td className="whitespace-nowrap text-[var(--text)]">{row.kompartemen}</td>
                    <td className="event-cell font-medium text-[var(--text)]">{row.nama_event}</td>
                    <td className="whitespace-nowrap">
                      <div className="flex flex-col items-start gap-1">
                        <span className="text-[12.5px] text-[var(--text)]">
                          {formatWibDate(row.deadline)}
                        </span>
                        {row.isOverdue && <OverdueBadge />}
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
                        Detail / Update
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

      <DesignDetailModal
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
        onUpdated={triggerReload}
      />
    </div>
  );
}
