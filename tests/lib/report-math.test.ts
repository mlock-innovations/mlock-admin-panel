import { describe, expect, it } from 'vitest';
import { changeTone, computeKpis, customerMetrics, describeChange } from '@/features/revenue/lib/report-math';
import type { BreakdownRow, CustomerSummary } from '@/features/revenue/types/report.types';

// The same totals as the backend's own test: 5 bookings, 4 paid, 60000 paise net.
const TOTAL: BreakdownRow = {
  key: 'all', label: 'All bookings', bookings: 5, completed: 3, cancelled: 1, expired: 0, paid_bookings: 4,
  gross_paise: 66000, discount_paise: 1000, billed_paise: 65000, refunded_paise: 5000, net_paise: 60000,
  wallet_paise: 4000, discounted_bookings: 1, lost_paise: 8000, booked_minutes: 480,
};
const NOTHING: BreakdownRow = { ...TOTAL, bookings: 0, completed: 0, cancelled: 0, paid_bookings: 0, gross_paise: 0, discount_paise: 0, billed_paise: 0, refunded_paise: 0, net_paise: 0, wallet_paise: 0, discounted_bookings: 0, lost_paise: 0, booked_minutes: 0 };

describe('describeChange', () => {
  it.each([
    [120, 100, '+20.0%', 'up'],
    [80, 100, '-20.0%', 'down'],
    [100, 100, 'No change', 'flat'],
    [0, 0, 'No change', 'flat'],
    [50, 0, 'New', 'new'],
    [0, 100, '-100.0%', 'down'],
    [10001, 10000, 'No change', 'flat'],
  ] as const)('%d against %d reads %s', (current, previous, text, direction) => {
    expect(describeChange(current, previous)).toEqual({ text, direction });
  });
});

describe('changeTone', () => {
  it('colours a change by direction and by whether up is good', () => {
    expect(changeTone('up', true)).toBe('success');
    expect(changeTone('new', true)).toBe('success');
    expect(changeTone('down', true)).toBe('danger');
    expect(changeTone('up', false)).toBe('danger');
    expect(changeTone('down', false)).toBe('success');
    expect(changeTone('flat', true)).toBe('neutral');
    expect(changeTone('flat', false)).toBe('neutral');
  });
});

describe('computeKpis', () => {
  it('works out every business figure from the totals', () => {
    const kpis = computeKpis(TOTAL);
    expect(kpis).toMatchObject({
      netPaise: 60000, billedPaise: 65000, grossPaise: 66000, discountPaise: 1000, refundedPaise: 5000, walletPaise: 4000, lostPaise: 8000,
      bookings: 5, paidBookings: 4, avgBookingValuePaise: 15000, avgBookingMinutes: 120, revenuePerHourPaise: 7500,
    });
    expect(kpis.refundRate).toBeCloseTo(5000 / 65000, 10);
    expect(kpis.discountRate).toBeCloseTo(1000 / 66000, 10);
    expect(kpis.cancellationRate).toBeCloseTo(0.2, 10);
    expect(kpis.completionRate).toBeCloseTo(0.6, 10);
    expect(kpis.walletShare).toBeCloseTo(4000 / 65000, 10);
  });

  it('gives zeros, never NaN or infinity, when nothing happened', () => {
    const kpis = computeKpis(NOTHING);
    for (const value of Object.values(kpis)) expect(Number.isFinite(value)).toBe(true);
    expect(kpis).toMatchObject({ avgBookingValuePaise: 0, avgBookingMinutes: 0, revenuePerHourPaise: 0, refundRate: 0, discountRate: 0, cancellationRate: 0, walletShare: 0 });
  });

  it('rounds money to whole paise', () => {
    expect(computeKpis({ ...TOTAL, net_paise: 10000, paid_bookings: 3 }).avgBookingValuePaise).toBe(3333);
  });
});

describe('customerMetrics', () => {
  const SUMMARY: CustomerSummary = { paying_users: 3, new_users: 2, returning_users: 1, repeat_users: 1, new_net_paise: 15000, returning_net_paise: 45000, user_days: 4, window_days: 2 };

  it('works out revenue per user, repeat rate, new share, average daily users and stickiness', () => {
    const metrics = customerMetrics(SUMMARY);
    expect(metrics.revenuePerUserPaise).toBe(20000);
    expect(metrics.repeatRate).toBeCloseTo(1 / 3, 10);
    expect(metrics.newShare).toBeCloseTo(2 / 3, 10);
    expect(metrics.avgDailyUsers).toBe(2);
    expect(metrics.stickiness).toBeCloseTo(2 / 3, 10);
  });

  it('gives zeros when nobody paid', () => {
    const metrics = customerMetrics({ ...SUMMARY, paying_users: 0, new_users: 0, returning_users: 0, repeat_users: 0, new_net_paise: 0, returning_net_paise: 0, user_days: 0 });
    expect(metrics).toEqual({ revenuePerUserPaise: 0, repeatRate: 0, newShare: 0, avgDailyUsers: 0, stickiness: 0 });
  });
});
