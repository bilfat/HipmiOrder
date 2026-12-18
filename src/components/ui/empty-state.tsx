import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div
        className="grid size-12 place-items-center rounded-2xl bg-[var(--surface-muted)] text-[var(--brand)]"
        aria-hidden
      >
        {icon}
      </div>
      <h3 className="mt-3.5 text-[15px] font-semibold text-[var(--text)]">{title}</h3>
      <p className="mt-1 max-w-md text-[13px] leading-relaxed text-[var(--muted)]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
