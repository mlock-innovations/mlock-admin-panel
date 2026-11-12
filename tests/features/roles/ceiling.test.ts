import { describe, expect, it } from 'vitest';
import { adminManagement, assignableRoles, permissionsWithin, roleEditability } from '@/features/roles/lib/ceiling';
import type { AdminUser, Role } from '@/features/roles/types/role.types';

function role(over: Partial<Role> = {}): Role {
  return { id: 'r1', name: 'Ops', description: null, permissions: { stations: ['read'] }, is_system: false, created_at: '2026-01-01T00:00:00Z', ...over };
}

function admin(over: Partial<AdminUser> = {}): AdminUser {
  return {
    id: 'a1',
    name: 'Asha',
    email: 'asha@example.com',
    role_id: 'r1',
    role_name: 'Ops',
    status: 'active',
    last_login_at: null,
    failed_login_count: 0,
    locked_until: null,
    mfa_enabled: true,
    ...over,
  };
}

// The same cases as the backend's own privilege-ceiling tests, so the panel and the server agree.
describe('permissionsWithin (mirrors the backend rule)', () => {
  it('an all:true actor can grant anything, including all', () => {
    expect(permissionsWithin({ all: true, stations: ['read'] }, { all: true })).toBe(true);
  });

  it('a non-all actor can never grant all', () => {
    expect(permissionsWithin({ all: true }, { stations: ['read'] })).toBe(false);
  });

  it("allows a subset of the actor's own permissions", () => {
    expect(permissionsWithin({ stations: ['read'] }, { stations: ['read', 'write'], users: ['read'] })).toBe(true);
  });

  it('rejects an action the actor does not hold on a resource they do hold', () => {
    expect(permissionsWithin({ stations: ['write'] }, { stations: ['read'] })).toBe(false);
  });

  it('rejects a resource the actor does not hold at all', () => {
    expect(permissionsWithin({ users: ['read'] }, { stations: ['read'] })).toBe(false);
  });

  it('an empty request, or empty action lists, is always within', () => {
    expect(permissionsWithin({}, {})).toBe(true);
    expect(permissionsWithin({ stations: [] }, {})).toBe(true);
  });

  it('all:false in the request is not a grant', () => {
    expect(permissionsWithin({ all: false, stations: ['read'] }, { stations: ['read'] })).toBe(true);
  });

  it('an actor with all:false gets no special treatment', () => {
    expect(permissionsWithin({ stations: ['read'] }, { all: false })).toBe(false);
  });

  it('malformed input fails closed (a non-list value, or non-string actions)', () => {
    expect(permissionsWithin({ stations: true }, { stations: ['read'] })).toBe(false);
    expect(permissionsWithin({ stations: 'read' }, { stations: ['read'] })).toBe(false);
    expect(permissionsWithin({ stations: [5] }, { stations: [5] })).toBe(false);
  });
});

describe('assignableRoles', () => {
  it('lists only the roles within the actor\'s own access', () => {
    const roles = [
      role({ id: 'low', permissions: { stations: ['read'] } }),
      role({ id: 'high', permissions: { stations: ['read', 'write'] } }),
      role({ id: 'super', permissions: { all: true } }),
    ];
    expect(assignableRoles({ stations: ['read'] }, roles).map((r) => r.id)).toEqual(['low']);
    expect(assignableRoles({ all: true }, roles).map((r) => r.id)).toEqual(['low', 'high', 'super']);
  });
});

describe('roleEditability', () => {
  it('refuses a system role, with the reason', () => {
    expect(roleEditability({ all: true }, role({ is_system: true }))).toEqual({ allowed: false, reason: 'System roles cannot be changed.' });
  });

  it('refuses a role with more access than the actor, with the reason', () => {
    expect(roleEditability({ stations: ['read'] }, role({ permissions: { stations: ['read', 'write'] } }))).toEqual({
      allowed: false,
      reason: 'This role has more access than you, so you cannot change it.',
    });
  });

  it('allows an ordinary role within the actor\'s access', () => {
    expect(roleEditability({ stations: ['read', 'write'] }, role({ permissions: { stations: ['read'] } }))).toEqual({ allowed: true });
  });
});

describe('adminManagement', () => {
  const roles = [role({ id: 'low', permissions: { stations: ['read'] } }), role({ id: 'high', permissions: { stations: ['read', 'write'] } })];
  const actor = { stations: ['read'] };

  it('refuses the actor\'s own account', () => {
    expect(adminManagement(actor, 'me', admin({ id: 'me', role_id: 'low' }), roles)).toEqual({ allowed: false, reason: 'You cannot do this to your own account.' });
  });

  it('refuses an admin whose role has more access than the actor', () => {
    expect(adminManagement(actor, 'me', admin({ id: 'other', role_id: 'high' }), roles)).toEqual({ allowed: false, reason: 'This admin has more access than you.' });
  });

  it('refuses when the admin\'s role cannot be found, instead of guessing', () => {
    expect(adminManagement(actor, 'me', admin({ id: 'other', role_id: 'gone' }), roles)).toEqual({ allowed: false, reason: 'This admin\'s role could not be checked.' });
  });

  it('allows an admin whose role is within the actor\'s access', () => {
    expect(adminManagement(actor, 'me', admin({ id: 'other', role_id: 'low' }), roles)).toEqual({ allowed: true });
  });
});
