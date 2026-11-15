import { describe, expect, it } from 'vitest';
import {
  NO_PHONE_LABEL,
  UNNAMED_USER_LABEL,
  hasUserName,
  hasUserPhone,
  relativeAgo,
  rupeesToPaise,
  userDisplayName,
  userInitials,
  userPhoneLabel,
} from '../../features/users/lib/user-display';

describe('userDisplayName / hasUserName', () => {
  it('returns the trimmed name', () => {
    expect(userDisplayName('  Saif  ')).toBe('Saif');
    expect(hasUserName('Saif')).toBe(true);
  });

  it('falls back to "Unnamed user" for null, undefined, empty and blank', () => {
    for (const value of [null, undefined, '', '   ']) {
      expect(userDisplayName(value)).toBe(UNNAMED_USER_LABEL);
      expect(hasUserName(value)).toBe(false);
    }
  });
});

describe('userPhoneLabel / hasUserPhone', () => {
  it('returns the phone number', () => {
    expect(userPhoneLabel('+919999999999')).toBe('+919999999999');
    expect(hasUserPhone('+919999999999')).toBe(true);
  });

  it('falls back to "No phone" for null, undefined and blank', () => {
    for (const value of [null, undefined, '', '  ']) {
      expect(userPhoneLabel(value)).toBe(NO_PHONE_LABEL);
      expect(hasUserPhone(value)).toBe(false);
    }
  });
});

describe('userInitials', () => {
  it('uses the first letter of the first and last word', () => {
    expect(userInitials('Saif Ali')).toBe('SA');
    expect(userInitials('  ravi kumar sharma ')).toBe('RS');
  });

  it('uses one letter for a single word', () => {
    expect(userInitials('Saif')).toBe('S');
  });

  it('returns "?" when there is no name', () => {
    expect(userInitials(null)).toBe('?');
    expect(userInitials('   ')).toBe('?');
  });
});

describe('relativeAgo', () => {
  const now = new Date('2026-10-13T12:00:00.000Z');
  const ago = (ms: number): string => new Date(now.getTime() - ms).toISOString();

  it('says "Just now" under a minute, including slightly future times', () => {
    expect(relativeAgo(ago(20_000), now)).toBe('Just now');
    expect(relativeAgo(ago(-30_000), now)).toBe('Just now');
  });

  it('counts minutes, hours and days', () => {
    expect(relativeAgo(ago(5 * 60_000), now)).toBe('5 min ago');
    expect(relativeAgo(ago(60 * 60_000), now)).toBe('1 hr ago');
    expect(relativeAgo(ago(3 * 3_600_000), now)).toBe('3 hrs ago');
    expect(relativeAgo(ago(86_400_000), now)).toBe('1 day ago');
    expect(relativeAgo(ago(2 * 86_400_000), now)).toBe('2 days ago');
  });

  it('returns null when missing, invalid or older than 30 days', () => {
    expect(relativeAgo(null, now)).toBeNull();
    expect(relativeAgo('', now)).toBeNull();
    expect(relativeAgo('not a date', now)).toBeNull();
    expect(relativeAgo(ago(31 * 86_400_000), now)).toBeNull();
    expect(relativeAgo(ago(30 * 86_400_000), now)).toBe('30 days ago');
  });
});

describe('rupeesToPaise', () => {
  it('converts whole and decimal rupee amounts exactly', () => {
    expect(rupeesToPaise('50')).toBe(5000);
    expect(rupeesToPaise('50.5')).toBe(5050);
    expect(rupeesToPaise('50.25')).toBe(5025);
    expect(rupeesToPaise('0.01')).toBe(1);
    expect(rupeesToPaise(' 100 ')).toBe(10000);
  });

  it('is exact where floating point is not (0.1 + 0.2 style amounts)', () => {
    expect(rupeesToPaise('1.15')).toBe(115);
    expect(rupeesToPaise('19.99')).toBe(1999);
    expect(rupeesToPaise('4.35')).toBe(435);
  });

  it('rejects empty, zero, negative, too many decimals and non-numbers', () => {
    for (const bad of ['', '  ', '0', '0.00', '-5', '5.123', '1,000', 'abc', '5.', '.5', '1e3', '5 0']) {
      expect(rupeesToPaise(bad)).toBeNull();
    }
  });

  it('rejects amounts too large to represent exactly', () => {
    expect(rupeesToPaise('99999999999999999999')).toBeNull();
  });
});
