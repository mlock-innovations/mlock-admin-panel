import type { UserDetail, UserListResponse, UserFilters } from '../types/user.types';
import { DEFAULT_PAGE_SIZE } from '@/utils/constants';

async function handleResponse<T>(res: Response): Promise<T> {
  if (res.status === 401) { window.location.href = '/login'; throw new Error('Unauthenticated'); }
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { error?: string };
    throw new Error(body.error ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export async function fetchUsers(filters: UserFilters, page: number, pageSize = DEFAULT_PAGE_SIZE): Promise<UserListResponse> {
  const params = new URLSearchParams();
  if (filters.search) params.set('search', filters.search);
  params.set('limit', String(pageSize));
  params.set('offset', String(page * pageSize));
  const res = await fetch(`/api/admin/users?${params.toString()}`);
  return handleResponse<UserListResponse>(res);
}

export async function fetchUserDetail(userId: string): Promise<UserDetail> {
  const res = await fetch(`/api/admin/users/${userId}`);
  return handleResponse<UserDetail>(res);
}

export async function deactivateUser(userId: string, reason: string): Promise<void> {
  const res = await fetch(`/api/admin/users/${userId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'deactivate', reason }),
  });
  await handleResponse<unknown>(res);
}

export async function reactivateUser(userId: string): Promise<void> {
  const res = await fetch(`/api/admin/users/${userId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'reactivate' }),
  });
  await handleResponse<unknown>(res);
}
