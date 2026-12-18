import type { ReactNode } from 'react';

interface StatCardProps {
  label: string;
  value: number | string;
  icon: ReactNode;
  tone?: 'neutral' | 'amber' | 'blue' | 'green' | 'maroon';
}

const ICON_TONES: Record<NonNullable<StatCardProps['tone']>, string> = {
  neutral: 'bg-[var(--surface-muted)] text-[var(--brand)]',
  amber: 'bg-[#FFF1CE] text-[#81520D]',
  blue: 'bg-[#E5EFFC] text-[#234F90]',
  green: 'bg-[#E7F4E9] text-[#22673B]',
  maroon: 'bg-[var(--brand-soft)] text-[var(--brand)]',
};

export function StatCard({ label, value, icon, tone = 'neutral' }: StatCardProps) {
  return (
    <div className="rounded-[20px] sm:rounded-[21px] border border-[var(--border)] bg-[var(--surface)] p-3.5 sm:p-5 shadow-[var(--shadow-card)]">
      <div className="flex items-start justify-between gap-2.5 sm:gap-3">
        <div className="min-w-0">
          <p className="text-[11px] sm:text-[13px] font-medium text-[var(--muted)]">{label}</p>
          <p className="mt-1 sm:mt-1.5 text-[20px] sm:text-[27px] font-semibold leading-tight text-[var(--text)] tabular-nums">
            {value}
          </p>
        </div>
        <div
          className={`grid size-9 sm:size-10 shrink-0 place-items-center rounded-[12px] ${ICON_TONES[tone]}`}
          aria-hidden
        >
          {icon}
        </div>
      </div>
    </div>
  );
}
