import { describe, expect, it } from 'vitest';
import {
  TOPUP_TRACE_EMPTY_MESSAGE,
  balanceBeforePaise,
  referenceLabel,
} from '../../features/wallet/lib/wallet-transaction-detail';
import type { WalletTransaction } from '../../features/wallet/lib/wallet-transactions';

function tx(overrides: Partial<WalletTransaction>): WalletTransaction {
  return {
    id: 'tx-1',
    type: 'credit_topup',
    amount_paise: 50000,
    balance_after_paise: 70000,
    reference_id: null,
    reference_type: null,
    description: 'Test',
    created_at: '2026-10-18T10:00:00.000Z',
    ...overrides,
  };
}

describe('balanceBeforePaise', () => {
  it('subtracts the amount for money in', () => {
    expect(balanceBeforePaise(tx({ type: 'credit_topup', amount_paise: 50000, balance_after_paise: 70000 }))).toBe(20000);
  });

  it('adds the amount back for money out', () => {
    expect(balanceBeforePaise(tx({ type: 'debit_booking', amount_paise: 8000, balance_after_paise: 12000 }))).toBe(20000);
  });

  it('is zero for the very first top-up of an empty wallet', () => {
    expect(balanceBeforePaise(tx({ type: 'credit_topup', amount_paise: 200000, balance_after_paise: 200000 }))).toBe(0);
  });

  it('gives nothing when the direction is not known', () => {
    expect(balanceBeforePaise(tx({ type: 'weird_type' }))).toBeNull();
  });
});

describe('referenceLabel', () => {
  it('names a booking by the last 8 characters of its id', () => {
    expect(referenceLabel(tx({ reference_type: 'booking', reference_id: 'booking-8111051f' }))).toBe('Booking 8111051F');
  });

  it('names the booking behind an overtime charge', () => {
    expect(referenceLabel(tx({ reference_type: 'overtime', reference_id: 'booking-8111051f' }))).toBe('Overtime on booking 8111051F');
  });

  it('names the booking behind a door-left-open charge', () => {
    expect(referenceLabel(tx({ reference_type: 'door_open', reference_id: 'booking-8111051f' }))).toBe('Door left open on booking 8111051F');
  });

  it('leaves the id out when a booking reference has none', () => {
    expect(referenceLabel(tx({ reference_type: 'booking', reference_id: null }))).toBe('Booking');
    expect(referenceLabel(tx({ reference_type: 'overtime', reference_id: null }))).toBe('Overtime charge');
    expect(referenceLabel(tx({ reference_type: 'door_open', reference_id: null }))).toBe('Door left open');
  });

  it('describes a Razorpay payment', () => {
    expect(referenceLabel(tx({ reference_type: 'razorpay_payment', reference_id: 'order_abc' }))).toBe('Razorpay payment');
  });

  it('describes admin adjustments', () => {
    expect(referenceLabel(tx({ reference_type: 'admin_manual_credit' }))).toBe('Added by an admin');
    expect(referenceLabel(tx({ reference_type: 'admin_manual_debit' }))).toBe('Deducted by an admin');
  });

  it('says so when there is no reference', () => {
    expect(referenceLabel(tx({ reference_type: null, reference_id: null }))).toBe('No reference');
  });

  it('says so when the reference fields are missing altogether', () => {
    expect(referenceLabel(tx({ reference_type: undefined, reference_id: undefined }))).toBe('No reference');
  });

  it('shows an unknown reference type as it is rather than hiding it', () => {
    expect(referenceLabel(tx({ reference_type: 'something_new' }))).toBe('something_new');
  });
});

describe('TOPUP_TRACE_EMPTY_MESSAGE', () => {
  it('explains that the log only covers the newest 100 events', () => {
    expect(TOPUP_TRACE_EMPTY_MESSAGE).toContain('newest 100');
  });
});
