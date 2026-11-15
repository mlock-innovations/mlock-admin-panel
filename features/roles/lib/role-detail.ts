import type { Tone } from '@/components/shared/tone';
import type { AdminUser } from '../types/role.types';
import { availableLevels, extrasOf, hasExtra, isFullAccess, levelOf, type AccessLevel, type CataloguedResource, type RolePermissions } from './role-editor';

export interface AccessExtra {
  action: string;
  label: string;
  on: boolean;
}

export interface AccessRow {
  resource: string;
  label: string;
  level: AccessLevel;
  extras: AccessExtra[];
}

/**
 * One row per area in the catalogue, in the catalogue's order, with the level this role has there.
 * A full-access role gets the highest level the area offers, and every extra switched on.
 */
export function accessRows(permissions: RolePermissions, catalogue: readonly CataloguedResource[]): AccessRow[] {
  const full = isFullAccess(permissions);
  return catalogue.map((entry) => {
    const levels = availableLevels(entry);
    const top: AccessLevel = levels.includes('change') ? 'change' : levels.includes('view') ? 'view' : 'none';
    return {
      resource: entry.resource,
      label: entry.label,
      level: full ? top : levelOf(permissions, entry),
      extras: extrasOf(entry).map((extra) => ({ action: extra.action, label: extra.label, on: full || hasExtra(permissions, entry, extra.action) })),
    };
  });
}

/** The admins on one role: active first, then by name ignoring capitals. Returns a new list. */
export function adminsOnRole(adminUsers: readonly AdminUser[], roleId: string): AdminUser[] {
  return adminUsers
    .filter((admin) => admin.role_id === roleId)
    .sort((a, b) => {
      const aActive = a.status === 'active';
      const bActive = b.status === 'active';
      if (aActive !== bActive) return aActive ? -1 : 1;
      return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
    });
}

/** The letters shown in a person's avatar circle: the first letters of the first two words, in capitals. */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter((word) => word !== '');
  if (words.length === 0) return '?';
  return words
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');
}

/** The label and colour for an admin's account status. Anything unknown is shown neutrally, never as "Active". */
export function adminStatus(status: string): { label: string; tone: Tone } {
  if (status === 'active') return { label: 'Active', tone: 'success' };
  if (status === 'suspended') return { label: 'Suspended', tone: 'danger' };
  const label = status === '' ? 'Unknown' : status.charAt(0).toUpperCase() + status.slice(1);
  return { label, tone: 'neutral' };
}
