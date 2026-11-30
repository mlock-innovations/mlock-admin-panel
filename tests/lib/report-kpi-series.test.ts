import { describe, expect, it } from 'vitest';
import { sparklinePath } from '@/features/revenue/lib/report-format';
import { currentSeriesRows, kpiSeries, zeroRow } from '@/features/revenue/lib/report-shape';
import type { BreakdownRow, SummaryResponse } from '@/features/revenue/types/report.types';

function row(key: string, change: Partial<BreakdownRow>): BreakdownRow {
  return { ...zeroRow(key), ...change };
}

describe('kpiSeries', () => {
  const rows = [
    row('a', { paid_bookings: 2, net_paise: 200, booked_minutes: 120, billed_paise: 220, refunded_paise: 20, discount_paise: 10 }),
    row('b', { lost_paise: 50 }),
    row('c', { paid_bookings: 1, net_paise: 150, booked_minutes: 60, billed_paise: 150 }),
  ];

  it('gives each figure its own line, one value per bucket for totals', () => {
    const series = kpiSeries(rows);
    expect(series.paidBookings).toEqual([2, 0, 1]);
    expect(series.discounts).toEqual([10, 0, 0]);
    expect(series.lost).toEqual([0, 50, 0]);
  });

  it('leaves quiet buckets out of averages and rates, so a day with no bookings does not read as zero', () => {
    const series = kpiSeries(rows);
    expect(series.avgBookingValue).toEqual([100, 150]);
    expect(series.revenuePerHour).toEqual([100, 150]);
    expect(series.refundRate).toHaveLength(2);
    expect(series.refundRate[0]).toBeCloseTo(20 / 220, 10);
    expect(series.refundRate[1]).toBe(0);
  });

  it('gives empty lines for no buckets', () => {
    expect(kpiSeries([])).toEqual({ paidBookings: [], avgBookingValue: [], revenuePerHour: [], refundRate: [], discounts: [], lost: [] });
  });
});

describe('currentSeriesRows', () => {
  it('has one row for every bucket of the window, zeros where nothing was booked', () => {
    const summary = {
      from: '2026-02-28T18:30:00.000Z',
      to: '2026-03-02T18:30:00.000Z',
      interval: 'day',
      series: [row('2026-03-02T00:00:00', { net_paise: 25000 })],
    } as unknown as SummaryResponse;
    const rows = currentSeriesRows(summary);
    expect(rows.map((r) => r.key)).toEqual(['2026-03-01T00:00:00', '2026-03-02T00:00:00']);
    expect(rows.map((r) => r.net_paise)).toEqual([0, 25000]);
  });
});

describe('sparklinePath with a shared scale', () => {
  it('scales two lines against the same range so they can be compared', () => {
    expect(sparklinePath([0, 5], 100, 20, { min: 0, max: 10 })).toBe('M0,20 L100,10');
    expect(sparklinePath([0, 10], 100, 20, { min: 0, max: 10 })).toBe('M0,20 L100,0');
  });
});
