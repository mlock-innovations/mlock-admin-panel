import type { Refund, RefundSummary, RefundListResponse, RefundFilters } from '../types/refund.types';
import { DEFAULT_PAGE_SIZE } from '@/utils/constants';

async function handleResponse<T>(res: Response): Promise<T> {
  if (res.status === 401) { window.location.href = '/login'; throw new Error('Unauthenticated'); }
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { error?: string };
    throw new Error(body.error ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export async function fetchRefunds(
  filters: RefundFilters,
  page: number,
  pageSize = DEFAULT_PAGE_SIZE
): Promise<RefundListResponse> {
  const params = new URLSearchParams();
  if (filters.status) params.set('status', filters.status);
  if (filters.fromDate) params.set('fromDate', filters.fromDate);
  if (filters.toDate) params.set('toDate', filters.toDate);
  params.set('limit', String(pageSize));
  params.set('offset', String(page * pageSize));
  const res = await fetch(`/api/admin/refunds?${params.toString()}`);
  const body = await handleResponse<{ data: Refund[]; total: number }>(res);
  return body;
}

export async function fetchRefundSummary(): Promise<RefundSummary> {
  const res = await fetch('/api/admin/refunds/summary');
  const body = await handleResponse<{ data: RefundSummary }>(res);
  return body.data ?? body as unknown as RefundSummary;
}

export async function retryRefund(refundId: string): Promise<void> {
  const res = await fetch(`/api/admin/refunds/${refundId}/retry`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  });
  await handleResponse<unknown>(res);
}
