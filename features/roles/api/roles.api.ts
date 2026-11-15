import type { Role, AdminUser, PermissionCatalogue, RoleInput } from '../types/role.types';

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { error?: string };
    throw new Error(body.error ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export async function fetchRoles(): Promise<Role[]> {
  const res = await fetch('/api/admin/roles');
  return handleResponse<Role[]>(res);
}

export async function fetchAdminUsers(): Promise<AdminUser[]> {
  const res = await fetch('/api/admin/roles/users');
  return handleResponse<AdminUser[]>(res);
}

export async function assignRole(userId: string, roleId: string): Promise<void> {
  const res = await fetch(`/api/admin/roles/users/${userId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ roleId }),
  });
  await handleResponse<unknown>(res);
}

export async function fetchCatalogue(): Promise<PermissionCatalogue> {
  const res = await fetch('/api/admin/roles/catalogue');
  return handleResponse<PermissionCatalogue>(res);
}

export async function createRole(input: RoleInput): Promise<Role> {
  const res = await fetch('/api/admin/roles', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return handleResponse<Role>(res);
}

export async function updateRole(roleId: string, changes: Partial<RoleInput>): Promise<Role> {
  const res = await fetch(`/api/admin/roles/${encodeURIComponent(roleId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(changes),
  });
  return handleResponse<Role>(res);
}

export async function deleteRole(roleId: string): Promise<void> {
  const res = await fetch(`/api/admin/roles/${encodeURIComponent(roleId)}`, { method: 'DELETE' });
  await handleResponse<unknown>(res);
}
