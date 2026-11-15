// The panel's copy of the backend's privilege ceiling (src/modules/admin/privilege-ceiling.ts), so a screen never
// offers something the server will refuse. The backend is still the real lock; this only decides what is shown.
// Keep the two in step: the first describe block of tests/features/roles/ceiling.test.ts repeats the backend's own cases.

import type { AdminUser, Role } from '../types/role.types';

type PermissionValues = Record<string, unknown>;

/** True only when every permission in `requested` is already held by `actor`. Malformed input fails closed. */
export function permissionsWithin(requested: PermissionValues, actor: PermissionValues): boolean {
  if (actor['all'] === true) return true;

  for (const [resource, value] of Object.entries(requested)) {
    if (resource === 'all') {
      if (value === true) return false;
      continue;
    }
    if (value === undefined) continue;
    if (!Array.isArray(value)) return false;

    const held: unknown = actor[resource];
    const heldActions: unknown[] = Array.isArray(held) ? held : [];
    for (const action of value) {
      if (typeof action !== 'string' || !heldActions.includes(action)) return false;
    }
  }
  return true;
}

export type Verdict = { allowed: true } | { allowed: false; reason: string };

/** The roles the actor may give to someone (assign, or invite into). */
export function assignableRoles(actor: PermissionValues, roles: readonly Role[]): Role[] {
  return roles.filter((role) => permissionsWithin(role.permissions, actor));
}

/** Whether the actor may edit or delete a role, and if not, the sentence to show. */
export function roleEditability(actor: PermissionValues, role: Role): Verdict {
  if (role.is_system) return { allowed: false, reason: 'System roles cannot be changed.' };
  if (!permissionsWithin(role.permissions, actor)) {
    return { allowed: false, reason: 'This role has more access than you, so you cannot change it.' };
  }
  return { allowed: true };
}

/** Whether the actor may suspend, reactivate, reset or re-role another admin, and if not, why. */
export function adminManagement(actor: PermissionValues, actorId: string, target: AdminUser, roles: readonly Role[]): Verdict {
  if (target.id === actorId) return { allowed: false, reason: 'You cannot do this to your own account.' };
  const targetRole = roles.find((role) => role.id === target.role_id);
  if (!targetRole) return { allowed: false, reason: "This admin's role could not be checked." };
  if (!permissionsWithin(targetRole.permissions, actor)) return { allowed: false, reason: 'This admin has more access than you.' };
  return { allowed: true };
}
