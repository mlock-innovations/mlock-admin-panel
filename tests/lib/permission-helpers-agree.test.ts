import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next/headers', () => ({
  cookies: async () => ({ get: () => undefined }),
}));

import { hasPermission } from '@/lib/auth';
import { canAccess, permissionsAllow } from '@/lib/page-access';

interface Case {
  name: string;
  permissions: Record<string, string[]>;
  resource: string;
  action: string;
}

const CASES: Case[] = [
  { name: 'the exact action is granted', permissions: { payments: ['write'] }, resource: 'payments', action: 'write' },
  { name: 'a different action is not granted', permissions: { payments: ['read'] }, resource: 'payments', action: 'write' },
  { name: 'a different resource is not granted', permissions: { payments: ['write'] }, resource: 'wallet', action: 'write' },
  { name: 'a star on the resource grants nothing', permissions: { payments: ['*'] }, resource: 'payments', action: 'write' },
  { name: 'a star on another resource grants nothing', permissions: { payments: ['*'] }, resource: 'wallet', action: 'read' },
  { name: 'an empty role is granted nothing', permissions: {}, resource: 'payments', action: 'read' },
];

const SUPER_ADMIN = { all: true } as unknown as Record<string, string[]>;

function sourceOf(path: string): string {
  return readFileSync(join(process.cwd(), path), 'utf8');
}

describe('every permission check in the panel gives the same answer', () => {
  it.each(CASES)('$name', ({ permissions, resource, action }) => {
    const expected = permissionsAllow(permissions, resource, action);
    expect(canAccess(permissions, resource, action)).toBe(expected);
    expect(hasPermission(permissions, resource, action)).toBe(expected);
  });

  it('a Super Admin may do anything, in all three', () => {
    expect(permissionsAllow(SUPER_ADMIN, 'wallet', 'reconciliation')).toBe(true);
    expect(canAccess(SUPER_ADMIN, 'wallet', 'reconciliation')).toBe(true);
    expect(hasPermission(SUPER_ADMIN, 'wallet', 'reconciliation')).toBe(true);
  });

  it('a star is never a wildcard, in any of the three (the backend does not honour it)', () => {
    const starred = { bookings: ['*'] };
    expect(permissionsAllow(starred, 'bookings', 'override')).toBe(false);
    expect(canAccess(starred, 'bookings', 'override')).toBe(false);
    expect(hasPermission(starred, 'bookings', 'override')).toBe(false);
  });

  it('canAccess defaults to the read action', () => {
    expect(canAccess({ payments: ['read'] }, 'payments')).toBe(true);
    expect(canAccess({ payments: ['write'] }, 'payments')).toBe(false);
  });
});

describe('there is only one copy of the permission rule', () => {
  it('the screens get canAccess from the shared file, and admin-context.tsx has no wildcard of its own', () => {
    const text = sourceOf('lib/admin-context.tsx');
    expect(text).toContain("export { canAccess } from './page-access';");
    expect(text).not.toContain("'*'");
  });

  it('auth.ts has no wildcard of its own and asks the shared rule', () => {
    const text = sourceOf('lib/auth.ts');
    expect(text).not.toContain("'*'");
    expect(text).toContain('permissionsAllow(');
  });
});
