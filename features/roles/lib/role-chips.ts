import type { Role } from '../types/role.types';
import { isFullAccess, levelOf, type CataloguedResource, type RolePermissions } from './role-editor';

export interface AccessChip {
  resource: string;
  label: string;
  level: 'view' | 'change';
}

export interface AccessChips {
  /** True for a role with full access. It gets one "Everything" marker instead of a chip per area. */
  everything: boolean;
  chips: AccessChip[];
  /** How many areas did not fit, for a "+N more" label. */
  more: number;
}

const DEFAULT_VISIBLE_CHIPS = 3;

/**
 * The chips shown in the Access column: one per area the role can reach, in the catalogue's own order.
 * Areas the role can change come first, then view-only areas. Uses the editor's own rule for what a level means.
 */
export function accessChips(permissions: RolePermissions, catalogue: readonly CataloguedResource[], maxVisible = DEFAULT_VISIBLE_CHIPS): AccessChips {
  if (isFullAccess(permissions)) return { everything: true, chips: [], more: 0 };

  const reachable: AccessChip[] = [];
  for (const entry of catalogue) {
    const level = levelOf(permissions, entry);
    if (level === 'none') continue;
    reachable.push({ resource: entry.resource, label: entry.label, level });
  }

  const ordered = [...reachable.filter((c) => c.level === 'change'), ...reachable.filter((c) => c.level === 'view')];
  const visible = Math.max(0, maxVisible);
  return { everything: false, chips: ordered.slice(0, visible), more: Math.max(0, ordered.length - visible) };
}

export type RoleFilter = 'all' | 'system' | 'full' | 'limited';

export interface RoleFilterCounts {
  all: number;
  system: number;
  full: number;
  limited: number;
}

/** Whether a role belongs under a filter chip. A system role with full access belongs under both System and Full access. */
function matchesKind(role: Role, filter: RoleFilter): boolean {
  switch (filter) {
    case 'all':
      return true;
    case 'system':
      return role.is_system;
    case 'full':
      return isFullAccess(role.permissions);
    case 'limited':
      return !isFullAccess(role.permissions);
  }
}

export function roleFilterCounts(roles: readonly Role[]): RoleFilterCounts {
  return {
    all: roles.length,
    system: roles.filter((r) => matchesKind(r, 'system')).length,
    full: roles.filter((r) => matchesKind(r, 'full')).length,
    limited: roles.filter((r) => matchesKind(r, 'limited')).length,
  };
}

/** Returns a new list with only the roles of that kind, in the same order. */
export function filterRolesByKind(roles: readonly Role[], filter: RoleFilter): Role[] {
  return roles.filter((role) => matchesKind(role, filter));
}
