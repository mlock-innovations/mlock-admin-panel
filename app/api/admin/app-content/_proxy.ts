import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const ADMIN_API_URL = process.env.NEXT_PUBLIC_ADMIN_API_URL ?? 'http://localhost:3010';
const COOKIE_NAME = 'mlock_admin_token';

interface BackendEnvelope {
  data?: unknown;
  message?: string;
  error?: { message?: string };
}

// Forwards a request to the backend with the admin's login cookie attached.
// Always no-store: what the admin saves must be what the next load shows.
export async function proxyToBackend(
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  path: string,
  body?: unknown,
): Promise<NextResponse> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });

  const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${ADMIN_API_URL}${path}`, {
    method,
    headers,
    cache: 'no-store',
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const payload = (await res.json().catch(() => ({}))) as BackendEnvelope;
  if (!res.ok) {
    return NextResponse.json(
      { error: payload.error?.message ?? payload.message ?? 'Request failed' },
      { status: res.status },
    );
  }
  return NextResponse.json(payload.data ?? null, { headers: { 'Cache-Control': 'no-store' } });
}
