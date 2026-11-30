import { describe, expect, it } from 'vitest';
import { canViewPath, firstAllowedPage, OPEN_PATHS } from '@/lib/page-access';

describe('pages every signed-in admin may open', () => {
  it('/account is open to a role with no permissions at all', () => {
    expect(canViewPath({}, '/account')).toBe(true);
  });

  it('/account is open to a role with only some permissions', () => {
    expect(canViewPath({ bookings: ['read'] }, '/account')).toBe(true);
  });

  it('pages inside /account are open too', () => {
    expect(canViewPath({}, '/account/security')).toBe(true);
  });

  it.each(['/account-evil', '/accounts', '/accountant', '/x/account'])('the look-alike path %s is NOT open', (path) => {
    expect(canViewPath({}, path)).toBe(false);
    expect(canViewPath({ all: true }, path)).toBe(false);
  });

  it('every other page still follows its permission rule for a role with no permissions', () => {
    for (const path of ['/bookings', '/roles', '/audit', '/dashboard', '/users']) {
      expect(canViewPath({}, path)).toBe(false);
    }
  });

  it('an unknown page stays blocked even for a Super Admin', () => {
    expect(canViewPath({ all: true }, '/not-a-page')).toBe(false);
  });

  it('the open page is never picked as the page someone lands on after signing in', () => {
    expect(firstAllowedPage({})).toBeNull();
  });

  it('only /account is open', () => {
    expect([...OPEN_PATHS]).toEqual(['/account']);
  });
});
