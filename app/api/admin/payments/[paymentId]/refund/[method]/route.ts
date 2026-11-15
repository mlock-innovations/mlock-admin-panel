import { backendFetch } from '@/lib/backend-fetch';
import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const ADMIN_API_URL = process.env.NEXT_PUBLIC_ADMIN_API_URL ?? 'http://localhost:3010';
const COOKIE_NAME = 'mlock_admin_token';
const REFUND_METHODS = ['razorpay', 'wallet'];

// Issues a refund for one payment: back to the original payment method (razorpay) or into the customer's
// wallet (wallet). Forwards only the amount and the reason. The backend decides what is allowed, checks the
// admin's permissions, moves the money and writes the audit entry.
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ paymentId: string; method: string }> }
): Promise<NextResponse> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });

  const { paymentId, method } = await params;
  if (!REFUND_METHODS.includes(method)) return NextResponse.json({ error: 'Unknown refund method' }, { status: 404 });

  const body = (await req.json().catch(() => ({}))) as { amountPaise?: unknown; reason?: unknown };
  const res = await backendFetch(`${ADMIN_API_URL}/admin-panel/payments/${encodeURIComponent(paymentId)}/refund/${method}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ amountPaise: body.amountPaise, reason: body.reason }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return NextResponse.json(
      { error: data.error?.message ?? data.message ?? 'The refund could not be issued' },
      { status: res.status }
    );
  }
  return NextResponse.json(data.data);
}
