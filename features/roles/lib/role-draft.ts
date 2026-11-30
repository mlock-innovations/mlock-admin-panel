import type { Role, RoleInput } from '../types/role.types';
import { cleanPermissions, permissionsEqual, validateRoleName, type CataloguedResource, type RolePermissions } from './role-editor';

/** The unsaved copy of a role while it is being edited. Nothing here is saved until the person presses Save. */
export interface RoleDraft {
  name: string;
  description: string;
  permissions: RolePermissions;
}

/**
 * Turns whatever shape permissions arrive in into a clean map: true/false flags and lists of text only.
 * Used on the signed-in admin's own permissions, so a malformed value can never widen what the screen allows.
 */
export function asRolePermissions(raw: unknown): RolePermissions {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return {};
  const clean: RolePermissions = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof value === 'boolean') clean[key] = value;
    else if (Array.isArray(value) && value.every((item) => typeof item === 'string')) clean[key] = [...(value as string[])];
  }
  return clean;
}

/** The starting draft for a role. Old settings the catalogue no longer knows are left out, so saving removes them. */
export function draftFromRole(role: Role, catalogue: readonly CataloguedResource[]): RoleDraft {
  return { name: role.name, description: role.description ?? '', permissions: cleanPermissions(role.permissions, catalogue) };
}

/** Whether the person has changed anything since the draft was opened. Spaces around the text do not count. */
export function draftEdited(draft: RoleDraft, baseline: RoleDraft): boolean {
  return (
    draft.name.trim() !== baseline.name.trim() ||
    draft.description.trim() !== baseline.description.trim() ||
    !permissionsEqual(draft.permissions, baseline.permissions)
  );
}

/** Only the fields that differ from the saved role, ready to send. Empty when there is nothing to save. */
export function buildUpdate(draft: RoleDraft, role: Role, catalogue: readonly CataloguedResource[]): Partial<RoleInput> {
  const changes: Partial<RoleInput> = {};
  const name = draft.name.trim();
  if (name !== role.name.trim()) changes.name = name;
  const description = draft.description.trim();
  if (description !== (role.description ?? '').trim()) changes.description = description;
  const permissions = cleanPermissions(draft.permissions, catalogue);
  if (!permissionsEqual(permissions, role.permissions)) changes.permissions = permissions;
  return changes;
}

/** Null when the draft can be saved, otherwise the sentence to show. `otherNames` are the names of all the other roles. */
export function draftProblem(draft: RoleDraft, otherNames: readonly string[]): string | null {
  return validateRoleName(draft.name, otherNames);
}

/**
 * What the draft should be after the saved role was reloaded. If nothing was typed since the draft was last synced,
 * the fresh role replaces it. If the person has unsaved edits, those are kept, never overwritten silently.
 */
export function reconcileDraft(current: RoleDraft, previousBaseline: RoleDraft, fresh: RoleDraft): RoleDraft {
  return draftEdited(current, previousBaseline) ? current : fresh;
}
