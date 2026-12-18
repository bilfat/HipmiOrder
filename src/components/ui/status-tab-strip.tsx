'use client';

export interface StatusTabItem<T extends string> {
  id: T;
  label: string;
  count?: number;
}

interface StatusTabStripProps<T extends string> {
  ariaLabel: string;
  tabs: StatusTabItem<T>[];
  value: T;
  onChange: (next: T) => void;
}

export function StatusTabStrip<T extends string>({
  ariaLabel,
  tabs,
  value,
  onChange,
}: StatusTabStripProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="nav-scroller inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-[var(--border)] bg-[var(--surface-raised)] p-1"
    >
      {tabs.map((tab) => {
        const active = value === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-3 sm:px-3.5 text-[12px] sm:text-[13px] font-medium transition cursor-pointer ${
              active
                ? 'bg-[var(--brand)] text-white shadow-xs'
                : 'text-[var(--text)] hover:bg-[var(--brand-soft)]/70'
            }`}
          >
            <span>{tab.label}</span>
            {typeof tab.count === 'number' && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                  active
                    ? 'bg-white/20 text-white'
                    : 'bg-[var(--surface-muted)] text-[var(--muted)]'
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
