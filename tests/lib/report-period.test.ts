import { describe, expect, it } from 'vitest';
import { meaningOf } from '@/features/revenue/lib/glossary';
import { averageRows, hasWeeklyPattern, heatNote, monthBars, weekdayOccurrences } from '@/features/revenue/lib/report-period';
import { zeroRow } from '@/features/revenue/lib/report-shape';
import type { BreakdownRow } from '@/features/revenue/types/report.types';

const row = (key: string, change: Partial<BreakdownRow>): BreakdownRow => ({ ...zeroRow(key), ...change });

describe('weekdayOccurrences', () => {
  it('counts each weekday in the range, Sunday first', () => {
    expect(weekdayOccurrences('2026-09-26', '2026-10-25')).toEqual([5, 4, 4, 4, 4, 4, 5]);
    expect(weekdayOccurrences('2026-10-25', '2026-10-25')).toEqual([1, 0, 0, 0, 0, 0, 0]);
  });
  it('gives zeros for dates it cannot read', () => {
    expect(weekdayOccurrences('', '2026-10-25')).toEqual([0, 0, 0, 0, 0, 0, 0]);
  });
});

describe('hasWeeklyPattern', () => {
  it('needs at least 7 days', () => {
    expect(hasWeeklyPattern('2026-10-20', '2026-10-25')).toBe(false);
    expect(hasWeeklyPattern('2026-10-19', '2026-10-25')).toBe(true);
    expect(hasWeeklyPattern('', '')).toBe(false);
  });
});

describe('averageRows', () => {
  const occ = [5, 4, 4, 4, 4, 4, 5];
  it('divides revenue and bookings by how many of that weekday there were', () => {
    const out = averageRows([row('1-9', { net_paise: 900, bookings: 3 }), row('0-5', { net_paise: 1000, bookings: 5 })], occ);
    expect(out[0]).toMatchObject({ net_paise: 225, bookings: 0.75 });
    expect(out[1]).toMatchObject({ net_paise: 200, bookings: 1 });
  });
  it('gives zero for a weekday that never occurred, and leaves unreadable keys alone', () => {
    const out = averageRows([row('2-9', { net_paise: 900, bookings: 3 }), row('x', { net_paise: 7 })], [1, 0, 0, 0, 0, 0, 0]);
    expect(out[0]).toMatchObject({ net_paise: 0, bookings: 0 });
    expect(out[1]).toMatchObject({ net_paise: 7 });
  });
});

describe('heatNote', () => {
  it('names the dates and says what a square means', () => {
    expect(heatNote('2026-09-26', '2026-10-25', 'total')).toBe('Each square adds up every matching day from 26 Sep 2026 to 25 Oct 2026.');
    expect(heatNote('2026-09-26', '2026-10-25', 'average')).toBe('Each square is the average for one typical day, from 26 Sep 2026 to 25 Oct 2026.');
  });
});

describe('monthBars', () => {
  it('gives one bar per month in the range, with zeros for quiet months', () => {
    const bars = monthBars([row('2026-08-01T00:00:00', { net_paise: 1000, bookings: 2 }), row('2026-10-01T00:00:00', { net_paise: 5000, bookings: 9 })], '2026-08-15', '2026-10-10');
    expect(bars.map((b) => b.label)).toEqual(['Aug 2026', 'Sep 2026', 'Oct 2026']);
    expect(bars.map((b) => b.revenuePaise)).toEqual([1000, 0, 5000]);
    expect(bars.map((b) => b.bookings)).toEqual([2, 0, 9]);
  });
  it('gives nothing for dates it cannot read', () => {
    expect(monthBars([], '', '')).toEqual([]);
  });
});

describe('glossary', () => {
  it('explains the typical day', () => {
    expect(meaningOf('Typical day')).not.toBe('');
  });
});
