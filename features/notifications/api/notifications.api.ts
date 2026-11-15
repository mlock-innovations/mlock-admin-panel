import type { Notification, NotificationFilters, NotificationListResponse } from '../types/notification.types';
import type { NotificationsSummary } from '../lib/notifications-summary';
import { DEFAULT_PAGE_SIZE } from '@/utils/constants';

async function handleResponse<T>(res: Response): Promise<T> {
  if (res.status === 401) { window.location.href = '/login'; throw new Error('Unauthenticated'); }
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { error?: string };
    throw new Error(body.error ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export async function fetchNotificationHistory(
  filters: NotificationFilters,
  page: number,
  pageSize = DEFAULT_PAGE_SIZE,
): Promise<NotificationListResponse> {
  const params = new URLSearchParams();
  if (filters.channel) params.set('channel', filters.channel);
  if (filters.status) params.set('status', filters.status);
  if (filters.fromDate) params.set('fromDate', filters.fromDate);
  if (filters.toDate) params.set('toDate', filters.toDate);
  if (filters.search) params.set('search', filters.search);
  params.set('limit', String(pageSize));
  params.set('offset', String(page * pageSize));
  const res = await fetch(`/api/admin/notifications?${params.toString()}`);
  return handleResponse<NotificationListResponse>(res);
}
export async function fetchNotificationsSummary(): Promise<NotificationsSummary> {
  const res = await fetch('/api/admin/notifications/summary', { cache: 'no-store' });
  const body = await handleResponse<{ data: NotificationsSummary }>(res);
  return body.data;
}

export async function fetchNotificationDetail(notificationId: string): Promise<Notification> {
  const res = await fetch(`/api/admin/notifications/${encodeURIComponent(notificationId)}`, { cache: 'no-store' });
  const body = await handleResponse<{ data: Notification }>(res);
  return body.data;
}
