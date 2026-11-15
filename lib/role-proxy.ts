// What the panel lets through to the backend when a role is created or edited. The browser talks only to the
// panel's own /api routes, so this keeps those routes from forwarding arbitrary fields (is_system, id, ...).
// The backend still validates everything; this is a second, cheaper lock in front of it.

export interface RoleFields {
  name?: string;
  description?: string;
  permissions?: Record<string, unknown>;
}

export type RoleFieldsResult = { ok: true; body: RoleFields } | { ok: false; message: string };

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** create: a name and a permissions object are required. update: any of the three, at least one. */
export function pickRoleFields(raw: unknown, mode: 'create' | 'update'): RoleFieldsResult {
  if (!isPlainObject(raw)) return { ok: false, message: 'Send the role details as JSON.' };
  const body: RoleFields = {};

  const name = raw['name'];
  if (name !== undefined) {
    if (typeof name !== 'string' || name.trim() === '') return { ok: false, message: 'Give the role a name.' };
    body.name = name;
  } else if (mode === 'create') {
    return { ok: false, message: 'Give the role a name.' };
  }

  const description = raw['description'];
  if (description !== undefined) {
    if (typeof description !== 'string') return { ok: false, message: 'The description must be text.' };
    body.description = description;
  }

  const permissions = raw['permissions'];
  if (permissions !== undefined) {
    if (!isPlainObject(permissions)) return { ok: false, message: 'Choose what this role can do.' };
    body.permissions = permissions;
  } else if (mode === 'create') {
    return { ok: false, message: 'Choose what this role can do.' };
  }

  if (mode === 'update' && Object.keys(body).length === 0) return { ok: false, message: 'Nothing to change.' };
  return { ok: true, body };
}
