import { BC_TIME_SLOTS, type BcTimeSlot, WIB_TIMEZONE } from './constants';

const wibDatePartsFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: WIB_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

function getWibParts(date: Date = new Date()): {
  year: string;
  month: string;
  day: string;
  hour: number;
  minute: number;
} {
  const parts = wibDatePartsFormatter.formatToParts(date);
  const map: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      map[part.type] = part.value;
    }
  }
  const hour = Number(map.hour === '24' ? '00' : map.hour);
  return {
    year: map.year,
    month: map.month,
    day: map.day,
    hour,
    minute: Number(map.minute),
  };
}

/** Returns YYYY-MM-DD in Asia/Jakarta (WIB). */
export function getWibTodayString(now: Date = new Date()): string {
  const { year, month, day } = getWibParts(now);
  return `${year}-${month}-${day}`;
}

/** Returns current WIB HH:MM string (e.g. "14:05"). */
export function getWibTimeString(now: Date = new Date()): string {
  const { hour, minute } = getWibParts(now);
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export function isDateOnOrAfterTodayWib(dateStr: string, now: Date = new Date()): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  return dateStr >= getWibTodayString(now);
}

export function isSlotInFutureWib(
  dateStr: string,
  slot: BcTimeSlot,
  now: Date = new Date()
): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  if (!BC_TIME_SLOTS.includes(slot)) return false;

  const today = getWibTodayString(now);
  if (dateStr > today) return true;
  if (dateStr < today) return false;

  return slot > getWibTimeString(now);
}

export function isValidBcSlot(slot: string): slot is BcTimeSlot {
  return (BC_TIME_SLOTS as readonly string[]).includes(slot);
}

const wibDisplayDateFormatter = new Intl.DateTimeFormat('id-ID', {
  timeZone: WIB_TIMEZONE,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const wibDisplayDateTimeFormatter = new Intl.DateTimeFormat('id-ID', {
  timeZone: WIB_TIMEZONE,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

/** Formats YYYY-MM-DD (interpreted as WIB calendar date) into Indonesian short date. */
export function formatWibDate(dateStr: string): string {
  if (!dateStr) return '—';
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    const parsed = new Date(`${dateStr}T12:00:00+07:00`);
    return wibDisplayDateFormatter.format(parsed);
  }
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return wibDisplayDateFormatter.format(parsed);
}

/** Formats date + optional fixed slot (or full ISO timestamp) with explicit WIB label. */
export function formatWibDateTime(isoOrDate: string, slot?: string | null): string {
  if (!isoOrDate) return '—';
  if (slot) {
    const displaySlot = slot.replace(':', '.');
    return `${formatWibDate(isoOrDate)} · ${displaySlot} WIB`;
  }
  const parsed = new Date(isoOrDate);
  if (Number.isNaN(parsed.getTime())) return isoOrDate;
  return `${wibDisplayDateTimeFormatter.format(parsed).replace(',', ' ·')} WIB`;
}
