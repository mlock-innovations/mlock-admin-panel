import { backendFetch } from '@/lib/backend-fetch';
import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const ADMIN_API_URL = process.env.NEXT_PUBLIC_ADMIN_API_URL ?? 'http://localhost:3010';
const COOKIE_NAME = 'mlock_admin_token';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ couponId: string }> }
): Promise<NextResponse> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });

  const { couponId } = await params;
  const search = req.nextUrl.searchParams.toString();
  const res = await backendFetch(
    `${ADMIN_API_URL}/admin-panel/coupons/${couponId}/usage${search ? `?${search}` : ''}`,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  const data = await res.json();
  if (!res.ok) return NextResponse.json({ error: data.message ?? data.error?.message }, { status: res.status });
  return NextResponse.json(data.data);
}
