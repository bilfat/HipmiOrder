import { formatWibDateTime } from '@/lib/time';

interface ScheduleDisplayProps {
  status: string;
  tanggalRequest: string;
  jamRequest: string;
  tanggalFinal: string | null;
  jamFinal: string | null;
}

export function ScheduleDisplay({
  status,
  tanggalRequest,
  jamRequest,
  tanggalFinal,
  jamFinal,
}: ScheduleDisplayProps) {
  const requestLabel = formatWibDateTime(tanggalRequest, jamRequest);
  const finalLabel =
    tanggalFinal && jamFinal ? formatWibDateTime(tanggalFinal, jamFinal) : null;

  if (status === 'Review') {
    return (
      <div className="space-y-0.5">
        <p className="text-[12px] text-[var(--muted)]">{requestLabel}</p>
        <p className="text-[12px] font-medium text-[#81520D]">Jadwal final: Belum ditetapkan</p>
      </div>
    );
  }

  if (status === 'Rejected') {
    return (
      <div className="space-y-0.5">
        <p className="text-[12px] text-[var(--muted)]">{requestLabel}</p>
        <p className="text-[12px] font-medium text-[#9B292B]">Tidak dipublikasikan</p>
      </div>
    );
  }

  if (status === 'Reschedule' && finalLabel) {
    return (
      <div className="space-y-0.5">
        <p className="text-[11.5px] text-[var(--muted)]">
          <span className="sr-only">Jadwal awal: </span>
          <span className="line-through">{requestLabel}</span>
        </p>
        <p className="text-[12.5px] font-semibold text-[var(--brand)]">
          <span className="sr-only">Jadwal final: </span>
          {finalLabel}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-0.5">
      <p className="text-[12.5px] font-semibold text-[var(--text)]">
        {finalLabel ?? requestLabel}
      </p>
    </div>
  );
}
