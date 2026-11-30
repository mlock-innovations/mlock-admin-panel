import { backendFetch } from '@/lib/backend-fetch';
import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { buildPageQuery } from '@/features/wallet/lib/wallet-paging';

const ADMIN_API_URL = process.env.NEXT_PUBLIC_ADMIN_API_URL ?? 'http://localhost:3010';
const COOKIE_NAME = 'mlock_admin_token';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
): Promise<NextResponse> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });

  const { userId } = await params;
  const query = buildPageQuery(req.nextUrl.searchParams.get('limit'), req.nextUrl.searchParams.get('offset'));
  const res = await backendFetch(`${ADMIN_API_URL}/admin-panel/wallet/${userId}${query}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await res.json();
  if (!res.ok) return NextResponse.json({ error: data.error?.message ?? data.message ?? 'Failed to load wallet' }, { status: res.status });
  return NextResponse.json(data.data);
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
): Promise<NextResponse> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
  const { userId } = await params;
  const body = await req.json();
  const res = await backendFetch(`${ADMIN_API_URL}/admin-panel/wallet/${userId}/credit`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) return NextResponse.json({ error: data.error?.message ?? data.message ?? 'Failed to credit wallet' }, { status: res.status });
  return NextResponse.json(data.data);
}
