import { describe, expect, it } from 'vitest';
import { asRolePermissions, buildUpdate, draftEdited, draftFromRole, draftProblem } from '@/features/roles/lib/role-draft';
import { setLevel, type CataloguedResource } from '@/features/roles/lib/role-editor';
import type { Role } from '@/features/roles/types/role.types';

const PAYMENTS: CataloguedResource = {
  resource: 'payments',
  label: 'Payments',
  actions: [{ action: 'read', label: 'View' }, { action: 'write', label: 'Change' }],
};
const ANALYTICS: CataloguedResource = { resource: 'analytics', label: 'Analytics', actions: [{ action: 'read', label: 'View' }] };
const CATALOGUE: CataloguedResource[] = [PAYMENTS, ANALYTICS];

function makeRole(overrides: Partial<Role> = {}): Role {
  return {
    id: 'r1',
    name: 'Finance',
    description: 'Handles money',
    permissions: { payments: ['read'] },
    is_system: false,
    created_at: '2026-10-01T00:00:00Z',
    ...overrides,
  };
}

describe('asRolePermissions', () => {
  it('keeps true/false flags and lists of text, and drops everything else', () => {
    expect(asRolePermissions({ all: false, payments: ['read'], bad: 'x', nums: [1, 2], nothing: null })).toEqual({ all: false, payments: ['read'] });
  });

  it('gives an empty object for undefined, null and plain values', () => {
    expect(asRolePermissions(undefined)).toEqual({});
    expect(asRolePermissions(null)).toEqual({});
    expect(asRolePermissions('all')).toEqual({});
  });

  it('gives an empty object for an array', () => {
    expect(asRolePermissions(['read'])).toEqual({});
  });

  it('returns a new object, not the one it was given', () => {
    const input = { payments: ['read'] };
    expect(asRolePermissions(input)).not.toBe(input);
  });
});

describe('draftFromRole', () => {
  it('turns a missing description into an empty text', () => {
    expect(draftFromRole(makeRole({ description: null }), CATALOGUE).description).toBe('');
  });

  it('leaves out settings the catalogue does not know', () => {
    const role = makeRole({ permissions: { payments: ['read'], made_up_area: ['read'] } });
    expect(draftFromRole(role, CATALOGUE).permissions).toEqual({ payments: ['read'] });
  });
});

describe('draftEdited', () => {
  const role = makeRole();
  const baseline = draftFromRole(role, CATALOGUE);

  it('is false for an untouched draft', () => {
    expect(draftEdited(draftFromRole(role, CATALOGUE), baseline)).toBe(false);
  });

  it('ignores spaces around the name and description', () => {
    expect(draftEdited({ ...baseline, name: '  Finance ', description: ' Handles money  ' }, baseline)).toBe(false);
  });

  it('is true when the name changes', () => {
    expect(draftEdited({ ...baseline, name: 'Money' }, baseline)).toBe(true);
  });

  it('is true when the access changes', () => {
    expect(draftEdited({ ...baseline, permissions: setLevel(baseline.permissions, PAYMENTS, 'change') }, baseline)).toBe(true);
  });
});

describe('buildUpdate', () => {
  const role = makeRole();

  it('sends nothing when nothing changed', () => {
    expect(buildUpdate(draftFromRole(role, CATALOGUE), role, CATALOGUE)).toEqual({});
  });

  it('sends only the trimmed name when only the name changed', () => {
    expect(buildUpdate({ ...draftFromRole(role, CATALOGUE), name: '  Money  ' }, role, CATALOGUE)).toEqual({ name: 'Money' });
  });

  it('sends only the description when only the description changed, including an emptied one', () => {
    const draft = draftFromRole(role, CATALOGUE);
    expect(buildUpdate({ ...draft, description: 'New text' }, role, CATALOGUE)).toEqual({ description: 'New text' });
    expect(buildUpdate({ ...draft, description: '   ' }, role, CATALOGUE)).toEqual({ description: '' });
  });

  it('sends the clean permissions when the access changed', () => {
    const draft = draftFromRole(role, CATALOGUE);
    const changed = { ...draft, permissions: setLevel(draft.permissions, PAYMENTS, 'change') };
    expect(buildUpdate(changed, role, CATALOGUE)).toEqual({ permissions: { payments: ['read', 'write'] } });
  });

  it('removes old unknown settings, even when only they differ', () => {
    const legacy = makeRole({ permissions: { payments: ['read'], made_up_area: ['read'] } });
    expect(buildUpdate(draftFromRole(legacy, CATALOGUE), legacy, CATALOGUE)).toEqual({ permissions: { payments: ['read'] } });
  });

  it('sends several changed fields together and leaves the unchanged ones out', () => {
    const draft = draftFromRole(role, CATALOGUE);
    const changes = buildUpdate({ ...draft, name: 'Money', permissions: setLevel(draft.permissions, PAYMENTS, 'change') }, role, CATALOGUE);
    expect(Object.keys(changes).sort()).toEqual(['name', 'permissions']);
  });
});

describe('draftProblem', () => {
  const draft = draftFromRole(makeRole(), CATALOGUE);

  it('is null for a fine name', () => {
    expect(draftProblem(draft, ['Support'])).toBeNull();
  });

  it('asks for a name when it is empty', () => {
    expect(draftProblem({ ...draft, name: '   ' }, [])).toBe('Give the role a name.');
  });

  it('rejects a name another role already has, ignoring capitals', () => {
    expect(draftProblem({ ...draft, name: 'support' }, ['Support'])).toContain('already exists');
  });
});
