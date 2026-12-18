'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  CalendarCheck2,
  CalendarClock,
  ClipboardCheck,
  ClipboardList,
  Layers,
  Plus,
  RefreshCw,
  SearchX,
} from 'lucide-react';
import { PAGE_SIZE } from '@/lib/constants';
import { useAutoRefresh } from '@/lib/use-auto-refresh';
import type {
  PaginationMeta,
  PublicBroadcastItem,
  PublicBroadcastStats,
  PublicMeta,
  TodayBroadcastItem,
} from '@/types/api';
import { BroadcastOrderFormModal } from '@/components/forms/broadcast-order-form';
import { PrimaryButton, SecondaryButton } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Pagination } from '@/components/ui/pagination';
import { SearchInput } from '@/components/ui/search-input';
import { StatCardsSkeleton, TableSkeleton } from '@/components/ui/skeleton';
import { StatCard } from '@/components/ui/stat-card';
import { StatusTabStrip } from '@/components/ui/status-tab-strip';
import { SuccessDialog } from '@/components/ui/success-dialog';
import { BroadcastTable } from './broadcast-table';
import { OrderLookupModal } from './order-lookup';
import { TodayBroadcastQueue } from './today-broadcast-queue';

export function BroadcastDashboardClient() {
  const [meta, setMeta] = useState<PublicMeta | null>(null);
  const [stats, setStats] = useState<PublicBroadcastStats | null>(null);
  const [todayQueue, setTodayQueue] = useState<TodayBroadcastItem[]>([]);
  const [wibToday, setWibToday] = useState('');
  const [items, setItems] = useState<PublicBroadcastItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    pageSize: PAGE_SIZE,
    totalItems: 0,
    totalPages: 1,
  });

  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'Semua' | 'Antrean' | 'Review' | 'Rejected'
  >('Semua');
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

    fetch(`/api/public/broadcast?${params.toString()}`)
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!active) return;
        if (!ok || !json.success) {
          throw new Error(json.message ?? 'Gagal memuat daftar broadcast.');
        }
        setStats(json.data.stats);
        setTodayQueue(json.data.todayQueue ?? []);
        setWibToday(json.data.wibToday ?? '');
        setItems(json.data.items);
        setPagination(json.data.pagination);
        setErrorMsg(null);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(err instanceof Error ? err.message : 'Gagal memuat daftar broadcast.');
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
        <h1 className="font-editorial text-[20px] sm:text-[26px] font-semibold leading-tight text-[var(--text)]">
          Order Broadcast
        </h1>
      </div>

      {initialLoading || !stats ? (
        <StatCardsSkeleton />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <StatCard
              label="Total Pengajuan"
              value={stats.total}
              icon={<Layers size={19} />}
              tone="maroon"
            />
            <StatCard
              label="Menunggu Review"
              value={stats.review}
              icon={<ClipboardCheck size={19} />}
              tone="amber"
            />
            <StatCard
              label="Siap Kirim (ACC)"
              value={stats.antrean}
              icon={<CalendarClock size={19} />}
              tone="blue"
            />
            <StatCard
              label="Antrean Hari Ini"
              value={stats.today}
              icon={<CalendarCheck2 size={19} />}
              tone="green"
            />
          </div>

          <TodayBroadcastQueue
            wibToday={wibToday}
            items={todayQueue.map((row) => ({
              id_bc: row.id_bc,
              senderName: row.namaPengirim,
              nama_event: row.nama_event,
              jenis_bc: row.jenis_bc,
              jam_final: row.jam_final,
              status: row.status,
              urgent: row.urgent,
            }))}
          />
        </>
      )}

      <section className="overflow-hidden rounded-[24px] border border-[var(--border)] bg-[var(--surface-raised)] shadow-[var(--shadow-card)]">
        <div className="space-y-3 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-baseline gap-2.5">
              <h2 className="text-[14.5px] sm:text-[17px] font-semibold text-[var(--text)]">
                Antrean dan Daftar Pengajuan
              </h2>
              <span className="text-[11px] sm:text-[12px] text-[var(--muted)]">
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

          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <StatusTabStrip
              ariaLabel="Filter status Order Broadcast"
              value={statusFilter}
              onChange={(next) => {
                setStatusFilter(next);
                setPage(1);
              }}
              tabs={[
                { id: 'Semua', label: 'Semua', count: stats?.total },
                { id: 'Antrean', label: 'Antrean ACC', count: stats?.antrean },
                { id: 'Review', label: 'Review', count: stats?.review },
                { id: 'Rejected', label: 'Ditolak', count: stats?.rejected },
              ]}
            />
            <SecondaryButton
              size="md"
              onClick={triggerReload}
              disabled={fetching}
              aria-label="Muat ulang daftar broadcast"
              icon={
                <RefreshCw size={15} className={fetching ? 'animate-spin' : undefined} />
              }
            >
              <span className="hidden md:inline">Refresh</span>
            </SecondaryButton>
          </div>

          <SearchInput
            value={searchInput}
            onChange={setSearchInput}
            placeholder="Cari nama pengirim, NIM, event, atau ID..."
            ariaLabel="Cari pengajuan Order Broadcast"
          />
        </div>

        {initialLoading || (fetching && items.length === 0) ? (
          <TableSkeleton rows={6} columns={8} />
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
            title="Belum ada pengajuan broadcast"
            description="Ajukan broadcast event atau informasi internal agar dijadwalkan oleh admin."
            action={
              <PrimaryButton onClick={() => setFormOpen(true)} icon={<Plus size={16} />}>
                Tambah Pengajuan
              </PrimaryButton>
            }
          />
        ) : (
          <div className={fetching ? 'opacity-60 transition-opacity' : undefined}>
            <BroadcastTable items={items} onCheckDetail={() => setLookupOpen(true)} />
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

      <BroadcastOrderFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        meta={meta}
        onSuccess={handleOrderCreated}
      />

      <SuccessDialog
        open={Boolean(successId)}
        onClose={() => setSuccessId(null)}
        orderId={successId ?? ''}
        helperText="Pengajuan broadcast berstatus Menunggu Review. Setelah di-ACC atau disesuaikan jadwalnya oleh admin, kamu boleh mengirim ke grup WA sesuai jadwal final. Cek status lewat menu Cek Pengajuan dengan NIM."
      />

      <OrderLookupModal
        open={lookupOpen}
        onClose={() => setLookupOpen(false)}
        defaultTab="broadcast"
      />
    </div>
  );
}
