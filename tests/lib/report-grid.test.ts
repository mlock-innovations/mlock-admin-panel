import { describe, expect, it } from 'vitest';
import { buildGrid, gridUnit, rangeKey, topGridSlots } from '@/features/revenue/lib/report-grid';
import { initialFilters } from '@/features/revenue/lib/report-query';
import { zeroRow } from '@/features/revenue/lib/report-shape';
import type { BreakdownRow } from '@/features/revenue/types/report.types';

const row = (key: string, change: Partial<BreakdownRow>): BreakdownRow => ({ ...zeroRow(key), ...change });

describe('gridUnit', () => {
  it('uses dates up to 31 days, weeks up to 180, then months', () => {
    expect([1, 31].map((n) => gridUnit('2026-10-01', `2026-10-${String(n).padStart(2, '0')}`))).toEqual(['day', 'day']);
    expect(gridUnit('2026-10-01', '2026-11-01')).toBe('week');
    expect(gridUnit('2026-01-01', '2026-06-29')).toBe('week');
    expect(gridUnit('2026-01-01', '2026-06-30')).toBe('month');
    expect(gridUnit('', '')).toBe('day');
  });
});

describe('buildGrid', () => {
  it('gives a row for every date in the period, quiet ones included', () => {
    const grid = buildGrid([row('2026-10-01T00:00:00|9', { net_paise: 500 }), row('2026-10-03T00:00:00|23', { net_paise: 700 })], '2026-10-01', '2026-10-03', 'net_paise');
    expect(grid.unit).toBe('day');
    expect(grid.rows.map((r) => r.label)).toEqual(['Thu, 1 Oct', 'Fri, 2 Oct', 'Sat, 3 Oct']);
    expect(grid.rows[0]?.values[9]).toBe(500);
    expect(grid.rows[1]?.total).toBe(0);
    expect(grid.rows[2]?.values[23]).toBe(700);
    expect([grid.max, grid.total]).toEqual([700, 1200]);
  });

  it('reads bookings when asked, and ignores rows outside the period or with unreadable keys', () => {
    const grid = buildGrid(
      [row('2026-10-01T00:00:00|9', { bookings: 3, net_paise: 9 }), row('2026-09-30T00:00:00|9', { bookings: 8 }), row('bad', { bookings: 8 }), row('2026-10-01T00:00:00|30', { bookings: 8 })],
      '2026-10-01',
      '2026-10-02',
      'bookings',
    );
    expect(grid.total).toBe(3);
    expect(grid.rows).toHaveLength(2);
  });

  it('uses Monday-first weeks for longer periods, and months for very long ones', () => {
    const weeks = buildGrid([row('2026-10-05T00:00:00|10', { net_paise: 100 })], '2026-09-28', '2026-11-15', 'net_paise');
    expect(weeks.unit).toBe('week');
    expect(weeks.rows).toHaveLength(7);
    expect(weeks.rows[0]?.label).toBe('Week of 28 Sep');
    expect(weeks.rows[1]?.values[10]).toBe(100);
    const months = buildGrid([], '2026-01-01', '2026-10-25', 'net_paise');
    expect(months.unit).toBe('month');
    expect(months.rows.map((r) => r.label)).toEqual(['Jan 2026', 'Feb 2026', 'Mar 2026', 'Apr 2026', 'May 2026', 'Jun 2026', 'Jul 2026', 'Aug 2026', 'Sep 2026', 'Oct 2026']);
  });

  it('is empty for dates it cannot read', () => {
    expect(buildGrid([], '', '', 'net_paise')).toMatchObject({ rows: [], max: 0, total: 0 });
  });
});

describe('topGridSlots', () => {
  it('lists the best date-and-hour slots, biggest first, skipping empty and unreadable ones', () => {
    const rows = [
      row('2026-10-01T00:00:00|9', { net_paise: 500, bookings: 1 }),
      row('2026-10-02T00:00:00|14', { net_paise: 900, bookings: 2 }),
      row('2026-10-02T00:00:00|15', {}),
      row('nonsense', { net_paise: 99999 }),
    ];
    expect(topGridSlots(rows, 'day', 'net_paise', 5).map((s) => s.label)).toEqual(['Fri, 2 Oct, 2 pm', 'Thu, 1 Oct, 9 am']);
    expect(topGridSlots(rows, 'day', 'bookings', 1)[0]).toMatchObject({ revenuePaise: 900, bookings: 2 });
  });
});

describe('rangeKey', () => {
  it('changes with the dates and filters, not with the interval', () => {
    const base = initialFilters(new Date('2026-10-25T06:00:00Z'));
    expect(rangeKey(base)).toBe(rangeKey({ ...base, interval: 'week' }));
    expect(rangeKey(base)).not.toBe(rangeKey({ ...base, stationId: 's1' }));
    expect(rangeKey(base)).not.toBe(rangeKey({ ...base, from: '2026-01-01' }));
    expect(rangeKey(base)).not.toBe(rangeKey({ ...base, hourFrom: '7', hourTo: '17' }));
  });
});
