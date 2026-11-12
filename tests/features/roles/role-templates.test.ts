import { describe, expect, it } from 'vitest';
import { permissionsWithin } from '@/features/roles/lib/ceiling';
import type { RoleDraft } from '@/features/roles/lib/role-draft';
import { availableLevels, extrasOf, unlockedPages, type CataloguedResource, type RolePermissions } from '@/features/roles/lib/role-editor';
import { applyTemplate, buildNewRole, newRoleProblem, ROLE_TEMPLATES, suggestName } from '@/features/roles/lib/role-templates';

const VIEW = { action: 'read', label: 'View' };
const CHANGE = { action: 'write', label: 'Change' };

// A copy of the backend's list (src/modules/admin/permission-catalogue.ts). If the backend list changes, change this copy too.
const CATALOGUE: CataloguedResource[] = [
  { resource: 'stations', label: 'Stations', actions: [VIEW, CHANGE] },
  { resource: 'lockers', label: 'Lockers', actions: [VIEW, CHANGE] },
  { resource: 'bookings', label: 'Bookings', actions: [VIEW, { action: 'override', label: 'Override bookings' }] },
  { resource: 'users', label: 'Users', actions: [VIEW, CHANGE] },
  { resource: 'payments', label: 'Payments', actions: [VIEW, { action: 'refund', label: 'Issue refunds' }, { action: 'handle_alerts', label: 'Handle alerts' }] },
  { resource: 'wallet', label: 'Wallet', actions: [VIEW, { action: 'reconciliation', label: 'Run reconciliation' }] },
  { resource: 'pricing', label: 'Pricing', actions: [VIEW, CHANGE] },
  { resource: 'coupons', label: 'Coupons', actions: [VIEW, CHANGE, { action: 'deactivate', label: 'Deactivate coupons' }] },
  { resource: 'notifications', label: 'Notifications', actions: [VIEW, CHANGE, { action: 'broadcast', label: 'Send broadcasts' }] },
  { resource: 'hardware', label: 'Hardware', actions: [VIEW, CHANGE, { action: 'acknowledge_alerts', label: 'Acknowledge alerts' }] },
  { resource: 'support_tickets', label: 'Support tickets', actions: [VIEW, CHANGE] },
  { resource: 'analytics', label: 'Analytics', actions: [VIEW] },
  { resource: 'revenue_reports', label: 'Revenue reports', actions: [VIEW] },
  { resource: 'audit_log', label: 'Audit log', actions: [VIEW] },
  { resource: 'app_content', label: 'App content', actions: [VIEW, CHANGE] },
  { resource: 'roles', label: 'Roles and admins', actions: [VIEW, CHANGE] },
  { resource: 'invites', label: 'Invitations', actions: [VIEW, CHANGE] },
];

const SUPER: RolePermissions = { all: true };

function template(id: string) {
  const found = ROLE_TEMPLATES.find((candidate) => candidate.id === id);
  if (found === undefined) throw new Error(`No template with id ${id}`);
  return found;
}

function draft(name: string, permissions: RolePermissions, description = ''): RoleDraft {
  return { name, description, permissions };
}

describe('ROLE_TEMPLATES', () => {
  it('gives every template its own id and its own name', () => {
    expect(new Set(ROLE_TEMPLATES.map((t) => t.id)).size).toBe(ROLE_TEMPLATES.length);
    expect(new Set(ROLE_TEMPLATES.map((t) => t.name.toLowerCase())).size).toBe(ROLE_TEMPLATES.length);
    expect(ROLE_TEMPLATES.map((t) => t.id)).toEqual(['operations', 'support', 'finance']);
  });

  for (const t of ROLE_TEMPLATES) {
    it(`${t.id} only uses areas, levels and extra switches that exist`, () => {
      for (const item of t.access) {
        const entry = CATALOGUE.find((candidate) => candidate.resource === item.resource);
        expect(entry, `${t.id}: unknown area ${item.resource}`).toBeDefined();
        if (entry === undefined) continue;
        expect(availableLevels(entry), `${t.id}: ${item.resource} has no ${item.level} level`).toContain(item.level);
        for (const extra of item.extras ?? []) {
          expect(extrasOf(entry).map((a) => a.action), `${t.id}: ${item.resource} has no extra ${extra}`).toContain(extra);
        }
      }
    });
  }

  it('never gives access to roles or invitations', () => {
    for (const t of ROLE_TEMPLATES) {
      expect(t.access.map((item) => item.resource)).not.toContain('roles');
      expect(t.access.map((item) => item.resource)).not.toContain('invites');
    }
  });
});

describe('applyTemplate', () => {
  it('builds the Operations role', () => {
    expect(applyTemplate(template('operations'), CATALOGUE, SUPER)).toEqual({
      stations: ['read', 'write'],
      lockers: ['read', 'write'],
      hardware: ['read', 'write', 'acknowledge_alerts'],
      bookings: ['read'],
      analytics: ['read'],
      support_tickets: ['read'],
    });
  });

  it('builds the Customer support role, with no refund or override powers', () => {
    expect(applyTemplate(template('support'), CATALOGUE, SUPER)).toEqual({
      users: ['read'],
      bookings: ['read'],
      support_tickets: ['read', 'write'],
      wallet: ['read'],
      payments: ['read'],
      notifications: ['read'],
    });
  });

  it('builds the Finance role', () => {
    expect(applyTemplate(template('finance'), CATALOGUE, SUPER)).toEqual({
      users: ['read'],
      payments: ['read', 'refund', 'handle_alerts'],
      wallet: ['read', 'reconciliation'],
      revenue_reports: ['read'],
      pricing: ['read'],
      coupons: ['read'],
      analytics: ['read'],
      audit_log: ['read'],
    });
  });

  it('hands out refund and handle_alerts only when the admin holds them too', () => {
    const actor: RolePermissions = { payments: ['read', 'refund'] };
    expect(applyTemplate(template('finance'), CATALOGUE, actor)).toEqual({ payments: ['read', 'refund'] });
  });

  it('lets the Finance role open the Wallet page', () => {
    const permissions = applyTemplate(template('finance'), CATALOGUE, SUPER);
    expect(unlockedPages(permissions).map((rule) => rule.path)).toContain('/wallet');
  });

  it('never gives a template wallet access without the users access the Wallet page needs', () => {
    for (const t of ROLE_TEMPLATES) {
      const permissions = applyTemplate(t, CATALOGUE, SUPER);
      if (permissions.wallet !== undefined) expect(permissions.users, t.id + ' has wallet but not users').toBeDefined();
    }
  });

  it('gives only what the signed-in admin holds themselves', () => {
    const actor: RolePermissions = { stations: ['read', 'write'], bookings: ['read'], hardware: ['read'] };
    expect(applyTemplate(template('operations'), CATALOGUE, actor)).toEqual({
      stations: ['read', 'write'],
      bookings: ['read'],
      hardware: ['read'],
    });
  });

  it('always stays within what the signed-in admin holds, so the server never refuses it', () => {
    const actors: RolePermissions[] = [
      SUPER,
      {},
      { payments: ['read'] },
      { stations: ['read', 'write'], users: ['read'] },
      { bookings: ['read', 'override'], wallet: ['read', 'reconciliation'], payments: ['read', 'refund'] },
    ];
    for (const t of ROLE_TEMPLATES) {
      for (const actor of actors) {
        expect(permissionsWithin(applyTemplate(t, CATALOGUE, actor), actor)).toBe(true);
      }
    }
  });

  it('skips areas that are missing from the list', () => {
    const withoutWallet = CATALOGUE.filter((entry) => entry.resource !== 'wallet');
    expect(applyTemplate(template('finance'), withoutWallet, SUPER)).toEqual({
      users: ['read'],
      payments: ['read', 'refund', 'handle_alerts'],
      revenue_reports: ['read'],
      pricing: ['read'],
      coupons: ['read'],
      analytics: ['read'],
      audit_log: ['read'],
    });
  });
});

describe('suggestName', () => {
  it('keeps the name when no role has it', () => {
    expect(suggestName('Finance', ['Operations'])).toBe('Finance');
  });

  it('adds (2) when the name is taken, ignoring capitals and spaces', () => {
    expect(suggestName('Finance', [' finance '])).toBe('Finance (2)');
  });

  it('skips numbers that are taken too', () => {
    expect(suggestName('Finance', ['Finance', 'Finance (2)'])).toBe('Finance (3)');
  });
});

describe('buildNewRole', () => {
  it('trims the name and leaves out a blank description', () => {
    expect(buildNewRole(draft('  Ops ', { stations: ['read'] }, '   '), CATALOGUE)).toStrictEqual({
      name: 'Ops',
      permissions: { stations: ['read'] },
    });
  });

  it('includes the description, trimmed', () => {
    expect(buildNewRole(draft('Ops', { stations: ['read'] }, ' Runs stations '), CATALOGUE)).toStrictEqual({
      name: 'Ops',
      description: 'Runs stations',
      permissions: { stations: ['read'] },
    });
  });

  it('adds View wherever anything else is granted and drops unknown areas', () => {
    expect(buildNewRole(draft('Ops', { coupons: ['deactivate'], ghost: ['read'] }), CATALOGUE).permissions).toEqual({
      coupons: ['read', 'deactivate'],
    });
  });
});

describe('newRoleProblem', () => {
  it('asks for a name first', () => {
    expect(newRoleProblem(draft('  ', { stations: ['read'] }), [], CATALOGUE)).toBe('Give the role a name.');
  });

  it('refuses a name another role already has', () => {
    expect(newRoleProblem(draft('Finance', { stations: ['read'] }), ['finance'], CATALOGUE)).toBe('A role named "Finance" already exists.');
  });

  it('refuses a role with no access at all', () => {
    expect(newRoleProblem(draft('Empty', {}), [], CATALOGUE)).toBe('Give the role access to at least one area.');
  });

  it('counts full access as access', () => {
    expect(newRoleProblem(draft('Everything', { all: true }), [], CATALOGUE)).toBeNull();
  });

  it('accepts a named role with some access', () => {
    expect(newRoleProblem(draft('Ops', { stations: ['read'] }), ['Finance'], CATALOGUE)).toBeNull();
  });
});
