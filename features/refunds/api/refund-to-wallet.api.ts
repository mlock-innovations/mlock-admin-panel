import type { ReplaceResult } from '../lib/refund-to-wallet';

interface ReplyBody {
  error?: string;
  customerNotified?: boolean;
  note?: string;
  replacement?: { amount_paise?: number };
}

// Pays a failed refund into the customer's wallet instead (through the backend). Throws an Error with a
// readable message when it could not be done; nothing was changed in that case.
export async function replaceRefundWithWallet(refundId: string): Promise<ReplaceResult> {
  const res = await fetch(`/api/admin/refunds/${encodeURIComponent(refundId)}/refund-to-wallet`, { method: 'POST' });
  if (res.status === 401) {
    window.location.href = '/login';
    throw new Error('Unauthenticated');
  }
  const body = (await res.json().catch(() => ({}))) as ReplyBody;
  if (!res.ok) throw new Error(body.error ?? `Request failed: ${res.status}`);
  if (typeof body.customerNotified !== 'boolean' || typeof body.replacement?.amount_paise !== 'number') {
    throw new Error('Unexpected answer from the server');
  }
  return { customerNotified: body.customerNotified, note: body.note ?? '', amountPaise: body.replacement.amount_paise };
}
