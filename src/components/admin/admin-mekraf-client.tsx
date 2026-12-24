'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  CircleCheck,
  CircleDashed,
  ClipboardList,
  Clock3,
  ExternalLink,
  Eye,
  Layers,
  Play,
  RefreshCw,
} from 'lucide-react';
import { PAGE_SIZE } from '@/lib/constants';
import { formatWibDate, formatWibDateTime } from '@/lib/time';
import { parseSafeHttpsUrl } from '@/lib/url';
import { useAutoRefresh } from '@/lib/use-auto-refresh';
import type { PaginationMeta } from '@/types/api';
import { MekrafStatusTabs, type MekrafTabValue } from '@/components/orders/mekraf-status-tabs';
import { OverdueBadge, StatusBadge } from '@/components/ui/badge';
import { PrimaryButton, SecondaryButton } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Pagination } from '@/components/ui/pagination';
import { ResponsiveTable } from '@/components/ui/responsive-table';
import { SearchInput } from '@/components/ui/search-input';
import { StatCardsSkeleton, TableSkeleton } from '@/components/ui/skeleton';
import { StatCard } from '@/components/ui/stat-card';
import { useToast } from '@/components/ui/toast';
import {
  DesignCompleteModal,
  DesignDetailModal,
  type AdminDesignOrder,
} from './design-detail-modal';

interface AdminMekrafStats {
  total: number;
  pending: number;
  onProgress: number;
  selesai: number;
  overdue: number;
}

export function AdminMekrafClient() {
  const { showToast } = useToast();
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
  const [statusFilter, setStatusFilter] = useState<MekrafTabValue>('Semua');
  const [page, setPage] = useState(1);

  const [initialLoading, setInitialLoading] = useState(true);
  const [fetching, setFetching] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [selectedOrder, setSelectedOrder] = useState<AdminDesignOrder | null>(null);
  const [completeOrder, setCompleteOrder] = useState<AdminDesignOrder | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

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
    paused: Boolean(selectedOrder) || Boolean(completeOrder) || Boolean(updatingId),
  });

  const handleQuickOnProgress = async (row: AdminDesignOrder) => {
    const prevItems = items;
    const prevStats = stats;
    setUpdatingId(row.id_design);
    setItems((curr) =>
      curr.map((item) =>
        item.id_design === row.id_design
          ? { ...item, status: 'On Progress', version: item.version + 1 }
          : item
      )
    );
    if (stats) {
      setStats({
        ...stats,
        pending: Math.max(0, stats.pending - 1),
        onProgress: stats.onProgress + 1,
      });
    }

    try {
      const res = await fetch(`/api/admin/mekraf/${encodeURIComponent(row.id_design)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          version: row.version,
          status: 'On Progress',
          catatanAdmin: row.catatan_admin,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setItems(prevItems);
        setStats(prevStats);
        showToast(json.message ?? 'Gagal memperbarui status order.', 'error');
        return;
      }
      showToast(`Order ${row.id_design} dipindahkan ke On Progress.`);
      triggerSilentReload();
    } catch {
      setItems(prevItems);
      setStats(prevStats);
      showToast('Koneksi bermasalah saat memperbarui status.', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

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
          <h1 className="font-editorial text-[20px] sm:text-[26px] font-semibold leading-tight text-[var(--text)]">
            Admin Mekraf
          </h1>
          <span className="text-[11px] sm:text-[12px] text-[var(--muted)]">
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
        <div className="space-y-3 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <MekrafStatusTabs
              value={statusFilter}
              onChange={(next) => {
                setStatusFilter(next);
                setPage(1);
              }}
              counts={stats}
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
          <SearchInput
            value={searchInput}
            onChange={setSearchInput}
            placeholder="Cari ID, nama pengaju, NIM, kompartemen, atau event..."
            ariaLabel="Cari pengajuan internal Mekraf"
          />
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
                  <th scope="col">ID &amp; Diajukan</th>
                  <th scope="col">Pengaju</th>
                  <th scope="col">NIM</th>
                  <th scope="col">Kompartemen</th>
                  <th scope="col">Event</th>
                  <th scope="col">Brief / Deskripsi</th>
                  <th scope="col">Link Referensi</th>
                  <th scope="col">Deadline</th>
                  <th scope="col">Status</th>
                  <th scope="col">Hasil &amp; Catatan</th>
                  <th scope="col">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {items.map((row) => {
                  const safeRef = row.referensi_url ? parseSafeHttpsUrl(row.referensi_url) : null;
                  const safeResult = row.hasil_design_url
                    ? parseSafeHttpsUrl(row.hasil_design_url)
                    : null;
                  const isRowUpdating = updatingId === row.id_design;

                  return (
                    <tr key={row.id_design}>
                      <td className="whitespace-nowrap">
                        <div className="font-mono text-[12px] font-medium text-[var(--brand)]">
                          {row.id_design}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[var(--muted)]">
                          {formatWibDateTime(row.created_at)}
                        </div>
                      </td>
                      <td className="whitespace-nowrap font-medium text-[var(--text)]">{row.nama}</td>
                      <td className="font-mono text-[12px] text-[var(--muted)] tabular-nums whitespace-nowrap">
                        {row.nim}
                      </td>
                      <td className="whitespace-nowrap text-[var(--text)]">{row.kompartemen}</td>
                      <td className="event-cell font-medium text-[var(--text)]">{row.nama_event}</td>
                      <td className="min-w-[220px] max-w-[320px] whitespace-pre-wrap text-[12.5px] leading-relaxed text-[var(--text)] [overflow-wrap:anywhere]">
                        {row.deskripsi}
                      </td>
                      <td className="max-w-[200px]">
                        {safeRef ? (
                          <a
                            href={safeRef}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--brand)] underline underline-offset-2 [overflow-wrap:anywhere] hover:text-[var(--brand-deep)]"
                          >
                            <ExternalLink size={12} className="shrink-0" aria-hidden />
                            <span className="truncate max-w-[165px]">Buka Referensi</span>
                          </a>
                        ) : (
                          <span className="text-[12px] text-[var(--muted)]">-</span>
                        )}
                      </td>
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
                      <td className="min-w-[180px] max-w-[240px]">
                        <div className="space-y-1 text-[12px]">
                          {safeResult ? (
                            <a
                              href={safeResult}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-medium text-[#22673B] underline underline-offset-2 [overflow-wrap:anywhere]"
                            >
                              <ExternalLink size={12} className="shrink-0" aria-hidden />
                              <span className="truncate max-w-[180px]">Link Hasil</span>
                            </a>
                          ) : (
                            <span className="text-[var(--muted)]">-</span>
                          )}
                          {row.catatan_admin && (
                            <p className="whitespace-pre-wrap text-[11.5px] text-[var(--muted)] [overflow-wrap:anywhere]">
                              Catatan: {row.catatan_admin}
                            </p>
                          )}
                        </div>
                      </td>
                      <td className="whitespace-nowrap">
                        <div className="flex flex-nowrap items-center gap-1.5">
                          {row.status === 'Pending' && (
                            <PrimaryButton
                              size="sm"
                              loading={isRowUpdating}
                              onClick={() => handleQuickOnProgress(row)}
                              icon={<Play size={13} />}
                            >
                              On Progress
                            </PrimaryButton>
                          )}
                          {row.status === 'On Progress' && (
                            <PrimaryButton
                              size="sm"
                              onClick={() => setCompleteOrder(row)}
                              icon={<CircleCheck size={13} />}
                            >
                              Selesai
                            </PrimaryButton>
                          )}
                          <SecondaryButton
                            size="sm"
                            disabled={isRowUpdating}
                            onClick={() => setSelectedOrder(row)}
                            icon={<Eye size={14} />}
                          >
                            Detail
                          </SecondaryButton>
                        </div>
                      </td>
                    </tr>
                  );
                })}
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

      <DesignCompleteModal
        order={completeOrder}
        onClose={() => setCompleteOrder(null)}
        onUpdated={triggerReload}
      />
    </div>
  );
}
