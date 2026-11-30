import { adminFetch, proxyError, unauthorized } from '@/lib/api-proxy';
import { NextResponse } from 'next/server';

interface BackendBody {
  data?: unknown;
  error?: { message?: string };
  message?: string;
}

// Asks the backend to check one refund with Razorpay and bring its status up to date.
// The backend sends errors as { error: { message } }; the panel reads { error: "text" }.
export async function POST(_req: Request, { params }: { params: Promise<{ refundId: string }> }): Promise<NextResponse> {
  const { refundId } = await params;
  const { data, status, ok } = await adminFetch(`/admin-panel/refunds/${encodeURIComponent(refundId)}/check-razorpay`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
  if (status === 401) return unauthorized();
  const body = (data ?? {}) as BackendBody;
  if (!ok) return proxyError(body.error?.message ?? body.message ?? 'The check failed', status);
  return NextResponse.json(body.data);
}
