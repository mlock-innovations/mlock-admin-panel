export interface AlertsQueryFilters {
  status: string;
  severity: string;
  category: string;
}

// The query string for the alerts list route. Empty filters are left out. Pages count from 0.
export function buildAlertsQuery(filters: AlertsQueryFilters, page: number, pageSize: number): string {
  const params = new URLSearchParams();
  if (filters.status) params.set('status', filters.status);
  if (filters.severity) params.set('severity', filters.severity);
  if (filters.category) params.set('category', filters.category);
  params.set('limit', String(pageSize));
  params.set('offset', String(Math.max(0, page) * pageSize));
  return params.toString();
}
