import {
  CalendarClock,
  Check,
  CircleCheck,
  CircleDashed,
  CircleMinus,
  CircleX,
  ClipboardCheck,
  Clock3,
  Send,
  TriangleAlert,
} from 'lucide-react';
import { STATUS_PALETTE } from '@/lib/design-tokens';

type KnownStatus = keyof typeof STATUS_PALETTE;

interface StatusBadgeProps {
  status: string;
  publicLabel?: boolean;
  className?: string;
}

const ICON_MAP: Record<KnownStatus, typeof Clock3> = {
  Pending: Clock3,
  'On Progress': CircleDashed,
  Selesai: CircleCheck,
  Review: ClipboardCheck,
  ACC: Check,
  Reschedule: CalendarClock,
  Published: Send,
  Rejected: CircleX,
  Urgent: TriangleAlert,
  Nonaktif: CircleMinus,
};

export function StatusBadge({
  status,
  publicLabel = false,
  className = '',
}: StatusBadgeProps) {
  const key = (status in STATUS_PALETTE ? status : 'Pending') as KnownStatus;
  const token = STATUS_PALETTE[key];
  const Icon = ICON_MAP[key];
  const label = publicLabel ? token.label : status;

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium leading-tight ${className}`}
      style={{ backgroundColor: token.bg, color: token.text }}
    >
      <Icon size={12} strokeWidth={2.1} aria-hidden />
      <span>{label}</span>
    </span>
  );
}

export function UrgentBadge() {
  return (
    <span
      className="inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium"
      style={{
        backgroundColor: STATUS_PALETTE.Urgent.bg,
        color: STATUS_PALETTE.Urgent.text,
      }}
    >
      <TriangleAlert size={11} strokeWidth={2.1} aria-hidden />
      <span>Urgent</span>
    </span>
  );
}

export function OverdueBadge({ label = 'Melewati deadline' }: { label?: string }) {
  return (
    <span
      className="inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium"
      style={{
        backgroundColor: STATUS_PALETTE.Rejected.bg,
        color: STATUS_PALETTE.Rejected.text,
      }}
    >
      <TriangleAlert size={11} strokeWidth={2.1} aria-hidden />
      <span>{label}</span>
    </span>
  );
}
