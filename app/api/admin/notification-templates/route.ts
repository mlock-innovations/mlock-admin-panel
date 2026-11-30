import { backendFetch } from '@/lib/backend-fetch';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { extractApiError } from '@/features/notifications/lib/api-error';

const ADMIN_API_URL = process.env.NEXT_PUBLIC_ADMIN_API_URL ?? 'http://localhost:3010';
const COOKIE_NAME = 'mlock_admin_token';

async function getToken(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(COOKIE_NAME)?.value ?? null;
}

export async function GET(): Promise<NextResponse> {
  const token = await getToken();
  if (!token) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
  const res = await backendFetch(`${ADMIN_API_URL}/admin-panel/templates`, {
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const { message, code } = extractApiError(data, 'Could not load templates.');
    return NextResponse.json({ error: message, code }, { status: res.status });
  }
  return NextResponse.json(data?.data ?? []);
}

export async function POST(req: Request): Promise<NextResponse> {
  const token = await getToken();
  if (!token) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
  const body = await req.json();
  const res = await backendFetch(`${ADMIN_API_URL}/admin-panel/templates`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const { message, code } = extractApiError(data, 'Could not save the template.');
    return NextResponse.json({ error: message, code }, { status: res.status });
  }
  return NextResponse.json(data?.data ?? null, { status: 201 });
}
