'use client';

import { useId, useRef, useState, type FormEvent } from 'react';
import { Link2 } from 'lucide-react';
import type { PublicMeta } from '@/types/api';
import { PrimaryButton, SecondaryButton } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';

interface DesignOrderFormModalProps {
  open: boolean;
  onClose: () => void;
  meta: PublicMeta | null;
  onSuccess: (orderId: string) => void;
}

function makeIdempotencyKey() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function DesignOrderFormModal({
  open,
  onClose,
  meta,
  onSuccess,
}: DesignOrderFormModalProps) {
  const formId = useId();
  const idempotencyRef = useRef<string>(makeIdempotencyKey());

  const [nama, setNama] = useState('');
  const [nim, setNim] = useState('');
  const [kompartemenId, setKompartemenId] = useState('');
  const [namaEvent, setNamaEvent] = useState('');
  const [deadline, setDeadline] = useState('');
  const [referensiUrl, setReferensiUrl] = useState('');
  const [deskripsi, setDeskripsi] = useState('');
  const [website, setWebsite] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const effectiveKompartemenId = kompartemenId || meta?.kompartemen[0]?.id || '';
  const effectiveDeadline = deadline || meta?.wibToday || '';

  const resetForm = () => {
    idempotencyRef.current = makeIdempotencyKey();
    setNama('');
    setNim('');
    setKompartemenId('');
    setNamaEvent('');
    setDeadline('');
    setReferensiUrl('');
    setDeskripsi('');
    setWebsite('');
    setServerError(null);
    setFieldErrors({});
  };

  const handleClose = () => {
    setServerError(null);
    setFieldErrors({});
    onClose();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setServerError(null);
    setFieldErrors({});

    try {
      const res = await fetch('/api/public/mekraf', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': idempotencyRef.current,
        },
        body: JSON.stringify({
          nama,
          nim,
          kompartemenId: effectiveKompartemenId,
          namaEvent,
          deadline: effectiveDeadline,
          referensiUrl,
          deskripsi,
          website,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        setServerError(json.message ?? 'Gagal mengirim pengajuan.');
        if (json.fieldErrors) {
          setFieldErrors(json.fieldErrors);
        }
        return;
      }

      const createdId = json.data?.id as string;
      resetForm();
      onSuccess(createdId);
    } catch {
      setServerError('Koneksi bermasalah. Silakan coba kirim ulang.');
    } finally {
      setSubmitting(false);
    }
  };

  const loadingMeta = meta === null;
  const noActiveCompartments = meta !== null && meta.kompartemen.length === 0;

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Tambah Pengajuan Desain"
      size="md"
      preventClose={submitting}
      footer={
        <>
          <SecondaryButton onClick={handleClose} disabled={submitting}>
            Batal
          </SecondaryButton>
          <PrimaryButton
            type="submit"
            form={formId}
            loading={submitting}
            disabled={loadingMeta || noActiveCompartments}
          >
            Kirim Pengajuan
          </PrimaryButton>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-4">
        {loadingMeta && (
          <div className="rounded-[13px] border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-3 text-[13px] text-[var(--muted)]">
            Memuat daftar kompartemen aktif...
          </div>
        )}
        {noActiveCompartments && (
          <div className="rounded-[13px] border border-[#9B292B]/25 bg-[#FCE7E7] px-4 py-3 text-[13px] text-[#9B292B]">
            Form pengajuan sedang tidak tersedia karena master kompartemen aktif kosong. Hubungi
            Super Admin.
          </div>
        )}

        {serverError && (
          <div
            role="alert"
            className="rounded-[13px] border border-[#9B292B]/25 bg-[#FCE7E7] px-4 py-3 text-[13px] font-medium text-[#9B292B]"
          >
            {serverError}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="mekraf-nama"
              className="mb-1.5 block text-[13px] font-medium text-[var(--text)]"
            >
              Nama Lengkap Pengaju <span className="text-[#9B292B]">*</span>
            </label>
            <input
              id="mekraf-nama"
              type="text"
              required
              maxLength={150}
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Contoh: Dewi Anggraini"
              className="min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--surface-raised)] px-3.5 text-[16px] sm:text-[14px] text-[var(--text)] focus:border-[var(--brand)] focus:outline-none"
            />
            {fieldErrors.nama && (
              <p className="mt-1 text-[12px] text-[#9B292B]">{fieldErrors.nama}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="mekraf-nim"
              className="mb-1.5 block text-[13px] font-medium text-[var(--text)]"
            >
              NIM <span className="text-[#9B292B]">*</span>
            </label>
            <input
              id="mekraf-nim"
              type="text"
              inputMode="numeric"
              required
              maxLength={25}
              value={nim}
              onChange={(e) => setNim(e.target.value)}
              placeholder="Contoh: 1202220001"
              className="min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--surface-raised)] px-3.5 text-[16px] sm:text-[14px] text-[var(--text)] tabular-nums focus:border-[var(--brand)] focus:outline-none"
            />
            <p className="mt-1 text-[11.5px] text-[var(--muted)]">
              Dipakai untuk cek status dan link hasil desain tanpa login.
            </p>
            {fieldErrors.nim && (
              <p className="mt-1 text-[12px] text-[#9B292B]">{fieldErrors.nim}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="mekraf-kompartemen"
              className="mb-1.5 block text-[13px] font-medium text-[var(--text)]"
            >
              Kompartemen <span className="text-[#9B292B]">*</span>
            </label>
            <select
              id="mekraf-kompartemen"
              required
              value={effectiveKompartemenId}
              onChange={(e) => setKompartemenId(e.target.value)}
              className="min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--surface-raised)] px-3.5 text-[16px] sm:text-[14px] text-[var(--text)] focus:border-[var(--brand)] focus:outline-none cursor-pointer"
            >
              {(meta?.kompartemen ?? []).map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nama_kompartemen}
                </option>
              ))}
            </select>
            {fieldErrors.kompartemenId && (
              <p className="mt-1 text-[12px] text-[#9B292B]">{fieldErrors.kompartemenId}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="mekraf-deadline"
              className="mb-1.5 block text-[13px] font-medium text-[var(--text)]"
            >
              Deadline Desain (WIB) <span className="text-[#9B292B]">*</span>
            </label>
            <input
              id="mekraf-deadline"
              type="date"
              required
              min={meta?.wibToday}
              value={effectiveDeadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--surface-raised)] px-3.5 text-[16px] sm:text-[14px] text-[var(--text)] focus:border-[var(--brand)] focus:outline-none"
            />
            {fieldErrors.deadline && (
              <p className="mt-1 text-[12px] text-[#9B292B]">{fieldErrors.deadline}</p>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="mekraf-event"
            className="mb-1.5 block text-[13px] font-medium text-[var(--text)]"
          >
            Nama Event/Proker <span className="text-[#9B292B]">*</span>
          </label>
          <input
            id="mekraf-event"
            type="text"
            required
            maxLength={200}
            value={namaEvent}
            onChange={(e) => setNamaEvent(e.target.value)}
            placeholder="Contoh: Seminar Kewirausahaan HIPMI 2026"
            className="min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--surface-raised)] px-3.5 text-[16px] sm:text-[14px] text-[var(--text)] focus:border-[var(--brand)] focus:outline-none"
          />
          {fieldErrors.namaEvent && (
            <p className="mt-1 text-[12px] text-[#9B292B]">{fieldErrors.namaEvent}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="mekraf-referensi"
            className="mb-1.5 block text-[13px] font-medium text-[var(--text)]"
          >
            Link Referensi Desain (Opsional)
          </label>
          <div className="relative">
            <Link2
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]"
              aria-hidden
            />
            <input
              id="mekraf-referensi"
              type="url"
              value={referensiUrl}
              onChange={(e) => setReferensiUrl(e.target.value)}
              placeholder="https://canva.com/... atau https://drive.google.com/..."
              className="min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--surface-raised)] pl-10 pr-3.5 text-[16px] sm:text-[14px] text-[var(--text)] focus:border-[var(--brand)] focus:outline-none"
            />
          </div>
          <p className="mt-1 text-[11.5px] text-[var(--muted)]">
            Hanya tautan HTTPS yang aman untuk dilihat tim Mekraf (tanpa upload gambar).
          </p>
          {fieldErrors.referensiUrl && (
            <p className="mt-1 text-[12px] text-[#9B292B]">{fieldErrors.referensiUrl}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="mekraf-deskripsi"
            className="mb-1.5 block text-[13px] font-medium text-[var(--text)]"
          >
            Deskripsi/Brief Desain <span className="text-[#9B292B]">*</span>
          </label>
          <textarea
            id="mekraf-deskripsi"
            required
            rows={4}
            maxLength={5000}
            value={deskripsi}
            onChange={(e) => setDeskripsi(e.target.value)}
            placeholder="Jelaskan jenis desain (poster/feed/story), tanggal & lokasi acara, teks wajib, dan nuansa yang diinginkan."
            className="min-h-[112px] w-full resize-y rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--surface-raised)] p-3.5 text-[16px] sm:text-[14px] text-[var(--text)] focus:border-[var(--brand)] focus:outline-none"
          />
          {fieldErrors.deskripsi && (
            <p className="mt-1 text-[12px] text-[#9B292B]">{fieldErrors.deskripsi}</p>
          )}
        </div>

        {/* Honeypot anti-spam field */}
        <div className="hidden" aria-hidden="true">
          <label htmlFor="mekraf-website">Website</label>
          <input
            id="mekraf-website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </div>

        <p className="rounded-[12px] bg-[var(--surface-muted)] px-3.5 py-2.5 text-[12px] leading-relaxed text-[var(--muted)]">
          Nama event, deadline, dan status akan tampil pada dashboard publik dengan nama pengaju
          tersamar. NIM, brief, dan link referensi tidak dibuka ke publik.
        </p>
      </form>
    </Modal>
  );
}
