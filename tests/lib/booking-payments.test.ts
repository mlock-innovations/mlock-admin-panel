import { describe, it, expect } from 'vitest';
import { paymentRowLabel } from '@/features/bookings/lib/booking-payments';

describe('paymentRowLabel', () => {
  it('labels a booking payment with its status', () => {
    expect(paymentRowLabel({ payment_type: 'booking', status: 'captured' })).toBe('Razorpay \u00b7 captured');
  });

  it('labels an overtime payment with its status', () => {
    expect(paymentRowLabel({ payment_type: 'overtime', status: 'failed' })).toBe('Overtime \u00b7 failed');
  });

  it('leaves the status out when it is empty', () => {
    expect(paymentRowLabel({ payment_type: 'booking', status: '' })).toBe('Razorpay');
  });
});
