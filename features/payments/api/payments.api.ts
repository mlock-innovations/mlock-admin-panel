import type { PaymentDetail, PaymentListResponse, PaymentFilters } from '../types/payment.types';
import type { RefundMethod } from '../lib/refund-form';
import type { PaymentsSummary } from '../lib/payments-summary';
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
  if (filters.search) params.set('search', filters.search);
  params.set('limit', String(pageSize));
  params.set('offset', String(page * pageSize));
  const res = await fetch(`/api/admin/payments?${params.toString()}`);
  return handleResponse<PaymentListResponse>(res);
}

export async function fetchPaymentDetail(paymentId: string): Promise<PaymentDetail> {
  const res = await fetch(`/api/admin/payments/${paymentId}`);
  return handleResponse<PaymentDetail>(res);
}

export async function fetchPaymentsSummary(): Promise<PaymentsSummary> {
  const res = await fetch('/api/admin/payments/summary', { cache: 'no-store' });
  const body = await handleResponse<{ data: PaymentsSummary }>(res);
  return body.data;
}

export interface IssuedRefund {
  id: string;
  status: 'pending' | 'processed' | 'failed';
  method: RefundMethod;
  amount_paise: number;
  razorpay_refund_id: string | null;
  wallet_transaction_id: string | null;
}

// Refunds one payment, either back to the original payment method or into the customer's wallet.
// The backend checks the admin's permissions and everything about the payment, so any refusal arrives
// here as an error with a readable message.
export async function issueRefund(paymentId: string, method: RefundMethod, payload: { amountPaise: number; reason: string }): Promise<IssuedRefund> {
  const res = await fetch(`/api/admin/payments/${paymentId}/refund/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const body = await handleResponse<{ refund: IssuedRefund }>(res);
  return body.refund;
}
