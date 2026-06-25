import type { Role, AdminUser } from '../types/role.types';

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
