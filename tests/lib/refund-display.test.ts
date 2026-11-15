import { describe, expect, it } from 'vitest';
import { REFUND_TABS, initiatedByLabel, refundPaymentNote } from '../../features/refunds/lib/refund-display';

describe('REFUND_TABS', () => {
  it('lists the two tabs, Details first', () => {
    expect([...REFUND_TABS]).toEqual(['details', 'timeline']);
  });
});

describe('initiatedByLabel', () => {
  it('names who started the refund', () => {
    expect(initiatedByLabel('user')).toBe('Customer');
    expect(initiatedByLabel('admin')).toBe('Admin');
    expect(initiatedByLabel('system')).toBe('System');
  });

  it('says so when it was not recorded or is unknown', () => {
    expect(initiatedByLabel(null)).toBe('Not recorded');
    expect(initiatedByLabel('bot')).toBe('Not recorded');
    expect(initiatedByLabel('')).toBe('Not recorded');
  });
});

describe('refundPaymentNote', () => {
  it('says full when the refund equals the payment', () => {
    expect(refundPaymentNote(6000, 6000)).toBe('Full refund of the ₹60.00 payment');
  });

  it('says part when the refund is smaller than the payment', () => {
    expect(refundPaymentNote(2000, 6000)).toBe('Part of the ₹60.00 payment');
  });

  it('says nothing when the payment amount is unknown or unusable', () => {
    expect(refundPaymentNote(6000, null)).toBeNull();
    expect(refundPaymentNote(6000, 0)).toBeNull();
  });

  it('says nothing when the refund is larger than the payment, since that should not happen', () => {
    expect(refundPaymentNote(7000, 6000)).toBeNull();
  });
});
