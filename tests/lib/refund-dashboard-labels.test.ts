import { describe, expect, it } from 'vitest';
import { alertNextStep, alertTypeLabel } from '../../features/alerts/lib/alert-display';
import { initiatedByLabel } from '../../features/refunds/lib/refund-display';
import { buildRefundTimeline } from '../../features/refunds/lib/refund-timeline';

const NOW = new Date('2026-10-20T06:00:00.000Z');
const base = {
  status: 'processed',
  created_at: '2026-10-20T05:00:00.000Z',
  processed_at: '2026-10-20T05:01:00.000Z',
  updated_at: '2026-10-20T05:01:00.000Z',
  method: 'razorpay',
};

describe('a refund made in the Razorpay dashboard', () => {
  it('names the source Razorpay dashboard', () => {
    expect(initiatedByLabel('razorpay')).toBe('Razorpay dashboard');
  });

  it('keeps the other sources and the not-recorded fallback', () => {
    expect(initiatedByLabel('admin')).toBe('Admin');
    expect(initiatedByLabel('user')).toBe('Customer');
    expect(initiatedByLabel('system')).toBe('System');
    expect(initiatedByLabel(null)).toBe('Not recorded');
  });

  it('says in the timeline that it was made in the dashboard, not requested by a person here', () => {
    const first = buildRefundTimeline({ ...base, initiated_by: 'razorpay' }, NOW)[0];
    expect(first?.detail).toBe('Made directly in the Razorpay dashboard');
  });

  it('still says who asked for a refund made from the panel', () => {
    const first = buildRefundTimeline({ ...base, initiated_by: 'admin' }, NOW)[0];
    expect(first?.detail).toBe('Requested by an admin');
  });
});

describe('alert wording for the dashboard refund alert types', () => {
  it('has a plain name for each', () => {
    expect(alertTypeLabel('REFUND_MADE_IN_RAZORPAY')).toBe('Refund made in the Razorpay dashboard');
    expect(alertTypeLabel('REFUND_EXCEEDS_PAYMENT')).toBe('Possible double refund');
    expect(alertTypeLabel('REFUND_FOR_UNKNOWN_PAYMENT')).toBe('Refund on an unknown payment');
    expect(alertTypeLabel('UNRECORDED_RAZORPAY_REFUND')).toBe('Razorpay refund not recorded');
  });

  it('has advice for each, and every piece of advice points the admin to the Razorpay dashboard or the payment', () => {
    for (const type of ['REFUND_MADE_IN_RAZORPAY', 'REFUND_EXCEEDS_PAYMENT', 'REFUND_FOR_UNKNOWN_PAYMENT', 'UNRECORDED_RAZORPAY_REFUND']) {
      const advice = alertNextStep(type);
      expect(advice).not.toBeNull();
      expect(advice).toContain('Razorpay');
    }
  });

  it('warns about a possible double refund and tells the admin not to refund more', () => {
    const advice = alertNextStep('REFUND_EXCEEDS_PAYMENT');
    expect(advice).toContain('twice');
    expect(advice).toContain('Do not refund anything more');
  });

  it('tells the admin the customer was not messaged about a dashboard refund', () => {
    expect(alertNextStep('REFUND_MADE_IN_RAZORPAY')).toContain('not sent a message');
  });
});
