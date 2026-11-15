import { describe, expect, it } from 'vitest';
import { describeCustomer, isReceiptAvailable } from '../../features/payments/lib/payment-display';

describe('describeCustomer with an account', () => {
  it('calls a customer with an account but no name or phone "Unnamed user"', () => {
    expect(describeCustomer(null, null, true)).toEqual({ primary: 'Unnamed user', secondary: null });
  });

  it('still says nobody is on record when there is no account at all', () => {
    expect(describeCustomer(null, null)).toEqual({ primary: 'No customer on record', secondary: null });
    expect(describeCustomer(null, null, false)).toEqual({ primary: 'No customer on record', secondary: null });
  });

  it('shows the name over the phone when the name is known', () => {
    expect(describeCustomer('Saif', '+919999999999', true)).toEqual({ primary: 'Saif', secondary: '+919999999999' });
  });

  it('shows the phone when only the phone is known', () => {
    expect(describeCustomer(null, '+919999999999', true)).toEqual({ primary: '+919999999999', secondary: null });
  });
});

describe('isReceiptAvailable', () => {
  it('is true for money that was paid: captured and refunded', () => {
    expect(isReceiptAvailable('captured')).toBe(true);
    expect(isReceiptAvailable('refunded')).toBe(true);
  });

  it('is false for payments that were never completed', () => {
    expect(isReceiptAvailable('created')).toBe(false);
    expect(isReceiptAvailable('authorized')).toBe(false);
    expect(isReceiptAvailable('failed')).toBe(false);
  });

  it('is false for a status we do not know about', () => {
    expect(isReceiptAvailable('something_new')).toBe(false);
  });
});
