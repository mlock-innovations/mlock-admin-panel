import type { UsageResponse, GlobalDistributionResponse, BookingCalendarResponse, RevenueByStationResponse } from '../types/analytics.types';

async function handleResponse<T>(res: Response): Promise<T> {
  if (res.status === 401) { window.location.href = '/login'; throw new Error('Unauthenticated'); }
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { error?: string };
    throw new Error(body.error ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export async function fetchUsage(interval: 'day' | 'week' | 'month'): Promise<UsageResponse> {
  const res = await fetch(`/api/admin/analytics/usage?interval=${interval}`);
  return handleResponse<UsageResponse>(res);
}

export interface FetchDistributionOptions {
  stationId?: string;
  from?: string;
  to?: string;
}

export async function fetchGlobalBookingTimeDistribution(options: FetchDistributionOptions = {}): Promise<GlobalDistributionResponse> {
  const params = new URLSearchParams();
  if (options.stationId) params.set('stationId', options.stationId);
  if (options.from) params.set('from', options.from);
  if (options.to) params.set('to', options.to);
  const qs = params.toString();
  const res = await fetch(`/api/admin/analytics/booking-time-distribution${qs ? `?${qs}` : ''}`);
  return handleResponse<GlobalDistributionResponse>(res);
}

export async function fetchRevenueByStation(from?: string, to?: string): Promise<RevenueByStationResponse> {
  const params = new URLSearchParams();
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  const qs = params.toString();
  const res = await fetch(`/api/admin/analytics/revenue-by-station${qs ? `?${qs}` : ''}`);
  return handleResponse<RevenueByStationResponse>(res);
}

export async function fetchBookingCalendar(year: number, stationId?: string, month?: number): Promise<BookingCalendarResponse> {
  const params = new URLSearchParams();
  params.set('year', String(year));
  if (stationId) params.set('stationId', stationId);
  if (month !== undefined) params.set('month', String(month));
  const res = await fetch(`/api/admin/analytics/booking-calendar?${params.toString()}`);
  return handleResponse<BookingCalendarResponse>(res);
}
