import { backendFetch } from '@/lib/backend-fetch';
import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const ADMIN_API_URL = process.env.NEXT_PUBLIC_ADMIN_API_URL ?? 'http://localhost:3010';
const COOKIE_NAME = 'mlock_admin_token';

interface BackendEnvelope {
  data?: unknown;
  total?: number;
  error?: { message?: string; code?: string };
}

// Passes the History list request to the backend and returns { data, total }.
export async function GET(req: NextRequest): Promise<NextResponse> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });

  const search = req.nextUrl.searchParams.toString();
  const url = `${ADMIN_API_URL}/admin-panel/notifications${search ? `?${search}` : ''}`;
  const res = await backendFetch(url, { headers: { Authorization: `Bearer ${token}` } });
  const envelope = (await res.json().catch(() => null)) as BackendEnvelope | null;

  if (!res.ok) {
    return NextResponse.json(
      { error: envelope?.error?.message ?? `Request failed: ${res.status}`, code: envelope?.error?.code },
      { status: res.status },
    );
  }

  const rows = envelope?.data;
  return NextResponse.json({
    data: Array.isArray(rows) ? rows : [],
    total: typeof envelope?.total === 'number' ? envelope.total : 0,
  });
}
