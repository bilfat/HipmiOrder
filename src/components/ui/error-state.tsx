import { AlertCircle, RefreshCw } from 'lucide-react';
import { SecondaryButton } from './button';

interface ErrorStateProps {
  message?: string;
  onRetry?: () => void;
}

export function ErrorState({
  message = 'Gagal memuat data. Silakan coba lagi.',
  onRetry,
}: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="grid size-12 place-items-center rounded-2xl bg-[#FCE7E7] text-[#9B292B]" aria-hidden>
        <AlertCircle size={24} />
      </div>
      <h3 className="mt-3.5 text-[15px] font-semibold text-[var(--text)]">Gagal Memuat Data</h3>
      <p className="mt-1 max-w-md text-[13px] leading-relaxed text-[var(--muted)]">{message}</p>
      {onRetry && (
        <div className="mt-4">
          <SecondaryButton onClick={onRetry} icon={<RefreshCw size={15} />}>
            Coba Lagi
          </SecondaryButton>
        </div>
      )}
    </div>
  );
}
