import { adminFetch, proxyError, unauthorized } from '@/lib/api-proxy';
import { NextResponse } from 'next/server';

interface BackendBody {
  data?: unknown;
  error?: { message?: string };
  message?: string;
}

// Asks the backend to sync one payment's refunds with Razorpay: refunds made in the Razorpay dashboard are recorded,
// and refunds whose status update never arrived are corrected.
// The backend sends errors as { error: { message } }; the panel reads { error: "text" }.
export async function POST(_req: Request, { params }: { params: Promise<{ paymentId: string }> }): Promise<NextResponse> {
  const { paymentId } = await params;
  const { data, status, ok } = await adminFetch(`/admin-panel/payments/${encodeURIComponent(paymentId)}/sync-refunds`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
  if (status === 401) return unauthorized();
  const body = (data ?? {}) as BackendBody;
  if (!ok) return proxyError(body.error?.message ?? body.message ?? 'The sync failed', status);
  return NextResponse.json(body.data);
}
