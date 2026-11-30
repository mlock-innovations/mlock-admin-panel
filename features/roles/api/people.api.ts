import type { Invite } from '../types/invite.types';

interface ErrorBody {
  error?: string;
}

async function readResult<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as ErrorBody;
    if (res.status === 401) throw new Error('Your session has expired. Please sign in again.');
    throw new Error(body.error ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

async function postAction(path: string): Promise<void> {
  const res = await fetch(path, { method: 'POST' });
  await readResult<unknown>(res);
}

export async function fetchInvites(): Promise<Invite[]> {
  const res = await fetch('/api/admin/invites');
  return readResult<Invite[]>(res);
}

export async function sendInvite(email: string, roleId: string): Promise<void> {
  const res = await fetch('/api/admin/invites', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: email.trim(), roleId }),
  });
  await readResult<unknown>(res);
}

export function revokeInvite(inviteId: string): Promise<void> {
  return postAction(`/api/admin/invites/${encodeURIComponent(inviteId)}/revoke`);
}

export function resendInvite(inviteId: string): Promise<void> {
  return postAction(`/api/admin/invites/${encodeURIComponent(inviteId)}/resend`);
}

export function suspendAdmin(userId: string): Promise<void> {
  return postAction(`/api/admin/roles/users/${encodeURIComponent(userId)}/suspend`);
}

export function reactivateAdmin(userId: string): Promise<void> {
  return postAction(`/api/admin/roles/users/${encodeURIComponent(userId)}/reactivate`);
}

export function resetAdminMfa(userId: string): Promise<void> {
  return postAction(`/api/admin/roles/users/${encodeURIComponent(userId)}/reset-mfa`);
}
