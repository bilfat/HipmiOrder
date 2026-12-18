import { CalendarClock } from 'lucide-react';
import { formatWibDate } from '@/lib/time';
import { StatusBadge, UrgentBadge } from '@/components/ui/badge';

export interface TodayQueueRow {
  id_bc: string;
  senderName: string;
  nim?: string;
  nama_event: string;
  jenis_bc: string;
  jam_final: string;
  status: string;
  urgent: boolean;
}

interface TodayBroadcastQueueProps {
  wibToday?: string;
  items: TodayQueueRow[];
  showNim?: boolean;
}

export function TodayBroadcastQueue({
  wibToday,
  items,
  showNim = false,
}: TodayBroadcastQueueProps) {
  return (
    <section
      aria-label="Antrean kirim broadcast hari ini"
      className="overflow-hidden rounded-[24px] border border-[var(--border)] bg-[var(--surface-raised)] shadow-[var(--shadow-card)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 sm:px-6">
        <div className="flex items-start gap-2.5">
          <div
            className="grid size-9 shrink-0 place-items-center rounded-[11px] bg-[var(--brand-soft)] text-[var(--brand)]"
            aria-hidden
          >
            <CalendarClock size={18} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[14px] sm:text-[16px] font-semibold text-[var(--text)]">
                Antrean Kirim Hari Ini
              </h2>
              {wibToday && (
                <span className="rounded-full bg-[var(--surface-muted)] px-2.5 py-0.5 text-[11px] sm:text-[11.5px] font-medium text-[var(--muted)]">
                  {formatWibDate(wibToday)}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-[11.5px] sm:text-[12px] text-[var(--muted)]">
              Daftar pengaju yang sudah ACC dan boleh mengirim ke grup WA sesuai jam final WIB hari
              ini.
            </p>
          </div>
        </div>

        <span className="inline-flex items-center rounded-full bg-[var(--brand-soft)] px-2.5 sm:px-3 py-1 text-[11px] sm:text-[12px] font-semibold text-[var(--brand)] tabular-nums">
          {items.length} jadwal hari ini
        </span>
      </div>

      {items.length === 0 ? (
        <div className="px-4 py-4 text-[13px] text-[var(--muted)] sm:px-6">
          Belum ada antrean broadcast berstatus ACC untuk dikirim hari ini.
        </div>
      ) : (
        <div className="table-scroller">
          <table className="orders-table min-w-[680px]">
            <caption className="sr-only">Daftar pengaju broadcast yang dijadwalkan hari ini</caption>
            <thead>
              <tr>
                <th scope="col">Jam Kirim</th>
                <th scope="col">Pengirim</th>
                {showNim && <th scope="col">NIM</th>}
                <th scope="col">Event/Proker</th>
                <th scope="col">Jenis</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {items.map((row) => (
                <tr key={row.id_bc}>
                  <td className="whitespace-nowrap font-semibold text-[var(--brand)] tabular-nums">
                    {row.jam_final.replace(':', '.')} WIB
                  </td>
                  <td className="whitespace-nowrap font-medium text-[var(--text)]">
                    {row.senderName}
                    <span className="ml-2 font-mono text-[11px] text-[var(--muted)]">
                      {row.id_bc}
                    </span>
                  </td>
                  {showNim && (
                    <td className="whitespace-nowrap font-mono text-[12px] text-[var(--muted)] tabular-nums">
                      {row.nim ?? '—'}
                    </td>
                  )}
                  <td className="event-cell font-medium text-[var(--text)]">{row.nama_event}</td>
                  <td className="whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <span className="text-[12.5px] text-[var(--text)]">{row.jenis_bc}</span>
                      {row.urgent && <UrgentBadge />}
                    </div>
                  </td>
                  <td className="whitespace-nowrap">
                    <StatusBadge status={row.status} publicLabel />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
