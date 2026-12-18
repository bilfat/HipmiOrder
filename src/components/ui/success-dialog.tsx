'use client';

import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { SuccessCheckmark } from '@/components/motion/success-checkmark';
import { PrimaryButton, SecondaryButton } from './button';
import { Modal } from './modal';

interface SuccessDialogProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  orderId: string;
  helperText: string;
}

export function SuccessDialog({
  open,
  onClose,
  title = 'Pengajuan berhasil dikirim',
  orderId,
  helperText,
}: SuccessDialogProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(orderId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <PrimaryButton onClick={onClose} className="w-full sm:w-auto">
          Selesai
        </PrimaryButton>
      }
    >
      <div className="flex flex-col items-center text-center py-2">
        <SuccessCheckmark />
        <p className="mt-4 text-[13px] font-medium text-[var(--muted)]">ID Pengajuan</p>
        <div className="mt-1.5 flex items-center gap-2 rounded-[13px] border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2">
          <span className="font-mono text-[15px] font-semibold text-[var(--brand)] tabular-nums">
            {orderId}
          </span>
          <SecondaryButton
            size="sm"
            onClick={handleCopyId}
            aria-label="Salin ID pengajuan"
            icon={copied ? <Check size={14} /> : <Copy size={14} />}
          >
            {copied ? 'Tersalin' : 'Salin'}
          </SecondaryButton>
        </div>
        <p className="mt-4 text-[13.5px] leading-relaxed text-[var(--text)] max-w-sm">
          {helperText}
        </p>
      </div>
    </Modal>
  );
}
