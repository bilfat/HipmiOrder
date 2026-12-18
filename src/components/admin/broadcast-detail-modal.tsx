'use client';

import { useState } from 'react';
import { CalendarClock, Check, CircleX, Copy, Send } from 'lucide-react';
import { BC_SLOT_LABELS, BC_TIME_SLOTS, type BcTimeSlot } from '@/lib/constants';
import { formatWibDateTime } from '@/lib/time';
import type { BcOrderRow } from '@/types/database';
import { LinkResult } from '@/components/orders/link-result';
import { ScheduleDisplay } from '@/components/orders/schedule-display';
import { OverdueBadge, StatusBadge, UrgentBadge } from '@/components/ui/badge';
import {
  DangerButton,
  PrimaryButton,
  SecondaryButton,
} from '@/components/ui/button';
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog';
import { Modal } from '@/components/ui/modal';
import { useToast } from '@/components/ui/toast';

export interface AdminBroadcastOrder extends BcOrderRow {
  isPastDue: boolean;
}

interface BroadcastDetailModalProps {
  order: AdminBroadcastOrder | null;
  initialMode?: 'view' | 'reschedule' | 'reject';
  onClose: () => void;
  onUpdated: () => void;
}

export function BroadcastDetailModal({
  order,
  initialMode = 'view',
  onClose,
  onUpdated,
}: BroadcastDetailModalProps) {
  if (!order) return null;
  return (
    <BroadcastDetailModalInner
      key={`${order.id_bc}-${order.status}-${order.version}-${initialMode}`}
      order={order}
      initialMode={initialMode}
      onClose={onClose}
      onUpdated={onUpdated}
    />
  );
}

function BroadcastDetailModalInner({
  order,
  initialMode,
  onClose,
  onUpdated,
}: {
  order: AdminBroadcastOrder;
  initialMode: 'view' | 'reschedule' | 'reject';
  onClose: () => void;
  onUpdated: () => void;
}) {
  const { showToast } = useToast();

  const [copiedText, setCopiedText] = useState(false);
  const [mode, setMode] = useState<'view' | 'reschedule' | 'reject'>(initialMode);
  const [confirmAction, setConfirmAction] = useState<'ACC' | 'Published' | 'Rejected' | null>(null);

  const [tanggalFinal, setTanggalFinal] = useState(order.tanggal_final ?? order.tanggal_request);
  const [jamFinal, setJamFinal] = useState<BcTimeSlot>(order.jam_final ?? order.jam_request);
  const [pesanKePengaju, setPesanKePengaju] = useState(order.pesan_ke_pengaju ?? '');
  const [catatanAdmin, setCatatanAdmin] = useState(order.catatan_admin ?? '');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleCopyBroadcast = async () => {
    try {
      await navigator.clipboard.writeText(order.isi_bc);
      setCopiedText(true);
      window.setTimeout(() => setCopiedText(false), 1800);
    } catch {
      showToast('Gagal menyalin teks ke clipboard.', 'error');
    }
  };

  const submitDecision = async (action: 'ACC' | 'Reschedule' | 'Rejected' | 'Published') => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/admin/broadcast/${encodeURIComponent(order.id_bc)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          version: order.version,
          action,
          tanggalFinal: action === 'Reschedule' ? tanggalFinal : null,
          jamFinal: action === 'Reschedule' ? jamFinal : null,
          pesanKePengaju:
            action === 'Reschedule' || action === 'Rejected' ? pesanKePengaju : null,
          catatanAdmin,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        setErrorMsg(json.message ?? 'Gagal menyimpan keputusan broadcast.');
        setConfirmAction(null);
        return;
      }

      showToast(`Order broadcast berhasil diperbarui (${action}).`);
      setConfirmAction(null);
      onUpdated();
      onClose();
    } catch {
      setErrorMsg('Koneksi bermasalah. Silakan coba lagi.');
      setConfirmAction(null);
    } finally {
      setSubmitting(false);
    }
  };

  const isTerminal = order.status === 'Published' || order.status === 'Rejected';
  const canAcc = order.status === 'Review';
  const canPublish = order.status === 'ACC' || order.status === 'Reschedule';

  return (
    <>
      <Modal
        open={Boolean(order) && !confirmAction}
        onClose={onClose}
        title={`Detail Broadcast ${order.id_bc}`}
        size="lg"
        preventClose={submitting}
        footer={
          <SecondaryButton onClick={onClose} disabled={submitting}>
            Tutup
          </SecondaryButton>
        }
      >
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={order.status} />
            {order.urgent && <UrgentBadge />}
            {order.isPastDue && <OverdueBadge label="Jadwal terlewat" />}
            <span className="text-[12px] text-[var(--muted)]">
              Diajukan {formatWibDateTime(order.created_at)}
            </span>
          </div>

          <dl className="grid grid-cols-1 gap-3 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4 text-[13px] sm:grid-cols-2">
            <div>
              <dt className="text-[11.5px] font-medium text-[var(--muted)]">Pengirim</dt>
              <dd className="mt-0.5 font-semibold text-[var(--text)]">{order.nama_pengirim}</dd>
            </div>
            <div>
              <dt className="text-[11.5px] font-medium text-[var(--muted)]">NIM</dt>
              <dd className="mt-0.5 font-mono text-[var(--text)] tabular-nums">{order.nim}</dd>
            </div>
            <div>
              <dt className="text-[11.5px] font-medium text-[var(--muted)]">Event/Proker</dt>
              <dd className="mt-0.5 font-semibold text-[var(--text)]">{order.nama_event}</dd>
            </div>
            <div>
              <dt className="text-[11.5px] font-medium text-[var(--muted)]">Jenis Broadcast</dt>
              <dd className="mt-0.5 text-[var(--text)]">{order.jenis_bc}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-[11.5px] font-medium text-[var(--muted)]">
                Jadwal Pengajuan vs Jadwal Final
              </dt>
              <dd className="mt-1">
                <ScheduleDisplay
                  status={order.status}
                  tanggalRequest={order.tanggal_request}
                  jamRequest={order.jam_request}
                  tanggalFinal={order.tanggal_final}
                  jamFinal={order.jam_final}
                />
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-[11.5px] font-medium text-[var(--muted)]">Link Poster Event</dt>
              <dd className="mt-1">
                <LinkResult
                  url={order.poster_url}
                  emptyLabel="Pengaju tidak melampirkan link poster."
                />
              </dd>
            </div>
            <div className="sm:col-span-2">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <dt className="text-[11.5px] font-medium text-[var(--muted)]">
                  Isi Broadcast
                </dt>
                <SecondaryButton
                  size="sm"
                  onClick={handleCopyBroadcast}
                  icon={copiedText ? <Check size={14} /> : <Copy size={14} />}
                >
                  {copiedText ? 'Tersalin' : 'Salin Isi Broadcast'}
                </SecondaryButton>
              </div>
              <dd className="whitespace-pre-wrap rounded-[12px] border border-[var(--border)] bg-[var(--surface-raised)] p-3.5 text-[13px] leading-relaxed text-[var(--text)] [overflow-wrap:anywhere]">
                {order.isi_bc}
              </dd>
            </div>
            {order.pesan_ke_pengaju && (
              <div className="sm:col-span-2">
                <dt className="text-[11.5px] font-medium text-[var(--muted)]">
                  Alasan / Pesan ke Pengaju
                </dt>
                <dd className="mt-0.5 text-[13px] text-[var(--text)]">
                  {order.pesan_ke_pengaju}
                </dd>
              </div>
            )}
          </dl>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-[13px] border border-[#9B292B]/25 bg-[#FCE7E7] px-4 py-3 text-[13px] font-medium text-[#9B292B]"
            >
              {errorMsg}
            </div>
          )}

          {!isTerminal && (
            <div className="space-y-4 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4">
              <div>
                <label
                  htmlFor="admin-bc-catatan"
                  className="mb-1.5 block text-[13px] font-medium text-[var(--text)]"
                >
                  Catatan Internal Admin (Opsional)
                </label>
                <textarea
                  id="admin-bc-catatan"
                  rows={2}
                  maxLength={2000}
                  value={catatanAdmin}
                  onChange={(e) => setCatatanAdmin(e.target.value)}
                  placeholder="Catatan internal admin broadcast..."
                  className="w-full resize-y rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--surface-raised)] p-3 text-[13.5px] text-[var(--text)] focus:border-[var(--brand)] focus:outline-none"
                />
              </div>

              {mode === 'view' && (
                <div className="flex flex-wrap items-center gap-2.5">
                  {canAcc && (
                    <PrimaryButton
                      onClick={() => setConfirmAction('ACC')}
                      icon={<Check size={16} />}
                    >
                      ACC
                    </PrimaryButton>
                  )}
                  {canPublish && (
                    <PrimaryButton
                      onClick={() => setConfirmAction('Published')}
                      icon={<Send size={16} />}
                    >
                      Tandai Published
                    </PrimaryButton>
                  )}
                  <SecondaryButton
                    onClick={() => {
                      setErrorMsg(null);
                      setMode('reschedule');
                    }}
                    icon={<CalendarClock size={16} />}
                  >
                    Atur Ulang Jadwal
                  </SecondaryButton>
                  <DangerButton
                    onClick={() => {
                      setErrorMsg(null);
                      setMode('reject');
                    }}
                    icon={<CircleX size={16} />}
                  >
                    Tolak
                  </DangerButton>
                </div>
              )}

              {mode === 'reschedule' && (
                <div className="space-y-3 border-t border-[var(--border)] pt-4">
                  <h3 className="text-[14px] font-semibold text-[var(--text)]">
                    Penyesuaian Jadwal (Reschedule)
                  </h3>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="reschedule-date"
                        className="mb-1 block text-[12.5px] font-medium text-[var(--text)]"
                      >
                        Tanggal Jadwal Baru (WIB)
                      </label>
                      <input
                        id="reschedule-date"
                        type="date"
                        value={tanggalFinal}
                        onChange={(e) => setTanggalFinal(e.target.value)}
                        className="min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--surface-raised)] px-3 text-[14px] text-[var(--text)] focus:border-[var(--brand)] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="reschedule-slot"
                        className="mb-1 block text-[12.5px] font-medium text-[var(--text)]"
                      >
                        Jam Jadwal Baru (WIB)
                      </label>
                      <select
                        id="reschedule-slot"
                        value={jamFinal}
                        onChange={(e) => setJamFinal(e.target.value as BcTimeSlot)}
                        className="min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--surface-raised)] px-3 text-[14px] text-[var(--text)] focus:border-[var(--brand)] focus:outline-none cursor-pointer"
                      >
                        {BC_TIME_SLOTS.map((slot) => (
                          <option key={slot} value={slot}>
                            {BC_SLOT_LABELS[slot]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor="reschedule-reason"
                      className="mb-1 block text-[12.5px] font-medium text-[var(--text)]"
                    >
                      Alasan Penyesuaian (Tampil ke Pengaju) <span className="text-[#9B292B]">*</span>
                    </label>
                    <textarea
                      id="reschedule-reason"
                      rows={2}
                      required
                      value={pesanKePengaju}
                      onChange={(e) => setPesanKePengaju(e.target.value)}
                      placeholder="Contoh: Slot 09.00 WIB sudah terisi, dialihkan ke 12.00 WIB."
                      className="w-full resize-y rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--surface-raised)] p-3 text-[13.5px] text-[var(--text)] focus:border-[var(--brand)] focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <PrimaryButton
                      loading={submitting}
                      onClick={() => submitDecision('Reschedule')}
                    >
                      Simpan Jadwal Baru
                    </PrimaryButton>
                    <SecondaryButton
                      disabled={submitting}
                      onClick={() => setMode('view')}
                    >
                      Kembali
                    </SecondaryButton>
                  </div>
                </div>
              )}

              {mode === 'reject' && (
                <div className="space-y-3 border-t border-[var(--border)] pt-4">
                  <h3 className="text-[14px] font-semibold text-[#9B292B]">
                    Penolakan Total Broadcast
                  </h3>
                  <div>
                    <label
                      htmlFor="reject-reason"
                      className="mb-1 block text-[12.5px] font-medium text-[var(--text)]"
                    >
                      Alasan Penolakan (Tampil ke Pengaju) <span className="text-[#9B292B]">*</span>
                    </label>
                    <textarea
                      id="reject-reason"
                      rows={2}
                      required
                      value={pesanKePengaju}
                      onChange={(e) => setPesanKePengaju(e.target.value)}
                      placeholder="Jelaskan mengapa pengajuan broadcast tidak dapat dipublikasikan."
                      className="w-full resize-y rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--surface-raised)] p-3 text-[13.5px] text-[var(--text)] focus:border-[var(--brand)] focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <DangerButton
                      loading={submitting}
                      onClick={() => setConfirmAction('Rejected')}
                    >
                      Konfirmasi Tolak
                    </DangerButton>
                    <SecondaryButton
                      disabled={submitting}
                      onClick={() => setMode('view')}
                    >
                      Kembali
                    </SecondaryButton>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </Modal>

      <ConfirmationDialog
        open={confirmAction === 'ACC'}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => submitDecision('ACC')}
        loading={submitting}
        title="Setujui Jadwal Broadcast?"
        description={`Order ${order.id_bc} akan disetujui sesuai jadwal usulan (${formatWibDateTime(
          order.tanggal_request,
          order.jam_request
        )}) dan dikunci dalam antrean.`}
        confirmLabel="Ya, ACC"
      />

      <ConfirmationDialog
        open={confirmAction === 'Published'}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => submitDecision('Published')}
        loading={submitting}
        title="Tandai Sudah Dipublikasikan?"
        description={`Pastikan isi broadcast ${order.id_bc} sudah benar-benar dikirim manual ke grup tujuan. Status Published tidak dapat dikembalikan.`}
        confirmLabel="Ya, Tandai Published"
      />

      <ConfirmationDialog
        open={confirmAction === 'Rejected'}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => submitDecision('Rejected')}
        loading={submitting}
        tone="danger"
        title="Tolak Pengajuan Broadcast?"
        description={`Order ${order.id_bc} akan ditolak permanen dan tidak masuk antrean publikasi.`}
        confirmLabel="Ya, Tolak Order"
      />
    </>
  );
}
