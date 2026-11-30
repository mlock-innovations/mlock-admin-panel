import type { HeatmapWindow } from '../lib/heatmap-range';
import type { UserActivityResponse, BookingTimeDistributionResponse, UserBookingCalendarResponse } from '../types/activity.types';

async function handleResponse<T>(res: Response): Promise<T> {
  if (res.status === 401) { window.location.href = '/login'; throw new Error('Unauthenticated'); }
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { error?: string };
    throw new Error(body.error ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export async function fetchUserActivity(userId: string): Promise<UserActivityResponse> {
  const res = await fetch(`/api/admin/analytics/users/${userId}/activity`);
  return handleResponse<UserActivityResponse>(res);
}

/** With no period the server uses the last 30 days. */
export async function fetchUserBookingTimeDistribution(userId: string, period?: HeatmapWindow): Promise<BookingTimeDistributionResponse> {
  const query = period ? `?from=${encodeURIComponent(period.from.toISOString())}&to=${encodeURIComponent(period.to.toISOString())}` : '';
  const res = await fetch(`/api/admin/analytics/users/${userId}/booking-time-distribution${query}`);
  return handleResponse<BookingTimeDistributionResponse>(res);
}

/** The customer's booking count for each day of one month (India time). */
export async function fetchUserBookingCalendar(userId: string, year: number, month: number): Promise<UserBookingCalendarResponse> {
  const res = await fetch(`/api/admin/analytics/users/${userId}/booking-calendar?year=${year}&month=${month}`);
  return handleResponse<UserBookingCalendarResponse>(res);
}
