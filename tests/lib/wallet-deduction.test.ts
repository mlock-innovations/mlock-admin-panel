import { describe, expect, it } from 'vitest';
import { checkDeduction, deductionSuccessMessage } from '../../features/wallet/lib/wallet-deduction';

const BALANCE = 169000; // ₹1,690.00

function check(amountText: string, reasonText: string, overrides: { balancePaise?: number; isLocked?: boolean } = {}) {
  return checkDeduction({
    amountText,
    reasonText,
    balancePaise: overrides.balancePaise ?? BALANCE,
    isLocked: overrides.isLocked ?? false,
  });
}

describe('checkDeduction: a complete, valid form', () => {
  it('returns the amount in paise, the reason and the balance after', () => {
    expect(check('50', 'Penalty for damaged locker')).toEqual({
      ok: true,
      amountPaise: 5000,
      reason: 'Penalty for damaged locker',
      balanceAfterPaise: 164000,
    });
  });

  it('converts decimals exactly', () => {
    expect(check('49.50', 'Correction')).toMatchObject({ ok: true, amountPaise: 4950 });
    expect(check('0.29', 'Correction')).toMatchObject({ ok: true, amountPaise: 29 });
  });

  it('trims the reason', () => {
    expect(check('50', '   Fix   ')).toMatchObject({ ok: true, reason: 'Fix' });
  });

  it('allows deducting exactly the whole balance, leaving zero', () => {
    expect(check('1690', 'Closing the account')).toMatchObject({ ok: true, balanceAfterPaise: 0 });
  });
});

describe('checkDeduction: incomplete forms', () => {
  it('stays quiet when nothing has been typed yet', () => {
    expect(check('', '')).toEqual({ ok: false, amountError: null, reasonError: null, locked: false });
  });

  it('treats a whitespace-only reason as not typed yet', () => {
    expect(check('50', '   ')).toEqual({ ok: false, amountError: null, reasonError: null, locked: false });
  });

  it('is not ready with a good amount and no reason', () => {
    expect(check('50', '')).toMatchObject({ ok: false, amountError: null });
  });
});

describe('checkDeduction: amount errors', () => {
  it.each(['abc', '1.234', '-5', '0', '0.00', '1,000'])('rejects "%s"', (text) => {
    expect(check(text, 'Correction')).toMatchObject({
      ok: false,
      amountError: 'Enter a positive amount with at most 2 decimals.',
    });
  });

  it('refuses more than the wallet holds, and says how much it holds', () => {
    expect(check('2000', 'Correction')).toMatchObject({
      ok: false,
      amountError: 'The wallet holds only ₹1,690.00. You cannot deduct more than that.',
    });
  });

  it('refuses any deduction from an empty wallet', () => {
    expect(check('1', 'Correction', { balancePaise: 0 })).toMatchObject({
      ok: false,
      amountError: 'The wallet holds only ₹0.00. You cannot deduct more than that.',
    });
  });
});

describe('checkDeduction: reason errors', () => {
  it('asks for at least 3 characters', () => {
    expect(check('50', 'ab')).toMatchObject({
      ok: false,
      reasonError: 'Add a reason of at least 3 characters.',
    });
  });

  it('accepts exactly 3 and exactly 500 characters', () => {
    expect(check('50', 'abc')).toMatchObject({ ok: true });
    expect(check('50', 'a'.repeat(500))).toMatchObject({ ok: true });
  });

  it('refuses more than 500 characters', () => {
    expect(check('50', 'a'.repeat(501))).toMatchObject({
      ok: false,
      reasonError: 'Keep the reason to 500 characters or fewer.',
    });
  });
});

describe('checkDeduction: locked wallet', () => {
  it('is never ready, even with valid input', () => {
    expect(check('50', 'Correction', { isLocked: true })).toMatchObject({ ok: false, locked: true });
  });
});

describe('deductionSuccessMessage', () => {
  it('states what was taken and the new balance', () => {
    expect(deductionSuccessMessage(5000, 164000)).toBe('Deducted ₹50.00. New balance: ₹1,640.00.');
  });
});
