import { describe, expect, it } from 'vitest';
import { adminActionVerdicts, adminFilterCounts, filterAdmins, isLocked, sortAdmins } from '@/features/roles/lib/admin-people';
import type { AdminUser, Role } from '@/features/roles/types/role.types';

function role(id: string, name: string, permissions: Role['permissions'], isSystem = false): Role {
  return { id, name, description: null, permissions, is_system: isSystem, created_at: '2026-10-01T00:00:00Z' };
}

const SUPER = role('super', 'Super Admin', { all: true }, true);
const LIMITED = role('limited', 'Limited viewer', { bookings: ['read'] });
const FINANCE = role('finance', 'Finance', { payments: ['read', 'write'] });
const ROLES: Role[] = [SUPER, LIMITED, FINANCE];

function admin(id: string, name: string, roleId: string, overrides: Partial<AdminUser> = {}): AdminUser {
  return {
    id,
    name,
    email: `${id}@example.com`,
    role_id: roleId,
    role_name: ROLES.find((r) => r.id === roleId)?.name ?? roleId,
    status: 'active',
    last_login_at: null,
    failed_login_count: 0,
    locked_until: null,
    mfa_enabled: true,
    ...overrides,
  };
}

const ADMINS: AdminUser[] = [
  admin('a1', 'Zara Khan', 'super'),
  admin('a2', 'amit Rao', 'limited', { mfa_enabled: false }),
  admin('a3', 'Meera Shah', 'finance', { status: 'suspended' }),
  admin('a4', 'Bilal Ali', 'finance'),
];

describe('adminFilterCounts', () => {
  it('counts each kind of admin', () => {
    expect(adminFilterCounts(ADMINS, ROLES)).toEqual({ all: 4, active: 3, suspended: 1, no_mfa: 1, full: 1 });
  });
});

describe('filterAdmins', () => {
  const names = (list: AdminUser[]) => list.map((a) => a.id);

  it('"all" returns everyone', () => {
    expect(names(filterAdmins(ADMINS, ROLES, 'all', ''))).toEqual(['a1', 'a2', 'a3', 'a4']);
  });

  it('"active" returns only active admins', () => {
    expect(names(filterAdmins(ADMINS, ROLES, 'active', ''))).toEqual(['a1', 'a2', 'a4']);
  });

  it('"suspended" returns only suspended admins', () => {
    expect(names(filterAdmins(ADMINS, ROLES, 'suspended', ''))).toEqual(['a3']);
  });

  it('"no_mfa" returns admins without an authenticator', () => {
    expect(names(filterAdmins(ADMINS, ROLES, 'no_mfa', ''))).toEqual(['a2']);
  });

  it('"full" returns admins whose role has full access', () => {
    expect(names(filterAdmins(ADMINS, ROLES, 'full', ''))).toEqual(['a1']);
  });

  it('searches the name, ignoring capitals and spaces around the search', () => {
    expect(names(filterAdmins(ADMINS, ROLES, 'all', '  AMIT '))).toEqual(['a2']);
  });

  it('searches the email', () => {
    expect(names(filterAdmins(ADMINS, ROLES, 'all', 'a3@example'))).toEqual(['a3']);
  });

  it('searches the role name', () => {
    expect(names(filterAdmins(ADMINS, ROLES, 'all', 'finance'))).toEqual(['a3', 'a4']);
  });

  it('applies the chip and the search together', () => {
    expect(names(filterAdmins(ADMINS, ROLES, 'active', 'finance'))).toEqual(['a4']);
  });
});

describe('sortAdmins', () => {
  it('puts active admins first, then sorts by name ignoring capitals', () => {
    expect(sortAdmins(ADMINS).map((a) => a.name)).toEqual(['amit Rao', 'Bilal Ali', 'Zara Khan', 'Meera Shah']);
  });

  it('does not change the list it is given', () => {
    const before = ADMINS.map((a) => a.id).join(',');
    sortAdmins(ADMINS);
    expect(ADMINS.map((a) => a.id).join(',')).toBe(before);
  });
});

describe('isLocked', () => {
  const now = new Date('2026-10-21T10:00:00Z');

  it('is true while the lock is still in the future', () => {
    expect(isLocked(admin('x', 'X', 'super', { locked_until: '2026-10-21T10:30:00Z' }), now)).toBe(true);
  });

  it('is false once the lock time has passed', () => {
    expect(isLocked(admin('x', 'X', 'super', { locked_until: '2026-10-21T09:30:00Z' }), now)).toBe(false);
  });

  it('is false when there is no lock', () => {
    expect(isLocked(admin('x', 'X', 'super'), now)).toBe(false);
  });
});

describe('adminActionVerdicts', () => {
  const FULL_ACTOR = { all: true };
  const LIMITED_ACTOR = { bookings: ['read'] };

  it('blocks every action on your own account', () => {
    const verdicts = adminActionVerdicts(FULL_ACTOR, 'a4', admin('a4', 'Me', 'finance'), ROLES);
    for (const verdict of Object.values(verdicts)) {
      expect(verdict).toEqual({ allowed: false, reason: 'You cannot do this to your own account.' });
    }
  });

  it('blocks every action on an admin whose role is above yours', () => {
    const verdicts = adminActionVerdicts(LIMITED_ACTOR, 'me', admin('a1', 'Zara', 'super'), ROLES);
    for (const verdict of Object.values(verdicts)) {
      expect(verdict).toEqual({ allowed: false, reason: 'This admin has more access than you.' });
    }
  });

  it('blocks every action when the admin\'s role cannot be found', () => {
    const verdicts = adminActionVerdicts(FULL_ACTOR, 'me', admin('a9', 'Ghost', 'ghost'), ROLES);
    expect(verdicts.suspend).toEqual({ allowed: false, reason: "This admin's role could not be checked." });
  });

  it('lets you suspend an active admin but not reactivate them', () => {
    const verdicts = adminActionVerdicts(FULL_ACTOR, 'me', admin('a4', 'Bilal', 'finance'), ROLES);
    expect(verdicts.suspend).toEqual({ allowed: true });
    expect(verdicts.reactivate).toEqual({ allowed: false, reason: 'This admin is not suspended.' });
  });

  it('lets you reactivate a suspended admin but not suspend them again', () => {
    const verdicts = adminActionVerdicts(FULL_ACTOR, 'me', admin('a3', 'Meera', 'finance', { status: 'suspended' }), ROLES);
    expect(verdicts.reactivate).toEqual({ allowed: true });
    expect(verdicts.suspend).toEqual({ allowed: false, reason: 'This admin is already suspended.' });
  });

  it('only offers resetting the authenticator when one is set up', () => {
    const withMfa = adminActionVerdicts(FULL_ACTOR, 'me', admin('a4', 'Bilal', 'finance'), ROLES);
    const without = adminActionVerdicts(FULL_ACTOR, 'me', admin('a2', 'Amit', 'finance', { mfa_enabled: false }), ROLES);
    expect(withMfa.resetMfa).toEqual({ allowed: true });
    expect(without.resetMfa).toEqual({ allowed: false, reason: 'This admin has not set up an authenticator.' });
  });

  it('still lets you change the role of a suspended admin', () => {
    const verdicts = adminActionVerdicts(FULL_ACTOR, 'me', admin('a3', 'Meera', 'finance', { status: 'suspended' }), ROLES);
    expect(verdicts.changeRole).toEqual({ allowed: true });
  });
});
