import { describe, expect, it } from 'vitest';
import {
  MIN_PIN_RESET_REASON_LENGTH,
  checkCreditInput,
  creditSuccessMessage,
  emailState,
  isPinResetReasonValid,
  languageLabel,
  storagePinState,
} from '@/features/users/lib/user-detail';

describe('storagePinState', () => {
  it('flags a temporary PIN first, even if a PIN is also set', () => {
    expect(storagePinState({ has_pin: true, storage_pin_is_temporary: true })).toEqual({
      label: 'Temporary, customer must change it',
      tone: 'warning',
    });
  });

  it('reports a set PIN', () => {
    expect(storagePinState({ has_pin: true })).toEqual({ label: 'Set', tone: 'success' });
  });

  it('reports no PIN when nothing is known', () => {
    expect(storagePinState({})).toEqual({ label: 'Not set', tone: 'neutral' });
  });
});

describe('emailState', () => {
  it('handles a missing email', () => {
    expect(emailState(null, null)).toEqual({ text: 'No email', verified: null });
    expect(emailState('   ', '2026-10-01T00:00:00Z')).toEqual({ text: 'No email', verified: null });
  });

  it('marks an email verified only when a verification time exists', () => {
    expect(emailState('a@b.com', '2026-10-01T00:00:00Z')).toEqual({ text: 'a@b.com', verified: true });
    expect(emailState('a@b.com', null)).toEqual({ text: 'a@b.com', verified: false });
  });
});

describe('languageLabel', () => {
  it('turns a language code into a name', () => {
    expect(languageLabel('en')).toBe('English');
  });

  it('shows a dash when empty and the raw value when the code is not valid', () => {
    expect(languageLabel('')).toBe('\u2014');
    expect(languageLabel(null)).toBe('\u2014');
    expect(languageLabel('not a code!!')).toBe('not a code!!');
  });
});

describe('checkCreditInput', () => {
  it('converts rupees to exact paise and trims the reason', () => {
    expect(checkCreditInput('50.25', '  Locker fault  ')).toEqual({ ok: true, amountPaise: 5025, reason: 'Locker fault' });
    expect(checkCreditInput('0.29', 'x')).toEqual({ ok: true, amountPaise: 29, reason: 'x' });
  });

  it.each(['', '0', '-5', 'abc', '1.234', '1e3'])('rejects the amount %j', (amount) => {
    const result = checkCreditInput(amount, 'reason');
    expect(result.ok).toBe(false);
  });

  it('requires a reason', () => {
    expect(checkCreditInput('10', '   ')).toEqual({ ok: false, error: 'Reason is required.' });
  });
});

describe('isPinResetReasonValid', () => {
  it('needs the minimum length after trimming', () => {
    expect(MIN_PIN_RESET_REASON_LENGTH).toBe(5);
    expect(isPinResetReasonValid('abcd')).toBe(false);
    expect(isPinResetReasonValid('  abcd  ')).toBe(false);
    expect(isPinResetReasonValid('abcde')).toBe(true);
  });
});

describe('creditSuccessMessage', () => {
  it('shows the amount credited and the new balance', () => {
    const message = creditSuccessMessage(5000, 12050);
    expect(message).toContain('50.00');
    expect(message).toContain('120.50');
    expect(message).toContain('credited');
  });

  it('leaves the balance out when it is not known', () => {
    const message = creditSuccessMessage(5000, null);
    expect(message).toContain('50.00');
    expect(message).toContain('credited');
    expect(message).not.toContain('New balance');
  });
});
