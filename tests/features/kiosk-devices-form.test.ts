import { describe, expect, it } from 'vitest';
import { validateKioskName, validateRevokeReason } from '@/features/kiosk/lib/kiosk-devices-form';

// The rules the Register and Revoke forms check before anything is sent. They match the server's limits.

const NAME_PROBLEM = 'Enter a name of 2 to 100 characters.';
const REASON_PROBLEM = 'Enter a reason of at least 5 characters.';

describe('validateKioskName', () => {
  it('gives back the name without spaces around it', () => {
    expect(validateKioskName('  Gate screen  ')).toEqual({ ok: true, value: 'Gate screen' });
  });

  it('accepts 2 characters', () => {
    expect(validateKioskName('ab')).toEqual({ ok: true, value: 'ab' });
  });

  it('refuses 1 character', () => {
    expect(validateKioskName('a')).toEqual({ ok: false, problem: NAME_PROBLEM });
  });

  it('refuses a name that is only spaces', () => {
    expect(validateKioskName('     ')).toEqual({ ok: false, problem: NAME_PROBLEM });
  });

  it('counts the length after the spaces are removed', () => {
    expect(validateKioskName(' a ')).toEqual({ ok: false, problem: NAME_PROBLEM });
  });

  it('accepts exactly 100 characters', () => {
    const name = 'a'.repeat(100);
    expect(validateKioskName(name)).toEqual({ ok: true, value: name });
  });

  it('refuses 101 characters', () => {
    expect(validateKioskName('a'.repeat(101))).toEqual({ ok: false, problem: NAME_PROBLEM });
  });
});

describe('validateRevokeReason', () => {
  it('gives back the reason without spaces around it', () => {
    expect(validateRevokeReason('  Station dismantled  ')).toEqual({ ok: true, value: 'Station dismantled' });
  });

  it('accepts exactly 5 characters', () => {
    expect(validateRevokeReason('abcde')).toEqual({ ok: true, value: 'abcde' });
  });

  it('refuses 4 characters', () => {
    expect(validateRevokeReason('abcd')).toEqual({ ok: false, problem: REASON_PROBLEM });
  });

  it('counts the length after the spaces are removed', () => {
    expect(validateRevokeReason('  abcd  ')).toEqual({ ok: false, problem: REASON_PROBLEM });
  });

  it('refuses an empty reason', () => {
    expect(validateRevokeReason('')).toEqual({ ok: false, problem: REASON_PROBLEM });
  });
});
