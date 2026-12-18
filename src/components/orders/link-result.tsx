'use client';

import { useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import { parseSafeHttpsUrl } from '@/lib/url';
import { SecondaryButton } from '@/components/ui/button';

interface LinkResultProps {
  url: string | null | undefined;
  emptyLabel?: string;
}

export function LinkResult({ url, emptyLabel = 'Link belum tersedia' }: LinkResultProps) {
  const [copied, setCopied] = useState(false);
  const safeUrl = url ? parseSafeHttpsUrl(url) : null;

  if (!safeUrl) {
    return <span className="text-[12.5px] text-[var(--muted)]">{emptyLabel}</span>;
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(safeUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <a
        href={safeUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="group inline-flex items-start gap-1.5 text-[13px] font-medium text-[var(--brand)] underline decoration-[var(--brand)]/40 underline-offset-2 hover:text-[var(--brand-deep)] [overflow-wrap:anywhere]"
      >
        <span>{safeUrl}</span>
        <ExternalLink
          size={14}
          className="mt-1 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          aria-hidden
        />
      </a>
      <SecondaryButton
        size="sm"
        onClick={handleCopy}
        aria-label="Salin Link"
        className="self-start shrink-0"
        icon={copied ? <Check size={14} /> : <Copy size={14} />}
      >
        {copied ? 'Tersalin' : 'Salin Link'}
      </SecondaryButton>
    </div>
  );
}
