import { backendFetch } from '@/lib/backend-fetch';
import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const ADMIN_API_URL = process.env.NEXT_PUBLIC_ADMIN_API_URL ?? 'http://localhost:3010';
const COOKIE_NAME = 'mlock_admin_token';

interface BackendEnvelope {
  data?: unknown;
  error?: { message?: string; code?: string };
}

// Passes the "one notification" request to the backend and returns { data }.
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ notificationId: string }> },
): Promise<NextResponse> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });

  const { notificationId } = await params;
  const res = await backendFetch(`${ADMIN_API_URL}/admin-panel/notifications/${encodeURIComponent(notificationId)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const envelope = (await res.json().catch(() => null)) as BackendEnvelope | null;

  if (!res.ok) {
    return NextResponse.json(
      { error: envelope?.error?.message ?? `Request failed: ${res.status}`, code: envelope?.error?.code },
      { status: res.status },
    );
  }
  if (!envelope?.data) return NextResponse.json({ error: 'Unexpected response from the server' }, { status: 502 });
  return NextResponse.json({ data: envelope.data });
}
