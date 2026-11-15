import { describe, expect, it } from 'vitest';
import { bankReferenceText, canCheckRefund, checkNotice } from '../../features/refunds/lib/refund-check';
import type { RefundCheckResult } from '../../features/refunds/lib/refund-check';

function result(overrides: Partial<RefundCheckResult> = {}): RefundCheckResult {
  return { outcome: 'processed', note: 'Razorpay processed the refund.', razorpayStatus: 'processed', bankReference: null, ...overrides };
}

describe('canCheckRefund', () => {
  it('allows a pending refund to the original payment method for an admin who can write', () => {
    expect(canCheckRefund({ status: 'pending', method: 'razorpay' }, true)).toBe(true);
  });

  it('treats a refund with no recorded method as a Razorpay refund', () => {
    expect(canCheckRefund({ status: 'pending', method: undefined }, true)).toBe(true);
    expect(canCheckRefund({ status: 'pending', method: null }, true)).toBe(true);
  });

  it('refuses a wallet refund', () => {
    expect(canCheckRefund({ status: 'pending', method: 'wallet' }, true)).toBe(false);
  });

  it('refuses a refund that is already processed or failed', () => {
    expect(canCheckRefund({ status: 'processed', method: 'razorpay' }, true)).toBe(false);
    expect(canCheckRefund({ status: 'failed', method: 'razorpay' }, true)).toBe(false);
  });

  it('refuses an admin who cannot write', () => {
    expect(canCheckRefund({ status: 'pending', method: 'razorpay' }, false)).toBe(false);
  });
});

describe('bankReferenceText', () => {
  it('shows the kind and the number', () => {
    expect(bankReferenceText({ kind: 'ARN', value: '12345' })).toBe('ARN 12345');
  });
});

describe('checkNotice', () => {
  it('says the refund was processed, without a bank reference when there is none', () => {
    const notice = checkNotice(result());
    expect(notice.text).toContain('processed');
    expect(notice.text).not.toContain('Bank reference');
    expect(notice.isProblem).toBe(false);
  });

  it('includes the bank reference when Razorpay gave one', () => {
    const notice = checkNotice(result({ bankReference: { kind: 'ARN', value: '123456' } }));
    expect(notice.text).toContain('Bank reference: ARN 123456');
  });

  it('says a failed refund failed, points to the wallet fallback and counts as a problem', () => {
    const notice = checkNotice(result({ outcome: 'failed', razorpayStatus: 'failed' }));
    expect(notice.text).toContain('failed');
    expect(notice.text).toContain('wallet');
    expect(notice.isProblem).toBe(true);
  });

  it('says Razorpay is still working and is not a problem', () => {
    const notice = checkNotice(result({ outcome: 'waiting', razorpayStatus: 'pending' }));
    expect(notice.text).toContain('still processing');
    expect(notice.isProblem).toBe(false);
  });

  it('passes on the note when nothing needed updating', () => {
    const notice = checkNotice(result({ outcome: 'unchanged', note: 'The refund is already processed. Nothing to change.' }));
    expect(notice.text).toContain('already processed');
    expect(notice.isProblem).toBe(false);
  });

  it('warns about a conflict, mentions the critical alert and keeps the explanation', () => {
    const notice = checkNotice(result({ outcome: 'conflict', note: 'We recorded this refund as failed, but Razorpay says it was processed.' }));
    expect(notice.text).toContain('critical alert');
    expect(notice.text).toContain('Razorpay says it was processed');
    expect(notice.isProblem).toBe(true);
  });

  it('passes on the explanation when Razorpay has no such refund, and counts it as a problem', () => {
    const notice = checkNotice(result({ outcome: 'not_found_at_razorpay', razorpayStatus: null, note: 'Razorpay has no refund for this request.' }));
    expect(notice.text).toContain('Razorpay has no refund for this request.');
    expect(notice.isProblem).toBe(true);
  });
});
