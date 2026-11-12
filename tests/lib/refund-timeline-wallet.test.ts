import { describe, expect, it } from 'vitest';
import { buildRefundTimeline } from '../../features/refunds/lib/refund-timeline';

const NOW = new Date('2026-10-20T06:00:00.000Z');
const base = {
  created_at: '2026-10-20T05:00:00.000Z',
  processed_at: '2026-10-20T05:01:00.000Z',
  updated_at: '2026-10-20T05:01:00.000Z',
  initiated_by: 'admin',
};

describe('buildRefundTimeline: wallet refunds', () => {
  it('does not claim Razorpay confirmed a wallet refund', () => {
    const events = buildRefundTimeline({ ...base, status: 'processed', method: 'wallet' }, NOW);
    const last = events[events.length - 1];
    expect(last?.title).toBe('Refunded');
    expect(last?.detail).toContain('wallet');
    expect(last?.detail).not.toContain('Razorpay');
  });

  it('says an ordinary refund was sent to the bank', () => {
    const events = buildRefundTimeline({ ...base, status: 'processed', method: 'razorpay' }, NOW);
    expect(events[events.length - 1]?.detail).toBe('Razorpay processed the refund and sent it to the customer\u2019s bank. It usually appears in their account within 5\u20137 working days.');
  });

  it('does not say a pending wallet refund is waiting for Razorpay', () => {
    const events = buildRefundTimeline({ ...base, status: 'pending', processed_at: null, method: 'wallet' }, NOW);
    const waiting = events[events.length - 1];
    expect(waiting?.title).not.toBe('Waiting for Razorpay');
    expect(waiting?.detail).toContain('wallet');
  });

  it('says a wallet refund replaces a failed one', () => {
    const events = buildRefundTimeline({ ...base, status: 'processed', method: 'wallet', replaces_refund_id: 'da0afae3-d086-49b6-98a8-f0c40ac60b54' }, NOW);
    expect(events[0]?.detail).toContain('Requested by an admin');
    expect(events[0]?.detail).toContain('Replaces a refund that failed at Razorpay');
  });
});

describe('buildRefundTimeline: a failed refund and its replacement', () => {
  const failed = { ...base, status: 'failed', processed_at: null, method: 'razorpay' };

  it('adds a "refunded to wallet instead" step when a replacement exists', () => {
    const events = buildRefundTimeline(
      { ...failed, replaced_by_refund_id: 'bcfc629a-30e7-4c93-b6dd-84f0e5ae6217', replaced_by_amount_paise: 300, replaced_by_created_at: '2026-10-20T05:30:00.000Z' },
      NOW,
    );
    expect(events.map((e) => e.key)).toEqual(['requested', 'failed', 'replaced']);
    const replaced = events[2];
    expect(replaced?.title).toBe('Refunded to wallet instead');
    expect(replaced?.detail).toContain('\u20b93.00');
    expect(replaced?.at).toBe('2026-10-20T05:30:00.000Z');
    expect(replaced?.tone).toBe('success');
    expect(events[1]?.state).toBe('done');
  });

  it('shows no extra step and keeps the failure current when there is no replacement', () => {
    const events = buildRefundTimeline(failed, NOW);
    expect(events.map((e) => e.key)).toEqual(['requested', 'failed']);
    expect(events[1]?.state).toBe('current');
  });
});
