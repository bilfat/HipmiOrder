import { describe, expect, it } from 'vitest';
import { PAGE_SIZE } from '@/lib/constants';
import { maskPersonName, generateOrderId } from '@/lib/formatters';
import { parseSafeHttpsUrl } from '@/lib/url';
import {
  getWibTodayString,
  isSlotInFutureWib,
  isDateOnOrAfterTodayWib,
  formatWibDate,
  formatWibDateTime,
} from '@/lib/time';

describe('core utilities', () => {
  it('masks multi-word and single-word names cleanly', () => {
    expect(maskPersonName('Dewi Anggraini')).toBe('Dewi A.');
    expect(maskPersonName('  Rina   Kusuma Putri ')).toBe('Rina K.');
    expect(maskPersonName('Budi')).toBe('Bu***');
    expect(maskPersonName('Al')).toBe('A***');
  });

  it('validates only safe https URLs', () => {
    expect(parseSafeHttpsUrl('https://canva.com/design/abc')).toBe('https://canva.com/design/abc');
    expect(parseSafeHttpsUrl('  https://drive.google.com/file/d/123/view  ')).toBe(
      'https://drive.google.com/file/d/123/view'
    );
    expect(parseSafeHttpsUrl('http://canva.com/design/abc')).toBeNull();
    expect(parseSafeHttpsUrl('javascript:alert(1)')).toBeNull();
    expect(parseSafeHttpsUrl('data:text/html,<script>')).toBeNull();
    expect(parseSafeHttpsUrl('not a url')).toBeNull();
  });

  it('evaluates WIB date and slot cutoffs accurately across UTC midnight', () => {
    // 2026-12-18 17:30 UTC == 2026-12-19 00:30 WIB
    const utcEvening = new Date('2026-12-18T17:30:00Z');
    expect(getWibTodayString(utcEvening)).toBe('2026-12-19');
    expect(isDateOnOrAfterTodayWib('2026-12-18', utcEvening)).toBe(false);
    expect(isDateOnOrAfterTodayWib('2026-12-19', utcEvening)).toBe(true);

    // 2026-12-19 13:29 UTC == 2026-12-19 20:29 WIB (before 20:30 slot)
    expect(isSlotInFutureWib('2026-12-19', '20:30', new Date('2026-12-19T13:29:00Z'))).toBe(true);
    // 2026-12-19 13:31 UTC == 2026-12-19 20:31 WIB (after 20:30 slot)
    expect(isSlotInFutureWib('2026-12-19', '20:30', new Date('2026-12-19T13:31:00Z'))).toBe(false);
  });

  it('formats WIB dates and date-slot strings for display', () => {
    expect(formatWibDate('2026-12-22')).toContain('2026');
    expect(formatWibDateTime('2026-12-22', '12:00')).toContain('12.00 WIB');
  });

  it('generates prefixed alphanumeric order IDs and sets PAGE_SIZE to 50', () => {
    expect(generateOrderId('DSG')).toMatch(/^DSG-[A-Z0-9]{8}$/);
    expect(generateOrderId('BC')).toMatch(/^BC-[A-Z0-9]{8}$/);
    expect(PAGE_SIZE).toBe(50);
  });
});
