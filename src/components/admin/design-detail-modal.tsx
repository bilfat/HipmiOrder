'use client';

import { useId, useState, type FormEvent } from 'react';
import { formatWibDate, formatWibDateTime } from '@/lib/time';
import type { DesignStatus } from '@/lib/constants';
import type { DesignOrderRow } from '@/types/database';
import { LinkResult } from '@/components/orders/link-result';
import { OverdueBadge, StatusBadge } from '@/components/ui/badge';
import { PrimaryButton, SecondaryButton } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { useToast } from '@/components/ui/toast';

export interface AdminDesignOrder extends DesignOrderRow {
  isOverdue: boolean;
}

interface DesignDetailModalProps {
  order: AdminDesignOrder | null;
  onClose: () => void;
  onUpdated: () => void;
}

export function DesignCompleteModal({
  order,
  onClose,
  onUpdated,
}: DesignDetailModalProps) {
  if (!order) return null;
  return (
    <DesignCompleteModalInner
      key={`complete-${order.id_design}-${order.version}`}
      order={order}
      onClose={onClose}
      onUpdated={onUpdated}
    />
  );
}

function DesignCompleteModalInner({
  order,
  onClose,
  onUpdated,
}: {
  order: AdminDesignOrder;
  onClose: () => void;
  onUpdated: () => void;
}) {
  const formId = useId();
  const { showToast } = useToast();
  const [hasilDesignUrl, setHasilDesignUrl] = useState(order.hasil_design_url ?? '');
  const [catatanAdmin, setCatatanAdmin] = useState(order.catatan_admin ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/admin/mekraf/${encodeURIComponent(order.id_design)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          version: order.version,
          status: 'Selesai',
          hasilDesignUrl,
          catatanAdmin,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setErrorMsg(json.message ?? 'Gagal menyelesaikan order desain.');
        return;
      }
      showToast(`Order ${order.id_design} ditandai Selesai.`);
      onUpdated();
      onClose();
    } catch {
      setErrorMsg('Koneksi bermasalah. Silakan coba lagi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={Boolean(order)}
      onClose={onClose}
      title={`Selesaikan Order ${order.id_design}`}
      size="sm"
      preventClose={submitting}
      footer={
        <>
          <SecondaryButton onClick={onClose} disabled={submitting}>
            Batal
          </SecondaryButton>
          <PrimaryButton type="submit" form={formId} loading={submitting}>
            Simpan & Selesaikan
          </PrimaryButton>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-[12.5px]">
          <p className="font-semibold text-[var(--text)]">{order.nama_event}</p>
          <p className="text-[var(--muted)]">
            {order.nama} • {order.kompartemen}
          </p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-[13px] border border-[#9B292B]/25 bg-[#FCE7E7] px-4 py-3 text-[13px] font-medium text-[#9B292B]"
          >
            {errorMsg}
          </div>
        )}

        <div>
          <label
            htmlFor="quick-complete-hasil-url"
            className="mb-1.5 block text-[13px] font-medium text-[var(--text)]"
          >
            Link Hasil Desain (HTTPS) <span className="text-[#9B292B]">*</span>
          </label>
          <input
            id="quick-complete-hasil-url"
            type="url"
            required
            value={hasilDesignUrl}
            onChange={(e) => setHasilDesignUrl(e.target.value)}
            placeholder="https://canva.com/... atau https://drive.google.com/..."
            className="min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--surface-raised)] px-3.5 text-[14px] text-[var(--text)] focus:border-[var(--brand)] focus:outline-none"
          />
          <p className="mt-1 text-[11.5px] text-[var(--muted)]">
            Pastikan izin file sudah dibuka agar pengaju bisa mengakses hasilnya.
          </p>
        </div>

        <div>
          <label
            htmlFor="quick-complete-catatan"
            className="mb-1.5 block text-[13px] font-medium text-[var(--text)]"
          >
            Catatan Admin (Opsional)
          </label>
          <textarea
            id="quick-complete-catatan"
            rows={2}
            maxLength={2000}
            value={catatanAdmin}
            onChange={(e) => setCatatanAdmin(e.target.value)}
            placeholder="Catatan internal admin..."
            className="w-full resize-y rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--surface-raised)] p-3 text-[13.5px] text-[var(--text)] focus:border-[var(--brand)] focus:outline-none"
          />
        </div>
      </form>
    </Modal>
  );
}

function getAllowedNextStatuses(current: DesignStatus): DesignStatus[] {
  if (current === 'Pending') return ['Pending', 'On Progress'];
  if (current === 'On Progress') return ['On Progress', 'Selesai'];
  return ['Selesai'];
}

export function DesignDetailModal({ order, onClose, onUpdated }: DesignDetailModalProps) {
  if (!order) return null;
  return (
    <DesignDetailModalInner
      key={`${order.id_design}-${order.status}-${order.version}`}
      order={order}
      onClose={onClose}
      onUpdated={onUpdated}
    />
  );
}

function DesignDetailModalInner({
  order,
  onClose,
  onUpdated,
}: {
  order: AdminDesignOrder;
  onClose: () => void;
  onUpdated: () => void;
}) {
  const formId = useId();
  const { showToast } = useToast();

  const [status, setStatus] = useState<DesignStatus>(order.status);
  const [hasilDesignUrl, setHasilDesignUrl] = useState(order.hasil_design_url ?? '');
  const [catatanAdmin, setCatatanAdmin] = useState(order.catatan_admin ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const allowedStatuses = getAllowedNextStatuses(order.status);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await fetch(`/api/admin/mekraf/${encodeURIComponent(order.id_design)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          version: order.version,
          status,
          hasilDesignUrl: status === 'Selesai' ? hasilDesignUrl : order.hasil_design_url,
          catatanAdmin,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        setErrorMsg(json.message ?? 'Gagal menyimpan pembaruan.');
        return;
      }

      showToast('Perubahan order desain tersimpan.');
      onUpdated();
      onClose();
    } catch {
      setErrorMsg('Koneksi bermasalah. Silakan coba lagi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={Boolean(order)}
      onClose={onClose}
      title={`Detail Order ${order.id_design}`}
      size="lg"
      preventClose={submitting}
      footer={
        <>
          <SecondaryButton onClick={onClose} disabled={submitting}>
            Tutup
          </SecondaryButton>
          <PrimaryButton type="submit" form={formId} loading={submitting}>
            Simpan Perubahan
          </PrimaryButton>
        </>
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={order.status} />
          {order.isOverdue && <OverdueBadge />}
          <span className="text-[12px] text-[var(--muted)]">
            Diajukan {formatWibDateTime(order.created_at)}
          </span>
        </div>

        <dl className="grid grid-cols-1 gap-3 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4 text-[13px] sm:grid-cols-2">
          <div>
            <dt className="text-[11.5px] font-medium text-[var(--muted)]">Nama Pengaju</dt>
            <dd className="mt-0.5 font-semibold text-[var(--text)]">{order.nama}</dd>
          </div>
          <div>
            <dt className="text-[11.5px] font-medium text-[var(--muted)]">NIM</dt>
            <dd className="mt-0.5 font-mono text-[var(--text)] tabular-nums">{order.nim}</dd>
          </div>
          <div>
            <dt className="text-[11.5px] font-medium text-[var(--muted)]">Kompartemen</dt>
            <dd className="mt-0.5 font-medium text-[var(--text)]">{order.kompartemen}</dd>
          </div>
          <div>
            <dt className="text-[11.5px] font-medium text-[var(--muted)]">Deadline Desain</dt>
            <dd className="mt-0.5 font-semibold text-[var(--brand)]">
              {formatWibDate(order.deadline)}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-[11.5px] font-medium text-[var(--muted)]">Nama Event/Proker</dt>
            <dd className="mt-0.5 font-semibold text-[var(--text)]">{order.nama_event}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-[11.5px] font-medium text-[var(--muted)]">Link Referensi Desain</dt>
            <dd className="mt-1">
              <LinkResult
                url={order.referensi_url}
                emptyLabel="Pengaju tidak melampirkan link referensi."
              />
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-[11.5px] font-medium text-[var(--muted)]">Deskripsi / Brief</dt>
            <dd className="mt-1 whitespace-pre-wrap rounded-[12px] bg-[var(--surface-raised)] p-3 text-[13px] leading-relaxed text-[var(--text)] border border-[var(--border)] [overflow-wrap:anywhere]">
              {order.deskripsi}
            </dd>
          </div>
        </dl>

        <form id={formId} onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-[13px] border border-[#9B292B]/25 bg-[#FCE7E7] px-4 py-3 text-[13px] font-medium text-[#9B292B]"
            >
              {errorMsg}
            </div>
          )}

          <div>
            <label
              htmlFor="admin-mekraf-status"
              className="mb-1.5 block text-[13px] font-medium text-[var(--text)]"
            >
              Status Pengerjaan
            </label>
            <select
              id="admin-mekraf-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as DesignStatus)}
              className="min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--surface-raised)] px-3.5 text-[14px] text-[var(--text)] focus:border-[var(--brand)] focus:outline-none cursor-pointer"
            >
              {allowedStatuses.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          {status === 'Selesai' && (
            <div>
              <label
                htmlFor="admin-mekraf-hasil-url"
                className="mb-1.5 block text-[13px] font-medium text-[var(--text)]"
              >
                Link Hasil Desain (HTTPS) <span className="text-[#9B292B]">*</span>
              </label>
              <input
                id="admin-mekraf-hasil-url"
                type="url"
                required
                value={hasilDesignUrl}
                onChange={(e) => setHasilDesignUrl(e.target.value)}
                placeholder="https://canva.com/... atau https://drive.google.com/..."
                className="min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--surface-raised)] px-3.5 text-[14px] text-[var(--text)] focus:border-[var(--brand)] focus:outline-none"
              />
              <p className="mt-1 text-[11.5px] text-[var(--muted)]">
                Pastikan izin file sudah dibuka untuk penerima yang dituju.
              </p>
            </div>
          )}

          <div>
            <label
              htmlFor="admin-mekraf-catatan"
              className="mb-1.5 block text-[13px] font-medium text-[var(--text)]"
            >
              Catatan Internal Admin (Opsional)
            </label>
            <textarea
              id="admin-mekraf-catatan"
              rows={3}
              maxLength={2000}
              value={catatanAdmin}
              onChange={(e) => setCatatanAdmin(e.target.value)}
              placeholder="Catatan internal untuk tim Mekraf (tidak tampil ke pengaju)."
              className="min-h-[88px] w-full resize-y rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--surface-raised)] p-3 text-[14px] text-[var(--text)] focus:border-[var(--brand)] focus:outline-none"
            />
          </div>
        </form>
      </div>
    </Modal>
  );
}
