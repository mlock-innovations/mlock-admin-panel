import { backendFetch } from '@/lib/backend-fetch';
import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const ADMIN_API_URL = process.env.NEXT_PUBLIC_ADMIN_API_URL ?? 'http://localhost:3010';
const COOKIE_NAME = 'mlock_admin_token';

// Support cancels an outstanding charge. The backend requires a reason and
// records it on the booking timeline and in the audit log.
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ dueId: string }> }
): Promise<NextResponse> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });

  const { dueId } = await params;
  const body = await req.json().catch(() => ({}));
  const res = await backendFetch(`${ADMIN_API_URL}/admin-panel/wallet/dues/${dueId}/waive`, {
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
      { error: data.error?.message ?? data.message ?? 'Failed to waive the charge' },
      { status: res.status }
    );
  }
  return NextResponse.json(data.data);
}
