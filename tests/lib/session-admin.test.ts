import { describe, expect, it } from 'vitest';
import { toSessionAdmin } from '@/lib/session-admin';

const good = {
  id: 'a1',
  name: 'Asha',
  email: 'asha@mlock.in',
  roleId: 'r1',
  roleName: 'Support Lead',
  permissions: { support_tickets: ['read', 'write'] },
};

describe('toSessionAdmin', () => {
  it('maps the backend answer to the shape the panel uses', () => {
    expect(toSessionAdmin(good)).toEqual({
      adminId: 'a1',
      name: 'Asha',
      email: 'asha@mlock.in',
      role: 'Support Lead',
      permissions: { support_tickets: ['read', 'write'] },
    });
  });

  it('keeps all:true permissions as they are', () => {
    expect(toSessionAdmin({ ...good, permissions: { all: true } })?.permissions).toEqual({ all: true });
  });

  it('drops every field it does not need', () => {
    const result = toSessionAdmin({ ...good, password_hash: 'secret', mfa_secret: 'secret' });
    expect(Object.keys(result ?? {}).sort()).toEqual(['adminId', 'email', 'name', 'permissions', 'role']);
  });

  it.each(['id', 'name', 'email', 'roleName'])('returns null when %s is missing', (field) => {
    const copy: Record<string, unknown> = { ...good };
    delete copy[field];
    expect(toSessionAdmin(copy)).toBeNull();
  });

  it('returns null when permissions is not an object', () => {
    expect(toSessionAdmin({ ...good, permissions: ['read'] })).toBeNull();
    expect(toSessionAdmin({ ...good, permissions: null })).toBeNull();
    expect(toSessionAdmin({ ...good, permissions: 'all' })).toBeNull();
  });

  it('returns null for anything that is not an object', () => {
    expect(toSessionAdmin(null)).toBeNull();
    expect(toSessionAdmin('admin')).toBeNull();
    expect(toSessionAdmin([good])).toBeNull();
  });
});
