'use client';

import { ChevronDown } from 'lucide-react';

interface FilterOption {
  value: string;
  label: string;
}

interface FilterSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: FilterOption[];
  ariaLabel: string;
  className?: string;
}

export function FilterSelect({
  value,
  onChange,
  options,
  ariaLabel,
  className = '',
}: FilterSelectProps) {
  return (
    <div className={`relative ${className}`}>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={ariaLabel}
        className="min-h-11 w-full appearance-none rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface-raised)] pl-3.5 pr-9 text-[16px] sm:text-[13px] font-medium text-[var(--text)] cursor-pointer focus:border-[var(--brand)] focus:outline-none"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      <ChevronDown
        size={15}
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
        aria-hidden
      />
    </div>
  );
}
