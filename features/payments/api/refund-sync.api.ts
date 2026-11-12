import { parseRefundSyncResult } from '../lib/refund-sync';
import type { RefundSyncResult } from '../lib/refund-sync';

// Asks Razorpay (through the backend) for every refund on a payment and brings our records in line. Throws an Error
// with a readable message when the sync could not be done; nothing was changed in that case.
export async function syncPaymentRefunds(paymentId: string): Promise<RefundSyncResult> {
  const res = await fetch(`/api/admin/payments/${encodeURIComponent(paymentId)}/sync-refunds`, { method: 'POST' });
  if (res.status === 401) {
    window.location.href = '/login';
    throw new Error('Unauthenticated');
  }
  const body: unknown = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = typeof body === 'object' && body !== null ? (body as { error?: unknown }).error : undefined;
    throw new Error(typeof message === 'string' && message !== '' ? message : `Request failed: ${res.status}`);
  }
  return parseRefundSyncResult(body);
}
