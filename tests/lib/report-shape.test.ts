import { describe, expect, it } from 'vitest';
import {
  WEEK_ORDER,
  bucketKeys,
  bucketLabel,
  bucketTick,
  buildHeatmap,
  buildTrend,
  durationLabel,
  fillHours,
  fillSeries,
  fillWeekdays,
  hourLabel,
  peakHours,
  shareOf,
  sizeLabel,
  sumRows,
  topWithOther,
  zeroRow,
} from '@/features/revenue/lib/report-shape';
import type { BreakdownRow, SummaryResponse } from '@/features/revenue/types/report.types';

function row(key: string, change: Partial<BreakdownRow> = {}): BreakdownRow {
  return { ...zeroRow(key), ...change };
}

describe('labels', () => {
  it.each([
    [0, '12 am'], [1, '1 am'], [11, '11 am'], [12, '12 pm'], [13, '1 pm'], [23, '11 pm'],
  ] as const)('hour %d reads %s', (hour, text) => {
    expect(hourLabel(hour)).toBe(text);
  });

  it('writes short axis ticks for each interval', () => {
    expect(bucketTick('2026-03-02T10:00:00', 'hour')).toBe('10 am');
    expect(bucketTick('2026-03-02T00:00:00', 'hour')).toBe('2 Mar');
    expect(bucketTick('2026-03-02T00:00:00', 'day')).toBe('2 Mar');
    expect(bucketTick('2026-03-02T00:00:00', 'week')).toBe('2 Mar');
    expect(bucketTick('2026-03-01T00:00:00', 'month')).toBe('Mar 26');
    expect(bucketTick('2026-03-02T10:05:00', 'minute')).toBe('10:05');
  });

  it('writes full tooltip labels for each interval', () => {
    expect(bucketLabel('2026-03-02T10:00:00', 'hour')).toBe('2 Mar, 10 am');
    expect(bucketLabel('2026-03-02T00:00:00', 'day')).toBe('Mon, 2 Mar 2026');
    expect(bucketLabel('2026-03-02T00:00:00', 'week')).toBe('Week of 2 Mar 2026');
    expect(bucketLabel('2026-03-01T00:00:00', 'month')).toBe('Mar 2026');
    expect(bucketLabel('2026-03-02T10:05:00', 'minute')).toBe('2 Mar, 10:05');
  });

  it('names booking lengths and locker sizes', () => {
    expect(durationLabel('0-30')).toBe('Up to 30 min');
    expect(durationLabel('61-120')).toBe('1–2 hours');
    expect(durationLabel('480+')).toBe('Over 8 hours');
    expect(durationLabel('odd')).toBe('odd');
    expect(sizeLabel('medium')).toBe('Medium');
    expect(sizeLabel('phone')).toBe('Phone');
    expect(sizeLabel('xl')).toBe('Xl');
  });
});

describe('bucketKeys', () => {
  const FROM = '2026-02-28T18:30:00.000Z'; // 1 March 00:00 in India
  const TO = '2026-03-02T18:30:00.000Z'; // 3 March 00:00 in India

  it('lists every day of the window in India time', () => {
    expect(bucketKeys(FROM, TO, 'day')).toEqual(['2026-03-01T00:00:00', '2026-03-02T00:00:00']);
  });

  it('lists every hour', () => {
    const keys = bucketKeys(FROM, TO, 'hour');
    expect(keys).toHaveLength(48);
    expect(keys[0]).toBe('2026-03-01T00:00:00');
    expect(keys[47]).toBe('2026-03-02T23:00:00');
  });

  it('starts weeks on Monday, like the database does', () => {
    // 1 March 2026 is a Sunday, so its week starts on Monday 23 February.
    expect(bucketKeys(FROM, '2026-03-08T18:30:00.000Z', 'week')).toEqual(['2026-02-23T00:00:00', '2026-03-02T00:00:00']);
  });

  it('lists months, including partial first and last ones', () => {
    expect(bucketKeys('2026-01-14T18:30:00.000Z', '2026-03-19T18:30:00.000Z', 'month')).toEqual(['2026-01-01T00:00:00', '2026-02-01T00:00:00', '2026-03-01T00:00:00']);
  });
});

describe('fillSeries', () => {
  it('adds zero rows for quiet buckets and keeps real rows in order', () => {
    const real = row('2026-03-02T00:00:00', { bookings: 2, net_paise: 25000 });
    const filled = fillSeries([real], ['2026-03-01T00:00:00', '2026-03-02T00:00:00', '2026-03-03T00:00:00']);
    expect(filled.map((r) => r.key)).toEqual(['2026-03-01T00:00:00', '2026-03-02T00:00:00', '2026-03-03T00:00:00']);
    expect(filled.map((r) => r.net_paise)).toEqual([0, 25000, 0]);
    expect(filled[1]).toBe(real);
  });
});

describe('buildTrend', () => {
  const SUMMARY = {
    from: '2026-02-28T18:30:00.000Z',
    to: '2026-03-02T18:30:00.000Z',
    previous_from: '2026-02-26T18:30:00.000Z',
    previous_to: '2026-02-28T18:30:00.000Z',
    interval: 'day',
    series: [row('2026-03-02T00:00:00', { bookings: 2, net_paise: 25000 })],
    previous_series: [row('2026-02-27T00:00:00', { bookings: 1, net_paise: 10000 })],
  } as unknown as SummaryResponse;

  it('lines this period up with the previous one, bucket by bucket, with running totals', () => {
    const points = buildTrend(SUMMARY);
    expect(points).toHaveLength(2);
    expect(points[0]).toMatchObject({ key: '2026-03-01T00:00:00', net: 0, bookings: 0, cumulative: 0, previousNet: 10000, previousBookings: 1, previousCumulative: 10000 });
    expect(points[1]).toMatchObject({ key: '2026-03-02T00:00:00', net: 25000, bookings: 2, cumulative: 25000, previousNet: 0, previousCumulative: 10000 });
    expect(points[0]?.tick).toBe('1 Mar');
    expect(points[1]?.label).toBe('Mon, 2 Mar 2026');
    expect(points[0]?.previousLabel).toBe('Fri, 27 Feb 2026');
  });

  it('shows no previous value where the previous period has fewer buckets', () => {
    const longer = { ...SUMMARY, to: '2026-03-03T18:30:00.000Z' } as SummaryResponse;
    const points = buildTrend(longer);
    expect(points).toHaveLength(3);
    expect(points[2]).toMatchObject({ previousNet: null, previousBookings: null, previousLabel: null });
  });
});

describe('time of day and weekday', () => {
  it('always gives 24 hours with zeros for quiet ones', () => {
    const hours = fillHours([row('10', { net_paise: 45000 }), row('15', { net_paise: 10000 })]);
    expect(hours).toHaveLength(24);
    expect(hours[10]).toMatchObject({ key: '10', label: '10 am', net_paise: 45000 });
    expect(hours[15]?.label).toBe('3 pm');
    expect(hours[3]).toMatchObject({ label: '3 am', net_paise: 0, bookings: 0 });
  });

  it('gives the week Monday first', () => {
    const week = fillWeekdays([row('1', { bookings: 2 }), row('0', { bookings: 5 })]);
    expect(week.map((r) => r.label)).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
    expect(week[0]?.bookings).toBe(2);
    expect(week[6]?.bookings).toBe(5);
    expect([...WEEK_ORDER]).toEqual([1, 2, 3, 4, 5, 6, 0]);
  });

  it('builds the weekday by hour grid, Monday first', () => {
    const grid = buildHeatmap([row('1-10', { net_paise: 45000, bookings: 2 }), row('0-23', { net_paise: 700, bookings: 1 })], 'net_paise');
    expect(grid.days).toHaveLength(7);
    expect(grid.days[0]?.label).toBe('Mon');
    expect(grid.days[0]?.values).toHaveLength(24);
    expect(grid.days[0]?.values[10]).toBe(45000);
    expect(grid.days[6]?.label).toBe('Sun');
    expect(grid.days[6]?.values[23]).toBe(700);
    expect(grid.max).toBe(45000);
    expect(grid.total).toBe(45700);
    expect(buildHeatmap([row('1-10', { bookings: 2 })], 'bookings').days[0]?.values[10]).toBe(2);
  });

  it('finds the busiest hours and skips hours with nothing', () => {
    const rows = [row('10', { net_paise: 45000 }), row('15', { net_paise: 10000 }), row('20', { net_paise: 5000 })];
    expect(peakHours(rows, 'net_paise', 2)).toEqual([
      { hour: 10, label: '10 am', value: 45000 },
      { hour: 15, label: '3 pm', value: 10000 },
    ]);
    expect(peakHours([row('4', { net_paise: 0 })], 'net_paise', 3)).toEqual([]);
  });
});

describe('topWithOther', () => {
  const rows = [row('a', { net_paise: 40, bookings: 4 }), row('b', { net_paise: 30, bookings: 3 }), row('c', { net_paise: 20, bookings: 2 }), row('d', { net_paise: 10, bookings: 1 })];

  it('keeps the biggest and folds the rest into one Other row with the amounts added up', () => {
    const result = topWithOther(rows, 2);
    expect(result.map((r) => r.key)).toEqual(['a', 'b', 'other']);
    expect(result[2]).toMatchObject({ label: 'Other', net_paise: 30, bookings: 3 });
  });

  it('adds no Other row when everything fits', () => {
    expect(topWithOther(rows, 4)).toHaveLength(4);
    expect(topWithOther(rows.slice(0, 2), 3).map((r) => r.key)).toEqual(['a', 'b']);
  });

  it('sorts by revenue, biggest first', () => {
    expect(topWithOther([...rows].reverse(), 4).map((r) => r.key)).toEqual(['a', 'b', 'c', 'd']);
  });
});

describe('sumRows and shareOf', () => {
  it('adds every figure', () => {
    const total = sumRows([row('a', { bookings: 2, net_paise: 100, booked_minutes: 60 }), row('b', { bookings: 3, net_paise: 50, booked_minutes: 30 })], 'x', 'Mixed');
    expect(total).toMatchObject({ key: 'x', label: 'Mixed', bookings: 5, net_paise: 150, booked_minutes: 90 });
  });

  it('gives a share from 0 to 1, and 0 when the whole is 0', () => {
    expect(shareOf(25, 100)).toBe(0.25);
    expect(shareOf(5, 0)).toBe(0);
  });
});
