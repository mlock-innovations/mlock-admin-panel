// The numbers and ordering the Roles page shows, as plain functions so they can be tested without a screen.

import type { Tone } from '@/components/shared/tone';
import type { Invite } from '../types/invite.types';
import type { AdminUser, Role } from '../types/role.types';

/** How many admins use each role, whatever their status. A role nobody uses has no entry. */
export function adminsPerRole(adminUsers: readonly AdminUser[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const admin of adminUsers) counts[admin.role_id] = (counts[admin.role_id] ?? 0) + 1;
  return counts;
}

export interface OverviewStats {
  roleCount: number;
  adminCount: number;
  activeAdminCount: number;
  /** Active admins whose role has full access. */
  superAdminCount: number;
  pendingInvites: number;
}

export function overviewStats(roles: readonly Role[], adminUsers: readonly AdminUser[], invites: readonly Invite[]): OverviewStats {
  const fullAccessRoleIds = new Set(roles.filter((role) => role.permissions['all'] === true).map((role) => role.id));
  const active = adminUsers.filter((admin) => admin.status === 'active');
  return {
    roleCount: roles.length,
    adminCount: adminUsers.length,
    activeAdminCount: active.length,
    superAdminCount: active.filter((admin) => fullAccessRoleIds.has(admin.role_id)).length,
    pendingInvites: invites.filter((invite) => invite.status === 'pending').length,
  };
}

/** Search by name or description, ignoring capitals and surrounding spaces. A blank search keeps everything. */
export function filterRoles(roles: readonly Role[], query: string): Role[] {
  const needle = query.trim().toLowerCase();
  if (needle === '') return [...roles];
  return roles.filter((role) => role.name.toLowerCase().includes(needle) || (role.description ?? '').toLowerCase().includes(needle));
}

export interface RoleTag {
  label: string;
  tone: Tone;
}

/** The plain tags on a role. There is no colour per role name; names are chosen by people. */
export function roleTags(role: Role): RoleTag[] {
  const tags: RoleTag[] = [];
  if (role.is_system) tags.push({ label: 'System', tone: 'info' });
  if (role.permissions['all'] === true) tags.push({ label: 'Full access', tone: 'warning' });
  return tags;
}

/** System roles first, then A to Z ignoring capitals. Returns a new list. */
export function sortRoles(roles: readonly Role[]): Role[] {
  return [...roles].sort((a, b) => {
    if (a.is_system !== b.is_system) return a.is_system ? -1 : 1;
    return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
  });
}
