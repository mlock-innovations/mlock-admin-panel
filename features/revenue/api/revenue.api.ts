import type { RevenueData, RevenueFilters } from '../types/revenue.types';

export async function fetchRevenue(filters: RevenueFilters): Promise<RevenueData> {
  const params = new URLSearchParams({ interval: filters.interval });
  if (filters.fromDate) params.set('fromDate', filters.fromDate);
  if (filters.toDate) params.set('toDate', filters.toDate);
  const res = await fetch(`/api/admin/revenue?${params.toString()}`);
  if (res.status === 401) { window.location.href = '/login'; throw new Error('Unauthenticated'); }
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.json() as Promise<RevenueData>;
}
