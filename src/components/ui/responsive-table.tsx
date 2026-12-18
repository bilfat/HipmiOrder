'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

interface ResponsiveTableProps {
  children: ReactNode;
  caption: string;
  tableVariant?: 'design' | 'broadcast' | 'admin-design' | 'admin-broadcast';
  className?: string;
}

export function ResponsiveTable({
  children,
  caption,
  tableVariant = 'design',
  className = '',
}: ResponsiveTableProps) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [hasOverflow, setHasOverflow] = useState(false);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;

    const checkOverflow = () => {
      setHasOverflow(el.scrollWidth > el.clientWidth + 4);
    };

    checkOverflow();
    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(checkOverflow) : null;
    observer?.observe(el);
    window.addEventListener('resize', checkOverflow);

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', checkOverflow);
    };
  }, []);

  return (
    <div className={`w-full min-w-0 ${className}`}>
      {hasOverflow && (
        <p className="px-4 py-1.5 text-[11px] text-[var(--muted)] sm:hidden">
          Geser tabel ke kanan untuk melihat kolom lainnya
        </p>
      )}
      <div
        ref={scrollerRef}
        className="table-scroller"
        tabIndex={0}
        role="region"
        aria-label={caption}
      >
        <table className={`orders-table orders-table--${tableVariant}`}>
          <caption className="sr-only">{caption}</caption>
          {children}
        </table>
      </div>
    </div>
  );
}
