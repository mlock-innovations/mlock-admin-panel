import type { UserDetail, UserListResponse, UserFilters, ResetStoragePinResult } from '../types/user.types';
import { DEFAULT_PAGE_SIZE } from '@/utils/constants';
import type { UsersSummary } from '../lib/users-summary';
import { buildUsersQuery } from '../lib/users-query';

async function handleResponse<T>(res: Response): Promise<T> {
  if (res.status === 401) { window.location.href = '/login'; throw new Error('Unauthenticated'); }
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { error?: string };
    throw new Error(body.error ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export async function fetchUsers(filters: UserFilters, page: number, pageSize = DEFAULT_PAGE_SIZE, sort = ''): Promise<UserListResponse> {
  const params = buildUsersQuery(filters, page, pageSize, sort);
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

export async function resetStoragePin(userId: string, reason: string): Promise<ResetStoragePinResult> {
  const res = await fetch(`/api/admin/users/${userId}/reset-storage-pin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason }),
    cache: 'no-store',
  });
  return handleResponse<ResetStoragePinResult>(res);
}

export async function restoreAccountDeletion(userId: string, reason: string): Promise<void> {
  const res = await fetch(`/api/admin/users/${userId}/restore-deletion`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason }),
    cache: 'no-store',
  });
  await handleResponse<unknown>(res);
}

export async function fetchUsersSummary(): Promise<UsersSummary> {
  const res = await fetch('/api/admin/users/summary', { cache: 'no-store' });
  const body = await handleResponse<{ data: UsersSummary }>(res);
  return body.data;
}
