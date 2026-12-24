'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  CalendarCheck2,
  CalendarClock,
  Check,
  CircleX,
  ClipboardCheck,
  ClipboardList,
  ExternalLink,
  Eye,
  Layers,
  RefreshCw,
} from 'lucide-react';
import { BC_CATEGORIES, PAGE_SIZE } from '@/lib/constants';
import { formatWibDateTime } from '@/lib/time';
import { parseSafeHttpsUrl } from '@/lib/url';
import { useAutoRefresh } from '@/lib/use-auto-refresh';
import type {
  AdminTodayBroadcastItem,
  PaginationMeta,
  PublicBroadcastStats,
} from '@/types/api';
import { ScheduleDisplay } from '@/components/orders/schedule-display';
import { TodayBroadcastQueue } from '@/components/orders/today-broadcast-queue';
import { OverdueBadge, StatusBadge, UrgentBadge } from '@/components/ui/badge';
import { DangerButton, PrimaryButton, SecondaryButton } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { FilterSelect } from '@/components/ui/filter-select';
import { Pagination } from '@/components/ui/pagination';
import { ResponsiveTable } from '@/components/ui/responsive-table';
import { SearchInput } from '@/components/ui/search-input';
import { StatCardsSkeleton, TableSkeleton } from '@/components/ui/skeleton';
import { StatCard } from '@/components/ui/stat-card';
import { StatusTabStrip } from '@/components/ui/status-tab-strip';
import { useToast } from '@/components/ui/toast';
import { BroadcastDetailModal, type AdminBroadcastOrder } from './broadcast-detail-modal';

type BroadcastTab = 'all' | 'review' | 'antrean' | 'riwayat';

export function AdminBroadcastClient() {
  const { showToast } = useToast();
  const [tab, setTab] = useState<BroadcastTab>('all');
  const [stats, setStats] = useState<PublicBroadcastStats | null>(null);
  const [todayQueue, setTodayQueue] = useState<AdminTodayBroadcastItem[]>([]);
  const [wibToday, setWibToday] = useState('');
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
  const [page, setPage] = useState(1);

  const [initialLoading, setInitialLoading] = useState(true);
  const [fetching, setFetching] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [modalState, setModalState] = useState<{
    order: AdminBroadcastOrder;
    mode: 'view' | 'reschedule' | 'reject';
  } | null>(null);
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
    paused: Boolean(modalState) || Boolean(updatingId),
  });

  const handleQuickAcc = async (row: AdminBroadcastOrder) => {
    const prevItems = items;
    const prevStats = stats;
    setUpdatingId(row.id_bc);
    setItems((curr) =>
      curr.map((item) =>
        item.id_bc === row.id_bc
          ? {
              ...item,
              status: 'ACC',
              tanggal_final: row.tanggal_request,
              jam_final: row.jam_request,
              version: item.version + 1,
            }
          : item
      )
    );
    if (stats) {
      setStats({
        ...stats,
        review: Math.max(0, stats.review - 1),
        antrean: stats.antrean + 1,
      });
    }

    try {
      const res = await fetch(`/api/admin/broadcast/${encodeURIComponent(row.id_bc)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          version: row.version,
          action: 'ACC',
          tanggalFinal: null,
          jamFinal: null,
          pesanKePengaju: null,
          catatanAdmin: row.catatan_admin,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setItems(prevItems);
        setStats(prevStats);
        showToast(json.message ?? 'Gagal menyetujui jadwal broadcast.', 'error');
        if (json.code === 'SLOT_CONFLICT') {
          setModalState({ order: row, mode: 'reschedule' });
        }
        return;
      }
      showToast(`Order ${row.id_bc} disetujui (ACC). Pengaju boleh mengirim sesuai jadwal final.`);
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
    params.set('tab', tab);
    if (debouncedQuery) params.set('q', debouncedQuery);
    if (jenisFilter !== 'Semua') params.set('jenisBc', jenisFilter);
    if (urgentFilter !== 'Semua') params.set('urgent', urgentFilter);
    params.set('page', String(page));

    fetch(`/api/admin/broadcast?${params.toString()}`)
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!active) return;
        if (!ok || !json.success) {
          throw new Error(json.message ?? 'Gagal memuat data admin Broadcast.');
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
  }, [tab, debouncedQuery, jenisFilter, urgentFilter, page, reloadTick]);

  const switchTab = (next: BroadcastTab) => {
    setTab(next);
    setPage(1);
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="font-editorial text-[20px] sm:text-[26px] font-semibold leading-tight text-[var(--text)]">
          Admin Broadcast
        </h1>
        <span className="text-[11px] sm:text-[12px] text-[var(--muted)]">
          Sinkron otomatis tiap 10 detik
        </span>
      </div>

      {initialLoading || !stats ? (
        <StatCardsSkeleton />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <StatCard label="Total Pengajuan" value={stats.total} icon={<Layers size={19} />} tone="maroon" />
            <StatCard label="Perlu Review" value={stats.review} icon={<ClipboardCheck size={19} />} tone="amber" />
            <StatCard label="Siap Kirim (ACC)" value={stats.antrean} icon={<CalendarClock size={19} />} tone="blue" />
            <StatCard label="Antrean Hari Ini" value={stats.today} icon={<CalendarCheck2 size={19} />} tone="green" />
          </div>

          <TodayBroadcastQueue
            wibToday={wibToday}
            showNim
            items={todayQueue.map((row) => ({
              id_bc: row.id_bc,
              senderName: row.nama_pengirim,
              nim: row.nim,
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
            <StatusTabStrip
              ariaLabel="Kelompok status broadcast"
              value={tab}
              onChange={switchTab}
              tabs={[
                { id: 'all', label: 'Semua', count: stats?.total },
                { id: 'review', label: 'Perlu Review', count: stats?.review },
                { id: 'antrean', label: 'Antrean ACC', count: stats?.antrean },
                { id: 'riwayat', label: 'Ditolak', count: stats?.rejected },
              ]}
            />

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
                  <th scope="col">ID &amp; Diajukan</th>
                  <th scope="col">Pengirim</th>
                  <th scope="col">NIM</th>
                  <th scope="col">Event/Proker</th>
                  <th scope="col">Jenis</th>
                  <th scope="col">Link Poster</th>
                  <th scope="col">Jadwal Usulan</th>
                  <th scope="col">Jadwal Final</th>
                  <th scope="col">Status &amp; Catatan</th>
                  <th scope="col">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {items.map((row) => {
                  const safePoster = row.poster_url ? parseSafeHttpsUrl(row.poster_url) : null;
                  const isRowUpdating = updatingId === row.id_bc;
                  const isRejected = row.status === 'Rejected';

                  return (
                    <tr key={row.id_bc}>
                      <td className="whitespace-nowrap">
                        <div className="font-mono text-[12px] font-medium text-[var(--brand)]">
                          {row.id_bc}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[var(--muted)]">
                          {formatWibDateTime(row.created_at)}
                        </div>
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
                      <td className="max-w-[180px]">
                        {safePoster ? (
                          <a
                            href={safePoster}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--brand)] underline underline-offset-2 [overflow-wrap:anywhere] hover:text-[var(--brand-deep)]"
                          >
                            <ExternalLink size={12} className="shrink-0" aria-hidden />
                            <span className="truncate max-w-[145px]">Lihat Poster</span>
                          </a>
                        ) : (
                          <span className="text-[12px] text-[var(--muted)]">-</span>
                        )}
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
                      <td className="min-w-[160px] max-w-[230px]">
                        <div className="space-y-1">
                          <StatusBadge status={row.status} publicLabel />
                          {row.pesan_ke_pengaju && (
                            <p className="whitespace-pre-wrap text-[11.5px] text-[var(--muted)] [overflow-wrap:anywhere]">
                              Pesan: {row.pesan_ke_pengaju}
                            </p>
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
                          {row.status === 'Review' && (
                            <PrimaryButton
                              size="sm"
                              loading={isRowUpdating}
                              onClick={() => handleQuickAcc(row)}
                              icon={<Check size={13} />}
                            >
                              ACC
                            </PrimaryButton>
                          )}
                          {!isRejected && (
                            <SecondaryButton
                              size="sm"
                              disabled={isRowUpdating}
                              onClick={() => setModalState({ order: row, mode: 'reschedule' })}
                              icon={<CalendarClock size={13} />}
                            >
                              Reschedule
                            </SecondaryButton>
                          )}
                          {row.status === 'Review' && (
                            <DangerButton
                              size="sm"
                              disabled={isRowUpdating}
                              onClick={() => setModalState({ order: row, mode: 'reject' })}
                              icon={<CircleX size={13} />}
                            >
                              Tolak
                            </DangerButton>
                          )}
                          <SecondaryButton
                            size="sm"
                            disabled={isRowUpdating}
                            onClick={() => setModalState({ order: row, mode: 'view' })}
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

      <BroadcastDetailModal
        order={modalState?.order ?? null}
        initialMode={modalState?.mode ?? 'view'}
        onClose={() => setModalState(null)}
        onUpdated={triggerReload}
      />
    </div>
  );
}
