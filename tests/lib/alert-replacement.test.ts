import { describe, expect, it } from 'vitest';
import { alertNextStep } from '../../features/alerts/lib/alert-display';
import { alertWhatToDo, isHandledByWalletRefund } from '../../features/alerts/lib/alert-replacement';

const replaced = { replaced_by_refund_id: 'bcfc629a-30e7-4c93-b6dd-84f0e5ae6217', replaced_by_amount_paise: 300 };

describe('isHandledByWalletRefund', () => {
  it('is true for a refund-failed alert whose refund was replaced', () => {
    expect(isHandledByWalletRefund('REFUND_FAILED_AT_RAZORPAY', replaced)).toBe(true);
    expect(isHandledByWalletRefund('refund_failed_at_razorpay', replaced)).toBe(true);
  });

  it('is false when nothing replaced the refund', () => {
    expect(isHandledByWalletRefund('REFUND_FAILED_AT_RAZORPAY', { replaced_by_refund_id: null })).toBe(false);
    expect(isHandledByWalletRefund('REFUND_FAILED_AT_RAZORPAY', {})).toBe(false);
    expect(isHandledByWalletRefund('REFUND_FAILED_AT_RAZORPAY', null)).toBe(false);
    expect(isHandledByWalletRefund('REFUND_FAILED_AT_RAZORPAY', undefined)).toBe(false);
  });

  it('is false for any other kind of alert, even on a replaced refund', () => {
    expect(isHandledByWalletRefund('REFUND_STATUS_CONFLICT', replaced)).toBe(false);
  });
});

describe('alertWhatToDo', () => {
  it('tells the admin it is handled when the refund was replaced', () => {
    const text = alertWhatToDo('REFUND_FAILED_AT_RAZORPAY', replaced);
    expect(text).not.toBeNull();
    expect(text?.startsWith('Handled')).toBe(true);
    expect(text).toContain('\u20b93.00');
  });

  it('gives the normal advice when the refund was not replaced', () => {
    expect(alertWhatToDo('REFUND_FAILED_AT_RAZORPAY', { replaced_by_refund_id: null })).toBe(alertNextStep('REFUND_FAILED_AT_RAZORPAY'));
  });

  it('gives the normal advice for another alert type even on a replaced refund', () => {
    expect(alertWhatToDo('REFUND_STATUS_CONFLICT', replaced)).toBe(alertNextStep('REFUND_STATUS_CONFLICT'));
  });
});
