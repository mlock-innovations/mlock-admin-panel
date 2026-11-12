import { describe, expect, it } from 'vitest';
import { buildPaymentStats, type PaymentsSummary } from '../../features/payments/lib/payments-summary';
import { formatRupees } from '../../utils/formatters';

function summary(overrides: Partial<PaymentsSummary> = {}): PaymentsSummary {
  return {
    total: 7,
    capturedCount: 4,
    collectedPaise: 10_000,
    refundedPaise: 1_500,
    netCollectedPaise: 8_500,
    capturedTodayCount: 3,
    collectedTodayPaise: 6_000,
    bookingCount: 3,
    bookingCollectedPaise: 7_000,
    topupCount: 1,
    topupCollectedPaise: 3_000,
    failed: 1,
    unpaid: 2,
    ...overrides,
  };
}

function stat(stats: ReturnType<typeof buildPaymentStats>, key: string) {
  const found = stats.find((s) => s.key === key);
  if (!found) throw new Error(`No stat with key ${key}`);
  return found;
}

describe('buildPaymentStats', () => {
  it('returns the five cards in order', () => {
    expect(buildPaymentStats(summary()).map((s) => s.key)).toEqual(['net', 'today', 'bookings', 'topups', 'failed']);
  });

  it('net collected shows the refunded amount in the caption', () => {
    const net = stat(buildPaymentStats(summary()), 'net');
    expect(net.value).toBe(formatRupees(8_500));
    expect(net.caption).toBe(`${formatRupees(1_500)} refunded`);
    expect(net.tone).toBe('success');
  });

  it('net collected says there were no refunds, and is calm when nothing is collected', () => {
    const net = stat(buildPaymentStats(summary({ refundedPaise: 0, netCollectedPaise: 0 })), 'net');
    expect(net.caption).toBe('No refunds');
    expect(net.tone).toBe('neutral');
  });

  it('collected today counts payments in singular, plural and none', () => {
    expect(stat(buildPaymentStats(summary({ capturedTodayCount: 1 })), 'today').caption).toBe('1 payment today');
    expect(stat(buildPaymentStats(summary({ capturedTodayCount: 3 })), 'today').caption).toBe('3 payments today');
    const none = stat(buildPaymentStats(summary({ capturedTodayCount: 0, collectedTodayPaise: 0 })), 'today');
    expect(none.caption).toBe('No payments today');
    expect(none.tone).toBe('neutral');
  });

  it('shows booking payments and wallet top-ups with their counts', () => {
    const stats = buildPaymentStats(summary());
    expect(stat(stats, 'bookings').value).toBe(formatRupees(7_000));
    expect(stat(stats, 'bookings').caption).toBe('3 payments captured');
    expect(stat(stats, 'topups').value).toBe(formatRupees(3_000));
    expect(stat(stats, 'topups').caption).toBe('1 top-up');
  });

  it('failed payments is red when any failed, and lists unfinished checkouts', () => {
    const failed = stat(buildPaymentStats(summary({ failed: 2, unpaid: 1 })), 'failed');
    expect(failed.value).toBe('2');
    expect(failed.tone).toBe('danger');
    expect(failed.caption).toBe('1 checkout not completed');
    expect(stat(buildPaymentStats(summary({ unpaid: 3 })), 'failed').caption).toBe('3 checkouts not completed');
  });

  it('failed payments is green when none failed', () => {
    const failed = stat(buildPaymentStats(summary({ failed: 0, unpaid: 0 })), 'failed');
    expect(failed.value).toBe('0');
    expect(failed.tone).toBe('success');
    expect(failed.caption).toBe('No unfinished checkouts');
  });
});
