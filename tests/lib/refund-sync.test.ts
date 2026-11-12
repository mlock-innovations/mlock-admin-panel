import { describe, expect, it } from 'vitest';
import { canSyncRefunds, parseRefundSyncResult, syncNotice } from '../../features/payments/lib/refund-sync';
import type { RefundSyncResult } from '../../features/payments/lib/refund-sync';

function result(overrides: Partial<RefundSyncResult> = {}): RefundSyncResult {
  return {
    razorpayRefundCount: 2,
    recorded: 0,
    repaired: 0,
    unchanged: 2,
    ourOwnSkipped: 0,
    conflicts: 0,
    problems: 0,
    note: 'Razorpay lists 2 refunds on this payment. All already match our records.',
    ...overrides,
  };
}

describe('canSyncRefunds', () => {
  it('allows an admin who can write on a payment that has a Razorpay payment id', () => {
    expect(canSyncRefunds({ razorpay_payment_id: 'pay_abc' }, true)).toBe(true);
  });

  it('refuses an admin who cannot write, because syncing can change records', () => {
    expect(canSyncRefunds({ razorpay_payment_id: 'pay_abc' }, false)).toBe(false);
  });

  it('refuses a payment with no Razorpay payment id, because there is nothing to ask Razorpay about', () => {
    expect(canSyncRefunds({ razorpay_payment_id: null }, true)).toBe(false);
    expect(canSyncRefunds({ razorpay_payment_id: undefined }, true)).toBe(false);
    expect(canSyncRefunds({ razorpay_payment_id: '' }, true)).toBe(false);
    expect(canSyncRefunds({ razorpay_payment_id: '   ' }, true)).toBe(false);
  });
});

describe('parseRefundSyncResult', () => {
  it('reads a valid answer from the backend', () => {
    const body = { razorpayRefundCount: 3, recorded: 1, repaired: 1, unchanged: 1, ourOwnSkipped: 0, conflicts: 0, problems: 0, note: 'A sentence.' };
    expect(parseRefundSyncResult(body)).toEqual(body);
  });

  it('uses an empty note when the server sends none', () => {
    const body = { razorpayRefundCount: 0, recorded: 0, repaired: 0, unchanged: 0, ourOwnSkipped: 0, conflicts: 0, problems: 0 };
    expect(parseRefundSyncResult(body).note).toBe('');
  });

  it('refuses an answer with a missing count', () => {
    expect(() => parseRefundSyncResult({ razorpayRefundCount: 1, recorded: 0, repaired: 0, unchanged: 1, ourOwnSkipped: 0, conflicts: 0 })).toThrow(
      'Unexpected answer from the server',
    );
  });

  it('refuses counts that are not whole, non-negative numbers', () => {
    const base = { razorpayRefundCount: 1, recorded: 0, repaired: 0, unchanged: 1, ourOwnSkipped: 0, conflicts: 0, problems: 0, note: '' };
    expect(() => parseRefundSyncResult({ ...base, recorded: '1' })).toThrow('Unexpected answer from the server');
    expect(() => parseRefundSyncResult({ ...base, recorded: -1 })).toThrow('Unexpected answer from the server');
    expect(() => parseRefundSyncResult({ ...base, recorded: 1.5 })).toThrow('Unexpected answer from the server');
    expect(() => parseRefundSyncResult({ ...base, recorded: Number.NaN })).toThrow('Unexpected answer from the server');
  });

  it('refuses a body that is not an object', () => {
    expect(() => parseRefundSyncResult(null)).toThrow('Unexpected answer from the server');
    expect(() => parseRefundSyncResult('x')).toThrow('Unexpected answer from the server');
    expect(() => parseRefundSyncResult(5)).toThrow('Unexpected answer from the server');
  });
});

describe('syncNotice', () => {
  it('shows the backend sentence as it is when everything already matches', () => {
    expect(syncNotice(result())).toEqual({ text: 'Razorpay lists 2 refunds on this payment. All already match our records.', isProblem: false });
  });

  it('does not treat recorded or corrected refunds as a problem', () => {
    expect(syncNotice(result({ recorded: 1, repaired: 1, note: 'Two things changed.' }))).toEqual({ text: 'Two things changed.', isProblem: false });
  });

  it('flags a disagreement with Razorpay and points the admin to the Alerts page', () => {
    const notice = syncNotice(result({ conflicts: 1, note: '1 disagrees with our records and need a look.' }));
    expect(notice.isProblem).toBe(true);
    expect(notice.text).toContain('1 disagrees with our records');
    expect(notice.text).toContain('Alerts page');
  });

  it('flags a refund that could not be recorded and points the admin to the Alerts page', () => {
    const notice = syncNotice(result({ problems: 1, note: '1 could not be recorded and raised an alert.' }));
    expect(notice.isProblem).toBe(true);
    expect(notice.text).toContain('Alerts page');
  });

  it('falls back to a plain sentence when the backend sent no note', () => {
    expect(syncNotice(result({ note: '' })).text).toBe('Razorpay was checked.');
  });
});
