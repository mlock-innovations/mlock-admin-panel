import { describe, expect, it } from 'vitest';
import { canReplaceWithWallet } from '../../features/refunds/lib/refund-to-wallet';

const both = { canWritePayments: true, canReconcileWallet: true };

describe('canReplaceWithWallet once a replacement exists', () => {
  it('is no longer offered when the refund was already replaced', () => {
    expect(canReplaceWithWallet({ status: 'failed', method: 'razorpay', replacedByRefundId: 'bcfc629a-30e7-4c93-b6dd-84f0e5ae6217' }, both)).toBe(false);
  });

  it('is still offered when there is no replacement', () => {
    expect(canReplaceWithWallet({ status: 'failed', method: 'razorpay', replacedByRefundId: null }, both)).toBe(true);
    expect(canReplaceWithWallet({ status: 'failed', method: 'razorpay', replacedByRefundId: undefined }, both)).toBe(true);
  });
});
