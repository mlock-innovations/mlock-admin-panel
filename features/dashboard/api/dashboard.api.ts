import type { DashboardStats } from '../types/dashboard.types';

export async function fetchDashboardStats(): Promise<DashboardStats> {
  const res = await fetch('/api/admin/dashboard');
  if (res.status === 401) { window.location.href = '/login'; throw new Error('Unauthenticated'); }
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.json() as Promise<DashboardStats>;
}

import type { LowBalanceUser } from '../types/dashboard.types';

export async function fetchLowBalanceAlerts(): Promise<LowBalanceUser[]> {
  const res = await fetch('/api/admin/dashboard/low-balance-alerts');
  if (res.status === 401) { window.location.href = '/login'; throw new Error('Unauthenticated'); }
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  const data = await res.json();
  return data as LowBalanceUser[];
}
