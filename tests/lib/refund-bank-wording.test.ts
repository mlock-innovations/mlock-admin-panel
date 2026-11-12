import { describe, expect, it } from 'vitest';
import { refundSuccessMessage } from '../../features/payments/lib/refund-form';
import { refundStatusLabel, STATUS_FILTER_OPTIONS } from '../../features/refunds/lib/refund-status';
import { buildRefundTimeline } from '../../features/refunds/lib/refund-timeline';

const NOW = new Date('2026-10-20T06:00:00.000Z');
const base = {
  status: 'processed',
  created_at: '2026-10-20T05:00:00.000Z',
  processed_at: '2026-10-20T05:01:00.000Z',
  updated_at: '2026-10-20T05:01:00.000Z',
  initiated_by: 'admin',
};

describe('refundStatusLabel: processed means sent on, not in the customer\u2019s account', () => {
  it('calls a processed wallet refund Refunded, because the money is in the wallet', () => {
    expect(refundStatusLabel('processed', 'wallet')).toBe('Refunded');
  });

  it('calls a processed Razorpay refund Sent to bank', () => {
    expect(refundStatusLabel('processed', 'razorpay')).toBe('Sent to bank');
  });

  it('calls a processed refund with no known method Processed, which is true for both', () => {
    expect(refundStatusLabel('processed')).toBe('Processed');
    expect(refundStatusLabel('processed', null)).toBe('Processed');
    expect(refundStatusLabel('processed', undefined)).toBe('Processed');
  });

  it('leaves pending and failed alone whatever the method', () => {
    expect(refundStatusLabel('pending', 'wallet')).toBe('Pending');
    expect(refundStatusLabel('pending', 'razorpay')).toBe('Pending');
    expect(refundStatusLabel('failed', 'razorpay')).toBe('Failed');
  });

  it('shows a status it does not know as it arrived', () => {
    expect(refundStatusLabel('on_hold', 'razorpay')).toBe('on_hold');
  });
});

describe('the status filter', () => {
  it('calls the processed option Processed, because it covers wallet and bank refunds', () => {
    const processed = STATUS_FILTER_OPTIONS.find((option) => option.value === 'processed');
    expect(processed?.label).toBe('Processed');
  });
});

describe('the refund timeline', () => {
  it('says a processed refund to the original payment method was sent to the bank, and how long it takes', () => {
    const events = buildRefundTimeline({ ...base, method: 'razorpay' }, NOW);
    const last = events[events.length - 1];
    expect(last?.title).toBe('Sent to bank');
    expect(last?.detail).toBe(
      'Razorpay processed the refund and sent it to the customer\u2019s bank. It usually appears in their account within 5\u20137 working days.',
    );
  });

  it('still says a processed wallet refund was added to the wallet', () => {
    const events = buildRefundTimeline({ ...base, method: 'wallet' }, NOW);
    const last = events[events.length - 1];
    expect(last?.title).toBe('Refunded');
    expect(last?.detail).toBe('The money was added to the customer\u2019s wallet.');
  });
});

describe('the message after refunding from the panel', () => {
  it('tells the admin a refund to the original payment method will show as Sent to bank, and how long it takes', () => {
    const message = refundSuccessMessage({ method: 'razorpay', amountPaise: 100 });
    expect(message.startsWith('Refund of \u20b91.00 sent to Razorpay.')).toBe(true);
    expect(message).toContain('Sent to bank');
    expect(message).toContain('5\u20137 working days');
  });

  it('keeps the wallet message as it was', () => {
    expect(refundSuccessMessage({ method: 'wallet', amountPaise: 100 })).toBe('Refunded \u20b91.00 to the customer\u2019s wallet.');
  });
});
