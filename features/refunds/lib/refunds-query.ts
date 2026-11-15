export interface RefundsQueryFilters {
  status: string;
  fromDate: string;
  toDate: string;
}

// Builds the query string for the refunds list request. The page is zero-based.
// Empty filters are left out, so "All" simply sends no status.
export function buildRefundsQuery(filters: RefundsQueryFilters, page: number, pageSize: number): string {
  const params = new URLSearchParams();
  const status = filters.status.trim();
  const fromDate = filters.fromDate.trim();
  const toDate = filters.toDate.trim();
  if (status !== '') params.set('status', status);
  if (fromDate !== '') params.set('fromDate', fromDate);
  if (toDate !== '') params.set('toDate', toDate);
  const size = Math.max(1, Math.floor(pageSize));
  const safePage = Math.max(0, Math.floor(page));
  params.set('limit', String(size));
  params.set('offset', String(safePage * size));
  return params.toString();
}
