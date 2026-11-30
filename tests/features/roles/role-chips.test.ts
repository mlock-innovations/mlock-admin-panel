import { describe, expect, it } from 'vitest';
import { accessChips, filterRolesByKind, roleFilterCounts } from '@/features/roles/lib/role-chips';
import type { CataloguedResource } from '@/features/roles/lib/role-editor';
import type { Role } from '@/features/roles/types/role.types';

const CATALOGUE: CataloguedResource[] = [
  { resource: 'payments', label: 'Payments', actions: [{ action: 'read', label: 'View' }, { action: 'write', label: 'Change' }] },
  { resource: 'bookings', label: 'Bookings', actions: [{ action: 'read', label: 'View' }, { action: 'write', label: 'Change' }] },
  { resource: 'stations', label: 'Stations', actions: [{ action: 'read', label: 'View' }, { action: 'write', label: 'Change' }] },
  { resource: 'analytics', label: 'Analytics', actions: [{ action: 'read', label: 'View' }] },
];

function role(id: string, permissions: Role['permissions'], isSystem = false): Role {
  return { id, name: id, description: null, permissions, is_system: isSystem, created_at: '2026-10-01T00:00:00Z' };
}

describe('accessChips', () => {
  it('shows one "everything" marker and no chips for full access', () => {
    expect(accessChips({ all: true }, CATALOGUE)).toEqual({ everything: true, chips: [], more: 0 });
  });

  it('shows nothing for a role with no access', () => {
    expect(accessChips({}, CATALOGUE)).toEqual({ everything: false, chips: [], more: 0 });
  });

  it('puts areas the role can change before view-only areas', () => {
    const result = accessChips({ payments: ['read'], bookings: ['read', 'write'] }, CATALOGUE);
    expect(result.chips.map((c) => `${c.label}:${c.level}`)).toEqual(['Bookings:change', 'Payments:view']);
  });

  it('keeps the catalogue order inside each group', () => {
    const result = accessChips({ stations: ['read', 'write'], payments: ['read', 'write'] }, CATALOGUE);
    expect(result.chips.map((c) => c.resource)).toEqual(['payments', 'stations']);
  });

  it('shows at most three chips by default and counts the rest', () => {
    const result = accessChips(
      { payments: ['read', 'write'], bookings: ['read', 'write'], stations: ['read', 'write'], analytics: ['read'] },
      CATALOGUE,
    );
    expect(result.chips).toHaveLength(3);
    expect(result.more).toBe(1);
  });

  it('marks an area with only view as view', () => {
    expect(accessChips({ analytics: ['read'] }, CATALOGUE).chips).toEqual([{ resource: 'analytics', label: 'Analytics', level: 'view' }]);
  });

  it('can be told to show none, and then counts everything as more', () => {
    const result = accessChips({ payments: ['read'], bookings: ['read'] }, CATALOGUE, 0);
    expect(result.chips).toEqual([]);
    expect(result.more).toBe(2);
  });

  it('ignores an area the catalogue does not know', () => {
    expect(accessChips({ made_up_area: ['read'] }, CATALOGUE).chips).toEqual([]);
  });
});

describe('role filters', () => {
  const roles = [
    role('super', { all: true }, true),
    role('finance', { payments: ['read', 'write'] }),
    role('everything', { all: true }),
    role('viewer', { analytics: ['read'] }),
  ];

  it('counts each kind of role', () => {
    expect(roleFilterCounts(roles)).toEqual({ all: 4, system: 1, full: 2, limited: 2 });
  });

  it('"all" returns every role as a new list', () => {
    const result = filterRolesByKind(roles, 'all');
    expect(result).toHaveLength(4);
    expect(result).not.toBe(roles);
  });

  it('"system" returns only system roles', () => {
    expect(filterRolesByKind(roles, 'system').map((r) => r.id)).toEqual(['super']);
  });

  it('"full" returns every role with full access, system or not', () => {
    expect(filterRolesByKind(roles, 'full').map((r) => r.id)).toEqual(['super', 'everything']);
  });

  it('"limited" returns only roles without full access', () => {
    expect(filterRolesByKind(roles, 'limited').map((r) => r.id)).toEqual(['finance', 'viewer']);
  });

  it('does not change the list it is given', () => {
    const copy = JSON.stringify(roles);
    filterRolesByKind(roles, 'limited');
    expect(JSON.stringify(roles)).toBe(copy);
  });
});
