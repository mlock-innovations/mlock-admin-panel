import { describe, expect, it } from 'vitest';
import { activityLabel, describeBrowser, validatePasswordChange } from '@/features/account/lib/account-logic';

const valid = { currentPassword: 'old-password-123', newPassword: 'new-password-456', confirm: 'new-password-456', code: '123456' };

describe('validatePasswordChange', () => {
  it('accepts a complete, valid form', () => {
    expect(validatePasswordChange(valid)).toBeNull();
  });

  it('accepts a code with spaces around it', () => {
    expect(validatePasswordChange({ ...valid, code: ' 123456 ' })).toBeNull();
  });

  it('asks for the current password', () => {
    expect(validatePasswordChange({ ...valid, currentPassword: '' })).toMatch(/current password/i);
  });

  it('refuses a new password shorter than 12 characters', () => {
    expect(validatePasswordChange({ ...valid, newPassword: 'short', confirm: 'short' })).toMatch(/at least 12/);
  });

  it('refuses a new password longer than 72 bytes', () => {
    const long = 'a'.repeat(73);
    expect(validatePasswordChange({ ...valid, newPassword: long, confirm: long })).toMatch(/too long/);
  });

  it('refuses a new password equal to the current one', () => {
    expect(validatePasswordChange({ ...valid, currentPassword: 'same-password-123', newPassword: 'same-password-123', confirm: 'same-password-123' })).toMatch(/different/);
  });

  it('refuses when the two new passwords do not match', () => {
    expect(validatePasswordChange({ ...valid, confirm: 'new-password-45x' })).toMatch(/do not match/);
  });

  it.each(['', '12345', '1234567', 'abcdef', '12 345'])('refuses the code "%s"', (code) => {
    expect(validatePasswordChange({ ...valid, code })).toMatch(/6-digit/);
  });
});

describe('activityLabel', () => {
  it.each([
    ['ADMIN_LOGIN_SUCCEEDED', 'Signed in'],
    ['ADMIN_PASSWORD_CHANGED', 'Changed your password'],
    ['ADMIN_BACKUP_CODE_USED', 'Used a backup code'],
    ['SUSPEND_ADMIN', 'Suspended an admin'],
  ])('%s reads as "%s"', (action, label) => {
    expect(activityLabel(action)).toBe(label);
  });

  it('tidies an action it does not know instead of showing it raw', () => {
    expect(activityLabel('SOME_NEW_ACTION')).toBe('Some new action');
  });

  it('copes with an empty action', () => {
    expect(activityLabel('')).toBe('Unknown action');
  });
});

describe('describeBrowser', () => {
  it.each([
    ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36', 'Chrome on macOS'],
    ['Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36 Edg/126.0.0.0', 'Edge on Windows'],
    ['Mozilla/5.0 (X11; Linux x86_64; rv:127.0) Gecko/20100101 Firefox/127.0', 'Firefox on Linux'],
    ['Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1', 'Safari on iOS'],
  ])('reads %s as "%s"', (ua, expected) => {
    expect(describeBrowser(ua)).toBe(expected);
  });

  it('says unknown when there is no browser information', () => {
    expect(describeBrowser(null)).toBe('Unknown browser');
    expect(describeBrowser('node')).toBe('Unknown browser');
  });
});
