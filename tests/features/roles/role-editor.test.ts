import { describe, expect, it } from 'vitest';
import {
  actorMayGrantExtra,
  availableLevels,
  cleanPermissions,
  extrasOf,
  hasExtra,
  isFullAccess,
  levelOf,
  levelsActorMayGrant,
  permissionsEqual,
  setExtra,
  setFullAccess,
  setLevel,
  summarize,
  unknownSettings,
  unlockedPages,
  validateRoleName,
} from '@/features/roles/lib/role-editor';
import type { CataloguedResource, RolePermissions } from '@/features/roles/lib/role-editor';

const VIEW = { action: 'read', label: 'View' };
const CHANGE = { action: 'write', label: 'Change' };

const STATIONS: CataloguedResource = { resource: 'stations', label: 'Stations', actions: [VIEW, CHANGE] };
const ANALYTICS: CataloguedResource = { resource: 'analytics', label: 'Analytics', actions: [VIEW] };
const NOTIFICATIONS: CataloguedResource = {
  resource: 'notifications',
  label: 'Notifications',
  actions: [VIEW, CHANGE, { action: 'broadcast', label: 'Send broadcasts' }],
};
const WALLET: CataloguedResource = {
  resource: 'wallet',
  label: 'Wallet',
  actions: [VIEW, { action: 'reconciliation', label: 'Run reconciliation' }],
};
const INVITES: CataloguedResource = { resource: 'invites', label: 'Invitations', actions: [VIEW, CHANGE] };
const CATALOGUE: readonly CataloguedResource[] = [STATIONS, ANALYTICS, NOTIFICATIONS, WALLET, INVITES];

describe('levelOf and availableLevels', () => {
  it('reads the level a role has on a resource', () => {
    expect(levelOf({}, STATIONS)).toBe('none');
    expect(levelOf({ stations: ['read'] }, STATIONS)).toBe('view');
    expect(levelOf({ stations: ['read', 'write'] }, STATIONS)).toBe('change');
  });

  it('counts an old role that has write but not read as change', () => {
    expect(levelOf({ invites: ['write'] }, INVITES)).toBe('change');
  });

  it('does not count an extra on its own as any level', () => {
    expect(levelOf({ wallet: ['reconciliation'] }, WALLET)).toBe('none');
  });

  it('offers change only where the catalogue has a write action', () => {
    expect(availableLevels(STATIONS)).toEqual(['none', 'view', 'change']);
    expect(availableLevels(ANALYTICS)).toEqual(['none', 'view']);
  });
});

describe('setLevel', () => {
  it('no access removes the whole resource, extras included', () => {
    expect(setLevel({ notifications: ['read', 'write', 'broadcast'], stations: ['read'] }, NOTIFICATIONS, 'none')).toEqual({ stations: ['read'] });
  });

  it('view removes the write but keeps the extras', () => {
    expect(setLevel({ notifications: ['read', 'write', 'broadcast'] }, NOTIFICATIONS, 'view')).toEqual({ notifications: ['read', 'broadcast'] });
  });

  it('change gives read and write together, in catalogue order, keeping extras', () => {
    expect(setLevel({}, STATIONS, 'change')).toEqual({ stations: ['read', 'write'] });
    expect(setLevel({ notifications: ['read', 'broadcast'] }, NOTIFICATIONS, 'change')).toEqual({ notifications: ['read', 'write', 'broadcast'] });
  });

  it('ignores a level the resource does not offer', () => {
    expect(setLevel({ analytics: ['read'] }, ANALYTICS, 'change')).toEqual({ analytics: ['read'] });
  });

  it('never changes its input and leaves other resources alone', () => {
    const before: RolePermissions = { stations: ['read'], analytics: ['read'] };
    const snapshot = JSON.stringify(before);
    const after = setLevel(before, STATIONS, 'change');
    expect(JSON.stringify(before)).toBe(snapshot);
    expect(after).toEqual({ stations: ['read', 'write'], analytics: ['read'] });
  });
});

describe('extras', () => {
  it('lists only the actions beyond view and change', () => {
    expect(extrasOf(NOTIFICATIONS)).toEqual([{ action: 'broadcast', label: 'Send broadcasts' }]);
    expect(extrasOf(STATIONS)).toEqual([]);
  });

  it('turning an extra on also gives view', () => {
    expect(setExtra({}, NOTIFICATIONS, 'broadcast', true)).toEqual({ notifications: ['read', 'broadcast'] });
  });

  it('turning an extra off removes only that extra', () => {
    expect(setExtra({ notifications: ['read', 'write', 'broadcast'] }, NOTIFICATIONS, 'broadcast', false)).toEqual({ notifications: ['read', 'write'] });
  });

  it('refuses to toggle view, change or an action the resource does not have', () => {
    expect(setExtra({ stations: ['read'] }, STATIONS, 'write', true)).toEqual({ stations: ['read'] });
    expect(setExtra({}, NOTIFICATIONS, 'made_up', true)).toEqual({});
  });

  it('tells whether an extra is on', () => {
    expect(hasExtra({ wallet: ['read', 'reconciliation'] }, WALLET, 'reconciliation')).toBe(true);
    expect(hasExtra({ wallet: ['read'] }, WALLET, 'reconciliation')).toBe(false);
  });
});

describe('full access', () => {
  it('is on only for all: true exactly', () => {
    expect(isFullAccess({ all: true })).toBe(true);
    expect(isFullAccess({ all: false })).toBe(false);
    expect(isFullAccess({ all: ['read'] })).toBe(false);
    expect(isFullAccess({})).toBe(false);
  });

  it('switching it on leaves only all: true, and off leaves an empty role', () => {
    expect(setFullAccess({ stations: ['read'] }, true)).toEqual({ all: true });
    expect(setFullAccess({ all: true }, false)).toEqual({});
  });
});

describe('what the signed-in admin may hand out', () => {
  it('a Super Admin may hand out every level', () => {
    expect(levelsActorMayGrant({ all: true }, STATIONS)).toEqual(['none', 'view', 'change']);
  });

  it('an admin with view only may hand out view but not change', () => {
    expect(levelsActorMayGrant({ stations: ['read'] }, STATIONS)).toEqual(['none', 'view']);
  });

  it('an admin without the resource may hand out nothing on it', () => {
    expect(levelsActorMayGrant({ analytics: ['read'] }, STATIONS)).toEqual(['none']);
  });

  it('an old admin role with write but no read cannot hand out even view', () => {
    expect(levelsActorMayGrant({ stations: ['write'] }, STATIONS)).toEqual(['none']);
  });

  it('an extra needs the extra itself and view', () => {
    expect(actorMayGrantExtra({ notifications: ['broadcast'] }, NOTIFICATIONS, 'broadcast')).toBe(false);
    expect(actorMayGrantExtra({ notifications: ['read', 'broadcast'] }, NOTIFICATIONS, 'broadcast')).toBe(true);
    expect(actorMayGrantExtra({ all: true }, NOTIFICATIONS, 'broadcast')).toBe(true);
    expect(actorMayGrantExtra({ analytics: ['read'] }, NOTIFICATIONS, 'broadcast')).toBe(false);
  });
});

describe('cleanPermissions', () => {
  it('keeps only catalogue resources and known actions, in catalogue order', () => {
    expect(cleanPermissions({ stations: ['write', 'read', 'bogus'], unknown_thing: ['read'], own_station: ['read'] }, CATALOGUE)).toEqual({ stations: ['read', 'write'] });
  });

  it('adds view where write was saved without it', () => {
    expect(cleanPermissions({ invites: ['write'] }, CATALOGUE)).toEqual({ invites: ['read', 'write'] });
  });

  it('adds view where an extra was saved without it', () => {
    expect(cleanPermissions({ wallet: ['reconciliation'] }, CATALOGUE)).toEqual({ wallet: ['read', 'reconciliation'] });
  });

  it('drops resources left with nothing recognisable', () => {
    expect(cleanPermissions({ stations: [] }, CATALOGUE)).toEqual({});
    expect(cleanPermissions({ stations: ['bogus'] }, CATALOGUE)).toEqual({});
  });

  it('turns all: true into exactly all: true', () => {
    expect(cleanPermissions({ all: true, stations: ['read'] }, CATALOGUE)).toEqual({ all: true });
  });

  it('ignores values that are not lists', () => {
    expect(cleanPermissions({ stations: true }, CATALOGUE)).toEqual({});
  });
});

describe('unknownSettings', () => {
  it('names unknown resources and unknown actions, in the order they appear', () => {
    expect(unknownSettings({ stations: ['read', 'bogus'], own_station: ['read'], analytics: ['read'] }, CATALOGUE)).toEqual(['stations: bogus', 'own_station']);
  });

  it('treats a star as an unknown action', () => {
    expect(unknownSettings({ stations: ['*'] }, CATALOGUE)).toEqual(['stations: *']);
  });

  it('is empty for a clean role and for full access', () => {
    expect(unknownSettings({ stations: ['read', 'write'] }, CATALOGUE)).toEqual([]);
    expect(unknownSettings({ all: true }, CATALOGUE)).toEqual([]);
  });
});

describe('permissionsEqual', () => {
  it('ignores the order of keys and actions', () => {
    expect(permissionsEqual({ stations: ['read', 'write'], analytics: ['read'] }, { analytics: ['read'], stations: ['write', 'read'] })).toBe(true);
  });

  it('sees a real difference', () => {
    expect(permissionsEqual({ stations: ['read'] }, { stations: ['read', 'write'] })).toBe(false);
    expect(permissionsEqual({ all: true }, {})).toBe(false);
  });

  it('treats an empty list the same as nothing', () => {
    expect(permissionsEqual({ stations: [] }, {})).toBe(true);
  });
});

describe('summarize', () => {
  it('says so when a role can do nothing', () => {
    expect(summarize({}, CATALOGUE)).toBe('No access yet.');
  });

  it('says full access for all: true', () => {
    expect(summarize({ all: true }, CATALOGUE)).toBe('Full access to everything.');
  });

  it('lists what can be viewed', () => {
    expect(summarize({ analytics: ['read'] }, CATALOGUE)).toBe('Can view analytics.');
  });

  it('lists view first and change second, in plain words', () => {
    expect(summarize({ stations: ['read', 'write'], analytics: ['read'] }, CATALOGUE)).toBe('Can view analytics and change stations.');
  });

  it('joins three or more with commas and "and"', () => {
    expect(summarize({ analytics: ['read'], wallet: ['read'], invites: ['read'] }, CATALOGUE)).toBe('Can view analytics, wallet and invitations.');
  });

  it('adds the extras at the end', () => {
    expect(summarize({ notifications: ['read', 'broadcast'], wallet: ['read', 'reconciliation'] }, CATALOGUE)).toBe(
      'Can view notifications and wallet. Also: send broadcasts and run reconciliation.',
    );
  });

  it('ignores settings the editor does not know', () => {
    expect(summarize({ own_station: ['read'] }, CATALOGUE)).toBe('No access yet.');
  });
});

describe('unlockedPages', () => {
  const paths = (permissions: RolePermissions): string[] => unlockedPages(permissions).map((rule) => rule.path);

  it('unlocks nothing for an empty role', () => {
    expect(paths({})).toEqual([]);
  });

  it('unlocks every page for full access', () => {
    expect(paths({ all: true }).length).toBeGreaterThan(15);
  });

  it('unlocks the pages that need analytics view', () => {
    expect(paths({ analytics: ['read'] })).toEqual(['/dashboard', '/analytics', '/shift', '/churn']);
  });

  it('opens the roles page with roles view', () => {
    expect(paths({ roles: ['read'] })).toEqual(['/roles']);
  });

  it('opens the notifications page only with the broadcast extra', () => {
    expect(paths({ notifications: ['read', 'write'] })).toEqual([]);
    expect(paths({ notifications: ['read', 'broadcast'] })).toEqual(['/notifications']);
  });
});

describe('validateRoleName', () => {
  it('asks for a name when it is empty or only spaces', () => {
    expect(validateRoleName('', [])).toBe('Give the role a name.');
    expect(validateRoleName('   ', [])).toBe('Give the role a name.');
  });

  it('allows 100 characters and refuses 101, after trimming', () => {
    expect(validateRoleName('a'.repeat(100), [])).toBeNull();
    expect(validateRoleName(`  ${'a'.repeat(100)}  `, [])).toBeNull();
    expect(validateRoleName('a'.repeat(101), [])).toBe('Use 100 characters or fewer.');
  });

  it('refuses a name another role already has, ignoring capitals and surrounding spaces', () => {
    expect(validateRoleName(' ops team ', ['Ops Team'])).toBe('A role named "ops team" already exists.');
  });

  it('accepts a fresh name', () => {
    expect(validateRoleName('Night Shift', ['Ops Team'])).toBeNull();
  });
});
