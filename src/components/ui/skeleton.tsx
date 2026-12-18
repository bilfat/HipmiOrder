export function StatCardsSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-[21px] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-2.5 flex-1">
              <div className="skeleton-shimmer h-3.5 w-24 rounded-md" />
              <div className="skeleton-shimmer h-7 w-14 rounded-md" />
            </div>
            <div className="skeleton-shimmer size-9 sm:size-10 rounded-[12px]" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 6, columns = 6 }: { rows?: number; columns?: number }) {
  return (
    <div className="space-y-3 p-4">
      {Array.from({ length: rows }).map((_, rowIdx) => (
        <div key={rowIdx} className="grid gap-3" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
          {Array.from({ length: columns }).map((__, colIdx) => (
            <div key={colIdx} className="skeleton-shimmer h-5 rounded-md" />
          ))}
        </div>
      ))}
    </div>
  );
}
