import type { RefundCheckResult } from '../lib/refund-check';

interface ErrorBody {
  error?: string;
}

// Asks Razorpay (through the backend) what happened to a refund. Throws an Error with a readable message
// when the check could not be done; nothing was changed in that case.
export async function checkRefundWithRazorpay(refundId: string): Promise<RefundCheckResult> {
  const res = await fetch(`/api/admin/refunds/${encodeURIComponent(refundId)}/check-razorpay`, { method: 'POST' });
  if (res.status === 401) {
    window.location.href = '/login';
    throw new Error('Unauthenticated');
  }
  const body = (await res.json().catch(() => ({}))) as ErrorBody & Partial<RefundCheckResult>;
  if (!res.ok) throw new Error(body.error ?? `Request failed: ${res.status}`);
  if (typeof body.outcome !== 'string') throw new Error('Unexpected answer from the server');
  return {
    outcome: body.outcome,
    note: body.note ?? '',
    razorpayStatus: body.razorpayStatus ?? null,
    bankReference: body.bankReference ?? null,
  };
}
