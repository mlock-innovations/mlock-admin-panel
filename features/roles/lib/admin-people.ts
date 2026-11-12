import type { AdminUser, Role } from '../types/role.types';
import { adminManagement, type Verdict } from './ceiling';
import { isFullAccess } from './role-editor';

export type AdminFilter = 'all' | 'active' | 'suspended' | 'no_mfa' | 'full';

export interface AdminFilterCounts {
  all: number;
  active: number;
  suspended: number;
  no_mfa: number;
  full: number;
}

function hasFullAccess(admin: AdminUser, roles: readonly Role[]): boolean {
  const role = roles.find((candidate) => candidate.id === admin.role_id);
  return role !== undefined && isFullAccess(role.permissions);
}

function matchesKind(admin: AdminUser, roles: readonly Role[], filter: AdminFilter): boolean {
  switch (filter) {
    case 'all':
      return true;
    case 'active':
      return admin.status === 'active';
    case 'suspended':
      return admin.status === 'suspended';
    case 'no_mfa':
      return !admin.mfa_enabled;
    case 'full':
      return hasFullAccess(admin, roles);
  }
}

export function adminFilterCounts(admins: readonly AdminUser[], roles: readonly Role[]): AdminFilterCounts {
  const count = (filter: AdminFilter) => admins.filter((admin) => matchesKind(admin, roles, filter)).length;
  return { all: count('all'), active: count('active'), suspended: count('suspended'), no_mfa: count('no_mfa'), full: count('full') };
}

/** The admins under one chip whose name, email or role name contains the search. Capitals and spaces around the search are ignored. */
export function filterAdmins(admins: readonly AdminUser[], roles: readonly Role[], filter: AdminFilter, query: string): AdminUser[] {
  const needle = query.trim().toLowerCase();
  return admins.filter((admin) => {
    if (!matchesKind(admin, roles, filter)) return false;
    if (needle === '') return true;
    return [admin.name, admin.email, admin.role_name].some((text) => text.toLowerCase().includes(needle));
  });
}

/** Active admins first, then by name ignoring capitals, then by email. Returns a new list. */
export function sortAdmins(admins: readonly AdminUser[]): AdminUser[] {
  return [...admins].sort((a, b) => {
    const aActive = a.status === 'active';
    const bActive = b.status === 'active';
    if (aActive !== bActive) return aActive ? -1 : 1;
    return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }) || a.email.localeCompare(b.email, undefined, { sensitivity: 'base' });
  });
}

/** True while the account is locked after too many wrong sign-ins. */
export function isLocked(admin: AdminUser, now: Date): boolean {
  return admin.locked_until !== null && new Date(admin.locked_until).getTime() > now.getTime();
}

export interface AdminActionVerdicts {
  changeRole: Verdict;
  suspend: Verdict;
  reactivate: Verdict;
  resetMfa: Verdict;
}

/**
 * What the signed-in admin may do to another admin, each with the sentence to show when not.
 * The backend enforces the same rules (and also the "last Super Admin" rule), so this only decides what the screen offers.
 */
export function adminActionVerdicts(actor: Record<string, unknown>, actorId: string, target: AdminUser, roles: readonly Role[]): AdminActionVerdicts {
  const base = adminManagement(actor, actorId, target, roles);
  if (!base.allowed) return { changeRole: base, suspend: base, reactivate: base, resetMfa: base };

  const suspendReason =
    target.status === 'suspended' ? 'This admin is already suspended.' : 'Only active admins can be suspended.';
  return {
    changeRole: base,
    suspend: target.status === 'active' ? base : { allowed: false, reason: suspendReason },
    reactivate: target.status === 'suspended' ? base : { allowed: false, reason: 'This admin is not suspended.' },
    resetMfa: target.mfa_enabled ? base : { allowed: false, reason: 'This admin has not set up an authenticator.' },
  };
}
