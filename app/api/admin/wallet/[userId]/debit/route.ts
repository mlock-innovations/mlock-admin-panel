import { backendFetch } from '@/lib/backend-fetch';
import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const ADMIN_API_URL = process.env.NEXT_PUBLIC_ADMIN_API_URL ?? 'http://localhost:3010';
const COOKIE_NAME = 'mlock_admin_token';

// Manual wallet deduction. Forwards to the backend, which refuses anything
// larger than the balance and records an audit entry.
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
): Promise<NextResponse> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });

  const { userId } = await params;
  const body = await req.json().catch(() => ({}));
  const res = await backendFetch(`${ADMIN_API_URL}/admin-panel/wallet/${userId}/debit`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return NextResponse.json(
      { error: data.error?.message ?? data.message ?? 'Failed to deduct from wallet' },
      { status: res.status }
    );
  }
  return NextResponse.json(data.data);
}
