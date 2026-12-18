'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  CircleCheck,
  CircleDashed,
  ClipboardList,
  Clock3,
  Layers,
  Plus,
  RefreshCw,
  SearchX,
} from 'lucide-react';
import { DESIGN_STATUSES, PAGE_SIZE } from '@/lib/constants';
import { useAutoRefresh } from '@/lib/use-auto-refresh';
import type {
  PaginationMeta,
  PublicMekrafItem,
  PublicMekrafStats,
  PublicMeta,
} from '@/types/api';
import { DesignOrderFormModal } from '@/components/forms/design-order-form';
import { PrimaryButton, SecondaryButton } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { FilterSelect } from '@/components/ui/filter-select';
import { Pagination } from '@/components/ui/pagination';
import { SearchInput } from '@/components/ui/search-input';
import { StatCardsSkeleton, TableSkeleton } from '@/components/ui/skeleton';
import { StatCard } from '@/components/ui/stat-card';
import { SuccessDialog } from '@/components/ui/success-dialog';
import { DesignTable } from './design-table';
import { OrderLookupModal } from './order-lookup';

export function MekrafDashboardClient() {
  const [meta, setMeta] = useState<PublicMeta | null>(null);
  const [stats, setStats] = useState<PublicMekrafStats | null>(null);
  const [items, setItems] = useState<PublicMekrafItem[]>([]);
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

  const [formOpen, setFormOpen] = useState(false);
  const [successId, setSuccessId] = useState<string | null>(null);
  const [lookupOpen, setLookupOpen] = useState(false);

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
    paused: formOpen || Boolean(successId) || lookupOpen,
  });

  useEffect(() => {
    let active = true;
    fetch('/api/public/meta')
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (active && ok && json.success) {
          setMeta(json.data);
        }
      })
      .catch(() => {
        // Non-fatal
      });
    return () => {
      active = false;
    };
  }, [reloadTick]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (debouncedQuery) params.set('q', debouncedQuery);
    if (statusFilter !== 'Semua') params.set('status', statusFilter);
    params.set('page', String(page));

    fetch(`/api/public/mekraf?${params.toString()}`)
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!active) return;
        if (!ok || !json.success) {
          throw new Error(json.message ?? 'Gagal memuat daftar pengajuan.');
        }
        setStats(json.data.stats);
        setItems(json.data.items);
        setPagination(json.data.pagination);
        setErrorMsg(null);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(err instanceof Error ? err.message : 'Gagal memuat daftar pengajuan.');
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

  const handleOrderCreated = (createdId: string) => {
    setFormOpen(false);
    window.setTimeout(() => {
      setSuccessId(createdId);
    }, 170);
    setPage(1);
    triggerReload();
  };

  const isFiltered = Boolean(debouncedQuery || statusFilter !== 'Semua');

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-editorial text-[24px] sm:text-[28px] font-semibold leading-tight text-[var(--text)]">
          Order Mekraf
        </h1>
      </div>

      {initialLoading || !stats ? (
        <StatCardsSkeleton />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <StatCard
            label="Total Pengajuan"
            value={stats.total}
            icon={<Layers size={19} />}
            tone="maroon"
          />
          <StatCard
            label="Pending"
            value={stats.pending}
            icon={<Clock3 size={19} />}
            tone="amber"
          />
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
            <div className="flex flex-wrap items-baseline gap-2.5">
              <h2 className="text-[16px] sm:text-[17px] font-semibold text-[var(--text)]">
                Daftar Pengajuan
              </h2>
              <span className="text-[12px] text-[var(--muted)]">
                Sinkron otomatis tiap 10 detik
              </span>
            </div>
            <PrimaryButton
              onClick={() => setFormOpen(true)}
              icon={<Plus size={16} />}
              className="w-full sm:w-auto"
            >
              Tambah Pengajuan
            </PrimaryButton>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <SearchInput
              value={searchInput}
              onChange={setSearchInput}
              placeholder="Cari nama pengaju, NIM, nama event, atau ID..."
              ariaLabel="Cari pengajuan Order Mekraf"
              className="sm:flex-1"
            />
            <div className="flex items-center gap-2">
              <FilterSelect
                value={statusFilter}
                onChange={(next) => {
                  setStatusFilter(next);
                  setPage(1);
                }}
                ariaLabel="Filter status Order Mekraf"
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
                aria-label="Muat ulang daftar pengajuan"
                icon={
                  <RefreshCw size={15} className={fetching ? 'animate-spin' : undefined} />
                }
              >
                <span className="hidden md:inline">Refresh</span>
              </SecondaryButton>
            </div>
          </div>
        </div>

        {initialLoading || (fetching && items.length === 0) ? (
          <TableSkeleton rows={6} columns={6} />
        ) : errorMsg ? (
          <ErrorState message={errorMsg} onRetry={triggerReload} />
        ) : items.length === 0 && isFiltered ? (
          <EmptyState
            icon={<SearchX size={24} />}
            title="Pengajuan tidak ditemukan"
            description="Coba ubah kata kunci pencarian atau reset filter status."
            action={
              <SecondaryButton
                onClick={() => {
                  setSearchInput('');
                  setDebouncedQuery('');
                  setStatusFilter('Semua');
                  setPage(1);
                }}
              >
                Reset Filter
              </SecondaryButton>
            }
          />
        ) : items.length === 0 ? (
          <EmptyState
            icon={<ClipboardList size={24} />}
            title="Belum ada pengajuan desain"
            description="Buat pengajuan pertama agar tim Mekraf bisa langsung memproses kebutuhan desainmu."
            action={
              <PrimaryButton onClick={() => setFormOpen(true)} icon={<Plus size={16} />}>
                Tambah Pengajuan
              </PrimaryButton>
            }
          />
        ) : (
          <div className={fetching ? 'opacity-60 transition-opacity' : undefined}>
            <DesignTable items={items} onCheckResult={() => setLookupOpen(true)} />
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

      <DesignOrderFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        meta={meta}
        onSuccess={handleOrderCreated}
      />

      <SuccessDialog
        open={Boolean(successId)}
        onClose={() => setSuccessId(null)}
        orderId={successId ?? ''}
        helperText="Pengajuan desain masuk status Pending. Gunakan menu Cek Pengajuan dan masukkan NIM kamu untuk memantau progres serta membuka link hasil desain setelah selesai."
      />

      <OrderLookupModal
        open={lookupOpen}
        onClose={() => setLookupOpen(false)}
        defaultTab="mekraf"
      />
    </div>
  );
}
