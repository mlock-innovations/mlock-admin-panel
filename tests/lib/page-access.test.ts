import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { OPEN_PATHS, PAGE_RULES, canViewPath, firstAllowedPage, permissionsAllow } from '@/lib/page-access';

describe('permissionsAllow', () => {
  it('lets everything through for all:true', () => {
    expect(permissionsAllow({ all: true }, 'wallet', 'reconciliation')).toBe(true);
  });

  it('allows a listed action', () => {
    expect(permissionsAllow({ bookings: ['read'] }, 'bookings', 'read')).toBe(true);
  });

  it('does not treat read as write', () => {
    expect(permissionsAllow({ bookings: ['read'] }, 'bookings', 'write')).toBe(false);
  });

  it('does not treat * as a wildcard, because the backend does not (the menu must never show what the server refuses)', () => {
    expect(permissionsAllow({ bookings: ['*'] }, 'bookings', 'override')).toBe(false);
    expect(permissionsAllow({ bookings: ['*'] }, 'bookings', 'read')).toBe(false);
    expect(permissionsAllow({ bookings: ['*'] }, 'wallet', 'read')).toBe(false);
  });

  it('denies a resource that is not listed', () => {
    expect(permissionsAllow({ bookings: ['read'] }, 'wallet', 'read')).toBe(false);
  });

  it('denies malformed permission values instead of crashing', () => {
    expect(permissionsAllow({ bookings: 'read' }, 'bookings', 'read')).toBe(false);
    expect(permissionsAllow({ bookings: { read: true } }, 'bookings', 'read')).toBe(false);
  });
});

describe('canViewPath', () => {
  it('needs analytics:read for the dashboard', () => {
    expect(canViewPath({ analytics: ['read'] }, '/dashboard')).toBe(true);
    expect(canViewPath({ bookings: ['read'] }, '/dashboard')).toBe(false);
  });

  it('needs analytics:read for the shift report', () => {
    expect(canViewPath({ analytics: ['read'] }, '/shift')).toBe(true);
    expect(canViewPath({ users: ['read'] }, '/shift')).toBe(false);
  });

  it('follows analytics (not users) for churn signals, like the backend', () => {
    expect(canViewPath({ users: ['read'] }, '/churn')).toBe(false);
    expect(canViewPath({ analytics: ['read'] }, '/churn')).toBe(true);
  });

  it('uses the real backend name audit_log, not audit', () => {
    expect(canViewPath({ audit: ['read'] }, '/audit')).toBe(false);
    expect(canViewPath({ audit_log: ['read'] }, '/audit')).toBe(true);
  });

  it('lets a non-super-admin role be granted pricing, app content, roles and audit', () => {
    expect(canViewPath({ pricing: ['read'] }, '/pricing')).toBe(true);
    expect(canViewPath({ app_content: ['read'] }, '/app-content')).toBe(true);
    expect(canViewPath({ roles: ['read'] }, '/roles')).toBe(true);
  });

  it('applies a page rule to the pages below it', () => {
    expect(canViewPath({ bookings: ['read'] }, '/bookings/abc-123')).toBe(true);
    expect(canViewPath({ wallet: ['read'] }, '/bookings/abc-123')).toBe(false);
  });

  it('does not match look-alike paths, even for all:true', () => {
    expect(canViewPath({ all: true }, '/bookings-evil')).toBe(false);
    expect(canViewPath({ all: true }, '/dashboardx')).toBe(false);
  });

  it('blocks paths that have no rule, even for all:true', () => {
    expect(canViewPath({ all: true }, '/nope')).toBe(false);
    expect(canViewPath({ all: true }, '/')).toBe(false);
  });
});

describe('the Wallet page', () => {
  // The Wallet page lists customers, and the backend guards that list with users:read, so the page needs both.
  it('needs wallet:read and users:read together', () => {
    expect(canViewPath({ wallet: ['read'], users: ['read'] }, '/wallet')).toBe(true);
    expect(canViewPath({ wallet: ['read'] }, '/wallet')).toBe(false);
    expect(canViewPath({ users: ['read'] }, '/wallet')).toBe(false);
  });

  it('lets full access through', () => {
    expect(canViewPath({ all: true }, '/wallet')).toBe(true);
  });

  it('applies to the pages below it too', () => {
    expect(canViewPath({ wallet: ['read'] }, '/wallet/abc-123')).toBe(false);
    expect(canViewPath({ wallet: ['read'], users: ['read'] }, '/wallet/abc-123')).toBe(true);
  });

  it('is never the landing page of an admin who cannot open it', () => {
    expect(firstAllowedPage({ wallet: ['read'] })).toBeNull();
    expect(firstAllowedPage({ wallet: ['read'], users: ['read'] })?.path).toBe('/users');
  });
});

describe('firstAllowedPage', () => {
  it('sends a super admin to the dashboard', () => {
    expect(firstAllowedPage({ all: true })?.path).toBe('/dashboard');
  });

  it('picks the first page a small role can use', () => {
    expect(firstAllowedPage({ bookings: ['read'] })?.path).toBe('/bookings');
  });

  it('never picks the emergency page as a landing page', () => {
    expect(firstAllowedPage({ stations: ['write'] })).toBeNull();
  });

  it('returns null when the role allows no page', () => {
    expect(firstAllowedPage({})).toBeNull();
  });

  it('never picks the simulator as a landing page', () => {
    expect(firstAllowedPage({ hardware: ['read'] })?.path).toBe('/hardware');
  });
});

describe('rules stay in step with the app', () => {
  const folders = readdirSync(join(process.cwd(), 'app', '(admin)'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => '/' + entry.name)
    .sort();
  const rulePaths = PAGE_RULES.map((rule) => rule.path).sort();

  it('has a rule, or is deliberately open to every admin, for every admin page folder (anything else would be blocked for everyone)', () => {
    const known = [...rulePaths, ...OPEN_PATHS];
    expect(folders.filter((path) => !known.includes(path))).toEqual([]);
  });

  it('has no rule for a page that does not exist', () => {
    expect(rulePaths.filter((path) => !folders.includes(path))).toEqual([]);
  });

  it('lists no open page that does not exist', () => {
    expect(OPEN_PATHS.filter((path) => !folders.includes(path))).toEqual([]);
  });

  it('never lists a page as both ruled and open', () => {
    expect(OPEN_PATHS.filter((path) => rulePaths.includes(path))).toEqual([]);
  });

  it('has a rule for every menu item', () => {
    const source = readFileSync(join(process.cwd(), 'components', 'layout', 'nav-config.ts'), 'utf8');
    const menuPaths = Array.from(source.matchAll(/path: '(\/[a-z-]+)'/g)).map((match) => match[1] as string);
    expect(menuPaths.length).toBeGreaterThan(20);
    expect(menuPaths.filter((path) => !rulePaths.includes(path))).toEqual([]);
  });
});
