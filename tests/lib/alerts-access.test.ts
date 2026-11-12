import { describe, expect, it } from 'vitest';
import { NAV_ITEMS, groupOfPath } from '../../components/layout/nav-config';
import { canViewPath, firstAllowedPage } from '../../lib/page-access';

describe('the Alerts page', () => {
  it('opens for an admin who can read payments, the same permission the backend asks for', () => {
    expect(canViewPath({ payments: ['read'] }, '/alerts')).toBe(true);
    expect(canViewPath({ payments: ['read'] }, '/alerts/anything')).toBe(true);
  });

  it('is blocked for an admin without it', () => {
    expect(canViewPath({}, '/alerts')).toBe(false);
    expect(canViewPath({ wallet: ['read'] }, '/alerts')).toBe(false);
  });

  it('opens for a role that is allowed everything', () => {
    expect(canViewPath({ all: true }, '/alerts')).toBe(true);
  });

  it('is never the page someone lands on after signing in', () => {
    expect(firstAllowedPage({ payments: ['read'] })?.path).not.toBe('/alerts');
  });

  it('sits at the top level of the sidebar, right after Emergency', () => {
    const paths = NAV_ITEMS.map((item) => item.path);
    expect(paths.indexOf('/alerts')).toBe(paths.indexOf('/emergency') + 1);
    expect(groupOfPath('/alerts')).toBeNull();
  });
});
