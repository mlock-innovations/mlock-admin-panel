import { describe, expect, it } from 'vitest';
import { adminsPerRole, filterRoles, overviewStats, roleTags, sortRoles } from '@/features/roles/lib/roles-overview';
import type { Invite } from '@/features/roles/types/invite.types';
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

function invite(over: Partial<Invite> = {}): Invite {
  return {
    id: 'i1',
    email: 'new@example.com',
    role_id: 'r1',
    role_name: 'Ops',
    invited_by_name: null,
    expires_at: '2026-12-01T00:00:00Z',
    used_at: null,
    revoked_at: null,
    created_at: '2026-01-01T00:00:00Z',
    status: 'pending',
    ...over,
  };
}

describe('adminsPerRole', () => {
  it('counts the admins on each role, whatever their status', () => {
    const admins = [admin({ id: 'a1', role_id: 'r1' }), admin({ id: 'a2', role_id: 'r1', status: 'suspended' }), admin({ id: 'a3', role_id: 'r2' })];
    expect(adminsPerRole(admins)).toEqual({ r1: 2, r2: 1 });
  });
});

describe('overviewStats', () => {
  it('counts roles, admins, active admins, active Super Admins and pending invitations', () => {
    const roles = [role({ id: 'rs', name: 'Super Admin', permissions: { all: true }, is_system: true }), role({ id: 'r1' })];
    const admins = [
      admin({ id: 'a1', role_id: 'rs' }),
      admin({ id: 'a2', role_id: 'rs' }),
      admin({ id: 'a3', role_id: 'rs', status: 'suspended' }),
      admin({ id: 'a4', role_id: 'r1' }),
    ];
    const invites = [invite({ id: 'i1' }), invite({ id: 'i2' }), invite({ id: 'i3', status: 'accepted' }), invite({ id: 'i4', status: 'revoked' }), invite({ id: 'i5', status: 'expired' })];
    expect(overviewStats(roles, admins, invites)).toEqual({ roleCount: 2, adminCount: 4, activeAdminCount: 3, superAdminCount: 2, pendingInvites: 2 });
  });

  it('is all zeros when there is nothing', () => {
    expect(overviewStats([], [], [])).toEqual({ roleCount: 0, adminCount: 0, activeAdminCount: 0, superAdminCount: 0, pendingInvites: 0 });
  });
});

describe('filterRoles', () => {
  const roles = [role({ id: 'r1', name: 'Station Ops', description: 'Runs the stations' }), role({ id: 'r2', name: 'Finance', description: null })];

  it('returns every role for an empty or blank search, in the same order', () => {
    expect(filterRoles(roles, '').map((r) => r.id)).toEqual(['r1', 'r2']);
    expect(filterRoles(roles, '   ').map((r) => r.id)).toEqual(['r1', 'r2']);
  });

  it('matches the name, ignoring capitals and surrounding spaces', () => {
    expect(filterRoles(roles, '  FIN ').map((r) => r.id)).toEqual(['r2']);
  });

  it('matches the description too', () => {
    expect(filterRoles(roles, 'runs the').map((r) => r.id)).toEqual(['r1']);
  });

  it('returns nothing when nothing matches', () => {
    expect(filterRoles(roles, 'zzz')).toEqual([]);
  });
});

describe('roleTags', () => {
  it('tags a system role', () => {
    expect(roleTags(role({ is_system: true }))).toEqual([{ label: 'System', tone: 'info' }]);
  });

  it('tags a role with full access', () => {
    expect(roleTags(role({ permissions: { all: true } }))).toEqual([{ label: 'Full access', tone: 'warning' }]);
  });

  it('gives both, System first, and none for an ordinary role', () => {
    expect(roleTags(role({ is_system: true, permissions: { all: true } })).map((t) => t.label)).toEqual(['System', 'Full access']);
    expect(roleTags(role())).toEqual([]);
  });
});

describe('sortRoles', () => {
  it('puts system roles first, then sorts by name ignoring capitals', () => {
    const roles = [role({ id: 'b', name: 'beta' }), role({ id: 's', name: 'Zed System', is_system: true }), role({ id: 'a', name: 'Alpha' }), role({ id: 'c', name: 'Charlie' })];
    expect(sortRoles(roles).map((r) => r.id)).toEqual(['s', 'a', 'b', 'c']);
  });

  it('does not change the list it was given', () => {
    const roles = [role({ id: 'b', name: 'beta' }), role({ id: 'a', name: 'Alpha' })];
    sortRoles(roles);
    expect(roles.map((r) => r.id)).toEqual(['b', 'a']);
  });
});
