import { describe, expect, it } from 'vitest';
import { pickRoleFields } from '@/lib/role-proxy';

describe('pickRoleFields when creating a role', () => {
  it('keeps the name, description and permissions', () => {
    const result = pickRoleFields({ name: 'Ops', description: 'Runs stations', permissions: { stations: ['read'] } }, 'create');
    expect(result).toEqual({ ok: true, body: { name: 'Ops', description: 'Runs stations', permissions: { stations: ['read'] } } });
  });

  it('drops every other field, so the browser cannot smuggle in is_system or an id', () => {
    const result = pickRoleFields(
      { name: 'Ops', permissions: { stations: ['read'] }, is_system: true, id: 'abc', created_at: 'now', all: true },
      'create',
    );
    expect(result).toEqual({ ok: true, body: { name: 'Ops', permissions: { stations: ['read'] } } });
  });

  it('needs a name that is real text', () => {
    for (const name of [undefined, '', '   ', null, 5, ['Ops']]) {
      const result = pickRoleFields({ name, permissions: {} }, 'create');
      expect(result).toEqual({ ok: false, message: 'Give the role a name.' });
    }
  });

  it('needs a permissions object', () => {
    for (const permissions of [undefined, null, 'read', ['read'], 7]) {
      const result = pickRoleFields({ name: 'Ops', permissions }, 'create');
      expect(result).toEqual({ ok: false, message: 'Choose what this role can do.' });
    }
  });

  it('needs the description, when given, to be text', () => {
    const result = pickRoleFields({ name: 'Ops', permissions: {}, description: 12 }, 'create');
    expect(result).toEqual({ ok: false, message: 'The description must be text.' });
  });

  it('refuses a body that is not an object', () => {
    for (const raw of [null, undefined, 'text', 42, ['a']]) {
      expect(pickRoleFields(raw, 'create')).toEqual({ ok: false, message: 'Send the role details as JSON.' });
    }
  });

  it('passes a Super Admin style all:true permissions object through untouched', () => {
    const result = pickRoleFields({ name: 'Owner', permissions: { all: true } }, 'create');
    expect(result).toEqual({ ok: true, body: { name: 'Owner', permissions: { all: true } } });
  });
});

describe('pickRoleFields when editing a role', () => {
  it('accepts a single field and returns only that one', () => {
    expect(pickRoleFields({ name: 'New name', is_system: false }, 'update')).toEqual({ ok: true, body: { name: 'New name' } });
    expect(pickRoleFields({ permissions: { users: ['read'] } }, 'update')).toEqual({ ok: true, body: { permissions: { users: ['read'] } } });
  });

  it('refuses an edit that changes nothing', () => {
    expect(pickRoleFields({}, 'update')).toEqual({ ok: false, message: 'Nothing to change.' });
    expect(pickRoleFields({ is_system: true }, 'update')).toEqual({ ok: false, message: 'Nothing to change.' });
  });

  it('refuses a blank name', () => {
    expect(pickRoleFields({ name: '  ' }, 'update')).toEqual({ ok: false, message: 'Give the role a name.' });
  });
});
