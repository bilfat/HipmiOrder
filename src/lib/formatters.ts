import crypto from 'node:crypto';

/** Masks full names for public dashboard tables (e.g. "Dewi Anggraini" -> "Dewi A."). */
export function maskPersonName(fullName: string): string {
  const normalized = fullName.trim().replace(/\s+/g, ' ');
  if (!normalized) return '—';

  const words = normalized.split(' ');
  if (words.length >= 2) {
    const first = words[0];
    const secondInitial = words[1].charAt(0).toUpperCase();
    return `${first} ${secondInitial}.`;
  }

  if (normalized.length >= 3) {
    return `${normalized.slice(0, 2)}***`;
  }

  return `${normalized.charAt(0)}***`;
}

const ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Generates server-side order IDs like DSG-8F3K2M9A or BC-4H9P7W2X. */
export function generateOrderId(prefix: 'DSG' | 'BC'): string {
  const bytes = crypto.randomBytes(8);
  let suffix = '';
  for (let i = 0; i < 8; i++) {
    suffix += ID_ALPHABET[bytes[i] % ID_ALPHABET.length];
  }
  return `${prefix}-${suffix}`;
}
