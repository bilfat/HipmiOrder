'use client';

import { useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link2 } from 'lucide-react';
import { BC_CATEGORIES, BC_SLOT_LABELS, BC_TIME_SLOTS, type BcCategory, type BcTimeSlot } from '@/lib/constants';
import type { PublicMeta } from '@/types/api';
import { PrimaryButton, SecondaryButton } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';

interface BroadcastOrderFormModalProps {
  open: boolean;
  onClose: () => void;
  meta: PublicMeta | null;
  onSuccess: (orderId: string) => void;
}

function addOneDayYmd(dateStr: string): string {
  const d = new Date(`${dateStr}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

const FALLBACK_SLOTS = BC_TIME_SLOTS.map((value) => ({
  value,
  label: BC_SLOT_LABELS[value],
}));

function makeIdempotencyKey() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function BroadcastOrderFormModal({
  open,
  onClose,
  meta,
  onSuccess,
}: BroadcastOrderFormModalProps) {
  const formId = useId();
  const idempotencyRef = useRef<string>(makeIdempotencyKey());

  const [namaPengirim, setNamaPengirim] = useState('');
  const [nim, setNim] = useState('');
  const [namaEvent, setNamaEvent] = useState('');
  const [jenisBc, setJenisBc] = useState<BcCategory>(BC_CATEGORIES[0]);
  const [tanggalRequest, setTanggalRequest] = useState('');
  const [jamRequest, setJamRequest] = useState<BcTimeSlot>('09:00');
  const [urgent, setUrgent] = useState(false);
  const [posterUrl, setPosterUrl] = useState('');
  const [isiBc, setIsiBc] = useState('');
  const [website, setWebsite] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const todayHasFutureSlot = useMemo(() => {
    if (!meta) return true;
    return BC_TIME_SLOTS.some((slot) => slot > meta.wibNowTime);
  }, [meta]);

  const defaultTanggal = useMemo(() => {
    if (!meta?.wibToday) return '';
    return todayHasFutureSlot ? meta.wibToday : addOneDayYmd(meta.wibToday);
  }, [meta, todayHasFutureSlot]);

  const effectiveTanggal = tanggalRequest || defaultTanggal;
  const minTanggal = meta?.wibToday
    ? todayHasFutureSlot
      ? meta.wibToday
      : addOneDayYmd(meta.wibToday)
    : undefined;

  const slotStates = useMemo(() => {
    const slots = meta?.bcTimeSlots?.length ? meta.bcTimeSlots : FALLBACK_SLOTS;
    const isToday = Boolean(meta && effectiveTanggal === meta.wibToday);
    const occupiedSet = new Set(
      (meta?.occupiedSlots ?? [])
        .filter((s) => s.tanggal === effectiveTanggal)
        .map((s) => s.jam)
    );

    return slots.map((slot) => {
      const isPast = isToday && meta ? slot.value <= meta.wibNowTime : false;
      const isOccupied = occupiedSet.has(slot.value);
      return {
        ...slot,
        disabled: isPast,
        occupied: isOccupied,
        displayLabel: `${slot.label.replace(' — ', ' (')})${
          isPast ? ' - sudah lewat' : isOccupied ? ' - sudah ada antrean' : ''
        }`,
      };
    });
  }, [meta, effectiveTanggal]);

  const effectiveJam = useMemo(() => {
    const current = slotStates.find((s) => s.value === jamRequest);
    if (current && !current.disabled) return jamRequest;
    const firstValid = slotStates.find((s) => !s.disabled);
    return firstValid?.value ?? jamRequest;
  }, [slotStates, jamRequest]);

  const resetForm = () => {
    idempotencyRef.current = makeIdempotencyKey();
    setNamaPengirim('');
    setNim('');
    setNamaEvent('');
    setJenisBc(BC_CATEGORIES[0]);
    setTanggalRequest('');
    setJamRequest('09:00');
    setUrgent(false);
    setPosterUrl('');
    setIsiBc('');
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
      const res = await fetch('/api/public/broadcast', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': idempotencyRef.current,
        },
        body: JSON.stringify({
          namaPengirim,
          nim,
          namaEvent,
          jenisBc,
          tanggalRequest: effectiveTanggal,
          jamRequest: effectiveJam,
          urgent,
          posterUrl,
          isiBc,
          website,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        setServerError(json.message ?? 'Gagal mengirim pengajuan broadcast.');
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

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Tambah Pengajuan Broadcast"
      size="md"
      preventClose={submitting}
      footer={
        <>
          <SecondaryButton onClick={handleClose} disabled={submitting}>
            Batal
          </SecondaryButton>
          <PrimaryButton type="submit" form={formId} loading={submitting}>
            Kirim Pengajuan
          </PrimaryButton>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-4">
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
              htmlFor="bc-pengirim"
              className="mb-1.5 block text-[13px] font-medium text-[var(--text)]"
            >
              Nama Pengirim <span className="text-[#9B292B]">*</span>
            </label>
            <input
              id="bc-pengirim"
              type="text"
              required
              maxLength={150}
              value={namaPengirim}
              onChange={(e) => setNamaPengirim(e.target.value)}
              placeholder="Contoh: Rina Kusuma"
              className="min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--surface-raised)] px-3.5 text-[16px] sm:text-[14px] text-[var(--text)] focus:border-[var(--brand)] focus:outline-none"
            />
            {fieldErrors.namaPengirim && (
              <p className="mt-1 text-[12px] text-[#9B292B]">{fieldErrors.namaPengirim}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="bc-nim"
              className="mb-1.5 block text-[13px] font-medium text-[var(--text)]"
            >
              NIM <span className="text-[#9B292B]">*</span>
            </label>
            <input
              id="bc-nim"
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
              Dipakai untuk cek status jadwal dan alasan penyesuaian/penolakan.
            </p>
            {fieldErrors.nim && (
              <p className="mt-1 text-[12px] text-[#9B292B]">{fieldErrors.nim}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="bc-event"
              className="mb-1.5 block text-[13px] font-medium text-[var(--text)]"
            >
              Nama Proker/Event <span className="text-[#9B292B]">*</span>
            </label>
            <input
              id="bc-event"
              type="text"
              required
              maxLength={200}
              value={namaEvent}
              onChange={(e) => setNamaEvent(e.target.value)}
              placeholder="Contoh: Open Recruitment Batch 2"
              className="min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--surface-raised)] px-3.5 text-[16px] sm:text-[14px] text-[var(--text)] focus:border-[var(--brand)] focus:outline-none"
            />
            {fieldErrors.namaEvent && (
              <p className="mt-1 text-[12px] text-[#9B292B]">{fieldErrors.namaEvent}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="bc-jenis"
              className="mb-1.5 block text-[13px] font-medium text-[var(--text)]"
            >
              Jenis Broadcast <span className="text-[#9B292B]">*</span>
            </label>
            <select
              id="bc-jenis"
              value={jenisBc}
              onChange={(e) => setJenisBc(e.target.value as BcCategory)}
              className="min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--surface-raised)] px-3.5 text-[16px] sm:text-[14px] text-[var(--text)] focus:border-[var(--brand)] focus:outline-none cursor-pointer"
            >
              {(meta?.bcCategories ?? BC_CATEGORIES).map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            {fieldErrors.jenisBc && (
              <p className="mt-1 text-[12px] text-[#9B292B]">{fieldErrors.jenisBc}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="bc-tanggal"
              className="mb-1.5 block text-[13px] font-medium text-[var(--text)]"
            >
              Tanggal Publish (WIB) <span className="text-[#9B292B]">*</span>
            </label>
            <input
              id="bc-tanggal"
              type="date"
              required
              min={minTanggal}
              value={effectiveTanggal}
              onChange={(e) => setTanggalRequest(e.target.value)}
              className="min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--surface-raised)] px-3.5 text-[16px] sm:text-[14px] text-[var(--text)] focus:border-[var(--brand)] focus:outline-none"
            />
            {!todayHasFutureSlot && (
              <p className="mt-1 text-[11.5px] text-[var(--muted)]">
                Seluruh slot hari ini sudah terlewat (WIB); tanggal default diarahkan ke besok.
              </p>
            )}
            {fieldErrors.tanggalRequest && (
              <p className="mt-1 text-[12px] text-[#9B292B]">{fieldErrors.tanggalRequest}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="bc-jam"
              className="mb-1.5 block text-[13px] font-medium text-[var(--text)]"
            >
              Waktu Publish (WIB) <span className="text-[#9B292B]">*</span>
            </label>
            <select
              id="bc-jam"
              value={effectiveJam}
              onChange={(e) => setJamRequest(e.target.value as BcTimeSlot)}
              className="min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--surface-raised)] px-3.5 text-[16px] sm:text-[14px] text-[var(--text)] focus:border-[var(--brand)] focus:outline-none cursor-pointer"
            >
              {slotStates.map((slot) => (
                <option key={slot.value} value={slot.value} disabled={slot.disabled}>
                  {slot.displayLabel}
                </option>
              ))}
            </select>
            <p className="mt-1 text-[11.5px] text-[var(--muted)]">
              Jadwal final ditetapkan admin setelah review (slot terisi bisa dijadwalkan ulang).
            </p>
            {fieldErrors.jamRequest && (
              <p className="mt-1 text-[12px] text-[#9B292B]">{fieldErrors.jamRequest}</p>
            )}
          </div>
        </div>

        <div>
          <span className="mb-1.5 block text-[13px] font-medium text-[var(--text)]">
            Apakah Mendesak (Urgent)? <span className="text-[#9B292B]">*</span>
          </span>
          <div className="inline-flex rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface)] p-1">
            {[
              { label: 'Tidak', value: false },
              { label: 'Ya, Mendesak', value: true },
            ].map((opt) => {
              const selected = urgent === opt.value;
              return (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => setUrgent(opt.value)}
                  className={`min-h-9 rounded-[10px] px-4 text-[13px] font-medium transition cursor-pointer ${
                    selected
                      ? 'bg-[var(--brand)] text-white shadow-xs'
                      : 'text-[var(--text)] hover:bg-[var(--surface-muted)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label
            htmlFor="bc-poster"
            className="mb-1.5 block text-[13px] font-medium text-[var(--text)]"
          >
            Link Poster Event (Opsional)
          </label>
          <div className="relative">
            <Link2
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]"
              aria-hidden
            />
            <input
              id="bc-poster"
              type="url"
              value={posterUrl}
              onChange={(e) => setPosterUrl(e.target.value)}
              placeholder="https://drive.google.com/... atau https://canva.com/..."
              className="min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--surface-raised)] pl-10 pr-3.5 text-[16px] sm:text-[14px] text-[var(--text)] focus:border-[var(--brand)] focus:outline-none"
            />
          </div>
          {fieldErrors.posterUrl && (
            <p className="mt-1 text-[12px] text-[#9B292B]">{fieldErrors.posterUrl}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="bc-isi"
            className="mb-1.5 block text-[13px] font-medium text-[var(--text)]"
          >
            Isi Broadcast <span className="text-[#9B292B]">*</span>
          </label>
          <textarea
            id="bc-isi"
            required
            rows={4}
            maxLength={5000}
            value={isiBc}
            onChange={(e) => setIsiBc(e.target.value)}
            placeholder="Tulis teks lengkap broadcast yang akan disebarkan ke grup."
            className="min-h-[112px] w-full resize-y rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--surface-raised)] p-3.5 text-[16px] sm:text-[14px] text-[var(--text)] focus:border-[var(--brand)] focus:outline-none"
          />
          {fieldErrors.isiBc && (
            <p className="mt-1 text-[12px] text-[#9B292B]">{fieldErrors.isiBc}</p>
          )}
        </div>

        <div className="hidden" aria-hidden="true">
          <label htmlFor="bc-website">Website</label>
          <input
            id="bc-website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </div>

        <p className="rounded-[12px] bg-[var(--surface-muted)] px-3.5 py-2.5 text-[12px] leading-relaxed text-[var(--muted)]">
          Nama event, jadwal, dan status akan tampil di dashboard publik dengan nama pengirim
          tersamar. NIM dan isi pesan broadcast lengkap hanya diakses oleh admin.
        </p>
      </form>
    </Modal>
  );
}
