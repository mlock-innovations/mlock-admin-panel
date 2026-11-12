import type { RoleInput } from '../types/role.types';
import type { RoleDraft } from './role-draft';
import {
  actorMayGrantExtra,
  cleanPermissions,
  levelsActorMayGrant,
  setExtra,
  setLevel,
  validateRoleName,
  type AccessLevel,
  type CataloguedResource,
  type RolePermissions,
} from './role-editor';

export interface TemplateAccess {
  resource: string;
  level: 'view' | 'change';
  /** Extra switches, by their action name in the catalogue (for example 'acknowledge_alerts'). */
  extras?: readonly string[];
}

export interface RoleTemplate {
  id: string;
  name: string;
  description: string;
  access: readonly TemplateAccess[];
}

// Starting points for the New role screen. They only pre-fill the editor, so the person can change anything before creating.
// None of them gives access to Roles and admins or Invitations.
export const ROLE_TEMPLATES: readonly RoleTemplate[] = [
  {
    id: 'operations',
    name: 'Operations',
    description: 'Runs stations, lockers and hardware day to day.',
    access: [
      { resource: 'stations', level: 'change' },
      { resource: 'lockers', level: 'change' },
      { resource: 'hardware', level: 'change', extras: ['acknowledge_alerts'] },
      { resource: 'bookings', level: 'view' },
      { resource: 'analytics', level: 'view' },
      { resource: 'support_tickets', level: 'view' },
    ],
  },
  {
    id: 'support',
    name: 'Customer support',
    description: 'Helps customers: looks up users, bookings, payments and wallets, and answers support tickets.',
    access: [
      { resource: 'users', level: 'view' },
      { resource: 'bookings', level: 'view' },
      { resource: 'support_tickets', level: 'change' },
      { resource: 'wallet', level: 'view' },
      { resource: 'payments', level: 'view' },
      { resource: 'notifications', level: 'view' },
    ],
  },
  {
    id: 'finance',
    name: 'Finance',
    description: 'Handles payments, the wallet and revenue. Cannot change stations, lockers or admins.',
    access: [
      { resource: 'users', level: 'view' },
      { resource: 'payments', level: 'view', extras: ['refund', 'handle_alerts'] },
      { resource: 'wallet', level: 'view', extras: ['reconciliation'] },
      { resource: 'revenue_reports', level: 'view' },
      { resource: 'pricing', level: 'view' },
      { resource: 'coupons', level: 'view' },
      { resource: 'analytics', level: 'view' },
      { resource: 'audit_log', level: 'view' },
    ],
  },
];

/**
 * The permissions a template gives, limited to what the signed-in admin holds themselves. Areas missing from the
 * catalogue are skipped. A level the admin cannot hand out drops to View, or to nothing.
 */
export function applyTemplate(template: RoleTemplate, catalogue: readonly CataloguedResource[], actor: RolePermissions): RolePermissions {
  let permissions: RolePermissions = {};
  for (const item of template.access) {
    const entry = catalogue.find((candidate) => candidate.resource === item.resource);
    if (entry === undefined) continue;
    const grantable = levelsActorMayGrant(actor, entry);
    const level: AccessLevel = grantable.includes(item.level) ? item.level : grantable.includes('view') ? 'view' : 'none';
    permissions = setLevel(permissions, entry, level);
    for (const extra of item.extras ?? []) {
      if (actorMayGrantExtra(actor, entry, extra)) permissions = setExtra(permissions, entry, extra, true);
    }
  }
  return permissions;
}

/** The name unchanged when no role has it, otherwise "Name (2)", "Name (3)"... Capitals and surrounding spaces are ignored. */
export function suggestName(base: string, otherNames: readonly string[]): string {
  const taken = new Set(otherNames.map((name) => name.trim().toLowerCase()));
  if (!taken.has(base.trim().toLowerCase())) return base;
  for (let number = 2; ; number += 1) {
    const candidate = `${base} (${number})`;
    if (!taken.has(candidate.toLowerCase())) return candidate;
  }
}

/** What is sent to create the role: trimmed name, the description only when there is one, and cleaned permissions. */
export function buildNewRole(draft: RoleDraft, catalogue: readonly CataloguedResource[]): RoleInput {
  const description = draft.description.trim();
  const base: RoleInput = { name: draft.name.trim(), permissions: cleanPermissions(draft.permissions, catalogue) };
  return description === '' ? base : { ...base, description };
}

/** Null when the new role can be created, otherwise the sentence to show. */
export function newRoleProblem(draft: RoleDraft, otherNames: readonly string[], catalogue: readonly CataloguedResource[]): string | null {
  const nameProblem = validateRoleName(draft.name, otherNames);
  if (nameProblem !== null) return nameProblem;
  if (Object.keys(cleanPermissions(draft.permissions, catalogue)).length === 0) return 'Give the role access to at least one area.';
  return null;
}
