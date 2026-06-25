import type { PaymentDetail, PaymentListResponse, PaymentFilters } from '../types/payment.types';
import { DEFAULT_PAGE_SIZE } from '@/utils/constants';

async function handleResponse<T>(res: Response): Promise<T> {
  if (res.status === 401) { window.location.href = '/login'; throw new Error('Unauthenticated'); }
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { error?: string };
    throw new Error(body.error ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export async function fetchPayments(filters: PaymentFilters, page: number, pageSize = DEFAULT_PAGE_SIZE): Promise<PaymentListResponse> {
  const params = new URLSearchParams();
  if (filters.status) params.set('status', filters.status);
  if (filters.fromDate) params.set('fromDate', filters.fromDate);
  if (filters.toDate) params.set('toDate', filters.toDate);
  params.set('limit', String(pageSize));
  params.set('offset', String(page * pageSize));
  const res = await fetch(`/api/admin/payments?${params.toString()}`);
  return handleResponse<PaymentListResponse>(res);
}

export async function fetchPaymentDetail(paymentId: string): Promise<PaymentDetail> {
  const res = await fetch(`/api/admin/payments/${paymentId}`);
  return handleResponse<PaymentDetail>(res);
}
