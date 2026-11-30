import { describe, expect, it } from 'vitest';
import { canReplaceWithWallet, confirmCopy, formatRupees, replaceNotice } from '../../features/refunds/lib/refund-to-wallet';

const both = { canWritePayments: true, canReconcileWallet: true };

describe('canReplaceWithWallet', () => {
  it('is offered for a failed refund that was sent to the original payment method', () => {
    expect(canReplaceWithWallet({ status: 'failed', method: 'razorpay' }, both)).toBe(true);
  });

  it('treats a refund with no recorded method as a Razorpay refund', () => {
    expect(canReplaceWithWallet({ status: 'failed', method: undefined }, both)).toBe(true);
    expect(canReplaceWithWallet({ status: 'failed', method: null }, both)).toBe(true);
  });

  it('is not offered without write access to payments', () => {
    expect(canReplaceWithWallet({ status: 'failed', method: 'razorpay' }, { canWritePayments: false, canReconcileWallet: true })).toBe(false);
  });

  it('is not offered without wallet reconciliation access', () => {
    expect(canReplaceWithWallet({ status: 'failed', method: 'razorpay' }, { canWritePayments: true, canReconcileWallet: false })).toBe(false);
  });

  it('is not offered for a pending refund, which might still succeed', () => {
    expect(canReplaceWithWallet({ status: 'pending', method: 'razorpay' }, both)).toBe(false);
  });

  it('is not offered for a processed refund', () => {
    expect(canReplaceWithWallet({ status: 'processed', method: 'razorpay' }, both)).toBe(false);
  });

  it('is not offered for a refund that already went to the wallet', () => {
    expect(canReplaceWithWallet({ status: 'failed', method: 'wallet' }, both)).toBe(false);
  });
});

describe('formatRupees', () => {
  it('shows paise as rupees with two decimals', () => {
    expect(formatRupees(300)).toBe('\u20b93.00');
    expect(formatRupees(5000)).toBe('\u20b950.00');
    expect(formatRupees(123456)).toBe('\u20b91234.56');
  });
});

describe('confirmCopy', () => {
  it('names the amount and says what will happen', () => {
    const copy = confirmCopy(300);
    expect(copy.title).toContain('\u20b93.00');
    expect(copy.title).toContain('wallet');
    expect(copy.body).toContain('message');
    expect(copy.body).toContain('only once');
    expect(copy.confirmLabel).toBe('Yes, refund to wallet');
    expect(copy.cancelLabel).toBe('Cancel');
  });
});

describe('replaceNotice', () => {
  it('confirms the credit and that the customer was told', () => {
    const notice = replaceNotice({ customerNotified: true, note: 'ignored', amountPaise: 300 });
    expect(notice.isProblem).toBe(false);
    expect(notice.text).toContain('\u20b93.00');
    expect(notice.text).toContain('has been told');
  });

  it('warns the admin to tell the customer when the message could not be sent', () => {
    const note = 'The refund was added to the customer wallet, but the message to the customer could not be sent. Please tell them yourself.';
    const notice = replaceNotice({ customerNotified: false, note, amountPaise: 300 });
    expect(notice.isProblem).toBe(true);
    expect(notice.text).toBe(note);
  });
});
