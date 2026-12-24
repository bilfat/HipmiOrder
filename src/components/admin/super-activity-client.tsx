'use client';

import { useCallback, useEffect, useState } from 'react';
import { History, RefreshCw } from 'lucide-react';
import { ACTIVITY_PAGE_SIZE } from '@/lib/constants';
import { formatWibDateTime } from '@/lib/time';
import { useAutoRefresh } from '@/lib/use-auto-refresh';
import type { PaginationMeta } from '@/types/api';
import type { ActivityLogRow } from '@/types/database';
import { SecondaryButton } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { FilterSelect } from '@/components/ui/filter-select';
import { Pagination } from '@/components/ui/pagination';
import { ResponsiveTable } from '@/components/ui/responsive-table';
import { SearchInput } from '@/components/ui/search-input';
import { TableSkeleton } from '@/components/ui/skeleton';

const MODULES = ['Semua', 'DESIGN', 'BROADCAST', 'USERS', 'MASTER', 'AUTH'] as const;

export function SuperActivityClient() {
  const [items, setItems] = useState<ActivityLogRow[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    pageSize: ACTIVITY_PAGE_SIZE,
    totalItems: 0,
    totalPages: 1,
  });

  const [moduleFilter, setModuleFilter] = useState('Semua');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [page, setPage] = useState(1);

  const [initialLoading, setInitialLoading] = useState(true);
  const [fetching, setFetching] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQ(searchInput.trim());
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

  useAutoRefresh(triggerSilentReload, { intervalMs: 10_000 });

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (moduleFilter !== 'Semua') params.set('module', moduleFilter);
    if (debouncedQ) params.set('q', debouncedQ);
    params.set('page', String(page));
    params.set('limit', String(ACTIVITY_PAGE_SIZE));

    fetch(`/api/admin/super/activity?${params.toString()}`)
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!active) return;
        if (!ok || !json.success) {
          throw new Error(json.message ?? 'Gagal memuat log aktivitas.');
        }
        setItems(json.data.items);
        setPagination(json.data.pagination);
        setErrorMsg(null);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(err instanceof Error ? err.message : 'Gagal memuat log aktivitas.');
      })
      .finally(() => {
        if (!active) return;
        setInitialLoading(false);
        setFetching(false);
      });
    return () => {
      active = false;
    };
  }, [moduleFilter, debouncedQ, page, reloadTick]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="font-editorial text-[20px] sm:text-[26px] font-semibold text-[var(--text)]">
          Log Aktivitas Admin
        </h1>
        <span className="text-[11px] sm:text-[12px] text-[var(--muted)]">
          Sinkron otomatis tiap 10 detik
        </span>
      </div>

      <section className="overflow-hidden rounded-[24px] border border-[var(--border)] bg-[var(--surface-raised)] shadow-[var(--shadow-card)]">
        <div className="flex flex-col gap-2.5 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-4 sm:flex-row sm:items-center sm:px-6">
          <SearchInput
            value={searchInput}
            onChange={setSearchInput}
            placeholder="Cari email admin, ID target, atau jenis aksi..."
            ariaLabel="Cari log aktivitas"
            className="sm:flex-1"
          />
          <div className="flex items-center gap-2">
            <FilterSelect
              value={moduleFilter}
              onChange={(next) => {
                setModuleFilter(next);
                setPage(1);
              }}
              ariaLabel="Filter modul aktivitas"
              className="flex-1 sm:w-44"
              options={MODULES.map((m) => ({
                value: m,
                label: m === 'Semua' ? 'Semua Modul' : m,
              }))}
            />
            <SecondaryButton
              size="md"
              onClick={triggerReload}
              disabled={fetching}
              aria-label="Muat ulang log aktivitas"
              icon={<RefreshCw size={15} className={fetching ? 'animate-spin' : undefined} />}
            >
              <span className="hidden md:inline">Refresh</span>
            </SecondaryButton>
          </div>
        </div>

        {initialLoading ? (
          <TableSkeleton rows={6} columns={5} />
        ) : errorMsg ? (
          <ErrorState message={errorMsg} onRetry={triggerReload} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={<History size={24} />}
            title="Belum ada log aktivitas"
            description="Setiap pembaruan status, jadwal, akun, dan kompartemen akan tercatat di sini."
          />
        ) : (
          <>
            <ResponsiveTable caption="Riwayat audit aktivitas admin" tableVariant="admin-design">
              <thead>
                <tr>
                  <th scope="col">Waktu (WIB)</th>
                  <th scope="col">Admin</th>
                  <th scope="col">Modul</th>
                  <th scope="col">Target ID</th>
                  <th scope="col">Aksi</th>
                  <th scope="col">Ringkasan Perubahan</th>
                </tr>
              </thead>
              <tbody>
                {items.map((log) => (
                  <tr key={log.id_log}>
                    <td className="whitespace-nowrap text-[12px] text-[var(--muted)]">
                      {formatWibDateTime(log.timestamp)}
                    </td>
                    <td className="whitespace-nowrap font-medium text-[var(--text)]">
                      {log.email_admin ?? 'Sistem'}
                    </td>
                    <td className="whitespace-nowrap font-mono text-[12px] text-[var(--brand)]">
                      {log.module}
                    </td>
                    <td className="whitespace-nowrap font-mono text-[12px] text-[var(--text)]">
                      {log.order_id ?? '-'}
                    </td>
                    <td className="whitespace-nowrap font-medium text-[var(--text)]">
                      {log.action}
                    </td>
                    <td className="max-w-[340px] font-mono text-[11.5px] text-[var(--muted)] [overflow-wrap:anywhere]">
                      {log.new_value ? JSON.stringify(log.new_value) : '-'}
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
          </>
        )}
      </section>
    </div>
  );
}
