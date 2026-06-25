import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const ADMIN_API_URL = process.env.NEXT_PUBLIC_ADMIN_API_URL ?? 'http://localhost:3010';
const COOKIE_NAME = 'mlock_admin_token';

async function getToken(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(COOKIE_NAME)?.value ?? null;
}

export async function GET(): Promise<NextResponse> {
  const token = await getToken();
  if (!token) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
  const res = await fetch(`${ADMIN_API_URL}/admin/notification-templates`, {
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  });
  const data = await res.json();
  if (!res.ok) return NextResponse.json({ error: data.message }, { status: res.status });
  return NextResponse.json(data.data);
}

export async function POST(req: Request): Promise<NextResponse> {
  const token = await getToken();
  if (!token) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
  const body = await req.json();
  const res = await fetch(`${ADMIN_API_URL}/admin/notification-templates`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) return NextResponse.json({ error: data.message }, { status: res.status });
  return NextResponse.json(data.data, { status: 201 });
}
