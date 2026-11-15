import { backendFetch } from '@/lib/backend-fetch';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const ADMIN_API_URL = process.env.NEXT_PUBLIC_ADMIN_API_URL ?? 'http://localhost:3010';
const COOKIE_NAME = 'mlock_admin_token';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ bookingId: string }> }
): Promise<NextResponse> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });

  const { bookingId } = await params;
  const res = await backendFetch(`${ADMIN_API_URL}/admin-panel/bookings/${bookingId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await res.json();
  if (!res.ok) return NextResponse.json({ error: data.message }, { status: res.status });
  return NextResponse.json(data.data);
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ bookingId: string }> }
): Promise<NextResponse> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });

  const { bookingId } = await params;
  const body = await req.json() as { reason: string };

  const res = await backendFetch(`${ADMIN_API_URL}/admin-panel/bookings/${bookingId}/cancel`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ reason: body.reason }),
  });
  const data = await res.json();
  if (!res.ok) return NextResponse.json({ error: data.message ?? data.error?.message }, { status: res.status });
  return NextResponse.json(data.data);
}
