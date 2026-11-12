import type { Tone } from '@/components/shared/tone';
import type { BreakdownRow, CustomerSummary } from '../types/report.types';

// The business figures behind the Revenue page. Money stays in whole paise; rates are fractions from 0 to 1.
// Every divide-by-zero gives 0, so a quiet period shows zeros instead of NaN.

export type ChangeDirection = 'up' | 'down' | 'flat' | 'new';

function ratio(part: number, whole: number): number {
  return whole > 0 ? part / whole : 0;
}

/** How a figure moved against the previous period, in words ready to show. */
export function describeChange(current: number, previous: number): { text: string; direction: ChangeDirection } {
  if (previous === 0) return current > 0 ? { text: 'New', direction: 'new' } : { text: 'No change', direction: 'flat' };
  const percent = ((current - previous) / previous) * 100;
  if (Math.abs(percent) < 0.05) return { text: 'No change', direction: 'flat' };
  const sign = percent > 0 ? '+' : '-';
  return { text: `${sign}${Math.abs(percent).toFixed(1)}%`, direction: percent > 0 ? 'up' : 'down' };
}

/** Green when the move is good, red when bad, grey when flat. Whether up is good depends on the figure (refunds: down is good). */
export function changeTone(direction: ChangeDirection, upIsGood: boolean): Tone {
  if (direction === 'flat') return 'neutral';
  const rising = direction === 'up' || direction === 'new';
  return rising === upIsGood ? 'success' : 'danger';
}

export interface RevenueKpis {
  netPaise: number;
  billedPaise: number;
  grossPaise: number;
  discountPaise: number;
  refundedPaise: number;
  walletPaise: number;
  lostPaise: number;
  bookings: number;
  paidBookings: number;
  avgBookingValuePaise: number;
  avgBookingMinutes: number;
  revenuePerHourPaise: number;
  refundRate: number;
  discountRate: number;
  cancellationRate: number;
  completionRate: number;
  walletShare: number;
}

export function computeKpis(row: BreakdownRow): RevenueKpis {
  const hours = row.booked_minutes / 60;
  return {
    netPaise: row.net_paise,
    billedPaise: row.billed_paise,
    grossPaise: row.gross_paise,
    discountPaise: row.discount_paise,
    refundedPaise: row.refunded_paise,
    walletPaise: row.wallet_paise,
    lostPaise: row.lost_paise,
    bookings: row.bookings,
    paidBookings: row.paid_bookings,
    avgBookingValuePaise: row.paid_bookings > 0 ? Math.round(row.net_paise / row.paid_bookings) : 0,
    avgBookingMinutes: row.paid_bookings > 0 ? Math.round(row.booked_minutes / row.paid_bookings) : 0,
    revenuePerHourPaise: hours > 0 ? Math.round(row.net_paise / hours) : 0,
    refundRate: ratio(row.refunded_paise, row.billed_paise),
    discountRate: ratio(row.discount_paise, row.gross_paise),
    cancellationRate: ratio(row.cancelled + row.expired, row.bookings),
    completionRate: ratio(row.completed, row.bookings),
    walletShare: ratio(row.wallet_paise, row.billed_paise),
  };
}

export interface CustomerMetrics {
  revenuePerUserPaise: number;
  repeatRate: number;
  newShare: number;
  avgDailyUsers: number;
  /** Average daily paying users as a share of all paying users in the window. */
  stickiness: number;
}

export function customerMetrics(summary: CustomerSummary): CustomerMetrics {
  const users = summary.paying_users;
  const avgDailyUsers = ratio(summary.user_days, summary.window_days);
  return {
    revenuePerUserPaise: users > 0 ? Math.round((summary.new_net_paise + summary.returning_net_paise) / users) : 0,
    repeatRate: ratio(summary.repeat_users, users),
    newShare: ratio(summary.new_users, users),
    avgDailyUsers,
    stickiness: ratio(avgDailyUsers, users),
  };
}
