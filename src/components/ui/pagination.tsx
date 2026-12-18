'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { SecondaryButton } from './button';

interface PaginationProps {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (nextPage: number) => void;
}

export function Pagination({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
}: PaginationProps) {
  if (totalItems === 0) return null;

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalItems);

  return (
    <div className="flex flex-col gap-3 border-t border-[var(--border)] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-[12px] text-[var(--muted)] tabular-nums">
        Menampilkan {start}–{end} dari {totalItems} pengajuan
      </p>
      <div className="flex flex-wrap items-center gap-1.5">
        <SecondaryButton
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Halaman sebelumnya"
          icon={<ChevronLeft size={16} />}
        >
          Sebelumnya
        </SecondaryButton>
        <span className="px-2.5 text-[12px] font-medium text-[var(--text)] tabular-nums">
          {page} / {totalPages}
        </span>
        <SecondaryButton
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Halaman berikutnya"
        >
          <span className="inline-flex items-center gap-1">
            <span>Berikutnya</span>
            <ChevronRight size={16} aria-hidden />
          </span>
        </SecondaryButton>
      </div>
    </div>
  );
}
