import { describe, expect, it } from 'vitest';
import {
  bucketLabel,
  bucketTitle,
  canGoNext,
  eventLabel,
  heatLevel,
  monthCells,
  periodLabel,
  shareOf,
  sumBookings,
  sumRevenuePaise,
  summariseUsage,
  uniqueLabels,
} from '@/features/analytics/lib/analytics-view';

const OCT_1 = '2026-10-01T00:00:00.000Z';

describe('bucketLabel and bucketTitle', () => {
  it('labels a day or week by its date and a month by month and year', () => {
    expect(bucketLabel(OCT_1, 'day')).toBe('1 Oct');
    expect(bucketLabel(OCT_1, 'week')).toBe('1 Oct');
    expect(bucketLabel(OCT_1, 'month')).toBe('Oct 2026');
  });
  it('gives a longer title for the tooltip', () => {
    expect(bucketTitle(OCT_1, 'month')).toBe('October 2026');
    expect(bucketTitle(OCT_1, 'week')).toContain('Week of');
    expect(bucketTitle(OCT_1, 'week')).toContain('1 Oct 2026');
    expect(bucketTitle(OCT_1, 'day')).toContain('1 Oct 2026');
  });
  it('returns the text unchanged when it is not a date', () => {
    expect(bucketLabel('nonsense', 'day')).toBe('nonsense');
    expect(bucketTitle('nonsense', 'month')).toBe('nonsense');
  });
});

describe('summariseUsage', () => {
  it('finds the busiest bucket and the average', () => {
    const result = summariseUsage([
      { bucket: 'a', active_users: 10 },
      { bucket: 'b', active_users: 30 },
      { bucket: 'c', active_users: 5 },
    ]);
    expect(result.peak?.bucket).toBe('b');
    expect(result.average).toBe(15);
  });
  it('rounds the average to one decimal', () => {
    expect(summariseUsage([{ bucket: 'a', active_users: 1 }, { bucket: 'b', active_users: 2 }, { bucket: 'c', active_users: 2 }]).average).toBe(1.7);
  });
  it('handles no data', () => {
    expect(summariseUsage([])).toEqual({ peak: null, average: 0 });
  });
});

describe('eventLabel and shareOf', () => {
  it('turns an event name into readable text', () => {
    expect(eventLabel('booking_created')).toBe('Booking created');
    expect(eventLabel('app.open')).toBe('App open');
    expect(eventLabel('')).toBe('Unknown');
  });
  it('works out a whole-number share', () => {
    expect(shareOf(25, 100)).toBe(25);
    expect(shareOf(1, 3)).toBe(33);
    expect(shareOf(5, 0)).toBe(0);
  });
});

describe('uniqueLabels', () => {
  it('keeps unique names as they are and adds a short id to repeated names', () => {
    expect(
      uniqueLabels([
        { id: 'aaaa1111', name: 'Mall' },
        { id: 'bbbb2222', name: 'Park' },
        { id: 'cccc3333', name: 'Mall' },
      ]),
    ).toEqual(['Mall (aaaa)', 'Park', 'Mall (cccc)']);
  });
});

describe('sums', () => {
  it('adds up bookings and revenue', () => {
    expect(sumBookings([{ date: '2026-10-01', booking_count: 2 }, { date: '2026-10-02', booking_count: 3 }])).toBe(5);
    expect(sumRevenuePaise([{ station_id: 'a', station_name: 'A', total_revenue_paise: 100, payment_count: 1 }, { station_id: 'b', station_name: 'B', total_revenue_paise: 250, payment_count: 2 }])).toBe(350);
  });
});

describe('periodLabel and canGoNext', () => {
  it('names the period', () => {
    expect(periodLabel('month', 2026, 9)).toBe('October 2026');
    expect(periodLabel('year', 2026, 9)).toBe('2026');
  });
  it('stops at the current month or year', () => {
    expect(canGoNext('month', 2026, 8, 2026, 9)).toBe(true);
    expect(canGoNext('month', 2026, 9, 2026, 9)).toBe(false);
    expect(canGoNext('month', 2025, 11, 2026, 0)).toBe(true);
    expect(canGoNext('year', 2025, 0, 2026, 9)).toBe(true);
    expect(canGoNext('year', 2026, 0, 2026, 9)).toBe(false);
  });
});

describe('heatLevel', () => {
  it('maps a count to one of five shades', () => {
    expect(heatLevel(0, 10)).toBe(0);
    expect(heatLevel(1, 10)).toBe(1);
    expect(heatLevel(3, 10)).toBe(2);
    expect(heatLevel(5, 10)).toBe(3);
    expect(heatLevel(8, 10)).toBe(4);
    expect(heatLevel(5, 0)).toBe(0);
  });
});

describe('monthCells', () => {
  it('lines up October 2026 under Monday-first weekdays', () => {
    const cells = monthCells(2026, 10, [{ date: '2026-10-02T00:00:00.000Z', booking_count: 7 }]);
    expect(cells).toHaveLength(35);
    expect(cells[0]).toBeNull();
    expect(cells[2]).toBeNull();
    expect(cells[3]?.day).toBe(1);
    expect(cells[3]?.count).toBe(0);
    expect(cells[4]?.date).toBe('2026-10-02');
    expect(cells[4]?.count).toBe(7);
    expect(cells[33]?.day).toBe(31);
    expect(cells[34]).toBeNull();
  });
});
