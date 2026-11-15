import { describe, expect, it } from 'vitest';
import {
  describeCustomer,
  paymentMethodLabel,
  paymentStatusLabel,
  paymentStatusTone,
  paymentTypeLabel,
  paymentTypeTone,
  refundStatusTone,
  shortGatewayRef,
} from '../../features/payments/lib/payment-display';

describe('payment status', () => {
  it('gives every status the database allows its own colour', () => {
    expect(paymentStatusTone('created')).toBe('neutral');
    expect(paymentStatusTone('authorized')).toBe('info');
    expect(paymentStatusTone('captured')).toBe('success');
    expect(paymentStatusTone('failed')).toBe('danger');
    expect(paymentStatusTone('refunded')).toBe('warning');
  });

  it('shows an unknown status in calm grey', () => {
    expect(paymentStatusTone('something_new')).toBe('neutral');
  });

  it('capitalises the label and turns underscores into spaces', () => {
    expect(paymentStatusLabel('created')).toBe('Created');
    expect(paymentStatusLabel('partially_refunded')).toBe('Partially refunded');
    expect(paymentStatusLabel('')).toBe('');
  });
});

describe('payment type', () => {
  it('labels the two kinds of payment', () => {
    expect(paymentTypeLabel('booking')).toBe('Booking');
    expect(paymentTypeLabel('wallet_topup')).toBe('Wallet top-up');
    expect(paymentTypeLabel('some_thing')).toBe('Some thing');
  });

  it('colours bookings blue and everything else grey', () => {
    expect(paymentTypeTone('booking')).toBe('info');
    expect(paymentTypeTone('wallet_topup')).toBe('neutral');
  });
});

describe('payment method', () => {
  it('writes known methods properly, tidies unknown ones, and shows a dash when there is none', () => {
    expect(paymentMethodLabel(null)).toBe('—');
    expect(paymentMethodLabel('')).toBe('—');
    expect(paymentMethodLabel('upi')).toBe('UPI');
    expect(paymentMethodLabel('netbanking')).toBe('Net banking');
    expect(paymentMethodLabel('weird_method')).toBe('Weird method');
  });
});

describe('describeCustomer', () => {
  it('shows the name over the phone number', () => {
    expect(describeCustomer('Saif', '+919999999999')).toEqual({ primary: 'Saif', secondary: '+919999999999' });
  });

  it('shows just the name when there is no phone', () => {
    expect(describeCustomer('Saif', null)).toEqual({ primary: 'Saif', secondary: null });
  });

  it('uses the phone number as the main line when there is no name', () => {
    expect(describeCustomer(null, '+919999999999')).toEqual({ primary: '+919999999999', secondary: null });
  });

  it('says so clearly when nobody is on record, including blank text', () => {
    expect(describeCustomer(null, null)).toEqual({ primary: 'No customer on record', secondary: null });
    expect(describeCustomer('   ', '  ')).toEqual({ primary: 'No customer on record', secondary: null });
  });
});

describe('shortGatewayRef', () => {
  it('shows a dash when there is no reference', () => {
    expect(shortGatewayRef(null)).toBe('—');
    expect(shortGatewayRef('')).toBe('—');
  });

  it('leaves a short reference untouched', () => {
    expect(shortGatewayRef('pay_abc123')).toBe('pay_abc123');
  });

  it('cuts a long reference to the maximum length and adds an ellipsis', () => {
    expect(shortGatewayRef('pay_TnjGIPtKabcdefgh', 12)).toBe('pay_TnjGIPtK…');
  });
});

describe('refundStatusTone', () => {
  it('colours processed green, pending amber, failed red and anything else grey', () => {
    expect(refundStatusTone('processed')).toBe('success');
    expect(refundStatusTone('pending')).toBe('warning');
    expect(refundStatusTone('failed')).toBe('danger');
    expect(refundStatusTone('other')).toBe('neutral');
  });
});
