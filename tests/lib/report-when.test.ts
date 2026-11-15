import { describe, expect, it } from 'vitest';
import { meaningOf } from '@/features/revenue/lib/glossary';
import { zeroRow } from '@/features/revenue/lib/report-shape';
import { exportDimension, TAB_OPTIONS, WHEN_DIMENSIONS } from '@/features/revenue/lib/report-tabs';
import { barValue, bestWindow, buildHighlights, heatPercent, hourBars, hourWindow, minutesLong, minutesShort, topSlots, weekdayBars } from '@/features/revenue/lib/report-when';
import type { BreakdownRow } from '@/features/revenue/types/report.types';

const row = (key: string, change: Partial<BreakdownRow>): BreakdownRow => ({ ...zeroRow(key), ...change });
const DASH = '\u2014';

describe('hourWindow', () => {
  it('reads the booked-between filter, and falls back to the whole day', () => {
    expect(hourWindow('7', '17')).toEqual({ from: 7, to: 17 });
    expect(hourWindow('0', '24')).toEqual({ from: 0, to: 24 });
    for (const [from, to] of [['', ''], ['7', ''], ['17', '7'], ['x', '5'], ['-1', '5'], ['3', '25']] as const) expect(hourWindow(from, to), `${from}-${to}`).toEqual({ from: 0, to: 24 });
  });
});

describe('hourBars and weekdayBars', () => {
  const rows = [
    row('7', { net_paise: 1000, bookings: 4, paid_bookings: 2, booked_minutes: 180 }),
    row('18', { net_paise: 5000, bookings: 10, paid_bookings: 5, booked_minutes: 600 }),
  ];

  it('gives 24 hours with zeros for quiet ones, and works out each average', () => {
    const bars = hourBars(rows, { from: 0, to: 24 });
    expect(bars).toHaveLength(24);
    expect(bars[7]).toMatchObject({ label: '7 am', revenuePaise: 1000, bookings: 4, avgMinutes: 90, avgValuePaise: 500 });
    expect(bars[3]).toMatchObject({ label: '3 am', revenuePaise: 0, avgMinutes: 0, avgValuePaise: 0 });
  });

  it('keeps only the hours in the window', () => {
    const bars = hourBars(rows, { from: 7, to: 18 });
    expect(bars).toHaveLength(11);
    expect([bars[0]?.label, bars[10]?.label]).toEqual(['7 am', '5 pm']);
  });

  it('reads one figure from a bar', () => {
    const bar = hourBars(rows, { from: 0, to: 24 })[7];
    if (!bar) throw new Error('missing bar');
    expect([barValue(bar, 'revenue'), barValue(bar, 'bookings'), barValue(bar, 'length')]).toEqual([1000, 4, 90]);
  });

  it('gives seven weekdays, Monday first', () => {
    const bars = weekdayBars([row('0', { bookings: 1 }), row('1', { bookings: 2 })]);
    expect(bars.map((b) => b.label)).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
    expect(bars.map((b) => b.bookings)).toEqual([2, 0, 0, 0, 0, 0, 1]);
  });
});

describe('bestWindow', () => {
  const rows = [row('6', { bookings: 1 }), row('17', { bookings: 3 }), row('18', { bookings: 5 }), row('19', { bookings: 4 })];

  it('finds the busiest run of hours and its share of the total', () => {
    const best = bestWindow(rows, 'bookings', 3);
    expect(best).toMatchObject({ from: 17, to: 20, value: 12 });
    expect(best?.share).toBeCloseTo(12 / 13, 10);
  });

  it('is null when nothing happened or the width is wrong', () => {
    expect(bestWindow([], 'bookings', 3)).toBeNull();
    expect(bestWindow(rows, 'bookings', 0)).toBeNull();
    expect(bestWindow(rows, 'bookings', 25)).toBeNull();
  });
});

describe('buildHighlights', () => {
  it('names the busiest hour, window, weekday and the typical booking length', () => {
    const hours = [
      row('17', { net_paise: 300000, bookings: 3, paid_bookings: 3, booked_minutes: 180 }),
      row('18', { net_paise: 500000, bookings: 5, paid_bookings: 4, booked_minutes: 240 }),
      row('19', { net_paise: 200000, bookings: 4, paid_bookings: 2, booked_minutes: 120 }),
    ];
    const weekdays = [row('6', { net_paise: 700000 }), row('1', { net_paise: 300000 })];
    const items = buildHighlights(hours, weekdays);
    expect(items.map((i) => i.key)).toEqual(['peak-revenue', 'peak-bookings', 'peak-window', 'peak-weekday', 'booking-length']);
    expect(items[0]).toMatchObject({ value: '6 pm' });
    expect(items[0]?.caption).toMatch(/earned$/);
    expect(items[1]).toMatchObject({ value: '6 pm', caption: '5 bookings' });
    expect(items[2]).toMatchObject({ value: '5 pm to 8 pm', caption: '100% of bookings' });
    expect(items[3]).toMatchObject({ value: 'Saturday' });
    expect(items[4]).toMatchObject({ value: '1 h', caption: 'Across 9 paid bookings' });
  });

  it('shows dashes and one calm caption when nothing was booked', () => {
    const items = buildHighlights([], []);
    expect(items).toHaveLength(5);
    expect(items.every((i) => i.value === DASH && i.caption === 'No bookings in this period')).toBe(true);
  });
});

describe('time and heat helpers', () => {
  it('writes booking lengths in words and in short form', () => {
    expect([0, 45, 60, 90, 125].map(minutesLong)).toEqual(['0 min', '45 min', '1 h', '1 h 30 min', '2 h 5 min']);
    expect(minutesLong(Number.NaN)).toBe(DASH);
    expect([45, 90, 120].map(minutesShort)).toEqual(['45m', '1.5h', '2h']);
  });

  it('turns a value into a colour strength, with nothing for nothing', () => {
    expect([heatPercent(0, 10), heatPercent(5, 0), heatPercent(-1, 10), heatPercent(10, 10), heatPercent(1, 10)]).toEqual([0, 0, 0, 100, 17]);
  });

  it('lists the best weekday and hour slots, biggest first, and skips empty or odd rows', () => {
    const rows = [row('6-18', { net_paise: 500, bookings: 2 }), row('1-9', { net_paise: 900, bookings: 1 }), row('6-7', {}), row('x', { net_paise: 99999, bookings: 99 })];
    expect(topSlots(rows, 'net_paise', 5).map((s) => s.label)).toEqual(['Mon, 9 am', 'Sat, 6 pm']);
    expect(topSlots(rows, 'bookings', 1).map((s) => s.label)).toEqual(['Sat, 6 pm']);
  });
});

describe('tabs and glossary', () => {
  it('has the two sections built so far, and the hour breakdown for the When export', () => {
    expect(TAB_OPTIONS.map((o) => o.value)).toEqual(['overview', 'when']);
    expect([...WHEN_DIMENSIONS]).toEqual(['hour', 'weekday', 'weekday_hour']);
    expect([exportDimension('overview'), exportDimension('when')]).toEqual(['time', 'hour']);
  });

  it('explains the new terms', () => {
    for (const term of ['Peak hour', 'Footfall', 'Booking length', 'Busiest window', 'Heatmap']) expect(meaningOf(term), term).not.toBe('');
  });
});
