'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  CalendarClock,
  Check,
  CircleX,
  ClipboardCheck,
  ClipboardList,
  Copy,
  ExternalLink,
  Eye,
  Layers,
  RefreshCw,
  Send,
} from 'lucide-react';
import { BC_CATEGORIES, PAGE_SIZE } from '@/lib/constants';
import { formatWibDateTime } from '@/lib/time';
import { parseSafeHttpsUrl } from '@/lib/url';
import { useAutoRefresh } from '@/lib/use-auto-refresh';
import type { PaginationMeta, PublicBroadcastStats } from '@/types/api';
import { ScheduleDisplay } from '@/components/orders/schedule-display';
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
import { useToast } from '@/components/ui/toast';
import { BroadcastDetailModal, type AdminBroadcastOrder } from './broadcast-detail-modal';

type BroadcastTab = 'review' | 'antrean' | 'riwayat';

export function AdminBroadcastClient() {
  const { showToast } = useToast();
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
  const [modalState, setModalState] = useState<{
    order: AdminBroadcastOrder;
    mode: 'view' | 'reschedule' | 'reject';
  } | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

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

  const handleCopyBc = async (row: AdminBroadcastOrder) => {
    try {
      await navigator.clipboard.writeText(row.isi_bc);
      setCopiedId(row.id_bc);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      showToast('Gagal menyalin isi broadcast.', 'error');
    }
  };

  const handleQuickAction = async (row: AdminBroadcastOrder, action: 'ACC' | 'Published') => {
    setUpdatingId(row.id_bc);
    try {
      const res = await fetch(`/api/admin/broadcast/${encodeURIComponent(row.id_bc)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          version: row.version,
          action,
          tanggalFinal: null,
          jamFinal: null,
          pesanKePengaju: null,
          catatanAdmin: row.catatan_admin,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        showToast(json.message ?? 'Gagal memperbarui status broadcast.', 'error');
        if (action === 'ACC' && json.code === 'SLOT_CONFLICT') {
          setModalState({ order: row, mode: 'reschedule' });
        }
        return;
      }
      showToast(`Order ${row.id_bc} berhasil diperbarui (${action}).`);
      triggerReload();
    } catch {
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
                  <th scope="col">ID &amp; Diajukan</th>
                  <th scope="col">Pengirim</th>
                  <th scope="col">NIM</th>
                  <th scope="col">Event/Proker</th>
                  <th scope="col">Jenis</th>
                  <th scope="col">Isi Broadcast</th>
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
                  const isTerminal = row.status === 'Published' || row.status === 'Rejected';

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
                      <td className="min-w-[240px] max-w-[340px]">
                        <div className="space-y-1.5">
                          <p className="whitespace-pre-wrap text-[12.5px] leading-relaxed text-[var(--text)] [overflow-wrap:anywhere]">
                            {row.isi_bc}
                          </p>
                          <button
                            type="button"
                            onClick={() => handleCopyBc(row)}
                            className="inline-flex min-h-8 items-center gap-1 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[11.5px] font-medium text-[var(--text)] hover:bg-[var(--brand-soft)] hover:text-[var(--brand)] cursor-pointer"
                          >
                            {copiedId === row.id_bc ? (
                              <>
                                <Check size={12} aria-hidden />
                                <span>Tersalin</span>
                              </>
                            ) : (
                              <>
                                <Copy size={12} aria-hidden />
                                <span>Salin Isi</span>
                              </>
                            )}
                          </button>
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
                          <StatusBadge status={row.status} />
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
                        <div className="flex flex-wrap items-center gap-1.5">
                          {row.status === 'Review' && (
                            <PrimaryButton
                              size="sm"
                              loading={isRowUpdating}
                              onClick={() => handleQuickAction(row, 'ACC')}
                              icon={<Check size={13} />}
                            >
                              ACC
                            </PrimaryButton>
                          )}
                          {(row.status === 'ACC' || row.status === 'Reschedule') && (
                            <PrimaryButton
                              size="sm"
                              loading={isRowUpdating}
                              onClick={() => handleQuickAction(row, 'Published')}
                              icon={<Send size={13} />}
                            >
                              Published
                            </PrimaryButton>
                          )}
                          {!isTerminal && (
                            <>
                              <SecondaryButton
                                size="sm"
                                disabled={isRowUpdating}
                                onClick={() => setModalState({ order: row, mode: 'reschedule' })}
                                icon={<CalendarClock size={13} />}
                              >
                                Reschedule
                              </SecondaryButton>
                              <DangerButton
                                size="sm"
                                disabled={isRowUpdating}
                                onClick={() => setModalState({ order: row, mode: 'reject' })}
                                icon={<CircleX size={13} />}
                              >
                                Tolak
                              </DangerButton>
                            </>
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
