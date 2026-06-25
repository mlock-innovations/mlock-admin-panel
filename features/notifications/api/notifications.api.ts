import type { Notification, BroadcastPayload } from '../types/notification.types';
import { DEFAULT_PAGE_SIZE } from '@/utils/constants';

async function handleResponse<T>(res: Response): Promise<T> {
  if (res.status === 401) { window.location.href = '/login'; throw new Error('Unauthenticated'); }
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { error?: string };
    throw new Error(body.error ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export async function fetchNotifications(page: number, pageSize = DEFAULT_PAGE_SIZE): Promise<Notification[]> {
  const params = new URLSearchParams({ limit: String(pageSize), offset: String(page * pageSize) });
  const res = await fetch(`/api/admin/notifications?${params.toString()}`);
  return handleResponse<Notification[]>(res);
}

export async function sendBroadcast(payload: BroadcastPayload): Promise<{ status: number }> {
  const res = await fetch('/api/admin/notifications/broadcast', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return { status: res.status };
}
