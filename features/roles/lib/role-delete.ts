import type { Role } from '../types/role.types';

/** Whether an action is allowed, and if not, the sentence to show. */
export type DeleteVerdict = { allowed: true } | { allowed: false; reason: string };

/**
 * Whether a role may be deleted from the panel. The backend enforces the same rules, so this only
 * decides what the screen offers and explains. System roles come first, then the privilege ceiling
 * (`editability` is the result of the "may I change this role" check), then admins still on the role.
 */
export function deleteVerdict(role: Pick<Role, 'is_system'>, adminCount: number, editability: DeleteVerdict): DeleteVerdict {
  if (role.is_system) return { allowed: false, reason: 'System roles cannot be deleted.' };
  if (!editability.allowed) return editability;
  if (adminCount > 0) {
    const who = adminCount === 1 ? '1 admin still has' : `${adminCount} admins still have`;
    return { allowed: false, reason: `${who} this role. Give them another role first.` };
  }
  return { allowed: true };
}
