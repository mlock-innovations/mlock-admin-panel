import type { ActivityEntry } from '../types/account.types';

const SESSION_EXPIRED = 'Your session has expired. Please sign in again.';

async function readError(res: Response, fallback: string): Promise<string> {
  const data = (await res.json().catch(() => ({}))) as { error?: unknown };
  return typeof data.error === 'string' && data.error ? data.error : fallback;
}

interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
  code: string;
}

export async function changePassword(input: ChangePasswordInput): Promise<void> {
  const res = await fetch('/api/admin/account/change-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ currentPassword: input.currentPassword, newPassword: input.newPassword, code: input.code.trim() }),
  });
  if (res.status === 401) throw new Error(SESSION_EXPIRED);
  if (!res.ok) throw new Error(await readError(res, 'Could not change your password. Please try again.'));
}

export async function fetchMyActivity(): Promise<ActivityEntry[]> {
  const res = await fetch('/api/admin/account/activity');
  if (res.status === 401) throw new Error(SESSION_EXPIRED);
  if (!res.ok) throw new Error(await readError(res, 'Could not load your recent activity.'));
  const data: unknown = await res.json().catch(() => null);
  if (!Array.isArray(data)) throw new Error('Could not load your recent activity.');
  return data as ActivityEntry[];
}
