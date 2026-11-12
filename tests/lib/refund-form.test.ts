import { describe, expect, it } from 'vitest';
import {
  RAZORPAY_REFUND_WINDOW_DAYS,
  computeRefundable,
  confirmationText,
  defaultRefundMethod,
  methodUnavailableReason,
  parseRupeesToPaise,
  paiseToRupeesText,
  refundErrorHelp,
  refundFormErrors,
  refundSuccessMessage,
  pickDefaultMethod,
  refundMethodLabel,
  refundMethodOptions,
  refundUnavailableReason,
} from '../../features/payments/lib/refund-form';

const NOW = new Date('2026-10-19T10:00:00.000Z');
const daysAgo = (days: number): string => new Date(NOW.getTime() - days * 86_400_000).toISOString();

const capturedPayment = {
  payment_type: 'booking' as const,
  status: 'captured',
  razorpay_payment_id: 'pay_abc',
  captured_at: daysAgo(10),
};

describe('parseRupeesToPaise', () => {
  it.each([
    ['250', 25_000],
    ['250.5', 25_050],
    ['250.50', 25_050],
    ['0.01', 1],
    ['\u20b91,250', 125_000],
    ['  12  ', 1_200],
    ['19.99', 1_999],
    ['0.29', 29],
  ])('turns %s into %i paise', (text, expected) => {
    expect(parseRupeesToPaise(text)).toBe(expected);
  });

  it.each(['', '   ', '0', '0.00', '-5', '12.345', 'abc', '1e3', '12.', '.5', '1.2.3', '\u20b9'])('rejects "%s"', (text) => {
    expect(parseRupeesToPaise(text)).toBeNull();
  });

  it('rejects an amount larger than the database can hold', () => {
    expect(parseRupeesToPaise('21474836.47')).toBe(2_147_483_647);
    expect(parseRupeesToPaise('21474836.48')).toBeNull();
  });
});

describe('computeRefundable', () => {
  it('is the whole payment when nothing was refunded', () => {
    expect(computeRefundable(10_000, [])).toEqual({ refundedPaise: 0, refundablePaise: 10_000 });
  });

  it('counts pending and processed refunds but not failed ones', () => {
    const result = computeRefundable(10_000, [
      { amount_paise: 2_000, status: 'processed' },
      { amount_paise: 1_500, status: 'pending' },
      { amount_paise: 4_000, status: 'failed' },
    ]);
    expect(result).toEqual({ refundedPaise: 3_500, refundablePaise: 6_500 });
  });

  it('never goes below zero', () => {
    expect(computeRefundable(1_000, [{ amount_paise: 1_500, status: 'processed' }]).refundablePaise).toBe(0);
  });
});

describe('refundUnavailableReason', () => {
  it('allows a captured booking payment', () => {
    expect(refundUnavailableReason(capturedPayment)).toBeNull();
  });

  it('explains that a wallet top-up cannot be refunded here', () => {
    expect(refundUnavailableReason({ ...capturedPayment, payment_type: 'wallet_topup' })).toContain('top-up');
  });

  it('explains that only captured payments can be refunded', () => {
    expect(refundUnavailableReason({ ...capturedPayment, status: 'failed' })).toContain('captured');
  });
});

describe('methodUnavailableReason and defaultRefundMethod', () => {
  it('allows both methods on a recent captured payment, and defaults to the original payment method', () => {
    expect(methodUnavailableReason('razorpay', capturedPayment, NOW)).toBeNull();
    expect(methodUnavailableReason('wallet', capturedPayment, NOW)).toBeNull();
    expect(defaultRefundMethod(capturedPayment, NOW)).toBe('razorpay');
  });

  it('blocks Razorpay when there is no Razorpay payment, and falls back to the wallet', () => {
    const noId = { ...capturedPayment, razorpay_payment_id: null };
    expect(methodUnavailableReason('razorpay', noId, NOW)).toContain('Razorpay payment');
    expect(methodUnavailableReason('wallet', noId, NOW)).toBeNull();
    expect(defaultRefundMethod(noId, NOW)).toBe('wallet');
  });

  it('blocks Razorpay past the window but not on the last day of it', () => {
    const old = { ...capturedPayment, captured_at: daysAgo(RAZORPAY_REFUND_WINDOW_DAYS + 1) };
    const edge = { ...capturedPayment, captured_at: daysAgo(RAZORPAY_REFUND_WINDOW_DAYS) };
    expect(methodUnavailableReason('razorpay', old, NOW)).toContain('wallet');
    expect(methodUnavailableReason('razorpay', edge, NOW)).toBeNull();
    expect(defaultRefundMethod(old, NOW)).toBe('wallet');
  });

  it('does not block on age when the capture time is unknown', () => {
    expect(methodUnavailableReason('razorpay', { ...capturedPayment, captured_at: null }, NOW)).toBeNull();
  });
});

describe('refundFormErrors', () => {
  it('has no errors for a valid amount and reason', () => {
    expect(refundFormErrors({ amountText: '50', reason: 'Locker was faulty', refundablePaise: 10_000 })).toEqual({ amount: null, reason: null });
  });

  it('asks for the amount when it is empty', () => {
    expect(refundFormErrors({ amountText: '  ', reason: 'x', refundablePaise: 10_000 }).amount).toContain('Enter the amount');
  });

  it('explains an amount that cannot be read', () => {
    expect(refundFormErrors({ amountText: 'abc', reason: 'x', refundablePaise: 10_000 }).amount).toContain('valid amount');
    expect(refundFormErrors({ amountText: '10.555', reason: 'x', refundablePaise: 10_000 }).amount).toContain('valid amount');
  });

  it('says how much can still be refunded when the amount is too big', () => {
    expect(refundFormErrors({ amountText: '100.01', reason: 'x', refundablePaise: 10_000 }).amount).toMatch(/100\.00/);
    expect(refundFormErrors({ amountText: '100.00', reason: 'x', refundablePaise: 10_000 }).amount).toBeNull();
  });

  it('says the payment is already fully refunded when nothing is left', () => {
    expect(refundFormErrors({ amountText: '1', reason: 'x', refundablePaise: 0 }).amount).toContain('fully refunded');
  });

  it('asks for a reason, and limits its length to 255 characters', () => {
    expect(refundFormErrors({ amountText: '1', reason: '   ', refundablePaise: 100 }).reason).toContain('Enter a reason');
    expect(refundFormErrors({ amountText: '1', reason: 'a'.repeat(256), refundablePaise: 100 }).reason).toContain('255');
    expect(refundFormErrors({ amountText: '1', reason: 'a'.repeat(255), refundablePaise: 100 }).reason).toBeNull();
  });
});

describe('confirmationText', () => {
  it('says a Razorpay refund returns to the original payment and takes working days', () => {
    const text = confirmationText({ method: 'razorpay', amountPaise: 5_000, paymentMethod: 'upi' });
    expect(text).toMatch(/50\.00/);
    expect(text).toContain('UPI');
    expect(text).toContain('working days');
  });

  it('names the original payment method generically when it is unknown', () => {
    expect(confirmationText({ method: 'razorpay', amountPaise: 5_000, paymentMethod: null })).toContain('original payment method');
  });

  it('says a wallet refund is added right away', () => {
    const text = confirmationText({ method: 'wallet', amountPaise: 5_000, paymentMethod: 'upi' });
    expect(text).toMatch(/50\.00/);
    expect(text).toContain('wallet');
    expect(text).toContain('right away');
  });
});

describe('refundErrorHelp', () => {
  it('adds a next step when the wallet cap would be exceeded', () => {
    const text = refundErrorHelp('This credit would exceed the maximum wallet balance of \u20b92,000');
    expect(text).toContain('maximum wallet balance');
    expect(text).toContain('original payment method');
  });

  it('adds a next step when the wallet is locked', () => {
    expect(refundErrorHelp('Wallet is locked: fraud review')).toContain('Unlock');
  });

  it('leaves every other message alone', () => {
    expect(refundErrorHelp('Only \u20b940.00 can still be refunded on this payment.')).toBe('Only \u20b940.00 can still be refunded on this payment.');
  });
});

describe('parseRupeesToPaise - commas', () => {
  it.each([
    ['1,234,567', 123_456_700],
    ['12,34,567', 123_456_700],
    ['1,250.50', 125_050],
  ])('accepts proper grouping in %s', (text, expected) => {
    expect(parseRupeesToPaise(text)).toBe(expected);
  });

  it.each(['1,25', '1,2,3', '12,3456', ',250', '250,', '1,2345.50'])('rejects the ambiguous grouping "%s"', (text) => {
    expect(parseRupeesToPaise(text)).toBeNull();
  });
});

describe('refundMethodLabel', () => {
  it('names each method in plain words', () => {
    expect(refundMethodLabel('razorpay')).toBe('Original payment method');
    expect(refundMethodLabel('wallet')).toBe('Wallet');
  });

  it('says "Not recorded" for anything else', () => {
    expect(refundMethodLabel('')).toBe('Not recorded');
    expect(refundMethodLabel('cash')).toBe('Not recorded');
  });
});

describe('refundMethodOptions and pickDefaultMethod', () => {
  const both = { canUseOriginal: true, canUseWallet: true };

  it('offers both methods, both available, with the payment method named on the first', () => {
    const options = refundMethodOptions({ payment: capturedPayment, paymentMethod: 'upi', now: NOW, ...both });
    expect(options.map((o) => o.method)).toEqual(['razorpay', 'wallet']);
    expect(options.map((o) => o.unavailableReason)).toEqual([null, null]);
    expect(options[0]?.label).toBe('Original payment method (UPI)');
    expect(options[1]?.label).toBe('Wallet');
    expect(pickDefaultMethod(options)).toBe('razorpay');
  });

  it('leaves the brackets off when the payment method is unknown', () => {
    const options = refundMethodOptions({ payment: capturedPayment, paymentMethod: null, now: NOW, ...both });
    expect(options[0]?.label).toBe('Original payment method');
  });

  it('disables a method the admin\u2019s role does not allow, and picks the other one', () => {
    const noWallet = refundMethodOptions({ payment: capturedPayment, paymentMethod: 'upi', now: NOW, canUseOriginal: true, canUseWallet: false });
    expect(noWallet[1]?.unavailableReason).toContain('role');
    expect(pickDefaultMethod(noWallet)).toBe('razorpay');

    const noOriginal = refundMethodOptions({ payment: capturedPayment, paymentMethod: 'upi', now: NOW, canUseOriginal: false, canUseWallet: true });
    expect(noOriginal[0]?.unavailableReason).toContain('role');
    expect(pickDefaultMethod(noOriginal)).toBe('wallet');
  });

  it('disables the original payment method on an old payment but keeps the wallet', () => {
    const old = { ...capturedPayment, captured_at: daysAgo(RAZORPAY_REFUND_WINDOW_DAYS + 1) };
    const options = refundMethodOptions({ payment: old, paymentMethod: 'card', now: NOW, ...both });
    expect(options[0]?.unavailableReason).toContain('6 months');
    expect(options[1]?.unavailableReason).toBeNull();
    expect(pickDefaultMethod(options)).toBe('wallet');
  });

  it('picks nothing when no method is available', () => {
    const options = refundMethodOptions({ payment: capturedPayment, paymentMethod: 'upi', now: NOW, canUseOriginal: false, canUseWallet: false });
    expect(pickDefaultMethod(options)).toBeNull();
  });
});

describe('paiseToRupeesText', () => {
  it.each([
    [5_000, '50.00'],
    [5, '0.05'],
    [123_456, '1234.56'],
    [100, '1.00'],
    [0, '0.00'],
  ])('writes %i paise as %s', (paise, expected) => {
    expect(paiseToRupeesText(paise)).toBe(expected);
  });

  it('round-trips through parseRupeesToPaise', () => {
    for (const paise of [1, 99, 100, 12_345, 2_147_483_647]) {
      expect(parseRupeesToPaise(paiseToRupeesText(paise))).toBe(paise);
    }
  });
});

describe('refundSuccessMessage', () => {
  it('tells the admin a wallet refund is done', () => {
    const message = refundSuccessMessage({ method: 'wallet', amountPaise: 5_000 });
    expect(message).toMatch(/50\.00/);
    expect(message).toContain('wallet');
  });

  it('tells the admin a Razorpay refund now waits for Razorpay', () => {
    const message = refundSuccessMessage({ method: 'razorpay', amountPaise: 5_000 });
    expect(message).toMatch(/50\.00/);
    expect(message).toContain('Razorpay');
    expect(message).toContain('processes');
  });
});
