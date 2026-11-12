import { describe, expect, it } from 'vitest';
import { accessRows, adminStatus, adminsOnRole, initialsOf } from '@/features/roles/lib/role-detail';
import type { CataloguedResource } from '@/features/roles/lib/role-editor';
import type { AdminUser } from '@/features/roles/types/role.types';

const CATALOGUE: CataloguedResource[] = [
  { resource: 'payments', label: 'Payments', actions: [{ action: 'read', label: 'View' }, { action: 'write', label: 'Change' }] },
  { resource: 'analytics', label: 'Analytics', actions: [{ action: 'read', label: 'View' }] },
  {
    resource: 'notifications',
    label: 'Notifications',
    actions: [{ action: 'read', label: 'View' }, { action: 'write', label: 'Change' }, { action: 'broadcast', label: 'Send broadcasts' }],
  },
];

function admin(id: string, name: string, roleId: string, status: string): AdminUser {
  return { id, name, email: `${id}@example.com`, role_id: roleId, role_name: roleId, status, last_login_at: null, failed_login_count: 0, locked_until: null, mfa_enabled: true };
}

describe('accessRows', () => {
  it('lists every area in the catalogue order, even ones the role cannot reach', () => {
    const rows = accessRows({ payments: ['read'] }, CATALOGUE);
    expect(rows.map((r) => r.resource)).toEqual(['payments', 'analytics', 'notifications']);
    expect(rows.map((r) => r.level)).toEqual(['view', 'none', 'none']);
  });

  it('reports View and Change levels', () => {
    const rows = accessRows({ payments: ['read', 'write'], analytics: ['read'] }, CATALOGUE);
    expect(rows[0]?.level).toBe('change');
    expect(rows[1]?.level).toBe('view');
  });

  it('marks which extra actions are switched on', () => {
    const rows = accessRows({ notifications: ['read', 'broadcast'] }, CATALOGUE);
    const notifications = rows[2];
    expect(notifications?.level).toBe('view');
    expect(notifications?.extras).toEqual([{ action: 'broadcast', label: 'Send broadcasts', on: true }]);
  });

  it('shows extras as off when the role does not have them', () => {
    const rows = accessRows({ notifications: ['read', 'write'] }, CATALOGUE);
    expect(rows[2]?.extras).toEqual([{ action: 'broadcast', label: 'Send broadcasts', on: false }]);
  });

  it('gives full access the highest level everywhere and every extra on', () => {
    const rows = accessRows({ all: true }, CATALOGUE);
    expect(rows.map((r) => r.level)).toEqual(['change', 'view', 'change']);
    expect(rows[2]?.extras.every((e) => e.on)).toBe(true);
  });
});

describe('adminsOnRole', () => {
  const admins = [admin('a1', 'Zed', 'x', 'suspended'), admin('a2', 'Mia', 'x', 'active'), admin('a3', 'Alex', 'x', 'active'), admin('a4', 'Other', 'y', 'active')];

  it('returns only the admins on that role', () => {
    expect(adminsOnRole(admins, 'y').map((a) => a.name)).toEqual(['Other']);
  });

  it('puts active admins first, then sorts by name', () => {
    expect(adminsOnRole(admins, 'x').map((a) => a.name)).toEqual(['Alex', 'Mia', 'Zed']);
  });

  it('does not change the list it is given', () => {
    const before = admins.map((a) => a.id).join(',');
    adminsOnRole(admins, 'x');
    expect(admins.map((a) => a.id).join(',')).toBe(before);
  });
});

describe('initialsOf', () => {
  it('uses the first letters of the first two words, in capitals', () => {
    expect(initialsOf('saif ali')).toBe('SA');
  });

  it('works with one word', () => {
    expect(initialsOf('Saif')).toBe('S');
  });

  it('ignores extra spaces and words after the second', () => {
    expect(initialsOf('  Mary   Jane   Watson ')).toBe('MJ');
  });

  it('shows a question mark when there is no name', () => {
    expect(initialsOf('   ')).toBe('?');
  });
});

describe('adminStatus', () => {
  it('shows an active admin as a green Active', () => {
    expect(adminStatus('active')).toEqual({ label: 'Active', tone: 'success' });
  });

  it('shows a suspended admin as a red Suspended', () => {
    expect(adminStatus('suspended')).toEqual({ label: 'Suspended', tone: 'danger' });
  });

  it('shows any other status neutrally, with a capital first letter', () => {
    expect(adminStatus('pending')).toEqual({ label: 'Pending', tone: 'neutral' });
  });
});
